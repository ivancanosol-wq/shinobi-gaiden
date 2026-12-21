import { describe, expect, it } from "vitest";

import { aplicarCuracion, curaPorCanal, empezarCombate, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";

// Katsuyu Bunretsu (INBA303E) e Iryō Suraggu (INBA001R; Ivan, 21-12-2026).
const cuerpo = { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
// Tsuna: CCK 40 → MCCK 2 babosas, CCK/4 = 10 por babosa; Iryō Suraggu [CCKx2] = 80.
const pj = { nombre: "Tsuna", atributos: { FUE: 20, DES: 30, CCK: 40, INT: 30 }, cuerpo };
const ren = { nombre: "Ren", atributos: { FUE: 10, DES: 10, CCK: 50, INT: 60 }, cuerpo };
const tec = (id: string, nombre: string, efectos: [number | null, string][]): TecnicaLanzada => ({ id, nombre, naturaleza: "Ninjutsu", nivel: 3, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })) });
const txt = (r: { resumen: string } | { motivo: string }) => ("resumen" in r ? r.resumen : r.motivo);

describe("Katsuyu Bunretsu e Iryō Suraggu", () => {
  it("una babosa por aliado, como mucho [MCCKx1]; cada una para [CCK/4] antes que la Vida", () => {
    const c = empezarCombate(pj, [ren, { ...ren, nombre: "Aya", aliado: true }, { ...ren, nombre: "Kō", aliado: true }]);
    const t = c.participantes.find((p) => p.nombre === "Tsuna")!;
    const aya = c.participantes.find((p) => p.nombre === "Aya")!;
    const ko = c.participantes.find((p) => p.nombre === "Kō")!;
    const notas = registrarTecnica(t, tec("INBA303E", "Katsuyu Bunretsu", [[null, "hasta 2 babosas…"]]), { combate: c, aliados: [aya, ko, t] });
    expect(notas.join(" ")).toContain("como mucho 2");
    expect([aya, ko, t].map((p) => p.efectos.filter((e) => e.nombre === "Babosa").length)).toEqual([1, 1, 0]);
    const r = c.participantes.find((p) => p.nombre === "Ren")!;
    const vida = aya.vida;
    registrarTecnica(r, tec("KATO001R", "Gōkakyū", [[25, "de Daño"]]));
    expect(txt(resolverAtaque(c, "Ren", "Aya", "ninguna"))).toBeDefined();
    expect(aya.vida).toBe(vida - 15);
    expect(aya.efectos.some((e) => e.nombre === "Babosa")).toBe(false);
  });

  it("Iryō Suraggu por las babosas: solo a quien lleva una, una vez, dividida entre 4 como mínimo", () => {
    const c = empezarCombate(pj, [ren, { ...ren, nombre: "Aya", aliado: true }]);
    const t = c.participantes.find((p) => p.nombre === "Tsuna")!;
    const aya = c.participantes.find((p) => p.nombre === "Aya")!;
    const r = c.participantes.find((p) => p.nombre === "Ren")!;
    registrarTecnica(t, tec("INBA303E", "Katsuyu Bunretsu", [[null, "…"]]), { combate: c, aliados: [aya] });
    aya.vida -= 50;
    registrarTecnica(t, tec("INBA001R", "Iryō Suraggu", [[80, "de Vida curada"]]));
    expect(curaPorCanal(c, t, r)).toHaveProperty("motivo");
    const canal = curaPorCanal(c, t, aya);
    if (!canal || "motivo" in canal) throw new Error("sin canal");
    expect(canal.efectos[0]!.valor).toBe(20);
    expect(aplicarCuracion(aya, canal.efectos).pv).toBe(20);
    expect(curaPorCanal(c, t, aya)).toHaveProperty("motivo");
  });
});
