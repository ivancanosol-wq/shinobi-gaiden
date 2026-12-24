import { beforeEach, describe, expect, it, vi } from "vitest";
import { liquidosAlFinal, seguirCayendo } from "./combate/huecos.js";

import { buscarParticipante, empezarCombate, estructurasDeHielo, finDeTurno, mover, motivoCooldown, prepararEscenario, registrarTecnica, type ElementoMapa, type TecnicaLanzada } from "./combate.js";
import { enAgua, enHielo, metrosPorSegundo } from "./combate/posiciones.js";
import { planearPJ, seguirPlan } from "./combate/plan.js";
import { panelCombate } from "./turnos.js";

// Los Yuki en el hielo (Ivan, 24-12-2026): Kōri Shunpō, Shunshin No Kōri y Kōri No Ryōiki.
const azar = vi.spyOn(Math, "random");
beforeEach(() => void azar.mockReturnValue(0));

const cuerpo = { salud: 60, velocidad: 20, tenketsu: 10, sigilo: 10 };
const atributos = { FUE: 20, DES: 60, CCK: 80, INT: 30 }; // MDES 3, MCCK 4
const shunpo = (): TecnicaLanzada => ({ id: "YUKI002R", nombre: "Hyōton: Kōri Shunpō", naturaleza: "Hyoton", nivel: 0, efectos: [{ valor: 3, tipo: "de Velocidad" }] });
const tate = (): TecnicaLanzada => ({ id: "YUKI001R", nombre: "Hyōton: Kōri No Tate", naturaleza: "Hyoton", nivel: 1, efectos: [{ valor: 40, tipo: "de Resistencia" }, { valor: 9, tipo: "de Estructuras Simultaneas" }] });
const placa = (n: number, x = 0, y = 0, radio = 2): ElementoMapa => ({ nombre: `Placa ${n}`, tipo: "hielo", x, y, radio });

function campo(especialidades: string[], elementos: ElementoMapa[] = [], ren = { x: 0, y: 30 }) {
  const c = empezarCombate({ nombre: "Kaito", atributos, cuerpo, especialidades }, [{ nombre: "Ren", atributos, cuerpo }]);
  const [k, r] = [buscarParticipante(c, "Kaito")!, buscarParticipante(c, "Ren")!];
  k.especialidades = especialidades;
  prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", ...ren }], elementos });
  return { c, k, r };
}

describe("Kōri Shunpō", () => {
  it("desde cualquier suelo de hielo suma su Velocidad al moverse, solo ese turno", () => {
    const { c, k } = campo([], [placa(1)]);
    expect(metrosPorSegundo(k, c)).toBe(10);
    registrarTecnica(k, shunpo(), { combate: c });
    expect(metrosPorSegundo(k, c)).toBe(11.5);
    expect(mover(c, "Kaito", { punto: { x: 11.5, y: 0 }, segundos: 1 })).toHaveProperty("resumen");
    expect(metrosPorSegundo(k, c)).toBe(10); // ya no sale desde el hielo
    finDeTurno(c);
    expect(k.shunpo).toBeUndefined();
  });
  it("también junto a un bloque de hielo; en tierra, solo salta más lejos", () => {
    const bloque: ElementoMapa = { nombre: "Bloque", tipo: "obstaculo", aspecto: "hielo", x: 0, y: -1.2, ancho: 1, largo: 1, altura: 2 };
    const a = campo([], [bloque]);
    registrarTecnica(a.k, shunpo(), { combate: a.c });
    expect(metrosPorSegundo(a.k, a.c)).toBe(11.5);
    const b = campo([]);
    expect(panelCombate(b.c).mapa!.tu!.salto).toBe(5);
    registrarTecnica(b.k, shunpo(), { combate: b.c });
    expect([metrosPorSegundo(b.k, b.c), panelCombate(b.c).mapa!.tu!.salto]).toEqual([10, 10]);
  });
  it("no tiene cooldown", () => {
    const { c, k } = campo([]);
    registrarTecnica(k, shunpo(), { combate: c });
    expect(motivoCooldown(k, "YUKI002R")).toBeNull();
  });
  it("en las ventanas del turno, el movimiento cuenta con él y espera a que se lance", () => {
    const { c, k } = campo([], [placa(1)]);
    const lanza = { id: "YUKI002R", nombre: "Kōri Shunpō", apunta: false, mejoras: [{ indice: 0, nombre: "3 de Velocidad" }] };
    expect(planearPJ(c, { reacciones: [], mover: { x: 39, y: 0 }, cuando: "antes" })).toHaveProperty("motivo");
    expect(planearPJ(c, { reacciones: [], mover: { x: 39, y: 0 }, cuando: "antes", acciones: [lanza] })).toHaveProperty("resumen");
    expect(seguirPlan(c)).toBeNull();
    const t = shunpo();
    t.efectos[0]!.valor = 6;
    expect(registrarTecnica(k, t, { combate: c }).join(" ")).toMatch(/39 m en 3 s/);
    expect(k.pos).toMatchObject({ x: 39, y: 0 });
  });
});

describe("Hielo, huecos y caídas", () => {
  const grieta: ElementoMapa = { nombre: "Grieta", tipo: "suelo", aspecto: "grieta", x: 0, y: 5, ancho: 40, largo: 9, hondo: 20 };
  const cae = (elementos: ElementoMapa[], z = 0) => {
    const x = campo([], elementos);
    x.k.vida = x.k.vidaMax = 1000;
    x.k.pos = { x: 0, y: 0, z: 10 };
    x.k.cayendo = { metros: 10, suelo: { x: 0, y: 0, ...(z ? { z } : {}) }, puede: true };
    x.k.defendidos = 3; // sin movimiento para caer de pie
    return x;
  };
  it("lanzado mientras cae sobre hielo, la mitad del daño; en tierra o sin lanzarlo, todo", () => {
    const daño = (elementos: ElementoMapa[], lanza: boolean) => {
      const { c, k } = cae(elementos);
      if (lanza) registrarTecnica(k, shunpo(), { combate: c });
      seguirCayendo(c);
      return 1000 - k.vida;
    };
    expect([daño([placa(1)], true), daño([], true), daño([placa(1)], false)]).toEqual([10, 20, 20]);
  });
  it("el fondo de un hueco solo es de hielo con el Ryōiki", () => {
    const a = cae([grieta], -20);
    registrarTecnica(a.k, shunpo(), { combate: a.c });
    expect(a.k.aterriza).toBeUndefined();
    a.c.mapa!.helado = ["Kaito"];
    registrarTecnica(a.k, shunpo(), { combate: a.c });
    expect(a.k.aterriza).toMatchObject({ mitad: true });
  });
  it("con el Kōri Shunpō salta una grieta que con su salto normal no puede", () => {
    const salta = (lanza: boolean) => {
      const { c, k } = campo([], [grieta]);
      if (lanza) registrarTecnica(k, shunpo(), { combate: c });
      return (mover(c, "Kaito", { punto: { x: 0, y: 10 }, segundos: 1 }) as { resumen?: string }).resumen !== undefined && Math.abs(k.pos!.y - 10) < 0.1;
    };
    expect([salta(true), salta(false)]).toEqual([true, false]);
  });
  it("el agua helada no cae en el hueco que toca; derretida, sí", () => {
    const { c } = campo([], [{ ...grieta, x: 20 }]);
    const lago: ElementoMapa = { nombre: "Charco", tipo: "hielo", deAgua: true, x: 20, y: 0, radio: 2, jutsu: { de: "Ren", id: "SUI", turno: 1, turnos: null } };
    c.mapa!.elementos.push(lago);
    expect(liquidosAlFinal(c)).toEqual([]);
    lago.tipo = "agua";
    expect(liquidosAlFinal(c).join(" ")).toMatch(/Charco cae en Grieta/);
  });
});

describe("Shunshin No Kōri", () => {
  const placas = [placa(1), placa(2, 4, 0, 1)];
  it("de hielo a hielo y a la espalda del rival, puede ocultarse sin gastar acción", () => {
    const { c, k, r } = campo(["YUKI201E"], placas);
    r.mira = { x: 0, y: 1 };
    expect((mover(c, "Kaito", { punto: { x: 4, y: 0 }, segundos: 1 }) as { resumen: string }).resumen).toMatch(/pierden de vista/);
    expect(k.saltoDeHielo).toBe(true);
  });
  it("a la vista del rival, fuera del hielo o sin la especialidad, no", () => {
    const a = campo(["YUKI201E"], placas);
    a.r.mira = { x: 0, y: -1 };
    expect((mover(a.c, "Kaito", { punto: { x: 4, y: 0 }, segundos: 1 }) as { resumen: string }).resumen).toMatch(/a la vista de Ren/);
    for (const { c, k, r } of [campo(["YUKI201E"], [placa(1)]), campo([], placas)]) {
      r.mira = { x: 0, y: 1 };
      mover(c, "Kaito", { punto: { x: 4, y: 0 }, segundos: 1 });
      expect(k.saltoDeHielo).toBeUndefined();
    }
  });
});

describe("Kōri No Ryōiki", () => {
  const cuatro = [1, 2, 3, 4].map((n) => placa(n, 20 * n, 40));
  const rio: ElementoMapa = { nombre: "Río", tipo: "agua", x: 0, y: 30, ancho: 60, largo: 6 };
  it("con 5 estructuras, contando las superficies heladas, se hiela todo el suelo; al faltar una, vuelve", () => {
    const { c, k, r } = campo(["YUKI202E"], [...cuatro, rio]);
    expect(c.mapa!.helado).toBeUndefined();
    expect(enAgua(c, r.pos)).toBe(true);
    const notas = registrarTecnica(k, tate(), { combate: c });
    expect(notas.join(" ")).toMatch(/todo el suelo del escenario se hiela/);
    expect(estructurasDeHielo(c, k)).toBe(5); // el río helado por la técnica no cuenta
    expect([enHielo(c, { x: -50, y: -50 }), enAgua(c, r.pos), enHielo(c, r.pos)]).toEqual([true, false, true]);
    expect([metrosPorSegundo(k, c), r.cuerpoActual.velocidad, k.cuerpoActual.velocidad]).toEqual([11.5, 17, 20]);
    expect(panelCombate(c).mapa!.suelo).toBe("hielo");
    // No se acumula al pasar los turnos.
    finDeTurno(c);
    expect(r.cuerpoActual.velocidad).toBe(17);
    c.mapa!.elementos = c.mapa!.elementos.filter((e) => e.nombre !== "Placa 1");
    finDeTurno(c);
    expect([c.mapa!.helado, r.cuerpoActual.velocidad, enAgua(c, r.pos), metrosPorSegundo(k, c)]).toEqual([undefined, 20, true, 10]);
  });
  it("sin la especialidad, con muros de otro o con el Yuki inconsciente, no", () => {
    const a = campo([], cuatro);
    registrarTecnica(a.k, tate(), { combate: a.c });
    expect(a.c.mapa!.helado).toBeUndefined();
    const b = campo(["YUKI202E"], cuatro);
    registrarTecnica(b.r, tate(), { combate: b.c });
    expect(b.c.mapa!.helado).toBeUndefined();
    const d = campo(["YUKI202E"], cuatro);
    registrarTecnica(d.k, tate(), { combate: d.c });
    d.k.vida = 0;
    finDeTurno(d.c);
    expect(d.c.mapa!.helado).toBeUndefined();
  });
  it("el Hyōgan Dōmu vale por [MCCKx2] y se suma al Kōri Shunpō; la lava no se hiela", () => {
    const { c, k } = campo(["YUKI202E", "YUKI302E"], [{ nombre: "Lava", tipo: "lava", x: 30, y: 0, radio: 3 }]);
    registrarTecnica(k, { id: "YUKI302E", nombre: "Hyōgan Dōmu", naturaleza: "Hyoton", nivel: 1, efectos: [] }, { combate: c });
    expect([estructurasDeHielo(c, k), c.mapa!.helado]).toEqual([8, ["Kaito"]]);
    registrarTecnica(k, shunpo(), { combate: c });
    expect([metrosPorSegundo(k, c), enHielo(c, { x: 30, y: 0 })]).toEqual([13, false]);
  });
});
