import { CONCENTRARSE, ID_CHOQUE, ID_POSTURA, SEGUNDOS, SHUNPO, accionesDeLanza, desnivel, enSuSegundo, loQueNoLlega, partesDeArma } from '@shinobi/motor';
import { useIsMutating } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { claves, useDeclararTurno, useJugarSegundo, useLeerTurno, useMensajes, useOpcionesDeTurno, usePlanTurno, usePrevia, usePonerTate, useSoltarHilo, useTurnoEnCurso } from '@/api/consultas';
import type { DefensaCombate, DudaTecnica, LanzaPlan, LecturaTurno, MapaPanel, ModoChat, PanelCombate, PlanTurno, SegundoJugado } from '@/api/tipos';
import { AvisoDeGiro } from '@/components/aviso-de-giro';
import { Boton } from '@/components/boton';
import type { MensajePreparado } from '@/components/chat';
import { AvatarGuia, VOZ_SENSEI } from '@/components/guia-ninja';
import { FranjaDeClase, MarcoDeClase, type ClaseDeVentana } from '@/components/clase-de-ventana';
import { EstadoDeOtros } from '@/components/estado-de-otros';
import { Mapa } from '@/components/junto-al-mapa';
import { MapaCombate, alcanceDe, avisoDeLava, rutaHasta, type Punto } from '@/components/mapa-combate';
import { ComoTeDefiendes, KAWARIMI, conLaQueLlega, motivoDeNivel } from '@/components/como-te-defiendes';
import { AjustarTecnica, ApuntarTecnica, ElegirTecnica, SIN_CHAKRA, seAjusta } from '@/components/elegir-tecnica';
import { Opcion } from '@/components/opcion';
import { PrepararHerramientas, contarPreparadas, nombreDePreparada } from '@/components/preparar-herramientas';
import { useTema } from '@/components/tema';
import { TextoSensei } from '@/components/texto-sensei';
import { Ventanita } from '@/components/ventanita';
import { espacio, fuentes, radio } from '@/theme';

type Defensa = PlanTurno['reacciones'][number]['defensa'];
type Reaccion = Omit<PlanTurno['reacciones'][number], 'ataque'>;

const NOMBRE: Record<Defensa, string> = { esquiva: 'Esquivar', bloqueo: 'Bloquear', tecnica: 'Usar una técnica', ninguna: 'No defenderme' };

const COMO: Record<Defensa, string> = { esquiva: 'lo esquivas', bloqueo: 'lo bloqueas', tecnica: 'te defiendes con una técnica', ninguna: 'no te defiendes' };

/** Qué turno es: cambia con el turno y con los ataques que te llegan. */
const claveDe = (c: PanelCombate) => `${c.turno}:${(c.ataques ?? []).map((a) => a.id).join(',')}${(c.choques ?? []).join()}${c.enCurso ? `:s${c.enCurso.segundo}` : ''}`;
/** El turno se está jugando segundo a segundo y falta alguno por decidir. */
const aMedias = (c: PanelCombate | null) => !!c?.enCurso && !c.enCurso.acabado && c.enCurso.segundo < SEGUNDOS;

/**
 * El turno del jugador en combate (Ivan, 22-12-2026). Al empezar, una ventana que solo enseña las
 * acciones que tiene y el mapa. Lo que manda después en el chat pasa por aquí: Haiku lo lee, salen
 * las ventanitas y, resueltas, vuelve al chat (`mensaje`) y se envía al narrador.
 */
export function useGuiaTurno(modo: ModoChat, combate: PanelCombate | null) {
  const propios = useIsMutating({ mutationKey: claves.turno(modo) });
  const ocupado = useTurnoEnCurso(modo) !== null || propios > 0;
  const clave = combate ? claveDe(combate) : null;
  /** El turno cuya guía visual ya ha cerrado; con el narrador contestando se esconde, pero no cuenta. */
  const [vista, setVista] = useState<string | null>(null);
  if (!clave && vista) setVista(null);
  const leer = useLeerTurno();
  /** Lo que ha mandado y se está resolviendo. */
  const [escrito, setEscrito] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<MensajePreparado | null>(null);
  /** El segundo que se acaba de jugar, mientras mira cómo ha quedado. */
  const [jugado, setJugado] = useState<SegundoJugado | null>(null);
  /** Ha cerrado las ventanas de un segundo para mirar el chat, o el turno ya jugado va al narrador. */
  const [apartada, setApartada] = useState<string | null>(null);
  const enCurso = combate?.enCurso;
  return {
    situacion: !!clave && clave !== vista && !ocupado && !enCurso,
    ocupado,
    jugado,
    alJugar: setJugado,
    /** Mirado el resultado: al segundo siguiente. */
    seguir: () => setJugado(null),
    apartada: apartada === clave,
    apartar: () => {
      setJugado(null);
      setApartada(clave);
    },
    volver: () => setApartada(null),
    /** Los tres segundos ya están jugados: el narrador los cuenta. */
    alNarrador: () => {
      if (!enCurso) return;
      setJugado(null);
      setApartada(clave);
      setMensaje({ texto: enCurso.texto, enviar: true });
    },
    /** Declarado: desde aquí, segundo a segundo. */
    declarado: () => setEscrito(null),
    cerrarSituacion: () => setVista(clave),
    escrito,
    leer,
    empezar: (texto: string) => {
      // El turno ya está declarado: sin acabar, se vuelve a sus ventanas; acabado, va al narrador.
      if (enCurso) {
        setMensaje({ texto, enviar: !aMedias(combate) });
        return setApartada(aMedias(combate) ? null : clave);
      }
      setEscrito(texto);
      leer.mutate(texto, {
        onSuccess: (r) => {
          if (!r.directo) return;
          setMensaje({ texto, enviar: true });
          setEscrito(null);
        },
      });
    },
    /** enviar: al narrador; si no, el texto vuelve al campo del chat. */
    acabar: (enviar: boolean) => {
      if (escrito) setMensaje({ texto: escrito, enviar });
      setEscrito(null);
    },
    mensaje,
    recogido: () => setMensaje(null),
  };
}

export function VentanasTurno({ combate, guia }: { combate: PanelCombate; guia: ReturnType<typeof useGuiaTurno> }) {
  const { leer, escrito, acabar } = guia;
  const clave = claveDe(combate);
  const opciones = useOpcionesDeTurno(clave);
  const parado = combate.enCurso;
  if (parado) {
    if (guia.jugado) return <SegundoVisto key={guia.jugado.segundo} jugado={guia.jugado} combate={combate} escrito={parado.texto} onSeguir={guia.jugado.acabado ? guia.alNarrador : guia.seguir} onCerrar={guia.apartar} />;
    if (guia.ocupado) return null;
    const quedan = aMedias(combate);
    if (guia.apartada)
      return quedan ? (
        <View style={{ padding: espacio.m }}>
          <Boton titulo={`Seguir con el segundo ${parado.segundo + 1}`} onPress={guia.volver} />
        </View>
      ) : null;
    if (!quedan) return <SegundoVisto jugado={{ segundo: parado.segundo, sucesos: parado.sucesos, acabado: true }} combate={combate} escrito={parado.texto} onSeguir={guia.alNarrador} onCerrar={guia.apartar} />;
    if (opciones.isPending) return <Leyendo escrito={parado.texto} />;
    return <GuiaTurno key={clave} clave={clave} combate={combate} escrito={parado.texto} lectura={loEscrito(combate, parado.segundo + 1, !!opciones.data?.defensas?.esquiva?.especialidad)} segundo={parado.segundo + 1} onJugado={guia.alJugar} onAcabar={guia.apartar} />;
  }
  if (escrito === null) return guia.situacion ? <Situacion clave={clave} combate={combate} onCerrar={guia.cerrarSituacion} /> : null;
  if (leer.isPending || opciones.isPending || leer.data?.directo) return <Leyendo escrito={escrito} onCancelar={() => acabar(false)} />;
  return <GuiaTurno clave={clave} combate={combate} escrito={escrito} lectura={leer.data ?? null} motivo={leer.error?.message} onAcabar={leer.data?.segundoASegundo ? (seguir) => (seguir ? guia.declarado() : acabar(false)) : acabar} />;
}

/** Lo que ya tenía declarado para ese segundo: aquí solo se concreta (Ivan: «no preguntarme por escrito, yo ya lo he escrito»). */
function loEscrito(combate: PanelCombate, segundo: number, kawarimi: boolean): LecturaTurno {
  const { acciones, reacciones } = combate.enCurso!;
  const llegan = (combate.ataques ?? []).filter((a) => (a.segundo ?? 1) === segundo);
  const suyas = reacciones.filter((r) => llegan.some((a) => a.id === r.ataque)).map(({ hacia: _, ...r }) => r);
  const enPostura = acciones.some((a) => a.lanza.id === ID_POSTURA && a.cae <= segundo);
  const lanza = acciones.filter((a) => a.cae === segundo).map((a) => a.lanza);
  return {
    reacciones: suyas,
    // Lo que ha salido después de declarar; si ya no puede hacer nada contra ello, no se pregunta. En Postura Defensiva, solo por el Kawarimi.
    sinReaccion: llegan.filter((a) => (!a.tarde || a.ilusion) && (!enPostura || (kawarimi && !a.ilusion)) && !suyas.some((r) => r.ataque === a.id)).map((a) => ({ ataque: a.id, parecidas: [] })),
    acciones: lanza.map(({ segundo: _, ...t }) => t),
    orden: [...llegan.map((a) => `ataque${a.id}`), ...lanza.map((_, i) => `accion${i}`), 'mover'],
  };
}

/** Cómo ha ido un segundo: primero, todos ya movidos y lo que va por el aire; al momento, cómo queda. */
function SegundoVisto({ jugado, combate, escrito, onSeguir, onCerrar }: { jugado: SegundoJugado; combate: PanelCombate; escrito: string; onSeguir: () => void; onCerrar: () => void }) {
  const { texto } = useTema();
  const [enElAire, setEnElAire] = useState(!!jugado.enElAire);
  useEffect(() => {
    if (!enElAire) return;
    const t = setTimeout(() => setEnElAire(false), 1800);
    return () => clearTimeout(t);
  }, [enElAire]);
  const mapa = (enElAire && jugado.enElAire) || combate.mapa;
  return (
    <Ventanita titulo={jugado.acabado ? 'Así acaba el turno' : `Así queda el segundo ${jugado.segundo}`} escrito={escrito} onAtras={onCerrar} onCerrar={onCerrar}>
      {mapa ? (
        <Mapa>
          <MapaCombate mapa={mapa} />
        </Mapa>
      ) : null}
      {jugado.sucesos.length ? jugado.sucesos.map((x, i) => <Text key={i} style={texto.cuerpo}>{x}</Text>) : <Text style={texto.cuerpo}>No pasa nada que veas, aparte de los movimientos del mapa.</Text>}
      <Boton titulo={jugado.acabado ? 'Que lo cuente el narrador' : `Ir al segundo ${jugado.segundo + 1}`} onPress={onSeguir} />
      {jugado.enElAire ? <Boton titulo="Verlo otra vez" variante="secundario" bloqueado={enElAire} motivoBloqueo="Lo estás viendo." onPress={() => setEnElAire(true)} /> : null}
      <EstadoDeOtros luchadores={combate.luchadores} />
    </Ventanita>
  );
}

/**
 * Con qué cuenta y cómo está el mapa, para saber qué escribir. Solo se elige, al empezar el combate
 * con Kōgu No Ketsugō, qué herramientas llevaba ya preparadas (Ivan, 22-12-2026) y, si tiene un arma
 * clavada con hilo, si lo suelta o lo lleva encima (Ivan, 23-12-2026).
 */
function DiceElSensei({ children }: { children: string }) {
  const { paleta } = useTema();
  return (
    <View style={[styles.sensei, { borderColor: paleta.sello, backgroundColor: paleta.superficie }]}>
      <AvatarGuia tamano={44} traje="sensei" borde={paleta.acento} />
      <View style={{ flex: 1 }}>
        <TextoSensei>{children}</TextoSensei>
      </View>
    </View>
  );
}

function Situacion({ clave, combate, onCerrar }: { clave: string; combate: PanelCombate; onCerrar: () => void }) {
  const { texto } = useTema();
  const { data: mensajes } = useMensajes('SESION');
  const ultimo = mensajes?.at(-1)?.contenido;
  const yo = combate.luchadores.find((l) => l.bando === 'pj');
  const quedan = (x?: { usadas: number; max: number }) => (x ? x.max - x.usadas : 3);
  const paraMoverse = yo?.movimiento?.paraMoverse;
  const [eligiendo, setEligiendo] = useState(false);
  const escribir = <Boton titulo="Escribir mi turno" onPress={onCerrar} />;
  const preparar = combate.preparar ? <PrepararHerramientas clave={clave} eligiendo={eligiendo} onElegir={setEligiendo} children={escribir} /> : null;
  if (preparar && eligiendo)
    return (
      <Ventanita titulo="Herramientas preparadas" onAtras={() => setEligiendo(false)} onCerrar={onCerrar}>
        {preparar}
      </Ventanita>
    );
  return (
    <Ventanita titulo={combate.turno === 1 ? 'Empieza el combate' : `Turno ${combate.turno}`} onAtras={onCerrar} onCerrar={onCerrar}>
      {/* En la lección de la academia, lo que acaba de decir Claude sensei: esta ventana tapa el chat. */}
      {ultimo?.startsWith(VOZ_SENSEI) ? <DiceElSensei>{ultimo.slice(VOZ_SENSEI.length)}</DiceElSensei> : null}
      <View style={styles.fila}>
        <Contador numero={quedan(yo?.acciones)} nombre="acciones" />
        <Contador numero={quedan(yo?.movimiento)} nombre="de movimiento" />
        {paraMoverse !== undefined ? <Contador numero={paraMoverse} nombre="para moverte o esquivar" alerta /> : null}
      </View>
      {combate.orden && combate.orden.length > 1 ? <Text style={texto.suave}>Declaráis en este orden: {combate.orden.map((n) => (n === yo?.nombre ? 'tú' : n)).join(', ')}.</Text> : null}
      {combate.despuesDeTi?.length ? (
        <Text style={texto.cuerpo}>
          {combate.despuesDeTi.join(' y ')} {combate.despuesDeTi.length > 1 ? 'declaran' : 'declara'} después que tú: contra lo que te lance{combate.despuesDeTi.length > 1 ? 'n' : ''} este turno solo te defiende la Postura Defensiva, que gasta 1 acción.
        </Text>
      ) : null}
      {(combate.ataques ?? []).filter((a) => a.segundo).map((a) => <Text key={a.id} style={texto.cuerpo}>{`Segundo ${a.segundo}: te llega ${a.tecnica}, de ${a.de}.`}</Text>)}
      {combate.enMarcha?.length ? <Text style={texto.suave}>También van por el aire: {combate.enMarcha.join('; ')}.</Text> : null}
      {combate.choques?.map((x) => <Text key={x} style={texto.cuerpo}>{x}</Text>)}
      {combate.mapa?.tu?.cayendo ? <Text style={texto.cuerpo}>{combate.mapa.tu.cayendo}</Text> : null}
      {combate.mapa ? (
        <Mapa>
          <MapaCombate mapa={combate.mapa} atacantes={(combate.ataques ?? []).map((a) => a.de)} />
        </Mapa>
      ) : (
        <Text style={texto.suave}>El narrador todavía no ha colocado a cada uno en el mapa.</Text>
      )}
      {combate.preparadas?.length ? (
        <Text style={texto.suave}>
          Llevas preparado: {contarPreparadas(combate.preparadas).map((x) => `${x.cuantas > 1 ? `${x.cuantas} × ` : ''}${nombreDePreparada(x.nombre)}`).join(', ')}.
        </Text>
      ) : null}
      <Hilos mapa={combate.mapa} />
      <Tate tate={combate.tate} />
      {preparar ?? escribir}
      <EstadoDeOtros luchadores={combate.luchadores} />
    </Ventanita>
  );
}

/** El hilo de cada arma tuya clavada: llevarlo encima o soltarlo, que lo deja clavado donde estás. No gasta nada. */
function Hilos({ mapa }: { mapa: PanelCombate['mapa'] }) {
  const { paleta, texto } = useTema();
  const cambiar = useSoltarHilo();
  const suyas = (mapa?.clavadas ?? []).filter((k) => k.decide);
  if (!suyas.length) return null;
  return (
    <>
      {suyas.map((k) => {
        const elegir = (suelta: boolean) => {
          if (suelta !== !!k.suelto && !cambiar.isPending) cambiar.mutate({ numero: k.id, suelta });
        };
        return (
          <View key={k.id} style={{ gap: espacio.xs }}>
            <Text style={texto.cuerpo}>
              Hilo de {partesDeArma(k.nombre).arma} (n.º {k.id})
            </Text>
            <View style={styles.fila}>
              <Opcion titulo="Llevarlo encima" detalle="Puedes tirar de él" elegida={!k.suelto} onPress={() => elegir(false)} />
              <Opcion titulo={k.suelto ? 'Dejarlo suelto' : 'Soltarlo aquí'} detalle={k.suelto ? 'Sigue clavado en el suelo' : 'Queda clavado donde estás'} elegida={!!k.suelto} onPress={() => elegir(true)} />
            </View>
          </View>
        );
      })}
      {cambiar.error ? <Text style={[texto.cuerpo, { color: paleta.error }]}>{cambiar.error.message}</Text> : null}
    </>
  );
}

/** Kikaichū No Tate: que los insectos paren los golpes o no. No gasta nada. */
function Tate({ tate }: { tate: PanelCombate['tate'] }) {
  const { paleta, texto } = useTema();
  const poner = usePonerTate();
  if (!tate) return null;
  const elegir = (activo: boolean) => {
    if (activo !== tate.activo && !poner.isPending) poner.mutate(activo);
  };
  return (
    <View style={{ gap: espacio.xs }}>
      <Text style={texto.cuerpo}>Kikaichū No Tate ({tate.enjambres} {tate.enjambres === 1 ? 'enjambre' : 'enjambres'} dentro)</Text>
      <View style={styles.fila}>
        <Opcion titulo="Que te protejan" detalle="Cada golpe te cuesta 1 o 2 enjambres y los mismos Tenketsu" elegida={tate.activo} onPress={() => elegir(true)} />
        <Opcion titulo="Guardarlos" detalle="Los golpes te llegan directos" elegida={!tate.activo} onPress={() => elegir(false)} />
      </View>
      {poner.error ? <Text style={[texto.cuerpo, { color: paleta.error }]}>{poner.error.message}</Text> : null}
    </View>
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

/** Qué se decide en cada una (Ivan, 28-12-2026). */
/** Girar es del clan: lo demás pide deshacer antes el Tsūga (motor, tsuga.ts). */
const delClan = (t: LanzaPlan) => t.id.startsWith('INUZ');
const CLASE: Partial<Record<Paso['tipo'], ClaseDeVentana>> = { segundo: 'moverte', mover: 'moverte', apuntar: 'apuntar', esquiva: 'esquivar', defensa: 'defenderte', reaccion: 'defenderte', ajustar: 'como' };

type Ataque = NonNullable<PanelCombate['ataques']>[number];
/** Una técnica de este turno; sin `t`, no se lanza (o aún no se sabe cuál es: `duda`). */
type Accion = { t?: LanzaPlan; duda?: DudaTecnica; /** El Choque que pide el ninjutsu con el que se defiende (normas 13.7): se quita si cambia de defensa. */ puesta?: true };
const esChoque = (x: Accion) => x.t?.id === ID_CHOQUE && !x.t.clon;
/** Añade Choque si se defiende con un ninjutsu y no lo había puesto. */
const conChoque = (lista: Accion[], hace: boolean): Accion[] => (hace && !lista.some(esChoque) ? [...lista, { t: { id: ID_CHOQUE, nombre: 'Choque' }, puesta: true }] : lista);
/** Una ventanita. `de`: el ataque del que se defiende o el número de su acción. */
type Paso = { clave: string } & (
  | { tipo: 'aMano' | 'mover' | 'giro' }
  | { tipo: 'aviso'; lineas: string[] }
  | { tipo: 'reaccion' | 'esquiva' | 'defensa'; ataque: Ataque }
  | { tipo: 'duda'; de: number }
  | { tipo: 'segundo'; segundo: number }
  | { tipo: 'ajustar' | 'apuntar'; de: Ataque | number }
);

/**
 * El turno por ventanitas (idea de Ivan, 22-12-2026). El jugador manda en el chat TODO lo que quiere
 * hacer y aquí se resuelve cada cosa, una ventanita por cada una. Primero, lo que no está claro.
 * Luego, un aviso sin nada que elegir: lo que se queda fuera si no llegan las acciones (lo último que
 * ha escrito). Después, segundo a segundo (Ivan, 27-12-2026): con qué mejoras, variante o armas usa la técnica de ese
 * segundo, a dónde se mueve en él, aunque no lo haya escrito, y hacia dónde esquiva o apunta. Ahí no se añaden acciones: solo lo que escribió. Si Haiku no contesta (`lectura` null), se
 * pregunta todo. Las reglas las comprueba el motor (combate/plan.ts).
 *
 * Si el turno se para en cada segundo (Ivan, 29-12-2026), primero solo sale lo que falta por saber y se declara; después,
 * `segundo` es el que toca y esto se repite con lo de ese segundo, sobre el mapa como ha quedado de verdad.
 */
function GuiaTurno({ clave, combate, escrito, lectura, motivo, segundo: parada, onJugado, onAcabar }: { /** El segundo que se decide, con el turno ya declarado. */ segundo?: number; onJugado?: (x: SegundoJugado) => void; clave: string; combate: PanelCombate; escrito: string; lectura: LecturaTurno | null; motivo?: string; onAcabar: (enviar: boolean) => void }) {
  const { paleta, texto } = useTema();
  const planear = usePlanTurno();
  const declarar = useDeclararTurno(() => onAcabar(true));
  const jugar = useJugarSegundo((x) => onJugado?.(x));
  /** Falta declararlo: lo de cada segundo se elige después. */
  const declara = !parada && !!lectura?.segundoASegundo;
  const guardar = parada ? jugar : declara ? declarar : planear;
  const opciones = useOpcionesDeTurno(clave);
  const ataques = (combate.ataques ?? []).filter((a) => !parada || (a.segundo ?? 1) === parada);
  const yo = combate.luchadores.find((l) => l.bando === 'pj');
  const [susReacciones, setReacciones] = useState(
    () =>
      new Map<number, Reaccion>([
        ...(lectura?.reacciones ?? []).map(({ ataque, ...r }): [number, Reaccion] => [ataque, r]),
      ]),
  );
  /** Defenderse así de ese ataque pide lanzar antes Choque. */
  const pideChoque = (a: Ataque, r?: Reaccion) => r?.defensa === 'tecnica' && !!r.lanza?.choca && !a.conChoque;
  const [susAcciones, setAcciones] = useState<Accion[]>(() => conChoque((lectura?.acciones ?? []).map((x) => ('duda' in x ? { duda: x } : { t: x })), ataques.some((a) => pideChoque(a, susReacciones.get(a.id)))));
  /** El combate va por segundos: cada uno, con su ventana. Los de antes, con un solo destino para todo el turno. */
  const porSegundos = !!combate.orden;
  const [suMovimiento, setCuando] = useState<'antes' | 'despues' | null>(porSegundos ? null : (lectura?.cuando ?? null));
  const [mover, setMover] = useState<Punto | null>(null);
  /** A dónde va en cada segundo, él o un clon suyo. */
  const [susPasos, setPasos] = useState<NonNullable<PlanTurno['pasos']>>([]);
  /** Las ventanitas ya resueltas, en orden: «Volver» deshace la última. */
  const [hechas, setHechas] = useState<string[]>([]);
  /** Buscando una técnica en la lista. */
  const [eligiendo, setEligiendo] = useState(false);

  const libres = yo?.movimiento ? yo.movimiento.max - yo.movimiento.usadas : 3;
  /** Inmovilizado unos segundos: menos para moverse y esquivar; bloquear, igual. */
  const paraMoverse = yo?.movimiento?.paraMoverse;
  const libresAccion = yo?.acciones ? yo.acciones.max - yo.acciones.usadas : 3;

  /** El de antes que llega a la vez y del que ya se defiende igual: esa defensa vale para los dos (motor, segundos.ts). */
  const conElDe = (a: Ataque, lista: Map<number, Reaccion>, r = lista.get(a.id)): Ataque | undefined =>
    a.segundo === undefined || !r || r.defensa === 'ninguna'
      ? undefined
      : ataques.slice(0, ataques.indexOf(a)).find((x) => {
          const suya = lista.get(x.id);
          return x.segundo === a.segundo && suya?.defensa === r.defensa && (r.defensa !== 'tecnica' || (suya.lanza?.id === r.lanza?.id && suya.lanza?.clon === r.lanza?.clon));
        });

  /** Si no llega para todo, sobra lo último que ha escrito (motor, loQueNoLlega). */
  /** El primer ataque con el que choca: Choque se cuenta con él, no aparte. */
  const choca = ataques.find((a) => pideChoque(a, susReacciones.get(a.id)));
  /** Lo que gasta cada acción, con las que deja pasar si espera a un segundo (motor, plan.ts), y en qué segundo va. */
  const conEsperas = (lista: Accion[], defensas: Map<number, Reaccion>) => {
    if (parada) return lista.map((x) => ({ gasta: x.t ? gastaDe(x.t) : 0, desde: parada, segundo: parada, trasBloquear: false }));
    const suya = (a: Ataque) => (conElDe(a, defensas) ? undefined : defensas.get(a.id));
    // Bloquear gasta la acción de su segundo: ahí no lanza nada (motor, enSuSegundo).
    const bloquea = porSegundos ? ataques.filter((a) => suya(a)?.defensa === 'bloqueo').map((a) => a.segundo ?? 1) : [];
    const contra = ataques.flatMap((a) => (suya(a)?.defensa === 'tecnica' ? [{ ...(suya(a)!.lanza ?? { id: '' }), segundo: undefined }] : []));
    const todas = [...contra, ...lista.flatMap((x) => x.t ?? [])];
    const sinBloquear = enSuSegundo(todas);
    const lugares = enSuSegundo(todas, bloquea).map((x, i) => ({ ...x, trasBloquear: x.desde > sinBloquear[i]!.desde })).slice(contra.length);
    return lista.map((x) => (x.t ? lugares.shift()! : { gasta: 0, desde: 1, segundo: 1, trasBloquear: false }));
  };
  const suyas = conEsperas(susAcciones, susReacciones);
  const gastos = [
    ...ataques.map((a) => {
      const r = conElDe(a, susReacciones) ? undefined : susReacciones.get(a.id);
      const moverse = r?.defensa === 'esquiva' && (!!r.hacia || !a.enElSitio);
      return { clave: `ataque${a.id}`, acciones: r?.defensa === 'tecnica' ? gastaDe(r.lanza) + (a === choca ? 1 : 0) : r?.defensa === 'bloqueo' ? 1 : 0, movimiento: moverse || r?.defensa === 'bloqueo' ? 1 : 0, moverse };
    }),
    ...susAcciones.map((x, i) => ({ clave: `accion${i}`, acciones: x.t && !(esChoque(x) && (choca || x.puesta)) ? suyas[i]!.gasta : 0, movimiento: 0 })),
    { clave: 'mover', acciones: 0, movimiento: suMovimiento ? 1 : 0, moverse: true },
  ];
  const lugar = (k: string) => {
    const i = lectura?.orden.indexOf(k) ?? -1;
    return i < 0 ? Infinity : i;
  };
  const enOrden = lectura ? gastos.map((g, i) => ({ g, i })).sort((a, b) => (lugar(a.g.clave) === lugar(b.g.clave) ? a.i - b.i : lugar(a.g.clave) - lugar(b.g.clave))).map((x) => x.g) : gastos;
  const noLlega = loQueNoLlega(enOrden, { acciones: libresAccion, movimiento: libres, paraMoverse });
  /** Sigue en el Tsūga: cada segundo se dice y se puede deshacer (Ivan, 29-12-2026). */
  const giro = parada ? combate.giro : undefined;
  const [deshace, setDeshace] = useState(false);
  /** Girando no puede: si lo deshace, pasa al segundo siguiente; si no, no lo hace. */
  const girandoNo = (x: Accion) => !!giro && !!x.t && !x.t.clon && !delClan(x.t);
  /** Si se cae una defensa, también para los que llegaban a la vez. */
  const fuera = [...noLlega, ...ataques.filter((a) => noLlega.includes(`ataque${conElDe(a, susReacciones)?.id}`)).map((a) => `ataque${a.id}`)];
  const reacciones = new Map([...susReacciones].map(([id, r]): [number, Reaccion] => [id, fuera.includes(`ataque${id}`) ? { defensa: 'ninguna' } : r]));
  const sigueChocando = ataques.some((a) => pideChoque(a, reacciones.get(a.id)));
  const acciones = susAcciones.map((x, i): Accion => (fuera.includes(`accion${i}`) || girandoNo(x) || (x.puesta && !sigueChocando) ? { ...x, t: undefined } : x));
  const cuando = fuera.includes('mover') ? null : suMovimiento;

  /** Lo que gasta y dónde deja al PJ lo que hace contra esos ataques. */
  const cuenta = (lista: Ataque[]) => {
    let gasto = 0;
    /** De esas, las de esquivar. */
    let esquivas = 0;
    /** Acciones: bloqueos y técnicas con las que se defiende. */
    let usadas = 0;
    let sitio: Punto | null = combate.mapa?.tu ?? null;
    for (const a of lista) {
      const r = reacciones.get(a.id);
      if (!r || r.defensa === 'ninguna' || conElDe(a, reacciones)) continue;
      if (r.defensa === 'tecnica') {
        usadas += gastaDe(r.lanza);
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
    return {
      quedan,
      quedanMover: paraMoverse === undefined ? quedan : Math.max(0, Math.min(quedan, paraMoverse - esquivas)),
      acciones: libresAccion - usadas,
      sitio,
    };
  };
  const total = cuenta(ataques);
  /** Acciones que gasta lo que lanza. */
  const enSegundos = conEsperas(acciones, reacciones);
  /** El mapa de cada segundo, con lo que ya ha decidido (servidor, previa.ts). */
  const previa = usePrevia(
    clave,
    [
      ...ataques.flatMap((a) => {
        const r = conElDe(a, reacciones) ? undefined : reacciones.get(a.id);
        return r?.defensa === 'tecnica' && r.lanza ? [{ t: r.lanza, segundo: a.segundo ?? 1 }] : [];
      }),
      ...acciones.flatMap((x, i) => (x.t ? [{ t: x.t, segundo: enSegundos[i]!.segundo }] : [])),
    ],
    [...susPasos, ...ataques.flatMap((a) => (reacciones.get(a.id)?.hacia && !conElDe(a, reacciones) ? [{ segundo: a.segundo ?? 1, hacia: reacciones.get(a.id)!.hacia! }] : []))],
    porSegundos && !!combate.mapa?.tu,
  );
  /** A dónde lo ha llevado ya su Tsūga (a él o a su Ninken) en ese segundo: desde ahí no anda más. */
  const llevado = (segundo: number, quien = yo?.nombre): Punto | undefined => (quien ? previa.segundos[segundo - 1]?.sitios[quien] : undefined);
  const pasosDados = susPasos.filter((x) => !llevado(x.segundo, x.clon));
  const lanzadas = enSegundos.reduce((s, x) => s + x.gasta, 0);
  /** Desde qué segundo está en Postura Defensiva: esquiva o bloquea sola lo que le llegue a partir de él (Ivan, 1-1-2027). */
  const suPostura = acciones.findIndex((x) => x.t?.id === ID_POSTURA);
  const posturaDesde = parada ? (suPostura >= 0 || (combate.enCurso?.acciones ?? []).some((x) => x.lanza.id === ID_POSTURA && x.cae <= parada) ? 1 : Infinity) : suPostura < 0 ? Infinity : porSegundos ? enSegundos[suPostura]!.segundo : 1;
  const enPostura = (segundo = 1) => segundo >= posturaDesde;
  const antesChoque = choca && susAcciones.some((x) => x.puesta) && sigueChocando;
  /** Lo que se queda fuera y lo que pierde por no usarlo: se avisa, no se elige. */
  const avisos = (): string[] => {
    if (parada) return fuera.length ? ['No te da para todo lo de este segundo: se queda fuera lo último que habías escrito.'] : [];
    const nombre = (k: string) => {
      const ataque = ataques.find((a) => k === `ataque${a.id}`);
      return ataque ? `defenderte de ${ataque.tecnica}, de ${ataque.de}` : k === 'mover' ? 'moverte' : susAcciones[Number(k.slice('accion'.length))]!.t!.nombre;
    };
    const cuantas = (n: number, una: string, varias: string) => (n > 0 ? `${n} ${n === 1 ? una : varias}` : null);
    // A mano ya ha visto lo que le quedaba.
    const sinUsar = !lectura
      ? []
      : [cuantas(total.acciones - lanzadas, 'acción', 'acciones'), cuando || quieto || porSegundos ? null : cuantas(total.quedan, 'de movimiento', 'de movimiento')].filter(Boolean);
    return [
      ...(fuera.length ? [`No te da para todo. Se queda fuera lo último que has escrito: ${fuera.map(nombre).join('; ')}.`] : []),
      ...(lectura?.sinReaccion ?? []).flatMap((x) => {
        const a = ataques.find((y) => y.id === x.ataque);
        return a && !x.duda ? [`No has dicho cómo te defiendes de ${a.tecnica}, de ${a.de}: ${a.ilusion ? 'tiras para resistirlo.' : enPostura(a.segundo) ? 'lo hace sola tu Postura Defensiva.' : a.tarde ? 'declaraste antes que él, así que lo recibes.' : 'lo recibes.'}`] : [];
      }),
      ...ataques.flatMap((a) => {
        const otro = conElDe(a, reacciones);
        return otro ? [`${a.tecnica}, de ${a.de}, llega en el mismo segundo que ${otro.tecnica}, de ${otro.de}: la misma defensa vale para los dos.`] : [];
      }),
      ...acciones.flatMap((x, i) => (x.t && enSegundos[i]!.trasBloquear && enSegundos[i]!.segundo <= SEGUNDOS ? [`Bloquear gasta la acción de su segundo: ${x.t.nombre} va en el ${enSegundos[i]!.desde}.`] : x.t?.segundo && enSegundos[i]!.gasta > gastaDe(x.t) ? [`Esperas al segundo ${x.t.segundo} para ${x.t.nombre}.`] : [])),
      ...(antesChoque ? [`Para chocar con ${choca.tecnica} lanzas antes Choque, que gasta 1 acción más.`] : []),
      ...(lectura?.sinMover ? [lectura.sinMover] : []),
      ...(sinUsar.length ? [`No has usado ${sinUsar.join(' ni ')}: se ${sinUsar.length > 1 || !/^1 /.test(sinUsar[0]!) ? 'pierden' : 'pierde'}.`] : []),
    ];
  };

  const enMapa = !!combate.mapa?.tu;
  const quieto = combate.mapa?.tu?.motivo;
  const concretarTecnica = (t: LanzaPlan, de: Ataque | number): Paso[] => {
    const id = typeof de === 'number' ? `accion${de}` : `ataque${de.id}`;
    return [
      ...(seAjusta(opciones.data?.tecnicas.find((x) => x.id === t.id)) ? [{ clave: `ajustar:${id}`, tipo: 'ajustar' as const, de }] : []),
      ...(t.apunta && enMapa ? [{ clave: `apuntar:${id}`, tipo: 'apuntar' as const, de }] : []),
    ];
  };
  // Si no ha dicho cómo se defiende, se le pregunta: no defenderse es una opción más (Ivan, 29-12-2026).
  // Ni con todas sus mejoras llega: tampoco vale lo que había escrito.
  const noLlegaEsquiva = (a: Ataque) => (enPostura(a.segundo) && opciones.data?.defensas?.esquiva?.especialidad ? null : motivoDeNivel(opciones.data?.defensas?.esquiva, a.nivel));
  const preguntar = lectura ? ataques.filter((a) => lectura.sinReaccion.some((x) => x.ataque === a.id) || (lectura.reacciones.some((x) => x.ataque === a.id && x.defensa === 'esquiva') && !!noLlegaEsquiva(a))) : ataques;
  const pasoMover: Paso = { clave: 'mover', tipo: 'mover' };
  const lineas = avisos();
  const concretar = (x: Accion, de: number) => (x.t ? concretarTecnica(x.t, de) : []);
  const alEsquivar = (ataque: Ataque): Paso[] => (reacciones.get(ataque.id)?.defensa === 'esquiva' && !conElDe(ataque, reacciones) && enMapa && !quieto ? [{ clave: `esquiva${ataque.id}`, tipo: 'esquiva', ataque }] : []);
  /** Con qué cuenta para esa defensa: si ya la activa contra otro de antes, va puesta y no se le añade nada. */
  const susDefensas = (a: Ataque, defensa: 'esquiva' | 'bloqueo'): DefensaCombate | undefined => {
    const d = opciones.data?.defensas?.[defensa];
    const antes = ataques.slice(0, ataques.indexOf(a)).map((x) => reacciones.get(x.id)).find((r) => r?.defensa === defensa && r.especialidad !== KAWARIMI);
    // La bandana solo para un golpe: si ya va en otro, aquí no sale.
    const yaVa = ataques.some((x) => x.id !== a.id && reacciones.get(x.id)?.bandana);
    if (!d || d.activa || !antes) return d && yaVa ? { ...d, bandana: undefined } : d;
    return { ...d, activa: true, chakra: 0, valor: d.valor + d.mejoras.reduce((n, m) => n + (antes.mejoras?.some((x) => x.indice === m.indice) ? m.sube : 0), 0), mejoras: [], ...(yaVa ? { bandana: undefined } : {}) };
  };
  /** Con qué mejoras esquiva o bloquea, y el Kawarimi o Uchi Mawashi (Ivan, 29-12-2026). */
  const alActivar = (ataque: Ataque): Paso[] => {
    const r = reacciones.get(ataque.id);
    if ((r?.defensa !== 'esquiva' && r?.defensa !== 'bloqueo') || conElDe(ataque, reacciones)) return [];
    const d = susDefensas(ataque, r.defensa);
    return d && (d.mejoras.length || d.bandana || (d.especialidad && !motivoEspecialidad(d, ataque))) ? [{ clave: `defensa${ataque.id}:${r.defensa}`, tipo: 'defensa', ataque }] : [];
  };
  /** El Kawarimi pide la Postura Defensiva este turno: vale si va a entrar en ella. */
  const motivoEspecialidad = (d: DefensaCombate, a: Ataque) => (d.especialidad?.id === KAWARIMI && enPostura(a.segundo) ? null : (d.especialidad?.motivo ?? null));
  const alDefenderse = (ataque: Ataque): Paso[] => {
    const r = reacciones.get(ataque.id);
    return r?.defensa === 'tecnica' && r.lanza && !conElDe(ataque, reacciones) ? concretarTecnica(r.lanza, ataque) : [];
  };
  const es = (tipo: Paso['tipo']) => (p: Paso) => p.tipo === tipo;
  /** Por qué no puede moverse en ese segundo, o null. */
  const motivoSegundo = (segundo: number): string | null => {
    if (quieto) return quieto;
    if (llevado(segundo)) return 'Tu técnica corre todo lo que te queda de turno: ya no te mueves aparte.';
    const gasta = (a: Ataque) => (gastos.find((g) => g.clave === `ataque${a.id}`)?.movimiento ?? 0) > 0 && !fuera.includes(`ataque${a.id}`);
    if (ataques.some((a) => (a.segundo ?? 1) === segundo && gasta(a))) return 'Tu movimiento de este segundo lo gastas en defenderte.';
    if (acciones.some((x, i) => x.t?.id === CONCENTRARSE && enSegundos[i]!.desde <= segundo)) return 'Mientras te concentras no puedes moverte.';
    return total.quedanMover - pasosDados.filter((x) => !x.clon && x.segundo < segundo).length < 1 ? 'No te queda movimiento este turno.' : null;
  };
  /** Los clones a los que les queda movimiento en ese segundo. */
  const clonesQueAndan = (segundo: number): string[] => (combate.mapa?.posiciones ?? []).filter((q) => !llevado(segundo, q.nombre) && (q.anda?.segundos ?? 0) > pasosDados.filter((x) => x.clon === q.nombre && x.segundo < segundo).length).map((q) => q.nombre);
  /** Segundo a segundo (Ivan, 26 y 27-12-2026): todo lo de cada uno junto antes de pasar al siguiente: con qué, hacia dónde y, lo último, a dónde se mueve (28-12-2026). */
  const pasosPorSegundo = (): Paso[] => [
    ...(parada ? [parada] : Array.from({ length: SEGUNDOS }, (_, i) => i + 1)).flatMap((segundo): Paso[] => {
      const llegan = ataques.filter((a) => (a.segundo ?? 1) === segundo);
      return [
        ...llegan.flatMap(alActivar),
        ...llegan.flatMap(alDefenderse).filter(es('ajustar')),
        // En el segundo en que empieza: si la alarga, lo que va detrás se corre.
        ...acciones.flatMap((x, de) => (Math.min(SEGUNDOS, enSegundos[de]!.desde) === segundo ? concretar(x, de).filter(es('ajustar')) : [])),
        ...llegan.flatMap((a) => [...alEsquivar(a), ...alDefenderse(a).filter(es('apuntar'))]),
        ...acciones.flatMap((x, de) => (enSegundos[de]!.segundo === segundo ? concretar(x, de).filter(es('apuntar')) : [])),
        // Si en ese segundo no puede moverse nadie, no hay nada que elegir.
        ...(enMapa && (!motivoSegundo(segundo) || clonesQueAndan(segundo).length) ? [{ clave: `segundo${segundo}`, tipo: 'segundo' as const, segundo }] : []),
      ];
    }),
  ];
  const pasos: Paso[] = [
    ...(giro ? [{ clave: 'giro', tipo: 'giro' } as const] : []),
    // Lo que falta por saber.
    ...preguntar.map((ataque): Paso => ({ clave: `reaccion${ataque.id}`, tipo: 'reaccion', ataque })),
    ...acciones.flatMap((x, de): Paso[] => (x.duda ? [{ clave: `duda${de}`, tipo: 'duda', de }] : [])),
    ...(lectura ? [] : [{ clave: 'aMano', tipo: 'aMano' } as const]),
    // Si cambia lo que se queda fuera, se vuelve a avisar.
    ...(lineas.length ? [{ clave: `aviso${fuera.join()}`, tipo: 'aviso' as const, lineas }] : []),
    // Lo que hay que concretar, en el orden en que pasa.
    ...(declara
      ? []
      : porSegundos
      ? pasosPorSegundo()
      : [
          ...ataques.flatMap((a) => [...alActivar(a), ...alEsquivar(a), ...alDefenderse(a)]),
          // El Kōri Shunpō, antes de moverse: sus mejoras cambian hasta dónde llega.
          ...acciones.flatMap((x, de) => (x.t?.id === SHUNPO ? concretar(x, de) : [])),
          ...(cuando === 'antes' && enMapa ? [pasoMover] : []),
          ...acciones.flatMap((x, de) => (x.t?.id !== SHUNPO ? concretar(x, de) : [])),
          ...(cuando === 'despues' && enMapa ? [pasoMover] : []),
        ]),
  ];
  const ahora = pasos.find((p) => !hechas.includes(p.clave));
  const hecho = () => {
    setEligiendo(false);
    if (ahora) setHechas([...hechas, ahora.clave]);
  };
  /** Vuelve a la ventanita anterior que siga haciendo falta; desde la primera, al chat. */
  const anterior = hechas.findLastIndex((k) => pasos.some((p) => p.clave === k));
  const atras = () => {
    if (eligiendo) return setEligiendo(false);
    if (anterior < 0) return onAcabar(false);
    guardar.reset();
    setHechas(hechas.slice(0, anterior));
  };

  // Todo resuelto: se guarda (lo comprueba el motor) y el mensaje va al narrador.
  const mandar = (nada = false) => {
    const reaccionesDelPlan = ataques.flatMap((a) => (reacciones.has(a.id) ? [{ ataque: a.id, ...reacciones.get(a.id)! }] : []));
    const lanza = acciones.flatMap((x) => x.t ?? []);
    if (declara) return declarar.mutate({ texto: escrito, reacciones: reaccionesDelPlan, acciones: lanza });
    if (parada)
      return jugar.mutate({
        segundo: parada,
        reacciones: nada ? [] : reaccionesDelPlan,
        acciones: nada ? [] : lanza,
        pasos: nada ? [] : pasosDados,
        ...(deshace ? { dejaDeGirar: true } : {}),
      });
    planear.mutate(
      {
        reacciones: reaccionesDelPlan,
        ...(mover && cuando ? { mover, cuando } : {}),
        ...(pasosDados.length ? { pasos: pasosDados } : {}),
        ...(lanzadas ? { acciones: lanza } : {}),
      },
      { onSuccess: () => onAcabar(true) },
    );
  };
  const listo = !ahora;
  const mandado = useRef(false);
  useEffect(() => {
    if (listo && !mandado.current) mandar();
    mandado.current = listo;
  });

  /** El mapa con el PJ donde estará en ese momento y los segundos que puede gastar; `segundo`, el que se decide. */
  const mapaPara = (ataque: Ataque | null, moviendose = false, segundo = 1): MapaPanel => {
    const m = moviendose ? conShunpo(combate.mapa!, [...reacciones.values()].flatMap((r) => r.lanza ?? []).concat(acciones.flatMap((x) => x.t ?? []))) : combate.mapa!;
    if (porSegundos) {
      // Se apunta antes de lo que sale en ese segundo; se mueve o esquiva, después (moverse es lo último).
      const s = ataque ? (ataque.segundo ?? 1) : segundo;
      const como = previa.segundos[s - (moviendose ? 1 : 2)];
      const conLoSuyo = como ? { ...m, elementos: como.elementos, sombras: como.sombras } : m;
      return conClonesEn(conPJen(conLoSuyo, sitioEn(s - 1, ataque ?? undefined), 1), s - 1);
    }
    if (ataque) return conPJen(m, cuenta(ataques.slice(0, ataques.indexOf(ataque))).sitio!, 1);
    return conPJen(m, !moviendose && mover && cuando === 'antes' ? mover : total.sitio!, total.quedanMover);
  };
  /** Lo que ya ha puesto este turno en el mapa: una pared pequeña y pegada a él queda casi tapada por su ficha. */
  const yaPuesto = (p: Paso): string[] => {
    const s = segundoDe(p);
    if (s === null || !['apuntar', 'esquiva', 'segundo'].includes(p.tipo)) return [];
    const de = sitioEn(s - 1);
    return (previa.segundos[s - (p.tipo === 'apuntar' ? 2 : 1)]?.elementos ?? [])
      .filter((e) => !combate.mapa!.elementos.some((x) => x.nombre === e.nombre && x.x === e.x && x.y === e.y))
      .map((e) => `Ya está en el mapa: ${e.nombre.replace(` de ${yo?.nombre}`, '')}${e.ancho ? `, ${metros(e.ancho)} m de ancho` : ''}, a ${metros(Math.hypot(e.x - de.x, e.y - de.y))} m de ti${rumbo(de, e)}.`);
  };
  /** Dónde estará al acabar ese segundo, con lo que anda y lo que esquiva; `antesDe`: y con lo que ha esquivado en el siguiente antes de ese ataque. */
  const sitioEn = (segundo: number, antesDe?: Ataque): Punto => {
    let sitio: Punto = combate.mapa!.tu!;
    for (let s = 1; s <= SEGUNDOS; s++) {
      const va = s <= segundo ? llevado(s) : undefined;
      if (va) return va;
      if (s <= segundo) sitio = pasosDados.find((x) => x.segundo === s && !x.clon)?.hacia ?? sitio;
      for (const a of ataques.filter((x) => (x.segundo ?? 1) === s)) {
        if (a === antesDe || (s > segundo && !antesDe)) return sitio;
        sitio = (!conElDe(a, reacciones) && reacciones.get(a.id)?.hacia) || sitio;
      }
    }
    return sitio;
  };
  /** Los clones, donde los haya dejado hasta ese segundo. */
  const conClonesEn = (m: MapaPanel, segundo: number): MapaPanel => ({
    ...m,
    posiciones: m.posiciones.map((q) => {
      const va = llevado(segundo, q.nombre) ?? pasosDados.filter((x) => x.clon === q.nombre && x.segundo <= segundo).sort((a, b) => b.segundo - a.segundo)[0]?.hacia;
      return va ? { ...q, x: va.x, y: va.y, z: va.z } : q;
    }),
  });
  /** Lo elegido desde un segundo salía de donde estaba antes: se vuelve a tocar. */
  const olvidarDesde = (segundo: number, nuevos: NonNullable<PlanTurno['pasos']> = []) => {
    setPasos([...susPasos.filter((x) => x.segundo < segundo), ...nuevos]);
    setReacciones(new Map([...susReacciones].map(([id, r]) => ((ataques.find((a) => a.id === id)?.segundo ?? 1) > segundo && r.hacia ? [id, { ...r, hacia: undefined }] : [id, r]))));
  };
  /** Lo que hace en ese segundo. */
  const enElSegundo = (segundo: number): string[] => {
    const llegan = ataques.filter((a) => (a.segundo ?? 1) === segundo);
    const suyas = acciones.flatMap((x, i) => {
      const { segundo: acaba } = enSegundos[i]!;
      return x.t && segundo <= acaba && segundo > acaba - Math.max(1, gastaDe(x.t)) ? [{ t: x.t, sigue: segundo < acaba }] : [];
    });
    return [
        ...llegan.map((a) => `Te llega ${a.tecnica}, de ${a.de}: ${enPostura(segundo) && (reacciones.get(a.id)?.defensa ?? 'ninguna') === 'ninguna' ? 'se encarga tu Postura Defensiva' : COMO[reacciones.get(a.id)?.defensa ?? 'ninguna']}${conQue(reacciones.get(a.id))}.`),
        ...suyas.map(({ t, sigue }) => `${t.clon ? '' : 'Tu acción: '}${describir({ ...t, hacia: undefined, segundo: undefined })}${sigue ? ' (la preparas, sale después)' : ''}.`),
    ];
  };
  /** Lo mismo en dos o tres palabras, para la tira de los segundos. */
  const breve = (segundo: number): string[] => {
    if (parada && segundo !== parada) return segundo < parada ? ['Hecho'] : (combate.enCurso?.acciones ?? []).filter((x) => x.cae === segundo).map((x) => queLanza(x.lanza));
    const llegan = ataques.filter((a) => (a.segundo ?? 1) === segundo).map((a) => reacciones.get(a.id)?.defensa);
    return [
      ...new Set(llegan.map((d) => (!d ? '¿Te defiendes?' : d === 'ninguna' ? (enPostura(segundo) ? 'Te cubres' : 'Lo recibes') : NOMBRE_BREVE[d]))),
      ...acciones.flatMap((x, i) => (x.t && enSegundos[i]!.segundo === segundo ? [queLanza(x.t)] : [])),
      ...pasosDados.flatMap((x) => (x.segundo === segundo ? [x.clon ? `Va ${x.clon}` : 'Te mueves'] : [])),
    ];
  };
  /** El segundo del que es esta ventana, si es de uno. */
  const segundoDe = (p: Paso): number | null =>
    p.tipo === 'segundo' ? p.segundo : p.tipo === 'reaccion' || p.tipo === 'esquiva' || p.tipo === 'defensa' ? (p.ataque.segundo ?? 1) : p.tipo === 'ajustar' || p.tipo === 'apuntar' ? (typeof p.de === 'number' ? enSegundos[p.de]!.segundo : (p.de.segundo ?? 1)) : null;
  const lanzaDe = (de: Ataque | number) => (typeof de === 'number' ? acciones[de]!.t! : reacciones.get(de.id)!.lanza!);
  const reaccionar = (a: Ataque, r: Reaccion) => setReacciones(new Map(susReacciones).set(a.id, r));
  const ponerAccion = (de: number, x: Accion) => setAcciones(susAcciones.map((y, i) => (i === de ? { ...y, t: x.t } : y)));
  const ponerTecnica = (de: Ataque | number, t: LanzaPlan) => {
    if (typeof de === 'number') ponerAccion(de, { t });
    else {
      const r: Reaccion = { defensa: 'tecnica', lanza: t };
      reaccionar(de, r);
      setAcciones(conChoque(susAcciones, pideChoque(de, r)));
    }
    hecho();
  };
  const parecidas = ({ parecidas: ids, clon }: DudaTecnica, de: Ataque | number) =>
    (opciones.data?.tecnicas ?? [])
      .filter((t) => ids.includes(t.id))
      .map((t) => <Opcion key={t.id} titulo={t.nombre} detalle={SIN_CHAKRA.test(t.id) ? t.arbol : `${t.arbol} · ${t.chakra} de Chakra`} motivo={clon ? undefined : t.motivo} elegida={false} onPress={() => ponerTecnica(de, { id: t.id, nombre: t.nombre, apunta: t.apunta, ...(t.choca ? { choca: true } : {}), ...(t.gratis && !clon ? { gratis: true } : {}), ...(clon ? { clon } : {}) })} />);
  const buscar = (onElegir: (t: LanzaPlan) => void, contra?: Ataque) => <ElegirTecnica clave={clave} contra={contra} quedan={contra && cuenta(ataques.filter((x) => x !== contra)).acciones - lanzadas} onCancelar={() => setEligiendo(false)} onElegir={onElegir} />;

  if (!ahora)
    return guardar.error ? (
      <Ventanita titulo="No se puede así" escrito={escrito} onAtras={atras} onCerrar={() => onAcabar(false)}>
        <Text style={[texto.cuerpo, { color: paleta.error }]}>{guardar.error.message}</Text>
        <Boton titulo="Reintentar" onPress={() => mandar()} />
        {/* Lo que el motor no deja hacer no puede parar el turno. */}
        {parada ? <Boton titulo="No hacer nada este segundo" variante="secundario" onPress={() => mandar(true)} /> : null}
        {parada && anterior < 0 ? null : <Boton titulo={anterior < 0 ? 'Cambiar el mensaje' : 'Volver'} variante="secundario" onPress={atras} />}
      </Ventanita>
    ) : (
      <Leyendo escrito={escrito} titulo={parada ? `Segundo ${parada}…` : declara && combate.despuesDeTi?.length ? `${combate.despuesDeTi.join(' y ')} ${combate.despuesDeTi.length > 1 ? 'deciden' : 'decide'} qué hacer…` : undefined} />
    );

  const titulo = (): string => {
    switch (ahora.tipo) {
      case 'reaccion':
        return `${ahora.ataque.de} va a por ti con ${ahora.ataque.tecnica}${ahora.ataque.segundo ? ` (segundo ${ahora.ataque.segundo})` : ''}`;
      case 'duda':
        return '¿Qué técnica usas?';
      case 'aMano':
        return '¿Qué más haces?';
      case 'aviso':
        return 'Antes de seguir';
      case 'giro':
        return `Segundo ${parada}: sigues girando`;
      case 'mover':
        return '¿A dónde te mueves?';
      case 'segundo':
        return `Segundo ${ahora.segundo}: ${motivoSegundo(ahora.segundo) ? '¿se mueven los tuyos?' : '¿a dónde te mueves?'}`;
      case 'esquiva':
        return `${ahora.ataque.tecnica}, de ${ahora.ataque.de}: ¿hacia dónde esquivas?`;
      case 'defensa':
        return `${ahora.ataque.tecnica}, de ${ahora.ataque.de}: ¿cómo lo ${reacciones.get(ahora.ataque.id)?.defensa === 'bloqueo' ? 'bloqueas' : 'esquivas'}?`;
      case 'ajustar':
        return `${lanzaDe(ahora.de).nombre}: ¿cómo lo haces?`;
      case 'apuntar':
        return `${queLanza(lanzaDe(ahora.de))}: ¿a dónde lo lanzas?`;
    }
  };
  const contenido = (): ReactNode => {
    switch (ahora.tipo) {
      case 'reaccion': {
        const { ataque } = ahora;
        const leida = lectura?.sinReaccion.find((x) => x.ataque === ataque.id);
        if (eligiendo)
          return (
            <>
              <Text style={texto.cuerpo}>{ataque.ilusion ? '¿Con qué te ayudas a resistirla?' : '¿Con qué te defiendes? Ese ataque ya no lo podrás esquivar.'}{ataque.ilusion || ataque.conChoque || ataque.noChoca ? '' : ' Para chocar con un ninjutsu se lanza antes Choque, que gasta otra acción.'}</Text>
              {buscar((t) => ponerTecnica(ataque, t), ataque)}
            </>
          );
        return (
          <>
            <Text style={texto.cuerpo}>{leida?.duda ?? (enPostura(ataque.segundo) && !ataque.ilusion ? 'Tu Postura Defensiva se encarga sola, salvo que hagas otra cosa. ¿Qué haces?' : null) ?? (ataque.ilusion ? 'Es una ilusión: no se esquiva ni se bloquea. ¿Qué haces?' : '¿Cómo te defiendes?')}</Text>
            {leida?.parecidas.length ? <View style={styles.opciones}>{parecidas({ duda: '', ...leida }, ataque)}</View> : null}
            <Reaccionar
              ataque={ataque}
              defensa={combate.defensa}
              sinNivel={noLlegaEsquiva(ataque)}
              enPostura={enPostura(ataque.segundo)}
              // Lo que queda sin contar lo que ya gasta esta misma reacción.
              quedan={{ ...cuenta(ataques.filter((x) => x !== ataque)), lanzas: lanzadas }}
              gratis={(d) => d !== 'tecnica' && !!conElDe(ataque, reacciones, { defensa: d })}
              elegida={reacciones.get(ataque.id)}
              onElegir={(d) => {
                if (d === 'tecnica') return setEligiendo(true);
                reaccionar(ataque, { defensa: d });
                hecho();
              }}
            />
          </>
        );
      }
      case 'duda': {
        const { de } = ahora;
        const suDuda = acciones[de]!.duda!;
        const { duda, parecidas: ids, clon } = suDuda;
        if (eligiendo) return buscar((t) => ponerTecnica(de, t));
        return (
          <>
            <Text style={texto.cuerpo}>{duda}{!ids.length ? '' : clon ? ` Esto sí puede hacerlo ${clon}:` : ' ¿Es una de estas?'}</Text>
            {ids.length ? <View style={styles.opciones}>{parecidas(suDuda, de)}</View> : null}
            <Boton titulo={clon ? 'Hacer yo otra técnica' : 'Buscar entre mis técnicas'} variante={ids.length ? 'secundario' : 'principal'} onPress={() => setEligiendo(true)} />
            <Boton
              titulo={clon ? `Que ${clon} no haga nada` : 'No es una técnica'}
              variante="secundario"
              onPress={() => {
                ponerAccion(de, {});
                hecho();
              }}
            />
          </>
        );
      }
      case 'aMano':
        if (eligiendo)
          return buscar((t) => {
            setAcciones([...susAcciones, { t }]);
            setEligiendo(false);
          });
        return (
          <>
            <Text style={texto.cuerpo}>No he podido leer tu mensaje{motivo ? ` (${motivo.replace(/\.$/, '')})` : ''}. Dime aquí qué técnicas lanzas{porSegundos ? '' : ' y si te mueves'}; el mensaje se envía igual.</Text>
            <View style={styles.opciones}>
              {acciones.map((x, i) => (x.t ? <Opcion key={i} titulo={x.t.nombre} detalle="Toca para quitarla" elegida onPress={() => setAcciones(susAcciones.filter((_, j) => j !== i))} /> : null))}
            </View>
            <Boton titulo="Añadir técnica" variante="secundario" bloqueado={total.acciones - lanzadas < 1} motivoBloqueo="No te quedan acciones." onPress={() => setEligiendo(true)} />
            {porSegundos ? null : (
              <>
                <Text style={texto.cuerpo}>¿Te mueves?</Text>
                <View style={styles.opciones}>
                  {([null, 'antes', 'despues'] as const).map((c) => (
                    <Opcion key={c ?? 'no'} titulo={c === null ? 'No' : c === 'antes' ? 'Antes de actuar' : 'Después de actuar'} motivo={c ? motivoSinMover(combate.mapa ?? null, total.quedanMover) : null} elegida={cuando === c} onPress={() => setCuando(c)} />
                  ))}
                </View>
              </>
            )}
            <Boton titulo="Seguir" onPress={hecho} />
          </>
        );
      case 'giro': {
        const queda = susAcciones.flatMap((x) => (girandoNo(x) ? [x.t!.nombre] : [])).join(' y ');
        const elegir = (d: boolean) => {
          setDeshace(d);
          hecho();
        };
        return (
          <>
            <AvisoDeGiro giro={giro} onDeshacer={() => elegir(true)} />
            {queda ? <Text style={texto.cuerpo}>{queda} no puedes hacerlo girando.</Text> : null}
            <Text style={texto.cuerpo}>{parada! < SEGUNDOS ? `Si lo deshaces, en el segundo ${parada! + 1} ya no giras${queda ? ` y haces ${queda}` : ''}.` : `Si lo deshaces, el turno que viene ya no giras${queda ? `; ${queda}, este turno no` : ''}.`}</Text>
            <Boton titulo={queda ? `Seguir girando, sin ${queda}` : 'Seguir girando'} onPress={() => elegir(false)} />
          </>
        );
      }
      case 'aviso':
        return (
          <>
            {ahora.lineas.map((l) => (
              <Text key={l} style={texto.cuerpo}>
                {l}
              </Text>
            ))}
            <Boton titulo="Seguir" onPress={hecho} />
          </>
        );
      case 'esquiva': {
        const { ataque } = ahora;
        const antes = reacciones.get(ataque.id)?.hacia;
        return (
          <Esquivar
            ataque={ataque}
            mapa={mapaPara(ataque, porSegundos)}
            elegido={antes ?? null}
            onListo={(hacia) => {
              // Desde otro sitio se llega a otros: a dónde iba se vuelve a tocar.
              if (antes?.x !== hacia?.x || antes?.y !== hacia?.y) {
                setMover(null);
                setPasos(susPasos.filter((x) => x.clon || x.segundo < (ataque.segundo ?? 1)));
              }
              reaccionar(ataque, { ...susReacciones.get(ataque.id), defensa: 'esquiva', hacia: hacia ?? undefined });
              hecho();
            }}
          />
        );
      }
      case 'defensa': {
        const { ataque } = ahora;
        const r = reacciones.get(ataque.id)!;
        const d = susDefensas(ataque, r.defensa as 'esquiva' | 'bloqueo')!;
        return (
          <ComoTeDefiendes
            defensa={r.defensa as 'esquiva' | 'bloqueo'}
            con={d}
            nivel={ataque.nivel}
            motivoEspecialidad={motivoEspecialidad(d, ataque)}
            elegido={{ mejoras: r.mejoras ?? (r.especialidad === KAWARIMI ? [] : conLaQueLlega(r.defensa, d, ataque.nivel)), especialidad: r.especialidad, bandana: r.bandana }}
            onListo={({ mejoras, especialidad, bandana }) => {
              reaccionar(ataque, { ...r, mejoras: mejoras.length ? mejoras : undefined, especialidad, bandana });
              hecho();
            }}
          />
        );
      }
      case 'segundo': {
        const { segundo } = ahora;
        return (
          <Segundo
            segundo={segundo}
            hace={enElSegundo(segundo)}
            mapa={mapaPara(null, true, segundo)}
            motivo={motivoSegundo(segundo)}
            clones={clonesQueAndan(segundo)}
            elegidos={pasosDados.filter((x) => x.segundo === segundo)}
            onListo={(nuevos) => {
              const antes = pasosDados.filter((x) => x.segundo === segundo);
              if (JSON.stringify(antes) !== JSON.stringify(nuevos)) olvidarDesde(segundo, nuevos);
              hecho();
            }}
          />
        );
      }
      case 'mover':
        return (
          <Mover
            mapa={mapaPara(null, true)}
            elegido={mover}
            onListo={(p) => {
              setMover(p);
              hecho();
            }}
          />
        );
      case 'ajustar': {
        const { de } = ahora;
        return <AjustarTecnica clave={clave} base={opciones.data!.tecnicas.find((x) => x.id === lanzaDe(de).id)!} lanza={lanzaDe(de)} segundo={segundoDe(ahora) ?? 1} libres={total.acciones - lanzadas + gastaDe(lanzaDe(de))} onListo={(t) => ponerTecnica(de, lanzaDe(de).segundo ? { ...t, segundo: lanzaDe(de).segundo } : t)} />;
      }
      case 'apuntar': {
        const { de } = ahora;
        const ataque = typeof de === 'number' ? null : de;
        const entera = describir({ ...lanzaDe(de), hacia: undefined, segundo: undefined });
        return (
          <>
            {entera === lanzaDe(de).nombre ? null : <Text style={texto.suave}>{entera}</Text>}
            <ApuntarTecnica clave={clave} mapa={mapaPara(ataque, false, typeof de === 'number' ? enSegundos[de]!.segundo : 1)} segundo={segundoDe(ahora) ?? 1} atacante={ataque?.de} lanza={lanzaDe(de)} onApuntar={(hacia, haciaNinken) => ponerTecnica(de, { ...lanzaDe(de), hacia, haciaNinken })} />
          </>
        );
      }
    }
  };
  const clase = CLASE[ahora.tipo];
  const quedan = pasos.filter((p) => !hechas.includes(p.clave)).length;

  return (
    <Ventanita key={`${ahora.clave}${eligiendo}`} titulo={titulo()} escrito={escrito} onAtras={ahora.tipo === 'aviso' && anterior < 0 ? undefined : atras} onCerrar={() => onAcabar(false)}>
      {porSegundos && segundoDe(ahora) !== null ? <TiraDeSegundos ahora={segundoDe(ahora)!} hace={breve} /> : null}
      {clase ? <FranjaDeClase clase={clase} frase={ahora.tipo === 'apuntar' && /^(INUZ003R|AKIM002R)$/.test(lanzaDe(ahora.de).id) ? 'Tocas hacia dónde embistes. Te lleva por esa línea.' : undefined} /> : null}
      {yaPuesto(ahora).map((l) => (
        <Text key={l} style={texto.cuerpo}>
          {l}
        </Text>
      ))}
      {/* Lo que ya ha decidido cambia el mapa: se espera a tenerlo. */}
      {previa.calculando && ['apuntar', 'esquiva', 'segundo'].includes(ahora.tipo) ? <ActivityIndicator color={paleta.acento} /> : contenido()}
      {/* Buscando técnica, la lista ya trae su «Volver»; el aviso no deja cambiar nada. */}
      {eligiendo || ((ahora.tipo === 'aviso' || parada) && anterior < 0) ? null : <Boton titulo={anterior < 0 ? 'Cambiar el mensaje' : 'Volver'} variante="secundario" onPress={atras} />}
      {quedan > 1 ? <Text style={[texto.suave, { textAlign: 'center' }]}>{quedan === 2 ? 'Queda 1 cosa más' : `Quedan ${quedan - 1} cosas más`}</Text> : null}
      {eligiendo ? null : <EstadoDeOtros luchadores={combate.luchadores} />}
    </Ventanita>
  );
}

/** Los segundos del turno con lo que ya va en cada uno, y resaltado el que se está decidiendo (Ivan, 27-12-2026). */
function TiraDeSegundos({ ahora, hace }: { ahora: number; hace: (segundo: number) => string[] }) {
  const { paleta, texto } = useTema();
  return (
    <View style={styles.fila}>
      {Array.from({ length: SEGUNDOS }, (_, i) => i + 1).map((s) => {
        const este = s === ahora;
        return (
          <View key={s} accessibilityLabel={`Segundo ${s}${este ? ', lo decides ahora' : ''}: ${hace(s).join(', ') || 'nada'}`} style={[styles.segundo, { borderColor: este ? paleta.acento : paleta.borde, backgroundColor: este ? paleta.superficie : 'transparent' }]}>
            <Text style={[texto.suave, { textAlign: 'center' }, este && { color: paleta.acentoTinta, fontWeight: '700' }]}>{este ? `▸ Segundo ${s}` : `Segundo ${s}`}</Text>
            <Text style={[texto.suave, { textAlign: 'center', color: paleta.texto }]} numberOfLines={3}>
              {hace(s).join(' · ') || '—'}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function Leyendo({ escrito, titulo, onCancelar }: { escrito: string; titulo?: string; onCancelar?: () => void }) {
  const { paleta } = useTema();
  return (
    <Ventanita titulo={titulo ?? (onCancelar ? 'Leyendo lo que haces…' : 'Preparando tu turno…')} escrito={escrito} onAtras={onCancelar} onCerrar={onCancelar}>
      <ActivityIndicator color={paleta.acento} />
      {onCancelar ? <Boton titulo="Cambiar el mensaje" variante="secundario" onPress={onCancelar} /> : null}
    </Ventanita>
  );
}

/** Si va a lanzar el Kōri Shunpō, su alcance ya con él (motor, yuki.ts): cada punto de Velocidad de una mejora, medio metro si sale desde el hielo. */
function conShunpo(m: MapaPanel, lanza: LanzaPlan[]): MapaPanel {
  const con = m.tu?.conShunpo;
  const t = lanza.find((x) => x.id === SHUNPO);
  if (!con || !t) return m;
  const mas = con.hielo ? (t.mejoras ?? []).reduce((s, x) => s + Number(/(\d+) de Velocidad/i.exec(x.nombre)?.[1] ?? 0), 0) / 2 : 0;
  return { ...m, tu: { ...m.tu!, porSegundo: con.porSegundo + mas, salto: con.salto + mas } };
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
/** «, al norte»: hacia dónde queda, con el norte arriba. */
const rumbo = (de: Punto, a: Punto) => (Math.hypot(a.x - de.x, a.y - de.y) < 0.5 ? '' : `, al ${['este', 'noreste', 'norte', 'noroeste', 'oeste', 'suroeste', 'sur', 'sureste'][(Math.round(Math.atan2(a.y - de.y, a.x - de.x) / (Math.PI / 4)) + 8) % 8]}`);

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

/** Acciones que cuesta: la suya y las de atar lo que lleva. */
const gastaDe = (t?: LanzaPlan) => (t ? accionesDeLanza(t) : 1);

const describir = (t: LanzaPlan) =>
  `${t.nombre}${t.variante ? ` (${t.variante})` : ''}${t.clon ? `, con ${t.clon}` : ''}${t.mejoras?.length ? ` + ${t.mejoras.map((m) => m.nombre).join(' + ')}` : ''}${t.contra ? `, contra ${t.contra}` : ''}${(t.con ?? []).map((x) => ` y ${x.nombre}${x.veces ? ` (${x.veces} más)` : ''}${x.mejoras?.length ? ` + ${x.mejoras.map((m) => m.nombre).join(' + ')}` : ''}`).join('')}${t.cantidad ? ` × ${t.cantidad}` : ''}${t.objetos?.length ? ` con ${[...new Set(t.objetos)].map((n) => { const k = t.objetos!.filter((x) => x === n).length; return k > 1 ? `${k} ${n}` : n; }).join(', ')}` : ''}${t.sello === 'clavado' ? ', para que quede clavado' : ''}${t.ventaja ? (t.ventaja === 'ninjutsu' ? ', cargada contra ninjutsu' : `, cargada para más ${t.ventaja}`) : ''}${t.efecto ? `, para hacer ${t.efecto}` : ''}${t.sombra ? ', y otra vez en su sombra' : ''}${t.oculta ? ', a escondidas (Hide)' : ''}${t.segundo ? `, en el segundo ${t.segundo}` : ''}${t.hacia ? ` hacia (${Math.round(t.hacia.x)}, ${Math.round(t.hacia.y)})` : ''}`;

/** «, con Nivel y Uchi Mawashi»: las mejoras y la especialidad de su defensa. */
const conQue = (r?: Reaccion) => {
  const van = [...(r?.mejoras ?? []).map((m) => m.nombre), ...(r?.especialidad ? [r.especialidad === KAWARIMI ? 'el Kawarimi' : 'Uchi Mawashi'] : [])];
  return van.length ? ` con ${van.join(' y ')}` : '';
};
/** Lo que sale de su mano: el arma que arroja o, si no, la técnica. */
const queLanza = (t: LanzaPlan) => (t.objetos?.length && t.apunta ? [...new Set(t.objetos)].map((n) => { const k = t.objetos!.filter((x) => x === n).length; return k > 1 ? `${n} × ${k}` : n; }).join(' y ') : t.nombre);
const NOMBRE_BREVE: Record<Exclude<Defensa, 'ninguna'>, string> = { esquiva: 'Esquivas', bloqueo: 'Bloqueas', tecnica: 'Te defiendes' };

/** Un ataque contra ti y cómo reaccionas: una sola defensa por ataque. */
function Reaccionar({ ataque, defensa, sinNivel, enPostura, quedan, gratis, elegida, onElegir }: { ataque: Ataque; defensa: PanelCombate['defensa']; /** Ni con todas sus mejoras llega su Esquiva. */ sinNivel: string | null; enPostura: boolean; quedan: { quedan: number; quedanMover: number; acciones: number; lanzas: number }; /** Ya se defiende así de otro que llega a la vez. */ gratis: (d: Defensa) => boolean; elegida?: Reaccion; onElegir: (d: Defensa) => void }) {
  const sinAcciones = quedan.acciones - quedan.lanzas < 1 ? 'No te quedan acciones.' : null;
  const tarde = ataque.tarde && !ataque.ilusion ? `${ataque.de} declara después que tú: solo te defiende la Postura Defensiva.` : null;
  const motivos: Record<Defensa, string | null> = {
    esquiva: tarde ?? ataque.sinEsquiva ?? sinNivel ?? (ataque.enElSitio ? null : quedan.quedanMover < 1 ? 'No te queda movimiento para esquivar.' : null),
    bloqueo: tarde ?? defensa?.bloqueo ?? (quedan.quedan < 1 ? 'No te queda movimiento.' : sinAcciones),
    tecnica: tarde ?? sinAcciones,
    ninguna: null,
  };
  const detalles: Record<Defensa, string> = {
    esquiva: ataque.enElSitio ? 'Sin gastar (Kawamawari)' : '1 de movimiento',
    bloqueo: '1 acción y 1 de movimiento',
    tecnica: elegida?.lanza ? describir(elegida.lanza) : '1 acción',
    ninguna: ataque.ilusion ? 'Tiras contra ella, sin gastar nada' : enPostura ? 'Lo para tu Postura Defensiva' : 'Recibes el golpe',
  };
  return (
      <View style={styles.opciones}>
        {(ataque.ilusion ? (['ninguna', 'tecnica'] as const) : (['esquiva', 'bloqueo', 'tecnica', 'ninguna'] as const)).map((d) => (
          <Opcion key={d} titulo={ataque.ilusion && d === 'ninguna' ? 'Resistirla' : enPostura && d === 'ninguna' ? 'Dejárselo a la Postura' : NOMBRE[d]} detalle={gratis(d) ? 'La misma defensa, sin gastar más' : detalles[d]} motivo={gratis(d) ? null : motivos[d]} elegida={elegida?.defensa === d} onPress={() => onElegir(d)} />
        ))}
      </View>
  );
}

/** Hacia dónde esquiva; con Kawamawari puede quedarse en el sitio. */
function Esquivar({ ataque, mapa, elegido, onListo }: { ataque: Ataque; mapa: MapaPanel; elegido: Punto | null; onListo: (hacia: Punto | null) => void }) {
  const { texto } = useTema();
  const [hacia, setHacia] = useState(elegido);
  const falta = faltaEsquiva(ataque, mapa.tu!, hacia ?? undefined);
  return (
    <>
      <Text style={texto.cuerpo}>{`Te llega ${ataque.tecnica}, de ${ataque.de}.`} {ataque.enElSitio ? 'Puedes esquivar sin moverte o gastar 1 de movimiento y tocar hacia dónde vas.' : 'Toca hacia dónde esquivas.'}</Text>
      <MapaConRuta clase="esquivar" mapa={mapa} atacantes={[ataque.de]} destino={hacia} onDestino={setHacia} />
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
      <MapaConRuta clase="moverte" mapa={mapa} destino={hacia} onDestino={setHacia} />
      <Boton titulo="Ir ahí" bloqueado={!hacia} motivoBloqueo="Toca un punto del mapa." onPress={() => onListo(hacia!)} />
    </>
  );
}

/**
 * Un segundo del turno (Ivan, 26-12-2026): lo que hace en él y a dónde se mueve, aunque no lo haya escrito; si
 * tiene clones, también ellos.
 */
function Segundo({ segundo, hace, mapa, motivo, clones, elegidos, onListo }: { segundo: number; hace: string[]; mapa: MapaPanel; motivo: string | null; clones: string[]; elegidos: NonNullable<PlanTurno['pasos']>; onListo: (pasos: NonNullable<PlanTurno['pasos']>) => void }) {
  const { texto } = useTema();
  const [pasos, setPasos] = useState(elegidos);
  /** Quién se mueve al tocar el mapa: él o un clon suyo. */
  const [quien, setQuien] = useState<string | undefined>(motivo && clones.length ? clones[0] : undefined);
  const suyo = pasos.find((x) => x.clon === quien)?.hacia ?? null;
  const poner = (hacia: Punto | null) => setPasos([...pasos.filter((x) => x.clon !== quien), ...(hacia ? [{ segundo, hacia, ...(quien ? { clon: quien } : {}) }] : [])]);
  const clon = mapa.posiciones.find((q) => q.nombre === quien && q.anda);
  const suMapa: MapaPanel = clon ? { ...mapa, tu: { x: clon.x, y: clon.y, ...(clon.z ? { z: clon.z } : {}), ...clon.anda!, segundos: 1 } } : mapa;
  const sinMoverse = quien ? null : motivo;
  return (
    <>
      {hace.map((l) => (
        <Text key={l} style={texto.cuerpo}>
          {l}
        </Text>
      ))}
      {clones.length ? (
        <View style={styles.opciones}>
          {[undefined, ...clones].map((n) => (
            <Opcion key={n ?? 'tu'} titulo={n ?? 'Tú'} detalle={pasos.some((x) => x.clon === n) ? 'Se mueve' : 'Quieto'} motivo={n ? null : motivo} elegida={quien === n} onPress={() => setQuien(n)} />
          ))}
        </View>
      ) : null}
      <Text style={texto.cuerpo}>{sinMoverse ?? `Toca a dónde ${quien ? `va ${quien}` : 'te mueves'} en este segundo (hasta ${metros(alcanceDe(suMapa))} m) o ${quien ? 'déjalo quieto' : 'sigue sin moverte'}.`}</Text>
      <MapaConRuta clase="moverte" key={quien ?? 'tu'} mapa={suMapa} destino={suyo} onDestino={sinMoverse ? undefined : poner} />
      <Boton titulo={pasos.length ? 'Moverse ahí y seguir' : 'Seguir sin moverme'} onPress={() => onListo(pasos)} />
      {suyo ? <Boton titulo={quien ? `Que ${quien} no se mueva` : 'No moverme'} variante="secundario" onPress={() => poner(null)} /> : null}
    </>
  );
}

/** Mapa en el que se toca un destino y se ve la ruta, con sus metros. */
function MapaConRuta({ clase, mapa, destino, atacantes, onDestino }: { clase: ClaseDeVentana; mapa: MapaPanel; atacantes?: string[]; destino: Punto | null; onDestino?: (p: Punto) => void }) {
  const { texto } = useTema();
  const elegido = destino ? rutaHasta(mapa, destino) : null;
  const { sube, baja } = elegido ? desnivel(elegido.ruta) : { sube: 0, baja: 0 };
  return (
    <>
      <Mapa>
        <MarcoDeClase clase={clase}>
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
        </MarcoDeClase>
      </Mapa>
      {elegido ? (
        <Text style={[texto.cuerpo, { textAlign: 'center' }]}>
          {metros(elegido.ruta.metros)} m{sube ? `, trepas ${sube} m` : ''}
          {baja ? `, bajas ${baja} m` : ''}
          {elegido.apoyo ? `. ${elegido.apoyo}` : ''}.{avisoDeLava(mapa, elegido.ruta)}
        </Text>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  sensei: { flexDirection: 'row', gap: espacio.s, alignItems: 'flex-start', padding: espacio.s, borderWidth: 2, borderRadius: radio.s },
  fila: { flexDirection: 'row', gap: espacio.s },
  contador: { flex: 1, alignItems: 'center', padding: espacio.s, borderWidth: 1, borderRadius: radio.s },
  numero: { fontFamily: fuentes.titulo, fontSize: 24 },
  segundo: { flex: 1, padding: espacio.xs, borderWidth: 2, borderRadius: radio.s },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
});
