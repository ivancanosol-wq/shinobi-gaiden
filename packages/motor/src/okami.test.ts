import { describe, expect, it } from "vitest";

import { empezarCombate, finDeTurno, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";

// Ōkami No Mamori (INLO303E; Ivan, 21-12-2026): resta [CCK/2] al primer golpe de cada turno.
const cuerpo = { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
const pj = { nombre: "Rou", atributos: { FUE: 20, DES: 30, CCK: 40, INT: 30 }, cuerpo };
const ren = { nombre: "Ren", atributos: { FUE: 10, DES: 10, CCK: 50, INT: 60 }, cuerpo };
const tec = (id: string, nombre: string, efectos: [number | null, string][]): TecnicaLanzada => ({ id, nombre, naturaleza: "Ninjutsu", nivel: 3, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })) });
const MAMORI = tec("INLO303E", "Ōkami No Mamori", [[null, "absorbe 20 del daño al usuario por golpe, una vez por turno."]]);

describe("Ōkami No Mamori", () => {
  it("resta al primer golpe del turno; al segundo no; el turno siguiente vuelve", () => {
    const c = empezarCombate(pj, [ren]);
    const rou = c.participantes.find((p) => p.nombre === "Rou")!;
    const r = c.participantes.find((p) => p.nombre === "Ren")!;
    registrarTecnica(rou, MAMORI, { porTurno: 15, combate: c });
    const vida = rou.vida;
    registrarTecnica(r, tec("KATO001R", "Gōkakyū", [[25, "de Daño"], [1, "de Sangrado"]]));
    const res = resolverAtaque(c, "Ren", "Rou", "ninguna");
    expect(rou.vida).toBe(vida - 5);
    expect(JSON.stringify(res)).toContain("el lobo absorbe 20");
    expect(rou.efectos.some((e) => e.nombre === "Sangrado")).toBe(true);
    registrarTecnica(r, tec("KATO002R", "Otro", [[10, "de Daño"]]));
    resolverAtaque(c, "Ren", "Rou", "ninguna");
    expect(rou.vida).toBe(vida - 15);
    finDeTurno(c);
    const antes = rou.vida;
    registrarTecnica(r, tec("KATO003R", "Tercero", [[10, "de Daño"]]));
    resolverAtaque(c, "Ren", "Rou", "ninguna");
    expect(rou.vida).toBe(antes);
  });
});
