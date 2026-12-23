/**
 * Niveles de las ramas, sus mejoras y especialidades, y tope de las técnicas.
 * Referencia: normas-juego-shinobi.md, sección 10.
 */

function comprobarNivel(nivel: number): void {
  if (!Number.isInteger(nivel) || nivel < 1 || nivel > 20) {
    throw new RangeError(`Nivel fuera de rango: ${nivel}`);
  }
}

/**
 * Normas 10 (Ivan, 23-12-2026): cada rama llega a nivel 3, sin tope por el
 * nivel del personaje. El nivel 1 da su jutsu; el 2 y el 3, 2 mejoras y 1
 * especialidad de esa rama cada uno.
 */
export const NIVEL_MAX_RAMA = 3;

/** Normas 10: una rama recién obtenida empieza a nivel 1. */
export const NIVEL_RAMA_NUEVA = 1;

/** Normas 10: las ramas de academia elegidas al crear la ficha empiezan a nivel 2. */
export const NIVEL_RAMA_ACADEMIA = 2;

/** Normas 10: mejoras que dan los niveles 2 y 3 de una rama, de las 6 de su tabla. */
export const MEJORAS_POR_NIVEL_DE_RAMA = 2;

/** Normas 10: mejoras que puede tener una rama, contando las sueltas (8.1). */
export const MEJORAS_MAX_POR_RAMA = 4;

/** Normas 10: especialidades de una rama según su nivel: 0, 1 y 2. */
export function especialidadesDeNivel(nivelRama: number): number {
  return Math.max(0, Math.min(NIVEL_MAX_RAMA, nivelRama) - 1);
}

/** Mejoras que aún caben en una rama que ya tiene `tomadas` (y `enTabla` en su documento). */
export function mejorasQueCaben(tomadas: number, enTabla = 6): number {
  return Math.max(0, Math.min(MEJORAS_MAX_POR_RAMA, enTabla) - tomadas);
}

/**
 * Mejoras que se eligen al subir un nivel de rama: 2, o las que quepan si ya
 * se cogieron mejoras sueltas al subir de nivel (Ivan, 8-12-2026).
 */
export function mejorasAlSubirRama(tomadas: number, enTabla = 6): number {
  return Math.min(MEJORAS_POR_NIVEL_DE_RAMA, mejorasQueCaben(tomadas, enTabla));
}

/** Normas 10: nivel máximo de una técnica (jutsus 0–5, aldea y generales 1–5). */
export function nivelMaxTecnica(nivelPJ: number): number {
  comprobarNivel(nivelPJ);
  if (nivelPJ <= 4) return 2;
  if (nivelPJ <= 9) return 3;
  if (nivelPJ <= 14) return 4;
  return 5;
}

/**
 * Normas 10 (Ivan, 8-12-2026 y 23-12-2026): al crear la ficha, las ramas de
 * academia empiezan a nivel 2, pero solo una trae su especialidad; con Ninja
 * Prodigio (normas 7), dos, en árboles distintos.
 */
export function especialidadesIniciales(ninjaProdigio: boolean): number {
  return ninjaProdigio ? 2 : 1;
}
