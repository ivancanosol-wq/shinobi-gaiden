import { beforeEach, describe, expect, it, vi } from "vitest";

import { buscarParticipante, empezarCombate, finDeTurno, frenoDeHielo, prepararEscena, prepararEscenario, registrarTecnica, resolverAtaque, type ElementoMapa, type ResultadoAtaque, type TecnicaLanzada } from "./combate.js";
import { ajustarEscena } from "./combate/medidores.js";
import { enAgua, enHielo, metrosPorSegundo } from "./combate/posiciones.js";
import { anotarDeclaracion, cerrarTurno, panelCombate } from "./turnos.js";

// Suelo de hielo (normas 13.11; Ivan, 24-12-2026).
const azar = vi.spyOn(Math, "random");
beforeEach(() => void azar.mockReturnValue(0)); // sin críticos

const cuerpo = { salud: 60, velocidad: 20, tenketsu: 10, sigilo: 10 };
const atributos = { FUE: 20, DES: 30, CCK: 40, INT: 30 };
const charco: ElementoMapa = { nombre: "Charco", tipo: "agua", x: 0, y: 12, radio: 3 };
const rio: ElementoMapa = { nombre: "Río", tipo: "agua", x: 0, y: 12, ancho: 80, largo: 10 };
const tec = (id: string, naturaleza: string, efectos: [number | null, string][], mas: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre: id, naturaleza, nivel: 3, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })), ...mas });
const hyoton = (radio = 0, mas: Partial<TecnicaLanzada> = {}) => tec("HYOTXX", "Hyoton", [[10, "de Daño"], [50, "de Rango"], ...(radio ? [[radio, "de Radio"] as [number, string]] : [])], mas);
const katon = () => tec("KATO001R", "Katon", [[10, "de Daño"], [50, "de Rango"]]);

function campo(elementos: ElementoMapa[] = []) {
  const c = empezarCombate({ nombre: "Kaito", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo }]);
  for (const p of c.participantes) p.vida = p.vidaMax = 1000;
  const [k, r] = [buscarParticipante(c, "Kaito")!, buscarParticipante(c, "Ren")!];
  prepararEscena(k, [{ id: "YUKI101B", efectos: [] }]);
  prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 12 }], elementos: elementos.map((e) => ({ ...e })) });
  const lanza = (t: TecnicaLanzada) => {
    registrarTecnica(k, t, { combate: c });
    anotarDeclaracion(c, k);
    return resolverAtaque(c, "Kaito", "Ren", "ninguna") as ResultadoAtaque;
  };
  return { c, k, r, lanza, hielos: () => c.mapa!.elementos.filter((e) => e.tipo === "hielo") };
}
const muro = (x: number, y: number): ElementoMapa => ({ nombre: "Muro", tipo: "obstaculo", aspecto: "hielo", x, y, ancho: 1, largo: 1, altura: 2, jutsu: { id: "YUKI001R", de: "Kaito", turno: 1, resistencia: 80, entera: 80, turnos: null } });

describe("Congelar el agua", () => {
  it("un Hyōton congela entera el agua pequeña; quien estaba sumergido sale encima", () => {
    const { c, r, lanza, hielos } = campo([charco]);
    r.sumergido = true;
    expect(lanza(hyoton()).resumen).toMatch(/congela el agua/);
    expect(hielos()).toMatchObject([{ nombre: "Charco", radio: 3 }]);
    expect([enAgua(c, r.pos), enHielo(c, r.pos), r.sumergido]).toEqual([false, true, undefined]);
  });
  it("de un río largo, solo la zona que toca y 2,5 m más allá, sin salirse del agua", () => {
    const { c, lanza, hielos } = campo([rio]);
    lanza(hyoton(3));
    expect(hielos()).toHaveLength(1);
    expect(hielos()[0]!.contorno!.length).toBeGreaterThan(5);
    const en = (x: number, y = 12) => [enHielo(c, { x, y }), enAgua(c, { x, y })];
    expect([en(0), en(4.5), en(6.5), en(0, 6)]).toEqual([[true, false], [true, false], [false, true], [false, false]]);
    expect(panelCombate(c).mapa!.elementos.find((e) => e.tipo === "hielo")!.contorno).toBeDefined();
    // Volver a tocarla no pone otro trozo.
    finDeTurno(c);
    expect(hielos()).toHaveLength(1);
  });
  it("otro elemento o un Hyōton que cae fuera no congelan", () => {
    const { lanza, hielos } = campo([{ ...charco, y: 30 }]);
    lanza(hyoton(3));
    expect(hielos()).toEqual([]);
    const b = campo([charco]);
    b.lanza(tec("DOTOXX", "Doton", [[10, "de Daño"], [50, "de Rango"]]));
    expect(b.hielos()).toEqual([]);
  });
  it("si no da a nadie, congela donde se apuntó al cerrar el turno", () => {
    const { c, k, hielos } = campo([{ ...charco, y: -10 }]);
    registrarTecnica(k, hyoton(2, { centro: { x: 0, y: -10 } }), { combate: c });
    anotarDeclaracion(c, k);
    cerrarTurno(c);
    expect(hielos()).toHaveLength(1);
  });
  it("un muro de hielo de un jutsu congela el agua que toca; un bloque del lugar, no", () => {
    const a = campo([charco]);
    a.c.mapa!.elementos.push(muro(0, 8.5));
    finDeTurno(a.c);
    expect(a.hielos()).toHaveLength(1);
    const b = campo([charco, { ...muro(0, 8.5), jutsu: undefined }]);
    finDeTurno(b.c);
    expect(b.hielos()).toEqual([]);
  });
  it("sigue helada si el narrador repite el escenario", () => {
    const { c, lanza, hielos } = campo([charco]);
    lanza(hyoton());
    prepararEscenario(c, { elementos: [{ ...charco }] });
    expect(hielos()).toHaveLength(1);
  });
});

describe("Pisar el hielo", () => {
  it("frena una cuarta parte, salvo a los Yuki, que ganan 5 de Control de Chakra", () => {
    const { c, k, r } = campo([{ ...charco, tipo: "hielo" }]);
    expect([metrosPorSegundo(r, c), frenoDeHielo(c, r)]).toEqual([7.5, 0.75]);
    k.pos = { x: 0, y: 12 };
    ajustarEscena(c, k);
    expect(frenoDeHielo(c, k)).toBe(1);
    expect(k.efectos.find((e) => e.nombre === "Sobre hielo")?.valor).toBe(5);
    k.pos = { x: 0, y: 0 };
    ajustarEscena(c, k);
    expect(k.efectos.some((e) => e.nombre === "Sobre hielo")).toBe(false);
  });
});

describe("Derretirlo", () => {
  it("un Katon devuelve el agua, entera o el trozo", () => {
    for (const agua of [charco, rio]) {
      const { c, r, lanza, hielos } = campo([agua]);
      lanza(hyoton(3));
      expect(hielos()).toHaveLength(1);
      expect(lanza(katon()).resumen).toMatch(/derrite/);
      expect(hielos()).toEqual([]);
      expect(enAgua(c, r.pos)).toBe(true);
    }
  });
  it("las llamas y la lava también, y con la lava queda niebla densa; el hielo del lugar aguanta", () => {
    const a = campo([charco]);
    a.lanza(hyoton());
    a.c.zonas = [{ de: "Ren", tecnica: "Incendio", quemadura: 20, turnos: 3, sitios: [{ x: 0, y: 12, radio: 5 }] }];
    finDeTurno(a.c);
    expect(a.hielos()).toEqual([]);
    const b = campo([charco, { nombre: "Lava", tipo: "lava", x: 5, y: 12, radio: 2 }]);
    b.lanza(hyoton());
    finDeTurno(b.c);
    expect(b.hielos()).toEqual([]);
    expect(b.c.nubes).toMatchObject([{ tipo: "niebla" }]);
    const d = campo([{ ...charco, tipo: "hielo" }]);
    d.lanza(katon());
    expect(d.hielos()).toHaveLength(1);
  });
});
