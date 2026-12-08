import { describe, expect, it } from "vitest";
import { especialidadesPermitidas, puedeAprenderEspecialidad, repartir, type ArbolEstado } from "./reparto.js";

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
      nivelRama: { arbol: clan, pedido: { rama: 2, mejoras: [0, 3], mejorasEnTabla: 6 } },
    });
    expect(r.problemas).toEqual([]);
    expect(r.arbol!.ramas[0]).toEqual({ rama: 2, nivel: 1, mejoras: [0, 3] });
    expect(r.pendientes.ramaGratis).toBe(0);
  });

  it("respeta el tope de rama por nivel del PJ (nivel 1 hasta el nivel 4)", () => {
    const academia: ArbolEstado = { ramas: [{ rama: 1, nivel: 1, mejoras: [0, 1] }], especialidades: [] };
    const pedido = { rama: 1, mejoras: [2, 3], mejorasEnTabla: 6 };
    expect(repartir(4, atr, cuerpo, pend, { nivelRama: { arbol: academia, pedido } }).problemas[0]).toMatch(/nivel 1/);
    expect(repartir(5, atr, cuerpo, pend, { nivelRama: { arbol: academia, pedido } }).problemas).toEqual([]);
  });

  it("pide 2 mejoras distintas que no tenga ya", () => {
    const a: ArbolEstado = { ramas: [{ rama: 1, nivel: 1, mejoras: [0, 1] }], especialidades: [] };
    const p = (mejoras: number[]) =>
      repartir(5, atr, cuerpo, pend, { nivelRama: { arbol: a, pedido: { rama: 1, mejoras, mejorasEnTabla: 6 } } }).problemas;
    expect(p([2])).toHaveLength(1);
    expect(p([2, 2])).toHaveLength(1);
    expect(p([1, 2])).toEqual(["Ya tienes esa mejora"]);
    expect(p([2, 6])).toEqual(["Esa mejora no existe en la rama"]);
  });

  it("mejora suelta: 1 por nivel en una rama que ya tiene (Ivan, 8-12-2026)", () => {
    const p2 = { ...pend, mejoraSuelta: 1 };
    const a: ArbolEstado = { ramas: [{ rama: 1, nivel: 1, mejoras: [0, 1] }], especialidades: [] };
    const r = repartir(2, atr, cuerpo, p2, { mejoraSuelta: { arbol: a, rama: 1, mejora: 4, mejorasEnTabla: 6 } });
    expect(r.problemas).toEqual([]);
    expect(r.arbolMejora!.ramas[0]).toEqual({ rama: 1, nivel: 1, mejoras: [0, 1, 4] });
    expect(r.pendientes.mejoraSuelta).toBe(0);
    expect(repartir(2, atr, cuerpo, pend, { mejoraSuelta: { arbol: a, rama: 1, mejora: 4, mejorasEnTabla: 6 } }).problemas[0]).toMatch(/No tienes mejoras sueltas/);
    expect(repartir(2, atr, cuerpo, p2, { mejoraSuelta: { arbol: a, rama: 1, mejora: 0, mejorasEnTabla: 6 } }).problemas).toEqual(["Ya tienes esa mejora"]);
    expect(repartir(2, atr, cuerpo, p2, { mejoraSuelta: { arbol: a, rama: 3, mejora: 2, mejorasEnTabla: 6 } }).problemas[0]).toMatch(/ya tienes/);
  });

  it("nivel de rama y mejora suelta en el mismo árbol; con pocas libres se eligen las que quedan", () => {
    const p2 = { ...pend, mejoraSuelta: 1 };
    const a: ArbolEstado = { ramas: [{ rama: 1, nivel: 1, mejoras: [0, 1, 2] }], especialidades: [] };
    const r = repartir(5, atr, cuerpo, p2, {
      nivelRama: { arbol: a, pedido: { rama: 1, mejoras: [3, 4], mejorasEnTabla: 6 } },
      mejoraSuelta: { arbol: a, rama: 1, mejora: 5, mejorasEnTabla: 6 },
    });
    expect(r.problemas).toEqual([]);
    expect(r.arbol!.ramas[0]).toEqual({ rama: 1, nivel: 2, mejoras: [0, 1, 2, 3, 4, 5] });
    const cinco: ArbolEstado = { ramas: [{ rama: 1, nivel: 2, mejoras: [0, 1, 2, 3, 4] }], especialidades: [] };
    const subir = (mejoras: number[]) =>
      repartir(10, atr, cuerpo, pend, { nivelRama: { arbol: cinco, pedido: { rama: 1, mejoras, mejorasEnTabla: 6 } } });
    expect(subir([5]).problemas).toEqual([]);
    expect(subir([5]).arbol!.ramas[0]!.nivel).toBe(3);
  });

  it("solo sirve para una rama que ya tiene y si quedan niveles gratis", () => {
    const pedido = { rama: 3, mejoras: [0, 1], mejorasEnTabla: 6 };
    expect(repartir(2, atr, cuerpo, pend, { nivelRama: { arbol: clan, pedido } }).problemas[0]).toMatch(/ya tienes/);
    expect(
      repartir(2, atr, cuerpo, { ...pend, ramaGratis: 0 }, { nivelRama: { arbol: clan, pedido: { ...pedido, rama: 2 } } }).problemas[0],
    ).toMatch(/No tienes niveles/);
  });

  it("subir a 3 niveles desbloquea una especialidad, pero no la da: se aprende en misión de aprendizaje (Ivan, 8-12-2026)", () => {
    const a: ArbolEstado = { ramas: [{ rama: 1, nivel: 2, mejoras: [0, 1, 2, 3] }], especialidades: [] };
    expect(puedeAprenderEspecialidad(a, 10)).toBe(false);
    const r = repartir(10, atr, cuerpo, pend, { nivelRama: { arbol: a, pedido: { rama: 1, mejoras: [4, 5], mejorasEnTabla: 6 } } });
    expect(r.problemas).toEqual([]);
    expect(r.arbol!.especialidades).toEqual([]);
    expect(puedeAprenderEspecialidad(r.arbol!, 10)).toBe(true);
  });

  it("la especialidad regalada al crear es un extra que respeta los topes (Ivan, 8-12-2026)", () => {
    const regalo = (niveles: number[], especialidades: string[]): ArbolEstado => ({
      ramas: niveles.map((nivel, i) => ({ rama: i + 1, nivel, mejoras: [] })),
      especialidades,
      regaladas: 1,
    });
    // Recién creada: rama a nivel 1 y la regalada; nada más que aprender.
    expect(especialidadesPermitidas(regalo([1], ["Uke Nagashi"]), 1)).toBe(1);
    expect(puedeAprenderEspecialidad(regalo([1], ["Uke Nagashi"]), 1)).toBe(false);
    // A 3 niveles se desbloquea otra, pero hasta nivel 4 el tope es 1 por árbol: espera al nivel 5.
    expect(puedeAprenderEspecialidad(regalo([1, 1, 1], ["Uke Nagashi"]), 4)).toBe(false);
    expect(puedeAprenderEspecialidad(regalo([1, 1, 1], ["Uke Nagashi"]), 5)).toBe(true);
    // A 6 niveles, la tercera (con nivel 10 o más); nunca más de 3.
    expect(puedeAprenderEspecialidad(regalo([3, 3], ["A", "B"]), 10)).toBe(true);
    expect(puedeAprenderEspecialidad(regalo([3, 3, 3], ["A", "B", "C"]), 20)).toBe(false);
    // Sin regalo, como siempre: a 3 niveles, una.
    expect(puedeAprenderEspecialidad({ ramas: [{ rama: 1, nivel: 1, mejoras: [] }, { rama: 2, nivel: 1, mejoras: [] }, { rama: 3, nivel: 1, mejoras: [] }], especialidades: [] }, 4)).toBe(true);
  });
});
