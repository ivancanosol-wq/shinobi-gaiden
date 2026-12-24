import { describe, expect, it } from "vitest";

import { buscarParticipante, cambiarEscena, caminoDeSombra, empezarCombate, mover, prepararEscenario, registrarTecnica, sombrasDelSol, visionDeEscena, type ElementoMapa, type MomentoEscena, type TecnicaLanzada } from "./combate.js";
import { panelCombate } from "./turnos.js";

// La luz del fuego (normas 13.11; Ivan, 23-12-2026): de noche alumbra, echa sombras y quita la Reducción de Visión.
const cuerpo = { salud: 60, velocidad: 20, tenketsu: 10, sigilo: 10 };
const atributos = { FUE: 20, DES: 30, CCK: 40, INT: 30 };
const brasero: ElementoMapa = { nombre: "Brasero", tipo: "obstaculo", x: 0, y: 0, radio: 1, altura: 1 };

function campo(elementos: ElementoMapa[], momento: MomentoEscena = "noche", yRen = 5) {
  const c = empezarCombate({ nombre: "Kaito", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo }]);
  prepararEscenario(c, { sol: "norte", posiciones: [{ nombre: "Kaito", x: 0, y: -30 }, { nombre: "Ren", x: 0, y: yRen }], elementos });
  cambiarEscena(c, { momento });
  return { c, k: buscarParticipante(c, "Kaito")!, r: buscarParticipante(c, "Ren")! };
}
const de = (c: ReturnType<typeof campo>["c"], nombre: string) => sombrasDelSol(c).filter((s) => s.de === nombre);

describe("La luz del fuego de noche", () => {
  it("no hay hogueras en el escenario (Ivan, 24-12-2026): las que se pongan no salen", () => {
    const c = campo([]).c;
    const r = prepararEscenario(c, { elementos: [{ ...brasero, nombre: "Hogueras del campamento" }, { ...brasero, nombre: "Fogata" }, brasero, { ...brasero, nombre: "Roca" }] });
    expect(c.mapa!.elementos.map((e) => e.nombre)).toEqual(["Brasero", "Roca"]);
    expect((r as { resumen: string[] }).resumen.join(" ")).toContain("no hay hogueras");
  });

  it("a 10 m o menos de las llamas no hay Reducción de Visión; más lejos, 5", () => {
    const { k, r } = campo([brasero]);
    expect(visionDeEscena(r)).toBe(0);
    expect(visionDeEscena(k)).toBe(5);
    expect(visionDeEscena(campo([brasero], "noche", 11).r)).toBe(0); // 10 m desde el borde
    expect(visionDeEscena(campo([brasero], "noche", 11.5).r)).toBe(5);
    expect(visionDeEscena(campo([]).r)).toBe(5);
  });

  it("al moverse cambia, y también al encenderse un muro de fuego", () => {
    const { c, r } = campo([brasero], "noche", 14);
    expect(visionDeEscena(r)).toBe(5);
    expect(mover(c, "Ren", { punto: { x: 0, y: 8 }, segundos: 1 })).not.toHaveProperty("motivo");
    expect(visionDeEscena(r)).toBe(0);
    const b = campo([], "noche", -22);
    registrarTecnica(b.r, { id: "KIRKAT", nombre: "Ketsueki Onsen (Tentogomi)", variante: "Tentogomi", nivel: 4, naturaleza: "Ninjutsu", efectos: [] } as unknown as TecnicaLanzada, { combate: b.c });
    expect(b.c.mapa!.elementos.some((e) => e.aspecto === "fuego")).toBe(true);
    expect(visionDeEscena(b.r)).toBe(0);
  });

  it("dentro de una cueva, el fuego de fuera no alumbra, y el de dentro sí, también de día", () => {
    const cueva: ElementoMapa = { nombre: "Cueva", tipo: "cueva", x: 0, y: 8, radio: 4 };
    expect(visionDeEscena(campo([brasero, cueva]).r)).toBe(5);
    expect(visionDeEscena(campo([cueva], "dia").r)).toBe(5);
    const dentro = campo([{ ...brasero, y: 8 }, cueva], "dia");
    expect(visionDeEscena(dentro.r)).toBe(0);
    expect(de(dentro.c, "Ren")).toHaveLength(1);
  });
});

describe("Las sombras del fuego", () => {
  it("caen hacia el lado contrario, el triple de largas que la altura y sin pasar de la luz", () => {
    const { c } = campo([brasero]);
    // A 4 m del borde: 1,7 × 3 = 5,1 m, más los 0,3 del cuerpo.
    expect(de(c, "Ren")).toMatchObject([{ desde: { x: 0, y: 5 }, hasta: { x: 0, y: 10.4 }, cuerpo: "Ren" }]);
    expect(de(c, "Kaito")).toEqual([]);
    expect(de(campo([brasero], "noche", 9).c, "Ren")).toMatchObject([{ hasta: { x: 0, y: 11.3 } }]);
    expect(de(c, "Brasero")).toEqual([]);
  });

  it("de día manda el sol; con dos fuegos, una sombra de cada uno", () => {
    expect(de(campo([brasero], "dia").c, "Ren")).toMatchObject([{ hasta: { x: 0, y: 3 } }]);
    expect(de(campo([brasero, { ...brasero, nombre: "Antorcha", y: 10 }]).c, "Ren")).toHaveLength(2);
  });

  it("un muro la echa con su forma y un Nara la usa", () => {
    const muro: ElementoMapa = { nombre: "Muro", tipo: "obstaculo", x: 4, y: 4, ancho: 4, largo: 1, altura: 2 };
    const { c, k } = campo([brasero, muro], "noche", 9);
    const [s] = de(c, "Muro");
    expect(s!.puntos!.length).toBeGreaterThan(4);
    k.pos = { x: 6, y: 10 };
    const camino = caminoDeSombra(c, k, { x: 5, y: 6 });
    expect(camino!.por).toContain("sombra de Muro");
  });

  it("el mapa lleva la noche y sus fuegos", () => {
    expect(panelCombate(campo([brasero]).c).mapa!.noche).toEqual({ luces: [{ x: 0, y: 0, radio: 1 }], alcance: 10 });
    expect(panelCombate(campo([brasero], "dia").c).mapa!.noche).toBeUndefined();
  });
});
