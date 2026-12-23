import { describe, expect, it } from "vitest";

import { buscarParticipante, empezarCombate, prepararEscenario } from "./combate.js";
import { panelCombate } from "./turnos.js";

// Ivan, 23-12-2026: «veneno en los estados»: cada uno lleva los suyos en su ficha del mapa.
const cuerpo = { salud: 60, velocidad: 20, tenketsu: 10, sigilo: 10 };
const atributos = { FUE: 20, DES: 30, CCK: 40, INT: 30 };

describe("Estados en el mapa", () => {
  it("salen en la ficha de cada uno, y el veneno se distingue del resto del Daño por Turno", () => {
    const c = empezarCombate({ nombre: "Kaito", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo }]);
    prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 8 }], elementos: [] });
    const de = (n: string) => panelCombate(c).mapa!.posiciones.find((p) => p.nombre === n)!.estados;
    expect(de("Kaito")).toBeUndefined();
    const efecto = (nombre: string, mas = {}) => ({ nombre, valor: 5, nivel: null, turnos: 3, ...mas });
    buscarParticipante(c, "Kaito")!.efectos.push(efecto("Daño por Turno", { veneno: true }), efecto("Contraataque"));
    buscarParticipante(c, "Ren")!.efectos.push(efecto("Daño por Turno"), efecto("Sangrado"), efecto("Inmovilización"));
    expect(de("Kaito")).toEqual(["veneno"]);
    expect(de("Ren")).toEqual(["sangrado", "quemadura", "inmovil"]);
    expect(panelCombate(c).luchadores.find((l) => l.nombre === "Kaito")!.efectos).toEqual(["Veneno"]);
  });
});

describe("Niebla y humo en todo el campo", () => {
  it("el mapa sabe si lo cubre todo; lo que tiene su sitio no cuenta", () => {
    const c = empezarCombate({ nombre: "Kaito", atributos: { FUE: 10, DES: 10, CCK: 10, INT: 10 }, cuerpo: { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 } }, [{ nombre: "Ren", atributos: { FUE: 10, DES: 10, CCK: 10, INT: 10 }, cuerpo: { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 } }]);
    prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 5 }], elementos: [] });
    const velo = () => panelCombate(c).mapa!.velo;
    expect(velo()).toBeUndefined();
    c.nubes = [{ tipo: "humo", tecnica: "Bomba de humo", origen: "x", de: "Ren", turnos: 2, centro: { x: 0, y: 5 }, radio: 3 }];
    expect(velo()).toBeUndefined();
    c.nubes.push({ tipo: "niebla_kiri", tecnica: "Kirigakure", origen: "KIRNIN", de: "Ren", turnos: null });
    expect(velo()).toBe("niebla");
    c.escena = { niebla: "humo" };
    expect(velo()).toBe("humo");
  });
});
