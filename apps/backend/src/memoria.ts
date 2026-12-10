/**
 * Memoria que envejece (decisión de Ivan, 10-12-2026): lo que pasó en la sesión
 * anterior pesa más que lo de hace cinco. El narrador lee:
 * - la última misión, con su resumen entero;
 * - de la 2.ª a la 5.ª más recientes, una línea cada una;
 * - las más antiguas, juntas en un párrafo de «antecedentes» que Claude rehace
 *   cada cinco misiones (las que aún no entran en él, en una línea).
 * Con los hechos de un NPC, igual: los recientes enteros y los viejos en una línea.
 */

/** Misiones que se leen una a una (la última entera y las 4 anteriores en una línea). */
export const MISIONES_RECIENTES = 5;
/** Cada cuántas misiones viejas se rehacen los antecedentes. */
export const CADA_CUANTAS = 5;
/** Hechos de un NPC que se leen enteros; los anteriores van en una línea. */
export const HECHOS_RECIENTES = 5;

export interface MisionDiario {
  /** «misión de academia» o «misión C», ya en texto. */
  titulo: string;
  fechaMundo: string;
  resultado: string;
  resumen: string;
  notasSecretas?: string;
}

export interface Antecedentes {
  texto: string;
  /** Cuántas misiones, desde la primera, recoge el párrafo. */
  hasta: number;
}

/** La primera frase de un texto, o sus primeros caracteres si es muy larga. */
export function lineaCorta(texto: string, max = 160): string {
  const limpio = texto.replace(/\s+/g, ' ').trim();
  const fin = limpio.search(/[.!?](\s|$)/);
  const frase = fin >= 0 ? limpio.slice(0, fin + 1) : limpio;
  return frase.length <= max ? frase : `${frase.slice(0, max - 1).trimEnd()}…`;
}

function entera(m: MisionDiario): string {
  return `${m.fechaMundo}, ${m.titulo} (${m.resultado}): ${m.resumen}${m.notasSecretas ? ` [Secreto: ${m.notasSecretas}]` : ''}`;
}

function corta(m: MisionDiario): string {
  return `${m.fechaMundo}, ${m.titulo} (${m.resultado}): ${lineaCorta(m.resumen)}`;
}

/** Cuántas misiones son «viejas» (las que no se leen una a una). */
export function misionesViejas(total: number): number {
  return Math.max(0, total - MISIONES_RECIENTES);
}

/** true cuando hay al menos 5 misiones viejas que aún no están en los antecedentes. */
export function tocaRehacerAntecedentes(total: number, antecedentes: Antecedentes | null): boolean {
  return misionesViejas(total) - (antecedentes?.hasta ?? 0) >= CADA_CUANTAS;
}

/** Texto del diario para el prompt del narrador, de lo más antiguo a lo más reciente. */
export function diarioParaNarrador(diario: MisionDiario[], antecedentes: Antecedentes | null): string {
  if (diario.length === 0) return 'Todavía no ha terminado ninguna misión.';
  const viejas = misionesViejas(diario.length);
  const hasta = Math.min(antecedentes?.hasta ?? 0, viejas);
  const partes: string[] = [];
  if (antecedentes && hasta > 0) partes.push(`Antecedentes (misiones 1 a ${hasta}): ${antecedentes.texto}`);
  // Viejas que aún no entran en los antecedentes: una línea.
  for (let i = hasta; i < viejas; i++) partes.push(`${i + 1}. ${corta(diario[i]!)}`);
  // De la 2.ª a la 5.ª más recientes: una línea; la última, entera.
  for (let i = viejas; i < diario.length; i++) {
    const m = diario[i]!;
    partes.push(`${i + 1}. ${i === diario.length - 1 ? `(última) ${entera(m)}` : corta(m)}`);
  }
  return partes.join('\n');
}

/** Lo que hay que mandar a Claude para rehacer los antecedentes. */
export function pedidoAntecedentes(diario: MisionDiario[], antecedentes: Antecedentes | null): { texto: string; hasta: number } {
  const viejas = misionesViejas(diario.length);
  const desde = antecedentes?.hasta ?? 0;
  const nuevas = diario.slice(desde, viejas).map((m, i) => `${desde + i + 1}. ${entera(m)}`).join('\n');
  return {
    hasta: viejas,
    texto: `${antecedentes ? `Antecedentes hasta ahora:\n${antecedentes.texto}\n\n` : ''}Misiones que hay que añadir:\n${nuevas}`,
  };
}

/** Hechos de un NPC: los más recientes enteros y los anteriores en una línea. */
export function hechosParaNarrador(hechos: { fechaMundo: string; resumen: string }[]): string[] {
  const corte = Math.max(0, hechos.length - HECHOS_RECIENTES);
  return hechos.map((h, i) => `${h.fechaMundo}: ${i < corte ? lineaCorta(h.resumen, 100) : h.resumen}`);
}
