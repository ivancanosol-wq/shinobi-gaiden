/**
 * Calendario del mundo (normas 4.3): cuatro estaciones de 90 días.
 * Normas 11 («Equilibrio», punto 3): cada aprendizaje consume 30 días del mundo.
 */

export const ESTACIONES = ["PRIMAVERA", "VERANO", "OTONO", "INVIERNO"] as const;
export type EstacionMundo = (typeof ESTACIONES)[number];

export interface FechaMundo {
  dia: number;
  estacion: EstacionMundo;
  anio: number;
}

/** Normas 4.3: cada estación dura 90 días. */
export const DIAS_ESTACION = 90;
/** Normas 11: días del mundo que consume una misión de aprendizaje. */
export const DIAS_APRENDIZAJE = 30;

export interface AvanceFecha {
  fecha: FechaMundo;
  /** Estaciones en las que se ha entrado por el camino, en orden (para cumpleaños y Sentencia de Muerte). */
  estacionesNuevas: { estacion: EstacionMundo; anio: number }[];
}

/** Avanza la fecha `dias` días; un año nuevo empieza con la Primavera. */
export function avanzarFecha(f: FechaMundo, dias: number): AvanceFecha {
  if (!Number.isInteger(dias) || dias < 0) throw new Error("Los días tienen que ser un número entero positivo");
  let i = ESTACIONES.indexOf(f.estacion);
  if (i < 0) throw new Error(`Estación no válida: ${f.estacion}`);
  let anio = f.anio;
  let dia = Math.min(Math.max(1, f.dia), DIAS_ESTACION) + dias;
  const estacionesNuevas: AvanceFecha["estacionesNuevas"] = [];
  while (dia > DIAS_ESTACION) {
    dia -= DIAS_ESTACION;
    i += 1;
    if (i === ESTACIONES.length) {
      i = 0;
      anio += 1;
    }
    estacionesNuevas.push({ estacion: ESTACIONES[i]!, anio });
  }
  return { fecha: { dia, estacion: ESTACIONES[i]!, anio }, estacionesNuevas };
}

/** Normas 4.3: al entrar en la estación de su cumpleaños, el PJ cumple un año más. */
export function cumpleanosPasados(avance: AvanceFecha, estacionCumple: string): number {
  const e = estacionCumple.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase().trim();
  return avance.estacionesNuevas.filter((x) => x.estacion === e).length;
}
