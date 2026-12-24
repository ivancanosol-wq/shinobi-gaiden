/**
 * La luz del fuego en la oscuridad (Ivan, 23-12-2026: «el fuego podría tener como mecánica que de
 * noche proyecta sombras», «y da luz», «podría quitar la penalización de noche a quien esté en un
 * radio de x»). Donde está oscuro (de noche, en una cueva o en una cúpula de roca):
 * - quien esté a LUZ_FUEGO metros o menos de las llamas no sufre la Reducción de Visión de la noche;
 * - lo que ilumina (obstáculos, cúpulas y cuerpos) echa sombra hacia el lado contrario al fuego, el
 *   triple de larga que su altura y sin pasar de donde llega la luz. Le valen a un Nara como las del sol.
 * Es fuego un muro, una cúpula o un suelo de fuego, un terreno en llamas, la lava y las antorchas y braseros
 * que ponga Claude. Los 10 metros y el largo de las sombras, aprobados por Ivan (23-12-2026).
 * La lava alumbra menos, 5 metros (Ivan, 24-12-2026).
 */
import { momentoEn } from "./cielo.js";
import type { Combate } from "./base.js";
import { dentroDe, enCueva, type ElementoMapa, type Punto } from "./posiciones.js";
import { normal } from "./preparar.js";

/** Metros que alumbra, desde el borde de las llamas. */
export const LUZ_FUEGO = 10;
/** Lo que mide la sombra por cada metro de alto, como al anochecer. */
const LARGO = 3;

/** La lava alumbra menos (Ivan, 24-12-2026). */
export const LUZ_LAVA = 5;

export interface Luz {
  /** Metros que alumbra, si no son los del fuego. */
  alcance?: number;
  x: number;
  y: number;
  radio?: number;
  ancho?: number;
  largo?: number;
}

const HOGUERA = /\b(hoguera|fogata|antorcha|brasero)s?\b/;

/** Sin hogueras en el escenario (Ivan, 24-12-2026): las que ponga el narrador no salen; antorchas y braseros, sí. */
export const sobraEnEscenario = (e: Pick<ElementoMapa, "nombre" | "tipo">): boolean => e.tipo === "obstaculo" && /\b(hoguera|fogata)s?\b/.test(normal(e.nombre));

/** Una hoguera (de un combate guardado antes) o una antorcha que pone Claude («sombra de una antorcha» es una sombra, no la antorcha). */
export const esHoguera = (e: Pick<ElementoMapa, "nombre" | "tipo">): boolean => e.tipo === "obstaculo" && HOGUERA.test(normal(e.nombre));

/** Todo lo que arde en el escenario. */
export function lucesDe(c: Combate): Luz[] {
  return [
    ...(c.mapa?.elementos ?? [])
      .filter((e) => e.aspecto === "fuego" || e.tipo === "lava" || esHoguera(e))
      .map(({ tipo, x, y, radio, ancho, largo }) => ({ ...(tipo === "lava" ? { alcance: LUZ_LAVA } : {}), x, y, ...(ancho !== undefined || largo !== undefined ? { ancho: ancho ?? 1, largo: largo ?? 1 } : { radio: radio ?? 0.5 }) })),
    ...(c.zonas ?? []).flatMap((z) => (z.sitios ?? []).map(({ x, y, radio }) => ({ ...(z.lava ? { alcance: LUZ_LAVA } : {}), x, y, radio }))),
  ];
}

const alcanceDe = (l: Luz) => l.alcance ?? LUZ_FUEGO;

/** El punto de las llamas más cercano y a cuántos metros está (0: dentro). */
function cerca(l: Luz, p: Punto): { x: number; y: number; metros: number } {
  if (l.ancho !== undefined) {
    const x = Math.max(l.x - l.ancho / 2, Math.min(l.x + l.ancho / 2, p.x));
    const y = Math.max(l.y - l.largo! / 2, Math.min(l.y + l.largo! / 2, p.y));
    return { x, y, metros: Math.hypot(p.x - x, p.y - y, p.z ?? 0) };
  }
  return { x: l.x, y: l.y, metros: Math.max(0, Math.hypot(p.x - l.x, p.y - l.y, p.z ?? 0) - l.radio!) };
}

/** De noche o donde no entra la luz del cielo. */
export const aOscuras = (c: Combate, p: Punto | undefined): boolean => momentoEn(c, p) === "noche" || enCueva(c, p);

/** La misma cueva o cúpula de roca, o los dos al aire: la luz no atraviesa la roca. */
function mismoSitio(c: Combate, a: Punto, b: Punto): boolean {
  return (c.mapa?.elementos ?? []).every((e) => !(e.tipo === "cueva" || (e.tipo === "cupula" && e.aspecto === "roca")) || dentroDe(a, e) === dentroDe(b, e));
}

const alumbran = (c: Combate, p: Punto) => lucesDe(c).filter((l) => cerca(l, p).metros <= alcanceDe(l) + 0.05 && mismoSitio(c, l, p));

/** Hay fuego cerca: ve como de día. */
export const iluminado = (c: Combate, p: Punto | undefined): boolean => !!p && alumbran(c, p).length > 0;

/**
 * Hacia dónde cae la sombra de algo que mide `altura` y está en `p`, una por cada fuego que lo
 * alumbra; `u`, la dirección, y `metros`, su largo. Nada si no está a oscuras o si está en las llamas.
 */
export function sombrasPorFuego(c: Combate, p: Punto, altura: number): { u: Punto; metros: number }[] {
  if (!aOscuras(c, p)) return [];
  return alumbran(c, p).flatMap((l) => {
    const f = cerca(l, p);
    const d = Math.hypot(p.x - f.x, p.y - f.y);
    const metros = Math.min(altura * LARGO, alcanceDe(l) - f.metros);
    return f.metros < 0.1 || d < 0.1 || metros < 0.5 ? [] : [{ u: { x: (p.x - f.x) / d, y: (p.y - f.y) / d }, metros }];
  });
}
