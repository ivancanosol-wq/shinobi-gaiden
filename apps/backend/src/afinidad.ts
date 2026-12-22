import { eleccionElementalDe, type EleccionAfinidad } from '@shinobi/motor';

/**
 * Elemento que se elige al crear la ficha (normas 12; Ivan, 22-12-2026). La
 * afinidad la lee el motor (`packages/motor/src/elementos.ts`).
 */
export type { EleccionAfinidad };
export const eleccionAfinidadDe = eleccionElementalDe;

/** La elección ya limpia: si el clan solo da una opción (Jinsoku, Raiton), no hace falta mandarla. */
export function eleccionCompleta(eleccion: EleccionAfinidad, elegidos: string[] | undefined): string[] {
  const lista = [...new Set(elegidos ?? [])];
  return !lista.length && eleccion.opciones.length <= eleccion.cuantos ? eleccion.opciones : lista;
}

/** Problemas de la elección del jugador (lista vacía si está bien). */
export function problemasDeEleccion(eleccion: EleccionAfinidad, elegidos: string[] | undefined, clan: string): string[] {
  const lista = eleccionCompleta(eleccion, elegidos);
  if (lista.length === eleccion.cuantos && lista.every((e) => eleccion.opciones.includes(e))) return [];
  return [
    `Con el clan ${clan} elige ${eleccion.cuantos} ${eleccion.cuantos === 1 ? 'elemento' : 'elementos'} entre ${eleccion.opciones.join(', ')} (normas 12)`,
  ];
}
