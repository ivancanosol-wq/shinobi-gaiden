import { describe, expect, it } from "vitest";

import { VENENO_QUE_ESCALA, empezarCombate, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";

// Hyaku-Biki No Doku Kumo (INAR201E; Ivan, 21-12-2026): escala con los otros venenos del rival.
const cuerpo = { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
const pj = { nombre: "Kumo", atributos: { FUE: 20, DES: 30, CCK: 40, INT: 30 }, cuerpo };
const ren = { nombre: "Ren", atributos: { FUE: 10, DES: 10, CCK: 50, INT: 60 }, cuerpo };
const tec = (id: string, nombre: string, efectos: [number | null, string][]): TecnicaLanzada => ({ id, nombre, naturaleza: "Bukijutsu", nivel: 3, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })) });
const HYAKU = tec("INAR201E", "Hyaku-Biki No Doku Kumo", [
  [null, "el veneno escala según cuántos venenos más tenga el rival: por cada uno, +2 de Daño por turno y −2 de Velocidad (máximo 3). Dura 3 turnos en el cuerpo."],
]);
const CORTE = tec("BUKI001R", "Corte", [[5, "de Daño"], [1, "de Sangrado"]]);
const txt = (r: { resumen: string } | { motivo: string }) => ("resumen" in r ? r.resumen : r.motivo);
const veneno = (origen: string) => ({ nombre: "Daño por Turno", valor: 3, nivel: null, turnos: 3, origen, veneno: true });

describe("Hyaku-Biki No Doku Kumo", () => {
  it("cubre las armas 5 turnos", () => {
    const c = empezarCombate(pj, [ren]);
    const k = c.participantes.find((p) => p.nombre === "Kumo")!;
    expect(registrarTecnica(k, HYAKU, { combate: c }).join(" ")).toContain("5 turnos");
    expect(k.efectos.find((e) => e.nombre === VENENO_QUE_ESCALA)).toMatchObject({ valor: 2, turnos: 5 });
  });

  it("cubre lo que toque: con `aliados`, las armas de esos (su invocación, un compañero)", () => {
    const c = empezarCombate(pj, [ren, { ...ren, nombre: "Aya", aliado: true }]);
    const k = c.participantes.find((p) => p.nombre === "Kumo")!;
    const aya = c.participantes.find((p) => p.nombre === "Aya")!;
    registrarTecnica(k, HYAKU, { combate: c, aliados: [aya, k] });
    for (const q of [k, aya]) expect(q.efectos.some((e) => e.nombre === VENENO_QUE_ESCALA)).toBe(true);
  });

  it("sin otros venenos no hace nada", () => {
    const c = empezarCombate(pj, [ren]);
    const k = c.participantes.find((p) => p.nombre === "Kumo")!;
    registrarTecnica(k, HYAKU, { combate: c });
    registrarTecnica(k, CORTE, { combate: c });
    expect(txt(resolverAtaque(c, "Kumo", "Ren", "ninguna"))).toContain("no tiene otros venenos");
  });

  it("por cada otro veneno +[MCCKx1] de Daño por Turno y −[MDESx1] de Velocidad, hasta 3, 3 turnos", () => {
    const c = empezarCombate(pj, [ren]);
    const k = c.participantes.find((p) => p.nombre === "Kumo")!;
    const r = c.participantes.find((p) => p.nombre === "Ren")!;
    r.efectos.push(veneno("A"), veneno("B"));
    const vel = r.cuerpoActual.velocidad;
    registrarTecnica(k, HYAKU, { combate: c });
    registrarTecnica(k, CORTE, { combate: c });
    expect(txt(resolverAtaque(c, "Kumo", "Ren", "ninguna"))).toContain("2 venenos más");
    expect(r.efectos.find((e) => e.nombre === "Daño por Turno" && e.origen === "INAR201E")).toMatchObject({ valor: 4, turnos: 3, veneno: true });
    expect(r.cuerpoActual.velocidad).toBe(vel - 4);
    r.efectos.push(veneno("C"), veneno("D"));
    registrarTecnica(k, CORTE, { combate: c });
    resolverAtaque(c, "Kumo", "Ren", "ninguna");
    // Se renueva, no se suma: máximo 3 venenos.
    expect(r.efectos.filter((e) => e.origen === "INAR201E" && e.nombre === "Daño por Turno")).toHaveLength(1);
    expect(r.efectos.find((e) => e.nombre === "Daño por Turno" && e.origen === "INAR201E")!.valor).toBe(6);
    expect(r.cuerpoActual.velocidad).toBe(vel - 6);
  });

  it("solo por cortes o clavadas", () => {
    const c = empezarCombate(pj, [ren]);
    const k = c.participantes.find((p) => p.nombre === "Kumo")!;
    const r = c.participantes.find((p) => p.nombre === "Ren")!;
    r.efectos.push(veneno("A"));
    registrarTecnica(k, HYAKU, { combate: c });
    registrarTecnica(k, tec("TAIJ001R", "Puñetazo", [[5, "de Daño"]]), { combate: c });
    resolverAtaque(c, "Kumo", "Ren", "ninguna");
    expect(r.efectos.some((e) => e.origen === "INAR201E")).toBe(false);
  });
});
