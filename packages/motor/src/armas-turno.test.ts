import { describe, expect, it, vi } from "vitest";

import type { ObjetoEnUso } from "./armas.js";
import { buscarArma, esChakuraTo, separarVentajas, ventajaDeChakuraTo } from "./chakura-to.js";
import {
  accionesDeLanza,
  armaCreada,
  atributosEnCombate,
  empezarCombate,
  finDeTurno,
  moldear,
  motivoArmas,
  motivoDesarmado,
  motivoInmovilizado,
  motivoRemedio,
  motivoSombra,
  registrarTecnica,
  regenerarChakra,
  resolverAtaque,
  usarArmas,
  usarRemedio,
  volverAEmpunar,
  type ArmaEnMano,
  type Participante,
  type TecnicaLanzada,
} from "./combate.js";
import { chocarEnElAire } from "./combate/armas-turno.js";
import type { ObjetoCatalogo } from "./tienda.js";

vi.spyOn(Math, "random").mockReturnValue(0);

// FUE 40, DES 40: modificador 2. CCK 80: 4. INT 60: 3.
const atributos = { FUE: 40, DES: 40, CCK: 80, INT: 60 };
const cuerpo = { salud: 20, velocidad: 20, tenketsu: 20, sigilo: 20 };
const kunai: ArmaEnMano = { nombre: "Kunai", uso: "Empuñar y arrojar", categoria: "arrojadizas", tamano: 1, municion: 3, efectos: [] };
const katana: ArmaEnMano = { nombre: "Katana", uso: "Empuñar", categoria: "empunadas", tamano: 2, municion: 1, efectos: [] };
const bo: ArmaEnMano = { nombre: "Bō", uso: "Empuñar", categoria: "empunadas", tamano: 2, municion: 1, efectos: [] };

function sala() {
  const c = empezarCombate({ nombre: "Sala", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo }]);
  const [s, r] = c.participantes as [Participante, Participante];
  for (const p of [s, r]) {
    p.vida = p.vidaMax = 1000;
    p.chakra = p.chakraMax = 5000;
  }
  const arroja = (p: Participante, tamanos: number[], daño: number, id = "BUKI002R") =>
    registrarTecnica(p, { id, nombre: "Ataque Arrojadizo", naturaleza: "Bukijutsu", nivel: 0, arma: "arrojadiza", tamanos, proyectiles: tamanos.length, efectos: [{ valor: daño, tipo: "de Daño" }] } as TecnicaLanzada, { combate: c });
  return { c, s, r, arroja };
}

describe("choque de armas en el aire (BUKI002R)", () => {
  it("las iguales se desvían; las pequeñas tienen que sumar más que la mayor", () => {
    expect(chocarEnElAire([1, 1], [1])).toEqual({ a: [1], b: [] });
    expect(chocarEnElAire([3], [1, 1, 1])).toEqual({ a: [3], b: [] });
    expect(chocarEnElAire([3], [1, 1, 1, 1])).toEqual({ a: [], b: [] });
    expect(chocarEnElAire([3], [2, 2])).toEqual({ a: [], b: [] });
    expect(chocarEnElAire([2], [3])).toEqual({ a: [], b: [3] });
    expect(chocarEnElAire([3, 1], [3])).toEqual({ a: [1], b: [] });
  });
  it("lo que sobra sigue con su parte del daño, sin mirar cuál hace más", () => {
    const { c, s, r, arroja } = sala();
    arroja(s, [1, 1], 40);
    arroja(r, [1], 200);
    expect(resolverAtaque(c, "Sala", "Ren", "choque")).toMatchObject({ receptor: "Ren", daño: 20 });
    arroja(s, [1], 40);
    arroja(r, [3], 60);
    expect(resolverAtaque(c, "Sala", "Ren", "choque")).toMatchObject({ receptor: "Sala", daño: 60 });
  });
});

describe("desarme y armas empuñadas (Ivan, 25-12-2026)", () => {
  it("el Desarme dura hasta gastar 1 acción en volver a empuñar", () => {
    const { c, s, r } = sala();
    registrarTecnica(s, { id: "X1R", nombre: "Barrido", naturaleza: "Taijutsu", nivel: 1, efectos: [{ valor: 10, tipo: "de Daño" }, { valor: null, tipo: "Desarme" }] }, { combate: c });
    resolverAtaque(c, "Sala", "Ren", "ninguna");
    finDeTurno(c);
    finDeTurno(c);
    expect(r.efectos.some((e) => e.nombre === "Desarmado")).toBe(true);
    r.acciones = 2;
    expect(motivoDesarmado(r, "empuñada")).toMatch(/volver a empuñar/);
    expect(motivoDesarmado(r, "arrojadiza")).toBeNull();
    r.acciones = 1;
    expect(motivoDesarmado(r, "empuñada")).toBeNull();
    expect(volverAEmpunar(r, "empuñada")).toMatch(/gasta 1 acción/);
    expect(r.acciones).toBe(2);
    expect(r.efectos.some((e) => e.nombre === "Desarmado")).toBe(false);
  });
  it("a los Akizu no se les puede desarmar", () => {
    const { c, s, r } = sala();
    r.especialidades = ["AKIZ202E"];
    registrarTecnica(s, { id: "X1R", nombre: "Barrido", naturaleza: "Taijutsu", nivel: 1, efectos: [{ valor: null, tipo: "Desarme" }] }, { combate: c });
    resolverAtaque(c, "Sala", "Ren", "ninguna");
    expect(r.efectos.some((e) => e.nombre === "Desarmado")).toBe(false);
  });
  it("cada arma ataca una vez por turno; con otra sí puede, y al turno siguiente también", () => {
    const { c, s } = sala();
    const uso = (objetos: ArmaEnMano[], reaccion = false) => ({ tecnica: "BUKI001R", modo: "empuñada" as const, objetos, reaccion, lleva: () => 1 });
    expect(motivoArmas(s, uso([katana]))).toBeNull();
    usarArmas(s, uso([katana]));
    expect(motivoArmas(s, uso([katana]))).toMatch(/una sola vez por turno/);
    expect(motivoArmas(s, uso([katana], true))).toBeNull(); // chocar
    expect(motivoArmas(s, uso([kunai]))).toBeNull();
    finDeTurno(c);
    expect(motivoArmas(s, uso([katana]))).toBeNull();
  });
  it("manos libres: el Bō pide las dos", () => {
    const { s } = sala();
    expect(motivoArmas(s, { tecnica: "BUKI001R", modo: "empuñada", objetos: [bo, kunai], reaccion: false, lleva: () => 1 })).toMatch(/2 manos libres/);
    expect(motivoArmas(s, { tecnica: "BUKI101E", modo: "empuñada", objetos: [bo, kunai], reaccion: false, lleva: () => 1 })).toBeNull();
  });
  it("un NPC gasta munición: los paquetes que le caben en 5 puntos", () => {
    const { r } = sala();
    const uso = (n: number) => ({ tecnica: "BUKI002R", modo: "arrojadiza" as const, objetos: Array(n).fill(kunai), reaccion: false });
    for (let i = 0; i < 7; i++) usarArmas(r, uso(2));
    expect(motivoArmas(r, uso(1))).toBeNull();
    expect(motivoArmas(r, uso(2))).toMatch(/solo le quedan 1/);
    usarArmas(r, uso(1));
    expect(motivoArmas(r, uso(1))).toMatch(/no le queda/);
  });
  it("Kōshoku: un arma grande lanzada que da lo deja clavado, Fuerza contra Fuerza", () => {
    const { c, s, r, arroja } = sala();
    s.especialidades = ["BUKI203E"];
    arroja(s, [3], 50);
    expect(resolverAtaque(c, "Sala", "Ren", "ninguna")).toMatchObject({ daño: 50 });
    expect(motivoInmovilizado(r)).toBeTruthy();
    expect(r.efectos.find((e) => e.nombre === "Inmovilización")).toMatchObject({ origen: "BUKI203E", compara: "FUE", lanzador: "Sala" });
  });
});

describe("armas creadas por técnicas (Ivan, 25-12-2026)", () => {
  const catalogo: ObjetoEnUso[] = [katana, kunai, bo];
  const buscar = (n: string) => catalogo.find((o) => o.nombre === n);
  it("solo con la técnica activa, y con el arma de su texto", () => {
    const { s } = sala();
    expect(armaCreada(s, "Akehabai: Katana", 1, { buscar })).toHaveProperty("motivo");
    s.mantenidas.push({ id: "CHIN102E", nombre: "Akehabai", porTurno: 0 });
    expect(armaCreada(s, "Akehabai: Katana", 1, { buscar })).toMatchObject({ objeto: { nombre: "Akehabai: Katana", tamano: 2 }, cuerpo: false });
    expect(armaCreada(s, "Kunai", 1, { buscar })).toBeNull();
  });
  it("Suiki Sōsei: solo lo que lleva, y gasta Hidratación una vez por arma", () => {
    const { s } = sala();
    s.mantenidas.push({ id: "HOZU202E", nombre: "Suiki Sōsei", porTurno: 0 });
    s.recursos = { Hidratación: { valor: 5, max: 10 } } as Participante["recursos"];
    expect(armaCreada(s, "Suiki Sōsei: Bō", 1, { buscar, lleva: (n) => n === "Katana" })).toHaveProperty("motivo");
    const a = armaCreada(s, "Suiki Sōsei: Katana", 1, { buscar, lleva: (n) => n === "Katana" });
    if (!a || "motivo" in a) throw new Error();
    expect(a.cuerpo).toBe(true);
    expect(moldear(s, [a])).toBeNull();
    expect(moldear(s, [a])).toBeNull();
    expect(s.recursos!.Hidratación!.valor).toBe(3);
  });
  it("Kinzoku Raijutsu: los rayos pasan al arma de metal, no al Bō", () => {
    const { c, s } = sala();
    s.especialidades = ["RAIT301E"];
    s.mantenidas.push({ id: "RAIT003R", nombre: "Inazuma Te", porTurno: 0, efectos: [{ valor: 40, tipo: "de Daño" }] });
    const golpe = (arma: string): TecnicaLanzada => ({ id: "BUKI001R", nombre: "Ataque Empuñado", naturaleza: "Bukijutsu", nivel: 1, arma: "empuñada", armas: [arma], efectos: [{ valor: 10, tipo: "de Daño" }] });
    const [con, sin] = [golpe("Katana"), golpe("Bō")];
    registrarTecnica(s, con, { combate: c });
    registrarTecnica(s, sin, { combate: c });
    expect(con.efectos.filter((e) => e.tipo === "de Daño").reduce((n, e) => n + e.valor!, 0)).toBe(50);
    expect(con.efectos.some((e) => /Electro/.test(e.tipo))).toBe(true);
    expect(sin.efectos.filter((e) => e.tipo === "de Daño").reduce((n, e) => n + e.valor!, 0)).toBe(10);
  });
});

describe("Chakura Tō (normas 15.4)", () => {
  const catalogo = [katana, kunai, { ...kunai, nombre: "Senbon" }, { ...katana, nombre: "Nudillera Kunai", uso: "Taijutsu" }] as unknown as ObjetoCatalogo[];
  it("el nombre, y las que lo son por su clan", () => {
    expect(esChakuraTo("Chakura Tō – Marioneta")).toBe(true);
    expect(buscarArma(catalogo, "Chakura Tō – Katana")).toMatchObject({ nombre: "Chakura Tō: Katana", chakura: true });
    expect(buscarArma(catalogo, "Katana")).not.toHaveProperty("chakura");
    expect(buscarArma(catalogo, "Nudillera Kunai", { clan: "sarutobi" })).toMatchObject({ chakura: true });
    expect(buscarArma(catalogo, "Chakura Tō: Senbon", { clan: "kodon" })).toMatchObject({ gasta: "Shuriken" });
    expect(buscarArma(catalogo, "Senbon", { especialidades: ["YUKI203E"] })).toMatchObject({ uso: "Empuñar y arrojar", gasta: "Senbon" });
  });
  it("una ventaja: un efecto, anular o ninjutsu", () => {
    const efectos = [{ valor: 4, tipo: "de Sangrado" }, { valor: 6, tipo: "de Lesión" }];
    const arma = [{ ...katana, chakura: true as const }];
    const v = (que: string, l = arma as (ObjetoEnUso & { chakura?: true })[]) => ventajaDeChakuraTo(que, l, efectos, atributos, "empuñada");
    expect(v("efecto")).toMatchObject({ efectos: [{ valor: 4, tipo: "de Lesión" }] });
    expect(v("sangrado")).toMatchObject({ efectos: [{ valor: 4, tipo: "de Sangrado" }] });
    expect(v("ninjutsu")).toMatchObject({ contraNinjutsu: true });
    expect(v("efecto", [katana])).toHaveProperty("motivo");
    expect(separarVentajas(["TAIJ103E", "Chakura Tō:Sangrado", "Ryūha:Lesión"])).toEqual({ con: ["TAIJ103E"], ventaja: "Sangrado", ryuha: "Lesión" });
  });
  it("sin esa ventaja, un arma no para un ninjutsu", () => {
    const { c, s, r } = sala();
    const katon = () => registrarTecnica(s, { id: "KATO002R", nombre: "Bola de fuego", naturaleza: "Katon", nivel: 1, efectos: [{ valor: 50, tipo: "de Daño" }] }, { combate: c });
    const corte = (mas: Partial<TecnicaLanzada> = {}) => registrarTecnica(r, { id: "BUKI001R", nombre: "Ataque Empuñado", naturaleza: "Bukijutsu", nivel: 1, arma: "empuñada", efectos: [{ valor: 50, tipo: "de Daño" }], ...mas }, { combate: c });
    katon();
    corte();
    expect(resolverAtaque(c, "Sala", "Ren", "choque")).toMatchObject({ receptor: "Ren", daño: 50 });
    katon();
    corte({ contraNinjutsu: true });
    expect(resolverAtaque(c, "Sala", "Ren", "choque")).toMatchObject({ daño: 0, empate: true });
  });
});

describe("parar con armas creadas y sellos (Ivan, 25-12-2026)", () => {
  const jutsu = (naturaleza: string, daño: number) => ({ id: "X001R", nombre: "Jutsu", naturaleza, nivel: 1, efectos: [{ valor: daño, tipo: "de Daño" }] });
  const agua = (mas: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id: "BUKI001R", nombre: "Ataque Empuñado", naturaleza: "Bukijutsu", nivel: 1, arma: "empuñada", armasDe: ["HOZU202E"], efectos: [{ valor: 50, tipo: "de Daño" }], ...mas });
  const choca = (de: string, daño: number, mas: Partial<TecnicaLanzada> = {}, movidos = 0) => {
    const { c, s, r } = sala();
    registrarTecnica(s, jutsu(de, daño), { combate: c });
    registrarTecnica(r, agua(mas), { combate: c });
    r.defendidos = movidos;
    return { r, s, res: resolverAtaque(c, "Sala", "Ren", "choque") };
  };
  it("un arma de agua para Suiton y Katon, como un Bloqueo: no devuelve daño y gasta movimiento", () => {
    for (const x of ["Suiton", "Katon"]) {
      const { r, s, res } = choca(x, 30);
      expect(res).toMatchObject({ daño: 0, receptor: null });
      expect(s.vida).toBe(1000);
      expect(r.defendidos).toBe(1);
    }
    expect(choca("Suiton", 70).res).toMatchObject({ receptor: "Ren", daño: 20 });
    expect(choca("Suiton", 30, {}, 3).res).toHaveProperty("motivo");
  });
  it("los demás ninjutsus le llegan enteros; las armas sin tipo no paran ninguno", () => {
    for (const x of ["Doton", "Raiton", "Fuuton", "Yang"]) expect(choca(x, 30).res).toMatchObject({ receptor: "Ren", daño: 30 });
    expect(choca("Suiton", 30, { armasDe: ["CHIN102E"] }).res).toMatchObject({ receptor: "Ren", daño: 30 });
    expect(choca("Yang", 30, { armasDe: ["KAGU003R"] }).res).toMatchObject({ daño: 0 });
  });
  it("un sello explosivo no para nada, ni suma al arma que lo lleva", () => {
    const solo = { id: "BUKI003R", arma: undefined, armasDe: undefined, explosivo: true, dañoSello: 50 };
    expect(choca("Taijutsu", 30, solo).res).toMatchObject({ receptor: "Ren", daño: 30 });
    expect(choca("Taijutsu", 30, { armasDe: undefined, explosivo: true, dañoSello: 40 }).res).toMatchObject({ receptor: "Ren", daño: 20 });
  });
});

describe("Kage Shuriken en las ventanas (Ivan, 25-12-2026)", () => {
  it("el doble de armas y de peso; con Kōshoku, un arma aunque pese", () => {
    const lleva = [{ nombre: "Fūma Shuriken", cantidad: 2, arma: true as const, peso: 3 }];
    expect(motivoSombra({ maximo: 4 }, ["Fūma Shuriken"], lleva)).toMatch(/suman 6/);
    expect(motivoSombra({ maximo: 4, porFuerza: true }, ["Fūma Shuriken"], lleva)).toBeNull();
    expect(motivoSombra({ maximo: 6 }, ["Fūma Shuriken"], lleva)).toBeNull();
    expect(accionesDeLanza({ id: "BUKI002R", sombra: true })).toBe(2);
  });
});

describe("Botiquín y analgésicos (objetos.md)", () => {
  it("el Botiquín pide el turno entero y da una sola cosa", () => {
    const { c, s } = sala();
    s.vida = 500;
    s.efectos.push({ nombre: "Sangrado", valor: 23, nivel: "crítico", turnos: null, acumulado: 2 });
    s.acciones = 1;
    expect(motivoRemedio(c, s, s, "botiquin", "vida", 5)).toMatch(/3 acciones/);
    s.acciones = 0;
    const r = usarRemedio(c, s, s, "botiquin", "sangrado", 5);
    expect(r).toMatchObject({ gastados: 1 });
    expect(s.acciones).toBe(3);
    expect(s.vida).toBe(500);
    // Quita cualquier Sangrado, también el crítico («Quitar Sangrando» en su tabla; Ivan, 1-1-2027).
    expect(s.efectos.find((e) => e.nombre === "Sangrado")).toBeUndefined();
    finDeTurno(c);
    expect(usarRemedio(c, s, s, "botiquin", "vida", 4)).toMatchObject({ gastados: 1 });
    expect(s.vida).toBeGreaterThan(500);
  });
  it("con Shunkan Riyō, 1 acción y dos usos; entablado, no", () => {
    const { c, s } = sala();
    s.especialidades = ["BUKI301E"];
    s.vida = 500;
    expect(usarRemedio(c, s, s, "botiquin", "vida", 5)).toMatchObject({ gastados: 2 });
    expect(s.acciones).toBe(1);
  });
  it("los analgésicos devuelven una estadística y dejan una Infección que baja", () => {
    const { c, s } = sala();
    s.cuerpoActual.velocidad = 10;
    usarRemedio(c, s, s, "analgesico", "velocidad", 5);
    expect(s.cuerpoActual.velocidad).toBe(13); // [MINTx1]
    expect(s.efectos.find((e) => e.nombre === "Infección controlada")).toMatchObject({ valor: 3 });
    finDeTurno(c);
    expect(s.vida).toBe(997);
    s.chakra = 10;
    regenerarChakra(s);
    expect(s.cuerpoActual.velocidad).toBe(14);
    finDeTurno(c);
    finDeTurno(c);
    expect(s.vida).toBe(994);
    expect(s.efectos).toEqual([]);
    expect(atributosEnCombate(s).FUE).toBe(40);
  });
});
