/**
 * Combate: el Raiton electrifica el agua (Ivan, 23-12-2026).
 *
 * «Si estás en el agua y una técnica Raiton alcanza esa superficie, queda electrificada un turno.
 * Cuando se resuelve la acción, el que esté dentro de esa zona recibe el ataque por separado, como
 * si fuera un ataque de área como los demás.» «Y la zona es solo la zona de agua.»
 *
 * - Toca el agua donde da: en quien la recibe o la esquiva si está en el agua, en el punto del agua
 *   al que se apuntó, al final de su trayectoria, o en el agua que pilla su área.
 * - La zona es toda esa agua (y la que está pegada a ella), y nada más que el agua. Con el campo
 *   inundado, el campo entero. Ni la lluvia ni el suelo mojado cuentan.
 * - Pilla a todo el que la toque, también a los aliados (decisión de Claude); nunca a quien
 *   la lanza (Ivan, 23-12-2026), ni a quien vuela o está encima de algo. Cada uno reacciona con sus defensas
 *   de siempre. Quien entre antes de cerrar el turno también la recibe; quien haya salido, no.
 * - Si un choque, un reflejo o un muro la paran antes, no llega al agua.
 */
import { centroDelArea, dibujoDe, estaInconsciente, fueraDelArea, objetivoDe, radioDeArea } from "./ataque.js";
import type { Combate, Participante, Pendiente, TecnicaLanzada } from "./base.js";
import { dentroDe, distanciaEntre, distanciaPlana, enAgua, enCueva, type ElementoMapa, type Punto } from "./posiciones.js";
import { buscarParticipante, normal } from "./preparar.js";
import { elementoLanzada } from "./resistencias.js";
import { enSuCamino, finDeTiro, finesDeCono } from "./trayectoria.js";
import { enVuelo } from "./vuelo.js";
import { esferasDeAgua } from "./agua.js";

/** Lo que electriza el agua que toca. */
export const electrifica = (t: TecnicaLanzada): boolean => elementoLanzada(t).includes("raiton") && !/genjutsu/.test(normal(t.naturaleza));

export const aguasDelCampo = (c: Combate): ElementoMapa[] => [...(c.mapa?.elementos ?? []).filter((e) => e.tipo === "agua"), ...esferasDeAgua(c)];
export const inundado = (c: Combate) => (c.inundado ?? 0) >= 1;

const esRecto = (e: ElementoMapa) => e.ancho !== undefined || e.largo !== undefined;
/** El punto de esa agua más cercano a otro. */
export function cercaDe(e: ElementoMapa, p: Punto): Punto {
  if (esRecto(e)) {
    const m = [(e.ancho ?? 1) / 2, (e.largo ?? 1) / 2] as const;
    return { x: Math.max(e.x - m[0], Math.min(e.x + m[0], p.x)), y: Math.max(e.y - m[1], Math.min(e.y + m[1], p.y)) };
  }
  const d = distanciaPlana(p, e);
  const r = e.radio ?? 0.5;
  return d <= r ? { x: p.x, y: p.y } : { x: e.x + ((p.x - e.x) * r) / d, y: e.y + ((p.y - e.y) * r) / d };
}
/** Dos aguas que se tocan son la misma. */
export function pegadas(a: ElementoMapa, b: ElementoMapa): boolean {
  if (esRecto(a) && esRecto(b)) return Math.abs(a.x - b.x) <= ((a.ancho ?? 1) + (b.ancho ?? 1)) / 2 + 0.1 && Math.abs(a.y - b.y) <= ((a.largo ?? 1) + (b.largo ?? 1)) / 2 + 0.1;
  const [redonda, otra] = esRecto(a) ? [b, a] : [a, b];
  return distanciaPlana(cercaDe(otra, redonda), redonda) <= (redonda.radio ?? 0.5) + 0.1;
}

export const dentroDelContorno = (p: Punto, q: Punto[]): boolean =>
  q.reduce((dentro, a, i) => {
    const b = q[(i + q.length - 1) % q.length]!;
    return a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x ? !dentro : dentro;
  }, false);

/** Puntos de un cono o de una franja, repartidos por toda ella. */
function puntosDe(contorno: Punto[]): Punto[] {
  const xs = contorno.map((p) => p.x);
  const ys = contorno.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const paso = Math.max(0.5, Math.max(x1 - x0, y1 - y0) / 60);
  const res: Punto[] = [];
  for (let x = x0; x <= x1 + 0.01; x += paso) for (let y = y0; y <= y1 + 0.01; y += paso) if (dentroDelContorno({ x, y }, contorno)) res.push({ x, y });
  return res;
}

/** Puntos repartidos por un círculo. */
function circulo(q: Punto, radio: number): Punto[] {
  const N = 12;
  return Array.from({ length: (2 * N + 1) ** 2 }, (_, i) => ({ x: q.x + ((i % (2 * N + 1)) / N - 1) * radio, y: q.y + (Math.floor(i / (2 * N + 1)) / N - 1) * radio })).filter((p) => distanciaPlana(p, q) <= radio + 0.05);
}

/** Lo que un ataque puede tocar en el mapa: el agua o, para el vapor (vapor.ts), el fuego. */
interface Superficie {
  /** Lo que ya se sabe que ha tocado. */
  ya: Punto[] | undefined;
  sitios: ElementoMapa[];
  /** Todo el campo inundado. */
  campo: boolean;
  en: (p: Punto) => boolean;
  /** De un área, todo lo que toca y no solo lo más cercano (el vapor sigue su forma). */
  entero?: true;
}
/** Por dónde la toca ese ataque: [] si no la toca o aún no se sabe a quién va. */
export function contactosCon(c: Combate, x: Pendiente, s: Superficie): Punto[] {
  if (s.ya) return s.ya;
  const a = buscarParticipante(c, x.atacante);
  const t = x.tecnica;
  if (!a?.pos) return [];
  const moja = (p: Punto | undefined): Punto[] => (p && s.en(p) ? [p] : []);
  if (t.tiro) {
    const { desde, hacia, cono } = t.tiro;
    const camino = enSuCamino(c, x);
    const parados = [...(cono ?? []).map((l) => l.parado), t.parado].flatMap((n) => (n ? moja(buscarParticipante(c, n)?.pos) : []));
    if (cono) return [...parados, ...camino.flatMap((p) => moja(p.pos)), ...finesDeCono(c, t).flatMap(moja)];
    if (t.parado) return parados;
    const primero = camino[0]?.pos;
    // Lo que se apunta al agua da en el agua, salvo que alguien esté antes.
    if (s.en(hacia) && !(primero && distanciaEntre(desde, primero) < distanciaEntre(desde, hacia))) return [hacia];
    return moja(primero ?? finDeTiro(c, t));
  }
  if (t.forma) {
    const d = dibujoDe(c, a, t, x.resueltoContra);
    const puntos = d && "puntos" in d ? puntosDe(d.puntos) : [];
    return puntos.filter(s.en);
  }
  const radio = radioDeArea(t);
  if (radio > 0) {
    const centro = centroDelArea(c, a, t, x.resueltoContra);
    if (s.entero && centro) return ((t.centros ?? [centro]) as Punto[]).flatMap((q) => (q.z ?? 0) > radio ? [] : circulo(q, radio).filter(s.en));
    return (centro ? (t.centros ?? [centro]) : []).flatMap((q) => [...s.sitios.map((e) => cercaDe(e, q)).filter((p) => distanciaEntre(p, q) <= radio + 0.05), ...(s.campo && !enCueva(c, q) && ((q as Punto).z ?? 0) <= radio ? [{ x: q.x, y: q.y }] : [])]);
  }
  return moja(objetivoDe(c, a, x.resueltoContra)?.pos);
}

const contactos = (c: Combate, x: Pendiente) => contactosCon(c, x, { ya: x.tocaAgua, sitios: aguasDelCampo(c), campo: inundado(c), en: (p) => enAgua(c, p) });

/** El agua que electrifica ese ataque: todo el campo si está inundado, o esas aguas y las pegadas a ellas. */
export function aguaElectrica(c: Combate, x: Pendiente): { campo: boolean; aguas: ElementoMapa[] } | null {
  if (!c.mapa || x.alcanza || !electrifica(x.tecnica) || (!inundado(c) && !aguasDelCampo(c).length)) return null;
  const toca = contactos(c, x);
  if (!toca.length) return null;
  if (inundado(c) && toca.some((p) => !enCueva(c, p))) return { campo: true, aguas: aguasDelCampo(c) };
  const quedan = aguasDelCampo(c);
  const van = quedan.filter((e) => toca.some((p) => dentroDe(p, e, 0.05)));
  for (const e of van) for (const o of quedan) if (!van.includes(o) && pegadas(e, o)) van.push(o);
  return van.length ? { campo: false, aguas: van } : null;
}

/** Le llega de por sí, sin el agua: es su objetivo, está en su línea o en su área. */
function deLleno(c: Combate, x: Pendiente, o: Participante): boolean {
  const a = buscarParticipante(c, x.atacante)!;
  const t = x.tecnica;
  if (t.tiro) return enSuCamino(c, x).includes(o);
  if (t.forma || radioDeArea(t) > 0) return !fueraDelArea(c, a, o, t, x.resueltoContra);
  return !x.resueltoContra.length && (objetivoDe(c, a, []) ?? o) === o;
}

/** A quiénes les llega por el agua y aún no han reaccionado. */
export function porElAgua(c: Combate, x: Pendiente): Participante[] {
  const zona = aguaElectrica(c, x);
  if (!zona) return [];
  return c.participantes.filter(
    (p) => p.pos && p.nombre !== x.atacante && !p.escapado && !estaInconsciente(p) && !enVuelo(p) && !x.resueltoContra.includes(p.nombre) && !(p.pos.z ?? 0) && ((zona.campo && !enCueva(c, p.pos)) || zona.aguas.some((e) => dentroDe(p.pos!, e))) && !deLleno(c, x, p),
  );
}

/** Lo que recibe quien está en el agua: el ataque entero, sin su línea, su área ni su arma. */
export function descargaDe(t: TecnicaLanzada): TecnicaLanzada {
  const { tiro: _t, parado: _p, centro: _c, centros: _cs, centroUsuario: _u, forma: _f, arma: _a, clava: _cl, hilo: _h, proyectil: _pr, golpes: _g, golpesDados: _gd, ...resto } = t;
  return { ...resto, suelta: true };
}

/** Para el narrador: quién más la recibe. "" si no toca el agua o no hay nadie. */
export function describirAgua(c: Combate, x: Pendiente): string {
  if (!aguaElectrica(c, x)) return "";
  const quienes = porElAgua(c, x).map((p) => p.nombre);
  return `${x.tecnica.nombre} toca el agua, que queda electrificada este turno${quienes.length ? `: también alcanza a ${quienes.join(" y a ")}, cada uno con su reacción (resolver_ataque, tecnica «${x.tecnica.id}»)` : "; quien entre en ella la recibe"}.`;
}
