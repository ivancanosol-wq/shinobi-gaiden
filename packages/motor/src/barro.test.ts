import { describe, expect, it } from "vitest";

import { barroEn, buscarParticipante, describirEscenario, empezarCombate, enAgua, finDeTurno, frenoDeBarro, metrosPorSegundo, prepararEscenario, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";
import { aguaElectrica } from "./combate/electricidad.js";
import { enHielo, mover, type ElementoMapa } from "./combate/posiciones.js";

// Ivan, 24-12-2026: el barro «solo frena» y «queda debajo de lo que le echen».
const cuerpo = { salud: 30, velocidad: 20, tenketsu: 10, sigilo: 10 };
// CCK 40 → MCCK 2.
const atributos = { FUE: 20, DES: 30, CCK: 40, INT: 30 };
const lodo = (id = "KONDOT", radio = 5): ElementoMapa => ({ nombre: "Barro", tipo: "suelo", aspecto: "lodo", x: 0, y: 10, radio, jutsu: { de: "Kaito", id, turno: 1, turnos: null } }) as ElementoMapa;
const preparar = (suelo: ElementoMapa[], y = 10) => {
  const c = empezarCombate({ nombre: "Kaito", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo }]);
  prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", x: 0, y }], elementos: [] });
  c.mapa!.elementos.push(...suelo);
  return { c, k: buscarParticipante(c, "Kaito")!, r: buscarParticipante(c, "Ren")! };
};
const encima = (tipo: ElementoMapa["tipo"], aspecto?: ElementoMapa["aspecto"]): ElementoMapa => ({ nombre: "Encima", tipo, x: 0, y: 10, radio: 5, ...(aspecto ? { aspecto } : {}) });

describe("Barro", () => {
  it("quien lo pisa avanza una cuarta parte menos, salvo quien lo hizo", () => {
    const { c, k, r } = preparar([lodo()]);
    expect([metrosPorSegundo(k, c), metrosPorSegundo(r, c)]).toEqual([10, 7.5]);
    k.pos = { x: 0, y: 9 };
    expect(metrosPorSegundo(k, c)).toBe(10);
    expect(describirEscenario(c).join(" ")).toContain("en el barro");
    expect(mover(c, "Ren", { alejarse_de: "Kaito", metros: 9, segundos: 1 })).toMatchObject({ motivo: expect.stringContaining("frenado por el barro") });
  });

  it("no frena a quien vuela o está subido a algo, ni se suma a la arena", () => {
    const { c, r } = preparar([lodo()]);
    r.pos = { x: 0, y: 10, z: 3 };
    expect(frenoDeBarro(c, r)).toBe(1);
    r.pos = { x: 0, y: 10 };
    c.mapa!.suelo = "arena";
    expect(metrosPorSegundo(r, c)).toBe(7.5);
    r.efectos.push({ nombre: "Volando", valor: 0, nivel: null, turnos: null });
    expect(metrosPorSegundo(r, c)).toBe(10);
  });

  it("queda debajo de lo que le echen y sigue ahí cuando se va", () => {
    for (const [tipo, aspecto, frena] of [["agua", , 1], ["hielo", , 1], ["lava", , 1], ["suelo", "fuego", 0.75], ["suelo", "aceite", 0.75]] as [ElementoMapa["tipo"], ElementoMapa["aspecto"], number][]) {
      const { c, r } = preparar([lodo(), encima(tipo, aspecto)]);
      expect(frenoDeBarro(c, r), tipo).toBe(frena);
      if (tipo === "agua") expect(enAgua(c, r.pos)).toBe(true);
      if (tipo === "hielo") expect(enHielo(c, r.pos)).toBe(true);
      c.pendientes = [];
      finDeTurno(c);
      c.mapa!.elementos = c.mapa!.elementos.filter((e) => e.nombre !== "Encima");
      expect(barroEn(c, { x: 0, y: 10 }), tipo).toHaveLength(1);
    }
  });

  it("un Katon, un Suiton o un Hyōton no lo cambian, y un Raiton no pasa por él", () => {
    const { c, k, r } = preparar([lodo()]);
    for (const naturaleza of ["Katon", "Suiton", "Hyōton", "Raiton"]) {
      const t = { id: `X${naturaleza}`, nombre: naturaleza, naturaleza, nivel: 1, efectos: [{ valor: 1, tipo: "de Daño" }, { valor: 40, tipo: "de Rango" }, { valor: 2, tipo: "de Radio" }] } as TecnicaLanzada;
      registrarTecnica(k, t, { combate: c });
      resolverAtaque(c, "Kaito", "Ren", "ninguna");
      expect(c.mapa!.elementos.filter((e) => e.aspecto === "lodo"), naturaleza).toEqual([lodo()]);
    }
    expect(c.mapa!.elementos.some((e) => e.tipo === "hielo")).toBe(false);
    expect((c.pendientes ?? []).some((x) => aguaElectrica(c, x))).toBe(false);
    expect(frenoDeBarro(c, r)).toBe(0.75);
  });
});

describe("Lodo de Tsuchi Nurumashi", () => {
  it("paraliza [MCCKx2] a quien entra, mientras siga dentro, y no frena dos veces", () => {
    const { c, r } = preparar([lodo("DOTO301E", 2)], 16);
    expect(mover(c, "Ren", { punto: { x: 0, y: 11 }, segundos: 1 })).toMatchObject({ resumen: expect.stringContaining("4 de Parálisis") });
    expect(r.cuerpoActual.velocidad).toBe(16);
    expect(metrosPorSegundo(r, c)).toBe(8);
    finDeTurno(c);
    finDeTurno(c);
    expect(r.cuerpoActual.velocidad).toBe(16);
    mover(c, "Ren", { punto: { x: 0, y: 16 }, segundos: 1 });
    finDeTurno(c);
    expect(r.cuerpoActual.velocidad).toBe(20);
  });

  it("deja siempre 1 de Velocidad para salir andando", () => {
    const { c, r } = preparar([lodo("DOTO301E", 2)]);
    r.cuerpo.velocidad = r.cuerpoActual.velocidad = 3;
    finDeTurno(c);
    expect(r.cuerpoActual.velocidad).toBe(1);
    for (let i = 0; i < 2; i++) {
      expect(mover(c, "Ren", { alejarse_de: "Kaito", segundos: 3 })).toHaveProperty("resumen");
      finDeTurno(c);
    }
    expect(barroEn(c, r.pos)).toEqual([]);
    expect(r.cuerpoActual.velocidad).toBe(3);
  });

  it("a quien lo crea no le hace nada, tampoco dentro", () => {
    const { c, k } = preparar([]);
    registrarTecnica(k, { id: "DOTO301E", nombre: "Tsuchi Nurumashi", naturaleza: "Doton", nivel: 3, efectos: [{ valor: 4, tipo: "de Parálisis" }] }, { combate: c });
    expect(c.mapa!.elementos).toHaveLength(1);
    c.pendientes = [];
    k.pos = { x: c.mapa!.elementos[0]!.x, y: c.mapa!.elementos[0]!.y };
    finDeTurno(c);
    expect(k.cuerpoActual.velocidad).toBe(20);
  });
});
