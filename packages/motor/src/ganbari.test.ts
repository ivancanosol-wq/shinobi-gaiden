import { describe, expect, it } from "vitest";

import { empezarCombate, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";

// Dankai-1: Ganbari (INOS003R; Ivan, 21-12-2026): −[MCCKx2] a cada golpe de arma convencional.
const cuerpo = { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
const pj = { nombre: "Kuma", atributos: { FUE: 20, DES: 30, CCK: 40, INT: 30 }, cuerpo };
const ren = { nombre: "Ren", atributos: { FUE: 10, DES: 10, CCK: 50, INT: 60 }, cuerpo };
const tec = (id: string, nombre: string, efectos: [number | null, string][], extra: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre, naturaleza: "Ninjutsu", nivel: 3, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })), ...extra });
const GANBARI = tec("INOS003R", "Dankai-1: Ganbari", [[null, "−4 de Daño de armas convencionales"], [null, "−2 extra de Daño de armas convencionales"]]);

describe("Dankai-1: Ganbari", () => {
  it("resta a armas y sellos explosivos (con sus mejoras); no a jutsus, aunque lancen proyectiles", () => {
    const c = empezarCombate(pj, [ren]);
    const k = c.participantes.find((p) => p.nombre === "Kuma")!;
    const r = c.participantes.find((p) => p.nombre === "Ren")!;
    registrarTecnica(k, GANBARI, { porTurno: 15, combate: c });
    const golpe = (t: TecnicaLanzada) => {
      const antes = k.vida;
      registrarTecnica(r, t);
      resolverAtaque(c, "Ren", "Kuma", "ninguna");
      return antes - k.vida;
    };
    expect(golpe(tec("BUKI001R", "Ataque Empuñado", [[10, "de Daño"]], { naturaleza: "Bukijutsu", arma: "empuñada" }))).toBe(4);
    expect(golpe(tec("BUKI003R", "Uso de Herramientas", [[10, "de Daño"]], { naturaleza: "Bukijutsu", explosivo: true }))).toBe(4);
    expect(golpe(tec("HYOT001R", "Agujas", [[10, "de Daño"]], { proyectil: true }))).toBe(10);
    expect(golpe(tec("KATO001R", "Gōkakyū", [[10, "de Daño"]]))).toBe(10);
  });
});
