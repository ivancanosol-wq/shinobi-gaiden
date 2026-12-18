/**
 * Atributos, estadísticas de cuerpo, Vida y Chakra.
 * Referencia: normas-juego-shinobi.md, secciones 6.1, 6.2 y 6.3.
 */

export interface Atributos {
  FUE: number;
  DES: number;
  CCK: number;
  INT: number;
}

export interface Cuerpo {
  salud: number;
  velocidad: number;
  tenketsu: number;
  sigilo: number;
}

/** Normas 6.1 y 8.1: cada atributo empieza en 1 (decisión del usuario, 18-12-2026). */
export const ATRIBUTO_BASE = 1;

/** Normas 5.3 y 6.2: el cuerpo empieza en 9. */
export const CUERPO_BASE = 9;
/** Normas 6.2: máximo 20 por estadística (los rangos pueden superarlo, 8.3). */
export const CUERPO_MAX_BASE = 20;

/**
 * Modificador de un atributo.
 * Normas 6.1: vale 1 con el atributo en 0 y sube 1 por cada 25 puntos
 * (0-24 = 1; 25-49 = 2; 50-74 = 3; 75-99 = 4; 100 = 5).
 */
export function modificador(valor: number): number {
  if (valor < 0) throw new RangeError("Un atributo no puede ser negativo");
  return Math.min(5, Math.floor(valor / 25) + 1);
}

/**
 * Vida = 10×Salud + 5×Velocidad + 5×Sigilo + 2×FUE + DES + CCK + 2×INT
 * Normas 6.3.
 */
export function calcularVida(cuerpo: Cuerpo, atr: Atributos): number {
  return (
    10 * cuerpo.salud +
    5 * cuerpo.velocidad +
    5 * cuerpo.sigilo +
    2 * atr.FUE +
    atr.DES +
    atr.CCK +
    2 * atr.INT
  );
}

/**
 * Chakra = 10×Tenketsu + 5×Velocidad + 5×Sigilo + FUE + 2×DES + 2×CCK + INT
 * Normas 6.3.
 */
export function calcularChakra(cuerpo: Cuerpo, atr: Atributos): number {
  return (
    10 * cuerpo.tenketsu +
    5 * cuerpo.velocidad +
    5 * cuerpo.sigilo +
    atr.FUE +
    2 * atr.DES +
    2 * atr.CCK +
    atr.INT
  );
}
