import { ID_BLOQUEO, ID_ESQUIVA, ID_POSTURA, buscarParticipante, distanciaEntre, faltaPorResolver, type Combate, type LanzaPlan, type PanelCombate, type Participante, type PlanPJ } from '@shinobi/motor';

import { ErrorHerramienta, type Herramienta } from './claude.js';
import type { MisionSesion } from './datos-sesion.js';
import { normalizar } from './documentos.js';
import { calcularEstado } from './estado.js';
import { acabarCombate, cerrarAlTerminar, combateDe, guardarCombate } from './herramientas/combate.js';
import { ficha, herramientasSesion, type ContextoHerramientas } from './herramientas/sesion.js';
import { rellenarFormulario, type LecturaTurno, type TurnoLeido } from './leer-turno.js';
import type { OpcionesDeTurno } from './tecnicas-combate.js';

/**
 * El examen de la academia (Ivan, 26-12-2026): la misión de academia es a la vez tutorial.
 *
 * 1. Presentación: la cuenta el narrador (normas 4.1).
 * 2. Lección: Claude sensei enseña a luchar contra un muñeco de paja en siete pasos. SIN IA: las frases
 *    son fijas, lo que escribe el jugador se lee aquí y los números los pone el motor. Si no hace lo que
 *    se le pide, el sensei se lo repite y el turno no pasa.
 * 3. Examen: el servidor pone el campo con sus trampas; lo cuenta el narrador («Guía: examen de la academia»).
 *
 * Primero hay que acercarse (Ivan, 26-12-2026). Decisiones de Claude: empieza a 12 m y el resto de la lección va
 * a 4, para que se vea de cerca (un arma arrojada llega a 10 a nivel 1); los dos vuelven a su
 * marca antes de cada paso; tras el turno sin defensa, el sensei venda la herida; los kunais son prestados.
 */

export const MUNECO = 'Muñeco de paja';
/** Con esto empieza cada mensaje suyo: la app le pone su cara. */
export const VOZ_SENSEI = 'Claude sensei: ';
const ARROJAR = 'BUKI002R';
/** Velocidad y Salud altas: una Lesión no lo tumba. Sin Destreza, sus kunais hacen poco. */
const NUMEROS_MUNECO = { FUE: 10, DES: 0, CCK: 0, INT: 0, salud: 20, velocidad: 20, tenketsu: 10, sigilo: 7 };
const KUNAIS_PRESTADOS = 9;

export type FaseAcademia = 'presentacion' | 'leccion' | 'examen';
export interface Academia {
  fase: FaseAcademia;
  /** Paso de la lección, de 1 a 7. */
  paso?: number;
}
type ConEstado = { tipo: string; estado: MisionSesion['estado'] } | null | undefined;
export const academiaDe = (m: ConEstado): Academia | null => (m?.tipo === 'ACADEMIA' ? ((m.estado.academia as Academia | undefined) ?? null) : null);
export const enLeccion = (m: ConEstado): boolean => academiaDe(m)?.fase === 'leccion';

// ---------------------------------------------------------------------------
// Los siete pasos
// ---------------------------------------------------------------------------

/** Lo que ha pasado al resolver el turno. */
interface Golpe {
  /** Lo lanzó el PJ. */
  suyo: boolean;
  daño: number;
  empate: boolean;
}
interface Resultado {
  /** Daño que se lleva cada uno. */
  alMuneco: number;
  alPJ: number;
  /** Kunais suyos que han dado. */
  aciertos: number;
  chocan: boolean;
}
interface Paso {
  /** Lo que pide el sensei. */
  pide: string;
  /** Lo que repite si no se le hace caso. */
  insiste: string;
  /** Segundos en los que el muñeco lanza un kunai en este paso; se declaran antes. */
  lanza: number[];
  /** Lee el mensaje; null si no es lo que ha pedido. */
  lee: (t: string, ataques: number[]) => Partial<TurnoLeido> | null;
  /** Comprueba lo elegido en las ventanas: null si vale o, si no, qué ha fallado. */
  falla: (p: PlanPJ, c: Combate) => string | null;
  cuenta: (r: Resultado) => string;
}

/** «no lanzo», «no me muevo»: dice que no lo hace. */
const NIEGA = /\b(no|sin|ni)( (lo|la|los|me|te|le|voy a|quiero|pienso|puedo))* (lanz|tir|arroj|desvi|esquiv|bloque|muev|mov|pon|entr|activ|us|acerc|avanz|aproxim)/;
const LANZA = /\b(lanz|tir|arroj|dispar|clav)/;
const KUNAI = /\bkunais?\b|ataque arrojadizo/;

type Leida = TurnoLeido['acciones'][number];
const accion = (codigo: string, orden: number, mas: Partial<Leida> = {}): Leida => ({ codigo, orden, texto: '', parecidas: [], variante: '', mejoras: [], objetos: [], cantidad: 0, hacia: '', ...mas });
const kunai = (orden: number, mas: Partial<Leida> = {}): Leida => accion(ARROJAR, orden, { objetos: [{ nombre: 'Kunai', cuantos: 1 }], hacia: MUNECO, ...mas });
/** Cuántos kunais dice, hasta 2. */
const cuantosKunais = (t: string): number => (!KUNAI.test(t) ? 0 : /\bdos\b|\b2\b|\bkunais\b|\bpar\b|\botro\b/.test(t) || (t.match(/\bkunai\b/g)?.length ?? 0) > 1 ? 2 : 1);

const esKunai = (t: LanzaPlan | undefined): boolean => t?.id === ARROJAR && !t.clon && (t.objetos ?? []).length === 1 && normalizar(t.objetos![0]!) === 'kunai';
/** Lanza algo que no se le ha pedido, o lo apunta a otro sitio. */
function motivoKunais(p: PlanPJ, c: Combate, cuantos: [number, number], aparte: string[] = []): string | null {
  const suyas = (p.acciones ?? []).filter((t) => !aparte.includes(t.id));
  if (suyas.some((t) => !esKunai(t))) return 'Ahora solo kunais, de uno en uno.';
  if (suyas.length < cuantos[0] || suyas.length > cuantos[1]) return cuantos[1] === 0 ? 'Esta vez no lances nada.' : cuantos[0] === cuantos[1] ? `Quiero ${cuantos[0] === 1 ? 'un kunai, ni más ni menos' : 'dos kunais, ni más ni menos'}.` : 'Con dos kunais como mucho.';
  return suyas.some((t) => !alMuneco(t, c)) ? 'Apunta al muñeco: tócalo en el mapa.' : null;
}
const alMuneco = (t: LanzaPlan | undefined, c: Combate): boolean => {
  const m = buscarParticipante(c, MUNECO);
  return !t?.hacia || !m?.pos || distanciaEntre(t.hacia, m.pos) <= 1;
};
/** Lo que alcanza un kunai suyo, en metros: [MFUEx10] (BUKI002R; Ivan, 27-12-2026), con el modificador en 1 al salir de la academia. */
const ALCANCE_KUNAI = 10;
const motivoQuieto = (p: PlanPJ): string | null => (p.pasos?.length || p.mover ? 'En este ejercicio no te muevas de tu marca.' : null);

export const PASOS: Paso[] = [
  {
    pide:
      'Ese de ahí es tu rival: un muñeco de paja con un brazo de madera que lanza kunais. No te rías, ha suspendido a más de uno.\n\n' +
      'Te presto nueve kunais, pero desde aquí no le das: está a 12 metros y un kunai tuyo llega a 10. Mira el mapa, cada cuadro son 5 metros. Así que lo primero es acercarse. Escribe: «Me acerco al muñeco».\n\n' +
      'Después sale una ventanita por cada segundo del turno. Toca en el mapa a dónde vas en ese segundo, dentro del círculo, y pulsa «Mover y seguir». Cuando ya estés cerca, pulsa «Seguir» sin moverte.',
    insiste: 'Acércate al muñeco hasta quedarte a 10 metros o menos. Escribe «Me acerco al muñeco» y, en la ventana de cada segundo, toca en el mapa a dónde vas.',
    lanza: [],
    lee: (t) => (/acerc|aproxim|avanz|\b(corr|camin|muev|movi|and|voy|paso).*(munec|hacia|delante|cerca)/.test(t) && !NIEGA.test(t) && !LANZA.test(t) ? { acciones: [] } : null),
    falla: (p, c) => {
      if (p.acciones?.length) return 'Todavía no lances nada: primero, acércate.';
      const fin = (p.pasos ?? []).filter((x) => !x.clon).sort((a, b) => a.segundo - b.segundo).at(-1)?.hacia;
      if (!fin) return 'No te has movido.';
      const quedan = distanciaEntre(fin, buscarParticipante(c, MUNECO)!.pos!);
      return quedan > ALCANCE_KUNAI ? `Te quedarías a ${Math.ceil(quedan)} metros, y desde ahí no le das. Usa más segundos para moverte.` : null;
    },
    cuenta: () => 'Ya lo tienes a tiro. Moverte gasta 1 de movimiento por cada segundo que andas. Tienes 3 cada turno, aparte de tus 3 acciones, así que puedes andar y atacar a la vez.\n\nQuédate en esta marca, a 4 metros.',
  },
  {
    pide:
      'Ahora, a lanzar. Escribe: «Lanzo un kunai al muñeco».\n\n' +
      'Saldrán más ventanitas: mejoras, movimiento… Esta vez pulsa «Seguir» en ellas. Cuando te pregunte hacia dónde lo lanzas, toca al muñeco en el mapa y pulsa «Lanzarla ahí».',
    insiste: 'Lanza un kunai al muñeco. Escríbelo así, si quieres: «Lanzo un kunai al muñeco».',
    lanza: [],
    lee: (t) => (KUNAI.test(t) && LANZA.test(t) && !NIEGA.test(t) ? { acciones: [kunai(1)] } : null),
    falla: (p, c) => motivoQuieto(p) ?? motivoKunais(p, c, [1, 1]),
    cuenta: (r) => `¡Clavado! Le has quitado ${r.alMuneco} de Vida. Un arma que corta deja además Sangrado y Lesión: mira los iconos junto al muñeco en el mapa.\n\nHas gastado 1 de tus 3 acciones; las otras dos se han perdido. Lo que no usas en un turno no se guarda.`,
  },
  {
    pide:
      'Ahora le toca a él: ha lanzado un kunai y va hacia ti. Un ataque que ya está en el aire se queda esperando a que digas qué haces.\n\n' +
      'Un arma arrojada se puede parar con otra. Escribe: «Lanzo un kunai para desviar el suyo».',
    insiste: 'Desvía su kunai con uno tuyo. Escríbelo así: «Lanzo un kunai para desviar el suyo». Si no dices que lo desvías, los dos kunais se cruzan y dan los dos.',
    lanza: [1],
    lee: (t, [ataque]) => (/desvi|desvio/.test(t) && !NIEGA.test(t) ? { reacciones: [{ ataque: ataque!, orden: 1, defensa: 'tecnica', tecnica: [kunai(1)] }] } : null),
    falla: (p, c) => {
      const r = p.reacciones[0];
      return motivoQuieto(p) ?? (r?.defensa !== 'tecnica' || !esKunai(r.lanza) ? 'Eso no desvía su kunai.' : !alMuneco(r.lanza, c) ? 'Su kunai viene del muñeco: apunta hacia él.' : motivoKunais(p, c, [0, 0]));
    },
    cuenta: (r) => (r.chocan ? '¡Clanc! Los dos kunais chocan en el aire y caen al suelo, a medio camino. Ni un rasguño.' : 'Los kunais se han cruzado sin tocarse.') + '\n\nAsí se desvía: un arma tuya contra una suya, en el mismo segundo.',
  },
  {
    pide:
      'Ahora vienen dos kunais, uno detrás de otro. Podrías reaccionar a cada uno, pero hay algo mejor: la Postura Defensiva. Gasta 1 acción y, durante ese turno, tu cuerpo esquiva o bloquea solo.\n\n' +
      'Tienes 3 acciones. Acostúmbrate a guardar una para la postura. Escribe: «Me pongo en Postura Defensiva y lanzo dos kunais al muñeco».',
    insiste: 'Empieza por la Postura Defensiva. Escríbelo así: «Me pongo en Postura Defensiva y lanzo dos kunais al muñeco».',
    lanza: [1, 2],
    lee: (t) => (/\bpostura/.test(t) && !NIEGA.test(t) ? { acciones: [accion(ID_POSTURA, 1), ...Array.from({ length: cuantosKunais(t) }, (_, i) => kunai(i + 2))] } : null),
    falla: (p, c) =>
      motivoQuieto(p) ??
      (!p.acciones?.some((t) => t.id === ID_POSTURA) ? 'Falta la Postura Defensiva.' : p.reacciones.some((r) => r.defensa !== 'ninguna') ? 'No reacciones a cada kunai: deja que la postura se encargue.' : motivoKunais(p, c, [0, 2], [ID_POSTURA])),
    cuenta: (r) =>
      `${r.alPJ ? `La postura ha hecho lo que ha podido: solo te han quitado ${r.alPJ} de Vida.` : '¿Has visto? No has tenido que pensar: tu cuerpo se ha defendido solo y no te han tocado.'}${r.aciertos ? ` Y encima le has clavado ${r.aciertos === 1 ? 'un kunai' : `${r.aciertos} kunais`}.` : ''}\n\n` +
      'Dura solo ese turno y gasta Chakra, también el de la defensa que usa. Además, la esquiva necesita un turno de descanso.',
  },
  {
    pide:
      'Otro kunai. Y esta vez quiero que lo recibas. Sí, has leído bien: tienes que saber qué pasa cuando no te defiendes.\n\n' +
      'Escribe: «No me defiendo». Lo miro yo de cerca, no te pasará nada grave.',
    insiste: 'Esta vez no te defiendas ni ataques. Escríbelo así: «No me defiendo». Es un rasguño y lo curo yo.',
    lanza: [1],
    lee: (t, ataques) => (/\bno\b|recib|aguant|encaj|quiet|sin (defender|mover|hacer)|\bnada\b/.test(t) && !/\bpostura/.test(t) && !LANZA.test(t.replace(NIEGA, '')) ? { reacciones: ataques.map((ataque) => ({ ataque, orden: 1, defensa: 'ninguna' as const, tecnica: [] })) } : null),
    falla: (p, c) => motivoQuieto(p) ?? (p.reacciones.some((r) => r.defensa !== 'ninguna') ? 'Esta vez tienes que recibirlo.' : motivoKunais(p, c, [0, 0])),
    cuenta: (r) =>
      `${r.alPJ ? `Te ha quitado ${r.alPJ} de Vida` : 'Has aguantado el golpe'}, y además deja Sangrado, que te baja la Salud, y Lesión, que te baja la Velocidad. Si no te defiendes, un ataque que te llega impacta siempre.\n\n` +
      'Ven, te vendo eso. Ya está. En una misión de verdad tendrías que curártelo tú.',
  },
  {
    pide:
      'Vienen otros dos: uno llega en el segundo 1 y el otro, en el 2. Ahora te defiendes a mano.\n\n' +
      'Esquivar te aparta: gasta 1 de movimiento. Bloquear aguanta el golpe en el sitio: gasta 1 de movimiento y 1 acción, y aguanta más cuanta más Fuerza y Control de Chakra tengas. Escribe: «Esquivo el primero y bloqueo el segundo».',
    insiste: 'Quiero ver las dos defensas: una esquiva y un bloqueo. Escríbelo así: «Esquivo el primero y bloqueo el segundo».',
    lanza: [1, 2],
    lee: (t, [uno, dos]) => {
      const [e, b] = [t.search(/esquiv/), t.search(/bloque/)];
      if (e < 0 || b < 0 || NIEGA.test(t)) return null;
      // «Esquivo el segundo y bloqueo el primero»: manda lo que diga de cada uno.
      const alReves = /esquiv\w*( el| al)? segundo|bloque\w*( el| al)? primer/.test(t) || (b < e && !/esquiv\w*( el| al)? primer|bloque\w*( el| al)? segundo/.test(t));
      return { reacciones: [uno!, dos!].map((ataque, i) => ({ ataque, orden: i + 1, defensa: (i === 0) !== alReves ? ('esquiva' as const) : ('bloqueo' as const), tecnica: [] })) };
    },
    falla: (p, c) => {
      const defensas = p.reacciones.map((r) => r.defensa);
      return motivoQuieto(p) ?? (!defensas.includes('esquiva') ? 'Falta la esquiva.' : !defensas.includes('bloqueo') ? 'Falta el bloqueo.' : motivoKunais(p, c, [0, 0]));
    },
    cuenta: (r) =>
      `${r.alPJ ? `Uno lo has esquivado; el otro ha atravesado parte de tu bloqueo y te ha quitado ${r.alPJ} de Vida. Tu bloqueo es flojo: lo tuyo será esquivar.` : 'Uno pasa de largo y el otro se queda en tu guardia. Limpio.'}\n\n` +
      'Lo que esquivas no te toca. Lo que bloqueas te quita solo lo que pase de tu resistencia, y el bloqueo sigue gastando Chakra cada turno mientras lo mantengas.',
  },
  {
    pide:
      'Último ejercicio, y el más importante. Un turno dura 3 segundos. En cada segundo puedes hacer una acción y, a la vez, moverte.\n\n' +
      'Tú decides en qué segundo va cada cosa. Escribe: «En el segundo 1 lanzo un kunai, en el segundo 2 me muevo y en el segundo 3 lanzo otro kunai». Luego sale una ventana por segundo: en la del 2, toca en el mapa hacia dónde vas. No te alejes mucho, que un kunai tuyo llega a 10 metros.',
    insiste: 'Dilo segundo a segundo: «En el segundo 1 lanzo un kunai, en el segundo 2 me muevo y en el segundo 3 lanzo otro kunai». Y en la ventana del segundo 2, toca en el mapa hacia dónde vas.',
    lanza: [],
    lee: (t) => (/segundo|\bseg\b|\bs ?[123]\b/.test(t) && cuantosKunais(t) === 2 && /muev|movi|move|corr|camin|despla|apart|avanz|retroce|\bpaso|\bvoy\b/.test(t) && !NIEGA.test(t) ? { acciones: [kunai(1), kunai(3, { segundo: 3 })] } : null),
    falla: (p, c) => {
      const mal = motivoKunais(p, c, [2, 2]);
      if (mal) return mal;
      if (!p.acciones!.some((t) => t.segundo === 3)) return 'El segundo kunai va en el segundo 3.';
      const suyos = (p.pasos ?? []).filter((x) => !x.clon);
      return suyos.length !== 1 || suyos[0]!.segundo !== 2 ? 'Tienes que moverte en el segundo 2, y solo en ese.' : null;
    },
    cuenta: (r) => `Kunai, paso y kunai: ${r.aciertos === 2 ? 'los dos clavados, y cada uno desde un sitio distinto' : r.aciertos === 1 ? 'uno clavado; el otro, casi' : 'esta vez no han dado, pero la idea es esa'}. Quien controla los segundos controla el combate.`,
  },
];

const FINAL_LECCION =
  'Descansa un momento y bebe agua. Vida y Chakra, al máximo. Te repongo los nueve kunais.\n\n' +
  'Ahora, el examen de graduación. He puesto el muñeco al fondo del patio, a diez metros, con la bandana de tu aldea atada a la frente. Quítasela y serás Genin. Te lanzará un kunai cada turno.\n\n' +
  'Dos avisos. Hay trampas: la del centro la ves en el mapa, así que no la pisarás; de lo demás no digo nada. Y quiero ver al menos una técnica tuya, no solo kunais.\n\n' +
  'Yo me callo y miro. Cuando quieras.';
const SIN_LECCION =
  'Así que ya sabes pelear. Me gusta la gente segura; lo veremos.\n\n' +
  'Este es el examen de graduación. Al fondo del patio, a diez metros, hay un muñeco de paja con la bandana de tu aldea atada a la frente. Quítasela y serás Genin. Te lanzará un kunai cada turno, y yo te presto nueve.\n\n' +
  'Dos avisos. Hay trampas: la del centro la ves en el mapa, así que no la pisarás; de lo demás no digo nada. Y quiero ver al menos una técnica tuya, no solo kunais.\n\n' +
  'Yo me callo y miro. Cuando quieras.';

// ---------------------------------------------------------------------------
// El campo
// ---------------------------------------------------------------------------

const LINDES = [
  { nombre: 'Árbol del columpio', tipo: 'obstaculo', x: -6, y: 7, radio: 1, altura: 8 },
  { nombre: 'Foso de arena', tipo: 'arena', x: 6.5, y: 6.5, radio: 1.5 },
];
const usar = async (ctx: ContextoHerramientas, nombre: string, entrada: object): Promise<Record<string, unknown>> => {
  const h = herramientasSesion(ctx).find((x) => x.definicion.name === nombre)!;
  return (await h.ejecutar(entrada)) as Record<string, unknown>;
};

/** Deja al PJ con los nueve kunais prestados, sin contar los que ya gastó de esos. */
async function prestarKunais(ctx: ContextoHerramientas, cuantos = KUNAIS_PRESTADOS): Promise<void> {
  const f = ficha(ctx);
  const m = ctx.estado.mision!;
  const datos = { ...((f.datos as Record<string, unknown> | null) ?? {}) };
  const inventario = Array.isArray(datos.inventario) ? (datos.inventario as unknown[]) : [];
  const esKunaiSuelto = (o: unknown) => normalizar(String((o as { nombre?: unknown } | null)?.nombre ?? o)) === 'kunai';
  // Los que ya eran suyos se guardan aparte y se le devuelven al terminar.
  if (!Array.isArray(m.estado.kunaisPropios)) m.estado = { ...m.estado, kunaisPropios: inventario.filter(esKunaiSuelto) };
  const suyos = cuantos ? Array.from({ length: Math.ceil(cuantos / 3) }, () => ({ nombre: 'Kunai', categoria: 'Arrojadizas', tamano: 1, municion: 3 })) : (m.estado.kunaisPropios as unknown[]);
  datos.inventario = [...inventario.filter((o) => !esKunaiSuelto(o)), ...suyos];
  f.datos = datos as typeof f.datos;
  await ctx.sesion.actualizarFicha(ctx.partida.id, { datos });
}

/** Al terminar la misión de academia: los kunais eran prestados. */
export async function devolverKunais(ctx: ContextoHerramientas): Promise<void> {
  if (Array.isArray(ctx.estado.mision?.estado.kunaisPropios)) await prestarKunais(ctx, 0);
}

/** `salida` y `distancia`: a qué altura del patio empiezan el PJ y el muñeco. */
async function ponerCampo(ctx0: ContextoHerramientas, salida: number, distancia: number, elementos: object[]): Promise<Combate> {
  // Fuera de la respuesta del narrador: ni corta ni cierra turnos.
  const ctx: ContextoHerramientas = { ...ctx0, respuesta: undefined };
  await usar(ctx, 'empezar_combate', { rivales: [{ nombre: MUNECO, miembros: 1, ...NUMEROS_MUNECO }], momento: 'dia', medio: 'al_aire' });
  const c = combateDe(ctx)!;
  // Uno contra uno: el Ninken mira desde la valla.
  c.participantes = c.participantes.filter((p) => !p.invocador);
  const pj = c.participantes.find((p) => p.esPJ)!;
  await usar(ctx, 'escenario', { sol: 'este', posiciones: [{ nombre: pj.nombre, x: 0, y: salida }, { nombre: MUNECO, x: 0, y: distancia }], elementos });
  // El muñeco declara siempre el primero, para que el jugador pueda reaccionar.
  c.iniciativas = { [pj.nombre]: 20, [MUNECO]: 10 };
  for (const p of c.participantes) delete p.accionExtra;
  return c;
}

async function descansar(ctx: ContextoHerramientas): Promise<void> {
  const f = ficha(ctx);
  const { barras } = calcularEstado({ ...ctx.partida, misionActiva: null });
  const lleno = { vidaActual: barras!.vidaMax, chakraActual: barras!.chakraMax };
  await ctx.sesion.actualizarFicha(ctx.partida.id, lleno);
  Object.assign(f, lleno);
  const m = ctx.estado.mision!;
  const { secuelasPJ: _s, heridasNPC: _h, ...resto } = m.estado;
  m.estado = resto;
}

const ponerFase = (ctx: ContextoHerramientas, academia: Academia): void => {
  const m = ctx.estado.mision!;
  m.estado = { ...m.estado, academia };
};

async function empezarLeccion(ctx: ContextoHerramientas): Promise<string> {
  ponerFase(ctx, { fase: 'leccion', paso: 1 });
  await prestarKunais(ctx);
  const c = await ponerCampo(ctx, -8, 4, [{ nombre: 'Edificio de la Academia', tipo: 'obstaculo', x: 0, y: 11, ancho: 14, largo: 4, altura: 8 }, ...LINDES]);
  await guardarCombate(ctx, c);
  return PASOS[0]!.pide;
}

/** Diez metros, dos biombos, una trampa a la vista y otra escondida; por la izquierda se pasa sin pisar nada. */
async function empezarExamen(ctx: ContextoHerramientas): Promise<void> {
  ponerFase(ctx, { fase: 'examen' });
  await descansar(ctx);
  await prestarKunais(ctx);
  const c = await ponerCampo(ctx, 0, 10, [
    { nombre: 'Edificio de la Academia', tipo: 'obstaculo', x: 0, y: 17, ancho: 14, largo: 4, altura: 8 },
    { nombre: 'Biombo de madera', tipo: 'obstaculo', x: -4, y: 4, ancho: 2, largo: 0.4, altura: 2 },
    { nombre: 'Biombo de madera', tipo: 'obstaculo', x: 4, y: 4, ancho: 2, largo: 0.4, altura: 2 },
    ...LINDES,
  ]);
  const libre: ContextoHerramientas = { ...ctx, respuesta: undefined };
  await usar(libre, 'trampa', { accion: 'colocar', personaje: MUNECO, x: 0, y: 7, radio: 1, carga: 'kit', lleva: 'Kunai', activacion: 'pisar', preparada: true });
  await usar(libre, 'trampa', { accion: 'colocar', personaje: MUNECO, x: 3, y: 8.5, radio: 1, carga: 'kit', lleva: 'Bomba de humo', activacion: 'hilo', hilo_x: 1.2, hilo_y: 7, hilo_x2: 5.2, hilo_y2: 7, preparada: true });
  if (c.trampas?.[0]) c.trampas[0].vista = true;
  await guardarCombate(ctx, c);
}

// ---------------------------------------------------------------------------
// Leer y contestar sin IA
// ---------------------------------------------------------------------------

/** Lo que manda a las ventanas del turno; `directo`: no es lo que ha pedido el sensei y va al chat tal cual. */
export type LecturaLeccion = LecturaTurno & { directo?: true };

export function leerLeccion(m: ConEstado, mensaje: string, o: OpcionesDeTurno, panel: PanelCombate): LecturaLeccion {
  const paso = PASOS[(academiaDe(m)?.paso ?? 1) - 1]!;
  const ataques = (panel.ataques ?? []).map((a) => a.id);
  const leido = paso.lee(normalizar(mensaje), ataques);
  if (!leido) return { reacciones: [], sinReaccion: [], acciones: [], orden: [], directo: true };
  return rellenarFormulario({ reacciones: [], acciones: [], mover: 'no', orden_mover: 0, ...leido }, o, panel);
}

const entradaDe = (t: LanzaPlan): object => ({
  id: t.id,
  modo: 'activar',
  mejoras: (t.mejoras ?? []).filter((x) => !x.de).map((x) => x.indice),
  ...(t.mejoras?.some((x) => x.de) ? { prestadas: t.mejoras.filter((x) => x.de).map((x) => x.indice) } : {}),
  extra: 0,
  motivo: 'Lección de Claude sensei',
  ...(t.objetos ? { objetos: t.objetos } : {}),
  ...(t.segundo ? { segundo: t.segundo } : {}),
  ...(t.ventaja ? { con: [`Chakura Tō:${t.ventaja}`] } : {}),
});

/** Lanza lo del jugador y resuelve el turno segundo a segundo, como haría el narrador con sus herramientas. */
async function jugarTurno(ctx: ContextoHerramientas, plan: PlanPJ): Promise<Resultado> {
  const c = combateDe(ctx)!;
  const pj = c.participantes.find((p) => p.esPJ)!;
  const golpes: Golpe[] = [];
  for (const r of plan.reacciones) if (r.defensa === 'tecnica' && r.lanza) await usar(ctx, 'usar_tecnica', { ...entradaDe(r.lanza), sobre: 'desvío' });
  for (const t of plan.acciones ?? []) await usar(ctx, 'usar_tecnica', entradaDe(t));
  for (let i = 0; i < 12 && faltaPorResolver(c, ctx.respuesta?.id); i++) {
    // El motor dice cuál toca: se prueba por orden de segundo, y lo que se salte, lo rechaza.
    const faltan = (c.pendientes ?? []).filter((x) => !x.resueltoContra.length).sort((a, b) => (a.segundo ?? 1) - (b.segundo ?? 1) || (a.id ?? 0) - (b.id ?? 0));
    let mal: unknown = null;
    for (const x of faltan) {
      const suyo = x.atacante === pj.nombre;
      const elegida = suyo ? undefined : plan.reacciones.find((r) => r.ataque === x.id)?.defensa;
      const defensa = elegida === 'esquiva' || elegida === 'bloqueo' ? elegida : 'ninguna';
      try {
        if (defensa === 'esquiva' && !pj.esquiva) await usar(ctx, 'usar_tecnica', { id: ID_ESQUIVA, modo: 'activar', mejoras: [], extra: 0, motivo: 'Esquiva' });
        if (defensa === 'bloqueo' && !pj.bloqueo) await usar(ctx, 'usar_tecnica', { id: ID_BLOQUEO, modo: 'activar', mejoras: [], extra: 0, motivo: 'Bloqueo' });
        const r = await usar(ctx, 'resolver_ataque', { atacante: x.atacante, objetivo: suyo ? MUNECO : pj.nombre, defensa });
        golpes.push({ suyo, daño: Number(r.daño) || 0, empate: r.empate === true });
        mal = null;
        break;
      } catch (e) {
        if (!(e instanceof ErrorHerramienta)) throw e;
        mal = e;
      }
    }
    if (mal) throw mal;
    if (!faltan.length) break;
  }
  const falta = await cerrarAlTerminar(ctx);
  if (falta) throw new ErrorHerramienta(falta);
  const suma = (suyo: boolean) => golpes.filter((g) => g.suyo === suyo).reduce((s, g) => s + g.daño, 0);
  return { alMuneco: suma(true), alPJ: suma(false), aciertos: golpes.filter((g) => g.suyo && g.daño > 0).length, chocan: golpes.some((g) => g.empate) };
}

const VENDADO = ['Sangrado', 'Lesión'];
/** Cada uno a su marca, el PJ vendado, y el muñeco lanza lo del paso siguiente. */
async function prepararPaso(ctx: ContextoHerramientas, paso: Paso): Promise<void> {
  const c = combateDe(ctx);
  if (!c) throw new Error('La lección se ha quedado sin combate');
  const volver = (p: Participante, y: number) => (p.pos = { x: 0, y });
  for (const p of c.participantes) volver(p, p.esPJ ? 0 : 4);
  const pj = c.participantes.find((p) => p.esPJ)!;
  pj.efectos = pj.efectos.filter((e) => !VENDADO.includes(e.nombre));
  await guardarCombate(ctx, c);
  for (const segundo of paso.lanza) await usar(ctx, 'tecnica_npc', { npc: MUNECO, id: ARROJAR, mejoras: [], objetos: ['Kunai'], ...(segundo > 1 ? { segundo } : {}) });
}

/**
 * Contesta un mensaje de la lección. Si no es lo que ha pedido, lo repite y no pasa el turno; si algo no
 * sale, todo queda como estaba.
 */
export async function responderLeccion(ctx: ContextoHerramientas): Promise<string> {
  const m = ctx.estado.mision!;
  const n = academiaDe(m)!.paso ?? 1;
  const paso = PASOS[n - 1]!;
  const c = combateDe(ctx);
  // Sin combate no puede seguir (alguien lo cerró a medias): se vuelve a montar desde el principio.
  if (!c) return VOZ_SENSEI + (await empezarLeccion(ctx));
  const pj = c.participantes.find((p) => p.esPJ)!;
  const f = ficha(ctx);
  const plan = c.planPJ;
  const insistir = async (porque: string | null): Promise<string> => {
    const { mision } = await ctx.sesion.contexto(ctx.partida.id);
    const antes = mision ? combateDe({ ...ctx, estado: { ...ctx.estado, mision } }) : null;
    if (mision && antes) {
      delete antes.planPJ;
      antes.movimientos = antes.movimientos?.filter((x) => x.quien !== pj.nombre);
      await ctx.sesion.actualizarMision(m.id, { estado: mision.estado });
    }
    return `${VOZ_SENSEI}${porque ? `${porque} ` : 'Eh, eso no es lo que te he pedido. '}${paso.insiste}`;
  };
  if (!plan) return insistir(null);
  const mal = paso.falla(plan, c);
  if (mal) return insistir(mal);
  const copia = structuredClone({ estado: m.estado, datos: f.datos, vidaActual: f.vidaActual, chakraActual: f.chakraActual });
  try {
    const r = await jugarTurno(ctx, structuredClone(plan));
    const cuenta = paso.cuenta(r);
    if (n < PASOS.length) {
      const sigue = PASOS[n]!;
      ponerFase(ctx, { fase: 'leccion', paso: n + 1 });
      await prepararPaso(ctx, sigue);
      return `${VOZ_SENSEI}${cuenta}\n\n${sigue.pide}`;
    }
    await acabarCombate(ctx, combateDe(ctx)!);
    await empezarExamen(ctx);
    return `${VOZ_SENSEI}${cuenta}\n\n${FINAL_LECCION}`;
  } catch (e) {
    if (!(e instanceof ErrorHerramienta)) throw e;
    m.estado = copia.estado;
    const { estado, ...suyo } = copia;
    Object.assign(f, suyo);
    await ctx.sesion.actualizarMision(m.id, { estado });
    await ctx.sesion.actualizarFicha(ctx.partida.id, { ...suyo, datos: suyo.datos as Record<string, unknown> });
    return insistir(`Así no te sale: ${e.message}`);
  }
}

/** Con ella el narrador da paso al sensei al acabar la presentación. */
export function herramientaEmpezarExamen(ctx: ContextoHerramientas): Herramienta {
  return {
    definicion: {
      name: 'empezar_examen',
      description:
        'Solo en la misión de academia, cuando el jugador ya ha presentado a su personaje («Guía: examen de la academia»). Da paso a Claude sensei: el servidor coloca el patio, el muñeco de paja y los kunais prestados, y el sensei da su lección con frases fijas, sin ti; vuelves a narrar en el examen. leccion: true; false solo si el jugador ha dicho que ya sabe jugar y quiere ir directo al examen. Narra antes, en esta misma respuesta, que el sensei se acerca; la respuesta acaba al llamarla y su primer mensaje sale solo.',
      input_schema: { type: 'object', properties: { leccion: { type: 'boolean' } }, required: ['leccion'], additionalProperties: false },
    },
    async ejecutar(e) {
      if (academiaDe(ctx.estado.mision)?.fase !== 'presentacion') throw new ErrorHerramienta('Solo se usa una vez, en la misión de academia, al acabar la presentación del personaje.');
      if (combateDe(ctx)) throw new ErrorHerramienta('Hay un combate en curso: termínalo antes.');
      const conLeccion = (e as { leccion?: unknown } | undefined)?.leccion !== false;
      let texto = SIN_LECCION;
      if (conLeccion) texto = await empezarLeccion(ctx);
      else await empezarExamen(ctx);
      if (ctx.respuesta) {
        ctx.respuesta.corte = '';
        ctx.respuesta.sensei = VOZ_SENSEI + texto;
      }
      return { empezado: true };
    },
  };
}

/** Lo que lee el narrador en <mision>. */
export function faseParaNarrador(m: ConEstado): string {
  const fase = academiaDe(m)?.fase;
  if (fase === 'presentacion') return '\nFase: presentación del personaje. Al acabarla, empezar_examen.';
  if (fase === 'examen') return `\nFase: examen. El patio, las trampas y el ${MUNECO.toLowerCase()} ya están puestos.`;
  return '';
}
