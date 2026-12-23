import { describe, expect, it } from "vitest";

import { calcularEfecto, calcularFormula, dañoOResistencia, efectoDeVariante, efectosDe, variantesDe, costeConPasivas, usoDeTecnica, descuentoYinYang, leerCosteTecnica, leerDatosTecnica, type ArbolPasivas } from "./pasivas.js";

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

  it("YANG101B: 1 menos, más 1 por cada nivel adquirido después del primero del árbol, hasta 10", () => {
    expect(descuentoYinYang([{ nivel: 1 }])).toBe(1);
    // Hokage de personajes-del-mundo.md: Yang rama 1 a nivel 3.
    expect(descuentoYinYang([{ nivel: 3 }])).toBe(3);
    expect(descuentoYinYang([{ nivel: 3 }, { nivel: 3 }])).toBe(6);
    expect(descuentoYinYang([{ nivel: 3 }, { nivel: 3 }, { nivel: 3 }])).toBe(9);
  });

  const conYang: ArbolPasivas[] = [
    { nombre: "Taijutsu", documento: "tecnicas-academia", ramas: [{ nivel: 2 }] },
    { nombre: "Yang", documento: "elemento-yang", ramas: [{ nivel: 3 }] },
  ];
  const seijun = leerDatosTecnica("Yang · Nivel cero · 15 de Chakra, 5 de Chakra por Turno · YANG001R")!;

  it("rebaja las técnicas Yang al activar y al mantener", () => {
    expect(costeConPasivas(seijun, "activar", conYang)).toEqual({
      chakra: 12,
      sinPasivas: 15,
      pasivas: [{ nombre: "Yang (YANG101B)", descuento: 3 }],
    });
    expect(costeConPasivas(seijun, "mantener", conYang)).toMatchObject({ chakra: 2 });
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
    expect(costeConPasivas(yin, "activar", [{ nombre: "Yin", ramas: [{ nivel: 2 }] }])).toMatchObject({ chakra: 38 });
  });

  it("suma el extra antes de rebajar y avisa si no hay coste", () => {
    expect(costeConPasivas(seijun, "activar", conYang, 15)).toMatchObject({ chakra: 27, sinPasivas: 30 });
    // Ataque Arrojadizo, Resistencia Física…: sin coste es gratis, no un error.
    expect(costeConPasivas({ naturaleza: "Bukijutsu", coste: leerCosteTecnica("Sin coste indicado") }, "activar", [])).toMatchObject({ chakra: 0 });
    expect(costeConPasivas({ naturaleza: "Bukijutsu", coste: leerCosteTecnica("Sin coste indicado") }, "mantener", [])).toHaveProperty("motivo");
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

describe("usar una técnica con mejoras (normas 13.3)", () => {
  const atr = { FUE: 30, DES: 10, CCK: 80, INT: 30 }; // MCCK 4, MINT 2
  const seijun = {
    datos: leerDatosTecnica("Yang · Nivel cero · 15 de Chakra, 5 de Chakra por Turno · YANG001R")!,
    efecto: "[MCCKx1] de Curación",
  };
  const m = (indice: number, nombre: string, nivel: string, coste: string, efecto: string) => ({ indice, nombre, nivel, coste, efecto });
  const mejoras = [m(0, "[MCCKx1] Curación", "CERO", "15 de Chakra", "[MCCKx1] de Curación"), m(3, "[MINTx1] Curación", "1", "15 de Chakra", "[MINTx1] de Curación")];

  it("suma coste, nivel y efectos de las mejoras, y aplica la pasiva Yang", () => {
    const r = usoDeTecnica(seijun, mejoras, "activar", atr, [{ nombre: "Yang", ramas: [{ nivel: 2 }] }]);
    expect(r).toMatchObject({ chakra: 43, sinPasivas: 45, nivel: 1 });
    expect((r as { efectos: unknown[] }).efectos).toEqual([{ valor: 10, tipo: "de Curación" }]);
  });

  it("«N de Chakra por turno» sin más: al lanzarla se paga el primer turno", () => {
    const datos = { naturaleza: "Yin", coste: leerCosteTecnica("55 de Chakra por turno") };
    expect(costeConPasivas(datos, "activar", [])).toMatchObject({ chakra: 55 });
    expect(costeConPasivas(datos, "mantener", [])).toMatchObject({ chakra: 55 });
  });
  it("al mantener cobra solo el coste por turno", () => {
    expect(usoDeTecnica(seijun, mejoras, "mantener", atr)).toMatchObject({ chakra: 5 });
  });

  it("«por Nivel del Jutsu» se multiplica por el nivel", () => {
    const tetsu = {
      datos: leerDatosTecnica("Yang · Nivel cero · 30 de Chakra, 20 de Chakra por Turno · YANG002R")!,
      efecto: "[MCCKx1] de Resistencia - [+1] de Daño por Nivel del Jutsu",
    };
    const r = usoDeTecnica(tetsu, [m(2, "x", "2", "25 de Chakra", "[MCCKx4] de Resistencia")], "activar", atr);
    expect(r).toMatchObject({ chakra: 55, nivel: 2 });
    expect((r as { efectos: unknown[] }).efectos).toEqual([
      { valor: 20, tipo: "de Resistencia" },
      { valor: 2, tipo: "de Daño" },
    ]);
  });

  it("no deja pasar de nivel 5", () => {
    const tres = [m(0, "a", "2", "10 de Chakra", ""), m(1, "b", "2", "10 de Chakra", ""), m(2, "c", "2", "10 de Chakra", "")];
    expect(usoDeTecnica(seijun, tres, "activar", atr)).toHaveProperty("motivo");
  });

  it("respeta el tope de nivel de técnica del usuario (normas 10)", () => {
    const dos = [m(0, "a", "2", "10 de Chakra", ""), m(1, "b", "1", "10 de Chakra", "")];
    expect(usoDeTecnica(seijun, dos, "activar", atr, [], 0, 2)).toHaveProperty("motivo");
    expect(usoDeTecnica(seijun, dos, "activar", atr, [], 0, 3)).toMatchObject({ nivel: 3 });
  });
});

describe("patrones de daño escrito de otra forma (Ivan, 13-12-2026)", async () => {
  const { efectosDe } = await import("./pasivas.js");
  const atr = { FUE: 10, DES: 10, CCK: 10, INT: 10 };
  it("etiqueta, repartido, en área y por golpe se leen como Daño", () => {
    expect(efectosDe("[CCKx1] de Daño (Perforante)", atr, 1)).toEqual([{ valor: 10, tipo: "de Daño" }]);
    expect(efectosDe("[CCKx1] de Daño repartido entre las esferas - [MDESx1] de Rango", atr, 1)[0]).toEqual({ valor: 10, tipo: "de Daño" });
    expect(efectosDe("[CCKx1] de Daño en área", atr, 1)).toEqual([{ valor: 10, tipo: "de Daño" }]);
    expect(efectosDe("[CCKx1] de Daño (por golpe)", atr, 1)).toEqual([{ valor: 10, tipo: "de Daño" }]);
  });
  it("Daño y otro efecto con número se separa", () => {
    expect(efectosDe("[CCKx1] de Daño y 1 de Sangrado (Hikaku)", atr, 1)).toEqual([{ valor: 10, tipo: "de Daño" }, { valor: 1, tipo: "de Sangrado" }]);
  });
  it("lo que son variantes o condiciones queda para Claude", () => {
    expect(efectosDe("[MDESx1] de Daño (Pequeño) - [MDESx2] de Daño (Mediano)", atr, 1).map((e) => e.tipo)).toEqual(["de Daño (Pequeño)", "de Daño (Mediano)"]);
    expect(efectosDe("[CCKx1] de Daño (si choca)", atr, 1)[0]!.tipo).toBe("de Daño (si choca)");
    expect(efectosDe("[CCK/2] de Daño y [MCCKx1] de Daño por Turno (Tsuyoi Doku) - [MDESx2] de Reducción de Velocidad (Shinkei Doku)", atr, 1).some((e) => /Tsuyoi/.test(e.tipo))).toBe(true);
    expect(efectosDe("[CCKx1] de Daño y 5 de Salud Curada por charco o enemigo", atr, 1)).toHaveLength(1);
  });
  it("variantes: Claude dice cuál y el motor toma solo su grupo", async () => {
    const { variantesDe, efectoDeVariante } = await import("./pasivas.js");
    const e = "[MDESx3] de Fuerza y Resistencia - [MCCKx2] de Daño (Musoku Ryu) - [CCKx2] de Daño - [MCCKx10] de Radio (Ryūseigun)";
    expect(variantesDe(e)).toEqual(["Musoku Ryu", "Ryūseigun"]);
    expect(efectoDeVariante(e, "ryuseigun")).toBe("[CCKx2] de Daño - [MCCKx10] de Radio");
    expect(efectoDeVariante(e, "Otra")).toHaveProperty("motivo");
    expect(variantesDe("[CCKx1] de Daño (si choca)")).toEqual([]);
  });
  it("Jigokuzuki (YOTS303E): cada dedo con su daño, sus efectos y su coste", async () => {
    const { variantesDe, efectoDeVariante, costeDeVariante } = await import("./pasivas.js");
    const e = "[CCKx1] de Daño (Yonhon Nukite) - [CCKx1,33] de Daño - [MCCKx2] de Daño a Defensas (Sanbon Nukite) - [CCKx1,66] de Daño - Lesión grave (Nibon Nukite) - [CCKx2] de Daño - [MCCKx2] de Daño a Defensas (Ippon Nukite) - [CCKx2] de Daño - Desarme (Busō Kaijo)";
    const v = variantesDe(e);
    expect(v).toEqual(["Yonhon Nukite", "Sanbon Nukite", "Nibon Nukite", "Ippon Nukite", "Busō Kaijo"]);
    expect(efectoDeVariante(e, "Nibon Nukite")).toBe("[CCKx1,66] de Daño - Lesión grave");
    const coste = "60 / 75 / 95 / 115 de Chakra (Jigokuzuki) · 120 de Chakra (Busō Kaijo)";
    expect(v.map((x) => costeDeVariante(coste, v, x))).toEqual([60, 75, 95, 115, 120]);
    expect(costeDeVariante("20 de Chakra", v, "Yonhon Nukite")).toBeNull();
  });
});

describe("patrón 6: «Reducción de A o B» se elige como una variante", () => {
  it("cada estadística es una variante y lo demás sigue siendo de todas", () => {
    const e = "[MCCKx1] de Rango - [MCCKx1] de Reducción de Fuerza o Destreza";
    expect(variantesDe(e)).toEqual(["Fuerza", "Destreza"]);
    expect(efectoDeVariante(e, "destreza")).toBe("[MCCKx1] de Reducción de Destreza - [MCCKx1] de Rango");
    expect(efectoDeVariante(e, "Fuerza")).toBe("[MCCKx1] de Reducción de Fuerza - [MCCKx1] de Rango");
    expect(efectoDeVariante(e, "Velocidad")).toHaveProperty("motivo");
  });
  it("«Sangrado o Lesión» también; «Salud o Velocidad» sigue quedando para Claude", () => {
    const e = "[CCK/2] de Resistencia - [MDESx1] de Sangrado o Lesión al Atacante Cuerpo a Cuerpo";
    expect(variantesDe(e)).toEqual(["Sangrado", "Lesión"]);
    expect(efectoDeVariante(e, "Lesión")).toBe("[MDESx1] de Lesión al Atacante Cuerpo a Cuerpo - [CCK/2] de Resistencia");
    expect(variantesDe("[1] de Salud o Velocidad")).toEqual([]);
  });
});

describe("patrones 15 y 16: modos como variantes y «Daño o Resistencia»", () => {
  const atr = { FUE: 20, DES: 30, CCK: 40, INT: 30 };
  it("«en modo Sotoro / Santoro» son variantes y «Velocidad y Sangrado» va a los dos", () => {
    const inu = "[MDESx2] de Velocidad y Sangrado en modo Sotoro - [MDESx3] de Velocidad y Sangrado en modo Santoro";
    expect(variantesDe(inu)).toEqual(["Sotoro", "Santoro"]);
    expect(efectosDe(efectoDeVariante(inu, "Santoro") as string, atr, 1)).toEqual([
      { valor: 6, tipo: "de Velocidad" },
      { valor: 6, tipo: "de Sangrado" },
    ]);
  });
  it("a la técnica que daña, Daño; a la que defiende, Resistencia; sin ninguno, se deja", () => {
    expect(dañoOResistencia([{ valor: 20, tipo: "de Daño" }, { valor: 4, tipo: "de Daño/Resistencia" }])).toEqual([{ valor: 24, tipo: "de Daño" }]);
    expect(dañoOResistencia([{ valor: 20, tipo: "de Resistencia" }, { valor: 4, tipo: "de Daño o Resistencia" }])).toEqual([{ valor: 24, tipo: "de Resistencia" }]);
    expect(dañoOResistencia([{ valor: 4, tipo: "de Daño y Resistencia" }])).toEqual([{ valor: 4, tipo: "de Daño" }, { valor: 4, tipo: "de Resistencia" }]);
    expect(dañoOResistencia([{ valor: 4, tipo: "de Resistencia/Daño" }])).toEqual([{ valor: 4, tipo: "de Resistencia/Daño" }]);
  });
});
