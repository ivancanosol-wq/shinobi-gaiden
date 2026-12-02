import { normalizar, seccionesDe } from './documentos.js';

/**
 * Mejoras de cada rama (normas 10: cada nivel de rama permite elegir 2 de sus
 * 6 mejoras). Salen de la tabla «| Mejora | Nivel | Coste | Efecto |» de cada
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

/** Mejoras de la rama N de un árbol de tecnicas-academia.md («Taijutsu», 1). */
export async function mejorasAcademia(rutaDocs: string, arbol: string, rama: number): Promise<Mejora[]> {
  const secciones = await seccionesDe(rutaDocs, 'tecnicas-academia.md');
  const delArbol = secciones.find((s) => s.nivel === 2 && normalizar(s.titulo) === normalizar(arbol));
  if (!delArbol) return [];
  const subs = secciones.filter((s) => s.nivel === 3 && delArbol.texto.includes(s.texto));
  const seccionRama = subs.find((s) => normalizar(s.titulo) === `rama ${rama}`);
  return seccionRama ? mejorasDeTexto(seccionRama.texto) : [];
}
