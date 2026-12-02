/**
 * Validación de virtudes y defectos.
 * Referencia: normas-juego-shinobi.md, sección 6.
 * (El catálogo completo con sus incompatibilidades se cargará en datos/.)
 */

export interface RasgoElegido {
  nombre: string;
  /** Virtudes +1..+10, defectos −1..−10 (sin grados: un valor fijo cada una). */
  valor: number;
}

export type Validacion = { ok: true } | { ok: false; motivo: string };

/** Normas 7: la suma de virtudes y defectos debe ser 0. */
export function validarSumaRasgos(rasgos: readonly RasgoElegido[]): Validacion {
  for (const r of rasgos) {
    if (!Number.isInteger(r.valor) || r.valor === 0 || Math.abs(r.valor) > 10) {
      return { ok: false, motivo: `Valor no válido en «${r.nombre}» (normas 7)` };
    }
  }
  const nombres = new Set<string>();
  for (const r of rasgos) {
    if (nombres.has(r.nombre)) {
      return { ok: false, motivo: `«${r.nombre}» está repetida (normas 7)` };
    }
    nombres.add(r.nombre);
  }
  const suma = rasgos.reduce((s, r) => s + r.valor, 0);
  if (suma !== 0) {
    return {
      ok: false,
      motivo: `Las virtudes y defectos suman ${suma > 0 ? "+" : ""}${suma}; deben sumar 0 (normas 7)`,
    };
  }
  return { ok: true };
}
