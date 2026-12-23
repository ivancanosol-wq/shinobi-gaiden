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

describe("Las armas y sus hilos en el mapa", () => {
  const cuerpoIgual = { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
  const iguales = { FUE: 10, DES: 20, CCK: 10, INT: 10 };
  const campo = () => {
    const c = empezarCombate({ nombre: "Kaito", atributos: iguales, cuerpo: cuerpoIgual }, [{ nombre: "Ren", atributos: iguales, cuerpo: cuerpoIgual }]);
    prepararEscenario(c, { sol: "norte", posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 5 }], elementos: [] });
    c.escena = { momento: "dia" };
    return c;
  };
  const clavada = (id: number, de: string) => ({ id, desde: 1, nombre: "Kunai con Sello explosivo con Hilo metálico", de, x: 2, y: 2 });

  it("el hilo de un arma clavada sale si es tuya; el de un rival, ni en su sombra (tiene su Sigilo)", () => {
    const c = campo();
    const sinArmas = panelCombate(c).mapa!.sombras.length;
    c.clavadas = [clavada(1, "Ren")];
    expect(panelCombate(c).mapa!.clavadas).toEqual([{ id: 1, nombre: "Kunai con Sello explosivo", x: 2, y: 2 }]);
    expect(panelCombate(c).mapa!.sombras).toHaveLength(sinArmas);
    c.clavadas = [clavada(2, "Kaito")];
    expect(panelCombate(c).mapa!.clavadas![0]).toMatchObject({ nombre: "Kunai con Sello explosivo con Hilo metálico", hilo: { x: 0, y: 0 } });
    expect(panelCombate(c).mapa!.sombras).toHaveLength(sinArmas + 1);
  });

  it("cada trampa dice lo que lleva, para dibujarla", () => {
    const c = campo();
    const trampa = { dueño: "Kaito", x: 1, y: 1, radio: 1, activacion: "pisar" as const, sigilo: 10, desde: 1 };
    c.trampas = [{ ...trampa, id: 1, nombre: "La del camino", carga: "kit", lleva: "Kunai" }, { ...trampa, id: 2, nombre: "Púas", carga: "tetsubishi" }];
    expect(panelCombate(c).mapa!.trampas.map((t) => t.objeto)).toEqual(["Kunai", "Tetsubishi"]);
  });
});
