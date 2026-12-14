import { describe, expect, it } from "vitest";

import { usoDeArmas, type ObjetoEnUso } from "./armas.js";

// FUE 50 → Modificador 3 (sección 6); DES 25 → 2.
const atr = { FUE: 50, DES: 25, CCK: 10, INT: 10 };
const kunai: ObjetoEnUso = { nombre: "Kunai", categoria: "arrojadizas", tamano: 1, efectos: ["[MDESx2] de Sangrado", "[MFUEx1] de Lesión", "[MFUEx1] de Lesión (Solo Ataque Empuñado)"] };
const katana: ObjetoEnUso = { nombre: "Katana", categoria: "empunadas", tamano: 2, efectos: ["[MFUEx1] de Sangrado", "[MDESx2] de Sangrado", "[MDESx2] de Lesión"] };
const senbon: ObjetoEnUso = { nombre: "Senbon", categoria: "arrojadizas", tamano: 1, efectos: ["[MDESx1] de Sigilo", "[MDESx1] de Lesión", "Solo Arrojadizas"] };
const sello: ObjetoEnUso = { nombre: "Sello explosivo", categoria: "herramientas", tamano: 1, efectos: ["[CCKx1] de Daño", "[MCCKx1] de Lesión", "[MCCKx1] de Radio"] };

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
  it("herramientas unidas: suman sus efectos y gastan munición", () => {
    const r = usoDeArmas("BUKI002R", [kunai, sello], atr, 1, false);
    if ("motivo" in r) throw new Error(r.motivo);
    expect(r.efectos.some((e) => e.tipo === "de Radio")).toBe(true);
    expect(r.gasto).toContainEqual({ nombre: "Sello explosivo", cantidad: 1 });
    expect(r.nivelExtra).toBe(0);
  });
});
