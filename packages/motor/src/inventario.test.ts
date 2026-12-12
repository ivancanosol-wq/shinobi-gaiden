import { describe, expect, it } from "vitest";
import { gastarUnidades, perderObjetos, recibirObjetos, unidadesDe, type Inventario } from "./inventario.js";

const vacio = (): Inventario => ({ arrojadizas: [], empunadas: [], herramientas: [] });

describe("inventario en partida (normas 15.1)", () => {
  it("gasta munición empezando por el paquete más gastado y quita los vacíos", () => {
    const inv = { ...vacio(), arrojadizas: [{ nombre: "Kunai", tamano: 1 as const, municion: 10 }, { nombre: "Kunai", tamano: 1 as const, municion: 3 }] };
    const r = gastarUnidades(inv, "kunai", 5);
    expect(r.arrojadizas).toEqual([{ nombre: "Kunai", tamano: 1, municion: 8 }]);
    expect(unidadesDe(r, "Kunai")).toBe(8);
  });

  it("no gasta si no llega", () => {
    const inv = { ...vacio(), arrojadizas: [{ nombre: "Kunai", tamano: 1 as const, municion: 2 }] };
    expect(() => gastarUnidades(inv, "Kunai", 3)).toThrow("Solo le quedan 2");
    expect(() => gastarUnidades(inv, "Shuriken", 1)).toThrow("no lleva");
  });

  it("un objeto sin munición se gasta entero", () => {
    const inv = { ...vacio(), herramientas: [{ nombre: "Píldora de soldado", tamano: 1 as const }] };
    expect(gastarUnidades(inv, "Píldora de soldado", 1).herramientas).toEqual([]);
  });

  it("pierde objetos enteros", () => {
    const inv = { ...vacio(), empunadas: [{ nombre: "Katana", tamano: 3 as const }] };
    expect(perderObjetos(inv, "Katana", 1).empunadas).toEqual([]);
    expect(() => perderObjetos(inv, "Katana", 2)).toThrow("Solo lleva 1");
  });

  it("recibe objetos si caben (5 puntos por categoría)", () => {
    const c = { inventario: { ...vacio(), empunadas: [{ nombre: "Katana", tamano: 3 as const }] }, rasgos: [] as string[] };
    const r = recibirObjetos(c, { nombre: "Tantō", categoria: "empunadas", tamano: 2, municion: 0 }, 1);
    expect(r.inventario.empunadas).toHaveLength(2);
    expect(() => recibirObjetos(r, { nombre: "Bō", categoria: "empunadas", tamano: 1, municion: 0 }, 1)).toThrow("no cabe");
  });
});
