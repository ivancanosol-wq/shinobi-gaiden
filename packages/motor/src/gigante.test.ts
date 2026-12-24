import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { atacaComoGigante, buscarParticipante, cambiarTamano, desactivarMantenida, empezarCombate, finDeTurno, metrosPorSegundo, motivoGigante, mover, prepararEscenario, registrarTecnica, type TecnicaLanzada } from "./combate.js";
import { invocar } from "./combate/invocaciones.js";
import { fichasDeJefes } from "./invocaciones.js";
import { panelCombate } from "./turnos.js";

// «Vale, hazlo así» y «si se interpone en su movimiento un árbol o una roca, los destruye» (Ivan, 23-12-2026).
const cuerpo = { salud: 10, velocidad: 20, tenketsu: 10, sigilo: 10 };
const atributos = { FUE: 10, DES: 20, CCK: 60, INT: 20 };
const tec = (id: string, extra: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre: id, naturaleza: "Yang", nivel: 1, efectos: [], ...extra });
const cosa = (nombre: string, y: number, mas = {}) => ({ nombre, tipo: "obstaculo" as const, x: 0, y, ancho: 2, largo: 2, altura: 10, ...mas });
const combate = (elementos: Parameters<typeof prepararEscenario>[1]["elementos"] = [], lugar?: number) => {
  const c = empezarCombate({ nombre: "Aki", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo }, { nombre: "Kai", atributos, cuerpo, aliado: true }, { nombre: "Shi", atributos, cuerpo, aliado: true }]);
  prepararEscenario(c, {
    posiciones: [{ nombre: "Aki", x: 0, y: 0 }, { nombre: "Ren", x: 20, y: 0 }, { nombre: "Kai", x: 5, y: 0 }, { nombre: "Shi", x: 8, y: 0 }],
    elementos,
    ...(lugar ? { lugar: { nombre: "Bosque", elementos: lugar } } : {}),
  });
  const de = (n: string) => buscarParticipante(c, n)!;
  return { c, aki: de("Aki"), ren: de("Ren"), kai: de("Kai"), shi: de("Shi") };
};
const gordo = (p: { recursos?: unknown }, valor: number) => { p.recursos = { Gordura: { valor, max: 30 } }; };

describe("Estado Gigante", () => {
  it("Chō Harite: gasta la Gordura, crece y la pierde turno a turno", () => {
    const { c, aki } = combate();
    gordo(aki, 4);
    expect(motivoGigante(c, aki, { id: "AKIM201E", nombre: "Chō Harite", naturaleza: "Yang" })).toMatch(/al menos 5/);
    gordo(aki, 5);
    registrarTecnica(aki, tec("AKIM201E"), { porTurno: 20, combate: c });
    expect(aki).toMatchObject({ tamano: "gigante", escudo: 70, gigante: { puntos: 5 } });
    expect(aki.recursos!.Gordura!.valor).toBe(0);
    expect(aki.altura).toBeCloseTo(6.7);
    expect(panelCombate(c)!.luchadores.find((p) => p.nombre === "Aki")!.efectos).toContain("Gigante");
    finDeTurno(c);
    expect(aki.gigante!.puntos).toBe(4);
    aki.escudo = 0;
    finDeTurno(c);
    expect(aki.gigante!.puntos).toBe(2);
    expect(aki.escudo).toBe(70);
    finDeTurno(c);
    finDeTurno(c);
    expect(aki.tamano ?? null).toBeNull();
    expect(aki.cuerpo).toEqual(cuerpo);
    expect(aki.altura).toBeUndefined();
    expect(aki.mantenidas).toEqual([]);
  });

  it("en esa forma, el Nikudan Sensha es la palma: no se mantiene y una vez por turno", () => {
    const { c, aki } = combate();
    gordo(aki, 9);
    registrarTecnica(aki, tec("AKIM201E"), { porTurno: 20, combate: c });
    const palma = tec("AKIM002R", { efectos: [{ valor: 60, tipo: "de Resistencia/Daño" }] });
    registrarTecnica(aki, palma, { porTurno: 15, combate: c });
    expect(palma.naturaleza).toBe("Taijutsu");
    expect(aki.mantenidas.map((m) => m.id)).toEqual(["AKIM201E"]);
    expect(aki.cooldowns.AKIM002R).toBe(1);
    finDeTurno(c);
    expect(aki.cooldowns.AKIM002R ?? 0).toBe(0);
  });

  it("Tate Eboshi: solo en el agua, y se deshace al salir", () => {
    const { c, aki } = combate([{ nombre: "Lago", tipo: "agua", x: 0, y: 0, radio: 5 }]);
    aki.recursos = { Hidratación: { valor: 12, max: 20 } };
    const t = { id: "HOZU201E", nombre: "Suiton: Tate Eboshi", naturaleza: "Suiton" };
    expect(motivoGigante(c, aki, t)).toBeNull();
    registrarTecnica(aki, tec("HOZU201E"), { porTurno: 20, combate: c });
    expect(aki.recursos!.Hidratación!.valor).toBe(2);
    expect(motivoGigante(c, aki, { id: "KATO001R", nombre: "Gōkakyū", naturaleza: "Katon" })).toMatch(/Tate Eboshi/);
    finDeTurno(c);
    expect(aki.tamano).toBe("gigante");
    aki.pos = { x: 0, y: 30 };
    expect(motivoGigante(c, aki, t)).toBeTruthy();
    finDeTurno(c);
    expect(aki.tamano ?? null).toBeNull();
  });

  it("Raijinga: 15 m, Velocidad CCK − 30 y solo técnicas Jiki; Sōtōrō también es Gigante", () => {
    const { c, aki, kai } = combate();
    registrarTecnica(aki, tec("JIKI203E"), { porTurno: 20, combate: c });
    expect(aki.altura).toBe(15);
    expect(metrosPorSegundo(aki)).toBe(15);
    expect(motivoGigante(c, aki, { id: "TAIJ001R", nombre: "Golpe", naturaleza: "Taijutsu" })).toMatch(/Jiki/);
    desactivarMantenida(aki, "JIKI203E");
    expect(aki.tamano ?? null).toBeNull();
    registrarTecnica(kai, tec("INUZ103E", { variante: "Sotoro" }), { porTurno: 20, combate: c });
    expect(kai.tamano).toBe("gigante");
  });

  it("Kyōyū Kankaku: el Akimichi ataca como Gigante hasta que caiga el Nara", () => {
    const { c, aki, kai, shi } = combate();
    gordo(kai, 20);
    registrarTecnica(aki, tec("YAMA303E"), { porTurno: 20, combate: c, aliados: [kai, shi] });
    expect(atacaComoGigante(c, kai)).toBe(true);
    expect(atacaComoGigante(c, shi)).toBe(false);
    shi.vida = 0;
    expect(atacaComoGigante(c, kai)).toBe(false);
  });

  it("jefes: Gigante desde 3 m", () => {
    const jefes = fichasDeJefes(readFileSync(new URL("../../../docs/personajes-del-mundo.md", import.meta.url), "utf8"));
    expect(jefes.filter((j) => (j.altura ?? 0) >= 3).map((j) => j.nombre).sort()).toEqual(["Genbu", "Gozan", "Hanzaki", "Katsuyu", "Kurohane"].map((n) => jefes.find((j) => j.nombre.includes(n))!.nombre).sort());
    const { c } = combate();
    invocar(c, "Aki", "Katsuyu", { jefe: jefes.find((j) => j.nombre.includes("Katsuyu"))!, familia: "Babosas", coste: 90, porTurno: 45 });
    expect(buscarParticipante(c, "Katsuyu")).toMatchObject({ tamano: "gigante", altura: 20 });
    invocar(c, "Kai", "Fukasaku", { jefe: jefes.find((j) => j.nombre === "Fukasaku")!, familia: "Gama", coste: 90, porTurno: 45 });
    expect(buscarParticipante(c, "Fukasaku")!.tamano ?? null).toBeNull();
  });

  it("al moverse destruye árboles y rocas en línea recta; quien estaba encima cae", () => {
    const { c, aki, kai } = combate([cosa("Árbol", 4), cosa("Roca", 7), cosa("Pino", 4, { x: 30 })], 3);
    kai.pos = { x: 0, y: 4, z: 10 };
    cambiarTamano(aki, "gigante");
    const r = mover(c, "Aki", { punto: { x: 0, y: 10 }, segundos: 1 });
    expect(r).toMatchObject({ resumen: expect.stringMatching(/10 m en 1 s.*destruye Árbol, Roca.*Kai/) });
    expect(aki.pos).toMatchObject({ x: 0, y: 10 });
    expect(c.mapa!.elementos.map((e) => e.nombre)).toEqual(["Pino"]);
    expect(c.mapa).toMatchObject({ delLugar: 1, derribados: ["Árbol", "Roca"] });
    expect(kai.cayendo).toMatchObject({ suelo: { x: 0, y: 4 } });
  });

  it("un muro sí lo frena, y quien no es Gigante no destruye nada", () => {
    const { c, aki } = combate([cosa("Muro", 5, { ancho: 10, largo: 1 })]);
    cambiarTamano(aki, "gigante");
    mover(c, "Aki", { punto: { x: 0, y: 10 }, segundos: 1 });
    expect(aki.pos).not.toMatchObject({ x: 0, y: 10 });
    const dos = combate([cosa("Árbol", 5)]);
    mover(dos.c, "Aki", { punto: { x: 0, y: 10 }, segundos: 1 });
    expect(dos.c.mapa!.elementos).toHaveLength(1);
  });
});
