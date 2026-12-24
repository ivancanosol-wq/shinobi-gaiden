import { describe, expect, it } from "vitest";

import { buscarParticipante, efectosAlCuerpo, empezarCombate, finDeTurno, prepararEscenario, type TecnicaLanzada } from "./combate.js";
import { aplicarEfecto, conKugiri } from "./combate/ataque.js";

// Normas 14 (Ivan, 24-12-2026): si la técnica no dice cuánto dura, 1 turno, como la del Raiton.
const cuerpo = { salud: 60, velocidad: 20, tenketsu: 10, sigilo: 10 };
const atributos = { FUE: 20, DES: 30, CCK: 40, INT: 30 };
const una = (tipo: string, id?: string, mantiene?: string) => efectosAlCuerpo([{ valor: 4, tipo }], id, mantiene)[0]!;
const duelo = () => {
  const c = empezarCombate({ nombre: "Kaito", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo }]);
  return { c, kaito: buscarParticipante(c, "Kaito")!, ren: buscarParticipante(c, "Ren")! };
};

describe("Cuánto dura la Parálisis (normas 14)", () => {
  it("1 turno si no se dice, o lo que diga la técnica", () => {
    expect(una("de Parálisis").turnos).toBe(1);
    expect(una("de Parálisis por Electro").turnos).toBe(1);
    expect(una("de Parálisis (2 segundos)").turnos).toBe(1);
    expect(una("de Parálisis 2 turnos").turnos).toBe(2);
    expect(una("de Parálisis (2 turnos)").turnos).toBe(2);
    expect(una("de Parálisis", "HYOU202E").turnos).toBe(3);
  });

  it("al acabar el turno se recupera la Velocidad", () => {
    const { c, ren } = duelo();
    aplicarEfecto(ren, una("de Parálisis"));
    expect(ren.cuerpoActual.velocidad).toBe(16);
    finDeTurno(c);
    expect(ren.cuerpoActual.velocidad).toBe(20);
    expect(ren.efectos).toEqual([]);
  });

  it("la de una técnica mantenida dura mientras se mantenga y no se suma a sí misma", () => {
    const { c, kaito, ren } = duelo();
    kaito.mantenidas.push({ id: "SUZU303E", nombre: "Onkyou Rindou", porTurno: 0 });
    aplicarEfecto(ren, una("de Parálisis", "SUZU303E", "Kaito"));
    aplicarEfecto(ren, una("de Parálisis", "SUZU303E", "Kaito"));
    finDeTurno(c);
    expect(ren.cuerpoActual.velocidad).toBe(16);
    kaito.mantenidas = [];
    finDeTurno(c);
    expect(ren.cuerpoActual.velocidad).toBe(20);
  });

  it("Tsuchi Nurumashi: mientras siga en el lodo", () => {
    const { c, ren } = duelo();
    prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 8 }], elementos: [] });
    c.mapa!.elementos.push({ nombre: "Lodo", tipo: "suelo", x: 0, y: 8, radio: 2, aspecto: "lodo", jutsu: { id: "DOTO301E", de: "Kaito" } } as never);
    aplicarEfecto(ren, una("de Parálisis", "DOTO301E"));
    finDeTurno(c);
    expect(ren.cuerpoActual.velocidad).toBe(16);
    ren.pos = { x: 0, y: 20 };
    finDeTurno(c);
    expect(ren.cuerpoActual.velocidad).toBe(20);
  });

  it("Kugiri: del todo, 1 turno más o menos por cada punto de [MINT] de diferencia", () => {
    const { kaito, ren } = duelo();
    const t = { id: "ICHI003R", nombre: "Kugiri" } as TecnicaLanzada;
    const caer = () => conKugiri(kaito, ren, t, [una("de Parálisis en Turnos", "ICHI003R")]);
    expect(caer()).toMatchObject([{ valor: 20, turnos: 1 }]);
    kaito.atributos = { ...atributos, INT: 60 };
    expect(caer()[0]!.turnos).toBe(2);
    kaito.atributos = { ...atributos, INT: 10 };
    expect(caer()).toEqual([]);
  });
});
