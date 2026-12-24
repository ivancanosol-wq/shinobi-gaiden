import { beforeEach, describe, expect, it, vi } from "vitest";

import { buscarParticipante, empezarCombate, finDeTurno, mover, prepararEscenario, registrarTecnica, resolverAtaque, type ElementoMapa, type ResultadoAtaque, type TecnicaLanzada } from "./combate.js";
import { anotarDeclaracion, cerrarTurno, panelCombate } from "./turnos.js";

// El aceite del suelo arde con un Katon o con la lava, y Goemon deja su lago en llamas (Ivan, 24-12-2026).
const azar = vi.spyOn(Math, "random");
beforeEach(() => void azar.mockReturnValue(0)); // sin críticos

const cuerpo = { salud: 60, velocidad: 20, tenketsu: 10, sigilo: 10 };
const atributos = { FUE: 20, DES: 30, CCK: 40, INT: 30 }; // CCK 40 → MCCK 2 → [MCCKx2] = 4
const tec = (id: string, nombre: string, naturaleza: string, efectos: [number, string][], mas: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre, naturaleza, nivel: 3, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })), ...mas });
const aceite = () => tec("SUNSUI", "Sukiyu Senkan", "Suiton", [[1, "de Restricción"]]);
const katon = (mas: Partial<TecnicaLanzada> = {}) => tec("KATO002R", "Gōkakyū", "Katon", [[10, "de Daño"], [90, "de Rango"]], mas);
const goemon = (mas: Partial<TecnicaLanzada> = {}) => tec("SPGA303E", "Senpō: Goemon", "Senjutsu", [[80, "de Daño"], [20, "de Radio"]], mas);

function campo(elementos: ElementoMapa[] = [], yRen = 12, suelo?: "arena") {
  const c = empezarCombate({ nombre: "Kaito", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo }]);
  for (const p of c.participantes) {
    p.vida = p.vidaMax = 1000;
    p.chakra = p.chakraMax = 1000;
  }
  prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: yRen }], elementos });
  if (suelo) c.mapa!.suelo = suelo;
  const [k, r] = [buscarParticipante(c, "Kaito")!, buscarParticipante(c, "Ren")!];
  const declara = (t: TecnicaLanzada, p = k) => {
    registrarTecnica(p, t, { combate: c });
    anotarDeclaracion(c, p);
  };
  const lanza = (t: TecnicaLanzada, p = k) => {
    declara(t, p);
    return resolverAtaque(c, p.nombre, p === k ? "Ren" : "Kaito", "ninguna") as ResultadoAtaque;
  };
  return { c, k, r, declara, lanza };
}
const charcos = (c: ReturnType<typeof campo>["c"]) => c.mapa!.elementos.filter((e) => e.aspecto === "aceite").length;
const siguen = (avisos: string[]) => avisos.filter((a) => /sigue en las llamas/.test(a)).map((a) => a.split(" ")[0]);

describe("Aceite del suelo", () => {
  it("sin fuego se queda en el suelo; un Katon que cae en él lo prende 3 turnos, y quema a todos los de dentro", () => {
    const { c, k, r, lanza } = campo();
    registrarTecnica(r, aceite(), { combate: c });
    expect(siguen(finDeTurno(c))).toEqual([]);
    expect(charcos(c)).toBe(1);
    expect(lanza(katon()).resumen).toMatch(/se prende: arde en 30 m alrededor de \(0, 12\) durante 3 turnos: 4 de Lesión por Quemadura/);
    expect(charcos(c)).toBe(0);
    expect(panelCombate(c).mapa!.elementos).toContainEqual(expect.objectContaining({ aspecto: "fuego", x: 0, y: 12, radio: 30, nombre: expect.stringMatching(/^Aceite en llamas/) }));
    k.pos = { x: 0, y: -40 };
    expect([1, 2, 3, 4].map(() => siguen(finDeTurno(c)))).toEqual([["Ren"], ["Ren"], ["Ren"], []]);
  });

  it("un Katon que cae fuera no lo prende, ni otro elemento dentro", () => {
    const { c, r, lanza } = campo([], 50);
    c.mapa!.elementos.push({ nombre: "Aceite", tipo: "suelo", aspecto: "aceite", x: 0, y: 0, radio: 30 });
    lanza(katon());
    expect(charcos(c)).toBe(1);
    r.pos = { x: 0, y: 20 };
    lanza(tec("FUUT002R", "Fuuton", "Fuuton", [[10, "de Daño"], [90, "de Rango"]]));
    finDeTurno(c);
    expect(charcos(c)).toBe(1);
  });

  it("la lava lo prende al cerrar el turno, y un charco prende al que toca", () => {
    const { c } = campo([{ nombre: "Río de lava", tipo: "lava", x: 0, y: 60, ancho: 40, largo: 4 }]);
    c.mapa!.elementos.push({ nombre: "Lejos", tipo: "suelo", aspecto: "aceite", x: 0, y: 12, radio: 20 }, { nombre: "Junto", tipo: "suelo", aspecto: "aceite", x: 0, y: 45, radio: 14 });
    const avisos = finDeTurno(c);
    expect(charcos(c)).toBe(0);
    expect(avisos.filter((a) => /se prende/.test(a))).toHaveLength(2);
    expect(siguen(avisos)).toEqual(["Kaito", "Ren"]);
    expect(c.zonas!.map((z) => z.quemadura)).toEqual([30, 30]);
  });

  it("en la arena también arde 3 turnos", () => {
    const { c, r, lanza } = campo([], 12, "arena");
    registrarTecnica(r, aceite(), { combate: c });
    lanza(katon());
    expect(c.zonas![0]!.turnos).toBe(3);
  });

  it("un Katon apuntado al aceite, sin dar a nadie, lo prende al cerrar el turno", () => {
    const { c, declara } = campo([], 90);
    c.mapa!.elementos.push({ nombre: "Aceite", tipo: "suelo", aspecto: "aceite", x: 40, y: 0, radio: 5 });
    declara(katon({ centro: { x: 40, y: 0 } }));
    cerrarTurno(c);
    expect(charcos(c)).toBe(0);
    expect(c.zonas).toHaveLength(1);
  });
});

describe("Senpō: Goemon", () => {
  it("deja su lago ardiendo 3 turnos; quien sale, no se quema", () => {
    const { c, k, lanza } = campo([], 30);
    expect(lanza(goemon()).resumen).toMatch(/Queda un lago de aceite en llamas en 20 m alrededor de \(0, 30\) durante 3 turnos/);
    expect(c.zonas).toHaveLength(1);
    expect(c.zonas![0]).toMatchObject({ turnos: 3, quemadura: 4, aceite: true });
    expect(siguen(finDeTurno(c))).toEqual(["Ren"]);
    mover(c, "Ren", { punto: { x: 0, y: 51 }, segundos: 3 });
    expect(siguen(finDeTurno(c))).toEqual([]);
    expect(k.vida).toBe(1000);
  });

  it("lo deja una sola vez, y también si no da a nadie", () => {
    const { c, declara } = campo([], 90);
    declara(goemon({ centro: { x: 0, y: 40 } }));
    cerrarTurno(c);
    expect(c.zonas).toHaveLength(1);
    expect(c.zonas![0]!.sitios).toEqual([{ x: 0, y: 40, radio: 20 }]);
  });
});
