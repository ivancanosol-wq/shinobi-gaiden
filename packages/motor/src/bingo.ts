/**
 * Bingo (fama).
 * Referencia: normas-juego-shinobi.md, sección 9.
 */

export type RangoShinobi =
  | "Academia"
  | "Genin"
  | "Chunin"
  | "Tokubetsu Jonin"
  | "Jonin"
  | "ANBU"
  | "Sannin"
  | "Kage";

export const BINGO_ABSOLUTO_MIN = -100;
export const BINGO_ABSOLUTO_MAX = 100;
/** Normas 9.3: el suelo de Academia y Genin. */
export const BINGO_SUELO_GENIN = -10;

/** Normas 9.3: Bingo positivo máximo por rango. */
export function topePositivo(rango: RangoShinobi): number {
  switch (rango) {
    case "Academia":
    case "Genin":
      return 10;
    case "Chunin":
    case "Tokubetsu Jonin":
      return 30;
    case "Jonin":
      return 60;
    case "ANBU":
    case "Sannin":
    case "Kage":
      return 100;
  }
}

/**
 * Normas 9.3: el Bingo negativo no tiene tope por rango, salvo el suelo de
 * −10 de Academia y Genin.
 */
export function pisoNegativo(rango: RangoShinobi): number {
  return rango === "Academia" || rango === "Genin"
    ? BINGO_SUELO_GENIN
    : BINGO_ABSOLUTO_MIN;
}

/**
 * Tope positivo efectivo teniendo en cuenta la marca de actos muy graves.
 * Normas 9.1: el Bingo positivo máximo es el tope del rango menos la marca.
 */
export function topePositivoEfectivo(rango: RangoShinobi, marca: number): number {
  return Math.max(0, topePositivo(rango) - Math.max(0, marca));
}

/** Normas 9.3: ajusta un Bingo a lo que permite el rango (y la marca). */
export function ajustarBingo(
  valor: number,
  rango: RangoShinobi,
  marca = 0,
): number {
  const max = topePositivoEfectivo(rango, marca);
  const min = pisoNegativo(rango);
  return Math.min(max, Math.max(min, Math.round(valor)));
}

export interface EstadoBingo {
  valor: number;
  /** Normas 9.1: suma de los puntos de actos muy graves (siempre ≥ 0). */
  marca: number;
}

/**
 * Aplica un cambio de Bingo.
 * Normas 9.1: los actos normales se suman y restan en el mismo número; los
 * actos muy graves solo restan y sus puntos se acumulan en la marca. Los
 * puntos que superan el tope no se acumulan (9.3).
 */
export function aplicarCambioBingo(
  estado: EstadoBingo,
  delta: number,
  rango: RangoShinobi,
  opciones: { muyGrave?: boolean } = {},
): EstadoBingo {
  let marca = estado.marca;
  if (opciones.muyGrave) {
    if (delta > 0) {
      throw new RangeError("Un acto muy grave solo puede restar Bingo");
    }
    marca += -delta;
  }
  const valor = ajustarBingo(estado.valor + delta, rango, marca);
  return { valor, marca };
}

export type NivelFama = 0 | 1 | 2 | 3 | 4;

/** Normas 9.2: nivel de fama según el valor absoluto del Bingo. */
export function nivelDeFama(valor: number): NivelFama {
  const v = Math.abs(valor);
  if (v === 0) return 0;
  if (v <= 10) return 1;
  if (v <= 30) return 2;
  if (v <= 60) return 3;
  return 4;
}

const ETIQUETAS_POSITIVAS = ["Desconocido", "Conocido", "Reconocido", "Famoso", "Leyenda"] as const;
const ETIQUETAS_NEGATIVAS = ["Desconocido", "Sospechoso", "Buscado", "Peligroso", "Amenaza mundial"] as const;

/** Normas 9.2: etiqueta de fama (positiva o negativa). */
export function etiquetaDeFama(valor: number): string {
  const n = nivelDeFama(valor);
  return valor >= 0 ? ETIQUETAS_POSITIVAS[n]! : ETIQUETAS_NEGATIVAS[n]!;
}

/** Normas 9.3: al volverse renegado, el Bingo pasa a negativo (+30 → −30). */
export function bingoAlRenegar(valor: number, rango: RangoShinobi): number {
  return ajustarBingo(-Math.abs(valor), rango);
}

/**
 * Normas 9.3: si una aldea acepta de vuelta a un renegado, el Bingo pasa a
 * positivo, sin pasar del tope positivo del último rango que tuvo.
 */
export function bingoAlVolverDeRenegado(
  valor: number,
  ultimoRango: RangoShinobi,
  marca = 0,
): number {
  return Math.min(Math.abs(valor), topePositivoEfectivo(ultimoRango, marca));
}

/**
 * Normas 8.4: para presentarse a un examen hace falta el Bingo positivo al
 * tope del rango actual (Genin 10, Chūnin 30, Jōnin 60). Excepción: el primer
 * examen (Genin → Chūnin) también admite Bingo de exactamente −10.
 * Con marca, el tope efectivo baja (9.1), así que se usa el tope efectivo.
 */
export function cumpleBingoParaExamen(
  valor: number,
  rango: "Genin" | "Chunin" | "Jonin",
  marca = 0,
): boolean {
  if (valor === topePositivoEfectivo(rango, marca)) return true;
  return rango === "Genin" && valor === BINGO_SUELO_GENIN;
}

/** Normas 9.5: alcance de un acto. */
export type AlcanceActo = "irrelevante" | "aldea" | "pais" | "otros_paises" | "mundo";
export type GravedadActo = "leve" | "media" | "grave";

/**
 * Normas 9.5 (tabla decidida por Ivan, 13-12-2026): puntos de Bingo de un acto
 * según su alcance y su gravedad. El narrador elige alcance, gravedad y si es
 * bueno o malo; el motor pone los puntos.
 */
export const PUNTOS_BINGO: Record<AlcanceActo, Record<GravedadActo, number>> = {
  irrelevante: { leve: 0, media: 0, grave: 0 },
  aldea: { leve: 2, media: 5, grave: 10 },
  pais: { leve: 11, media: 13, grave: 15 },
  otros_paises: { leve: 17, media: 21, grave: 25 },
  mundo: { leve: 30, media: 35, grave: 40 },
};

/**
 * Normas 7: Fama dobla los actos buenos que afectan a su aldea e
 * Impopularidad, los malos.
 */
export function puntosBingo(alcance: AlcanceActo, gravedad: GravedadActo, bueno: boolean, rasgos: string[] = []): number {
  let n = PUNTOS_BINGO[alcance][gravedad];
  if (alcance === "aldea" && rasgos.includes(bueno ? "Fama" : "Impopularidad")) n *= 2;
  return bueno ? n : -n;
}
