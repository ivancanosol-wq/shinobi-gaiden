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

/** Normas 10: mejoras que puede tener una rama: 2 en el nivel 2 y 2 en el nivel 3. */
export const MEJORAS_MAX_POR_RAMA = 4;

/** Normas 10: especialidades de una rama según su nivel: 0, 1 y 2. */
export function especialidadesDeNivel(nivelRama: number): number {
  return Math.max(0, Math.min(NIVEL_MAX_RAMA, nivelRama) - 1);
}

/**
 * Mejoras que se eligen al subir un nivel de rama: 2, sin pasar de las 4 de la
 * rama (`tomadas`: las que ya tiene; `enTabla`: las de su documento).
 */
export function mejorasAlSubirRama(tomadas: number, enTabla = 6): number {
  return Math.max(0, Math.min(MEJORAS_POR_NIVEL_DE_RAMA, Math.min(MEJORAS_MAX_POR_RAMA, enTabla) - tomadas));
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
