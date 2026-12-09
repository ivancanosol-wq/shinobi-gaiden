import { describe, expect, it } from "vitest";
import { avanzarFecha, cumpleanosPasados, DIAS_APRENDIZAJE } from "./calendario";

describe("calendario (normas 4.3 y 11)", () => {
  it("30 días dentro de la misma estación", () => {
    expect(avanzarFecha({ dia: 15, estacion: "PRIMAVERA", anio: 100 }, DIAS_APRENDIZAJE)).toEqual({
      fecha: { dia: 45, estacion: "PRIMAVERA", anio: 100 },
      estacionesNuevas: [],
    });
  });
  it("cambia de estación y de año", () => {
    const a = avanzarFecha({ dia: 80, estacion: "INVIERNO", anio: 100 }, 30);
    expect(a.fecha).toEqual({ dia: 20, estacion: "PRIMAVERA", anio: 101 });
    expect(a.estacionesNuevas).toEqual([{ estacion: "PRIMAVERA", anio: 101 }]);
    expect(avanzarFecha({ dia: 90, estacion: "VERANO", anio: 100 }, 0).fecha.dia).toBe(90);
    expect(avanzarFecha({ dia: 60, estacion: "VERANO", anio: 100 }, 30).fecha).toEqual({ dia: 90, estacion: "VERANO", anio: 100 });
  });
  it("cumpleaños al entrar en su estación", () => {
    const a = avanzarFecha({ dia: 70, estacion: "VERANO", anio: 100 }, 30);
    expect(cumpleanosPasados(a, "Otoño")).toBe(1);
    expect(cumpleanosPasados(a, "Verano")).toBe(0);
  });
});
