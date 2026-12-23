import { describe, expect, it } from "vitest";

import { buscarParticipante, empezarCombate, fijarCentro, finDeTurno, obstaculoEntre, prepararEscenario, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";
import { mover } from "./combate/posiciones.js";
import { conRocoso } from "./pasivas.js";
import { anotarDeclaracion, panelCombate } from "./turnos.js";

// Jutsus de terreno en el mapa (Ivan, 23-12-2026).
const cuerpo = { salud: 30, velocidad: 20, tenketsu: 10, sigilo: 10 };
// CCK 40 → MCCK 2.
const pj = { nombre: "Kaito", atributos: { FUE: 20, DES: 30, CCK: 40, INT: 30 }, cuerpo };
const ren = { nombre: "Ren", atributos: { FUE: 10, DES: 10, CCK: 50, INT: 60 }, cuerpo };
const tec = (id: string, nombre: string, nivel: number, efectos: [number | null, string][], mas: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre, naturaleza: "Ninjutsu", nivel, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })), ...mas });
const muralla = (nivel = 3) => tec("DOTO001R", "Doryūheki No Jutsu", nivel, [[40, "de Resistencia"]], { naturaleza: "Doton" });
const bola = (daño: number, mas: Partial<TecnicaLanzada> = {}) => tec("KATO003R", "Gōka Dan No Jutsu", 2, [[daño, "de Daño"], [50, "de Rango"]], { naturaleza: "Katon", ...mas });

const preparar = (metros = 20) => {
  const c = empezarCombate(pj, [ren]);
  prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: metros }], elementos: [] });
  return { c, k: buscarParticipante(c, "Kaito")!, r: buscarParticipante(c, "Ren")! };
};
const muro = (c: ReturnType<typeof preparar>["c"]) => c.mapa!.elementos.find((e) => e.aspecto === "roca");
const pegar = (c: ReturnType<typeof preparar>["c"], quien: ReturnType<typeof preparar>["k"], t: TecnicaLanzada, a: string, defensa: "ninguna" | "choque" = "ninguna") => {
  registrarTecnica(quien, t, { combate: c });
  const x = resolverAtaque(c, quien.nombre, a, defensa);
  if ("motivo" in x) throw new Error(x.motivo);
  return x;
};

describe("Muros de jutsu", () => {
  it("la muralla sale delante, de cara al rival, con el ancho de su nivel, y se ve en el mapa", () => {
    const { c, k } = preparar();
    registrarTecnica(k, muralla(3), { combate: c });
    expect(muro(c)).toMatchObject({ tipo: "obstaculo", x: 0, y: 1, ancho: 3, largo: 0.5, altura: 2, jutsu: { de: "Kaito", resistencia: 40 } });
    expect(panelCombate(c).mapa!.elementos).toContainEqual(expect.objectContaining({ aspecto: "roca", resistencia: 40, rival: false }));
  });

  it("tapa desde que se levanta, aunque se diga «choque»: el ataque daña al muro (Ivan, 23-12-2026)", () => {
    const { c, k, r } = preparar();
    registrarTecnica(r, bola(25), { combate: c });
    anotarDeclaracion(c, r);
    registrarTecnica(k, muralla(), { combate: c });
    expect(obstaculoEntre(c, r.pos!, k.pos!)?.aspecto).toBe("roca");
    const vida = k.vida;
    const x = resolverAtaque(c, "Ren", "Kaito", "choque");
    expect(x).toMatchObject({ daño: 0, resumen: expect.stringContaining("le quedan 15 de Resistencia") });
    expect([k.vida, muro(c)!.jutsu!.resistencia]).toEqual([vida, 15]);
  });

  it("si lo rompe, desaparece del mapa y pasa lo que sobra", () => {
    const { c, k, r } = preparar();
    registrarTecnica(r, bola(50), { combate: c });
    anotarDeclaracion(c, r);
    registrarTecnica(k, muralla(), { combate: c });
    expect(resolverAtaque(c, "Ren", "Kaito", "choque")).toMatchObject({ daño: 10, receptor: "Kaito" });
    expect(muro(c)).toBeUndefined();
  });

  it("sale de cara al ataque que viene, aunque mire a otro lado", () => {
    const { c, k, r } = preparar();
    registrarTecnica(r, bola(25), { combate: c });
    anotarDeclaracion(c, r);
    k.mira = { x: 1, y: 0 };
    registrarTecnica(k, muralla(), { combate: c });
    expect(muro(c)).toMatchObject({ x: 0, y: 1 });
  });

  it("también para un golpe cuerpo a cuerpo", () => {
    const { c, k, r } = preparar(2);
    registrarTecnica(r, tec("TAIJ001R", "Golpe", 1, [[25, "de Daño"]], { naturaleza: "Taijutsu" }), { combate: c });
    anotarDeclaracion(c, r);
    registrarTecnica(k, muralla(), { combate: c });
    expect(resolverAtaque(c, "Ren", "Kaito", "ninguna")).toMatchObject({ daño: 0, resumen: expect.stringContaining("le quedan 15") });
  });

  it("lo que uno lanzó antes de levantarlo no se para en su propio muro ese turno", () => {
    const { c, k, r } = preparar();
    registrarTecnica(k, bola(25), { combate: c });
    anotarDeclaracion(c, k);
    registrarTecnica(k, muralla(), { combate: c });
    const vida = r.vida;
    expect(resolverAtaque(c, "Kaito", "Ren", "ninguna", { tecnica: "KATO003R" })).toMatchObject({ receptor: "Ren" });
    expect(r.vida).toBeLessThan(vida);
  });

  it("los turnos siguientes sigue tapando: para lo que no la rompe y, si se rompe, pasa lo que sobra", () => {
    const { c, k, r } = preparar();
    registrarTecnica(k, muralla(), { combate: c });
    finDeTurno(c);
    expect(obstaculoEntre(c, r.pos!, k.pos!)?.aspecto).toBe("roca");
    const vida = k.vida;
    const uno = pegar(c, r, bola(30), "Kaito");
    expect(uno.resumen).toContain("se interpone");
    expect([k.vida, muro(c)!.jutsu!.resistencia]).toEqual([vida, 10]);
    const dos = pegar(c, r, bola(16), "Kaito");
    expect(dos.resumen).toContain("se rompe");
    expect(muro(c)).toBeUndefined();
    expect(dos.daño).toBeGreaterThanOrEqual(6);
    expect(k.vida).toBe(vida - dos.daño);
  });

  it("lo que se gasta justo en romperla no llega al que hay detrás", () => {
    const { c, k, r } = preparar();
    registrarTecnica(k, muralla(), { combate: c });
    finDeTurno(c);
    const vida = k.vida;
    pegar(c, r, bola(40), "Kaito");
    expect([muro(c), k.vida]).toEqual([undefined, vida]);
  });

  it("si el golpe no se puede resolver, el muro sigue como estaba", () => {
    const { c, k, r } = preparar();
    registrarTecnica(k, muralla(), { combate: c });
    finDeTurno(c);
    registrarTecnica(r, bola(60), { combate: c });
    expect(resolverAtaque(c, "Ren", "Kaito", "esquiva")).toHaveProperty("motivo");
    expect(muro(c)!.jutsu!.resistencia).toBe(40);
  });

  it("se puede atacar aposta: «muro de X»", () => {
    const { c, k, r } = preparar();
    registrarTecnica(k, muralla(), { combate: c });
    finDeTurno(c);
    expect(pegar(c, r, bola(15), "muro de Kaito").resumen).toContain("le quedan 25");
  });

  it("con centro: la de Kōzō Sōzō va a distancia; la normal, solo hacia ese lado", () => {
    const { c, k } = preparar();
    registrarTecnica(k, muralla(), { combate: c });
    fijarCentro(c, k, "10, 0");
    expect(muro(c)).toMatchObject({ x: 1, y: 0, ancho: 0.5, largo: 3 });
    const d = preparar();
    d.k.especialidades = ["DOTO103E"];
    registrarTecnica(d.k, muralla(), { combate: d.c });
    expect(fijarCentro(d.c, d.k, "0, 30")).toHaveProperty("motivo");
    fijarCentro(d.c, d.k, "0, 8");
    expect(muro(d.c)).toMatchObject({ x: 0, y: 8, ancho: 6 });
  });

  it("el muro de rayos dura 3 turnos y el hielo se rehace a medias cada turno", () => {
    const { c, k } = preparar();
    registrarTecnica(k, tec("HYOU001R", "Kuroraiheki", 2, [[40, "de Resistencia"]]), { combate: c });
    registrarTecnica(k, tec("YUKI001R", "Kōri No Tate", 1, [[40, "de Resistencia"]]), { combate: c });
    const hay = (a: string) => c.mapa!.elementos.find((e) => e.aspecto === a);
    finDeTurno(c);
    hay("hielo")!.jutsu!.resistencia = 20;
    finDeTurno(c);
    expect(hay("hielo")!.jutsu!.resistencia).toBe(30);
    expect(hay("rayo")).toBeDefined();
    finDeTurno(c);
    expect(hay("rayo")).toBeUndefined();
  });

  it("Doyō Saisei le devuelve [CCK/2] sin pasar de la que tenía", () => {
    const { c, k } = preparar();
    registrarTecnica(k, muralla(), { combate: c });
    muro(c)!.jutsu!.resistencia = 5;
    registrarTecnica(k, tec("DOTO102E", "Doyō Saisei", 1, []), { combate: c });
    expect(muro(c)!.jutsu!.resistencia).toBe(25);
  });
});

describe("Rocoso", () => {
  const atr = { FUE: 20, DES: 30, CCK: 41, INT: 30 };
  it("suma [CCK/2] a un jutsu Doton con Resistencia", () => {
    expect(conRocoso("Doton", [{ valor: 41, tipo: "de Resistencia" }], atr)).toEqual([{ valor: 61, tipo: "de Resistencia" }]);
  });
  it("no toca los que no tienen Resistencia ni los de otro elemento", () => {
    const daño = [{ valor: 20, tipo: "de Daño" }];
    expect(conRocoso("Doton", daño, atr)).toEqual(daño);
    const muro = [{ valor: 41, tipo: "de Resistencia" }];
    expect(conRocoso("Suiton", muro, atr)).toEqual(muro);
  });
});

describe("Suelos de jutsu", () => {
  it("las llamas de Enryūka arden donde cayeron: quien se va no se quema", () => {
    const { c, k, r } = preparar();
    k.especialidades = ["KATO202E"];
    pegar(c, k, bola(10, { efectos: [{ valor: 10, tipo: "de Daño" }, { valor: 50, tipo: "de Rango" }, { valor: 4, tipo: "de Lesión por Quemadura" }] }), "Ren");
    expect(panelCombate(c).mapa!.elementos).toContainEqual(expect.objectContaining({ aspecto: "fuego", x: 0, y: 20, radio: 2 }));
    const quema = () => finDeTurno(c).some((a) => /Ren sigue en las llamas/.test(a));
    expect(quema()).toBe(true);
    mover(c, "Ren", { punto: { x: 0, y: 26 }, segundos: 1 });
    expect(quema()).toBe(false);
  });

  it("Gōryūka a nivel 5 incendia 15 m durante 3 turnos", () => {
    const { c, k } = preparar();
    pegar(c, k, tec("KONKAT", "Gōryūka", 5, [[80, "de Daño"], [2, "de Lesión por Quemadura"]], { naturaleza: "Yang" }), "Ren");
    expect(c.zonas![0]).toMatchObject({ turnos: 3, quemadura: 2, sitios: [{ x: 0, y: 20, radio: 15 }] });
  });

  it("los cráteres se quedan y el campo de hilos dura lo que se mantenga", () => {
    const { c, k } = preparar(1);
    pegar(c, k, tec("YOTS203E", "Raigā Bomu", 4, [[80, "de Daño"], [20, "de Radio"]]), "Ren");
    registrarTecnica(k, tec("FUUM201E", "Yānfīrudo", 3, [[20, "de Radio"]]), { combate: c, porTurno: 30 });
    const de = () => c.mapa!.elementos.map((e) => e.aspecto);
    expect(de()).toEqual(["crater", "hilos"]);
    k.mantenidas = [];
    finDeTurno(c);
    expect(de()).toEqual(["crater"]);
  });

  it("Suijin No Mizuumi: el lago crece cada turno que mantiene el Suikōsen y se queda", () => {
    const { c, k } = preparar();
    k.chakra = k.chakraMax = 1000;
    registrarTecnica(k, tec("SUIT001R", "Suikōsen No Jutsu", 1, [[20, "de Rango"]], { naturaleza: "Suiton" }), { combate: c, porTurno: 35, con: ["SUIT101E"] });
    const lago = () => c.mapa!.elementos.find((e) => e.tipo === "agua")?.radio;
    finDeTurno(c);
    expect(lago()).toBeUndefined();
    finDeTurno(c);
    expect(lago()).toBe(20);
    finDeTurno(c);
    expect(lago()).toBe(40);
    k.mantenidas = [];
    finDeTurno(c);
    expect(lago()).toBe(40);
  });
});
