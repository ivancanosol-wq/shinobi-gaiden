import { describe, expect, it } from "vitest";
import { repartir, subirDesbloqueaEspecialidad, type ArbolEstado } from "./reparto.js";

const atr = { FUE: 10, DES: 5, CCK: 0, INT: 0 };
const cuerpo = { salud: 10, velocidad: 9, tenketsu: 9, sigilo: 9 };
// Normas 8.1: al subir al nivel 2, 15 de atributo, 1 de cuerpo y 1 nivel de rama gratis.
const pend = { atributo: 15, cuerpo: 1, ramaGratis: 1 };
const clan: ArbolEstado = { ramas: [{ rama: 2, nivel: 0, mejoras: [] }], especialidades: [] };

describe("reparto al subir de nivel (normas 6.2, 8.1 y 10)", () => {
  it("reparte atributos y cuerpo, y deja el resto pendiente", () => {
    const r = repartir(2, atr, cuerpo, pend, { atributos: { FUE: 5, INT: 5 }, cuerpo: { sigilo: 1 } });
    expect(r.problemas).toEqual([]);
    expect(r.atributos).toEqual({ FUE: 15, DES: 5, CCK: 0, INT: 5 });
    expect(r.cuerpo.sigilo).toBe(10);
    expect(r.pendientes).toEqual({ atributo: 5, cuerpo: 0, ramaGratis: 1 });
  });

  it("no deja gastar más puntos de los que hay", () => {
    const r = repartir(2, atr, cuerpo, pend, { atributos: { FUE: 16 }, cuerpo: { salud: 2 } });
    expect(r.problemas).toHaveLength(2);
    expect(r.atributos).toEqual(atr);
    expect(r.pendientes).toEqual(pend);
  });

  it("no acepta números negativos ni atributos que no existen", () => {
    expect(repartir(2, atr, cuerpo, pend, { atributos: { FUE: -1 } }).problemas).toHaveLength(1);
    expect(repartir(2, atr, cuerpo, pend, { atributos: { XYZ: 1 } as never }).problemas).toHaveLength(1);
  });

  it("el cuerpo base no pasa de 20", () => {
    const r = repartir(2, atr, { ...cuerpo, salud: 20 }, pend, { cuerpo: { salud: 1 } });
    expect(r.problemas[0]).toMatch(/Salud no puede pasar de 20/);
  });

  it("sube la rama de clan de 0 a 1 con 2 mejoras", () => {
    const r = repartir(2, atr, cuerpo, pend, {
      nivelRama: { arbol: clan, pedido: { rama: 2, mejoras: [0, 3], mejorasEnTabla: 6, especialidadesDisponibles: [] } },
    });
    expect(r.problemas).toEqual([]);
    expect(r.arbol!.ramas[0]).toEqual({ rama: 2, nivel: 1, mejoras: [0, 3] });
    expect(r.pendientes.ramaGratis).toBe(0);
  });

  it("respeta el tope de rama por nivel del PJ (nivel 1 hasta el nivel 4)", () => {
    const academia: ArbolEstado = { ramas: [{ rama: 1, nivel: 1, mejoras: [0, 1] }], especialidades: [] };
    const pedido = { rama: 1, mejoras: [2, 3], mejorasEnTabla: 6, especialidadesDisponibles: [] };
    expect(repartir(4, atr, cuerpo, pend, { nivelRama: { arbol: academia, pedido } }).problemas[0]).toMatch(/nivel 1/);
    expect(repartir(5, atr, cuerpo, pend, { nivelRama: { arbol: academia, pedido } }).problemas).toEqual([]);
  });

  it("pide 2 mejoras distintas que no tenga ya", () => {
    const a: ArbolEstado = { ramas: [{ rama: 1, nivel: 1, mejoras: [0, 1] }], especialidades: [] };
    const p = (mejoras: number[]) =>
      repartir(5, atr, cuerpo, pend, { nivelRama: { arbol: a, pedido: { rama: 1, mejoras, mejorasEnTabla: 6, especialidadesDisponibles: [] } } }).problemas;
    expect(p([2])).toHaveLength(1);
    expect(p([2, 2])).toHaveLength(1);
    expect(p([1, 2])).toEqual(["Ya tienes esa mejora"]);
    expect(p([2, 6])).toEqual(["Esa mejora no existe en la rama"]);
  });

  it("solo sirve para una rama que ya tiene y si quedan niveles gratis", () => {
    const pedido = { rama: 3, mejoras: [0, 1], mejorasEnTabla: 6, especialidadesDisponibles: [] };
    expect(repartir(2, atr, cuerpo, pend, { nivelRama: { arbol: clan, pedido } }).problemas[0]).toMatch(/ya tienes/);
    expect(
      repartir(2, atr, cuerpo, { ...pend, ramaGratis: 0 }, { nivelRama: { arbol: clan, pedido: { ...pedido, rama: 2 } } }).problemas[0],
    ).toMatch(/No tienes niveles/);
  });

  it("al llegar a 3 niveles en el árbol pide una especialidad de una rama activa", () => {
    const a: ArbolEstado = { ramas: [{ rama: 1, nivel: 2, mejoras: [0, 1, 2, 3] }], especialidades: [] };
    expect(subirDesbloqueaEspecialidad(a)).toBe(true);
    const base = { rama: 1, mejoras: [4, 5], mejorasEnTabla: 6, especialidadesDisponibles: ["Junbi", "Kagesō"] };
    expect(repartir(10, atr, cuerpo, pend, { nivelRama: { arbol: a, pedido: base } }).problemas[0]).toMatch(/especialidad/);
    expect(repartir(10, atr, cuerpo, pend, { nivelRama: { arbol: a, pedido: { ...base, especialidad: "Otra" } } }).problemas).toHaveLength(1);
    const r = repartir(10, atr, cuerpo, pend, { nivelRama: { arbol: a, pedido: { ...base, especialidad: "Junbi" } } });
    expect(r.problemas).toEqual([]);
    expect(r.arbol!.especialidades).toEqual(["Junbi"]);
  });

  it("no da especialidad si el nivel no la desbloquea", () => {
    const pedido = { rama: 2, mejoras: [0, 1], mejorasEnTabla: 6, especialidad: "Junbi", especialidadesDisponibles: ["Junbi"] };
    expect(repartir(2, atr, cuerpo, pend, { nivelRama: { arbol: clan, pedido } }).problemas[0]).toMatch(/no desbloquea/);
  });
});
