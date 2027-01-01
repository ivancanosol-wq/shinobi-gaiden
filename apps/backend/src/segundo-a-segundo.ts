/**
 * El turno se para en cada segundo (Ivan, 29-12-2026; combate/parada.ts del motor).
 *
 * 1. `declararTurno`: guarda lo que el jugador ha escrito y, si alguien declara después que él, una sola llamada a Claude
 *    decide sus tres segundos y cómo se defiende (`declarar_rivales`).
 * 2. `jugarSegundo`: con lo que el jugador concreta en las ventanas, hace lo de los dos bandos en ese segundo y lo resuelve.
 *    Sin IA: usa las mismas herramientas que el narrador, así que lo comprueba el mismo motor.
 * 3. Jugado el último, el mensaje va al narrador, que cuenta el turno entero.
 */
import {
  acabarSegundo,
  ataquesContraPJ,
  buscarParticipante,
  CLONES_CONCENTRADOS,
  CONCENTRARSE,
  declaraDespues,
  delBandoPJ,
  distanciaEntre,
  dondeSeAparta,
  empezarEnCurso,
  enSuPreferencia,
  esIlusion,
  formaDeGiro,
  estaInconsciente,
  ID_BLOQUEO,
  esLiberarse,
  leerLiberarse,
  UCHI_MAWASHI,
  ID_CHOQUE,
  ID_ESQUIVA,
  ID_MARCAR,
  contraQuienes,
  esperarHasta,
  DEL_AGARRE,
  MANIOBRAS,
  motivoManiobra,
  golpesDeCadena,
  sigiloSinHide,
  OCULTARSE,
  BAJO_LA_MANTA,
  interrumpe,
  loDelSegundo,
  mapaPanel,
  motivoFin,
  nombreALaVista,
  ordenAlDeclarar,
  pasarAlSiguiente,
  planearPJ,
  refuerzaCon,
  SEGUNDOS,
  seResiste,
  siguientePendiente,
  textoALaVista,
  tieneCuracion,
  TOQUE_DE_CLON,
  type AccionDeNpc,
  type Combate,
  type LanzaPlan,
  type MapaPanel,
  type Participante,
  type Pendiente,
  type PlanDeNpc,
  type PlanPJ,
  type ReaccionPlan,
} from '@shinobi/motor';

import { ErrorHerramienta, type Herramienta } from './claude.js';
import { combateDe, guardarCombate } from './herramientas/combate.js';
import { herramientasSesion, type ContextoHerramientas } from './herramientas/sesion.js';
import { activarDefensa, conLaDefensa, defensaDeUke, entradaDe, golpeDeCadena, golpeDeIchiNi, golpesDeMas, resumen, sinZutsuEntablado } from './turno-pj.js';
import { problemaDeEntrada } from './validar-entrada.js';

/** Quienes declaran después que el jugador: a ellos les toca ahora. */
export function declaranDespues(c: Combate): Participante[] {
  const pj = c.participantes.find((p) => p.esPJ);
  return pj ? ordenAlDeclarar(c).filter((p) => !p.esPJ && declaraDespues(c, p, pj)) : [];
}

// ---------------------------------------------------------------------------
// Lo que declaran los rivales
// ---------------------------------------------------------------------------

const DE_NPC = ['tecnica_npc', 'mover', 'herramienta', 'regenerar_chakra', 'concentrarse', 'invocacion', 'senjutsu', 'tirada_sigilo'];
const DEFENSAS = ['esquiva', 'bloqueo', 'choque', 'reflejo', 'ninguna'];

/** Quién hace esa acción: para comprobar que un NPC solo mueve a los suyos. */
const autorDe = (a: AccionDeNpc): unknown => a.entrada.npc ?? a.entrada.personaje ?? a.entrada.participante ?? a.entrada.nombre ?? a.entrada.invocador;

/** El contexto sobre una copia que no se guarda. */
function ensayo(ctx: ContextoHerramientas): ContextoHerramientas {
  const sesion = new Proxy({}, { get: (_o, k) => (k === 'then' ? undefined : async () => (k === 'hechosDe' ? [] : { id: 'ensayo' })) }) as ContextoHerramientas['sesion'];
  return { ...ctx, sesion, partida: structuredClone(ctx.partida), estado: structuredClone(ctx.estado), respuesta: undefined };
}

async function ejecutar(ctx: ContextoHerramientas, nombre: string, entrada: Record<string, unknown>): Promise<unknown> {
  const h = herramientasSesion(ctx).find((x) => x.definicion.name === nombre);
  if (!h) throw new ErrorHerramienta(`No existe la herramienta «${nombre}».`);
  const problema = problemaDeEntrada(h.definicion.input_schema, entrada);
  if (problema) throw new ErrorHerramienta(problema);
  return h.ejecutar(entrada);
}

const esReaccion = (a: AccionDeNpc) => a.entrada.reaccion === true;
/** La entrada con su segundo, para la herramienta que lo admite. */
const conSegundo = (a: AccionDeNpc): Record<string, unknown> =>
  a.herramienta === 'mover' ? { ...a.entrada, desde: a.segundo } : a.herramienta === 'tecnica_npc' || a.herramienta === 'herramienta' || a.herramienta === 'regenerar_chakra' ? { ...a.entrada, segundo: a.segundo } : a.entrada;

/** El mismo golpe de Taijutsu (Golpe Rápido, Golpe Fuerte o Agarre) que ya ha declarado para un segundo anterior. */
const repiteGolpe = (plan: PlanDeNpc, a: AccionDeNpc): boolean =>
  MANIOBRAS.includes(String(a.entrada.id)) && plan.acciones.some((x) => x.segundo < a.segundo && x.entrada.id === a.entrada.id && autorDe(x) === autorDe(a));

const AGARRE = 'TAIJ003R';
const RENSOKU = 'TAIJ103E';
const KANSETSU = 'TAIJ302E';
const ICHI_NI = 'TAIJ202E';
const UKE_NAGASHI = 'TAIJ101E';
const ZUTSU_UCHI = 'TAIJ201E';
/** Lo que sigue a su Golpe Rápido en la misma acción (maniobras.ts): los golpes de Rensoku Dageki y el de Ichi-Ni. */
interface Cadena {
  quedan: number;
  golpe: Record<string, unknown>;
  fuerte: Record<string, unknown> | null;
}
/**
 * El golpe de Taijutsu de un rival, con sus especialidades en «con», como las del jugador: Rensoku Dageki e Ichi-Ni van
 * detrás, Uke Nagashi activa antes su Bloqueo o su Esquiva y Zutsū Uchi no va si siguen entablados.
 */
function golpeDeNpc(c: Combate, a: AccionDeNpc): { accion: AccionDeNpc; cadena?: Cadena; activa?: string[] } {
  const con = Array.isArray(a.entrada.con) ? (a.entrada.con as unknown[]).map(String) : [];
  const p = buscarParticipante(c, String(a.entrada.npc ?? ''));
  if (a.herramienta !== 'tecnica_npc' || !p || !con.length || !MANIOBRAS.includes(String(a.entrada.id))) return { accion: a };
  const falta = con.find((x) => [RENSOKU, ICHI_NI].includes(x) && !p.especialidades?.includes(x));
  if (falta) throw new ErrorHerramienta(`${p.nombre} no tiene esa especialidad (${falta}).`);
  const rapido = a.entrada.id === 'TAIJ001R';
  const quedan = con.filter((x) => !(rapido && [RENSOKU, ICHI_NI].includes(x)) && !(x === ZUTSU_UCHI && p.entablado));
  const base = { npc: p.nombre, mejoras: [] };
  return {
    accion: { ...a, entrada: { ...a.entrada, con: quedan } },
    ...(rapido && con.some((x) => x === RENSOKU || x === ICHI_NI)
      ? { cadena: { quedan: con.includes(RENSOKU) ? golpesDeCadena(p) : 0, golpe: { ...a.entrada, con: [RENSOKU] }, fuerte: con.includes(ICHI_NI) ? { ...base, id: 'TAIJ002R', con: [ICHI_NI] } : null } }
      : {}),
    ...(con.includes(UKE_NAGASHI) && !p.bloqueo && !p.esquiva ? { activa: [ID_BLOQUEO, ID_ESQUIVA].filter((id) => !p.cooldowns[id]) } : {}),
  };
}

/** Kansetsu Dageki o Kōsoku Shime de un rival que aún no tiene a nadie agarrado, con su Agarre ya lanzado: van detrás de él. */
const trasSuAgarre = (c: Combate, a: AccionDeNpc): boolean => {
  const p = buscarParticipante(c, String(a.entrada.npc ?? ''));
  return a.herramienta === 'tecnica_npc' && !!p && DEL_AGARRE.includes(String(a.entrada.id)) && !!p.especialidades?.includes(String(a.entrada.id)) && !!motivoManiobra(c, p, String(a.entrada.id), []);
};
const conAgarreAntes = (plan: PlanDeNpc, a: AccionDeNpc): boolean => plan.acciones.some((x, i) => x.entrada.id === AGARRE && autorDe(x) === autorDe(a) && (x.segundo < a.segundo || (x.segundo === a.segundo && i < plan.acciones.indexOf(a))));

/** Juega en una copia lo que declaran, para que el motor diga ya lo que no puede ser. */
async function probarPlanes(ctx: ContextoHerramientas, planes: PlanDeNpc[]): Promise<{ mal: string[]; buenas: Set<AccionDeNpc> }> {
  const copia = ensayo(ctx);
  const mal: string[] = [];
  const buenas = new Set<AccionDeNpc>();
  for (let s = 1; s <= SEGUNDOS; s++) {
    for (const plan of planes) {
      for (const a of plan.acciones.filter((x) => x.segundo === s)) {
        // Una reacción solo tiene sentido cuando llega el ataque: se comprueba entonces.
        if (esReaccion(a)) {
          buenas.add(a);
          continue;
        }
        // Si su Agarre coge a alguien o no, se sabe al resolverlo: se comprueba entonces.
        if (conAgarreAntes(plan, a) && trasSuAgarre(combateDe(copia)!, a)) {
          buenas.add(a);
          continue;
        }
        try {
          const g = golpeDeNpc(combateDe(copia)!, a);
          if (g.activa?.[0]) await ejecutar(copia, 'tecnica_npc', { npc: a.entrada.npc, id: g.activa[0], mejoras: [], reaccion: true });
          await ejecutar(copia, a.herramienta, structuredClone(conSegundo(g.accion)));
          buenas.add(a);
        } catch (e) {
          if (!(e instanceof ErrorHerramienta)) throw e;
          // Repetir un golpe de Taijutsu vale si para entonces han entablado, y eso se sabe en su segundo (13.5: ahí no gasta cooldown).
          if (/en cooldown/.test(e.message) && repiteGolpe(plan, a)) {
            buenas.add(a);
            continue;
          }
          mal.push(`${plan.npc}, segundo ${s}, ${a.herramienta}: ${e.message}`);
        }
      }
    }
    const c = combateDe(copia);
    if (!c?.enCurso) break;
    pasarAlSiguiente(c);
  }
  return { mal, buenas };
}

/** Lee lo que manda Claude. Lanza si le falta alguien o algo no se entiende. */
function leerPlanes(c: Combate, entrada: unknown): PlanDeNpc[] {
  const van = declaranDespues(c).map((p) => p.nombre);
  const lista = (entrada as { npcs: { npc: string; acciones: { segundo: number; herramienta: string; entrada: unknown; objetivo?: string }[]; defensas: { segundo: number; defensa: string[] }[] }[] }).npcs;
  const planes = lista.map((n): PlanDeNpc => {
    const npc = van.find((x) => x.toLowerCase() === n.npc.trim().toLowerCase());
    if (!npc) throw new ErrorHerramienta(`«${n.npc}» no declara ahora. Declaran: ${van.join(', ')}.`);
    const acciones = n.acciones.map((a): AccionDeNpc => {
      if (a.segundo < 1 || a.segundo > SEGUNDOS) throw new ErrorHerramienta(`${npc}: un turno son ${SEGUNDOS} segundos, di del 1 al ${SEGUNDOS}.`);
      const datos = a.entrada;
      if (!datos || typeof datos !== 'object' || Array.isArray(datos)) throw new ErrorHerramienta(`${npc}: «entrada» es un objeto con lo que pide ${a.herramienta}.`);
      const { segundo: _, desde: __, ...limpia } = datos as Record<string, unknown>;
      const accion: AccionDeNpc = { segundo: a.segundo, herramienta: a.herramienta, entrada: limpia, ...(a.objetivo?.trim() ? { objetivo: a.objetivo.trim() } : {}) };
      const autor = buscarParticipante(c, String(autorDe(accion) ?? ''));
      if (accion.herramienta !== 'invocacion' && (!autor || (autor.nombre !== npc && autor.invocador !== npc))) throw new ErrorHerramienta(`${npc}: en «entrada» de ${a.herramienta} pon su nombre o el de un clon o una invocación suya.`);
      return accion;
    });
    return { npc, acciones, defensas: n.defensas.filter((d) => d.segundo >= 1 && d.segundo <= SEGUNDOS) };
  });
  const faltan = van.filter((x) => !planes.some((p) => p.npc === x));
  if (faltan.length) throw new ErrorHerramienta(`Falta lo que declara ${faltan.join(' y ')}: mándalos a todos en una sola llamada.`);
  return planes;
}

/**
 * Lo que hacen en el turno quienes declaran después que el jugador. Va siempre en la lista de herramientas, para no
 * cambiar la caché; fuera de su momento se rechaza.
 */
export function herramientaDeclararRivales(ctx: ContextoHerramientas, toca: { declarar?: (planes: PlanDeNpc[]) => void } = {}): Herramienta {
  let intentos = 0;
  return {
    definicion: {
      name: 'declarar_rivales',
      description:
        'Solo cuando te lo pida el contexto (<declarar>): los que declaran después que el jugador deciden de una vez sus tres segundos y el motor los juega uno a uno, sin volver a preguntarte. acciones: qué hace en cada segundo, con la misma herramienta y la misma entrada que usarías (tecnica_npc, mover, herramienta, regenerar_chakra, concentrarse, invocacion, senjutsu o tirada_sigilo), sin «segundo» ni «desde» dentro: el segundo va fuera. Una acción por segundo y, aparte, un movimiento por segundo (mover con segundos 1, una entrada para cada uno). objetivo: contra quién va, si es un golpe cuerpo a cuerpo. Si algo lo hace oculto (Hide, uno por turno), pon además tirada_sigilo en ese mismo segundo, justo detrás de la técnica o, con moverse true, antes de mover y gastando su acción: el motor tira y el jugador no lo ve si pasa inadvertido. Una técnica con la que se defiende va con reaccion true en su entrada y en el segundo del ataque. defensas: cómo se defiende en cada segundo, por orden de preferencia (esquiva, bloqueo, choque, reflejo, ninguna): el motor usa la primera que pueda, elige hacia dónde se aparta y activa solo la Esquiva o el Bloqueo; choque y reflejo piden su técnica en acciones. Las especialidades de Taijutsu van en «con» del golpe: con Golpe Rápido, Rensoku Dageki (TAIJ103E) e Ichi-Ni (TAIJ202E), y el motor lanza detrás los golpes que siguen; con Uke Nagashi (TAIJ101E) activa solo su defensa. Kansetsu Dageki (TAIJ302E) y Kōsoku Shime (TAIJ303E) son acciones aparte, en el mismo segundo que su Agarre y detrás de él: salen si lo agarra. En el segundo en que bloquea no actúa, y en el que esquiva no anda.',
      input_schema: {
        type: 'object',
        properties: {
          npcs: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                npc: { type: 'string' },
                acciones: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: { segundo: { type: 'integer' }, herramienta: { type: 'string', enum: DE_NPC }, entrada: { type: 'object' }, objetivo: { type: 'string' } },
                    required: ['segundo', 'herramienta', 'entrada'],
                    additionalProperties: false,
                  },
                },
                defensas: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: { segundo: { type: 'integer' }, defensa: { type: 'array', items: { type: 'string', enum: DEFENSAS } } },
                    required: ['segundo', 'defensa'],
                    additionalProperties: false,
                  },
                },
              },
              required: ['npc', 'acciones', 'defensas'],
              additionalProperties: false,
            },
          },
        },
        required: ['npcs'],
        additionalProperties: false,
      },
    },
    async ejecutar(e) {
      const c = combateDe(ctx);
      if (!toca.declarar || !c) throw new ErrorHerramienta('Ahora no: lo que declaran los rivales solo se pide al empezar un turno que va segundo a segundo. Usa las herramientas de siempre.');
      const planes = leerPlanes(c, e);
      const { mal, buenas } = await probarPlanes(ctx, planes);
      intentos += 1;
      // A la tercera, vale lo que el motor acepta: el jugador está esperando.
      if (mal.length && intentos < 3) throw new ErrorHerramienta(`El motor no acepta esto; corrígelo y manda otra vez a todos: ${mal.join(' | ')}`);
      for (const p of planes) p.acciones = p.acciones.filter((a) => buenas.has(a));
      toca.declarar(planes);
      return { resumen: 'Declarado.' };
    },
  };
}

/** Lo que se le pide a Claude cuando solo tiene que declarar por los rivales. */
export function textoDeclarar(c: Combate): string {
  const e = c.enCurso!;
  const nombres = declaranDespues(c).map((p) => p.nombre).join(', ');
  // Lo que hace con su Hide no existe para ellos (13.6).
  const suyas = e.acciones.filter((a) => !a.lanza.oculta && a.lanza.id !== OCULTARSE).map((a) => `segundo ${a.cae}, ${MANIOBRAS.includes(a.lanza.id) ? 'un golpe de Taijutsu (no saben cuál: 13.5)' : a.lanza.nombre}${a.lanza.clon ? ` (${a.lanza.clon})` : ''}`);
  return `<declarar>
Ahora no narras ni resuelves nada. El jugador ya ha declarado y les toca a ${nombres}, que declaran después que él: ven lo que hace, salvo lo sigiloso. Decide sus tres segundos con una sola llamada a declarar_rivales y no escribas nada más. Cada uno actúa según su ficha, lo que sabe y lo que ve; no uses lo que solo sabes tú.
Lo que ha declarado el jugador: ${suyas.join('; ') || 'ninguna técnica'}. Hacia dónde apunta y a dónde se mueve lo elige en cada segundo.${e.acciones.length > suyas.length ? ' Lo que haya escrito como oculto ([HIDE]) no lo saben: que no cambie nada de lo que hacen.' : ''}
</declarar>`;
}

/** Guarda lo que declara el jugador. `rivales` hace la llamada a Claude, si hace falta. */
export async function declararTurno(
  ctx: ContextoHerramientas,
  datos: { texto: string; reacciones: ReaccionPlan[]; acciones: LanzaPlan[] },
  rivales: () => Promise<PlanDeNpc[]>,
): Promise<void> {
  const c = combateDe(ctx);
  if (!c) throw new ErrorHerramienta('No estás en combate.');
  const r = empezarEnCurso(c, datos);
  if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
  if (declaranDespues(c).length) c.enCurso!.rivales = await rivales();
  // Mientras Claude pensaba no ha cambiado nada: la app espera y el servidor no deja jugar otra cosa.
  await guardarCombate(ctx, c);
}

// ---------------------------------------------------------------------------
// Un segundo
// ---------------------------------------------------------------------------

/** Lo que devuelve jugar un segundo: el mapa con todo ya lanzado, antes de resolverlo, y lo que se ha visto. */
export interface SegundoJugado {
  segundo: number;
  /** El mapa con lo que ha salido y todos en su sitio; el estado lleva cómo queda. */
  enElAire?: MapaPanel;
  sucesos: string[];
  acabado: boolean;
}

/** De una técnica elegida en las ventanas a la herramienta que la hace. */
function herramientaDe(t: LanzaPlan, pj: string, reaccion: boolean): { nombre: string; entrada: Record<string, unknown> } {
  const segundo = t.segundo ? { segundo: t.segundo } : {};
  if (t.id === CONCENTRARSE) return { nombre: 'concentrarse', entrada: { participante: pj, segundos: t.cantidad ?? 1 } };
  if (t.id === CLONES_CONCENTRADOS) return { nombre: 'concentrarse', entrada: { participante: pj, clones: t.cantidad ?? 1 } };
  if (t.id === TOQUE_DE_CLON) return { nombre: 'invocacion', entrada: { accion: 'atacar', nombre: t.clon } };
  if (t.id === ID_MARCAR) return { nombre: 'herramienta', entrada: { accion: 'marcar', personaje: t.clon, ...segundo } };
  if (t.id === OCULTARSE) return { nombre: 'tirada_sigilo', entrada: { personaje: pj, reduccion: 0, moverse: true, ...(t.variante === BAJO_LA_MANTA ? { manta: true } : {}) } };
  const suelta = leerLiberarse(t.id);
  if (suelta) return { nombre: 'resistir_control', entrada: { atacante: suelta.de, objetivo: pj, tipo: suelta.tipo, liberandose: true } };
  const [clase, uso, dato] = t.id.split(':');
  if (clase === 'OLFATEAR') return { nombre: 'herramienta', entrada: { accion: 'olfatear', personaje: t.clon, objetivo: t.id.slice('OLFATEAR:'.length), ...segundo } };
  if (clase === 'REMEDIO') return { nombre: 'herramienta', entrada: { accion: uso, personaje: pj, para: dato, ...segundo } };
  if (clase === 'CLAVADA') return { nombre: 'herramienta', entrada: { accion: uso, personaje: pj, numero: Number(dato), ...segundo } };
  return { nombre: t.clon ? 'tecnica_npc' : 'usar_tecnica', entrada: { ...entradaDe(t, reaccion), ...segundo } };
}

const CONTROL_FISICO = ['NARA101B', 'TAIJ003R', 'YIN001R', 'KUJA301E'];
const tipoDeControl = (x: Pendiente): string =>
  esIlusion(x.tecnica) ? 'ilusion' : CONTROL_FISICO.includes(x.tecnica.id) || /suiton/i.test(x.tecnica.naturaleza ?? '') ? 'control_fisico' : 'control_mental';

const KAWARIMI = 'DEFE101E';
const RESISTENCIA: Record<string, string> = { control_fisico: 'RESI001R', control_mental: 'RESI002R', ilusion: 'RESI003R' };
/** Con qué defensa se resuelve quien se ha defendido con una técnica: por orden, la primera que valga. */
function defensasCon(p: Participante, t: LanzaPlan | null): string[] {
  if (t?.id === KAWARIMI) return ['esquiva', 'ninguna'];
  if (t?.choca || (p.reaccion && interrumpe(p.reaccion)) || /^(BUKI|TAIJ)/.test(t?.id ?? '')) return ['choque', 'reflejo', 'ninguna'];
  return ['reflejo', 'ninguna'];
}

/** No llega: no es que falte algo por decidir. */
const NO_LLEGA = /no llega|lejos|fuera de|alcance|obst[aá]culo|no est[aá] en su trayectoria|m[aá]s de 2 m|ya no|no tiene ning[uú]n ataque/i;

/** Trabaja sin escribir en la base de datos hasta el final: si algo falla a medias, el combate queda como estaba. */
export async function guardandoAlFinal<T>(ctx: ContextoHerramientas, hacer: (ctx: ContextoHerramientas) => Promise<T>): Promise<T> {
  const cambios = new Map<string, () => Promise<unknown>>();
  const real = ctx.sesion as unknown as Record<string, (...a: unknown[]) => Promise<unknown>>;
  let n = 0;
  const sesion = new Proxy(real, {
    get: (o, k: string) => {
      const f = o[k];
      if (typeof f !== 'function') return f;
      if (!/^(actualizar|guardar)/.test(k)) return f.bind(o);
      return async (...a: unknown[]) => {
        // De la misma misión, el último estado lleva todo lo anterior.
        const clave = k === 'actualizarMision' ? `${k}:${String(a[0])}` : `${k}:${++n}`;
        cambios.delete(clave);
        cambios.set(clave, () => f.apply(o, a));
        return { id: String(a[0]) };
      };
    },
  }) as unknown as ContextoHerramientas['sesion'];
  const r = await hacer({ ...ctx, sesion });
  for (const guardar of cambios.values()) await guardar();
  return r;
}

export async function jugarSegundo(ctx: ContextoHerramientas, plan: PlanPJ): Promise<SegundoJugado> {
  const c = combateDe(ctx);
  const e = c?.enCurso;
  const pj = c?.participantes.find((p) => p.esPJ);
  if (!c || !e || !pj) throw new ErrorHerramienta('No has declarado este turno.');
  if (e.acabado || e.segundo >= SEGUNDOS) throw new ErrorHerramienta('Este turno ya se ha jugado.');
  const s = e.segundo + 1;
  const suyas = loDelSegundo(c, s).acciones;
  // Solo se concreta lo que había escrito (Ivan: «no preguntarme por escrito, yo ya lo he escrito»).
  const quedan = [...suyas];
  const lanza = (plan.acciones ?? []).map((t): LanzaPlan => {
    const i = quedan.findIndex((a) => a.lanza.id === t.id && a.lanza.clon === t.clon);
    if (i < 0) throw new ErrorHerramienta(`${t.nombre} no la has declarado para el segundo ${s}.`);
    const [a] = quedan.splice(i, 1);
    const { segundo: _, ...suya } = t;
    // Con su Hide, como lo declaró.
    const resto: LanzaPlan = a!.lanza.oculta ? { ...suya, oculta: true } : suya;
    // Si ha dejado pasar algún segundo, el motor tiene que esperar al suyo.
    return a!.desde > (pj.acciones ?? 0) + 1 && !t.clon && t.id !== ID_CHOQUE ? { ...resto, segundo: a!.desde } : resto;
  });
  const ataques = ataquesContraPJ(c).filter((x) => (x.segundo ?? 1) === s);
  const reacciones = plan.reacciones.filter((r) => ataques.some((x) => x.id === r.ataque));
  const r = planearPJ(c, { ...plan, reacciones, acciones: lanza });
  if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
  const limpio = c.planPJ!;
  const sucesos: string[] = [];
  const visto = (de: Participante, texto: string) => {
    const oculto = !delBandoPJ(c, de) && (de.ocultoDe || de.inadvertido?.posicion);
    if (!oculto) sucesos.push(textoALaVista(c, texto));
  };

  const usar = async (nombre: string, entrada: Record<string, unknown>, que: string, probando = false): Promise<{ ok: true; r: Record<string, unknown> } | { ok: false; motivo: string }> => {
    try {
      const salida = await ejecutar(ctx, nombre, entrada);
      e.hecho.push(`Segundo ${s}. ${que}: ${resumen(salida)}`);
      return { ok: true, r: (salida && typeof salida === 'object' ? salida : {}) as Record<string, unknown> };
    } catch (error) {
      if (!(error instanceof ErrorHerramienta)) throw error;
      if (!probando) e.fallos.push(`Segundo ${s}. ${que}: ${error.message}`);
      return { ok: false, motivo: error.message };
    }
  };
  const ultimoDe = (quien: string) => (c.pendientes ?? []).filter((x) => x.atacante === quien).at(-1);

  // 1. Lo que lanza cada uno en este segundo.
  const chocaCon = limpio.reacciones.some((x) => x.lanza?.choca && x.con === undefined);
  /** El rival en pie de más Sigilo, entre esos si alguno lo es. */
  const masAtento = (entre?: string[]): Participante | undefined => {
    const rivales = c.participantes.filter((p) => !delBandoPJ(c, p) && !p.escapado && !estaInconsciente(p));
    const suyos = rivales.filter((p) => entre?.includes(p.nombre));
    return (suyos.length ? suyos : rivales).sort((a, b) => b.cuerpoActual.sigilo - a.cuerpoActual.sigilo)[0];
  };
  /** El que se ve con ese nombre; si son varios (un clon y él), el más cercano. */
  const deVista = (nombre: string, desde: Participante = pj): Participante | undefined =>
    c.participantes
      .filter((p) => !delBandoPJ(c, p) && !p.escapado && !estaInconsciente(p) && nombreALaVista(c, p) === nombre)
      .sort((a, b) => (desde.pos && a.pos && b.pos ? distanciaEntre(desde.pos, a.pos) - distanciaEntre(desde.pos, b.pos) : 0))[0];
  /** De quién es el Golpe Rápido detrás del que van los de Rensoku Dageki o el de Ichi-Ni. */
  const cadenas = new Map<string, Cadena>();
  const lanzarSuya = async (pedida: LanzaPlan, reaccion: boolean): Promise<boolean> => {
    const t = pedida.clon ? pedida : sinZutsuEntablado(pedida, pj);
    if (t !== pedida) sucesos.push('Zutsū Uchi no sale: seguís entablados. Va el Golpe Fuerte solo.');
    const refuerza = refuerzaCon(pj, t.id);
    const van = (t.con ?? []).filter((x) => !x.veces && x.id !== 'TAIJ202E').map((x) => x.nombre);
    const { nombre, entrada } = herramientaDe(t, pj.nombre, reaccion || refuerza);
    if (t.id === OCULTARSE) {
      const busca = masAtento();
      if (!busca) return false;
      entrada.buscador = busca.nombre;
      if (t.segundo) esperarHasta(c, pj, t.segundo);
    }
    if (esLiberarse(t.id)) {
      const { tipo, de } = leerLiberarse(t.id)!;
      const quienEs = deVista(de);
      if (!quienEs) return false;
      entrada.atacante = quienEs.nombre;
      if (t.segundo) esperarHasta(c, pj, t.segundo);
      // Las mejoras de su Resistencia van con el intento (tecnicas-academia.md).
      if (t.mejoras?.length) await usar('usar_tecnica', { ...conLaDefensa(RESISTENCIA[tipo]!), mejoras: t.mejoras.map((m) => m.indice) }, `${pj.nombre} usa su Resistencia para liberarse`);
    }
    const uke = t.clon ? null : defensaDeUke(t, pj);
    if (uke) {
      const lista = await usar('usar_tecnica', uke.entrada, `${pj.nombre} activa ${uke.que} para Uke Nagashi`);
      if (!lista.ok) sucesos.push(`Uke Nagashi no puede contar con ${uke.que}: ${textoALaVista(c, lista.motivo)}`);
    }
    const antes = c.ultimoAtaque;
    const quien = t.clon ? (buscarParticipante(c, t.clon) ?? pj) : pj;
    const salio = await usar(nombre, entrada, `${quien.nombre} lanza ${t.nombre} (${t.id}${t.variante ? `, ${t.variante}` : ''})${reaccion ? ' como reacción' : ''}`);
    if (!salio.ok) {
      sucesos.push(`${t.nombre} no sale: ${textoALaVista(c, salio.motivo)}`);
      return false;
    }
    if (esLiberarse(t.id)) {
      sucesos.push(salio.r.gana === 'atacante' ? `Intentas liberarte de ${leerLiberarse(t.id)!.de}, pero no puedes.` : `Te liberas de ${leerLiberarse(t.id)!.de}.`);
      return true;
    }
    sucesos.push(t.id === KANSETSU && !pj.entablado ? `Kansetsu Dageki: tu Agarre le lesionará ${t.variante === 'Pierna' ? 'la pierna' : 'el brazo'} al acabar el turno siguiente, en vez de hacerle daño.` : t.id === OCULTARSE ? (salio.r.resultado === 'Detectada' ? (t.variante === BAJO_LA_MANTA ? 'Te escondes bajo la manta, pero te ven.' : 'Intentas moverte oculto, pero te ven.') : (t.variante === BAJO_LA_MANTA ? 'Te quedas bajo la manta: no saben dónde estás.' : 'Te mueves oculto: no saben dónde estás.')) : `${t.clon ? `${quien.nombre} usa` : 'Usas'} ${t.nombre}${van.length ? ` con ${van.join(' y ')}` : ''}.`);
    if (t.contra && c.ultimoAtaque !== antes) ultimoDe(quien.nombre)!.contra = deVista(t.contra, quien)?.nombre ?? t.contra;
    if (!t.clon && (golpesDeMas(t) || golpeDeIchiNi(t))) cadenas.set(pj.nombre, { quedan: golpesDeMas(t), golpe: golpeDeCadena(t), fuerte: golpeDeIchiNi(t) });
    // Una cura que no dice a quién es para él.
    if (!t.clon && pj.ultima?.id === t.id && tieneCuracion(pj.ultima.efectos)) await usar('aplicar_curacion', { usuario: pj.nombre, objetivo: pj.nombre }, `${pj.nombre} se cura`, true);
    if (t.sombra) e.sombra = { segundo: s + 1, lanza: t };
    if (t.oculta) {
      // Tira Sigilo aquel contra quien va; si pueden notarla varios, el más atento (13.6).
      const x = c.ultimoAtaque !== antes ? ultimoDe(quien.nombre) : undefined;
      const busca = masAtento(x && contraQuienes(c, x));
      const tira = busca && (await usar('tirada_sigilo', { personaje: quien.nombre, buscador: busca.nombre, reduccion: 0 }, `${quien.nombre} lo hace oculto`));
      if (tira) sucesos.push(!tira.ok ? `No puedes ocultarlo: ${textoALaVista(c, tira.motivo)}` : tira.r.resultado === 'Detectada' ? `${nombreALaVista(c, busca)} lo ve venir.` : `${nombreALaVista(c, busca)} no lo ve venir.`);
    }
    return true;
  };
  const repite = e.sombra?.segundo === s ? e.sombra.lanza : undefined;
  if (repite) {
    delete e.sombra;
    const seDefiende = limpio.reacciones.some((x) => x.con === undefined && (x.defensa === 'bloqueo' || (x.defensa === 'tecnica' && !x.lanza?.clon)));
    const no = seDefiende ? 'en este segundo te defiendes.' : pj.aturdido ? 'estás aturdido.' : null;
    const salio = no ? null : await usar('usar_tecnica', entradaDe({ ...repite, id: 'BUKI202E', variante: undefined, mejoras: [] }, false), `${pj.nombre} lo repite en su sombra (Kage Shuriken)`);
    if (salio?.ok) sucesos.push('Usas Kage Shuriken: otro igual en su sombra.');
    else {
      if (no) e.fallos.push(`Segundo ${s}. Kage Shuriken: ${no}`);
      sucesos.push(`Kage Shuriken no sale: ${no ?? textoALaVista(c, (salio as { motivo: string }).motivo)}`);
    }
  }
  /** Kansetsu Dageki o Kōsoku Shime cuando aún no lo tiene agarrado: justo detrás del Agarre, del que forman parte. */
  const trasAgarrar: { de: string; id: string; nombre: string; lanzar: () => Promise<boolean> }[] = [];
  for (const t of limpio.acciones ?? []) {
    if (chocaCon && t.id === ID_CHOQUE && !t.clon) continue;
    if (!t.clon && DEL_AGARRE.includes(t.id) && motivoManiobra(c, pj, t.id, [])) trasAgarrar.push({ de: pj.nombre, id: t.id, nombre: t.nombre, lanzar: () => lanzarSuya(t, false) });
    else await lanzarSuya(t, false);
  }
  const lanzado: { autor: Participante; t: NonNullable<Participante['ultima']> }[] = [];
  const deNpc = async (a: AccionDeNpc, npc: string): Promise<void> => {
    const antes = c.ultimoAtaque;
    const autor = buscarParticipante(c, String(autorDe(a) ?? npc)) ?? buscarParticipante(c, npc)!;
    if (estaInconsciente(autor) || autor.escapado) return;
    if (trasSuAgarre(c, a) && !trasAgarrar.some((x) => x.de === autor.nombre && x.id === a.entrada.id)) {
      const nombre = String(a.entrada.id);
      trasAgarrar.push({
        de: autor.nombre,
        id: nombre,
        nombre,
        lanzar: async () => {
          const salio = await usar(a.herramienta, { ...a.entrada }, `${autor.nombre} (${a.herramienta} ${nombre})`);
          if (salio.ok && autor.ultima?.id === nombre) visto(autor, `${autor.nombre} usa ${autor.ultima.nombre}.`);
          return salio.ok;
        },
      });
      return;
    }
    const g = golpeDeNpc(c, a);
    for (const id of g.activa ?? []) if ((await usar('tecnica_npc', { npc: autor.nombre, id, mejoras: [], reaccion: true }, `${autor.nombre} activa ${id === ID_BLOQUEO ? 'el Bloqueo' : 'la Esquiva'} para Uke Nagashi`, true)).ok) break;
    const salio = await usar(a.herramienta, conSegundo(g.accion), `${autor.nombre} (${a.herramienta}${typeof a.entrada.id === 'string' ? ` ${a.entrada.id}` : ''})`);
    if (!salio.ok) return;
    if (g.cadena) cadenas.set(autor.nombre, g.cadena);
    if (a.objetivo && c.ultimoAtaque !== antes) ultimoDe(autor.nombre)!.contra = a.objetivo;
    const t = esReaccion(a) ? autor.reaccion : autor.ultima;
    if (a.herramienta === 'tecnica_npc' && t) lanzado.push({ autor, t });
  };
  /** Lo que se cuenta de lo que lanzan, cuando ya han tirado su Sigilo. */
  const contarLanzado = () => {
    for (const { autor, t } of lanzado.splice(0)) if (!autor.inadvertido?.tecnicas?.includes(t.id)) visto(autor, `${autor.nombre} usa ${t.nombre}.`);
  };
  const deEllos = e.rivales.flatMap((p) => p.acciones.filter((a) => a.segundo === s).map((a) => ({ a, npc: p.npc })));
  for (const { a, npc } of deEllos) if (!esReaccion(a)) await deNpc(a, npc);
  contarLanzado();

  // 2. Se mueven todos y sale lo de este segundo.
  const aplaza = plan.dejaDeGirar ? quedan.filter((a) => !a.lanza.id.startsWith('INUZ')).map((a) => a.lanza) : [];
  const donde = new Map(c.participantes.map((p) => [p.nombre, p.pos && { ...p.pos }]));
  const giraban = new Set(c.participantes.filter((p) => formaDeGiro(p)).map((p) => p.nombre));
  const pasa = pasarAlSiguiente(c, aplaza);
  e.hecho.push(...pasa);
  for (const p of c.participantes) {
    const antes = donde.get(p.nombre);
    const anda = antes && p.pos ? Math.hypot(p.pos.x - antes.x, p.pos.y - antes.y) : 0;
    if (!p.esPJ && anda >= 0.5) visto(p, `${p.nombre} se mueve ${String(Math.round(anda * 10) / 10).replace('.', ',')} m.`);
  }
  const enElAire = c.mapa ? mapaPanel(c) : undefined;

  // 3. Las defensas con técnica, justo antes de lo que paran; Choque, delante.
  const conQue = new Map<number, LanzaPlan | null>();
  for (const x of limpio.reacciones) {
    if (x.defensa !== 'tecnica' || !x.lanza || x.con !== undefined) continue;
    const choque = x.lanza.choca ? limpio.acciones?.find((t) => t.id === ID_CHOQUE && !t.clon) : undefined;
    if (choque && !choque.lanzada) await lanzarSuya(choque, true);
    conQue.set(x.ataque, (await lanzarSuya(x.lanza, true)) ? x.lanza : null);
  }
  for (const { a, npc } of deEllos) if (esReaccion(a)) await deNpc(a, npc);
  contarLanzado();

  // 4. Se resuelve todo lo del segundo, en su orden.
  const mias = e.acciones.filter((a) => a.cae > s);
  const salta: Pendiente[] = [];
  let sigue: string | null = null;
  for (let i = 0; i < 60; i++) {
    const toca = siguientePendiente(c, salta);
    if (!toca) break;
    const { x, contra } = toca;
    if (x.forcejeo && s > 1) {
      salta.push(x);
      continue;
    }
    const hecho = await resolver(x, contra);
    if (hecho.ok) {
      const a = buscarParticipante(c, x.atacante);
      if (a) visto(a, hecho.frase);
      // Un choque que sigue empujando se decide el turno que viene.
      if (x.forcejeo) salta.push(x);
      // Si han entablado, el que se resolvía puede ser el del rival.
      if (x.tecnica.id === AGARRE) await delAgarre(x.atacante, contra);
      if (cadenas.has(x.atacante) && x.tecnica.id === 'TAIJ001R') await encadenar(x.atacante, contra);
      if (cadenas.has(contra) && buscarParticipante(c, contra)?.entablado === x.atacante) await encadenar(contra, x.atacante);
      continue;
    }
    if (NO_LLEGA.test(hecho.motivo)) {
      c.pendientes = (c.pendientes ?? []).filter((y) => y !== x);
      e.hecho.push(`Segundo ${s}. ${x.tecnica.nombre} de ${x.atacante} no llega a ${contra}: ${hecho.motivo}`);
      const a = buscarParticipante(c, x.atacante);
      if (a) visto(a, `${x.tecnica.nombre} de ${x.atacante} no llega a ${contra}.`);
      continue;
    }
    sigue = `${x.tecnica.nombre} (${x.tecnica.id}) de ${x.atacante} contra ${contra}: ${hecho.motivo}`;
    break;
  }
  for (const x of c.pendientes ?? []) {
    const suyo = x.segundo === s && buscarParticipante(c, x.atacante);
    if (suyo && delBandoPJ(c, suyo) && !x.opcional && !x.forcejeo && x !== salta.at(-1) && !(x.resueltoContra ?? []).length) visto(suyo, `${suyo.esPJ ? `Tu ${x.tecnica.nombre}` : `${x.tecnica.nombre} de ${suyo.nombre}`} no le da a nadie.`);
  }
  for (const a of mias) if (!e.acciones.includes(a)) sucesos.push(`Pierdes ${a.lanza.nombre}: te han interrumpido.`);
  // Se ve a quién han dejado sin lo que le quedaba (Ivan, 29-12-2026).
  const antesAturdido = new Set(c.participantes.filter((p) => p.aturdido).map((p) => p.nombre));
  e.hecho.push(...acabarSegundo(c));
  if (!plan.dejaDeGirar) for (const p of c.participantes) if (giraban.has(p.nombre) && !formaDeGiro(p)) visto(p, p.esPJ ? 'Te interrumpen el Tsūga: dejas de girar.' : `${p.nombre} deja de girar.`);
  if (s < SEGUNDOS) for (const p of c.participantes) if (p.aturdido && !antesAturdido.has(p.nombre)) visto(p, p.esPJ ? 'Estás aturdido: no haces nada más este turno.' : `${p.nombre} está aturdido: no hace nada más este turno.`);

  /** Lo que va con el Agarre, si ya lo tiene agarrado: se resuelve en el acto, antes que cualquier otra cosa del segundo. */
  async function delAgarre(quien: string, contra: string): Promise<void> {
    const suyas = trasAgarrar.filter((t) => t.de === quien);
    for (const t of suyas) {
      trasAgarrar.splice(trasAgarrar.indexOf(t), 1);
      const p = buscarParticipante(c!, quien)!;
      const antes = c!.ultimoAtaque;
      const no = motivoManiobra(c!, p, t.id, []);
      if (no) {
        if (p.esPJ) sucesos.push(`${t.nombre} no sale: ${textoALaVista(c!, no)}`);
        else e!.hecho.push(`Segundo ${s}. ${t.nombre} de ${quien} no sale: ${no}`);
        continue;
      }
      p.enElSegundo = s;
      const salio = await t.lanzar();
      delete p.enElSegundo;
      if (!salio || c!.ultimoAtaque === antes) continue;
      const x = ultimoDe(quien)!;
      x.contra = contra;
      // Delante de todo lo que quede por resolver: el motor va por orden.
      c!.pendientes = [x, ...c!.pendientes!.filter((y) => y !== x)];
      const hecho = await resolver(x, contra);
      if (hecho.ok) visto(p, hecho.frase);
    }
  }

  /** Tras el Golpe Rápido, en la misma acción: Rensoku Dageki si no han entablado, Ichi-Ni si ha dado al entablar (maniobras.ts). */
  async function encadenar(quien: string, contra: string): Promise<void> {
    const va = cadenas.get(quien)!;
    const p = buscarParticipante(c!, quien);
    const o = buscarParticipante(c!, contra);
    const suceso = async (entrada: Record<string, unknown>, nombre: string, que: string): Promise<boolean> => {
      p!.enElSegundo = s;
      const r = await usar(p!.esPJ ? 'usar_tecnica' : 'tecnica_npc', entrada, `${quien} encadena ${nombre} (${que})`);
      delete p!.enElSegundo;
      if (r.ok) ultimoDe(quien)!.contra = contra;
      if (p!.esPJ) sucesos.push(r.ok ? `Encadenas ${nombre} (${que}).` : `${que} no sigue: ${textoALaVista(c!, r.motivo)}`);
      else if (r.ok) visto(p!, `${quien} encadena ${nombre} (${que}).`);
      return r.ok;
    };
    if (!p || !o || o.escapado || estaInconsciente(o) || estaInconsciente(p)) cadenas.delete(quien);
    else if (p.entablado) {
      cadenas.delete(quien);
      if (va.fuerte && p.trasRapido) await suceso(va.fuerte, 'un Golpe Fuerte', 'Ichi-Ni');
      else if (va.fuerte && p.esPJ) sucesos.push('Ichi-Ni no sale: tu Golpe Rápido no ha dado al entablar.');
      else if (va.quedan && p.esPJ) sucesos.push('Rensoku Dageki no sale: habéis entablado Taijutsu.');
    } else if (va.quedan > 0) {
      cadenas.set(quien, { ...va, quedan: va.quedan - 1 });
      if (!(await suceso(va.golpe, 'otro Golpe Rápido', 'Rensoku Dageki'))) cadenas.delete(quien);
    } else cadenas.delete(quien);
  }

  /** Un intercambio del entablado sin daño: qué ha pasado (combate/entablar.ts). */
  function sinDaño(texto: string): string {
    if (/empatan/.test(texto)) return 'empatáis y se anulan';
    if (/era una finta/.test(texto)) return 'era una finta';
    if (/ya estaba parado/.test(texto)) return 'el golpe queda parado, pero el contraataque no entra';
    const agarrado = /tiene agarrado a/.test(texto) ? c!.participantes.find((p) => p.agarradoPor && p.entablado === p.agarradoPor) : undefined;
    if (!agarrado) return 'ninguno hace daño al otro';
    return agarrado.esPJ ? 'te agarra y gana ventaja para el golpe siguiente' : `agarras a ${nombreALaVista(c!, agarrado)} y ganas ventaja para el golpe siguiente`;
  }

  async function resolver(x: Pendiente, contra: string): Promise<{ ok: true; frase: string } | { ok: false; motivo: string }> {
    const o = buscarParticipante(c!, contra);
    const que = `${x.tecnica.nombre} (${x.tecnica.id}) de ${x.atacante} contra ${contra}`;
    const nombre = o ? nombreALaVista(c!, o) : contra;
    const vida = o?.vida ?? 0;
    const cuenta = x.atacante === pj!.nombre ? `Tu ${x.tecnica.nombre}` : `${x.tecnica.nombre} de ${x.atacante}`;
    // Golpe contra golpe en el mismo segundo es Entablar (13.5 y 13.7), también con un Agarre.
    if (o && !x.tecnica.encadenado && !x.tecnica.sinComparativa && x.tecnica === buscarParticipante(c!, x.atacante)?.ultima && MANIOBRAS.includes(x.tecnica.id)) {
      const y = (c!.pendientes ?? []).find((z) => z.atacante === o.nombre && z.tecnica === o.ultima && (z.segundo ?? 1) === s && MANIOBRAS.includes(z.tecnica.id) && !z.resueltoContra.length);
      const a = buscarParticipante(c!, x.atacante)!;
      if (y && contraQuienes(c!, y)[0] === a.nombre) {
        const antes = [a.vida, o.vida];
        const r = await usar('entablar_taijutsu', { accion: 'resolver', a: a.nombre, b: o.nombre, tecnicasA: [], tecnicasB: [] }, `${a.nombre} y ${o.nombre} entablan Taijutsu`, true);
        if (r.ok) {
          const [pierde, quita] = a.vida < antes[0]! ? [a, antes[0]! - a.vida] : [o, antes[1]! - o.vida];
          const como = quita <= 0 ? sinDaño(String(r.r.resumen ?? '')) : pierde.esPJ ? `te gana y te quita ${quita} de Vida` : `le da a ${nombreALaVista(c!, pierde)}`;
          return { ok: true, frase: `${x.tecnica.nombre} de ${nombreALaVista(c!, a)} contra ${y.tecnica.nombre} de ${nombre}, Taijutsu entablado: ${/ con Uke Nagashi .*Contraataque:/.test(String(r.r.resumen ?? '')) ? 'Uke Nagashi para el golpe y contraataca; ' : ''}${como}.` };
        }
      }
    }
    if (!x.forcejeo && (esIlusion(x.tecnica) || seResiste(x.tecnica))) {
      const r = await usar('resistir_control', { atacante: x.atacante, objetivo: contra, tipo: tipoDeControl(x), liberandose: false, tecnica: x.tecnica.id }, que, true);
      return r.ok ? { ok: true, frase: `${cuenta}: ${nombre} ${r.r.gana === 'atacante' ? 'cae' : 'resiste'}.` } : r;
    }
    let motivo = '';
    for (const defensa of x.forcejeo ? ['choque'] : defensasDe(x, contra)) {
      const activa = defensa === 'esquiva' ? ID_ESQUIVA : defensa === 'bloqueo' ? ID_BLOQUEO : null;
      const suya = o?.esPJ ? reaccionA(x) : undefined;
      const seCambia = defensa === 'esquiva' && suya?.especialidad === KAWARIMI;
      if (seCambia && !o!.kawarimi) {
        const lista = await usar('usar_tecnica', conLaDefensa(KAWARIMI), `${contra} hace el Kawarimi No Jutsu`);
        if (!lista.ok) {
          sucesos.push(`No puedes hacer el Kawarimi: ${textoALaVista(c!, lista.motivo)}`);
          motivo ||= lista.motivo;
          continue;
        }
      }
      const conTecnica = seCambia || (o?.esPJ ? conQue.get(x.id ?? -1)?.id === KAWARIMI : !!o?.kawarimi);
      if (o && activa && !conTecnica && !(defensa === 'esquiva' ? o.esquiva : o.bloqueo)) {
        // Si no le va a servir, que no la pague (Ivan, 1-1-2027). Antes, el Sigilo de lo que va oculto sin un Hide.
        const sigilo = sigiloSinHide(c!, x, o);
        if (sigilo) e!.hecho.push(`Segundo ${s}. ${sigilo}`);
        const inutil = await noLeSirve(x, o, defensa, suya);
        if (inutil) {
          if (o.esPJ && !NO_LLEGA.test(inutil)) sucesos.push(`No puedes ${defensa === 'esquiva' ? 'esquivarlo' : 'bloquearlo'}: ${textoALaVista(c!, inutil)}`);
          motivo ||= inutil;
          continue;
        }
        const lista = o.esPJ
          ? await usar('usar_tecnica', activarDefensa(defensa as 'esquiva' | 'bloqueo', suya?.mejoras), `${contra} activa ${activa === ID_ESQUIVA ? 'la Esquiva' : 'el Bloqueo'}${suya?.mejoras?.length ? ` con ${suya.mejoras.map((m) => m.nombre).join(', ')}` : ''}`, true)
          : await usar('tecnica_npc', { id: activa, mejoras: [], reaccion: true, npc: contra }, `${contra} activa ${activa === ID_ESQUIVA ? 'la Esquiva' : 'el Bloqueo'}`, true);
        if (!lista.ok) {
          if (o.esPJ) sucesos.push(`No puedes ${defensa === 'esquiva' ? 'esquivar' : 'bloquear'}: ${textoALaVista(c!, lista.motivo)}`);
          motivo ||= lista.motivo;
          continue;
        }
      }
      // Uchi Mawashi va con el Bloqueo; si no le sale, bloquea igual.
      if (o && defensa === 'bloqueo' && suya?.especialidad === UCHI_MAWASHI && !o.desvia) {
        const gira = await usar('usar_tecnica', conLaDefensa(UCHI_MAWASHI), `${contra} usa Uchi Mawashi`);
        if (!gira.ok) sucesos.push(`Uchi Mawashi no sale: ${textoALaVista(c!, gira.motivo)}`);
      }
      const seVa = defensa === 'esquiva' && o && !o.esPJ ? dondeSeAparta(c!, o, x) : null;
      const r = await usar('resolver_ataque', { atacante: x.atacante, objetivo: contra, defensa: defensa === 'bloqueo' && suya?.bandana && suya.ataque === x.id ? 'bloqueo_bandana' : defensa, tecnica: x.tecnica.id, ...(seVa ? { hacia: `${seVa.x}, ${seVa.y}` } : {}) }, `${que}, ${defensa === 'ninguna' ? 'sin defenderse' : defensa}`, true);
      if (r.ok) {
        const pierde = o ? Math.max(0, vida - o.vida) : 0;
        const deja = (Array.isArray(r.r.efectos) ? r.r.efectos.map(String) : []).map((e) => e.replace(/ (básico|medio|crítico|[\d.,]+)$/, ''));
        const como = r.r.empate === true ? 'chocan y se paran' : pierde ? (o?.esPJ ? `te quita ${pierde} de Vida` : `le da a ${nombre}`) : x.forcejeo ? 'chocan y siguen empujando' : defensa === 'esquiva' ? `${nombre} lo esquiva` : defensa === 'bloqueo' ? `${nombre} lo bloquea` : deja.length ? `a ${nombre} le causa ${deja.join(' y ')}` : `no le hace daño a ${nombre}`;
        return { ok: true, frase: `${cuenta}: ${como}.` };
      }
      motivo = r.motivo;
      if (o?.esPJ && activa && !NO_LLEGA.test(motivo)) sucesos.push(`No puedes ${defensa === 'esquiva' ? 'esquivarlo' : 'bloquearlo'}: ${textoALaVista(c!, motivo)}`);
    }
    return { ok: false, motivo };
  }

  /** Por qué esa defensa, que aún tendría que pagar, no le valdría contra ese ataque: se juega en una copia. */
  async function noLeSirve(x: Pendiente, o: Participante, defensa: string, suya?: ReaccionPlan): Promise<string | null> {
    const copia = ensayo(ctx);
    const seVa = defensa === 'esquiva' && !o.esPJ ? dondeSeAparta(c!, o, x) : null;
    try {
      if (o.esPJ) await ejecutar(copia, 'usar_tecnica', activarDefensa(defensa as 'esquiva' | 'bloqueo', suya?.mejoras));
      else await ejecutar(copia, 'tecnica_npc', { id: defensa === 'esquiva' ? ID_ESQUIVA : ID_BLOQUEO, mejoras: [], reaccion: true, npc: o.nombre });
      await ejecutar(copia, 'resolver_ataque', { atacante: x.atacante, objetivo: o.nombre, defensa: defensa === 'bloqueo' && suya?.bandana && suya.ataque === x.id ? 'bloqueo_bandana' : defensa, tecnica: x.tecnica.id, ...(seVa ? { hacia: `${seVa.x}, ${seVa.y}` } : {}) });
      return null;
    } catch (error) {
      if (!(error instanceof ErrorHerramienta)) throw error;
      return error.message;
    }
  }

  /** Lo que dijo el jugador contra ese ataque; si llega con otro, la defensa de aquel. */
  function reaccionA(x: Pendiente): ReaccionPlan | undefined {
    const suya = limpio.reacciones.find((y) => y.ataque === x.id);
    return suya?.con === undefined ? suya : limpio.reacciones.find((y) => y.ataque === suya.con);
  }

  function defensasDe(x: Pendiente, contra: string): string[] {
    const o = buscarParticipante(c!, contra);
    if (!o) return ['ninguna'];
    if (o.esPJ) {
      const r = reaccionA(x);
      if (!r) return ['ninguna'];
      if (r.defensa !== 'tecnica') return [r.defensa, 'ninguna'];
      return defensasCon(o, conQue.get(r.ataque) ?? null);
    }
    const quiere = enSuPreferencia(c!, contra, s);
    return [...quiere, ...(quiere.includes('ninguna') ? [] : ['ninguna'])];
  }

  // 5. Cómo queda.
  e.sucesos = sucesos;
  if (sigue) {
    e.acabado = `el motor no ha podido resolver ${sigue}`;
    e.atascado = true;
  }
  else if (estaInconsciente(pj)) e.acabado = `${pj.nombre} ha caído inconsciente`;
  else if (motivoFin(c)) e.acabado = motivoFin(c)!;
  const acabado = !!e.acabado || e.segundo >= SEGUNDOS;
  if (acabado) terminarTurno(c, sigue !== null);
  else delete c.planPJ;
  await guardarCombate(ctx, c);
  return { segundo: s, ...(enElAire ? { enElAire } : {}), sucesos, acabado };
}

/** Deja el plan como ya jugado, para el narrador. Si el motor no pudo seguir, con lo que falta. */
function terminarTurno(c: Combate, falta: boolean): void {
  const e = c.enCurso!;
  const resto = e.acciones.filter((a) => a.cae > e.segundo).map((a) => a.lanza);
  c.planPJ = { reacciones: [], ...(falta && resto.length ? { acciones: resto } : {}), jugado: { hecho: e.hecho, fallos: e.fallos } };
}

/** Para el narrador, en <combate>, en vez de cómo se declara y se resuelve. */
export function textoTurnoJugado(c: Combate): string[] {
  const e = c.enCurso;
  const pj = c.participantes.find((p) => p.esPJ);
  if (!e || !pj) return [];
  const luego = ordenAlDeclarar(c, c.turno + 1).filter((p) => !p.esPJ && declaraDespues(c, pj, p, c.turno + 1)).map((p) => p.nombre);
  const quedan = e.rivales.flatMap((p) => p.acciones.filter((a) => a.segundo > e.segundo).map((a) => `${p.npc}, segundo ${a.segundo}: ${a.herramienta} ${JSON.stringify(a.entrada)}`));
  return [
    e.atascado
      ? `El turno se ha jugado segundo a segundo hasta el ${e.segundo}, pero ${e.acabado}. Resuelve tú eso y lo que queda del turno con las herramientas.${quedan.length ? ` Lo que habían declarado los demás: ${quedan.join(' | ')}.` : ''}`
      : `El turno ya se ha jugado entero, segundo a segundo, con el jugador viendo el mapa${e.acabado ? `, hasta el segundo ${e.segundo}: ${e.acabado}` : ''}. Nárralo en orden con lo que dicen los resultados, sin volver a lanzar ni resolver nada de este turno.`,
    `Si en su mensaje el jugador hace algo que no es una técnica ni moverse (hablar, esconderse, huir, invocar…) y aún no está hecho, hazlo tú ahora.${luego.length && !e.acabado ? ` Al final declara lo que hacen ${luego.join(', ')} en el turno nuevo, que queda pendiente para el jugador.` : ''} Quien declara después que el jugador no declara nada todavía: lo decidirá cuando él haya declarado.`,
  ];
}
