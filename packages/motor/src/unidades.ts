/**
 * Técnicas que se mandan por unidades y daño repartido (decisión de Ivan,
 * 14-12-2026). Dos patrones para todas las técnicas:
 *
 * 1. «por X» de cosas que se mandan: «[MCCKx2] de Daño por Enjambre», «10 de
 *    Chakra por Enjambre», «35 de Chakra por Clon», «[CCK/2] de Daño por Senbon».
 *    El narrador dice cuántas usa y el motor multiplica el daño y el coste,
 *    sin pasar del máximo que da el árbol (si lo da).
 * 2. Repartido: «de Daño repartido entre las Esferas» es el daño total; el
 *    narrador dice entre cuántos blancos lo reparte y el motor lo divide.
 */
import type { EfectoCalculado } from "./pasivas.js";

export const UNIDADES = ["enjambre", "clon", "senbon", "punto de hidratacion"] as const;
export type Unidad = (typeof UNIDADES)[number];

const normal = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

const POR_UNIDAD = new RegExp(`\\bpor (${UNIDADES.join("|")})(es|s)?$`);

/** La unidad de una técnica, por su coste o por su efecto. */
export function unidadDe(costeTexto: string, efectos: EfectoCalculado[]): Unidad | null {
  const c = /\d+\s+de\s+chakra\s+por\s+(enjambre|clon|senbon)/i.exec(costeTexto);
  if (c) return normal(c[1]!) as Unidad;
  for (const e of efectos) {
    const m = POR_UNIDAD.exec(normal(e.tipo));
    if (m) return m[1] as Unidad;
  }
  return null;
}

/** Chakra de cada unidad («10 de Chakra por Enjambre»); 0 si no lo dice. */
export function costePorUnidad(costeTexto: string): number {
  return Number(/(\d+)\s+de\s+chakra\s+por\s+(?:enjambre|clon|senbon)/i.exec(costeTexto)?.[1] ?? 0);
}

/** Multiplica por las unidades los efectos «… por <unidad>». */
export function porUnidades(efectos: EfectoCalculado[], unidad: Unidad, cantidad: number): EfectoCalculado[] {
  const re = new RegExp(`\\bpor ${unidad}(es|s)?$`);
  // «por Punto de Hidratación» (Mizudeppō): los puntos invertidos se gastan del medidor; el resultado es Daño sin más.
  const sinUnidad = (t: string) => (unidad.startsWith("punto") ? t.replace(/\s+por\s+punto\s+de\s+\S+$/i, "") : t);
  return efectos.map((e) => (e.valor !== null && re.test(normal(e.tipo)) ? { valor: e.valor * cantidad, tipo: sinUnidad(e.tipo) } : e));
}

/**
 * Máximo de unidades a la vez, si la ficha lo da: «[MDESx1] de Enjambres
 * Simultaneos» (Aburame) o «hasta un máximo de 4» en su jutsu base (Kamizuru).
 */
export function maximoDeUnidades(unidad: Unidad, pasivas: { efecto: string; descripcion: string }[]): number | null {
  for (const p of pasivas) {
    const n = new RegExp(`(\\d+)\\s+de\\s+${unidad}(es|s)?\\s+simult`, "i").exec(normal(p.efecto));
    if (n) return Number(n[1]);
  }
  for (const p of pasivas) {
    const d = normal(p.descripcion);
    if (!new RegExp(`${unidad}`).test(d)) continue;
    const m = /hasta un maximo de (\d+)/.exec(d);
    if (m) return Number(m[1]);
  }
  return null;
}

/** ¿Su daño se reparte entre varios blancos? */
export const esRepartido = (efectoTexto: string) => /de da[ñn]o repartido/i.test(efectoTexto);

/** Divide el daño repartido entre los blancos (hacia abajo). */
export function repartirDaño(efectos: EfectoCalculado[], blancos: number): EfectoCalculado[] {
  return efectos.map((e) => (e.valor !== null && /^de dano( repartido.*)?$/.test(normal(e.tipo)) ? { ...e, valor: Math.floor(e.valor / blancos) } : e));
}
