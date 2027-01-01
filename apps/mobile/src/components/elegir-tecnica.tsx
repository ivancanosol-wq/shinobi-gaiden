import { ALCANCE_RECOGER, ID_CHOQUE, ID_USO_HERRAMIENTAS, MARGEN_PROYECTIL, accionDeEmpunar, accionesDeAtar, encimaDe, enLinea, esSello, efectosAElegir, extraDe, lineasDeCono, motivoCosas, motivoManejar, motivoJuntas, motivoSinArma, motivoSombra, obstaculoEntre, partesDeArma, porElArma, seCopia, soloColoca, ventajasCon, COSTE_CHAKURA_TO, type Combate } from '@shinobi/motor';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useOpcionesDeTurno, useTecnicaConMejoras } from '@/api/consultas';
import type { AcompananteCombate, ConPlan, FormaDeLanzar, LanzaPlan, MapaPanel, MejoraCombate, PanelCombate, TecnicaCombate } from '@/api/tipos';
import { Boton } from '@/components/boton';
import { MarcoDeClase } from '@/components/clase-de-ventana';
import { Mapa } from '@/components/junto-al-mapa';
import { MapaCombate, type Punto } from '@/components/mapa-combate';
import { Opcion } from '@/components/opcion';
import { contarPreparadas, nombreDePreparada } from '@/components/preparar-herramientas';
import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/** En la lista como una técnica más, pero sin Chakra que enseñar. */
export const SIN_CHAKRA = /^(CONCENTRARSE|OCULTARSE|TOQUE|REMEDIO|OLFATEAR|LIBERARSE)/;
const sinTildes = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Cómo va una técnica declarada: con sus mejoras, su variante y lo que lleva. */
function useForma(clave: string, t: Pick<LanzaPlan, 'id' | 'variante' | 'mejoras' | 'cantidad' | 'objetos' | 'clon'>) {
  const opciones = useOpcionesDeTurno(clave);
  const mejorada = useTecnicaConMejoras(clave, t.id, t.mejoras);
  const suelta = opciones.data?.tecnicas.find((x) => x.id === t.id);
  const tecnica = t.mejoras?.length ? (mejorada.data ?? suelta) : suelta;
  const deTodos: FormaDeLanzar | undefined = tecnica?.variantes?.find((v) => v.nombre === t.variante) ?? tecnica;
  /** Enshō Tsūga: la inicia un Ninken, con lo que corre él. */
  const delNinken = t.clon ? deTodos?.porClon?.[t.clon] : undefined;
  const suya: FormaDeLanzar | undefined = deTodos && delNinken ? { ...deTodos, ninkens: undefined, juntos: undefined, ...delNinken } : deTodos;
  const herramientas = opciones.data?.herramientas ?? [];
  /** Un sello explosivo suelto no se lanza: se coloca al lado (Ivan, 25-12-2026). */
  const coloca = soloColoca(t.id, (t.objetos ?? []).map((nombre) => ({ nombre, arma: !!herramientas.find((h) => h.nombre === nombre)?.arma })));
  const forma = suya && tecnica?.canaliza && t.objetos?.length ? porElArma(suya) : suya?.unidad?.porUnidad ? conUnidades(suya, t.cantidad ?? suya.unidad.minimo ?? 0) : suya && coloca ? { ...suya, alcance: ALCANCE_RECOGER, recta: undefined } : suya;
  const arrojadas = tecnica?.maximoArmas ? (t.objetos ?? []).filter((n) => herramientas.find((h) => h.nombre === n)?.arroja).length : 0;
  /** Cuántos proyectiles salen: los de la técnica, los que eliges o las armas que arrojas. */
  const proyectiles = !forma?.recta ? 1 : Math.max(1, forma.proyectiles ?? 1, forma.unidad?.cono ? (t.cantidad ?? 1) : 1, arrojadas);
  return { ata: opciones.data?.ata, tecnica, coloca, forma, herramientas, arrojadas, proyectiles, error: opciones.error ?? (t.mejoras?.length ? mejorada.error : null), calculando: opciones.isPending || (!!t.mejoras?.length && mejorada.isFetching) };
}

/** Hasta dónde llega si sale en ese segundo: el Tsūga corre menos cuanto más tarde. */
function llegaEn(f: FormaDeLanzar, segundo: number): number | undefined {
  const entero = f.alcances?.[0];
  return f.alcance && entero ? (f.alcance * (f.alcances![segundo - 1] ?? entero)) / entero : f.alcance;
}

/** Nikudan Sensha: con la Gordura que inviertes rueda más lejos y más ancho. */
function conUnidades(f: FormaDeLanzar, n: number): FormaDeLanzar {
  const { alcance = 0, ancho = 0 } = f.unidad!.porUnidad!;
  return { ...f, ...(f.alcance ? { alcance: Math.round((f.alcance + alcance * n) * 10) / 10 } : {}), ...(ancho && n ? { ancho: MARGEN_PROYECTIL + ancho * n } : {}) };
}

/**
 * Declarar una técnica en la primera ventana del turno (Ivan, 22-12-2026), para defenderse o para
 * atacar: solo cuál. Cómo la usa (AjustarTecnica) y hacia dónde (ApuntarTecnica) se preguntan después.
 */
export function ElegirTecnica({ clave, contra, quedan = 3, onElegir, onCancelar }: { clave: string; /** El ataque del que se defiende con ella y las acciones que le quedan: un ninjutsu pide lanzar antes Choque. */ contra?: NonNullable<PanelCombate['ataques']>[number]; quedan?: number; onElegir: (t: LanzaPlan) => void; onCancelar: () => void }) {
  const { paleta, texto } = useTema();
  const opciones = useOpcionesDeTurno(clave);
  const [busca, setBusca] = useState('');
  const lista = (opciones.data?.tecnicas ?? []).filter((t) => !(contra && t.id === ID_CHOQUE) && sinTildes(`${t.nombre} ${t.arbol}`).includes(sinTildes(busca.trim())));
  const conChoque = (t: TecnicaCombate) => !!contra && !!t.choca && !contra.conChoque && !contra.noChoca;
  const detalle = (t: TecnicaCombate) => (SIN_CHAKRA.test(t.id) ? t.arbol : t.nota ? [t.chakra ? `${t.chakra} de Chakra` : null, t.nota].filter(Boolean).join(' · ') : `${t.arbol} · ${t.chakra} de Chakra${t.gratis ? ' · sellos ya hechos, sin gastar acción' : ''}${conChoque(t) ? ' · antes, Choque: 2 acciones' : ''}`);
  const motivo = (t: TecnicaCombate) => (contra && t.choca && contra.noChoca ? contra.noChoca : conChoque(t) && quedan < 2 ? 'Antes hay que lanzar Choque y solo te queda 1 acción.' : t.clones ? undefined : t.motivo);
  return (
    <>
      <TextInput
        value={busca}
        onChangeText={setBusca}
        placeholder="Buscar técnica"
        placeholderTextColor={paleta.textoSuave}
        style={[texto.cuerpo, styles.buscar, { borderColor: paleta.borde, backgroundColor: paleta.superficie }]}
      />
      {opciones.isPending ? <ActivityIndicator color={paleta.acento} /> : null}
      {opciones.error ? <Text style={[texto.cuerpo, { color: paleta.error }]}>{opciones.error.message}</Text> : null}
      {opciones.data && !lista.length ? <Text style={texto.suave}>No tienes ninguna técnica con ese nombre.</Text> : null}
      <View style={styles.fila}>
        {lista.map((t) => (
          <Opcion key={t.id} titulo={t.nombre} detalle={detalle(t)} motivo={motivo(t)} elegida={false} onPress={() => onElegir({ id: t.id, nombre: t.nombre, apunta: t.apunta, ...(t.choca ? { choca: true } : {}), ...(t.gratis ? { gratis: true } : {}) })} />
        ))}
      </View>
      <Boton titulo="Volver" variante="secundario" onPress={onCancelar} />
    </>
  );
}

/** Tú no puedes lanzarla ahora, o es cosa suya: solo un clon. */
const soloClones = (t: TecnicaCombate) => !!t.motivo || /^(TOQUE:CLON$|OLFATEAR:)/.test(t.id);

/** Si hay algo que decidir de cómo se usa: variante, mejoras, con qué o cuántas. */
export const seAjusta = (t: TecnicaCombate | undefined) => !!t && !!(t.variantes || t.mejoras || t.herramientas || t.canaliza || t.golpeaCon || t.clones || t.con || t.contra || (t.unidad?.maximo ?? 1) > 1);

/** Cómo usa una técnica ya declarada: su variante, sus mejoras, con qué y cuántas manda. */
export function AjustarTecnica({ clave, base, lanza, segundo = 1, libres, onListo }: { clave: string; base: TecnicaCombate; lanza: LanzaPlan; /** En cuál sale. */ segundo?: number; /** Acciones que le quedan para esta técnica, con la suya. */ libres: number; onListo: (t: LanzaPlan) => void }) {
  const { paleta, texto } = useTema();
  const [variante, setVariante] = useState<string | null>(lanza.variante ?? null);
  const [mejoras, setMejoras] = useState<NonNullable<LanzaPlan['mejoras']>>(lanza.mejoras ?? []);
  const [objetos, setObjetos] = useState<string[]>(lanza.objetos ?? []);
  const [cuantasPide, setCantidad] = useState(lanza.cantidad ?? base.unidad?.minimo ?? base.variantes?.[0]?.unidad?.minimo ?? 1);
  const [clon, setClon] = useState<string | undefined>(lanza.clon ?? (soloClones(base) ? base.clones?.[0] : undefined));
  const [sello, setSello] = useState<NonNullable<LanzaPlan['sello']>>(lanza.sello ?? 'al_llegar');
  const [repite, setRepite] = useState(!!lanza.sombra);
  const [delKit, setDelKit] = useState(!!lanza.mecanismo);
  const [pideVentaja, setVentaja] = useState<string | undefined>(lanza.ventaja);
  const [pideEfecto, setEfecto] = useState<string | undefined>(lanza.efecto);
  /** Las especialidades de Taijutsu que van con el golpe, y a quién va (Ivan, 29-12-2026). Son suyas: su clon no las usa. */
  const [suyas, setCon] = useState<ConPlan[]>(lanza.con ?? []);
  const [contra, setContra] = useState<string | undefined>(lanza.contra);
  const con = clon ? [] : suyas;
  const { ata, tecnica = base, forma = base, herramientas, arrojadas, error, calculando } = useForma(clave, { id: base.id, variante: variante ?? undefined, mejoras, cantidad: cuantasPide, objetos, clon });
  const mecanismo = delKit && !!tecnica.mecanismo && !clon;
  /** Las que manda: algunas técnicas tienen un mínimo (Sen'Eijashu, 3). */
  const manda = Math.max(Math.min(cuantasPide, forma.unidad?.maximo ?? 1), forma.unidad?.minimo ?? 1);

  const vale = (n: string) => (tecnica.valen ? tecnica.valen.includes(n) : seCopia(tecnica.id, n));
  const esArma = (n: string) => !!herramientas.find((h) => h.nombre === n)?.arma;
  const armas = objetos.filter(esArma);
  /** Acciones de más por atar el hilo, el sello o la bomba de humo (el motor lo vuelve a contar). */
  const { acciones: porAtar, dobles } = ata
    ? accionesDeAtar(ata, armas, objetos.filter((n) => !esArma(n)), (n) => herramientas.find((h) => h.nombre === n)?.cantidad ?? 0)
    : { acciones: 0, dobles: [] };
  /** Desarmado: volver a empuñar cuesta otra (Ivan, 25-12-2026). */
  const porEmpunar = accionDeEmpunar(ata?.desarmado, tecnica.id, armas.map((n) => ({ cuerpo: !!herramientas.find((h) => h.nombre === n)?.cuerpo, peso: herramientas.find((h) => h.nombre === n)?.peso })), ata?.especialidades);
  const atar = porAtar + porEmpunar;
  /** Kage Shuriken: el mismo lanzamiento otra vez, en su sombra (Ivan, 25-12-2026). */
  const sinSombra = tecnica.sombra ? (clon ? 'Tu clon solo tiene una acción.' : motivoSombra(tecnica.sombra, objetos, herramientas)) : null;
  const sombra = repite && !!tecnica.sombra && !sinSombra;
  const ventajas = tecnica.herramientas ? ventajasCon(tecnica.id, objetos, herramientas) : [];
  const ventaja = pideVentaja && ventajas.includes(pideVentaja) ? pideVentaja : undefined;
  /** Uso De Herramientas: una cada vez, y una más por cada mejora (Ivan, 25-12-2026). */
  const pedidos = objetos.map((nombre) => ({ nombre, arma: esArma(nombre) }));
  const cosas = (tecnica.herramientas ? motivoSinArma(tecnica.id, pedidos) : null) ?? (tecnica.id === ID_USO_HERRAMIENTAS ? motivoCosas(pedidos, extraDe(mejoras)) : null);
  /** Lo que vale con ella y cuánto maneja (Ivan, 1-1-2027: «¿Con qué técnica va?» de cada arma). */
  const pesan = tecnica.herramientas ? motivoManejar(tecnica, objetos, herramientas) : null;
  const conSello = !!forma.recta && objetos.some(esSello) && armas.some((n) => herramientas.find((h) => h.nombre === n)?.arroja);

  /** Ryūha y la Kunai Granada hacen uno solo de sus efectos: cuál. */
  const efectos = tecnica.herramientas ? efectosAElegir(tecnica.id, objetos, ata?.especialidades ?? [], conSello && sello === 'al_llegar') : [];
  const efecto = pideEfecto && efectos.includes(pideEfecto) ? pideEfecto : undefined;

  /** Las que ya llevas atadas: de un toque, el arma y lo suyo. */
  const preparadas = contarPreparadas(ata?.atadas ?? []).flatMap(({ nombre, cuantas: hay }) => {
    const { arma, lleva } = partesDeArma(nombre);
    const suyos = [arma === 'Flecha' ? 'Arco y Flechas' : arma, ...lleva];
    if (!vale(suyos[0]!) || !suyos.every((n) => herramientas.some((h) => h.nombre === n))) return [];
    return [{ nombre, hay, suyos, elegida: suyos.length === objetos.length && suyos.every((n) => objetos.includes(n)) }];
  });

  const cuantas = (n: string) => objetos.filter((x) => x === n).length;
  const ponCuantas = (n: string, k: number) => setObjetos([...objetos.filter((x) => x !== n), ...Array<string>(k).fill(n)]);
  const puesta = (m: { indice: number; de?: string }) => mejoras.some((x) => x.indice === m.indice && x.de === m.de);
  const falta =
    error?.message ??
    (base.contra && !contra
      ? 'Elige contra quién va.'
      : tecnica.variantes && !variante
      ? 'Elige cómo la usas.'
      : tecnica.herramientas && herramientas.length && !objetos.length
        ? 'Elige con qué.'
        : cosas
          ? cosas
          : pesan
          ? pesan
          : efectos.length && !efecto
          ? 'Elige qué efecto hace.'
        : tecnica.maximoArmas && arrojadas > tecnica.maximoArmas
          ? mejoras.length
            ? 'Con mejoras solo puedes arrojar un arma.'
            : `Puedes arrojar ${tecnica.maximoArmas} armas como mucho.`
          : atar && clon
            ? 'Tu clon solo tiene una acción: no le da para atarlo.'
            : atar && 1 + atar > libres
              ? `${porEmpunar ? 'Volver a empuñar y atacar' : 'Atarlo y lanzarlo'} gasta ${1 + atar} acciones y te ${libres === 1 ? 'queda 1' : `quedan ${Math.max(0, libres)}`}.`
              : sombra && 2 + atar > libres
                ? `Lanzarlo y repetirlo gasta ${2 + atar} acciones y te ${libres === 1 ? 'queda 1' : `quedan ${Math.max(0, libres)}`}.`
                : null);
  const metros = (n: number) => Math.round(n * 10) / 10;
  const esa = (a: AcompananteCombate) => con.find((x) => x.id === a.id && x.defensa === a.defensa);
  /** Cada golpe de Rensoku Dageki lleva las mejoras del primero. */
  const porMejoras = (base.mejoras ?? []).reduce((n, m) => n + (puesta(m) ? m.chakra : 0), 0);
  const chakraDe = (a: AcompananteCombate) => (a.chakra + (a.maximo ? porMejoras : 0)) * (esa(a)?.veces ?? 1) + (a.mejoras ?? []).reduce((n, m) => n + (esa(a)?.mejoras?.some((x) => x.indice === m.indice) ? m.chakra : 0), 0);
  const porCon = (base.con ?? []).reduce((n, a) => n + (esa(a) ? chakraDe(a) : 0), 0);
  const cambiarCon = (a: AcompananteCombate, x: ConPlan | null) => setCon([...con.filter((y) => !(y.id === a.id && y.defensa === a.defensa)), ...(x ? [x] : [])]);

  return (
    <>
      <Text style={[texto.cuerpo, { fontWeight: '700' }]}>
        {SIN_CHAKRA.test(base.id) ? `${base.nombre}${porMejoras ? `: ${porMejoras} de Chakra` : ''}` : `${(forma.chakra + (forma.unidad?.chakra ?? 0) * manda + (forma.unidad?.deMas && manda > forma.unidad.deMas.desde ? forma.unidad.deMas.chakra : 0) + (ventaja ? COSTE_CHAKURA_TO : 0)) * (sombra ? 2 : 1) + porCon} de Chakra`}
      </Text>
      {forma.alcance || forma.radio ? (
        <Text style={texto.suave}>
          {[forma.alcance ? `Llega a ${metros(llegaEn({ ...forma, alcances: forma.alcances ?? base.variantes?.[0]?.alcances }, segundo)!)} m` : null, forma.radio ? `Radio de ${metros(forma.radio)} m` : null].filter(Boolean).join(' · ')}
        </Text>
      ) : null}
      {base.contra ? (
        <>
          <Text style={texto.cuerpo}>¿Contra quién va?</Text>
          <View style={styles.fila}>
            {base.contra.map((n) => (
              <Opcion key={n} titulo={n} elegida={contra === n} onPress={() => setContra(n)} />
            ))}
          </View>
        </>
      ) : null}
      {base.variantes ? (
        <View style={styles.fila}>
          {base.variantes.map((v) => (
            <Opcion key={v.nombre} titulo={v.nombre} elegida={variante === v.nombre} onPress={() => { setVariante(v.nombre); setCantidad(v.unidad?.minimo ?? 1); }} />
          ))}
        </View>
      ) : null}
      {base.mejoras ? (
        <>
          <Text style={texto.cuerpo}>¿Con qué mejoras? (ninguna, una o varias)</Text>
          <View style={styles.fila}>
            {base.mejoras.map((m) => (
              <Opcion
                key={`${m.de ?? ''}${m.indice}`}
                titulo={m.nombre}
                detalle={[m.efecto === m.nombre ? null : m.efecto, `+${m.chakra} de Chakra`, m.de ? `de ${m.de}` : null].filter(Boolean).join(' · ')}
                elegida={puesta(m)}
                onPress={() => setMejoras(puesta(m) ? mejoras.filter((x) => !(x.indice === m.indice && x.de === m.de)) : [...mejoras, { indice: m.indice, nombre: m.nombre, ...(m.de ? { de: m.de } : {}) }])}
              />
            ))}
          </View>
        </>
      ) : null}
      {base.con && !clon ? (
        <>
          <Text style={texto.cuerpo}>¿Con alguna especialidad? No gastan otra acción.</Text>
          <View style={styles.fila}>
            {base.con.map((a) => {
              const esta = esa(a);
              const una: ConPlan = { id: a.id, nombre: a.nombre, ...(a.maximo ? { veces: 1 } : {}), ...(a.defensa ? { defensa: a.defensa } : {}) };
              return <Opcion key={`${a.id}${a.defensa ?? ''}`} titulo={a.nombre} detalle={`${a.detalle}.${a.chakra ? ` +${chakraDe(a)} de Chakra` : ''}`} motivo={a.motivo ?? (esta ? null : motivoJuntas([...con, una]))} elegida={!!esta} onPress={() => cambiarCon(a, esta ? null : una)} />;
            })}
          </View>
          {base.con.map((a) => {
            const esta = esa(a);
            if (!esta) return null;
            return (
              <View key={`${a.id}${a.defensa ?? ''}`} style={{ gap: espacio.s }}>
                {a.maximo && a.maximo > 1 ? <Contador titulo="Golpes de más" valor={esta.veces ?? 1} maximo={a.maximo} onCambio={(veces) => cambiarCon(a, { ...esta, veces })} /> : null}
                {a.mejoras ? (
                  <>
                    <Text style={texto.cuerpo}>{a.defensa ? `¿Con qué mejoras ${a.defensa === 'bloqueo' ? 'del Bloqueo' : 'de la Esquiva'}?` : '¿Con qué mejoras el Golpe Fuerte?'}</Text>
                    <Mejoras lista={a.mejoras} puestas={esta.mejoras ?? []} onCambio={(mejoras) => cambiarCon(a, { ...esta, mejoras })} />
                  </>
                ) : null}
              </View>
            );
          })}
        </>
      ) : null}
      {tecnica.herramientas ? (
        herramientas.length ? (
          <>
            {preparadas.length ? (
              <>
                <Text style={texto.cuerpo}>Ya preparadas</Text>
                <View style={styles.fila}>
                  {preparadas.map((p) => (
                    <Opcion key={p.nombre} titulo={nombreDePreparada(p.nombre)} detalle={p.hay > 1 ? `Llevas ${p.hay}` : undefined} elegida={p.elegida} onPress={() => setObjetos(p.elegida ? [] : p.suyos)} />
                  ))}
                </View>
              </>
            ) : null}
            <Text style={texto.cuerpo}>¿Con qué?</Text>
            <View style={styles.fila}>
              {herramientas.filter((o) => !o.arma || vale(o.nombre)).map((o) => (
                <Opcion key={o.nombre} titulo={o.nombre} detalle={o.cantidad > 1 ? `Llevas ${o.cantidad}` : undefined} elegida={cuantas(o.nombre) > 0} onPress={() => ponCuantas(o.nombre, cuantas(o.nombre) ? 0 : 1)} />
              ))}
            </View>
            {herramientas
              .filter((o) => tecnica.maximoArmas && o.arroja && o.cantidad > 1 && cuantas(o.nombre))
              .map((o) => (
                <Contador key={o.nombre} titulo={o.nombre} valor={cuantas(o.nombre)} maximo={Math.min(o.cantidad, cuantas(o.nombre) + tecnica.maximoArmas! - arrojadas)} onCambio={(k) => ponCuantas(o.nombre, k)} />
              ))}
          </>
        ) : (
          <Text style={texto.suave}>No llevas armas ni herramientas.</Text>
        )
      ) : null}
      {tecnica.golpeaCon && !clon ? (
        <>
          <Text style={texto.cuerpo}>¿Golpeas con algo?</Text>
          <View style={styles.fila}>
            <Opcion titulo="Sin nada" elegida={!objetos.length} onPress={() => setObjetos([])} />
            {tecnica.golpeaCon.map((n) => (
              <Opcion key={n} titulo={n} detalle={esArma(n) ? 'Suma lo que hace el arma' : 'Agarras desde más lejos'} elegida={objetos.includes(n)} onPress={() => setObjetos([n])} />
            ))}
          </View>
        </>
      ) : null}
      {efectos.length ? (
        <>
          <Text style={texto.cuerpo}>¿Qué efecto hace el arma? Solo uno.</Text>
          <View style={styles.fila}>
            {efectos.map((x) => (
              <Opcion key={x} titulo={x} elegida={efecto === x} onPress={() => setEfecto(x)} />
            ))}
          </View>
        </>
      ) : null}
      {tecnica.canaliza ? (
        <>
          <Text style={texto.cuerpo}>¿La canalizas por tu arma?</Text>
          <View style={styles.fila}>
            <Opcion titulo="No" elegida={!objetos.length} onPress={() => setObjetos([])} />
            {tecnica.canaliza.map((n) => (
              <Opcion key={n} titulo={n} detalle="Llega lo que el arma, y suma sus efectos" elegida={objetos.includes(n)} onPress={() => setObjetos([n])} />
            ))}
          </View>
        </>
      ) : null}
      {porEmpunar ? <Text style={texto.suave}>Te han desarmado: volver a empuñar te cuesta 1 acción más.</Text> : null}
      {porAtar ? <Text style={texto.suave}>Atarlo te cuesta {porAtar === 1 ? '1 acción más' : `${porAtar} acciones más`}.{dobles.length ? ` Con Shunkan Riyō gastas uno más de ${dobles.join(' y ')}.` : ''}</Text> : null}
      {conSello ? (
        <>
          <Text style={texto.cuerpo}>¿Cuándo estalla el sello?</Text>
          <View style={styles.fila}>
            <Opcion titulo="Al llegar" detalle="En el primero que encuentre o en el punto al que va" elegida={sello === 'al_llegar'} onPress={() => setSello('al_llegar')} />
            <Opcion titulo="Queda clavado" detalle="Lo detonas otro turno, con 1 acción" elegida={sello === 'clavado'} onPress={() => setSello('clavado')} />
          </View>
        </>
      ) : null}
      {tecnica.mecanismo && !clon ? (
        <>
          <Text style={texto.cuerpo}>¿Desde tu Kit de Trampas?</Text>
          <View style={styles.fila}>
            <Opcion titulo="Con la mano" elegida={!mecanismo} onPress={() => setDelKit(false)} />
            <Opcion titulo="Oculto en el cuerpo" detalle="Si ganas el Sigilo, no lo ven venir. Una vez por kit: después ese kit ya no da Sigilo" elegida={mecanismo} onPress={() => setDelKit(true)} />
          </View>
        </>
      ) : null}
      {tecnica.sombra ? (
        <>
          <Text style={texto.cuerpo}>¿Lo repites en su sombra?</Text>
          <View style={styles.fila}>
            <Opcion titulo="Un solo lanzamiento" elegida={!sombra} onPress={() => setRepite(false)} />
            <Opcion titulo="Kage Shuriken" detalle="Otro igual, oculto tras el primero: 1 acción más, y otra vez su Chakra y sus armas" motivo={sinSombra ?? undefined} elegida={sombra} onPress={() => setRepite(true)} />
          </View>
        </>
      ) : null}
      {ventajas.length ? (
        <>
          <Text style={texto.cuerpo}>¿Cargas de chakra tu Chakura Tō? (+{COSTE_CHAKURA_TO} de Chakra)</Text>
          <View style={styles.fila}>
            <Opcion titulo="No" elegida={!ventaja} onPress={() => setVentaja(undefined)} />
            {ventajas.map((v) => (
              <Opcion key={v} titulo={v === 'ninjutsu' ? 'Contra ninjutsu' : `Más ${v}`} detalle={v === 'ninjutsu' ? 'Este golpe puede chocar contra un ninjutsu' : undefined} elegida={ventaja === v} onPress={() => setVentaja(v)} />
            ))}
          </View>
        </>
      ) : null}
      {forma.unidad && forma.unidad.maximo > (forma.unidad.minimo ?? 1) ? <Contador titulo={forma.unidad.nombre === 'puntos de Gordura' ? `Gordura que inviertes (${forma.unidad.minimo ? 'con Chō Mōdo, la máxima y sin gastarla' : 'vuelve al acabar el jutsu, si no te superan'})${forma.unidad.deMas ? `. Con más de ${forma.unidad.deMas.desde}, ${forma.unidad.deMas.nombre}: ${forma.unidad.deMas.chakra} de Chakra más` : ''}` : forma.unidad.chakra ? `Cuántas (${forma.unidad.nombre}, ${forma.unidad.chakra} de Chakra cada una)` : `Cuántas (${forma.unidad.nombre})`} valor={manda} minimo={forma.unidad.minimo} maximo={forma.unidad.maximo} onCambio={setCantidad} /> : null}
      {base.clones ? (
        <>
          <Text style={texto.cuerpo}>{/^OLFATEAR:/.test(base.id) ? '¿Qué Ninken lo hace?' : '¿Quién la lanza?'}</Text>
          <View style={styles.fila}>
            {/* Si tú no puedes, se dice por qué, en vez de salir solo tu clon o tu Ninken (Ivan, 29-12-2026). */}
            {base.motivo ? <Opcion titulo="Tú" motivo={base.motivo} elegida={false} onPress={() => {}} /> : soloClones(base) ? null : <Opcion titulo="Tú" detalle="Gasta tu acción" elegida={!clon} onPress={() => setClon(undefined)} />}
            {base.clones.map((n) => (
              <Opcion key={n} titulo={n} detalle={/^OLFATEAR:/.test(base.id) ? 'Gasta su acción' : 'Gasta su acción y su Chakra'} elegida={clon === n} onPress={() => setClon(n)} />
            ))}
          </View>
        </>
      ) : null}
      {error ? <Text style={[texto.cuerpo, { color: paleta.error }]}>{error.message}</Text> : null}
      <Boton
        titulo="Seguir"
        cargando={calculando}
        bloqueado={!!falta}
        motivoBloqueo={error ? undefined : (falta ?? undefined)}
        onPress={() =>
          onListo({
            id: base.id,
            nombre: base.nombre,
            apunta: forma.apunta,
            ...(forma.choca ? { choca: true } : {}),
            ...(forma.expande ? { expande: true as const } : {}),
            ...(variante ? { variante } : {}),
            ...(mejoras.length ? { mejoras } : {}),
            ...(objetos.length && !(clon && tecnica.golpeaCon) ? { objetos } : {}),
            ...(atar ? { atar } : {}),
            ...(conSello ? { sello } : {}),
            ...(sombra ? { sombra: true as const } : {}),
            ...(mecanismo ? { mecanismo: true as const } : {}),
            ...(lanza.oculta ? { oculta: true as const } : {}),
            ...(ventaja ? { ventaja } : {}),
            ...(efecto ? { efecto } : {}),
            ...(clon ? { clon } : {}),
            ...(con.length ? { con } : {}),
            ...(contra && base.contra ? { contra } : {}),
            ...(base.gratis && !clon ? { gratis: true as const } : {}),
            ...(forma.unidad && manda > (forma.unidad.minimo === 0 ? 0 : 1) ? { cantidad: manda } : {}),
            // Lo que ya había apuntado; si con esto no llega, se vuelve a tocar.
            ...(forma.apunta && lanza.hacia ? { hacia: lanza.hacia } : {}),
            ...(forma.ninkens && lanza.haciaNinken ? { haciaNinken: lanza.haciaNinken } : {}),
          })
        }
      />
    </>
  );
}

/**
 * Hacia dónde va una técnica ya declarada: se toca en el mapa. Tocando a alguien, se apunta a donde
 * está ahora, no a él. Varios proyectiles salen en cono hacia ahí. El motor comprueba que llega.
 */
export function ApuntarTecnica({ clave, mapa, atacante, lanza, segundo = 1, onApuntar }: { clave: string; mapa: MapaPanel; /** En cuál sale: el Tsūga corre menos cuanto más tarde. */ segundo?: number; /** Al defenderse, de quién viene el ataque. */ atacante?: string; lanza: LanzaPlan; onApuntar: (hacia: Punto, haciaNinken?: Punto[]) => void }) {
  const { paleta, texto } = useTema();
  /** Gatsūga con Sōretsu: después de la tuya, la trayectoria de cada Ninken. Las ya puestas, en orden; la primera es la tuya. */
  const [puestas, setPuestas] = useState<Punto[]>([]);
  const [puntos, setPuntos] = useState<(Punto | undefined)[]>([lanza.hacia, ...(lanza.haciaNinken ?? [])]);
  const turno = puestas.length;
  const hacia = puntos[turno] ?? null;
  const setHacia = (p: Punto) => setPuntos((l) => Array.from({ length: Math.max(l.length, turno + 1) }, (_, i) => (i === turno ? p : l[i])));
  const { forma: suForma, coloca, herramientas, proyectiles, error } = useForma(clave, lanza);
  const ninkens = suForma?.ninkens ?? [];
  const ninken = turno ? ninkens[turno - 1] : undefined;
  const siguiente = ninkens[turno];
  // Separados, con Garōga Kaidō cada línea lleva el área de uno solo.
  const deEsta = suForma && ninkens.length ? { ...suForma, ...(ninken ? { alcance: ninken.alcance } : {}), ...(suForma.ancho ? { ancho: 2 } : {}) } : suForma;
  const forma = deEsta && { ...deEsta, alcance: llegaEn(deEsta, segundo) };
  if (!forma || !mapa.tu) return error ? <Text style={[texto.cuerpo, { color: paleta.error }]}>{error.message}</Text> : <ActivityIndicator color={paleta.acento} />;
  // Si la lanza un clon, sale de donde está él.
  const deQuien = ninken?.nombre ?? lanza.clon;
  const deClon = deQuien ? mapa.posiciones.find((q) => q.nombre === deQuien) : undefined;
  const tu = deClon ? { ...mapa.tu, x: deClon.x, y: deClon.y, z: deClon.z } : mapa.tu;
  /** Tocando un árbol o una roca, a lo alto. */
  const conAltura = (p: Punto): Punto => (coloca ? { x: p.x, y: p.y, ...(tu.z ? { z: tu.z } : {}) } : p.z ? p : encimaDe(mapa.elementos, p));
  const lejos = hacia && forma.alcance ? Math.hypot(hacia.x - tu.x, hacia.y - tu.y, (conAltura(hacia).z ?? 0) - (tu.z ?? 0)) > forma.alcance + 0.05 : false;
  const falta = !hacia ? (coloca ? 'Toca en el mapa dónde lo colocas.' : 'Toca en el mapa hacia dónde la lanzas.') : lejos ? `No llega: su alcance es ${Math.round(forma.alcance! * 10) / 10} m.` : null;
  const lineas = hacia && forma.recta ? lineasDeCono(tu, conAltura(hacia), proyectiles) : [];
  /** Los que pasan por alguien; quién se lleva cada uno lo decide su reacción. */
  const pasan = (q: Punto) => lineas.filter((l) => enLinea(tu, l, q, forma.alcance, forma.ancho ? forma.ancho + 0.05 : undefined)).length;
  /** Los rivales a los que les llega tal como está ahora el mapa, y a los que se lo tapa algo (Ivan, 29-12-2026: confirmar que le da). */
  const rivales = hacia && !coloca && (forma.recta || forma.radio) ? mapa.posiciones.filter((q) => q.bando === 'rival' && !q.fuera && (forma.recta ? pasan(q) > 0 : Math.hypot(q.x - hacia.x, q.y - hacia.y) <= forma.radio!)) : null;
  const tapa = (q: Punto) => (forma.recta ? obstaculoEntre({ mapa: { elementos: mapa.elementos } } as unknown as Combate, tu, q)?.nombre : undefined);
  const leLlega = (rivales ?? []).filter((q) => !tapa(q)).map((q) => (proyectiles > 1 ? `${q.nombre} (${pasan(q)} de ${proyectiles})` : q.nombre));
  const tapado = (rivales ?? []).find((q) => tapa(q));
  return (
    <>
      <Text style={texto.cuerpo}>
        {coloca ? 'Toca dónde colocas el sello explosivo' : ninken ? (forma.zonas ? `Ahora toca dónde está la ${ninken.nombre.toLowerCase()}` : `Ahora toca hacia dónde va ${ninken.nombre}`) : forma.zonas ? 'Toca la primera zona que quieres que mire' : ninkens.length ? (lanza.clon ? `Toca hacia dónde va ${lanza.clon}` : 'Toca hacia dónde vas tú') : 'Toca hacia dónde la lanzas'}{forma.alcance ? ` (llega a ${Math.round(forma.alcance * 10) / 10} m)` : ''}. {coloca ? 'Se queda ahí sin estallar: lo detonas desde el turno siguiente, con 1 acción.' : proyectiles > 1 ? `Los ${proyectiles} salen en cono hacia ahí, repartidos en líneas rectas. Cada uno se queda en el primero que alcance.` : lanza.id === 'INUZ003R' || lanza.id === 'AKIM002R' ? 'Avanza recto hasta ahí o más allá y golpea a todos los que pille en su línea.' + (ninkens.length && forma.separa ? ` Si un Ninken se va a separar más de ${forma.separa} m, os paráis todos antes.` : '') : forma.recta ? 'Sigue recto y se queda en el primero que alcance; si lo esquiva, sigue.' : 'Va a ese punto, aunque quien esté ahí se mueva.'}
      </Text>
      <Mapa>
        <MarcoDeClase clase="apuntar">
        <MapaCombate
          mapa={deClon ? { ...mapa, tu } : mapa}
          tiro={{ alcance: forma.alcance, radio: forma.radio, recta: forma.recta, ancho: forma.ancho, proyectiles, objetos: lanza.objetos?.filter((n) => herramientas.find((h) => h.nombre === n)?.arroja) }}
          destino={hacia ?? undefined}
          atacantes={atacante ? [atacante] : undefined}
          // Siempre un punto, no una persona: aún se puede mover (Ivan, 22-12-2026).
          onToque={(p) => setHacia({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 })}
        />
        </MarcoDeClase>
      </Mapa>
      {rivales ? (
        <Text accessibilityLiveRegion="polite" style={[texto.cuerpo, styles.leDa, { color: leLlega.length ? paleta.texto : paleta.textoSuave }]}>
          {leLlega.length ? `✓ Le das a ${leLlega.join(' y a ')} si no se aparta ni se defiende` : tapado ? `${tapado.nombre} está detrás de ${tapa(tapado)}: primero da ahí` : 'Desde aquí no le das a ningún rival'}
        </Text>
      ) : null}
      <Boton
        titulo={coloca ? 'Colocarlo ahí' : siguiente ? `Ahora, ${siguiente.nombre}` : turno && !forma.zonas ? 'Lanzaros así' : 'Lanzarla ahí'}
        bloqueado={!!falta}
        motivoBloqueo={falta ?? undefined}
        onPress={() => {
          const todas = [...puestas, conAltura(hacia!)];
          if (siguiente) setPuestas(todas);
          else onApuntar(todas[0]!, turno ? todas.slice(1) : undefined);
        }}
      />
      {!turno && ninkens.length && suForma?.juntos ? (
        <Boton titulo={suForma.zonas ? 'Mirar solo esa zona' : `Ir juntos por esa línea${suForma.ancho ? ` (${suForma.ancho} m a cada lado)` : ''}`} variante="secundario" bloqueado={!!falta} motivoBloqueo={falta ?? undefined} onPress={() => onApuntar(conAltura(hacia!))} />
      ) : null}
      {turno ? <Boton titulo="Cambiar la anterior" variante="secundario" onPress={() => setPuestas(puestas.slice(0, -1))} /> : null}
    </>
  );
}

/** Mejoras de una técnica para marcar: ninguna, una o varias. */
export function Mejoras({ lista, puestas, motivo, onCambio }: { lista: MejoraCombate[]; puestas: { indice: number; nombre: string }[]; motivo?: string | null; onCambio: (m: { indice: number; nombre: string }[]) => void }) {
  return (
    <View style={styles.fila}>
      {lista.map((m) => {
        const esta = puestas.some((x) => x.indice === m.indice);
        return <Opcion key={m.indice} titulo={m.nombre} detalle={[m.efecto === m.nombre ? null : m.efecto, `+${m.chakra} de Chakra`].filter(Boolean).join(' · ')} motivo={motivo} elegida={esta} onPress={() => onCambio(esta ? puestas.filter((x) => x.indice !== m.indice) : [...puestas, { indice: m.indice, nombre: m.nombre }])} />;
      })}
    </View>
  );
}

/** «Shuriken − 3 +». */
function Contador({ titulo, valor, minimo = 1, maximo, onCambio }: { titulo: string; valor: number; minimo?: number; maximo: number; onCambio: (n: number) => void }) {
  const { paleta, texto } = useTema();
  const boton = (signo: string, n: number, nombre: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${nombre}: ${titulo}`} disabled={n < minimo || n > maximo} onPress={() => onCambio(n)} style={[styles.boton, { borderColor: paleta.borde, backgroundColor: paleta.superficie, opacity: n < minimo || n > maximo ? 0.4 : 1 }]}>
      <Text style={texto.cuerpo}>{signo}</Text>
    </Pressable>
  );
  return (
    <View style={styles.contador}>
      <Text style={[texto.cuerpo, { flex: 1 }]}>{titulo}</Text>
      {boton('−', valor - 1, 'Uno menos')}
      <Text style={[texto.cuerpo, { fontWeight: '700', minWidth: 24, textAlign: 'center' }]}>{valor}</Text>
      {boton('+', valor + 1, 'Uno más')}
    </View>
  );
}

const styles = StyleSheet.create({
  leDa: { textAlign: 'center', fontWeight: '700' },
  contador: { flexDirection: 'row', alignItems: 'center', gap: espacio.s },
  boton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: radio.s },
  buscar: { borderWidth: 1, borderRadius: radio.s, padding: espacio.m },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
});
