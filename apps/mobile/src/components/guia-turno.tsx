import { desnivel } from '@shinobi/motor';
import { useIsMutating } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { claves, usePlanTurno, useTurnoEnCurso } from '@/api/consultas';
import type { LanzaPlan, MapaPanel, ModoChat, PanelCombate, PlanTurno } from '@/api/tipos';
import { Boton } from '@/components/boton';
import { BotonAtras } from '@/components/boton-atras';
import { MapaCombate, alcanceDe, rutaHasta, type Punto } from '@/components/mapa-combate';
import { ElegirTecnica } from '@/components/elegir-tecnica';
import { Opcion } from '@/components/opcion';
import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

type Defensa = PlanTurno['reacciones'][number]['defensa'];
type Reaccion = { defensa: Defensa; hacia?: Punto; lanza?: LanzaPlan };

const NOMBRE: Record<Defensa, string> = { esquiva: 'Esquivar', bloqueo: 'Bloquear', tecnica: 'Usar una técnica', ninguna: 'No defenderme' };

/** Qué turno es: cambia con el turno y con los ataques que te llegan. */
const claveDe = (c: PanelCombate) => `${c.turno}:${(c.ataques ?? []).map((a) => a.id).join(',')}`;

/**
 * La ventana sale sola una vez en cada turno, cuando el narrador ha terminado, y se puede volver
 * a abrir desde el panel de combate hasta que se envía el mensaje.
 */
export function useGuiaTurno(modo: ModoChat, combate: PanelCombate | null) {
  const propios = useIsMutating({ mutationKey: claves.turno(modo) });
  const ocupado = useTurnoEnCurso(modo) !== null || propios > 0;
  const clave = combate ? claveDe(combate) : null;
  const [vista, setVista] = useState<string | null>(null);
  const [abierta, setAbierta] = useState(false);
  useEffect(() => {
    if (ocupado) setAbierta(false);
    else if (clave && clave !== vista) {
      setVista(clave);
      setAbierta(true);
    } else if (!clave && vista) setVista(null);
  }, [clave, vista, ocupado]);
  return { clave: clave ?? 'sin', abierta: abierta && !ocupado, ocupado, abrir: () => setAbierta(true), cerrar: () => setAbierta(false) };
}

/**
 * Ventanas de cada turno de combate (idea de Ivan, 22-12-2026): qué pasa y con cuántas acciones
 * cuentas, cómo reaccionas a cada ataque (y hacia dónde esquivas) y a dónde te mueves. Las reglas
 * las comprueba el motor (combate/plan.ts); el narrador recibe lo elegido con tu mensaje.
 */
export function GuiaTurno({ combate, onCerrar }: { combate: PanelCombate; onCerrar: () => void }) {
  const { paleta, texto } = useTema();
  const margen = useSafeAreaInsets();
  const guardar = usePlanTurno();
  const ataques = combate.ataques ?? [];
  const yo = combate.luchadores.find((l) => l.bando === 'pj');
  const previas = new Map((combate.plan?.reacciones ?? []).map((r) => [r.ataque, { defensa: r.defensa, ...(r.hacia ? { hacia: r.hacia } : {}), ...(r.lanza ? { lanza: r.lanza } : {}) }]));
  const [paso, setPaso] = useState(0);
  const [reacciones, setReacciones] = useState<Map<number, Reaccion>>(previas);
  const [mover, setMover] = useState<Punto | null>(combate.plan?.mover ?? null);
  const [lanzas, setLanzas] = useState<LanzaPlan[]>(combate.plan?.acciones ?? []);
  const [eligiendo, setEligiendo] = useState(false);
  const [cuando, setCuando] = useState<'antes' | 'despues'>(combate.plan?.cuando ?? 'antes');

  const libres = yo?.movimiento ? yo.movimiento.max - yo.movimiento.usadas : 3;
  /** Inmovilizado unos segundos: menos para moverse y esquivar; bloquear, igual. */
  const paraMoverse = yo?.movimiento?.paraMoverse;
  const acciones = yo?.acciones ? yo.acciones.max - yo.acciones.usadas : 3;
  /** Lo que gasta y dónde deja al PJ lo elegido para los ataques anteriores a `n`. */
  const hasta = (n: number) => {
    let gasto = 0;
    /** De esas, las de esquivar. */
    let esquivas = 0;
    /** Acciones: bloqueos y técnicas con las que se defiende. */
    let usadas = 0;
    let sitio: Punto | null = combate.mapa?.tu ?? null;
    for (const a of ataques.slice(0, n)) {
      const r = reacciones.get(a.id);
      if (!r || r.defensa === 'ninguna') continue;
      if (r.defensa === 'tecnica') {
        usadas += 1;
        continue;
      }
      if (r.defensa !== 'esquiva' || r.hacia || !a.enElSitio) {
        gasto += 1;
        if (r.defensa === 'esquiva') esquivas += 1;
      }
      if (r.defensa === 'bloqueo') usadas += 1;
      if (r.hacia) sitio = r.hacia;
    }
    return { gasto, esquivas, usadas, sitio };
  };
  /** El mapa con el PJ donde estará y los segundos que puede gastar en ese paso. */
  const mapaEn = (n: number, segundos: number): MapaPanel | null => {
    const m = combate.mapa;
    const { sitio } = hasta(n);
    if (!m?.tu || !sitio) return m ?? null;
    const movido = conPJen(m, sitio);
    return { ...movido, tu: { ...movido.tu!, segundos } };
  };
  /** Cambiar una reacción mueve de sitio lo que viene después: se vuelve a elegir. */
  const elegir = (n: number, r: Reaccion) => {
    setReacciones((antes) => {
      const nuevo = new Map(antes);
      nuevo.set(ataques[n]!.id, r);
      for (const a of ataques.slice(n + 1)) nuevo.delete(a.id);
      return nuevo;
    });
    setMover(null);
    setLanzas([]);
  };
  /** Desde otro sitio se apunta distinto. */
  const irA = (p: Punto | null) => {
    setMover(p);
    if (cuando === 'antes') setLanzas([]);
  };

  const ataque = paso >= 1 && paso <= ataques.length ? ataques[paso - 1]! : null;
  const ultimo = ataques.length + 2;
  const previo = hasta(ataque ? paso - 1 : ataques.length);
  const quedan = Math.max(0, libres - previo.gasto);
  const quedanMover = paraMoverse === undefined ? quedan : Math.max(0, Math.min(quedan, paraMoverse - previo.esquivas));
  const quedanAcciones = Math.max(0, acciones - previo.usadas - (paso === ultimo ? lanzas.length : 0));
  const terminar = () =>
    guardar.mutate(
      {
        reacciones: ataques.flatMap((a) => (reacciones.has(a.id) ? [{ ataque: a.id, ...reacciones.get(a.id)! }] : [])),
        ...(mover ? { mover, cuando } : {}),
        ...(lanzas.length ? { acciones: lanzas } : {}),
      },
      { onSuccess: onCerrar },
    );

  const titulo = paso === 0 ? (combate.turno === 1 ? 'Empieza el combate' : `Turno ${combate.turno}`) : ataque ? `Ataque ${paso} de ${ataques.length}` : paso === ultimo ? 'Tus acciones' : 'Tu movimiento';
  const mapaMover = mapaEn(ataques.length, quedanMover);
  const mapaTiro: MapaPanel | null = mapaMover?.tu && mover && cuando === 'antes' ? conPJen(mapaMover, mover) : mapaMover;

  return (
    <Modal visible animationType="slide" onRequestClose={() => (paso ? setPaso(paso - 1) : onCerrar())}>
      <View style={[styles.pantalla, { backgroundColor: paleta.fondo, paddingTop: margen.top, paddingBottom: margen.bottom }]}>
        <View style={[styles.cabecera, { backgroundColor: paleta.cabecera }]}>
          <BotonAtras color={paleta.cabeceraTexto} onPress={() => (paso ? setPaso(paso - 1) : onCerrar())} />
          <Text style={[styles.titulo, { color: paleta.cabeceraTexto }]}>{titulo}</Text>
        </View>
        <ScrollView contentContainerStyle={styles.cuerpo}>
          <View style={styles.fila}>
            <Contador numero={paso ? quedanAcciones : acciones} nombre="acciones" />
            <Contador numero={paso ? quedan : libres} nombre="de movimiento" />
            {paraMoverse !== undefined ? <Contador numero={paso ? quedanMover : paraMoverse} nombre="para moverte o esquivar" alerta /> : null}
            <Contador numero={ataques.length} nombre={ataques.length === 1 ? 'ataque contra ti' : 'ataques contra ti'} alerta={ataques.length > 0} />
          </View>

          {paso === 0 ? (
            <>
              {combate.turno === 1 && combate.empieza ? <Text style={texto.cuerpo}>Empieza {combate.empieza === yo?.nombre ? 'tu personaje' : combate.empieza}.</Text> : null}
              {ataques.map((a) => (
                <Text key={a.id} style={[texto.cuerpo, { color: paleta.sello }]}>
                  • {a.de} va a por ti con {a.tecnica}.
                </Text>
              ))}
              {combate.mapa ? <MapaCombate mapa={combate.mapa} atacantes={ataques.map((a) => a.de)} /> : <Text style={texto.suave}>El narrador todavía no ha colocado a cada uno en el mapa.</Text>}
              <Text style={texto.suave}>Moverte un segundo o esquivar gasta 1 de movimiento. Atacar gasta 1 acción. Bloquear, una de cada.</Text>
              <Boton titulo={ataques.length ? 'Reaccionar' : 'Elegir movimiento'} onPress={() => setPaso(1)} />
              <Boton titulo="Prefiero escribirlo" variante="secundario" onPress={onCerrar} />
            </>
          ) : ataque ? (
            <PasoAtaque
              key={ataque.id}
              clave={claveDe(combate)}
              ataque={ataque}
              defensa={combate.defensa}
              quedan={quedan}
              quedanMover={quedanMover}
              acciones={quedanAcciones}
              mapa={mapaEn(paso - 1, 1)}
              elegida={reacciones.get(ataque.id)}
              onElegir={(r) => elegir(paso - 1, r)}
              onSeguir={() => setPaso(paso + 1)}
            />
          ) : paso < ultimo ? (
            <>
              <Text style={texto.cuerpo}>{motivoSinMover(mapaMover, quedanMover) ?? `Toca dónde quieres ir, o sigue sin moverte. Llegas a ${metros(mapaMover ? alcanceDe(mapaMover) : 0)} m con lo que te queda.`}</Text>
              {mapaMover ? <MapaConRuta mapa={mapaMover} destino={mover} onDestino={quedanMover > 0 ? irA : undefined} /> : null}
              {mover ? (
                <View style={styles.fila}>
                  <Opcion titulo="Antes de actuar" elegida={cuando === 'antes'} onPress={() => { setCuando('antes'); setLanzas([]); }} />
                  <Opcion titulo="Después de actuar" elegida={cuando === 'despues'} onPress={() => { setCuando('despues'); setLanzas([]); }} />
                </View>
              ) : null}
              {mover ? <Boton titulo="No moverme" variante="secundario" onPress={() => irA(null)} /> : null}
              <Boton titulo="Seguir" onPress={() => setPaso(ultimo)} />
            </>
          ) : eligiendo ? (
            <ElegirTecnica clave={claveDe(combate)} mapa={mapaTiro} onCancelar={() => setEligiendo(false)} onElegir={(t) => { setLanzas([...lanzas, t]); setEligiendo(false); }} />
          ) : (
            <>
              <Text style={texto.cuerpo}>{lanzas.length ? 'Lo que haces este turno, en orden:' : '¿Qué lanzas este turno? Cada técnica u objeto gasta 1 acción.'}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s }}>
              {lanzas.map((t, i) => (
                <Opcion key={i} titulo={`${i + 1}. ${describir(t)}`} detalle="Toca para quitarla" elegida onPress={() => setLanzas(lanzas.filter((_, j) => j !== i))} />
              ))}
              </View>
              <Boton titulo="Añadir técnica" variante="secundario" bloqueado={quedanAcciones < 1} motivoBloqueo="No te quedan acciones." onPress={() => setEligiendo(true)} />
              {guardar.error ? <Text style={[texto.cuerpo, { color: paleta.error }]}>{guardar.error.message}</Text> : null}
              <Text style={texto.suave}>
                Después cuéntalo en el chat a tu manera; lo que lleve mejoras o un Hide, dilo ahí. Hasta que envíes el mensaje puedes cambiar todo esto.
              </Text>
              <Boton titulo="Listo" cargando={guardar.isPending} onPress={terminar} />
            </>
          )}
          {paso > 0 ? <Text style={[texto.suave, { textAlign: 'center' }]}>Paso {paso} de {ultimo}</Text> : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

/** El mapa con el PJ en otro sitio. */
function conPJen(m: MapaPanel, p: Punto): MapaPanel {
  if (!m.tu) return m;
  const { z: _z, ...tu } = m.tu;
  return {
    ...m,
    tu: { ...tu, x: p.x, y: p.y, ...(p.z ? { z: p.z } : {}) },
    posiciones: m.posiciones.map((q) => (q.bando === 'pj' ? { ...q, x: p.x, y: p.y, z: p.z } : q)),
  };
}

const metros = (n: number) => Math.round(n * 10) / 10;

function motivoSinMover(mapa: MapaPanel | null, quedan: number): string | null {
  if (!mapa?.tu) return 'Todavía no estás colocado en el mapa.';
  if (mapa.tu.motivo) return mapa.tu.motivo;
  return quedan < 1 ? 'No te quedan acciones para moverte este turno.' : null;
}

/** DEFE001R: al esquivar, 1 metro fuera de la trayectoria; de un área, fuera de toda ella. Lo vuelve a mirar el motor. */
function faltaEsquiva(ataque: NonNullable<PanelCombate['ataques']>[number], desde: Punto, hacia?: Punto): string | null {
  if (!hacia) return ataque.enElSitio ? null : 'Toca en el mapa hacia dónde esquivas.';
  const lejos = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
  if (ataque.area && lejos(ataque.area, hacia) <= ataque.area.radio + 0.05) return `Ahí sigues dentro del área (${ataque.area.radio} m).`;
  return lejos(desde, hacia) < 0.95 ? 'Tienes que moverte al menos 1 m.' : null;
}

const describir = (t: LanzaPlan) =>
  `${t.nombre}${t.variante ? ` (${t.variante})` : ''}${t.cantidad ? ` × ${t.cantidad}` : ''}${t.objetos?.length ? ` con ${[...new Set(t.objetos)].map((n) => { const k = t.objetos!.filter((x) => x === n).length; return k > 1 ? `${k} ${n}` : n; }).join(', ')}` : ''}${t.hacia ? ` hacia (${Math.round(t.hacia.x)}, ${Math.round(t.hacia.y)})` : ''}`;

function PasoAtaque({
  clave,
  ataque,
  defensa,
  quedan,
  quedanMover,
  acciones,
  mapa,
  elegida,
  onElegir,
  onSeguir,
}: {
  clave: string;
  ataque: NonNullable<PanelCombate['ataques']>[number];
  defensa: PanelCombate['defensa'];
  quedan: number;
  /** Para esquivar: menos que `quedan` si está inmovilizado unos segundos. */
  quedanMover: number;
  acciones: number;
  mapa: MapaPanel | null;
  elegida?: Reaccion;
  onElegir: (r: Reaccion) => void;
  onSeguir: () => void;
}) {
  const { texto } = useTema();
  const sin = quedan < 1 ? 'No te queda movimiento.' : null;
  const motivos: Record<Defensa, string | null> = {
    esquiva: ataque.sinEsquiva ?? (ataque.enElSitio ? null : quedanMover < 1 ? 'No te queda movimiento para esquivar.' : null),
    bloqueo: defensa?.bloqueo ?? sin ?? (acciones < 1 ? 'No te quedan acciones.' : null),
    tecnica: acciones < 1 ? 'No te quedan acciones.' : null,
    ninguna: null,
  };
  const [eligiendo, setEligiendo] = useState(false);
  if (eligiendo) return <ElegirTecnica clave={clave} mapa={mapa} atacante={ataque.de} onCancelar={() => setEligiendo(false)} onElegir={(lanza) => { onElegir({ defensa: 'tecnica', lanza }); setEligiendo(false); }} />;
  // Se esquiva hacia algún sitio, salvo con Kawamawari o si aún no hay mapa.
  const conMapa = !!mapa?.tu && !mapa.tu.motivo;
  const falta = elegida?.defensa === 'esquiva' && conMapa ? faltaEsquiva(ataque, mapa.tu!, elegida.hacia) : null;
  return (
    <>
      <Text style={texto.cuerpo}>
        {ataque.de} te ataca con {ataque.tecnica}. ¿Qué haces?
      </Text>
      <View style={styles.opciones}>
      {(['esquiva', 'bloqueo', 'tecnica', 'ninguna'] as const).map((d) => (
        <Opcion
          key={d}
          titulo={NOMBRE[d]}
          detalle={d === 'tecnica' ? (elegida?.lanza ? describir(elegida.lanza) : '1 acción') : d === 'ninguna' ? 'Recibes el golpe' : d === 'esquiva' && ataque.enElSitio ? 'Sin gastar (Kawamawari)' : d === 'bloqueo' ? '1 acción y 1 de movimiento' : '1 de movimiento'}
          motivo={motivos[d]}
          elegida={elegida?.defensa === d}
          onPress={() => (d === 'tecnica' ? setEligiendo(true) : onElegir({ defensa: d }))}
        />
      ))}
      </View>
      {elegida?.defensa === 'esquiva' && mapa && conMapa && quedanMover > 0 ? (
        <>
          <Text style={texto.cuerpo}>{ataque.enElSitio ? 'Puedes esquivar sin moverte o, si quieres, gastar 1 de movimiento y tocar hacia dónde vas.' : 'Toca hacia dónde esquivas.'}</Text>
          <MapaConRuta mapa={mapa} atacantes={[ataque.de]} destino={elegida.hacia ?? null} onDestino={(p) => onElegir({ defensa: 'esquiva', hacia: p })} />
        </>
      ) : null}
      <Boton titulo="Seguir" bloqueado={!elegida || !!falta} motivoBloqueo={falta ?? 'Elige qué haces.'} onPress={onSeguir} />
    </>
  );
}

/** Mapa en el que se toca un destino y se ve la ruta, con sus metros. */
function MapaConRuta({ mapa, destino, atacantes, onDestino }: { mapa: MapaPanel; atacantes?: string[]; destino: Punto | null; onDestino?: (p: Punto) => void }) {
  const { texto } = useTema();
  const elegido = destino ? rutaHasta(mapa, destino) : null;
  const { sube, baja } = elegido ? desnivel(elegido.ruta) : { sube: 0, baja: 0 };
  return (
    <>
      <MapaCombate
        mapa={mapa}
        destino={elegido?.destino}
        ruta={elegido?.ruta}
        atacantes={atacantes}
        onToque={
          onDestino && alcanceDe(mapa) > 0
            ? (p) => {
                const r = rutaHasta(mapa, p);
                if (r) onDestino(r.destino);
              }
            : undefined
        }
      />
      {elegido ? (
        <Text style={[texto.cuerpo, { textAlign: 'center' }]}>
          {metros(elegido.ruta.metros)} m{sube ? `, trepas ${sube} m` : ''}
          {baja ? `, bajas ${baja} m` : ''}
          {elegido.apoyo ? `. ${elegido.apoyo}` : ''}.
        </Text>
      ) : null}
    </>
  );
}

function Contador({ numero, nombre, alerta }: { numero: number; nombre: string; alerta?: boolean }) {
  const { paleta, texto } = useTema();
  return (
    <View style={[styles.contador, { borderColor: alerta ? paleta.sello : paleta.borde, backgroundColor: paleta.superficie }]}>
      <Text style={[styles.numero, { color: alerta ? paleta.sello : paleta.texto }]}>{numero}</Text>
      <Text style={[texto.suave, { textAlign: 'center' }]}>{nombre}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: espacio.m, paddingHorizontal: espacio.l, paddingVertical: espacio.m },
  titulo: { fontFamily: fuentes.titulo, fontSize: 20 },
  cuerpo: { gap: espacio.m, padding: espacio.l },
  fila: { flexDirection: 'row', gap: espacio.s },
  contador: { flex: 1, alignItems: 'center', padding: espacio.s, borderWidth: 1, borderRadius: radio.s },
  numero: { fontFamily: fuentes.titulo, fontSize: 24 },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
});
