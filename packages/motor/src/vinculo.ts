/**
 * Vínculo de los NPC importantes con el PJ.
 * Referencia: normas-juego-shinobi.md, sección 16.1.
 */

export const VINCULO_MIN = -50;
export const VINCULO_MAX = 50;
/** Normas 16.1: el Vínculo cambia como máximo 10 puntos en una misión. */
export const VINCULO_CAMBIO_MAX_POR_MISION = 10;
/** Normas 16.1 y 11: un maestro obligatorio enseña con Vínculo +10 o más. */
export const VINCULO_PARA_ENSENAR = 10;

export type PapelNPC =
  | "maestro_clan"
  | "titular_pacto"
  | "companero_equipo"
  | "maestro_equipo"
  | "villano"
  | "otro";

/** Normas 16.1: valor inicial del Vínculo según el papel del NPC. */
export function vinculoInicial(papel: PapelNPC): number {
  switch (papel) {
    case "maestro_clan":
      return 10;
    case "companero_equipo":
    case "maestro_equipo":
      return 5;
    case "villano":
      return -10;
    case "titular_pacto":
    case "otro":
      return 0;
  }
}

export interface CambioVinculo {
  nuevo: number;
  /** Cambio que se ha aplicado de verdad tras los topes. */
  aplicado: number;
  /** Cambio acumulado en la misión tras aplicar este. */
  acumuladoMision: number;
  /** Motivo, si el cambio pedido se ha recortado. */
  recorte?: string;
}

/**
 * Aplica un cambio de Vínculo respetando el rango −50..+50 y el límite de 10
 * puntos de cambio por misión (normas 16.1). `acumuladoMision` es el cambio
 * neto que ya lleva ese NPC en la misión actual.
 */
export function aplicarCambioVinculo(
  actual: number,
  delta: number,
  acumuladoMision = 0,
): CambioVinculo {
  const max = VINCULO_CAMBIO_MAX_POR_MISION;
  const acumuladoDeseado = acumuladoMision + delta;
  const acumuladoPermitido = Math.max(-max, Math.min(max, acumuladoDeseado));
  let aplicado = acumuladoPermitido - acumuladoMision;
  let recorte: string | undefined;
  if (aplicado !== delta) {
    recorte = "El Vínculo cambia como máximo 10 puntos por misión (normas 16.1)";
  }
  const nuevoSinTope = actual + aplicado;
  const nuevo = Math.max(VINCULO_MIN, Math.min(VINCULO_MAX, nuevoSinTope));
  if (nuevo !== nuevoSinTope) {
    recorte = "El Vínculo va de −50 a +50 (normas 16.1)";
    aplicado = nuevo - actual;
  }
  return {
    nuevo,
    aplicado,
    acumuladoMision: acumuladoMision + aplicado,
    ...(recorte ? { recorte } : {}),
  };
}

/** Normas 16.1: tramo de trato según el Vínculo. */
export function tratoPorVinculo(v: number): string {
  if (v <= -50) return "Enemistad total";
  if (v <= -30) return "Hostil";
  if (v <= -10) return "Antipatía";
  if (v <= 9) return "Neutral";
  if (v <= 29) return "Aprecio";
  if (v <= 49) return "Amistad";
  return "Mejor amigo o pareja";
}

/** Normas 11 (punto 5) y 16.1. */
export function maestroDispuestoAEnsenar(vinculo: number): boolean {
  return vinculo >= VINCULO_PARA_ENSENAR;
}

/** Normas 16.1: tipo de acto que cambia el Vínculo. */
export type ActoVinculo = "trato_leve" | "trato" | "trato_notable" | "importante" | "marca";

/** Normas 16.1 (tabla decidida por Ivan, 13-12-2026): puntos de cada tipo de acto. */
export const PUNTOS_VINCULO: Record<ActoVinculo, number> = { trato_leve: 1, trato: 2, trato_notable: 3, importante: 5, marca: 10 };

/**
 * Puntos de un acto, con signo. El de «marca» (±10) solo una vez por misión y
 * NPC: si ya hubo uno, devuelve el motivo.
 */
export function puntosVinculo(acto: ActoVinculo, bueno: boolean, yaHuboMarca = false): number | { motivo: string } {
  if (acto === "marca" && yaHuboMarca) return { motivo: "Un acto que marca la relación (±10) solo una vez por misión y NPC (normas 16.1)." };
  return bueno ? PUNTOS_VINCULO[acto] : -PUNTOS_VINCULO[acto];
}
