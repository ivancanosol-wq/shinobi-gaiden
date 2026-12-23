import { describe, expect, it } from "vitest";

import { cambiarEscena, empezarCombate, prepararEscenario, sombraEn, sombrasDelSol } from "./combate.js";
import { caminoDeSombra } from "./combate/camino-sombra.js";
import type { DireccionSol, ElementoMapa } from "./combate/posiciones.js";
import { panelCombate } from "./turnos.js";

// Las sombras del sol siguen la forma de lo que las echa (23-12-2026).
const quien = (nombre: string) => ({ nombre, atributos: { FUE: 20, DES: 30, CCK: 40, INT: 30 }, cuerpo: { salud: 60, velocidad: 20, tenketsu: 10, sigilo: 10 } });
const con = (elementos: ElementoMapa[], sol: DireccionSol, momento: "dia" | "anochecer" = "dia") => {
  const c = empezarCombate(quien("Kaito"), [quien("Ren")]);
  cambiarEscena(c, { momento });
  prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: -60 }, { nombre: "Ren", x: 0, y: 60 }], elementos: [], sol });
  c.mapa!.elementos.push(...elementos);
  return c;
};
const montaña: ElementoMapa = { nombre: "Montaña", tipo: "obstaculo", x: 0, y: 0, ancho: 100, largo: 10, altura: 20, aspecto: "montaña" };

describe("Sombras con su forma", () => {
  it("una montaña de 100 × 10 m y 20 de alto: su planta más 20 m hacia el lado contrario al sol", () => {
    const c = con([montaña], "sur");
    const s = sombrasDelSol(c).find((x) => x.de === "Montaña")!;
    expect(s.puntos).toEqual([{ x: -50, y: -5 }, { x: 50, y: -5 }, { x: 50, y: 25 }, { x: -50, y: 25 }]);
    expect(s.hasta).toEqual({ x: 0, y: 25 });
    expect(sombraEn(c, { x: 45, y: 24 })).toBe("sombra de Montaña");
    expect(sombraEn(c, { x: 0, y: 30 })).toBeNull();
    // Con el sol de lado solo se alarga por la punta, no a lo ancho.
    const este = con([montaña], "este");
    expect(sombrasDelSol(este).find((x) => x.de === "Montaña")!.puntos).toEqual([{ x: -70, y: -5 }, { x: 50, y: -5 }, { x: 50, y: 5 }, { x: -70, y: 5 }]);
    expect(sombraEn(este, { x: -60, y: 20 })).toBeNull();
    expect(panelCombate(c).mapa!.sombras.some((x) => x.puntos?.length === 4)).toBe(true);
  });

  it("al anochecer, el triple; y el Kagemane avanza gratis solo por donde hay sombra de verdad", () => {
    const c = con([{ nombre: "Muro", tipo: "obstaculo", x: 0, y: 0, ancho: 10, largo: 1, altura: 2 }], "sur", "anochecer");
    expect(sombrasDelSol(c).find((x) => x.de === "Muro")!.hasta).toEqual({ x: 0, y: 6.5 });
    const k = c.participantes[0]!;
    k.pos = { x: 3, y: 0 };
    // De la sombra del muro (hasta y = 6,5) a un punto a 10 m: 3,5 m.
    expect(caminoDeSombra(c, k, { x: 3, y: 10 })!.metros).toBeCloseTo(3.5, 1);
  });

  it("las cúpulas también, salvo las que dejan pasar la luz", () => {
    const cupula = (nombre: string, aspecto: ElementoMapa["aspecto"], x: number): ElementoMapa => ({ nombre, tipo: "cupula", x, y: 0, radio: 3, altura: 3, aspecto });
    const c = con([cupula("Roca", "roca", 0), cupula("Hielo", "hielo", 20), cupula("Viento", "viento", 40)], "sur");
    const de = (n: string) => sombrasDelSol(c).find((x) => x.de === n);
    // Media esfera de 3 m: la punta, a 3 × √2 del centro.
    expect(de("Roca")!.hasta.y + de("Roca")!.ancho).toBeCloseTo(4.2, 1);
    expect(de("Hielo")).toBeDefined();
    expect(de("Viento")).toBeUndefined();
  });
});
