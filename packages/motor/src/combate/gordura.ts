/**
 * La Gordura invertida en un jutsu Akimichi (Ivan, 26-12-2026).
 *
 * - Queda apartada mientras dura el jutsu (`mantenidas[].gordura`) y vuelve al acabarlo. Solo se
 *   pierde si lo superan: un choque perdido o un Baika roto.
 * - Cada punto es 1 metro: el brazo del Bubun Baika mide y llega eso de más, y el cuerpo en el Baika
 *   o el Nikudan Sensha es eso más ancho, también para que le den y para llegar a otros.
 * - Chō Bubun Baika: con ella el Bubun admite más, hasta [MFUEx1] y nunca más que la base, por 10 de
 *   Chakra. Si lo superan solo pierde la base. Una extremidad de más de 5 metros golpea como la de un
 *   Gigante; el cuerpo sigue siendo normal (Ivan).
 * - Bubun Sōsa: dos extremidades o Gordura para moverse, sin gastar acción (../bubun.ts).
 * - Chō Mōdo: vuela, y sus jutsus Akimichi van con toda la Gordura que admiten sin gastarla ni cambiar
 *   de tamaño (`gorduraLibre`: el alcance sigue, el dibujo no). Al acabar pierde 1 por turno que duró, y
 *   lo que lanzó con ella se queda sin esa Gordura; en negativo, pierde Salud (`gorduraAlFinal`).
 * - En el mapa, los Gigantes también se dibujan más grandes: su altura no es su anchura (`ANCHO_POR_ALTO`).
 */
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { BUBUN, BUBUN_SOSA, DOS_EXTREMIDADES, PARA_MOVERSE, vecesBubun } from "../bubun.js";
import { NIKUDAN } from "../nikudan.js";
import { formulaDe } from "./tecnicas.js";
import { moverAumento, normal, valorDe } from "./preparar.js";
import { distanciaPlana, miraA, type Punto } from "./posiciones.js";
import { desactivarMantenida } from "./tecnicas.js";

const CHO_MODO = "AKIM101E";
const CHO_BUBUN = "AKIM102E";
/** Metros a partir de los que una extremidad del Chō Bubun golpea como la de un Gigante. */
const EXTREMIDAD_GIGANTE = 5;
/** Lo ancho que es un cuerpo visto desde arriba, por cada metro de alto. */
const ANCHO_POR_ALTO = 0.4;
const ALTO_NORMAL = 1.7;

const mantenida = (p: Participante, id: string) => p.mantenidas.find((m) => m.id === id);
export const gorduraEn = (p: Participante, id: string): number => mantenida(p, id)?.gordura ?? 0;
/** La que tiene metida en jutsus que aún duran: no está perdida. */
export const gorduraApartada = (p: Participante): number => p.mantenidas.reduce((s, m) => s + (m.gordura ?? 0), 0);

/** La que puede invertir en ese jutsu: la que le queda y la que ya tenía en él, si lo relanza. */
export const gorduraPara = (p: Participante, id: string): number => (p.recursos?.Gordura?.valor ?? 0) + gorduraEn(p, id);

/** La que admite de más un Bubun Baika con Chō Bubun, sobre la `base` del jutsu. */
export const gorduraDeMas = (p: Participante, id: string, base: number, variante?: string): number =>
  id === BUBUN && p.especialidades?.includes(CHO_BUBUN) ? Math.max(0, Math.min(base, formulaDe(p, "MFUEx1") * vecesBubun(id, variante))) : 0;

/**
 * Bubun Sōsa redistribuye durante la misma transformación: al cambiar de forma solo cobra lo que
 * cueste de más que lo ya pagado.
 */
export const costeRedistribuido = (p: Participante, id: string, chakra: number): number =>
  id === BUBUN && p.especialidades?.includes(BUBUN_SOSA) ? Math.max(0, chakra - (mantenida(p, id)?.pagado ?? 0)) : chakra;

/** Tiene una extremidad agrandada para golpear o defenderse, no para moverse. */
export const golpeaAgrandado = (p: Participante): boolean => p.mantenidas.some((m) => m.id === BUBUN && m.forma !== PARA_MOVERSE);

/** Lo que declara al lanzarlo: el Chō Bubun va solo, con su coste, cuando invierte de más. */
export const conChoBubun = (con: string[], deMas: number): string[] => [...con.filter((x) => x.trim().toUpperCase() !== CHO_BUBUN), ...(deMas > 0 ? [CHO_BUBUN] : [])];

/** Golpea con una extremidad de más de 5 metros del Chō Bubun: ese golpe es de Gigante. */
export const golpeDeExtremidadGigante = (p: Participante, t: Pick<TecnicaLanzada, "id" | "naturaleza">): boolean =>
  !!mantenida(p, BUBUN)?.gorduraDeMas && alargaElBrazo(p) > EXTREMIDAD_GIGANTE && (t.id === BUBUN || /taijutsu/.test(normal(t.naturaleza)));

/** Con el Chō Mōdo activo la Gordura de sus jutsus no sale de la suya. */
export const enChoModo = (p: Participante | undefined): boolean => !!p?.mantenidas.some((m) => m.id === CHO_MODO);

/** Al acabar el Chō Mōdo: la Gordura que cuesta, y sus jutsus se quedan sin la que les prestaba. */
export function acabarChoModo(p: Participante, m: { id: string; turnosChoModo?: number }): void {
  if (m.id !== CHO_MODO) return;
  if (p.recursos?.Gordura) p.recursos.Gordura.valor -= m.turnosChoModo ?? 0;
  for (const x of p.mantenidas) if (x.gorduraLibre) quitarGordura(p, x, x.gorduraLibre, 0);
}

/** Al cerrar el turno: cuenta los del Chō Mōdo y quita Salud a quien tenga la Gordura en negativo. */
export function gorduraAlFinal(p: Participante): string[] {
  const modo = mantenida(p, CHO_MODO);
  if (modo) modo.turnosChoModo = (modo.turnosChoModo ?? 0) + 1;
  const g = p.recursos?.Gordura?.valor ?? 0;
  if (g >= 0 || p.cuerpoActual.salud <= 0) return [];
  p.cuerpoActual.salud -= 1;
  return [`${p.nombre} tiene la Gordura en negativo (${g}): pierde 1 de Salud (${p.cuerpoActual.salud}).`];
}

/** Al acabar un jutsu, su Gordura vuelve. */
export function devolverGordura(p: Participante, id: string): void {
  const m = mantenida(p, id);
  const r = p.recursos?.Gordura;
  if (m?.gordura && r) r.valor = Math.min(r.max, r.valor + m.gordura);
  if (m) {
    delete m.gordura;
    delete m.gorduraDeMas;
  }
}

/** Aparta la que invierte; el motivo si no llega. */
export function invertirGordura(p: Participante, id: string, n: number): string | null {
  const tiene = gorduraPara(p, id);
  if (n > tiene) return `${p.nombre} solo tiene ${tiene} de Gordura.`;
  devolverGordura(p, id);
  p.recursos!.Gordura!.valor -= n;
  return null;
}

/** Le superan el jutsu: pierde la Gordura que había puesto y lo que sumaba; la del Chō Bubun solo se va con `toda`. */
export function perderGordura(p: Participante, id: string, toda = false): number {
  const m = mantenida(p, id);
  const habia = m?.gordura ?? 0;
  const queda = toda ? 0 : (m?.gorduraDeMas ?? 0);
  if (!m || habia <= queda) return 0;
  quitarGordura(p, m, habia, queda);
  return habia - queda;
}

/** Le quita al jutsu la Gordura que `habia`, menos la que `queda`, y lo que sumaba. */
function quitarGordura(p: Participante, m: Participante["mantenidas"][number], habia: number, queda: number): void {
  delete m.gorduraLibre;
  if (queda) m.gordura = queda;
  else {
    delete m.gordura;
    delete m.gorduraDeMas;
  }
  if (m.forma === PARA_MOVERSE || m.id === NIKUDAN) {
    const menos = { velocidad: Math.min(habia - queda, m.aumento?.velocidad ?? 0) };
    moverAumento(p, menos, -1);
    if (m.aumento) m.aumento = { ...m.aumento, velocidad: (m.aumento.velocidad ?? 0) - menos.velocidad };
  }
  // La Gordura entra la última, después de lo que da el jutsu.
  const i = (m.efectos ?? []).map((e) => e.valor === habia && /^de (dano|resistencia|velocidad)/.test(normal(e.tipo))).lastIndexOf(true);
  // Lo que se guardó al lanzarlo también la llevaba.
  const k = m.lanzada && !queda ? m.lanzada.efectos.map((e) => e.valor === habia && /^de (dano|resistencia)$/.test(normal(e.tipo))).lastIndexOf(true) : -1;
  if (k >= 0) m.lanzada!.efectos = m.lanzada!.efectos.filter((_, j) => j !== k);
  if (i >= 0) m.efectos = m.efectos!.flatMap((e, j) => (j !== i ? [e] : queda ? [{ ...e, valor: queda }] : []));
}

/**
 * Pierde un choque: el Bubun Baika sigue, sin la Gordura; el Nikudan Sensha («si el jutsu es superado
 * en daño, termina») se acaba también.
 */
export function gorduraTrasChoque(pierde: Participante, suya: TecnicaLanzada | null | undefined): string | null {
  if (!suya) return null;
  const id = suya.id === NIKUDAN && suya.nombre !== "Chō Harite" ? NIKUDAN : suya.id === BUBUN || /taijutsu/.test(normal(suya.naturaleza)) ? BUBUN : null;
  const m = id && mantenida(pierde, id);
  if (!m || (id === BUBUN && !golpeaAgrandado(pierde))) return null;
  const n = perderGordura(pierde, m.id);
  if (id === NIKUDAN) desactivarMantenida(pierde, id);
  const frases = [n ? `${pierde.nombre} pierde los ${n} de Gordura que había puesto` : "", id === NIKUDAN ? `${m.nombre} termina` : ""].filter(Boolean);
  return frases.length ? `${frases.join(" y ")}.` : null;
}

/** Metros que llega más lejos con la extremidad agrandada: su Gordura y las mejoras de Rango. */
export function alargaElBrazo(p: Participante): number {
  const m = mantenida(p, BUBUN);
  if (!m || !golpeaAgrandado(p)) return 0;
  // Con dos extremidades (Bubun Sōsa) la Gordura va a partes iguales y vale la más larga.
  return Math.ceil((m.gordura ?? m.gorduraLibre ?? 0) / (m.forma === DOS_EXTREMIDADES ? 2 : 1)) + valorDe(m.efectos ?? [], /^de metros de alcance cuerpo a cuerpo$/);
}

/** Metros que su cuerpo sobresale de más, a cada lado: con eso le dan y con eso llega. */
export function bulto(p: Participante): number {
  if (p.gigante?.por === "AKIM201E") return Math.max(0, ((p.altura ?? ALTO_NORMAL) - ALTO_NORMAL) * ANCHO_POR_ALTO) / 2;
  return gorduraEn(p, NIKUDAN) / 2;
}

/** Para dibujarlo: metros más ancha que es su ficha y hasta dónde llega su brazo. */
export function tamanoEnElMapa(c: Combate, p: Participante): { crece?: number; brazo?: Punto } {
  const crece = Math.max(2 * bulto(p), p.tamano === "gigante" ? Math.max(2, ((p.altura ?? 0) - ALTO_NORMAL) * ANCHO_POR_ALTO) : 0);
  // Con Chō Mōdo son golpes de chakra: llegan igual, pero el brazo no crece.
  const largo = mantenida(p, BUBUN)?.gorduraLibre ? 0 : alargaElBrazo(p);
  const hacia = largo > 0 && p.pos ? miraA(c, p) : null;
  const l = hacia ? distanciaPlana({ x: 0, y: 0 }, hacia) : 0;
  const redondo = (n: number) => Math.round(n * 10) / 10;
  return {
    ...(crece > 0 ? { crece: redondo(crece) } : {}),
    ...(hacia && l > 0 ? { brazo: { x: redondo(p.pos!.x + (hacia.x / l) * largo), y: redondo(p.pos!.y + (hacia.y / l) * largo) } } : {}),
  };
}
