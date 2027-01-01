import { describe, expect, it } from "vitest";

import { usoDeArmas, usosDe, type ObjetoEnUso } from "./armas.js";

// FUE 50 → Modificador 3 (sección 6); DES 25 → 2.
const atr = { FUE: 50, DES: 25, CCK: 10, INT: 10 };
const kunai: ObjetoEnUso = { nombre: "Kunai", uso: "Empuñar y arrojar", categoria: "arrojadizas", tamano: 1, efectos: ["[MDESx2] de Sangrado", "[MFUEx1] de Lesión", "[MFUEx1] de Lesión (Solo Ataque Empuñado)"] };
const katana: ObjetoEnUso = { nombre: "Katana", categoria: "empunadas", tamano: 2, efectos: ["[MFUEx1] de Sangrado", "[MDESx2] de Sangrado", "[MDESx2] de Lesión"] };
const senbon: ObjetoEnUso = { nombre: "Senbon", categoria: "arrojadizas", tamano: 1, efectos: ["[MDESx1] de Sigilo", "[MDESx1] de Lesión", "Solo Arrojadizas"] };
const sello: ObjetoEnUso = { nombre: "Sello explosivo", categoria: "herramientas", tamano: 1, efectos: ["[CCKx0,75] de Daño", "[MCCKx1] de Lesión", "[MCCKx1] de Radio"] };

describe("armas y herramientas en una ofensiva (Bukijutsu)", () => {
  it("empuñar: daño por tamaño, efectos del arma y sin gastar munición", () => {
    const r = usoDeArmas("BUKI001R", [katana], atr, 1, false);
    if ("motivo" in r) throw new Error(r.motivo);
    expect(r.efectos.find((e) => e.tipo === "de Daño")).toBeTruthy();
    expect(r.efectos.some((e) => e.tipo === "de Sangrado")).toBe(true);
    expect(r.gasto).toEqual([]);
  });
  it("el efecto «Solo Ataque Empuñado» solo cuenta empuñando", () => {
    const emp = usoDeArmas("BUKI001R", [kunai], atr, 1, false);
    const arr = usoDeArmas("BUKI002R", [kunai], atr, 1, false);
    if ("motivo" in emp || "motivo" in arr) throw new Error();
    expect(emp.efectos.filter((e) => e.tipo === "de Lesión")).toHaveLength(2);
    expect(arr.efectos.filter((e) => e.tipo === "de Lesión")).toHaveLength(1);
    expect(arr.gasto).toEqual([{ nombre: "Kunai", cantidad: 1 }]);
  });
  it("límites por Valor de Tamaño, armas que no se empuñan y lanzar varias sube el nivel sin mejoras", () => {
    expect(usoDeArmas("BUKI001R", [katana, katana], atr, 1, false)).toHaveProperty("motivo"); // 4 > 3
    expect(usoDeArmas("BUKI001R", [senbon], atr, 1, false)).toHaveProperty("motivo");
    expect(usoDeArmas("BUKI002R", [katana], atr, 1, false)).toHaveProperty("motivo");
    expect(usoDeArmas("BUKI002R", [kunai, kunai, kunai], atr, 1, false)).toHaveProperty("motivo"); // 3 > 2
    expect(usoDeArmas("BUKI002R", [kunai, kunai], atr, 1, true)).toHaveProperty("motivo");
    const r = usoDeArmas("BUKI002R", [kunai, kunai], atr, 1, false);
    if ("motivo" in r) throw new Error(r.motivo);
    expect(r.nivelExtra).toBe(1);
    expect(r.gasto).toEqual([{ nombre: "Kunai", cantidad: 2 }]);
  });
  it("cada arma, a su uso: un kunai se empuña o se arroja; un shuriken solo se arroja (Ivan, 17-12-2026)", () => {
    const f = (objetos: ObjetoEnUso[], t: string, esp: string[] = [], a = atr) => usoDeArmas(t, objetos, a, 1, false, esp);
    const shuriken: ObjetoEnUso = { nombre: "Shuriken", uso: "Arrojar", categoria: "arrojadizas", tamano: 1, efectos: ["[MDESx1] de Sangrado"] };
    const hoz: ObjetoEnUso = { nombre: "Hoz", uso: "Empuñar", categoria: "empunadas", tamano: 1, efectos: ["[MDESx2] de Sangrado"] };
    const nudillera: ObjetoEnUso = { nombre: "Nudillera Kunai", uso: "Taijutsu", categoria: "empunadas", tamano: 1, efectos: [] };
    const arco: ObjetoEnUso = { nombre: "Arco y Flechas", uso: "Disparar flechas (empuñar o arrojar)", categoria: "empunadas", tamano: 2, efectos: ["[MDESx5] de Rango", "[MFUEx1] de Lesión"] };
    const granada: ObjetoEnUso = { nombre: "Kunai Granada", uso: "Arrojar (empuñar solo con un enlace)", categoria: "arrojadizas", tamano: 3, efectos: [] };
    expect(f([kunai], "BUKI001R")).toMatchObject({ modo: "empuñada" });
    expect(f([kunai], "BUKI002R")).toMatchObject({ modo: "arrojadiza" });
    expect(f([shuriken], "BUKI001R")).toEqual({ motivo: "Shuriken no se puede empuñar (objetos.md: Arrojar)." });
    expect(f([shuriken], "BUKI002R")).toMatchObject({ modo: "arrojadiza" });
    expect(f([shuriken], "TAIJ001R")).toMatchObject({ modo: "arrojadiza" });
    expect(f([nudillera], "BUKI001R")).toHaveProperty("motivo");
    // Solo se arrojan las arrojadizas y las flechas (Ivan, 25-12-2026); los Sarutobi, sus nudilleras, que se gastan.
    expect(f([nudillera], "BUKI002R")).toHaveProperty("motivo");
    expect(usoDeArmas("BUKI002R", [nudillera], atr, 1, false, [], false, { sarutobi: true })).toMatchObject({ modo: "arrojadiza", gasto: [{ nombre: "Nudillera Kunai", cantidad: 1 }] });
    expect(f([hoz], "BUKI002R")).toMatchObject({ motivo: expect.stringContaining("no se arroja") });
    expect(f([hoz, hoz], "BUKI001R")).toMatchObject({ modo: "empuñada" });
    // Dos flechas: chicas, se gastan, y el alcance del arco una sola vez.
    const flechas = f([arco, arco], "BUKI002R");
    if ("motivo" in flechas) throw new Error(flechas.motivo);
    expect(flechas.gasto).toEqual([{ nombre: "Arco y Flechas", cantidad: 2 }]);
    expect(flechas.efectos.filter((e) => e.tipo === "de Rango")).toHaveLength(1);
    expect(flechas.efectos.filter((e) => e.tipo === "de Lesión")).toHaveLength(2);
    expect(usosDe(granada)).toMatchObject({ empunar: true, arrojar: true, taijutsu: false, canalizar: true });
    // Especialidades de Bukijutsu que cambian el límite.
    expect(f([kunai, kunai, kunai, kunai], "BUKI002R", ["BUKI201E"])).toMatchObject({ nivelExtra: 3 }); // pequeñas, la mitad
    expect(f([granada], "BUKI002R", ["BUKI203E"], { ...atr, FUE: 75 })).toMatchObject({ modo: "arrojadiza" });
    expect(f([granada], "BUKI002R", ["BUKI203E"])).toHaveProperty("motivo"); // 50 de Fuerza: hacen falta 75
    // Shuriken Kage Bunshin solo copia shurikens (Ivan, 22-12-2026).
    expect(f([shuriken, shuriken], "BUKI201E", ["BUKI201E"])).toMatchObject({ modo: "arrojadiza" });
    expect(f([kunai], "BUKI201E", ["BUKI201E"])).toHaveProperty("motivo");
    expect(f([shuriken, sello], "BUKI201E", ["BUKI201E"])).not.toHaveProperty("motivo");
    expect(f([katana], "BUKI101E")).toMatchObject({ modo: "empuñada" });
    expect(f([sello], "BUKI003R")).not.toHaveProperty("modo");
  });
  it("herramientas unidas: suman sus efectos y gastan munición", () => {
    const r = usoDeArmas("BUKI002R", [kunai, sello], atr, 1, false);
    if ("motivo" in r) throw new Error(r.motivo);
    expect(r.efectos.some((e) => e.tipo === "de Radio")).toBe(true);
    expect(r.gasto).toContainEqual({ nombre: "Sello explosivo", cantidad: 1 });
    expect(r.nivelExtra).toBe(0);
  });
  it("el alcance del arma empuñada alarga el golpe, y Ryūha aplica un solo efecto (Ivan, 25-12-2026)", () => {
    const bo: ObjetoEnUso = { nombre: "Bō", uso: "Empuñar", categoria: "empunadas", tamano: 2, efectos: ["[MDESx1] de Rango", "[MFUEx2] de Lesión"] };
    const golpe = usoDeArmas("BUKI001R", [bo], atr, 1, false);
    if ("motivo" in golpe) throw new Error(golpe.motivo);
    expect(golpe.alcance).toBe(2);
    expect(golpe.efectos.some((e) => e.tipo === "de Rango")).toBe(false);
    const area = usoDeArmas("BUKI102E", [katana], atr, 1, false, [], false, { efecto: "Lesión" });
    if ("motivo" in area) throw new Error(area.motivo);
    expect(area.efectos.filter((e) => /Sangrado|Lesión/.test(e.tipo))).toEqual([{ valor: 4, tipo: "de Lesión" }]);
  });
  it("un sello explosivo no se lanza suelto: va unido a un arma o se coloca (Ivan, 25-12-2026)", () => {
    const hilo: ObjetoEnUso = { nombre: "Hilo metálico", categoria: "herramientas", tamano: 1, efectos: ["[MDESx5] de Rango"] };
    const humo: ObjetoEnUso = { nombre: "Bomba de humo", categoria: "herramientas", tamano: 1, efectos: ["[MDESx2] de Radio"] };
    const f = (objetos: ObjetoEnUso[], t: string) => usoDeArmas(t, objetos, atr, 1, false);
    for (const t of ["BUKI002R", "BUKI201E", "BUKI202E", "BUKI001R", "TAIJ001R"]) expect(f([sello], t)).toEqual({ motivo: expect.stringContaining("no se lanza suelto") });
    expect(f([hilo], "BUKI002R")).toEqual({ motivo: expect.stringContaining("no se arroja suelto") });
    expect(f([humo], "BUKI002R")).toMatchObject({ humo: true });
    expect(f([kunai, sello], "BUKI002R")).toMatchObject({ explosivo: true });
    // Colocado no hace daño: gasta el sello y espera.
    const puesto = f([sello], "BUKI003R");
    expect(puesto).toMatchObject({ sellos: 1, efectos: [], gasto: [{ nombre: "Sello explosivo", cantidad: 1 }], notas: [expect.stringContaining("al detonarlo")] });
    expect(puesto).not.toHaveProperty("explosivo");
  });
  it("un kunai empuñado no se gasta", () => {
    expect(usoDeArmas("BUKI001R", [kunai], atr, 1, false)).toMatchObject({ gasto: [] });
  });
});
