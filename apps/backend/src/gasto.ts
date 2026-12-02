import type { Modelo, Uso } from './claude.js';

/**
 * Gasto de cada mensaje según los tokens usados, para enseñárselo al jugador.
 * Precios en dólares por millón de tokens (tarifa estándar de Anthropic; la
 * escritura en caché de 5 minutos cuesta 1,25 veces la entrada y la lectura 0,1).
 * Es una estimación: lo que manda es la factura de console.anthropic.com.
 */
const PRECIOS: Record<Modelo, { entrada: number; salida: number; lectura?: number }> = {
  'claude-opus-5-5': { entrada: 4, salida: 20 },
  'claude-sonnet-5-5': { entrada: 2, salida: 10, lectura: 0.1 },
  'claude-haiku-5-5': { entrada: 0.1, salida: 0.5 },
};

/** Gasto en millonésimas de dólar (entero, para sumarlo sin errores de redondeo). */
export function gastoMicro(modelo: Modelo, uso: Uso): number {
  const p = PRECIOS[modelo];
  return Math.round(
    uso.entrada * p.entrada +
      uso.cacheEscrita * p.entrada * 1.25 +
      uso.cacheLeida * (p.lectura ?? p.entrada * 0.1) +
      uso.salida * p.salida,
  );
}
