import { describe, expect, it } from "vitest";

import { buscarParticipante, empezarCombate, fijarCentro, finDeTurno, motivoEncerrado, prepararEscenario, registrarTecnica, resolverAtaque, romperEncierro, type TecnicaLanzada } from "./combate.js";
import { mover } from "./combate/posiciones.js";

// Gamaguchi Shibari (INGA203E; Ivan, 21-12-2026).
const cuerpo = { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
// Shikaku: CCK 40 → MCCK 2: 2 de Daño por turno, 80 de Resistencia.
const pj = { nombre: "Shikaku", atributos: { FUE: 20, DES: 30, CCK: 40, INT: 30 }, cuerpo };
const ren = { nombre: "Ren", atributos: { FUE: 10, DES: 10, CCK: 50, INT: 60 }, cuerpo };
const tec = (id: string, nombre: string, nivel: number, efectos: [number | null, string][]): TecnicaLanzada => ({ id, nombre, naturaleza: "Ninjutsu", nivel, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })) });
const gamaguchi = () => tec("INGA203E", "Gamaguchi Shibari", 4, [[null, "quien camina sobre ella sufre 2 de Daño por turno…"]]);

const preparar = (cueva = false) => {
  const c = empezarCombate(pj, [ren]);
  prepararEscenario(c, { posiciones: [{ nombre: "Shikaku", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 8 }], elementos: cueva ? [{ nombre: "Cueva", tipo: "cueva", x: 0, y: 0, radio: 30 }] : [] });
  const s = buscarParticipante(c, "Shikaku")!;
  registrarTecnica(s, gamaguchi(), { porTurno: 20, combate: c });
  return { c, s, r: buscarParticipante(c, "Ren")! };
};

describe("Gamaguchi Shibari (INGA203E)", () => {
  it("cada turno dentro: [MCCKx1] de Daño y −1 de Velocidad acumulado; al 4.º, encerrado", () => {
    const { c, s, r } = preparar();
    const vida = r.vida;
    for (let i = 1; i <= 3; i++) finDeTurno(c);
    expect([r.vida, r.cuerpoActual.velocidad]).toEqual([vida - 6, 7]);
    expect(motivoEncerrado(r)).toBeNull();
    finDeTurno(c);
    expect(motivoEncerrado(r)).toContain("encerrado");
    expect(mover(c, "Ren", { alejarse_de: "Shikaku", segundos: 1 })).toHaveProperty("motivo");
    registrarTecnica(r, tec("KATO001R", "Gōkakyū", 1, [[50, "de Daño"]]));
    expect(resolverAtaque(c, "Ren", "Shikaku", "ninguna")).toHaveProperty("motivo");
    expect(romperEncierro(c, r)).toMatchObject({ resumen: expect.stringContaining("le quedan 30") });
    registrarTecnica(r, tec("KATO001R", "Gōkakyū", 1, [[50, "de Daño"]]));
    expect(romperEncierro(c, r)).toMatchObject({ resumen: expect.stringContaining("rompe la carne") });
    expect(motivoEncerrado(r)).toBeNull();
    // Sale de la carne y le cuenta de cero: recupera la Velocidad.
    expect(r.cuerpoActual.velocidad).toBe(10);
    // Sin mantenerla, desaparece.
    s.mantenidas = [];
    expect(finDeTurno(c).join(" ")).toContain("desaparece");
    expect(c.suelos).toEqual([]);
  });

  it("con centro va al punto elegido; quien está fuera no sufre nada", () => {
    const { c, s, r } = preparar();
    expect(fijarCentro(c, s, "0, 30")).toHaveProperty("resumen");
    const vida = r.vida;
    finDeTurno(c);
    expect(r.vida).toBe(vida);
  });

  it("en una cueva nace cerrada: quien está dentro queda encerrado ya", () => {
    const { r } = preparar(true);
    expect(motivoEncerrado(r)).toContain("80");
  });
});
