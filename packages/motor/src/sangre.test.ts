import { describe, expect, it } from "vitest";

import { aplicarCuracion, atributosEnCombate, empezarCombate, finDeTurno, motivoSelloDeSangre, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";
import { costeDeVariante, porTurnoDeVariante, variantesDe } from "./pasivas.js";

// Senpō: Chi No Meiyaku / Kuroyuketsu (SPMU302E; Ivan, 20-12-2026).
const cuerpo = { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
// Takeo: CCK 40 → MCCK 2; DES 30 → MDES 2.
const pj = { nombre: "Takeo", atributos: { FUE: 20, DES: 30, CCK: 40, INT: 30 }, cuerpo };
const ren = { nombre: "Ren", atributos: { FUE: 40, DES: 10, CCK: 50, INT: 60 }, cuerpo };
const tec = (id: string, nombre: string, naturaleza: string, nivel: number, efectos: [number | null, string][]): TecnicaLanzada => ({
  id,
  nombre,
  naturaleza,
  nivel,
  efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })),
});
const corte = () => tec("BUKI001R", "Corte", "Bukijutsu", 1, [[20, "de Daño"], [6, "de Sangrado"]]);
const golpe = () => tec("TAIJ001R", "Golpe", "Ninjutsu", 1, [[10, "de Daño"]]);
const meiyaku = tec("SPMU302E", "Senpō: Chi No Meiyaku / Kuroyuketsu (Chi No Meiyaku)", "Senjutsu", 5, [
  [2, "de Chakra Drenado por Sangrado"],
  [null, "Mitad del Daño como Vida"],
]);
const kuroyuketsu = tec("SPMU302E", "Senpō: Chi No Meiyaku / Kuroyuketsu (Kuroyuketsu)", "Senjutsu", 5, [[2, "de Reducción de Fuerza y Velocidad y mitad de Chakra máximo"]]);
const txt = (r: { resumen: string } | { motivo: string }) => ("resumen" in r ? r.resumen : r.motivo);
const COSTE = "65 de Chakra y 25 de Chakra por Turno (Chi No Meiyaku), 100 de Chakra (Kuroyuketsu)";

describe("Chi No Meiyaku / Kuroyuketsu (SPMU302E)", () => {
  it("cada variante con su coste: Chi No Meiyaku 65 y 25 por turno; Kuroyuketsu 100, sin mantenimiento", () => {
    const v = variantesDe("[MCCKx1] de Chakra Drenado por Sangrado - Mitad del Daño como Vida (Chi No Meiyaku) - [MDESx1] de Reducción de Fuerza y Velocidad y mitad de Chakra máximo (Kuroyuketsu)");
    expect(v).toEqual(["Chi No Meiyaku", "Kuroyuketsu"]);
    expect([costeDeVariante(COSTE, v, "Chi No Meiyaku"), porTurnoDeVariante(COSTE, "Chi No Meiyaku", 25)]).toEqual([null, 25]);
    expect([costeDeVariante(COSTE, v, "Kuroyuketsu"), porTurnoDeVariante(COSTE, "Kuroyuketsu", 25)]).toEqual([100, null]);
  });

  it("Chi No Meiyaku: su golpe con Sangrado drena [MCCKx1] y le cura la mitad del daño; el de su murciélago solo drena", () => {
    const c = empezarCombate(pj, [ren, { ...ren, nombre: "Kō" }]);
    const [t, r, ko] = c.participantes;
    ko!.invocador = "Takeo";
    t!.vida -= 30;
    registrarTecnica(t!, meiyaku, { porTurno: 25, combate: c });
    // Sin Sangrado, nada.
    registrarTecnica(t!, golpe());
    expect(txt(resolverAtaque(c, "Takeo", "Ren", "ninguna"))).not.toContain("Chi No Meiyaku");
    const chakra = r!.chakra;
    const vida = t!.vida;
    registrarTecnica(t!, corte());
    const res = resolverAtaque(c, "Takeo", "Ren", "ninguna");
    expect(txt(res)).toContain("pierde 2 de Chakra por el Sangrado");
    expect([r!.chakra, t!.vida]).toEqual([chakra - 2, vida + 10]);
    // El murciélago: drena, no cura a Takeo.
    registrarTecnica(ko!, corte());
    resolverAtaque(c, "Kō", "Ren", "ninguna");
    expect([r!.chakra, t!.vida]).toEqual([chakra - 4, vida + 10]);
  });

  it("Kuroyuketsu: solo sangrando; tras un turno de concentración, sella a quien ya sangra hasta que se cure", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    const efecto = "[MDESx1] de Reducción de Fuerza y Velocidad y mitad de Chakra máximo";
    expect(motivoSelloDeSangre(t!, efecto, "Kuroyuketsu")).toContain("sangrando");
    t!.efectos.push({ nombre: "Sangrado", valor: 6, nivel: "básico", turnos: null });
    expect(motivoSelloDeSangre(t!, efecto, "Kuroyuketsu")).toBeNull();
    registrarTecnica(t!, kuroyuketsu, { combate: c });
    // Ren ya sangra, pero Takeo se está concentrando: nada.
    r!.efectos.push({ nombre: "Sangrado", valor: 6, nivel: "básico", turnos: null });
    registrarTecnica(t!, golpe());
    expect(txt(resolverAtaque(c, "Takeo", "Ren", "ninguna"))).not.toContain("sella");
    finDeTurno(c);
    const fue = atributosEnCombate(r!).FUE;
    const vel = r!.cuerpoActual.velocidad;
    const max = r!.chakraMax;
    registrarTecnica(t!, golpe());
    expect(txt(resolverAtaque(c, "Takeo", "Ren", "ninguna"))).toContain("sella la herida de Ren");
    expect([atributosEnCombate(r!).FUE, r!.cuerpoActual.velocidad, r!.chakraMax]).toEqual([fue - 2, vel - 2, max - Math.ceil(max / 2)]);
    expect(r!.chakra).toBeLessThanOrEqual(r!.chakraMax);
    // Dura hasta curar el Sangrado, aunque se acabe el sello.
    finDeTurno(c);
    finDeTurno(c);
    expect(r!.chakraMax).toBe(max - Math.ceil(max / 2));
    expect(t!.efectos.some((e) => e.nombre === "Sello de sangre")).toBe(false);
    aplicarCuracion(r!, [{ valor: 20, tipo: "de Curación" }]);
    expect([atributosEnCombate(r!).FUE, r!.cuerpoActual.velocidad, r!.chakraMax]).toEqual([fue, vel, max]);
  });

  it("Kuroyuketsu no sella a quien no sangraba antes del golpe", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    t!.efectos.push({ nombre: "Sangrado", valor: 6, nivel: "básico", turnos: null });
    registrarTecnica(t!, kuroyuketsu, { combate: c });
    finDeTurno(c);
    const max = r!.chakraMax;
    registrarTecnica(t!, corte());
    resolverAtaque(c, "Takeo", "Ren", "ninguna");
    expect(r!.chakraMax).toBe(max);
  });
});
