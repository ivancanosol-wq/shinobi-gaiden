import { describe, expect, it } from "vitest";
import { ataquesContraPJ, buscarParticipante, empezarCombate, fijarCentro, mover, planearPJ, prepararEscenario, registrarTecnica, resolverAtaque, type Combate, type TecnicaLanzada } from "./combate.js";
import { anotarDeclaracion, faltaPorResolver, panelCombate } from "./turnos.js";
import "./pruebas-sin-critico.js";

const atributos = { FUE: 14, DES: 14, INT: 14, CCK: 14 };
const cuerpo = { velocidad: 10, sigilo: 10, salud: 10, tenketsu: 10 };
/** Kenta (PJ) en 0,0; Sora, su aliada; Ren y Aiko, rivales. */
const campo = (pos: Record<string, [number, number]>) => {
  const c = empezarCombate({ nombre: "Kenta", atributos, cuerpo }, [
    { nombre: "Ren", atributos, cuerpo },
    { nombre: "Aiko", atributos, cuerpo },
    { nombre: "Sora", atributos, cuerpo, bando: "aliado" },
  ] as Parameters<typeof empezarCombate>[1]);
  prepararEscenario(c, { posiciones: Object.entries({ Kenta: [0, 0], Sora: [-30, -30], Ren: [30, 30], Aiko: [30, -30], ...pos }).map(([nombre, [x, y]]) => ({ nombre, x: x!, y: y! })), elementos: [] });
  return c;
};
const flecha = (): TecnicaLanzada => ({ id: "F", nombre: "Flecha", naturaleza: "Ninjutsu", nivel: 1, proyectil: true, efectos: [{ valor: 10, tipo: "de Daño" }, { valor: 20, tipo: "de Rango" }] });
const franja = (): TecnicaLanzada => ({ id: "L", nombre: "Oleada", naturaleza: "Suiton", nivel: 1, forma: { linea: 2 }, efectos: [{ valor: 10, tipo: "de Daño" }, { valor: 20, tipo: "de Rango" }] });
const lanza = (c: Combate, quien: string, t: TecnicaLanzada, punto?: string) => {
  const p = buscarParticipante(c, quien)!;
  registrarTecnica(p, t, { combate: c });
  anotarDeclaracion(c, p);
  return punto ? fijarCentro(c, p, punto) : null;
};
const esquiva = (c: Combate, quien: string) => registrarTecnica(buscarParticipante(c, quien)!, { id: "DEFE001R", nombre: "Esquiva", naturaleza: "Taijutsu", nivel: 1, efectos: [] }, { combate: c });

describe("proyectiles (Ivan, 22-12-2026)", () => {
  it("va al punto: si el rival se aparta de la línea, no le da; detrás del punto, sí", () => {
    const c = campo({ Ren: [0, 15] });
    expect(lanza(c, "Kenta", flecha(), "0, 8")).toEqual({ resumen: expect.stringContaining("Ren") });
    mover(c, "Ren", { punto: { x: 3, y: 15 }, segundos: 1 });
    const r = resolverAtaque(c, "Kenta", "Ren", "ninguna");
    expect(r).toMatchObject({ falla: true, daño: 0 });
    const d = campo({ Ren: [0, 15] });
    lanza(d, "Kenta", flecha(), "0, 8");
    expect(resolverAtaque(d, "Kenta", "Ren", "ninguna")).toMatchObject({ receptor: "Ren" });
  });
  it("cada uno en la línea reacciona, del más cercano al más lejano; se para en quien le da", () => {
    const c = campo({ Ren: [0, 5], Aiko: [0.5, 12] });
    lanza(c, "Kenta", flecha(), "0, 12");
    expect(resolverAtaque(c, "Kenta", "Aiko", "ninguna")).toEqual({ motivo: expect.stringContaining("antes pasa por Ren") });
    esquiva(c, "Ren");
    expect(resolverAtaque(c, "Kenta", "Ren", "esquiva")).toMatchObject({ receptor: null });
    expect(faltaPorResolver(c)).toContain("contra Aiko");
    expect(resolverAtaque(c, "Kenta", "Aiko", "ninguna")).toMatchObject({ receptor: "Aiko" });
    expect(faltaPorResolver(c)).toBeNull();
    const d = campo({ Ren: [0, 5], Aiko: [0.5, 12] });
    lanza(d, "Kenta", flecha(), "0, 12");
    resolverAtaque(d, "Kenta", "Ren", "ninguna");
    expect(faltaPorResolver(d)).toBeNull();
    expect(resolverAtaque(d, "Kenta", "Aiko", "ninguna")).toEqual({ motivo: expect.stringContaining("se ha parado en Ren") });
  });
  it("el PJ reacciona también al de un aliado que pasa por él, y no al que pasa lejos", () => {
    const c = campo({ Sora: [0, -5], Ren: [0, 9] });
    lanza(c, "Sora", flecha(), "0, 9");
    expect(ataquesContraPJ(c)).toHaveLength(1);
    const d = campo({ Ren: [10, 0] });
    lanza(d, "Ren", flecha(), "10, 10");
    expect(ataquesContraPJ(d)).toHaveLength(0);
    // Si cruza la línea al moverse, pasa a ser un ataque contra él.
    buscarParticipante(d, "Kenta")!.pos = { x: 9, y: 5 };
    expect(mover(d, "Kenta", { punto: { x: 12, y: 5 }, segundos: 1 })).toEqual({ resumen: expect.stringContaining("Cruza la trayectoria de Flecha") });
    expect(ataquesContraPJ(d)).toHaveLength(1);
    expect(faltaPorResolver(d)).toContain("contra Kenta");
    expect(resolverAtaque(d, "Ren", "Kenta", "ninguna")).toMatchObject({ receptor: "Kenta" });
  });
  it("para esquivarlo hay que salir de la línea, no retroceder por ella", () => {
    const c = campo({ Ren: [0, 10], Aiko: [40, 40] });
    lanza(c, "Ren", flecha(), "0, 0");
    esquiva(c, "Kenta");
    const plan = (x: number, y: number) => planearPJ(c, { reacciones: [{ ataque: c.pendientes![0]!.id!, defensa: "esquiva", hacia: { x, y } }] });
    expect(plan(0, -4)).toEqual({ motivo: expect.stringContaining("sigues en la trayectoria") });
    expect(plan(2, 0)).toHaveProperty("resumen");
  });
  it("el mapa dibuja toda la línea, hasta su Rango y desde donde salió", () => {
    const c = campo({ Ren: [0, 10] });
    lanza(c, "Ren", flecha(), "0, 0");
    expect(panelCombate(c).mapa?.areas).toEqual([{ nombre: "Flecha", x: 0, y: 10, radio: 0, rival: true, hasta: { x: 0, y: -10 } }]);
  });
});

describe("áreas en línea recta (Ivan, 22-12-2026)", () => {
  it("quien atraviesa la zona recibe su daño aunque acabe fuera, y no lo esquiva", () => {
    const c = campo({ Ren: [3, 5] });
    lanza(c, "Kenta", franja(), "0, 10");
    expect(mover(c, "Ren", { punto: { x: -2, y: 5 }, segundos: 1 })).toEqual({ resumen: expect.stringContaining("Atraviesa la zona de Oleada") });
    expect(faltaPorResolver(c)).toContain("contra Ren");
    esquiva(c, "Ren");
    expect(resolverAtaque(c, "Kenta", "Ren", "esquiva")).toEqual({ motivo: expect.stringContaining("no puede esquivarlo") });
    expect(resolverAtaque(c, "Kenta", "Ren", "ninguna")).toMatchObject({ receptor: "Ren" });
    expect(faltaPorResolver(c)).toBeNull();
  });
  it("si barre también hacia atrás, cuenta quien cruza por detrás", () => {
    const c = campo({ Ren: [3, -5] });
    lanza(c, "Kenta", { ...franja(), forma: { linea: 2, atras: true } }, "0, 10");
    mover(c, "Ren", { punto: { x: -2, y: -5 }, segundos: 1 });
    expect(c.pendientes![0]!.cruzan).toEqual(["Ren"]);
  });
  it("quien ya estaba dentro y sale, no la atraviesa", () => {
    const c = campo({ Ren: [0, 5] });
    lanza(c, "Kenta", franja(), "0, 10");
    mover(c, "Ren", { punto: { x: 3, y: 5 }, segundos: 1 });
    expect(c.pendientes![0]!.cruzan).toBeUndefined();
  });
});
