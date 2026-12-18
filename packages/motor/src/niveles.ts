/**
 * Niveles y experiencia.
 * Referencia: normas-juego-shinobi.md, sección 8.1.
 */

export const NIVEL_MAX = 20;

/** Normas 8.1: EXP acumulada necesaria para cada nivel (índice = nivel). */
const EXP_ACUMULADA: readonly number[] = [
  0, // índice 0 sin uso
  0, 50, 150, 300, 500, 750, 1050, 1400, 1800, 2250,
  2750, 3300, 3900, 4550, 5250, 6000, 6800, 7700, 8700, 9800,
];

export function expAcumuladaParaNivel(nivel: number): number {
  if (!Number.isInteger(nivel) || nivel < 1 || nivel > NIVEL_MAX) {
    throw new RangeError(`Nivel fuera de rango: ${nivel}`);
  }
  return EXP_ACUMULADA[nivel]!;
}

/** Nivel que corresponde a una EXP total (tope en el nivel 20). */
export function nivelPorExp(exp: number): number {
  if (exp < 0) throw new RangeError("La EXP no puede ser negativa");
  let nivel = 1;
  for (let n = 2; n <= NIVEL_MAX; n++) {
    if (exp >= EXP_ACUMULADA[n]!) nivel = n;
  }
  return nivel;
}

/** EXP que falta para el siguiente nivel; null en el nivel máximo. */
export function expParaSiguienteNivel(exp: number): number | null {
  const nivel = nivelPorExp(exp);
  if (nivel >= NIVEL_MAX) return null;
  return EXP_ACUMULADA[nivel + 1]! - exp;
}

export interface PremioDeNivel {
  /** Normas 8.1: 14 puntos de atributos en el nivel 1 (los atributos empiezan en 1) y 15 en cada nivel siguiente (decisión del usuario, 18-12-2026). */
  puntosAtributo: number;
  /** Normas 8.1: 1 punto de cuerpo por nivel; también en el nivel 1, al crear la ficha (decisión del usuario, 19-11-2026). */
  puntosCuerpo: number;
  /** Normas 8.1: +1 nivel gratis en una rama ya obtenida, desde el nivel 2. */
  nivelRamaGratis: number;
  /** +1 mejora suelta en una rama ya obtenida, desde el nivel 2 (Ivan, 8-12-2026). */
  mejoraSuelta: number;
}

/** Lo que da alcanzar `nivel` (normas 8.1). */
export function premioDeNivel(nivel: number): PremioDeNivel {
  if (!Number.isInteger(nivel) || nivel < 1 || nivel > NIVEL_MAX) {
    throw new RangeError(`Nivel fuera de rango: ${nivel}`);
  }
  return {
    puntosAtributo: nivel === 1 ? 14 : 15,
    puntosCuerpo: 1,
    nivelRamaGratis: nivel >= 2 ? 1 : 0,
    mejoraSuelta: nivel >= 2 ? 1 : 0,
  };
}
