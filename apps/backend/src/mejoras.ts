import { normalizar, seccionesDe } from './documentos.js';

/**
 * Mejoras de cada rama (normas 10: los niveles 2 y 3 de la rama dan 2 de sus
 * 6 mejoras cada uno). Salen de la tabla «| Mejora | Nivel | Coste | Efecto |» de cada
 * rama. Algunas mejoras se repiten con el mismo nombre (se pueden coger varias
 * veces), así que se identifican por su posición en la tabla (0 a 5).
 */

export interface Mejora {
  indice: number;
  nombre: string;
  nivel: string;
  coste: string;
  efecto: string;
}

export function mejorasDeTexto(textoRama: string): Mejora[] {
  const lineas = textoRama.split(/\r?\n/);
  const inicio = lineas.findIndex((l) => /^\|\s*Mejora\s*\|/.test(l));
  if (inicio < 0) return [];
  const mejoras: Mejora[] = [];
  for (const l of lineas.slice(inicio + 2)) {
    if (!l.startsWith('|')) break;
    const [, nombre = '', nivel = '', coste = '', efecto = ''] = l.split('|').map((c) => c.trim());
    mejoras.push({ indice: mejoras.length, nombre, nivel, coste, efecto });
  }
  return mejoras;
}

/** Texto de la rama N de un árbol de tecnicas-academia.md («Taijutsu», 1). */
async function textoRamaAcademia(rutaDocs: string, arbol: string, rama: number): Promise<string | null> {
  const secciones = await seccionesDe(rutaDocs, 'tecnicas-academia.md');
  const delArbol = secciones.find((s) => s.nivel === 2 && normalizar(s.titulo) === normalizar(arbol));
  if (!delArbol) return null;
  const subs = secciones.filter((s) => s.nivel === 3 && delArbol.texto.includes(s.texto));
  return subs.find((s) => normalizar(s.titulo) === `rama ${rama}`)?.texto ?? null;
}

/** Mejoras de la rama N de un árbol de tecnicas-academia.md («Taijutsu», 1). */
export async function mejorasAcademia(rutaDocs: string, arbol: string, rama: number): Promise<Mejora[]> {
  const t = await textoRamaAcademia(rutaDocs, arbol, rama);
  return t ? mejorasDeTexto(t) : [];
}

/**
 * Nombres de las especialidades de la rama N de un árbol de academia (normas
 * 10: 3 por rama). Al crear la ficha se elige una gratis (Ivan, 8-12-2026).
 */
export async function especialidadesAcademia(rutaDocs: string, arbol: string, rama: number): Promise<string[]> {
  const t = await textoRamaAcademia(rutaDocs, arbol, rama);
  if (!t) return [];
  return t.split(/\r?\n/).flatMap((l) => {
    const m = /^-\s+\*\*(.+?)\*\*\s*\(Especialidad\b/.exec(l);
    return m ? [m[1]!.trim()] : [];
  });
}
