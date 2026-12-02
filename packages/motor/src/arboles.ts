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
