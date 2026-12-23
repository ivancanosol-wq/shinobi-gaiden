import { describe, expect, it } from "vitest";
import { especialidadesQueFaltan, quedaPorRepartir, repartir, type ArbolEstado } from "./reparto.js";

const atr = { FUE: 10, DES: 5, CCK: 0, INT: 0 };
const cuerpo = { salud: 10, velocidad: 9, tenketsu: 9, sigilo: 9 };
// Normas 8.1: al subir al nivel 2, 15 de atributo, 1 de cuerpo y 1 nivel de rama gratis.
const pend = { atributo: 15, cuerpo: 1, ramaGratis: 1 };
const clan: ArbolEstado = { ramas: [{ rama: 2, nivel: 1, mejoras: [] }], especialidades: [] };

const ESP = ["Uno", "Dos", "Tres"];

describe("reparto al subir de nivel (normas 6.2, 8.1 y 10)", () => {
  it("reparte atributos y cuerpo, y deja el resto pendiente", () => {
    const r = repartir(atr, cuerpo, pend, { atributos: { FUE: 5, INT: 5 }, cuerpo: { sigilo: 1 } });
    expect(r.problemas).toEqual([]);
    expect(r.atributos).toEqual({ FUE: 15, DES: 5, CCK: 0, INT: 5 });
    expect(r.cuerpo.sigilo).toBe(10);
    expect(r.pendientes).toEqual({ atributo: 5, cuerpo: 0, ramaGratis: 1 });
  });

  it("no deja gastar más puntos de los que hay", () => {
    const r = repartir(atr, cuerpo, pend, { atributos: { FUE: 16 }, cuerpo: { salud: 2 } });
    expect(r.problemas).toHaveLength(2);
    expect(r.atributos).toEqual(atr);
    expect(r.pendientes).toEqual(pend);
  });

  it("no acepta números negativos ni atributos que no existen", () => {
    expect(repartir(atr, cuerpo, pend, { atributos: { FUE: -1 } }).problemas).toHaveLength(1);
    expect(repartir(atr, cuerpo, pend, { atributos: { XYZ: 1 } as never }).problemas).toHaveLength(1);
  });

  it("el cuerpo base no pasa de 20", () => {
    const r = repartir(atr, { ...cuerpo, salud: 20 }, pend, { cuerpo: { salud: 1 } });
    expect(r.problemas[0]).toMatch(/Salud no puede pasar de 20/);
  });

  it("sube la rama de clan de 1 a 2 con 2 mejoras y 1 especialidad", () => {
    const r = repartir(atr, cuerpo, pend, {
      nivelRama: { arbol: clan, pedido: { rama: 2, mejoras: [0, 3], mejorasEnTabla: 6, especialidad: "dos", especialidadesEnRama: ESP } },
    });
    expect(r.problemas).toEqual([]);
    expect(r.arbol!.ramas[0]).toEqual({ rama: 2, nivel: 2, mejoras: [0, 3] });
    expect(r.arbol!.especialidades).toEqual(["Dos"]);
    expect(r.pendientes.ramaGratis).toBe(0);
  });

  it("la especialidad es obligatoria, de esa rama y sin repetir", () => {
    const a: ArbolEstado = { ramas: [{ rama: 1, nivel: 2, mejoras: [0, 1] }], especialidades: ["Uno"] };
    const p = (especialidad: string | null) =>
      repartir(atr, cuerpo, pend, { nivelRama: { arbol: a, pedido: { rama: 1, mejoras: [2, 3], mejorasEnTabla: 6, especialidad, especialidadesEnRama: ESP } } }).problemas;
    expect(p(null)[0]).toMatch(/Elige 1 especialidad/);
    expect(p("Uno")[0]).toMatch(/no es una especialidad libre/);
    expect(p("De otra rama")[0]).toMatch(/no es una especialidad libre/);
    expect(p("Tres")).toEqual([]);
  });

  it("sin tope por nivel del PJ; nivel 3 es el máximo (Ivan, 23-12-2026)", () => {
    const tres: ArbolEstado = { ramas: [{ rama: 1, nivel: 3, mejoras: [0, 1, 2, 3] }], especialidades: ["Uno", "Dos"] };
    expect(repartir(atr, cuerpo, pend, { nivelRama: { arbol: tres, pedido: { rama: 1, mejoras: [], mejorasEnTabla: 6, especialidadesEnRama: ESP } } }).problemas[0]).toMatch(/ya está a nivel 3/);
  });

  it("pide 2 mejoras distintas que no tenga ya", () => {
    const a: ArbolEstado = { ramas: [{ rama: 1, nivel: 2, mejoras: [0, 1] }], especialidades: [] };
    const p = (mejoras: number[]) =>
      repartir(atr, cuerpo, pend, { nivelRama: { arbol: a, pedido: { rama: 1, mejoras, mejorasEnTabla: 6, especialidad: "Uno", especialidadesEnRama: ESP } } }).problemas;
    expect(p([2])).toHaveLength(1);
    expect(p([2, 2])).toHaveLength(1);
    expect(p([1, 2])).toEqual(["Ya tienes esa mejora"]);
    expect(p([2, 6])).toEqual(["Esa mejora no existe en la rama"]);
  });

  it("mejora suelta: 1 por nivel en una rama que ya tiene (Ivan, 8-12-2026)", () => {
    const p2 = { ...pend, mejoraSuelta: 1 };
    const a: ArbolEstado = { ramas: [{ rama: 1, nivel: 1, mejoras: [0, 1] }], especialidades: [] };
    const r = repartir(atr, cuerpo, p2, { mejoraSuelta: { arbol: a, rama: 1, mejora: 4, mejorasEnTabla: 6 } });
    expect(r.problemas).toEqual([]);
    expect(r.arbolMejora!.ramas[0]).toEqual({ rama: 1, nivel: 1, mejoras: [0, 1, 4] });
    expect(r.pendientes.mejoraSuelta).toBe(0);
    expect(repartir(atr, cuerpo, pend, { mejoraSuelta: { arbol: a, rama: 1, mejora: 4, mejorasEnTabla: 6 } }).problemas[0]).toMatch(/No tienes mejoras sueltas/);
    expect(repartir(atr, cuerpo, p2, { mejoraSuelta: { arbol: a, rama: 1, mejora: 0, mejorasEnTabla: 6 } }).problemas).toEqual(["Ya tienes esa mejora"]);
    expect(repartir(atr, cuerpo, p2, { mejoraSuelta: { arbol: a, rama: 3, mejora: 2, mejorasEnTabla: 6 } }).problemas[0]).toMatch(/ya tienes/);
  });

  it("una rama no pasa de 4 mejoras, contando las sueltas", () => {
    const p2 = { ...pend, mejoraSuelta: 1 };
    const sin: ArbolEstado = { ramas: [{ rama: 1, nivel: 1, mejoras: [] }], especialidades: [] };
    const r = repartir(atr, cuerpo, p2, {
      nivelRama: { arbol: sin, pedido: { rama: 1, mejoras: [3, 4], mejorasEnTabla: 6, especialidad: "Uno", especialidadesEnRama: ESP } },
      mejoraSuelta: { arbol: sin, rama: 1, mejora: 5, mejorasEnTabla: 6 },
    });
    expect(r.problemas).toEqual([]);
    expect(r.arbol!.ramas[0]).toEqual({ rama: 1, nivel: 2, mejoras: [3, 4, 5] });
    expect(r.arbol!.especialidades).toEqual(["Uno"]);
    // Con 3, al subir a nivel 3 solo cabe 1; con 4, ninguna suelta más.
    const subir = (mejoras: number[]) =>
      repartir(atr, cuerpo, p2, { nivelRama: { arbol: r.arbol!, pedido: { rama: 1, mejoras, mejorasEnTabla: 6, especialidad: "Dos", especialidadesEnRama: ESP } } });
    expect(subir([0, 1]).problemas[0]).toMatch(/Elige 1 mejora/);
    const llena = subir([0]);
    expect(llena.problemas).toEqual([]);
    expect(llena.arbol!.ramas[0]).toMatchObject({ nivel: 3, mejoras: [3, 4, 5, 0] });
    expect(repartir(atr, cuerpo, p2, { mejoraSuelta: { arbol: llena.arbol!, rama: 1, mejora: 1, mejorasEnTabla: 6 } }).problemas[0]).toMatch(/ya tiene 4 mejoras/);
  });

  it("solo sirve para una rama que ya tiene y si quedan niveles gratis", () => {
    const pedido = { rama: 3, mejoras: [0, 1], mejorasEnTabla: 6, especialidad: "Uno", especialidadesEnRama: ESP };
    expect(repartir(atr, cuerpo, pend, { nivelRama: { arbol: clan, pedido } }).problemas[0]).toMatch(/ya tienes/);
    expect(
      repartir(atr, cuerpo, { ...pend, ramaGratis: 0 }, { nivelRama: { arbol: clan, pedido: { ...pedido, rama: 2 } } }).problemas[0],
    ).toMatch(/No tienes niveles/);
  });

  it("especialidades que le faltan a una rama: solo las de academia que empezaron sin ella", () => {
    const a = (especialidades: string[]) => ({ especialidades });
    expect(especialidadesQueFaltan(a([]), ESP, 1)).toBe(0);
    expect(especialidadesQueFaltan(a([]), ESP, 2)).toBe(1);
    expect(especialidadesQueFaltan(a(["Uno"]), ESP, 2)).toBe(0);
    expect(especialidadesQueFaltan(a(["Uno", "De otra rama"]), ESP, 3)).toBe(1);
    expect(especialidadesQueFaltan(a(["Uno", "Dos"]), ESP, 3)).toBe(0);
  });

  it("lo que ya no cabe en ninguna rama no impide jugar", () => {
    const p = { atributo: 0, cuerpo: 0, ramaGratis: 1, mejoraSuelta: 1 };
    expect(quedaPorRepartir(p, [{ nivel: 3, mejoras: 4 }])).toBe(false);
    expect(quedaPorRepartir(p, [{ nivel: 3, mejoras: 4 }, { nivel: 1, mejoras: 0 }])).toBe(true);
    expect(quedaPorRepartir({ ...p, ramaGratis: 0 }, [{ nivel: 3, mejoras: 3 }])).toBe(true);
    expect(quedaPorRepartir({ ...p, atributo: 2 }, [{ nivel: 3, mejoras: 4 }])).toBe(true);
  });
});
