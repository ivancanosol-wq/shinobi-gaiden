import { describe, expect, it } from "vitest";

import { calcularEfecto, calcularFormula, costeConPasivas, descuentoYinYang, leerCosteTecnica, leerDatosTecnica, type ArbolPasivas } from "./pasivas.js";

describe("coste de las técnicas (elemento-yang.md, elemento-yin.md)", () => {
  it("lee los formatos de coste de los documentos", () => {
    expect(leerCosteTecnica("15 de Chakra, 5 de Chakra por Turno")).toMatchObject({ activacion: 15, porTurno: 5 });
    expect(leerCosteTecnica("40 de Chakra | 30 de Chakra por Turno")).toMatchObject({ activacion: 40, porTurno: 30 });
    expect(leerCosteTecnica("30 de Chakra y 20 por turno")).toMatchObject({ activacion: 30, porTurno: 20 });
    expect(leerCosteTecnica("20 de Chakra")).toMatchObject({ activacion: 20, porTurno: null });
    expect(leerCosteTecnica("10 de Chakra por Turno")).toMatchObject({ activacion: null, porTurno: 10 });
    expect(leerCosteTecnica("Sin coste indicado")).toMatchObject({ activacion: null, porTurno: null });
    expect(leerCosteTecnica("5 de Chakra por clon")).toMatchObject({ activacion: null, porTurno: null });
  });

  it("lee el paréntesis completo de una técnica", () => {
    const d = leerDatosTecnica("Yang · Nivel cero · 15 de Chakra, 5 de Chakra por Turno · YANG001R")!;
    expect(d).toMatchObject({ naturaleza: "Yang", nivel: "Nivel cero", id: "YANG001R" });
    expect(d.coste).toMatchObject({ activacion: 15, porTurno: 5 });
  });

  it("YANG101B: 1 menos, más 1 por nivel de rama, hasta 10", () => {
    expect(descuentoYinYang([{ nivel: 0 }])).toBe(1);
    // Hokage de personajes-del-mundo.md: Yang rama 1 a nivel 3.
    expect(descuentoYinYang([{ nivel: 3 }])).toBe(4);
    expect(descuentoYinYang([{ nivel: 3 }, { nivel: 3 }])).toBe(7);
    expect(descuentoYinYang([{ nivel: 4 }, { nivel: 4 }, { nivel: 4 }])).toBe(10);
  });

  const conYang: ArbolPasivas[] = [
    { nombre: "Taijutsu", documento: "tecnicas-academia", ramas: [{ nivel: 2 }] },
    { nombre: "Yang", documento: "elemento-yang", ramas: [{ nivel: 3 }] },
  ];
  const seijun = leerDatosTecnica("Yang · Nivel cero · 15 de Chakra, 5 de Chakra por Turno · YANG001R")!;

  it("rebaja las técnicas Yang al activar y al mantener", () => {
    expect(costeConPasivas(seijun, "activar", conYang)).toEqual({
      chakra: 11,
      sinPasivas: 15,
      pasivas: [{ nombre: "Yang (YANG101B)", descuento: 4 }],
    });
    expect(costeConPasivas(seijun, "mantener", conYang)).toMatchObject({ chakra: 1 });
  });

  it("vale también para técnicas Yang de otros árboles y nunca baja de 0", () => {
    const deClan = { naturaleza: "Yang", coste: leerCosteTecnica("3 de Chakra") };
    expect(costeConPasivas(deClan, "activar", conYang)).toMatchObject({ chakra: 0 });
  });

  it("sin el árbol Yang, o si la técnica no es Yang, no hay rebaja", () => {
    expect(costeConPasivas(seijun, "activar", conYang.slice(0, 1))).toMatchObject({ chakra: 15, pasivas: [] });
    const katon = { naturaleza: "Katon", coste: leerCosteTecnica("40 de Chakra") };
    expect(costeConPasivas(katon, "activar", conYang)).toMatchObject({ chakra: 40, pasivas: [] });
  });

  it("Yin funciona igual con su árbol", () => {
    const yin = { naturaleza: "Yin", coste: leerCosteTecnica("40 de Chakra") };
    expect(costeConPasivas(yin, "activar", [{ nombre: "Yin", ramas: [{ nivel: 1 }] }])).toMatchObject({ chakra: 38 });
  });

  it("suma el extra antes de rebajar y avisa si no hay coste", () => {
    expect(costeConPasivas(seijun, "activar", conYang, 15)).toMatchObject({ chakra: 26, sinPasivas: 30 });
    const sinCoste = { naturaleza: "Especialidad", coste: leerCosteTecnica("Sin coste indicado") };
    expect(costeConPasivas(sinCoste, "activar", conYang)).toHaveProperty("motivo");
    expect(costeConPasivas({ naturaleza: "Katon", coste: leerCosteTecnica("40 de Chakra") }, "mantener", [])).toHaveProperty("motivo");
  });
});

describe("fórmulas de los efectos (normas 6.1)", () => {
  // FUE 30 (M2), DES 55 (M3), CCK 80 (M4), INT 10 (M1)
  const atr = { FUE: 30, DES: 55, CCK: 80, INT: 10 };
  it("calcula los formatos de los documentos", () => {
    expect(calcularFormula("MCCKx1", atr)).toBe(4);
    expect(calcularFormula("MDESx5", atr)).toBe(15);
    expect(calcularFormula("CCK/2", atr)).toBe(40);
    expect(calcularFormula("CCKx1,5", atr)).toBe(120);
    expect(calcularFormula("MINT-10", atr)).toBe(-9);
    expect(calcularFormula("10-MCCK", atr)).toBe(6);
    expect(calcularFormula("MINT", atr)).toBe(1);
    expect(calcularFormula("2", atr)).toBe(2);
    expect(calcularFormula("Dōjutsu", atr)).toBeNull();
  });
  it("cambia las fórmulas de un efecto por números", () => {
    expect(calcularEfecto("[MFUEx1] de Velocidad - [MFUEx1] de Daño", atr)).toBe("2 de Velocidad - 2 de Daño");
    expect(calcularEfecto("[1] de Tenketsu por [II]", atr)).toBe("1 de Tenketsu por [II]");
  });
});
