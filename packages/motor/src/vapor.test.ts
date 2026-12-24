import { beforeEach, describe, expect, it, vi } from "vitest";

import { buscarParticipante, cambiarEscena, empezarCombate, finDeTurno, nieblaDelLugar, prepararEscenario, reduccionVision, registrarTecnica, resolverAtaque, type ElementoMapa, type ResultadoAtaque, type TecnicaLanzada } from "./combate.js";
import { verterAgua } from "./combate/fuentes.js";
import { anotarDeclaracion, cerrarTurno, panelCombate } from "./turnos.js";

// Niebla clara, y el agua que apaga el suelo ardiendo (normas 13.11 y 14; Ivan, 24-12-2026).
const azar = vi.spyOn(Math, "random");
beforeEach(() => void azar.mockReturnValue(0)); // sin críticos

const cuerpo = { salud: 60, velocidad: 20, tenketsu: 10, sigilo: 10 };
const atributos = { FUE: 20, DES: 30, CCK: 40, INT: 30 };
const lago = (y: number, radio = 3): ElementoMapa => ({ nombre: "Lago", tipo: "agua", x: 0, y, radio });
const tec = (id: string, naturaleza: string, efectos: [number | null, string][], mas: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre: id, naturaleza, nivel: 3, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })), ...mas });
const suiton = (radio = 0, mas: Partial<TecnicaLanzada> = {}) => tec("SUIT003R", "Suiton", [[10, "de Daño"], [50, "de Rango"], ...(radio ? [[radio, "de Radio"] as [number, string]] : [])], mas);
const katon = (mas: Partial<TecnicaLanzada> = {}) => tec("KATO001R", "Katon", [[10, "de Daño"], [50, "de Rango"]], mas);

function campo(elementos: ElementoMapa[] = [], yRen = 12) {
  const c = empezarCombate({ nombre: "Kaito", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo }]);
  for (const p of c.participantes) p.vida = p.vidaMax = 1000;
  prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: yRen }], elementos });
  const [k, r] = [buscarParticipante(c, "Kaito")!, buscarParticipante(c, "Ren")!];
  const lanza = (t: TecnicaLanzada, p = k) => {
    registrarTecnica(p, t, { combate: c });
    anotarDeclaracion(c, p);
    return resolverAtaque(c, p.nombre, p === k ? "Ren" : "Kaito", "ninguna") as ResultadoAtaque;
  };
  const arde = (y: number, radio: number) => (c.zonas = [{ de: "Ren", tecnica: "Incendio", quemadura: 20, turnos: 3, sitios: [{ x: 0, y, radio }] }]);
  const vapores = () => (c.nubes ?? []).filter((n) => n.origen === "AGUA_Y_FUEGO");
  return { c, k, r, lanza, arde, vapores };
}
const quemadura = (p: { efectos: { nombre: string }[] }) => p.efectos.some((e) => e.nombre === "Lesión");

describe("Niebla clara", () => {
  const enKiri = () => {
    const x = campo();
    x.r.aldea = "kiri";
    prepararEscenario(x.c, { posiciones: [], elementos: [], lugar: { nombre: "Puerto", elementos: 0 }, niebla: true });
    return x;
  };
  it("la natural de Kiri quita 5, nada a los de Kiri ni a un dōjutsu", () => {
    const { c, k, r } = enKiri();
    finDeTurno(c);
    expect([reduccionVision(k), reduccionVision(r)]).toEqual([5, 0]);
    expect(panelCombate(c).mapa).toMatchObject({ velo: "niebla", veloClaro: true });
    k.mantenidas.push({ id: "UCHI101B", nombre: "Sharingan", porTurno: 0 });
    expect(reduccionVision(k)).toBe(0);
  });
  it("si el narrador la marca antes o después, también es clara; fuera de Kiri, densa", () => {
    const { c, k } = campo();
    cambiarEscena(c, { niebla: "niebla" });
    expect(reduccionVision(k)).toBe(10);
    expect(nieblaDelLugar(c, "niebla")).toBe("niebla");
    prepararEscenario(c, { posiciones: [], elementos: [], lugar: { nombre: "Puerto", elementos: 0 }, niebla: true });
    finDeTurno(c);
    expect(reduccionVision(k)).toBe(5);
    expect(nieblaDelLugar(c, "niebla")).toBe("niebla_clara");
    expect(nieblaDelLugar(c, "humo")).toBe("humo");
  });
  it("con niebla densa encima, cuenta la densa", () => {
    const { c, k } = enKiri();
    registrarTecnica(k, tec("HEIZ001R", "Ninjutsu", []), { combate: c });
    expect(reduccionVision(k)).toBe(10);
    expect(panelCombate(c).mapa!.veloClaro).toBeUndefined();
  });
});

describe("El agua apaga el suelo ardiendo donde lo toca", () => {
  it("un Suiton apaga lo que moja y el resto sigue ardiendo", () => {
    const { c, r, k, lanza, arde, vapores } = campo();
    arde(12, 8);
    expect(lanza(suiton(2)).resumen).toMatch(/apaga el suelo/);
    expect(c.zonas![0]!.sitios![0]!.huecos).toEqual([{ x: 0, y: 12, radio: 2 }]);
    expect(panelCombate(c).mapa!.elementos.find((e) => e.aspecto === "fuego")!.huecos).toHaveLength(1);
    k.pos = { x: 0, y: 7 };
    r.efectos = [];
    finDeTurno(c);
    expect([quemadura(r), quemadura(k)]).toEqual([false, true]);
    expect(vapores()).toMatchObject([{ tipo: "niebla_clara", turnos: 1, radio: 4.5, centro: { x: 0, y: 12 } }]);
    expect(reduccionVision(r)).toBe(5);
    expect(panelCombate(c).mapa!.areas).toContainEqual(expect.objectContaining({ aspecto: "niebla", clara: true, radio: 4.5 }));
    // Ya apagado, no levanta más.
    finDeTurno(c);
    expect(vapores()).toEqual([]);
  });
  it("si lo moja todo, deja de arder; si cae lejos o es de otro elemento, no", () => {
    const { c, lanza, arde } = campo();
    arde(12, 2);
    lanza(katon());
    expect(c.zonas![0]!.sitios![0]!.huecos).toBeUndefined();
    lanza(suiton(3));
    expect(c.zonas).toEqual([]);
    arde(30, 2);
    lanza(suiton(3));
    expect(c.zonas).toHaveLength(1);
  });
  it("un cono apaga lo que cubre", () => {
    const { c, lanza, arde } = campo();
    arde(5, 5);
    lanza(tec("SUITXX", "Suiton", [[10, "de Daño"], [20, "de Rango"]], { forma: { cono: 30 } } as Partial<TecnicaLanzada>));
    expect(c.zonas![0]!.sitios![0]!.huecos![0]!.puntos).toHaveLength(3);
  });
  it("sin dar a nadie, cae donde se apuntó", () => {
    const { c, k, arde } = campo();
    arde(-10, 6);
    registrarTecnica(k, suiton(2, { centro: { x: 0, y: -10 } }), { combate: c });
    anotarDeclaracion(c, k);
    cerrarTurno(c);
    expect(c.zonas![0]!.sitios![0]!.huecos).toEqual([{ x: 0, y: -10, radio: 2 }]);
  });
  it("el agua del mapa apaga lo que cubre, y la que se vierte también", () => {
    const { c, k, arde, vapores } = campo([lago(10)]);
    arde(6, 4);
    finDeTurno(c);
    expect(c.zonas![0]!.sitios![0]!.huecos).toMatchObject([{ x: 0, y: 10, radio: 3 }]);
    expect(vapores()).toHaveLength(1);
    expect(verterAgua(c, k, { x: 0, y: 3 }, 1).join(" ")).toMatch(/apaga el suelo/);
  });
  it("también apaga el aceite en llamas", () => {
    const { c, lanza, arde } = campo();
    arde(12, 8);
    c.zonas![0]!.aceite = true;
    lanza(suiton(2));
    expect(c.zonas![0]!.sitios![0]!.huecos).toHaveLength(1);
  });
  it("la niebla tiene la forma de lo que se toca, no la de un círculo (Ivan, 24-12-2026)", () => {
    // Un río de 6 m que pilla solo el borde izquierdo del incendio: de x −8 a −6.
    const { c, k, arde, vapores } = campo([{ nombre: "Río", tipo: "agua", x: -9, y: 8, ancho: 6, largo: 40 }]);
    arde(11, 8);
    finDeTurno(c);
    expect(vapores()).toHaveLength(1);
    const en = (x: number, y: number) => (prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x, y }] }), reduccionVision(k));
    expect([en(-7, 11), en(-6, 15), en(-4, 11), en(-10, 11)]).toEqual([5, 5, 5, 5]);
    expect([en(-3, 11), en(-11, 11), en(-7, 20), en(0, 11)]).toEqual([0, 0, 0, 0]);
    expect(panelCombate(c).mapa!.areas!.find((a) => a.clara)!.contorno!.length).toBeGreaterThan(8);
  });
  it("no apaga la lava ni la vuelve niebla clara", () => {
    const { c, vapores } = campo([lago(10)]);
    c.zonas = [{ de: "Ren", tecnica: "Lava", quemadura: 20, turnos: 3, lava: true, sitios: [{ x: 0, y: 8, radio: 2 }] }];
    finDeTurno(c);
    expect(c.zonas[0]!.sitios![0]!.huecos).toBeUndefined();
    expect(vapores()).toEqual([]);
  });
});

describe("Técnicas de agua y de fuego", () => {
  it("un Katon que da en el agua levanta niebla clara; en seco, no", () => {
    const a = campo([lago(12)]);
    a.lanza(katon());
    finDeTurno(a.c);
    expect(a.vapores()).toHaveLength(1);
    const b = campo([lago(30)]);
    b.lanza(katon());
    finDeTurno(b.c);
    expect(b.vapores()).toEqual([]);
  });
  it("un Katon contra un Suiton se resuelve como un choque, y donde chocan hay niebla clara", () => {
    const con = campo();
    registrarTecnica(con.r, suiton(), { combate: con.c });
    anotarDeclaracion(con.c, con.r);
    registrarTecnica(con.k, katon(), { combate: con.c });
    const choque = resolverAtaque(con.c, "Ren", "Kaito", "choque") as ResultadoAtaque;
    expect(choque.resumen).toMatch(/choca|choque|anula|supera/i);
    finDeTurno(con.c);
    expect(con.vapores()).toHaveLength(1);
  });
  it("un Katon contra un muro de agua", () => {
    const muro = { nombre: "Muro de agua", tipo: "obstaculo", aspecto: "agua", x: 0, y: 6, ancho: 4, largo: 1, altura: 2, jutsu: { id: "KIRSUI", de: "Ren", turno: 1, resistencia: 80, entera: 80, turnos: 1 } } as ElementoMapa;
    const { c, lanza, vapores } = campo([muro]);
    lanza(katon());
    finDeTurno(c);
    expect(vapores()).toHaveLength(1);
  });
});
