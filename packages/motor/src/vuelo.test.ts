import { describe, expect, it } from "vitest";

import { buscarParticipante, desactivarMantenida, empezarCombate, empujar, enVuelo, finDeTurno, metrosPorSegundo, mover, prepararEscenario, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";
import { panelCombate } from "./turnos.js";

// «Todo lo que vuele pasa por encima de obstáculos y cables» (Ivan, 23-12-2026).
const cuerpo = { salud: 10, velocidad: 20, tenketsu: 10, sigilo: 10 };
const atributos = { FUE: 10, DES: 20, CCK: 40, INT: 20 };
const tec = (id: string, efectos: [number | null, string][] = [], extra: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre: id, naturaleza: "Yang", nivel: 3, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })), ...extra });
const MURO = { nombre: "Muro", tipo: "obstaculo" as const, x: 0, y: 5, ancho: 10, largo: 1, altura: 10 };
const combate = () => {
  const c = empezarCombate({ nombre: "Aki", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo }, { nombre: "Kai", atributos, cuerpo, aliado: true }]);
  prepararEscenario(c, { posiciones: [{ nombre: "Aki", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 12 }, { nombre: "Kai", x: 2, y: 0 }], elementos: [MURO] });
  return { c, aki: buscarParticipante(c, "Aki")!, ren: buscarParticipante(c, "Ren")!, kai: buscarParticipante(c, "Kai")! };
};
const hilo = (c: ReturnType<typeof combate>["c"]) => {
  c.trampas = [{ id: 1, dueño: "Ren", nombre: "Alambre", carga: "kit", activacion: "hilo", sigilo: 99, x: 0, y: 3, radio: 1, desde: 0, vista: false, hilo: { desde: { x: -5, y: 3 }, hasta: { x: 5, y: 3 } } } as never];
};

describe("Volando", () => {
  it("es un efecto que dura lo que la técnica y sale en el panel", () => {
    const { c, aki } = combate();
    registrarTecnica(aki, tec("KUJA102E"), { porTurno: 35, combate: c });
    expect(enVuelo(aki)).toBe(true);
    expect(panelCombate(c)!.luchadores.find((p) => p.nombre === "Aki")!.efectos).toContain("Volando");
    finDeTurno(c);
    expect(enVuelo(aki)).toBe(true);
    desactivarMantenida(aki, "KUJA102E");
    expect(enVuelo(aki)).toBe(false);
  });

  it("pasa en línea recta sobre el muro y el hilo; a pie, el hilo lo para", () => {
    const uno = combate();
    hilo(uno.c);
    registrarTecnica(uno.aki, tec("INAV003R"), { porTurno: 20, combate: uno.c });
    expect(mover(uno.c, "Aki", { punto: { x: 0, y: 10 }, segundos: 1 })).toMatchObject({ resumen: expect.stringMatching(/10 m en 1 s/) });
    expect(uno.aki.pos).toMatchObject({ x: 0, y: 10 });
    const dos = combate();
    hilo(dos.c);
    mover(dos.c, "Aki", { punto: { x: 0, y: 4 }, segundos: 1 }, () => 0);
    expect(dos.aki.pos).toMatchObject({ x: 0, y: 3 });
  });

  it("un empuje sí lo estampa contra el muro (Ivan, 23-12-2026)", () => {
    const { c, aki, ren } = combate();
    aki.pos = { x: 0, y: 3 };
    ren.pos = { x: 0, y: 1 };
    registrarTecnica(aki, tec("KUJA102E"), { porTurno: 35, combate: c });
    expect(empujar(c, ren, aki, 8)!.daño).toBeGreaterThan(0);
    expect(aki.pos!.y).toBeLessThan(5);
  });

  it("Suketo vuela; los insectos de los Aburame pasan por encima del muro", () => {
    const { c, aki } = combate();
    registrarTecnica(aki, tec("ABUR001R", [[10, "de Daño"], [20, "de Rango"]]), { combate: c });
    expect(resolverAtaque(c, "Aki", "Ren", "ninguna")).toMatchObject({ daño: 10 });
    registrarTecnica(aki, tec("SUNFUU", [], { nombre: "Hebi Nami (Suketo)" }), { combate: c, porTurno: 15 });
    expect(enVuelo(aki)).toBe(true);
  });

  it("Keijūgan: solo el aliado, 2 turnos; Musoku Ryu vuela y Ryūseigun no", () => {
    const { c, aki, kai } = combate();
    registrarTecnica(aki, tec("IWADOT", [], { nivel: 2 }), { combate: c, aliados: [kai] });
    expect([enVuelo(aki), enVuelo(kai)]).toEqual([false, true]);
    finDeTurno(c);
    expect(enVuelo(kai)).toBe(true);
    finDeTurno(c);
    expect(enVuelo(kai)).toBe(false);
    registrarTecnica(aki, tec("TOKA303E", [], { variante: "Ryūseigun" }), { combate: c });
    expect(enVuelo(aki)).toBe(false);
    registrarTecnica(aki, tec("TOKA303E", [], { variante: "Musoku Ryu" }), { combate: c, porTurno: 75 });
    expect(enVuelo(aki)).toBe(true);
  });

  it("lleva pasajeros: Sabaku Fuyū va a su Control de Chakra −10 por persona; Pasajero hace falta en Fushichō", () => {
    const { c, aki, kai } = combate();
    registrarTecnica(aki, tec("JIKI202E"), { combate: c, porTurno: 10, aliados: [kai] });
    expect(enVuelo(kai)).toBe(true);
    expect(metrosPorSegundo(aki)).toBe(10); // (40 − 20) / 2
    desactivarMantenida(aki, "JIKI202E");
    finDeTurno(c);
    expect(enVuelo(kai)).toBe(false);
    registrarTecnica(aki, tec("INAV003R"), { combate: c, porTurno: 20, aliados: [kai] });
    expect(enVuelo(kai)).toBe(false);
    registrarTecnica(aki, tec("INAV003R", [], { pasajero: true }), { combate: c, porTurno: 20, aliados: [kai] });
    expect(enVuelo(kai)).toBe(true);
  });

  it("las abejas pasan por encima del muro; un proyectil corriente, no", () => {
    const { c, aki } = combate();
    registrarTecnica(aki, tec("KAMI101E", [[10, "de Daño"], [20, "de Rango"]]), { combate: c });
    expect(resolverAtaque(c, "Aki", "Ren", "ninguna")).toMatchObject({ daño: 10 });
    const dos = combate();
    registrarTecnica(dos.aki, tec("KATO002R", [[10, "de Daño"], [20, "de Rango"]]), { combate: dos.c });
    expect(resolverAtaque(dos.c, "Aki", "Ren", "ninguna")).toMatchObject({ daño: 0, resumen: expect.stringMatching(/Muro se interpone/) });
  });
});
