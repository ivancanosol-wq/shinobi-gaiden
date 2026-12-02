import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";
import { ajustePrecio, buscarObjeto, comprarVarios, formatoRyos, leerCatalogo, maximoCompra, motivoNoCompra, precioFinal, type Comprador } from "./tienda.js";

const md = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../docs/objetos.md"), "utf8");
const catalogo = leerCatalogo(md);
const vacio = (): Comprador => ({ ryos: 3000, inventario: { arrojadizas: [], empunadas: [], herramientas: [] }, rasgos: [] });

describe("Tienda (normas 15)", () => {
  it("lee objetos.md: solo las tres categorías y lo que se vende", () => {
    expect(catalogo.length).toBeGreaterThan(15);
    expect(catalogo.every((o) => ["arrojadizas", "empunadas", "herramientas"].includes(o.categoria))).toBe(true);
    expect(buscarObjeto(catalogo, "Bandana Ninja")).toBeUndefined();
    const kunai = buscarObjeto(catalogo, "kunai")!;
    expect(kunai.precio).toBe(Math.floor(kunai.precioCatalogo / 4));
    expect(kunai.acumulable).toBe(true);
    expect(buscarObjeto(catalogo, "Katana")!.acumulable).toBe(false);
  });

  it("Adinerado −10 % y Comprador Impulsivo +20 %, redondeando hacia arriba (normas 7 y 15.5)", () => {
    expect(ajustePrecio(["Adinerado"])).toEqual({ porcentaje: -10, motivo: "Adinerado" });
    expect(ajustePrecio(["Comprador Impulsivo"]).porcentaje).toBe(20);
    expect(precioFinal(251, -10)).toBe(226);
    expect(precioFinal(251, 20)).toBe(302);
  });

  it("compra varios acumulables y cada uno ocupa su tamaño (15.1)", () => {
    const kunai = buscarObjeto(catalogo, "Kunai")!;
    const r = comprarVarios(vacio(), kunai, 3);
    expect(r.comprador.inventario.arrojadizas).toHaveLength(3);
    expect(r.comprador.ryos).toBe(3000 - 3 * kunai.precio);
    expect(() => comprarVarios(vacio(), buscarObjeto(catalogo, "Katana")!, 2)).toThrow(/de uno en uno/);
  });

  it("no compra con deudas, sin dinero o sin espacio (8.2 y 15.1)", () => {
    const kunai = buscarObjeto(catalogo, "Kunai")!;
    expect(motivoNoCompra({ ...vacio(), ryos: -5 }, kunai, 10)).toMatch(/deudas/);
    expect(motivoNoCompra({ ...vacio(), ryos: 5 }, kunai, 10)).toMatch(/Te faltan 5 Ryos/);
    const lleno = { ...vacio(), ryos: 99999 };
    lleno.inventario.arrojadizas = Array.from({ length: 5 }, () => ({ nombre: "Kunai", tamano: 1 as const }));
    expect(motivoNoCompra(lleno, kunai, 10)).toMatch(/No cabe/);
    // Bien Organizado: un objeto más, pero no espadas.
    expect(motivoNoCompra({ ...lleno, rasgos: ["Bien Organizado"] }, kunai, 10)).toBeNull();
    const katana = buscarObjeto(catalogo, "Katana")!;
    const espadas = { ...vacio(), ryos: 99999, rasgos: ["Bien Organizado"] };
    espadas.inventario.empunadas = [{ nombre: "Bō", tamano: 3 as const }, { nombre: "Hoz", tamano: 2 as const }];
    expect(motivoNoCompra(espadas, katana, 10)).toMatch(/No cabe/);
  });

  it("máximo de una compra: hasta 10, según Ryos y espacio", () => {
    const kunai = buscarObjeto(catalogo, "Kunai")!;
    expect(maximoCompra(vacio(), kunai)).toBe(5);
    expect(maximoCompra({ ...vacio(), ryos: kunai.precio * 2 }, kunai)).toBe(2);
    expect(formatoRyos(12500)).toBe("12.500");
  });
});
