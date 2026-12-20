import { describe, expect, it } from "vitest";

import { buscarParticipante, cambiarEscena, empezarCombate, prepararEscena, prepararEscenario, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";

// Voluntad de Fuego (Hi No Ishi, SARU101B; Ivan, 20-12-2026).
const cuerpo = { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
const golpe: TecnicaLanzada = { id: "TAIJ001R", nombre: "Golpe", naturaleza: "Taijutsu", nivel: 1, efectos: [{ valor: 10, tipo: "de Daño" }] };
const combate = () => {
  // CCK 40 → MCCK 2 (normas 6).
  const c = empezarCombate({ nombre: "Asuma", atributos: { FUE: 20, DES: 20, CCK: 40, INT: 20 }, cuerpo }, [{ nombre: "Ren", atributos: { FUE: 20, DES: 20, CCK: 40, INT: 20 }, cuerpo }]);
  prepararEscenario(c, { posiciones: [{ nombre: "Asuma", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 1 }], elementos: [] });
  prepararEscena(c.participantes[0]!, [{ id: "SARU101B", efectos: [{ valor: 4, tipo: "de Daño/Resistencia" }] }]);
  return c;
};

describe("Voluntad de Fuego", () => {
  it("defendiendo Konoha: +[MCCKx1] al Daño y −[MCCKx1] a cada golpe recibido; protegiendo algo, el doble", () => {
    const c = combate();
    const asuma = buscarParticipante(c, "Asuma")!;
    const mcck = 2;
    // Sin marcar la escena, nada.
    registrarTecnica(asuma, { ...golpe, efectos: [...golpe.efectos] }, { combate: c });
    expect(resolverAtaque(c, "Asuma", "Ren", "ninguna")).toMatchObject({ daño: 10 });
    cambiarEscena(c, { konoha: ["Asuma"] });
    expect(asuma.voluntad).toBe(mcck);
    registrarTecnica(asuma, { ...golpe, efectos: [...golpe.efectos] }, { combate: c });
    expect(resolverAtaque(c, "Asuma", "Ren", "ninguna")).toMatchObject({ daño: 10 + mcck });
    const ren = buscarParticipante(c, "Ren")!;
    const vida = asuma.vida;
    registrarTecnica(ren, { ...golpe, efectos: [...golpe.efectos] }, { combate: c });
    resolverAtaque(c, "Ren", "Asuma", "ninguna");
    expect(asuma.vida).toBe(vida - (10 - mcck));
    cambiarEscena(c, { protegen: ["Asuma"] });
    expect(asuma.voluntad).toBe(2 * mcck);
  });

  it("Keishō: el aliado lo aplica con su propio [MCCKx1] y sigue tras la muerte del Sarutobi mientras viva quien lo mató", () => {
    const c = empezarCombate(
      { nombre: "Asuma", atributos: { FUE: 20, DES: 20, CCK: 40, INT: 20 }, cuerpo },
      [
        { nombre: "Ren", atributos: { FUE: 20, DES: 20, CCK: 40, INT: 20 }, cuerpo },
        { nombre: "Kurenai", atributos: { FUE: 20, DES: 20, CCK: 60, INT: 20 }, cuerpo, aliado: true },
      ],
    );
    const asuma = buscarParticipante(c, "Asuma")!;
    asuma.especialidades = ["SARU202E"];
    prepararEscena(asuma, [{ id: "SARU101B", efectos: [{ valor: 4, tipo: "de Daño/Resistencia" }] }]);
    cambiarEscena(c, { konoha: ["Asuma", "Kurenai"], keisho: ["Kurenai"] });
    const kurenai = buscarParticipante(c, "Kurenai")!;
    expect(kurenai.voluntad).toBe(3);
    asuma.vida = 0;
    asuma.golpeadoPor = "Ren";
    cambiarEscena(c, {});
    expect(kurenai.voluntad).toBe(3);
    buscarParticipante(c, "Ren")!.vida = 0;
    cambiarEscena(c, {});
    expect(kurenai.voluntad).toBeUndefined();
  });
});
