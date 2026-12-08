/**
 * Topes de ramas, especialidades y técnicas según el nivel del personaje.
 * Referencia: normas-juego-shinobi.md, sección 10.
 */

function comprobarNivel(nivel: number): void {
  if (!Number.isInteger(nivel) || nivel < 1 || nivel > 20) {
    throw new RangeError(`Nivel fuera de rango: ${nivel}`);
  }
}

/** Normas 10: nivel máximo de cada rama según el nivel del PJ. */
export function nivelMaxRama(nivelPJ: number): number {
  comprobarNivel(nivelPJ);
  if (nivelPJ <= 4) return 1;
  if (nivelPJ <= 9) return 2;
  return 3;
}

/** Normas 10: especialidades por árbol según el nivel del PJ. */
export function maxEspecialidadesPorArbol(nivelPJ: number): number {
  comprobarNivel(nivelPJ);
  return nivelPJ <= 4 ? 1 : nivelPJ <= 9 ? 2 : 3;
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
 * Normas 10: cada 3 niveles acumulados en el árbol se desbloquea una
 * especialidad (máximo 3 por árbol, con 9 niveles en total).
 */
export function especialidadesDesbloqueadas(
  nivelesAcumuladosEnArbol: number,
): number {
  if (nivelesAcumuladosEnArbol < 0) {
    throw new RangeError("Los niveles acumulados no pueden ser negativos");
  }
  return Math.min(3, Math.floor(nivelesAcumuladosEnArbol / 3));
}

/** Normas 10: cada nivel de rama permite elegir 2 de las 6 mejoras de esa rama. */
export const MEJORAS_POR_NIVEL_DE_RAMA = 2;

/**
 * Mejoras que se eligen al subir un nivel de rama: 2, o las que queden libres
 * si ya se cogieron mejoras sueltas al subir de nivel (Ivan, 8-12-2026).
 */
export function mejorasAlSubirRama(libres: number): number {
  return Math.max(0, Math.min(MEJORAS_POR_NIVEL_DE_RAMA, libres));
}

/**
 * Normas 10 (decisión de Ivan, 8-12-2026): al crear la ficha se elige gratis
 * una especialidad de la rama inicial de un árbol de academia; con Ninja
 * Prodigio (normas 7), dos, en árboles distintos. Es un extra que se suma a
 * las que desbloquean los niveles, sin saltarse el tope por nivel ni el
 * máximo de 3 por árbol (reparto.ts, especialidadesPermitidas).
 */
export function especialidadesIniciales(ninjaProdigio: boolean): number {
  return ninjaProdigio ? 2 : 1;
}
