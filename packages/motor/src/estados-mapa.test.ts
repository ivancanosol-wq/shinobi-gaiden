import { describe, expect, it } from "vitest";

import { buscarParticipante, descubrirHilo, empezarCombate, estaInconsciente, finDeTurno, motivoInmovilizado, prepararEscenario, type TecnicaLanzada } from "./combate.js";
import { aplicarEfecto } from "./combate/ataque.js";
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
    expect(de("Ren")).toEqual(["inmovil", "quemadura", "sangrado"]);
    expect(panelCombate(c).luchadores.find((l) => l.nombre === "Kaito")!.efectos).toEqual(["Veneno"]);
  });
});

describe("Chapas de los estados (Ivan, 24-12-2026)", () => {
  const con = (...nombres: string[]) => {
    const c = empezarCombate({ nombre: "Kaito", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo }]);
    prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 8 }], elementos: [] });
    const ren = buscarParticipante(c, "Ren")!;
    for (const nombre of nombres) ren.efectos.push({ nombre, valor: 5, nivel: null, turnos: 3 });
    const { chapas, estados } = panelCombate(c).mapa!.posiciones.find((p) => p.nombre === "Ren")!;
    return { chapas, estados, ren, c };
  };

  it("primero lo que más importa, con los estados que antes no salían", () => {
    expect(con("Reducción de Fuerza", "Mareo", "Infección", "Control Mental").chapas).toEqual(["controlado", "infeccion", "mareo", "debil"]);
    expect(con("Restricción", "Bloqueo", "Desarmado", "Reducción de Visión", "Aceite inflamable", "Daño aumentado").chapas).toEqual(["vision", "vulnerable", "restriccion", "bloqueo", "desarmado", "aceite"]);
  });

  it("quien no puede moverse no lleva además que va lento, y el resto se junta", () => {
    expect(con("Reducción de Velocidad").chapas).toEqual(["lento"]);
    expect(con("Reducción de Velocidad", "Inmovilización", "Sangrado").chapas).toEqual(["inmovil", "sangrado"]);
    expect(con("Petrificación", "Inmovilización", "Parálisis", "Sangrado").chapas).toEqual(["piedra", "sangrado"]);
  });

  it("los segundos sin moverse se ven en el turno en que cuentan", () => {
    const { ren, c } = con();
    ren.segundosPerdidos = 2;
    expect(panelCombate(c).mapa!.posiciones.find((p) => p.nombre === "Ren")!.chapas).toEqual(["inmovil"]);
  });

  it("a una app sin actualizar solo le llegan los que conoce", () => {
    expect(con("Petrificación", "Pánico", "Mareo", "Sangrado").estados).toEqual(["inmovil", "sangrado", "confusion"]);
    expect(con("Mareo").estados).toBeUndefined();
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

  it("el hilo de un arma clavada sale si es tuya; el de un rival, ni en su sombra hasta que se descubre", () => {
    const c = campo();
    const sinArmas = panelCombate(c).mapa!.sombras.length;
    c.clavadas = [clavada(1, "Ren")];
    expect(panelCombate(c).mapa!.clavadas).toEqual([{ id: 1, nombre: "Kunai con Sello explosivo", x: 2, y: 2 }]);
    expect(panelCombate(c).mapa!.sombras).toHaveLength(sinArmas);
    c.clavadas = [{ ...clavada(1, "Ren"), hiloVisto: true }];
    expect(panelCombate(c).mapa!.clavadas![0]).toMatchObject({ hilo: { x: 0, y: 5 } });
    expect(panelCombate(c).mapa!.sombras).toHaveLength(sinArmas + 1);
    c.clavadas = [clavada(2, "Kaito")];
    expect(panelCombate(c).mapa!.clavadas![0]).toMatchObject({ nombre: "Kunai con Sello explosivo con Hilo metálico", hilo: { x: 0, y: 0 } });
    expect(panelCombate(c).mapa!.sombras).toHaveLength(sinArmas + 1);
  });

  it("el hilo de un rival se descubre al lanzar, por Sigilo", () => {
    const c = campo();
    const [kaito, ren] = [buscarParticipante(c, "Kaito")!, buscarParticipante(c, "Ren")!];
    const t = () => ({ id: "BUKI001R", nombre: "Ataque Arrojadizo", nivel: 1, naturaleza: "Bukijutsu", efectos: [], arrojadas: ["Kunai con Hilo metálico"] }) as unknown as TecnicaLanzada;
    const dados = (...v: number[]) => () => (v.shift()! - 0.5) / 20;
    const ve = t();
    expect(descubrirHilo(c, ren, ve, dados(2, 18))[0]).toMatch(/Kaito ve el hilo/);
    expect(ve.hiloVisto).toBe(true);
    const noVe = t();
    expect(descubrirHilo(c, ren, noVe, dados(18, 2))[0]).toMatch(/no lo cuentes/);
    expect(noVe.hiloVisto).toBe(false);
    // El tuyo no se tira, ni un arma sin hilo.
    expect(descubrirHilo(c, kaito, t())).toEqual([]);
    expect(descubrirHilo(c, ren, { ...t(), arrojadas: ["Kunai"] })).toEqual([]);
  });

  it("cada trampa dice lo que lleva, para dibujarla", () => {
    const c = campo();
    const trampa = { dueño: "Kaito", x: 1, y: 1, radio: 1, activacion: "pisar" as const, sigilo: 10, desde: 1 };
    c.trampas = [{ ...trampa, id: 1, nombre: "La del camino", carga: "kit", lleva: "Kunai" }, { ...trampa, id: 2, nombre: "Púas", carga: "tetsubishi" }];
    expect(panelCombate(c).mapa!.trampas.map((t) => t.objeto)).toEqual(["Kunai", "Tetsubishi"]);
  });
});

describe("Parálisis con la Velocidad a 0 (normas 6.2 y 14)", () => {
  it("deja inmóvil, no inconsciente, y al acabarse devuelve la Velocidad", () => {
    const c = empezarCombate({ nombre: "Kaito", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo }]);
    const ren = buscarParticipante(c, "Ren")!;
    aplicarEfecto(ren, { nombre: "Parálisis", valor: 25, nivel: null, turnos: 1 });
    expect(ren.cuerpoActual.velocidad).toBe(0);
    expect(estaInconsciente(ren)).toBe(false);
    expect(motivoInmovilizado(ren)).toMatch(/paralizado del todo/);
    finDeTurno(c);
    expect(ren.cuerpoActual.velocidad).toBe(20);
    expect(motivoInmovilizado(ren)).toBeNull();
  });

  it("otra cosa que deje la Velocidad a 0 sí deja inconsciente", () => {
    const c = empezarCombate({ nombre: "Kaito", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo }]);
    const ren = buscarParticipante(c, "Ren")!;
    aplicarEfecto(ren, { nombre: "Reducción de Velocidad", valor: 25, nivel: null, turnos: 2 });
    expect(estaInconsciente(ren)).toBe(true);
  });
});
