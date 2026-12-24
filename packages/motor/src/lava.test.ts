import { beforeEach, describe, expect, it, vi } from "vitest";

import { buscarParticipante, cambiarEscena, empezarCombate, enLava, entraEnLava, finDeTurno, mover, prepararEscena, prepararEscenario, registrarTecnica, resolverAtaque, visionDeEscena, type ElementoMapa, type ResultadoAtaque, type TecnicaLanzada } from "./combate.js";
import { verterAgua } from "./combate/fuentes.js";
import { empujar } from "./combate/posiciones.js";
import { escenarioDe } from "./escenarios.js";
import { anotarDeclaracion, cerrarTurno, panelCombate } from "./turnos.js";

// La lava como terreno (normas 13.11; Ivan, 24-12-2026: «una mezcla entre fuego y tierra»).
const azar = vi.spyOn(Math, "random");
beforeEach(() => void azar.mockReturnValue(0)); // sin críticos

const cuerpo = { salud: 60, velocidad: 20, tenketsu: 10, sigilo: 10 };
const atributos = { FUE: 20, DES: 30, CCK: 40, INT: 30 }; // CCK 40 → MCCK 2
const rio: ElementoMapa = { nombre: "Río de lava", tipo: "lava", x: 0, y: 5, ancho: 40, largo: 4 };
const muroDeHielo = (y: number): ElementoMapa => ({ nombre: "Muro de hielo", tipo: "obstaculo", aspecto: "hielo", x: 0, y, ancho: 4, largo: 1, altura: 2, jutsu: { id: "HYOU001R", tecnica: "Kōri No Tate", de: "Ren", resistencia: 80, original: 80, turnos: null } }) as unknown as ElementoMapa;
const tec = (id: string, nombre: string, naturaleza: string, efectos: [number | null, string][], mas: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre, naturaleza, nivel: 3, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })), ...mas });
const suiton = (centro?: { x: number; y: number }) => tec("SUIT003R", "Suiton", "Suiton", [[10, "de Daño"], [50, "de Rango"], [3, "de Radio"]], centro ? { centro } : {});
const hyoton = () => tec("HYOUXX", "Hyōton", "Hyoton", [[10, "de Daño"], [50, "de Rango"]]);
const erupcion = (mas: Partial<TecnicaLanzada> = {}) => tec("KAZA301E", "Yōton: Funka No Hashira", "Yōton", [[20, "de Daño"], [50, "de Rango"], [3, "de Radio"]], mas);

function campo(elementos: ElementoMapa[] = [rio], yRen = 12) {
  const c = empezarCombate({ nombre: "Kaito", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo }]);
  for (const p of c.participantes) p.vida = p.vidaMax = 1000;
  prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: yRen }], elementos });
  const [k, r] = [buscarParticipante(c, "Kaito")!, buscarParticipante(c, "Ren")!];
  const lanza = (t: TecnicaLanzada, p = k) => {
    registrarTecnica(p, t, { combate: c });
    anotarDeclaracion(c, p);
    return resolverAtaque(c, p.nombre, p === k ? "Ren" : "Kaito", "ninguna") as ResultadoAtaque;
  };
  const va = (y: number, x = 0) => mover(c, "Kaito", { punto: { x, y }, segundos: 1 }) as { resumen: string };
  return { c, k, r, lanza, va };
}
const quemadura = (p: { efectos: { nombre: string; valor: number | null }[] }) => p.efectos.find((e) => e.nombre === "Lesión")?.valor;

describe("Pisar la lava", () => {
  it("cruzarla quita un 10 % de la Vida y deja Quemadura; una vez por turno", () => {
    const { c, k, va } = campo();
    expect(va(9).resumen).toMatch(/se quema en la lava: 100 de Daño/);
    expect([k.vida, quemadura(k)]).toEqual([900, 15]);
    va(0);
    expect(k.vida).toBe(900);
    finDeTurno(c);
    va(5);
    expect(k.vida).toBe(800);
    finDeTurno(c); // el mismo turno ya no
    expect(k.vida).toBe(800);
    finDeTurno(c); // y el siguiente, si sigue dentro, sí
    expect(k.vida).toBe(700);
  });

  it("no quema a quien vuela o se queda a la orilla", () => {
    const { c, k, va } = campo();
    va(2.8);
    finDeTurno(c);
    expect(k.vida).toBe(1000);
    k.efectos.push({ nombre: "Volando", valor: null, nivel: null, turnos: null, origen: "PRUEBA" } as never);
    k.mantenidas.push({ id: "KAZA303E", nombre: "Shakugaikōken", porTurno: 0 } as never);
    va(5);
    finDeTurno(c);
    expect(k.vida).toBe(1000);
  });

  it("encima de una roca que sale de la lava no quema, y se llega de un salto", () => {
    const roca: ElementoMapa = { nombre: "Roca", tipo: "obstaculo", x: 0, y: 5, radio: 1.5, altura: 3 };
    const { c, k } = campo([rio, roca]);
    k.pos = { x: 0, y: 5, z: 3 };
    expect(enLava(c, k.pos)).toBe(false);
    finDeTurno(c);
    expect(k.vida).toBe(1000);
  });

  it("con el Kinobori No Waza a nivel 3, solo la Quemadura por 5 de Chakra", () => {
    const { k, va } = campo();
    k.pisaLava = true;
    const antes = k.chakra;
    va(5);
    expect([k.vida, quemadura(k), antes - k.chakra]).toEqual([1000, 15, 5]);
    k.chakra = 0;
    k.quemadoEnLava = undefined;
    va(9);
    expect(k.vida).toBe(1000); // salir no quema
  });

  it("un empujón a la lava también quema", () => {
    const { c, k, r } = campo([rio], 2);
    expect(empujar(c, k, r, 4)?.frase).toMatch(/Ren se quema en la lava/);
    expect(r.vida).toBe(900);
  });

  it("la app avisa con la misma cuenta", () => {
    expect(entraEnLava([rio], [{ x: 0, y: 0 }, { x: 0, y: 9 }])).toBe(rio);
    expect(entraEnLava([rio], [{ x: 0, y: 0 }, { x: 0, y: 2 }])).toBeNull();
    expect(entraEnLava([rio], [{ x: 0, y: 5 }, { x: 0, y: 9 }])).toBeNull();
  });
});

describe("Luz y Kazan", () => {
  it("de noche alumbra 5 m, la mitad que un fuego", () => {
    const { c, k, r } = campo([rio], 12); // el borde, a 3 m de Kaito y a 5 de Ren
    cambiarEscena(c, { momento: "noche" });
    expect([visionDeEscena(k), visionDeEscena(r)]).toEqual([0, 0]);
    r.pos = { x: 0, y: 13 };
    cambiarEscena(c, { momento: "noche" });
    expect(visionDeEscena(r)).toBe(5);
    expect(panelCombate(c).mapa!.noche!.luces).toContainEqual(expect.objectContaining({ alcance: 5, ancho: 40 }));
  });

  it("los Kazan ganan 5 de Control de Chakra a 5 m o menos, y los pierden al alejarse", () => {
    const { c, k, va } = campo();
    prepararEscena(k, [{ id: "KAZA101B", efectos: [] }]);
    finDeTurno(c);
    expect(k.efectos.find((e) => e.nombre === "Junto a la lava")).toMatchObject({ aumento: { CCK: 5 } });
    va(-8);
    finDeTurno(c);
    expect(k.efectos.some((e) => e.nombre === "Junto a la lava")).toBe(false);
  });
});

describe("La lava de los jutsus", () => {
  it("queda donde cae, sale en el mapa, quema a quien siga ahí y se endurece a los 3 turnos", () => {
    const { c, r, lanza } = campo([]);
    expect(lanza(erupcion()).resumen).toMatch(/Queda lava en 3 m/);
    expect(c.zonas).toMatchObject([{ lava: true, turnos: 3, quemadura: 2, sitios: [{ x: 0, y: 12, radio: 3 }] }]);
    expect(panelCombate(c).mapa!.elementos).toContainEqual(expect.objectContaining({ aspecto: "lava", x: 0, y: 12, radio: 3 }));
    const antes = r.vida;
    finDeTurno(c);
    expect(antes - r.vida).toBeGreaterThanOrEqual(100);
    finDeTurno(c);
    expect(finDeTurno(c).join(" ")).toMatch(/se endurece/);
    expect(c.zonas ?? []).toEqual([]);
  });

  it("sin dar a nadie cae donde se apuntó", () => {
    const { c, k } = campo([]);
    registrarTecnica(k, erupcion({ centro: { x: 10, y: 10 } }), { combate: c });
    anotarDeclaracion(c, k);
    cerrarTurno(c);
    expect(c.zonas?.[0]).toMatchObject({ lava: true, sitios: [{ x: 10, y: 10, radio: 3 }] });
  });

  it("un Suiton o el agua la hacen roca, y la del escenario no se enfría", () => {
    const { c, k, r, lanza } = campo([rio], 14);
    lanza(erupcion());
    expect(lanza(suiton(), r).resumen).not.toMatch(/se hace roca/); // a Kaito, lejos
    expect(lanza(suiton()).resumen).toMatch(/se hace roca/);
    expect(c.zonas ?? []).toEqual([]);
    expect(c.mapa!.elementos).toContainEqual(expect.objectContaining({ nombre: "Río de lava" }));
    lanza(erupcion());
    expect(verterAgua(c, k, { x: 0, y: 14 }, 2).join(" ")).toMatch(/se hace roca/);
  });

  it("sobre el agua no llega a quedarse", () => {
    const { c, lanza } = campo([{ nombre: "Lago", tipo: "agua", x: 0, y: 12, radio: 6 }]);
    expect(lanza(erupcion()).resumen).toMatch(/se endurece al tocar el agua/);
    expect(c.zonas ?? []).toEqual([]);
  });
});

describe("Hielo y lava", () => {
  const vapores = (c: ReturnType<typeof campo>["c"]) => (c.nubes ?? []).filter((x) => x.tecnica === "Vapor del hielo y la lava");
  it("mientras se tocan, cada turno deja un turno de niebla; al separarse, se va", () => {
    const { c } = campo([rio, muroDeHielo(5)]);
    finDeTurno(c);
    expect(vapores(c)).toMatchObject([{ tipo: "niebla", turnos: 1, radio: 5, centro: { x: 0, y: 5 } }]);
    finDeTurno(c);
    expect(vapores(c)).toHaveLength(1);
    c.mapa!.elementos = c.mapa!.elementos.filter((e) => e.aspecto !== "hielo");
    finDeTurno(c);
    expect(vapores(c)).toEqual([]);
  });

  it("sin tocarse no hay niebla", () => {
    const { c } = campo([rio, muroDeHielo(-6)]);
    finDeTurno(c);
    expect(vapores(c)).toEqual([]);
  });

  it("un Hyōton que cae en la lava y una lava contra un muro de hielo también la levantan", () => {
    const a = campo([{ ...rio, y: 12 }]);
    a.lanza(hyoton());
    finDeTurno(a.c);
    expect(vapores(a.c)).toHaveLength(1);
    const b = campo([muroDeHielo(6)]);
    b.lanza(erupcion());
    finDeTurno(b.c);
    expect(vapores(b.c)).toHaveLength(1);
  });

  it("si chocan una técnica de hielo y una de lava, niebla donde chocan", () => {
    const { c, k, r } = campo([]);
    registrarTecnica(r, hyoton(), { combate: c });
    anotarDeclaracion(c, r);
    registrarTecnica(k, erupcion(), { combate: c });
    resolverAtaque(c, "Ren", "Kaito", "choque");
    finDeTurno(c);
    expect(vapores(c)).toHaveLength(1);
  });
});

describe("La Montaña Roja", () => {
  it("tiene ríos de lava con un paso en medio y charcas", () => {
    const e = escenarioDe("Montaña Roja")!.elementos;
    const lavas = e.filter((x) => x.tipo === "lava");
    expect(lavas.length).toBeGreaterThanOrEqual(4);
    // Por el centro se cruza sin quemarse; por los lados, no.
    expect(entraEnLava(lavas, [{ x: 0, y: 0 }, { x: 0, y: 18 }])).toBeNull();
    expect(entraEnLava(lavas, [{ x: 15, y: 0 }, { x: 15, y: 18 }])).not.toBeNull();
    expect(entraEnLava(lavas, [{ x: 0, y: 0 }, { x: 0, y: 10 }])).toBeNull();
  });
});
