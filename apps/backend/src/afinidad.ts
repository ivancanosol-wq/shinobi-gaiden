/**
 * Clanes cuya afinidad elemental obliga a elegir al crear la ficha (resumen de
 * clanes; normas 12). Por ejemplo, Hyouji: «Raiton, Katon o Suiton (elegir 2
 * de los 3 caminos)»; Jiki: «hay que elegir uno de los dos como elemento inicial».
 */

const ELEMENTOS = ['Katon', 'Fuuton', 'Doton', 'Suiton', 'Raiton'] as const;
const NUMEROS: Record<string, number> = { uno: 1, una: 1, dos: 2, tres: 3, '1': 1, '2': 2, '3': 3 };

export interface EleccionAfinidad {
  cuantos: number;
  opciones: string[];
  /** El texto tal cual del resumen de clanes, para enseñarlo al jugador. */
  texto: string;
}

function sinAcentos(t: string): string {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** Lee la línea de afinidad de un clan y dice si hay que elegir, cuántos y entre cuáles. */
export function eleccionAfinidadDe(afinidad: string): EleccionAfinidad | null {
  const t = sinAcentos(afinidad);
  const m = /(?:elegir|se elige|elige)\s+(uno|una|dos|tres|\d)/.exec(t);
  if (!m) return null;
  const opciones = ELEMENTOS.filter((e) => t.includes(sinAcentos(e)));
  const cuantos = NUMEROS[m[1]!] ?? 1;
  if (opciones.length <= cuantos) return null;
  return { cuantos, opciones, texto: afinidad.trim() };
}

/** Problemas de la elección del jugador (lista vacía si está bien). */
export function problemasDeEleccion(eleccion: EleccionAfinidad | null, elegidos: string[] | undefined, clan: string): string[] {
  if (!eleccion) return [];
  const lista = [...new Set(elegidos ?? [])];
  if (lista.length !== eleccion.cuantos || lista.some((e) => !eleccion.opciones.includes(e))) {
    return [
      `El clan ${clan} pide elegir ${eleccion.cuantos} ${eleccion.cuantos === 1 ? 'elemento' : 'elementos'} entre ${eleccion.opciones.join(', ')} (${eleccion.texto})`,
    ];
  }
  return [];
}
