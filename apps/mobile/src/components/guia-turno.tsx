import { desnivel } from '@shinobi/motor';
import { useIsMutating } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { claves, useLeerTurno, useOpcionesDeTurno, usePlanTurno, useTurnoEnCurso } from '@/api/consultas';
import type { LanzaPlan, LecturaTurno, MapaPanel, ModoChat, PanelCombate, PlanTurno } from '@/api/tipos';
import { Boton } from '@/components/boton';
import { BotonAtras } from '@/components/boton-atras';
import { useAltoTeclado, type MensajePreparado } from '@/components/chat';
import { MapaCombate, alcanceDe, rutaHasta, type Punto } from '@/components/mapa-combate';
import { AjustarTecnica, ApuntarTecnica, ElegirTecnica, seAjusta } from '@/components/elegir-tecnica';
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
  /** El turno cuya ventana ya ha cerrado. Que el narrador esté ocupado la esconde, pero no cuenta como cerrarla. */
  const [cerrada, setCerrada] = useState<string | null>(null);
  if (!clave && cerrada) setCerrada(null);
  /** Lo que ha escrito en la ventana, de camino al chat. */
  const [mensaje, setMensaje] = useState<MensajePreparado | null>(null);
  return {
    clave: clave ?? 'sin',
    abierta: !!clave && clave !== cerrada && !ocupado,
    ocupado,
    abrir: () => setCerrada(null),
    cerrar: () => setCerrada(clave),
    mensaje,
    escribir: setMensaje,
    recogido: () => setMensaje(null),
  };
}

type Ataque = NonNullable<PanelCombate['ataques']>[number];
/** Algo que has declarado y que hay que concretar; `de`: el ataque del que se defiende o el número de su acción. */
type PorResolver = { tipo: 'esquiva'; ataque: Ataque } | { tipo: 'mover' } | { tipo: 'ajustar' | 'apuntar'; de: Ataque | number };

/**
 * El turno por fases (idea de Ivan, 22-12-2026). Primero, una ventana con la situación en la que el
 * jugador declara solo la intención: cómo reacciona a cada ataque, qué técnicas lanza y si se mueve.
 * La escribe a su manera y Haiku rellena el formulario (useLeerTurno), o la marca a mano; si no se
 * entiende algo o Haiku no contesta, se abre el formulario con lo que falta. Al acabar, lo que ha
 * escrito se envía solo al narrador.
 * Después, según lo que ha declarado, una ventanita por cada cosa que haya que resolver: hacia dónde
 * esquiva, a dónde va, con qué mejoras, variante o armas usa cada técnica y hacia dónde la apunta. Si no hay nada que resolver, no sale ninguna. Las reglas las comprueba el
 * motor (combate/plan.ts); el narrador recibe lo elegido con el mensaje.
 */
export function GuiaTurno({ combate, onCerrar, onMensaje }: { combate: PanelCombate; onCerrar: () => void; onMensaje: (m: MensajePreparado) => void }) {
  const { paleta, texto } = useTema();
  const margen = useSafeAreaInsets();
  const guardar = usePlanTurno();
  const clave = claveDe(combate);
  const opciones = useOpcionesDeTurno(clave);
  const ataques = combate.ataques ?? [];
  const yo = combate.luchadores.find((l) => l.bando === 'pj');
  const [reacciones, setReacciones] = useState<Map<number, Reaccion>>(
    new Map((combate.plan?.reacciones ?? []).map((r) => [r.ataque, { defensa: r.defensa, ...(r.hacia ? { hacia: r.hacia } : {}), ...(r.lanza ? { lanza: r.lanza } : {}) }])),
  );
  const [cuando, setCuando] = useState<'antes' | 'despues' | null>(combate.plan?.mover ? (combate.plan.cuando ?? 'antes') : null);
  const [mover, setMover] = useState<Punto | null>(combate.plan?.mover ?? null);
  const [lanzas, setLanzas] = useState<LanzaPlan[]>(combate.plan?.acciones ?? []);
  /** Eligiendo técnica: para defenderse de un ataque o para atacar. */
  const [eligiendo, setEligiendo] = useState<Ataque | 'accion' | null>(null);
  /** Ventanita abierta; null: declarando. */
  const [paso, setPaso] = useState<number | null>(null);
  const leer = useLeerTurno();
  const teclado = useAltoTeclado();
  const [escrito, setEscrito] = useState('');
  /** Marcando a mano en vez de escribir. */
  const [aMano, setAMano] = useState(!!combate.plan);
  const [avisos, setAvisos] = useState<string[]>([]);
  /** Haiku acaba de rellenar el formulario: si está todo, se pasa a las ventanitas. */
  const [recienLeido, setRecienLeido] = useState(false);

  const libres = yo?.movimiento ? yo.movimiento.max - yo.movimiento.usadas : 3;
  /** Inmovilizado unos segundos: menos para moverse y esquivar; bloquear, igual. */
  const paraMoverse = yo?.movimiento?.paraMoverse;
  const acciones = yo?.acciones ? yo.acciones.max - yo.acciones.usadas : 3;
  /** Lo que gasta y dónde deja al PJ lo declarado para esos ataques. */
  const cuenta = (lista: Ataque[]) => {
    let gasto = 0;
    /** De esas, las de esquivar. */
    let esquivas = 0;
    /** Acciones: bloqueos y técnicas con las que se defiende. */
    let usadas = 0;
    let sitio: Punto | null = combate.mapa?.tu ?? null;
    for (const a of lista) {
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
    const quedan = Math.max(0, libres - gasto);
    return { pasado: gasto > libres || esquivas > (paraMoverse ?? libres), quedan, quedanMover: paraMoverse === undefined ? quedan : Math.max(0, Math.min(quedan, paraMoverse - esquivas)), acciones: acciones - usadas, sitio };
  };
  const total = cuenta(ataques);
  const quedanAcciones = Math.max(0, total.acciones - lanzas.length);

  /** Cambiar lo declarado mueve de sitio lo que viene después: se vuelve a concretar en el mapa. */
  const sinSitio = (l: LanzaPlan[]) => l.map(({ hacia: _hacia, ...t }) => t);
  const olvidar = (desde: number) => {
    setReacciones((antes) => {
      const nuevo = new Map(antes);
      for (const a of ataques.slice(desde)) {
        const r = nuevo.get(a.id);
        if (r) nuevo.set(a.id, { defensa: r.defensa, ...(r.lanza ? { lanza: sinSitio([r.lanza])[0]! } : {}) });
      }
      return nuevo;
    });
    setMover(null);
    setLanzas(sinSitio);
  };
  const reaccionar = (a: Ataque, r: Reaccion) => {
    olvidar(ataques.indexOf(a) + 1);
    setReacciones((antes) => new Map(antes).set(a.id, r));
  };
  const moverse = (c: 'antes' | 'despues' | null) => {
    setCuando(c);
    setMover(null);
    setLanzas(sinSitio);
  };

  const enMapa = !!combate.mapa?.tu;
  const quieto = combate.mapa?.tu?.motivo;
  /** Lo que hay que concretar, en el orden en que pasa. */
  const porResolver = (reacciones: Map<number, Reaccion>, lanzas: LanzaPlan[]): PorResolver[] => {
    const tecnica = (t: LanzaPlan, de: Ataque | number): PorResolver[] => [
      ...(seAjusta(opciones.data?.tecnicas.find((x) => x.id === t.id)) ? [{ tipo: 'ajustar' as const, de }] : []),
      ...(t.apunta && enMapa ? [{ tipo: 'apuntar' as const, de }] : []),
    ];
    return [
        ...ataques.flatMap((ataque): PorResolver[] => {
          const r = reacciones.get(ataque.id);
          if (r?.defensa === 'esquiva' && enMapa && !quieto) return [{ tipo: 'esquiva', ataque }];
          return r?.defensa === 'tecnica' && r.lanza ? tecnica(r.lanza, ataque) : [];
        }),
        ...(cuando === 'antes' && enMapa ? [{ tipo: 'mover' as const }] : []),
        ...lanzas.flatMap(tecnica),
        ...(cuando === 'despues' && enMapa ? [{ tipo: 'mover' as const }] : []),
      ];
  };
  const pendientes = porResolver(reacciones, lanzas);
  const terminar = (ultimo: { mover?: Punto; lanzas?: LanzaPlan[]; reacciones?: Map<number, Reaccion> } = {}) => {
    const r = ultimo.reacciones ?? reacciones;
    const l = ultimo.lanzas ?? lanzas;
    const m = ultimo.mover ?? mover;
    guardar.mutate(
      {
        reacciones: ataques.flatMap((a) => (r.has(a.id) ? [{ ataque: a.id, ...r.get(a.id)! }] : [])),
        ...(m && cuando ? { mover: m, cuando } : {}),
        ...(l.length ? { acciones: l } : {}),
      },
      {
        onSuccess: () => {
          if (escrito.trim()) onMensaje({ texto: escrito.trim(), enviar: true });
          onCerrar();
        },
        onError: () => {
          setPaso(null);
          setAMano(true);
        },
      },
    );
  };
  /** A la siguiente ventanita o, si era la última, a guardar. */
  const seguir = (cambio: Parameters<typeof terminar>[0]) => (paso! + 1 < porResolver(cambio?.reacciones ?? reacciones, cambio?.lanzas ?? lanzas).length ? setPaso(paso! + 1) : terminar(cambio));
  /** Cierra sin declarar; lo escrito pasa al chat sin enviarse. */
  const cerrar = () => {
    if (escrito.trim()) onMensaje({ texto: escrito.trim(), enviar: false });
    onCerrar();
  };
  const atras = () => (eligiendo ? setEligiendo(null) : paso === null ? cerrar() : setPaso(paso ? paso - 1 : null));

  const ahora = paso === null ? null : pendientes[paso];
  /** El mapa con el PJ donde estará en ese momento y los segundos que puede gastar. */
  const mapaPara = (x: PorResolver): MapaPanel => {
    const m = combate.mapa!;
    const ataque = x.tipo === 'esquiva' ? x.ataque : x.tipo !== 'mover' && typeof x.de !== 'number' ? x.de : null;
    if (ataque) return conPJen(m, cuenta(ataques.slice(0, ataques.indexOf(ataque))).sitio!, 1);
    const sitio = x.tipo !== 'mover' && cuando === 'antes' && mover ? mover : total.sitio!;
    return conPJen(m, sitio, total.quedanMover);
  };
  const lanzaDe = (de: Ataque | number) => (typeof de === 'number' ? lanzas[de]! : reacciones.get(de.id)!.lanza!);
  /** Guarda cómo queda una técnica y pasa a lo siguiente. */
  const concretar = (de: Ataque | number, t: LanzaPlan) => {
    if (typeof de === 'number') {
      const nuevas = lanzas.map((x, i) => (i === de ? t : x));
      setLanzas(nuevas);
      return seguir({ lanzas: nuevas });
    }
    const nuevas = new Map(reacciones).set(de.id, { defensa: 'tecnica' as const, lanza: t });
    setReacciones(nuevas);
    seguir({ reacciones: nuevas });
  };
  const sinDeclarar = ataques.find((a) => !reacciones.has(a.id));
  const falta = sinDeclarar
    ? `Elige qué haces contra ${sinDeclarar.tecnica}.`
    : total.acciones < lanzas.length
      ? 'No te quedan acciones para todo eso.'
      : total.pasado || (cuando && total.quedanMover < 1)
        ? 'No te queda movimiento para todo eso.'
        : null;
  const declarar = () => (pendientes.length ? setPaso(0) : terminar());

  const entender = () =>
    leer.mutate(escrito.trim(), {
      onSuccess: (r: LecturaTurno) => {
        setReacciones(new Map(r.reacciones.map(({ ataque, ...x }) => [ataque, x])));
        setLanzas(r.acciones);
        setCuando(r.cuando ?? null);
        setMover(null);
        setAvisos(r.avisos);
        setRecienLeido(true);
      },
      onError: () => {
        setAvisos(['No he podido leer lo que has escrito. Márcalo aquí; tu mensaje se envía igual al terminar.']);
        setAMano(true);
      },
    });
  useEffect(() => {
    if (!recienLeido || opciones.isPending) return;
    setRecienLeido(false);
    if (avisos.length || falta) setAMano(true);
    else declarar();
  });
  /** Leyendo lo escrito o guardándolo. */
  const ocupado = leer.isPending || recienLeido || guardar.isPending;

  return (
    <Modal visible animationType="slide" onRequestClose={atras}>
      <View style={[styles.pantalla, { backgroundColor: paleta.fondo, paddingTop: margen.top, paddingBottom: margen.bottom }]}>
        <View style={[styles.cabecera, { backgroundColor: paleta.cabecera }]}>
          <BotonAtras color={paleta.cabeceraTexto} onPress={atras} />
          <Text style={[styles.titulo, { color: paleta.cabeceraTexto }]}>{combate.turno === 1 ? 'Empieza el combate' : `Turno ${combate.turno}`}</Text>
        </View>
        <ScrollView key={eligiendo ? 'tecnica' : 'declarar'} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.cuerpo, { paddingBottom: espacio.l + teclado }]}>
          {eligiendo ? (
            <>
              <Text style={texto.cuerpo}>{eligiendo === 'accion' ? '¿Qué lanzas?' : `¿Con qué te defiendes de ${eligiendo.tecnica}, de ${eligiendo.de}? Ese ataque ya no lo podrás esquivar.`}</Text>
              <ElegirTecnica
                clave={clave}
                onCancelar={() => setEligiendo(null)}
                onElegir={(t) => {
                  if (eligiendo === 'accion') setLanzas([...lanzas, t]);
                  else reaccionar(eligiendo, { defensa: 'tecnica', lanza: t });
                  setEligiendo(null);
                }}
              />
            </>
          ) : (
            <>
              <View style={styles.fila}>
                <Contador numero={quedanAcciones} nombre="acciones" />
                <Contador numero={total.quedan} nombre="de movimiento" />
                {paraMoverse !== undefined ? <Contador numero={total.quedanMover} nombre="para moverte o esquivar" alerta /> : null}
                <Contador numero={ataques.length} nombre={ataques.length === 1 ? 'ataque contra ti' : 'ataques contra ti'} alerta={ataques.length > 0} />
              </View>
              {combate.turno === 1 && combate.empieza ? <Text style={texto.cuerpo}>Empieza {combate.empieza === yo?.nombre ? 'tu personaje' : combate.empieza}.</Text> : null}
              {aMano ? null : ataques.map((a) => (
                <Text key={a.id} style={[texto.cuerpo, { color: paleta.sello }]}>
                  {a.de} va a por ti con {a.tecnica}.
                </Text>
              ))}
              {!aMano || escrito.trim() ? (
                <TextInput
                  value={escrito}
                  onChangeText={setEscrito}
                  editable={!ocupado}
                  multiline
                  maxLength={4000}
                  accessibilityLabel="Lo que haces este turno"
                  placeholder="¿Qué haces? Escríbelo a tu manera: cómo te defiendes, qué lanzas y si te mueves."
                  placeholderTextColor={paleta.textoSuave}
                  style={[texto.cuerpo, styles.escribir, { borderColor: paleta.borde, backgroundColor: paleta.superficie }]}
                />
              ) : null}
              {aMano ? null : (
                <>
                  <Boton titulo="Declarar" cargando={ocupado} bloqueado={!escrito.trim()} motivoBloqueo="Escribe lo que haces." onPress={entender} />
                  <Boton titulo="Marcarlo a mano" variante="secundario" bloqueado={ocupado} onPress={() => setAMano(true)} />
                </>
              )}
              {aMano && avisos.length ? (
                <View style={[styles.avisos, { borderColor: paleta.sello, backgroundColor: paleta.superficie }]}>
                  {avisos.map((a) => (
                    <Text key={a} style={texto.cuerpo}>{a}</Text>
                  ))}
                </View>
              ) : null}
              {combate.mapa ? <MapaCombate mapa={combate.mapa} atacantes={ataques.map((a) => a.de)} /> : <Text style={texto.suave}>El narrador todavía no ha colocado a cada uno en el mapa.</Text>}

              {aMano ? (
              <>
              {ataques.map((a) => (
                <Reaccionar
                  key={a.id}
                  ataque={a}
                  defensa={combate.defensa}
                  // Lo que queda sin contar lo que ya gasta esta misma reacción.
                  quedan={{ ...cuenta(ataques.filter((x) => x !== a)), lanzas: lanzas.length }}
                  elegida={reacciones.get(a.id)}
                  onElegir={(d) => (d === 'tecnica' ? setEligiendo(a) : reaccionar(a, { defensa: d }))}
                />
              ))}

              <Text style={[styles.apartado, { color: paleta.texto }]}>¿Qué lanzas?</Text>
              {lanzas.length ? (
                <View style={styles.opciones}>
                  {lanzas.map((t, i) => (
                    <Opcion key={i} titulo={`${i + 1}. ${describir(t)}`} detalle="Toca para quitarla" elegida onPress={() => setLanzas(lanzas.filter((_, j) => j !== i))} />
                  ))}
                </View>
              ) : null}
              <Boton titulo="Añadir técnica" variante="secundario" bloqueado={quedanAcciones < 1} motivoBloqueo="No te quedan acciones." onPress={() => setEligiendo('accion')} />

              <Text style={[styles.apartado, { color: paleta.texto }]}>¿Te mueves?</Text>
              <View style={styles.opciones}>
                <Opcion titulo="No" elegida={cuando === null} onPress={() => moverse(null)} />
                {(['antes', 'despues'] as const).map((c) => (
                  <Opcion key={c} titulo={c === 'antes' ? 'Antes de actuar' : 'Después de actuar'} motivo={motivoSinMover(combate.mapa ?? null, total.quedanMover)} elegida={cuando === c} onPress={() => moverse(c)} />
                ))}
              </View>

              {guardar.error ? <Text style={[texto.cuerpo, { color: paleta.error }]}>{guardar.error.message}</Text> : null}
              <Text style={texto.suave}>{escrito.trim() ? 'Al terminar, lo que has escrito se envía al narrador.' : 'Después cuéntalo en el chat a tu manera; si algo va oculto, dilo ahí. Hasta que envíes el mensaje puedes cambiar todo esto.'}</Text>
              <Boton
                titulo={pendientes.length ? 'Declarar' : 'Listo'}
                cargando={guardar.isPending || (lanzas.length > 0 && opciones.isPending)}
                bloqueado={!!falta}
                motivoBloqueo={falta ?? undefined}
                onPress={declarar}
              />
              <Boton titulo="Prefiero escribirlo" variante="secundario" onPress={() => setAMano(false)} />
              </>
              ) : null}
              <Boton titulo="Cerrar" variante="secundario" bloqueado={ocupado} onPress={cerrar} />
            </>
          )}
        </ScrollView>

        {ahora ? (
          <View style={styles.velo}>
            <View style={[styles.ventanita, { backgroundColor: paleta.fondo, borderColor: paleta.borde }]}>
              <ScrollView key={paso} contentContainerStyle={styles.cuerpo}>
                <Text style={[styles.apartado, { color: paleta.texto }]}>
                  {ahora.tipo === 'mover' ? '¿A dónde vas?' : ahora.tipo === 'esquiva' ? `Esquivas ${ahora.ataque.tecnica}, de ${ahora.ataque.de}` : ahora.tipo === 'ajustar' ? lanzaDe(ahora.de).nombre : describir({ ...lanzaDe(ahora.de), hacia: undefined })}
                </Text>
                {ahora.tipo === 'esquiva' ? (
                  <Esquivar
                    ataque={ahora.ataque}
                    mapa={mapaPara(ahora)}
                    elegido={reacciones.get(ahora.ataque.id)?.hacia ?? null}
                    onListo={(hacia) => {
                      const r: Reaccion = { defensa: 'esquiva', ...(hacia ? { hacia } : {}) };
                      const antes = reacciones.get(ahora.ataque.id)?.hacia;
                      // Lo que viene después se vuelve a concretar, si ya lo estaba.
                      if (antes && (antes.x !== hacia?.x || antes.y !== hacia?.y)) reaccionar(ahora.ataque, r);
                      seguir({ reacciones: new Map(reacciones).set(ahora.ataque.id, r) });
                    }}
                  />
                ) : ahora.tipo === 'mover' ? (
                  <Mover
                    mapa={mapaPara(ahora)}
                    elegido={mover}
                    onListo={(p) => {
                      setMover(p);
                      // Desde otro sitio se apunta distinto.
                      if (cuando === 'antes' && mover && (mover.x !== p.x || mover.y !== p.y)) setLanzas(sinSitio);
                      seguir({ mover: p });
                    }}
                  />
                ) : ahora.tipo === 'ajustar' ? (
                  <AjustarTecnica clave={clave} base={opciones.data!.tecnicas.find((x) => x.id === lanzaDe(ahora.de).id)!} lanza={lanzaDe(ahora.de)} onListo={(t) => concretar(ahora.de, t)} />
                ) : (
                  <ApuntarTecnica
                    clave={clave}
                    mapa={mapaPara(ahora)}
                    atacante={typeof ahora.de === 'number' ? undefined : ahora.de.de}
                    lanza={lanzaDe(ahora.de)}
                    onApuntar={(hacia) => concretar(ahora.de, { ...lanzaDe(ahora.de), hacia })}
                  />
                )}
                <Boton titulo="Volver" variante="secundario" onPress={atras} />
                {pendientes.length > 1 ? <Text style={[texto.suave, { textAlign: 'center' }]}>{paso! + 1} de {pendientes.length}</Text> : null}
              </ScrollView>
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

/** El mapa con el PJ en otro sitio y los segundos que le quedan para moverse. */
function conPJen(m: MapaPanel, p: Punto, segundos: number): MapaPanel {
  if (!m.tu) return m;
  const { z: _z, ...tu } = m.tu;
  return {
    ...m,
    tu: { ...tu, segundos, x: p.x, y: p.y, ...(p.z ? { z: p.z } : {}) },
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
function faltaEsquiva(ataque: Ataque, desde: Punto, hacia?: Punto): string | null {
  if (!hacia) return ataque.enElSitio ? null : 'Toca en el mapa hacia dónde esquivas.';
  const lejos = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
  if (ataque.area && lejos(ataque.area, hacia) <= ataque.area.radio + 0.05) return `Ahí sigues dentro del área (${ataque.area.radio} m).`;
  return lejos(desde, hacia) < 0.95 ? 'Tienes que moverte al menos 1 m.' : null;
}

const describir = (t: LanzaPlan) =>
  `${t.nombre}${t.variante ? ` (${t.variante})` : ''}${t.mejoras?.length ? ` + ${t.mejoras.map((m) => m.nombre).join(' + ')}` : ''}${t.cantidad ? ` × ${t.cantidad}` : ''}${t.objetos?.length ? ` con ${[...new Set(t.objetos)].map((n) => { const k = t.objetos!.filter((x) => x === n).length; return k > 1 ? `${k} ${n}` : n; }).join(', ')}` : ''}${t.hacia ? ` hacia (${Math.round(t.hacia.x)}, ${Math.round(t.hacia.y)})` : ''}`;

/** Un ataque contra ti y cómo reaccionas: una sola defensa por ataque. */
function Reaccionar({ ataque, defensa, quedan, elegida, onElegir }: { ataque: Ataque; defensa: PanelCombate['defensa']; quedan: { quedan: number; quedanMover: number; acciones: number; lanzas: number }; elegida?: Reaccion; onElegir: (d: Defensa) => void }) {
  const { paleta, texto } = useTema();
  const sinAcciones = quedan.acciones - quedan.lanzas < 1 ? 'No te quedan acciones.' : null;
  const motivos: Record<Defensa, string | null> = {
    esquiva: ataque.sinEsquiva ?? (ataque.enElSitio ? null : quedan.quedanMover < 1 ? 'No te queda movimiento para esquivar.' : null),
    bloqueo: defensa?.bloqueo ?? (quedan.quedan < 1 ? 'No te queda movimiento.' : sinAcciones),
    tecnica: sinAcciones,
    ninguna: null,
  };
  const detalles: Record<Defensa, string> = {
    esquiva: ataque.enElSitio ? 'Sin gastar (Kawamawari)' : '1 de movimiento',
    bloqueo: '1 acción y 1 de movimiento',
    tecnica: elegida?.lanza ? describir(elegida.lanza) : '1 acción',
    ninguna: 'Recibes el golpe',
  };
  return (
    <>
      <Text style={[texto.cuerpo, { color: paleta.sello }]}>
        {ataque.de} va a por ti con {ataque.tecnica}. ¿Qué haces?
      </Text>
      <View style={styles.opciones}>
        {(['esquiva', 'bloqueo', 'tecnica', 'ninguna'] as const).map((d) => (
          <Opcion key={d} titulo={NOMBRE[d]} detalle={detalles[d]} motivo={motivos[d]} elegida={elegida?.defensa === d} onPress={() => onElegir(d)} />
        ))}
      </View>
    </>
  );
}

/** Hacia dónde esquiva; con Kawamawari puede quedarse en el sitio. */
function Esquivar({ ataque, mapa, elegido, onListo }: { ataque: Ataque; mapa: MapaPanel; elegido: Punto | null; onListo: (hacia: Punto | null) => void }) {
  const { texto } = useTema();
  const [hacia, setHacia] = useState(elegido);
  const falta = faltaEsquiva(ataque, mapa.tu!, hacia ?? undefined);
  return (
    <>
      <Text style={texto.cuerpo}>{ataque.enElSitio ? 'Puedes esquivar sin moverte o gastar 1 de movimiento y tocar hacia dónde vas.' : 'Toca hacia dónde esquivas.'}</Text>
      <MapaConRuta mapa={mapa} atacantes={[ataque.de]} destino={hacia} onDestino={setHacia} />
      <Boton titulo={hacia ? 'Esquivar ahí' : ataque.enElSitio ? 'Esquivar sin moverme' : 'Esquivar'} bloqueado={!!falta} motivoBloqueo={falta ?? undefined} onPress={() => onListo(hacia)} />
      {hacia && ataque.enElSitio ? <Boton titulo="Esquivar sin moverme" variante="secundario" onPress={() => onListo(null)} /> : null}
    </>
  );
}

/** A dónde se mueve, con lo que le queda de movimiento. */
function Mover({ mapa, elegido, onListo }: { mapa: MapaPanel; elegido: Punto | null; onListo: (p: Punto) => void }) {
  const { texto } = useTema();
  const [hacia, setHacia] = useState(elegido);
  return (
    <>
      <Text style={texto.cuerpo}>Toca dónde quieres ir. Llegas a {metros(alcanceDe(mapa))} m con lo que te queda.</Text>
      <MapaConRuta mapa={mapa} destino={hacia} onDestino={setHacia} />
      <Boton titulo="Ir ahí" bloqueado={!hacia} motivoBloqueo="Toca un punto del mapa." onPress={() => onListo(hacia!)} />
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
  apartado: { fontFamily: fuentes.titulo, fontSize: 17 },
  velo: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, justifyContent: 'center', padding: espacio.m, backgroundColor: 'rgba(0,0,0,0.55)' },
  ventanita: { maxHeight: '92%', borderWidth: 2, borderRadius: radio.s, overflow: 'hidden' },
  escribir: { borderWidth: 1, borderRadius: radio.s, padding: espacio.m, minHeight: 96, textAlignVertical: 'top' },
  avisos: { gap: espacio.xs, padding: espacio.m, borderWidth: 1, borderRadius: radio.s },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
});
