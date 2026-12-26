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
 * - En el mapa, los Gigantes también se dibujan más grandes: su altura no es su anchura (`ANCHO_POR_ALTO`).
 */
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { formulaDe } from "./tecnicas.js";
import { normal, valorDe } from "./preparar.js";
import { distanciaPlana, miraA, type Punto } from "./posiciones.js";
import { desactivarMantenida } from "./tecnicas.js";

const BUBUN = "AKIM001R";
const NIKUDAN = "AKIM002R";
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
export const gorduraDeMas = (p: Participante, id: string, base: number): number =>
  id === BUBUN && p.especialidades?.includes(CHO_BUBUN) ? Math.max(0, Math.min(base, formulaDe(p, "MFUEx1"))) : 0;

/** Lo que declara al lanzarlo: el Chō Bubun va solo, con su coste, cuando invierte de más. */
export const conChoBubun = (con: string[], deMas: number): string[] => [...con.filter((x) => x.trim().toUpperCase() !== CHO_BUBUN), ...(deMas > 0 ? [CHO_BUBUN] : [])];

/** Golpea con una extremidad de más de 5 metros del Chō Bubun: ese golpe es de Gigante. */
export const golpeDeExtremidadGigante = (p: Participante, t: Pick<TecnicaLanzada, "id" | "naturaleza">): boolean =>
  !!mantenida(p, BUBUN)?.gorduraDeMas && alargaElBrazo(p) > EXTREMIDAD_GIGANTE && (t.id === BUBUN || /taijutsu/.test(normal(t.naturaleza)));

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
  if (queda) m.gordura = queda;
  else {
    delete m.gordura;
    delete m.gorduraDeMas;
  }
  // La Gordura entra la última, después de lo que da el jutsu.
  const i = (m.efectos ?? []).map((e) => e.valor === habia && /^de (dano|resistencia)/.test(normal(e.tipo))).lastIndexOf(true);
  if (i >= 0) m.efectos = m.efectos!.flatMap((e, j) => (j !== i ? [e] : queda ? [{ ...e, valor: queda }] : []));
  return habia - queda;
}

/**
 * Pierde un choque: el Bubun Baika sigue, sin la Gordura; el Nikudan Sensha («si el jutsu es superado
 * en daño, termina») se acaba también.
 */
export function gorduraTrasChoque(pierde: Participante, suya: TecnicaLanzada | null | undefined): string | null {
  if (!suya) return null;
  const id = suya.id === NIKUDAN && suya.nombre !== "Chō Harite" ? NIKUDAN : suya.id === BUBUN || /taijutsu/.test(normal(suya.naturaleza)) ? BUBUN : null;
  const m = id && mantenida(pierde, id);
  if (!m) return null;
  const n = perderGordura(pierde, m.id);
  if (id === NIKUDAN) desactivarMantenida(pierde, id);
  const frases = [n ? `${pierde.nombre} pierde los ${n} de Gordura que había puesto` : "", id === NIKUDAN ? `${m.nombre} termina` : ""].filter(Boolean);
  return frases.length ? `${frases.join(" y ")}.` : null;
}

/** Metros que llega más lejos con la extremidad agrandada: su Gordura y las mejoras de Rango. */
export const alargaElBrazo = (p: Participante): number => gorduraEn(p, BUBUN) + valorDe(mantenida(p, BUBUN)?.efectos ?? [], /^de metros de alcance cuerpo a cuerpo$/);

/** Metros que su cuerpo sobresale de más, a cada lado: con eso le dan y con eso llega. */
export function bulto(p: Participante): number {
  if (p.gigante?.por === "AKIM201E") return Math.max(0, ((p.altura ?? ALTO_NORMAL) - ALTO_NORMAL) * ANCHO_POR_ALTO) / 2;
  return gorduraEn(p, NIKUDAN) / 2;
}

/** Para dibujarlo: metros más ancha que es su ficha y hasta dónde llega su brazo. */
export function tamanoEnElMapa(c: Combate, p: Participante): { crece?: number; brazo?: Punto } {
  const crece = Math.max(2 * bulto(p), p.tamano === "gigante" ? Math.max(2, ((p.altura ?? 0) - ALTO_NORMAL) * ANCHO_POR_ALTO) : 0);
  const largo = alargaElBrazo(p);
  const hacia = largo > 0 && p.pos ? miraA(c, p) : null;
  const l = hacia ? distanciaPlana({ x: 0, y: 0 }, hacia) : 0;
  const redondo = (n: number) => Math.round(n * 10) / 10;
  return {
    ...(crece > 0 ? { crece: redondo(crece) } : {}),
    ...(hacia && l > 0 ? { brazo: { x: redondo(p.pos!.x + (hacia.x / l) * largo), y: redondo(p.pos!.y + (hacia.y / l) * largo) } } : {}),
  };
}
