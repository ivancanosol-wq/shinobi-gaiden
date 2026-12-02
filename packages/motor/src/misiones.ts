/**
 * Misiones: rangos, recompensas, fracaso y contador de aprendizaje.
 * Referencia: normas-juego-shinobi.md, secciones 4.1, 4.2 y 11.
 */

export type RangoMision = "E" | "D" | "C" | "B" | "A" | "A+" | "S";

export interface RecompensaMision {
  nivelRecomendado: number;
  ryos: number;
  exp: number;
}

/** Normas 4.2: tabla de rangos de misión. */
export const RECOMPENSAS: Readonly<Record<RangoMision, RecompensaMision>> = {
  E: { nivelRecomendado: 1, ryos: 450, exp: 50 },
  D: { nivelRecomendado: 4, ryos: 1000, exp: 70 },
  C: { nivelRecomendado: 7, ryos: 2000, exp: 90 },
  B: { nivelRecomendado: 10, ryos: 4000, exp: 110 },
  A: { nivelRecomendado: 13, ryos: 6000, exp: 130 },
  "A+": { nivelRecomendado: 14, ryos: 8500, exp: 150 },
  S: { nivelRecomendado: 17, ryos: 11000, exp: 200 },
};

export type ResultadoMision = "exito" | "fracaso" | "abandono";

export interface Recompensa {
  ryos: number;
  exp: number;
}

/**
 * Recompensa de una misión normal según el rango FINAL y el resultado.
 * Normas 4.2: éxito = recompensa completa; fracaso = 50% (redondeando hacia
 * abajo); abandono = nada.
 */
export function recompensaMision(
  rango: RangoMision,
  resultado: ResultadoMision,
): Recompensa {
  const r = RECOMPENSAS[rango];
  switch (resultado) {
    case "exito":
      return { ryos: r.ryos, exp: r.exp };
    case "fracaso":
      return { ryos: Math.floor(r.ryos / 2), exp: Math.floor(r.exp / 2) };
    case "abandono":
      return { ryos: 0, exp: 0 };
  }
}

/** Normas 4.1: la misión de academia es de rango E y no se puede fracasar. */
export function recompensaAcademia(): Recompensa {
  return { ryos: RECOMPENSAS.E.ryos, exp: RECOMPENSAS.E.exp };
}

// ---------------------------------------------------------------------------
// Misiones de aprendizaje (sección 11)
// ---------------------------------------------------------------------------

/**
 * Rango de la misión de aprendizaje de un árbol según las compras ya hechas
 * en ese árbol. Normas 11.
 */
export function rangoAprendizajeArbol(comprasHechas: number): RangoMision {
  if (!Number.isInteger(comprasHechas) || comprasHechas < 0) {
    throw new RangeError("Las compras no pueden ser negativas");
  }
  if (comprasHechas === 0) return "E";
  if (comprasHechas <= 3) return "D";
  if (comprasHechas <= 6) return "C";
  if (comprasHechas <= 9) return "B";
  return "A";
}

/**
 * Rango de la misión de aprendizaje de una técnica de aldea o general
 * (sin árbol) según el nivel que se aprende. Normas 11.
 */
export function rangoAprendizajeTecnica(nivelTecnica: number): RangoMision {
  if (!Number.isInteger(nivelTecnica) || nivelTecnica < 1 || nivelTecnica > 5) {
    throw new RangeError("El nivel de una técnica va de 1 a 5");
  }
  if (nivelTecnica === 1) return "E";
  if (nivelTecnica <= 3) return "D";
  if (nivelTecnica === 4) return "C";
  return "B";
}

/**
 * Recompensa de una misión de aprendizaje superada: la mitad de la EXP de ese
 * rango, redondeando hacia abajo, y sin Ryos. Normas 11.
 */
export function recompensaAprendizaje(
  rango: RangoMision,
  resultado: ResultadoMision = "exito",
): Recompensa {
  // Normas 11: si fracasa no aprende nada y la compra queda pendiente.
  // Decisión del usuario (18-11-2026): el fracaso no da EXP; vuelve a empezar.
  if (resultado !== "exito") return { ryos: 0, exp: 0 };
  return { ryos: 0, exp: Math.floor(RECOMPENSAS[rango].exp / 2) };
}

/** Normas 11 (punto 4): normalmente 3 misiones normales; 2 con Ninja Prodigio. */
export function misionesNecesariasParaAprender(ninjaProdigio: boolean): number {
  return ninjaProdigio ? 2 : 3;
}

export interface MisionTerminada {
  tipo: "academia" | "normal" | "examen" | "aprendizaje";
  resultado: ResultadoMision;
}

/**
 * Suma al contador una misión terminada.
 * Normas 11 (punto 4): cuentan las misiones normales terminadas con éxito o
 * con fracaso, y las sesiones de un examen; no cuentan la de academia, las
 * abandonadas ni las de aprendizaje.
 */
export function actualizarContador(
  contador: number,
  mision: MisionTerminada,
): number {
  if (mision.resultado === "abandono") return contador;
  if (mision.tipo === "normal" || mision.tipo === "examen") return contador + 1;
  return contador;
}

/** Normas 11 y app.md sección 5: el botón se desbloquea al cumplir el contador. */
export function puedeHacerAprendizaje(
  contador: number,
  ninjaProdigio: boolean,
): boolean {
  return contador >= misionesNecesariasParaAprender(ninjaProdigio);
}

/** Normas 11 (punto 4): los contadores no se acumulan; tras aprender vuelve a 0. */
export function contadorTrasAprendizaje(): number {
  return 0;
}

/**
 * Disponibilidad de la Tienda.
 * Normas 15.6 y 8.4: bloqueada con una misión a medias, salvo en los 30 días
 * de pausa de un examen.
 */
export function tiendaDisponible(estado: {
  misionActiva: boolean;
  enPausaDe30DiasDeExamen: boolean;
}): boolean {
  return !estado.misionActiva || estado.enPausaDe30DiasDeExamen;
}
