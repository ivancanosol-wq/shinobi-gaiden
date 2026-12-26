/**
 * Bubun Sōsa (Akimichi, AKIM103E; Ivan, 26-12-2026): las formas que da al Bubun Baika.
 *
 * - Con dos extremidades se pagan los dos costes y suman en cada golpe o defensa; el alcance no,
 *   vale el de la más larga. Su Gordura se reparte a partes iguales.
 * - Para moverse, cada punto de Gordura da 1 de Velocidad en vez de Daño.
 * - Cambiar de forma durante la misma transformación solo cobra lo que cueste de más (gordura.ts).
 */
import { BONO_BUBUN } from "./lecturas.js";
import type { EfectoCalculado } from "./pasivas.js";

export const BUBUN = "AKIM001R";
export const BUBUN_SOSA = "AKIM103E";
export const UNA_EXTREMIDAD = "Una extremidad";
export const DOS_EXTREMIDADES = "Dos extremidades";
export const PARA_MOVERSE = "Para moverse";

export const formasDeBubun = (id: string, especialidades: readonly string[]): string[] =>
  id === BUBUN && especialidades.includes(BUBUN_SOSA) ? [UNA_EXTREMIDAD, DOS_EXTREMIDADES, PARA_MOVERSE] : [];

/** Veces que se paga el jutsu. */
export const vecesBubun = (id: string | undefined, variante: string | undefined): number => (id === BUBUN && variante === DOS_EXTREMIDADES ? 2 : 1);

const esAlcance = (e: EfectoCalculado) => e.tipo === "de metros de alcance cuerpo a cuerpo";

export function efectosDeBubun(id: string | undefined, variante: string | undefined, efectos: EfectoCalculado[]): EfectoCalculado[] {
  if (id !== BUBUN) return efectos;
  if (variante === DOS_EXTREMIDADES) return efectos.map((e) => (e.valor === null || esAlcance(e) ? e : { ...e, valor: e.valor * 2 }));
  if (variante === PARA_MOVERSE) return efectos.filter((e) => e.tipo !== BONO_BUBUN && !esAlcance(e) && !/taijutsus$/.test(e.tipo));
  return efectos;
}
