import { beforeEach, describe, expect, it, vi } from "vitest";

import { accionesMaximas, gastarAccion, motivoSinDefensa, movimientosLibres, estadoCombate, motivoDeclaradas, describirEscenario, empezarCombate, buscarParticipante, columnasAlFinal, fijarCentro, finDeTurno, motivoNoSeMueve, formasDeHueco, mover, prepararEscenario, registrarTecnica, resolverAtaque, type ElementoMapa, type ResultadoAtaque, type TecnicaLanzada } from "./combate.js";
import { dañoDeCaida } from "./combate/huecos.js";
import { verterAgua } from "./combate/fuentes.js";
import { empujar, obstaculoEntre } from "./combate/posiciones.js";
import { bordeEntre, encimaDe, rutaEntre } from "./combate/ruta.js";
import { quitarDelMapa } from "./combate/terreno.js";
import { anotarDeclaracion, panelCombate } from "./turnos.js";

// Agujeros, grietas, cráteres y caídas (normas 13.11 y 14; Ivan, 24-12-2026).
const azar = vi.spyOn(Math, "random");
beforeEach(() => void azar.mockReturnValue(0)); // sin críticos

const cuerpo = { salud: 60, velocidad: 20, tenketsu: 10, sigilo: 10 };
const atributos = { FUE: 20, DES: 30, CCK: 40, INT: 30 }; // MCCK 2
const grieta = (mas: Partial<ElementoMapa> = {}): ElementoMapa => ({ nombre: "Grieta", tipo: "suelo", aspecto: "grieta", x: 0, y: 5, ancho: 40, largo: 4, hondo: 20, ...mas });
const agujero = (mas: Partial<ElementoMapa> = {}): ElementoMapa => ({ nombre: "Agujero", tipo: "suelo", aspecto: "agujero", x: 0, y: 5, radio: 2, hondo: 2, ...mas });
const crater = (mas: Partial<ElementoMapa> = {}): ElementoMapa => ({ nombre: "Cráter", tipo: "suelo", aspecto: "crater", x: 0, y: 5, radio: 4, hondo: 4, ...mas });
const torre: ElementoMapa = { nombre: "Torre", tipo: "obstaculo", x: 0, y: 5, radio: 2, altura: 12 };
const tec = (id: string, efectos: [number | null, string][], mas: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre: id, naturaleza: "Doton", nivel: 3, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })), ...mas });

function campo(elementos: ElementoMapa[], yRen = 12, especialidades: string[] = []) {
  const c = empezarCombate({ nombre: "Kaito", atributos, cuerpo, especialidades }, [{ nombre: "Ren", atributos, cuerpo }]);
  for (const p of c.participantes) p.vida = p.vidaMax = 1000;
  prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: yRen }], elementos });
  const [k, r] = [buscarParticipante(c, "Kaito")!, buscarParticipante(c, "Ren")!];
  return { c, k, r };
}

describe("rutas con huecos", () => {
  const [a, b] = [{ x: 0, y: 0 }, { x: 0, y: 10 }];
  it("si cabe en su salto se cruza recto; si no, se rodea o se baja y se sube", () => {
    expect(rutaEntre([grieta()], a, b, { salto: 4 }).metros).toBeCloseTo(10);
    expect(rutaEntre([grieta({ hondo: 3 })], a, b, { salto: 3 }).metros).toBeCloseTo(10 + 3 + 3);
    const rodeo = rutaEntre([grieta({ ancho: 10 })], a, b, { salto: 3 });
    expect(rodeo.metros).toBeGreaterThan(12);
    expect(rodeo.metros).toBeLessThan(17);
  });
  it("volando se pasa por encima y un cráter se cruza andando", () => {
    expect(rutaEntre([grieta()], a, b, { vuela: true }).metros).toBeCloseTo(10);
    expect(rutaEntre([crater()], a, b).metros).toBeCloseTo(10);
  });
  it("el cráter baja en cuesta, más hondo en el centro", () => {
    expect(encimaDe([crater()], { x: 0, y: 5 }).z).toBe(-4);
    expect(encimaDe([crater()], { x: 2, y: 5 }).z).toBe(-3);
    expect(encimaDe([crater()], { x: 4.5, y: 5 }).z).toBeUndefined();
  });
  it("se baja al fondo trepando por la pared, sin daño", () => {
    const { c, k } = campo([grieta({ hondo: 5 })]);
    const r = mover(c, "Kaito", { punto: { x: 0, y: 4 }, segundos: 2 }) as { resumen: string };
    expect(r.resumen).toMatch(/bajando 5 m.*en el fondo de Grieta, a 5 m de profundidad/);
    expect([k.pos!.z, k.vida]).toEqual([-5, 1000]);
    expect(mover(c, "Kaito", { punto: { x: 0, y: 0 }, segundos: 1 })).toHaveProperty("resumen");
    expect(k.pos!.z ?? 0).toBe(0);
  });
  it("nadie empieza dentro: queda en el borde", () => {
    const { r } = campo([grieta()], 6);
    expect(r.pos!.z ?? 0).toBe(0);
    expect(r.pos!.y).toBeGreaterThanOrEqual(7);
  });
});

describe("el borde tapa a quien está dentro", () => {
  it("desde lejos no se ve; pegado al borde, sí; con los dos dentro, también", () => {
    const e = [grieta()];
    expect(bordeEntre(e, { x: 0, y: 5, z: -20 }, { x: 0, y: 20 })?.nombre).toBe("Grieta");
    expect(bordeEntre(e, { x: 0, y: 5, z: -20 }, { x: 5, y: 5, z: -20 })).toBeNull();
    expect(bordeEntre([agujero()], { x: 0, y: 5, z: -1.5 }, { x: 0, y: 9 })).toBeNull(); // asoma la cabeza
    const { c } = campo(e);
    expect(obstaculoEntre(c, { x: 0, y: 5, z: -20 }, { x: 0, y: 20 })?.nombre).toBe("Grieta");
  });
  it("un cráter hondo cubre; en el borde, no", () => {
    expect(bordeEntre([crater()], { x: 0, y: 5, z: -4 }, { x: 0, y: 20 })?.nombre).toBe("Cráter");
    expect(bordeEntre([crater()], { x: 0, y: 8.5, z: -0.9 }, { x: 0, y: 20 })).toBeNull();
  });
});

const quieto = { nombre: "Inmovilización", valor: 1, nivel: null, turnos: 9, origen: "X" };
describe("caídas: 1 de Daño por metro, con un turno entero cayendo", () => {
  it("un Empuje lo tira a la grieta: un turno entero con 1 acción y 0 de movimiento; al siguiente se agarra con 1 de movimiento", () => {
    const { c, k, r } = campo([grieta({ y: 16, hondo: 40 })]);
    const e = empujar(c, k, r, 8)!;
    expect(e.daño).toBe(0);
    expect(e.frase).toMatch(/^lo empuja 2.1 metros y cae por Grieta: 40 m hasta el fondo\. Pasa un turno cayendo, con 1 acción y nada de movimiento.*en el siguiente, agarrarse/);
    expect(r.pos!.z).toBe(-15);
    expect(motivoNoSeMueve(r)).toMatch(/está cayendo/);
    expect(describirEscenario(c).join(" ")).toMatch(/cayendo por Grieta, lleva 15 m/);
    finDeTurno(c);
    expect([r.vida, r.pos!.z]).toEqual([1000, -15]);
    expect([accionesMaximas(r), movimientosLibres(r)]).toEqual([1, 0]);
    expect(motivoSinDefensa(r, "esquiva")).toMatch(/está cayendo/);
    expect(estadoCombate(c)).toMatch(/1 acción y 0 de movimiento\): que use esa acción en una técnica que lo libre/);
    expect([gastarAccion(r), gastarAccion(r)]).toEqual([null, expect.stringMatching(/solo tenía 1 acción/)]);
    finDeTurno(c);
    expect([accionesMaximas(r), movimientosLibres(r), r.pos!.z]).toEqual([3, 3, -30]);
    // Se agarra y sube 10 m con los otros dos segundos.
    const r1 = mover(c, "Ren", { punto: { ...r.pos!, z: -20 }, segundos: 1 }) as { resumen: string };
    expect(r1.resumen).toMatch(/Ren se agarra a la pared de Grieta tras caer 30 m, sin hacerse daño \(1 de movimiento\)\./);
    expect([r.pos!.z, r.defendidos, r.segundosMovidos, r.vida]).toEqual([-20, 1, 1, 1000]);
  });
  it("si no dice nada, el motor lo agarra al cerrar el turno con el movimiento que le quede", () => {
    const { c, k, r } = campo([grieta({ y: 16, hondo: 40 })]);
    empujar(c, k, r, 8);
    finDeTurno(c);
    finDeTurno(c);
    expect(finDeTurno(c)).toContain("Ren se agarra a la pared de Grieta tras caer 30 m, sin hacerse daño (1 de movimiento).");
    expect([r.pos!.z, r.vida]).toEqual([-30, 1000]);
    // Si lo empujan contra la pared contraria, se suelta y vuelve a caer.
    expect(empujar(c, k, r, 1)!.frase).toMatch(/cae por Grieta: 10 m hasta el fondo/);
  });
  it("si no llega a donde quería, no ha gastado nada", () => {
    const { c, k, r } = campo([grieta({ y: 16, hondo: 40 })]);
    empujar(c, k, r, 8);
    finDeTurno(c);
    finDeTurno(c);
    expect(mover(c, "Ren", { punto: { x: 0, y: 90 }, segundos: 1 })).toHaveProperty("motivo");
    expect([!!r.cayendo, r.defendidos ?? 0]).toEqual([true, 0]);
  });
  it("si no puede librarse, cae hasta el fondo: 1 de Daño por metro", () => {
    const { c, k, r } = campo([grieta({ y: 16, hondo: 40 })]);
    empujar(c, k, r, 8);
    r.efectos.push(quieto);
    finDeTurno(c);
    expect(finDeTurno(c)).toContain("Ren sigue cayendo por Grieta: lleva 30 m.");
    expect(finDeTurno(c)).toContain("Ren llega al fondo tras caer 40 m por Grieta y recibe 40 de Daño por la caída (960 / 1000 PV).");
    expect([r.pos!.z, r.cayendo]).toEqual([-40, undefined]);
  });
  it("si es poco hondo y llega antes de poder agarrarse, cae", () => {
    const { c, k, r } = campo([grieta({ y: 16, hondo: 12 })]);
    empujar(c, k, r, 8);
    expect(r.pos!.z).toBe(-11);
    finDeTurno(c);
    expect(finDeTurno(c).join(" ")).toMatch(/llega al fondo tras caer 12 m por Grieta y recibe 12 de Daño/);
    expect([r.pos!.z, r.vida]).toEqual([-12, 988]);
  });
  it("de lo alto de una torre, igual; el jugador lo lee en el mapa", () => {
    const { c, k, r } = campo([torre], 5);
    empujar(c, k, r, 6);
    finDeTurno(c);
    r.efectos.push(quieto);
    finDeTurno(c);
    expect([r.pos!.z ?? 0, r.vida]).toEqual([0, 988]);
    k.pos = { x: 0, y: 5, z: 12 };
    r.pos = { x: 0, y: 4, z: 12 };
    empujar(c, r, k, 6);
    expect(panelCombate(c).mapa!.tu!.cayendo).toMatch(/Estás cayendo por Torre.*12 m en total/);
  });
  it("volar lo salva", () => {
    const { c, k, r } = campo([grieta({ y: 16, hondo: 12 })]);
    empujar(c, k, r, 8);
    finDeTurno(c);
    r.efectos.push({ nombre: "Volando", valor: 0, nivel: null, turnos: null, origen: "X" });
    finDeTurno(c);
    expect([r.vida, r.cayendo]).toEqual([1000, undefined]);
    // En el mapa le salen alas, también a un rival.
    expect(panelCombate(c).mapa!.posiciones.map((p) => !!p.vuela)).toEqual([false, true]);
  });
  it("un muro, una montaña o una columna que se levanta debajo lo recoge; uno de agua, no", () => {
    for (const [t, recoge] of [
      [tec("DOTO001R", [[40, "de Resistencia"]]), true],
      [tec("TENR302E", [[40, "de Resistencia"]]), true],
      [tec("KIRSUI", [], { nivel: 2 }), false],
    ] as const) {
      const { c, k, r } = campo([grieta({ y: 16, hondo: 40 })]);
      empujar(c, k, r, 8);
      finDeTurno(c);
      registrarTecnica(r, { ...t, efectos: [...t.efectos] }, { combate: c });
      expect([t.id, !r.cayendo && r.pos!.z! > 0]).toEqual([t.id, recoge]);
    }
    const { c, k, r } = campo([grieta({ y: 16, hondo: 40 })]);
    empujar(c, k, r, 8);
    finDeTurno(c);
    registrarTecnica(r, tec("DOTO002R", [[10, "de Daño"], [15, "de Rango"]]), { combate: c });
    fijarCentro(c, r, `${r.pos!.x}, ${r.pos!.y}`);
    anotarDeclaracion(c, r);
    expect(columnasAlFinal(c).join(" ")).toMatch(/Ren cae encima, a 15 m de alto, sin hacerse daño/);
  });
  it("el muro de un compañero lo recoge donde diga; si lo cambia de sitio, sigue cayendo", () => {
    const { c, k, r } = campo([grieta({ y: 10, hondo: 40 })], 6, ["DOTO103E"]);
    empujar(c, k, r, 8);
    expect(r.cayendo).toBeTruthy();
    const { x, y } = r.pos!;
    registrarTecnica(k, tec("DOTO001R", [[40, "de Resistencia"]], { variante: "Muro" }), { combate: c });
    expect(fijarCentro(c, k, `${x}, ${y}`)).toMatchObject({ resumen: expect.stringMatching(/Ren cae encima, a 2 m de alto/) });
    fijarCentro(c, k, "-9, 0");
    expect([!!r.cayendo, r.pos!.z]).toEqual([true, -15]);
  });
  it("dentro, las paredes lo paran como un muro", () => {
    const { c, k, r } = campo([grieta({ y: 14 })]);
    r.pos = { x: 0, y: 14, z: -20 };
    expect(empujar(c, k, r, 8)).toMatchObject({ contra: true, daño: 6 });
  });
  it("por la cuesta de un cráter rueda sin hacerse daño", () => {
    const { c, k, r } = campo([crater({ y: 18 })]);
    expect(empujar(c, k, r, 6)).toMatchObject({ daño: 0 });
    expect(r.pos!.z).toBe(-4);
  });
  it("si se rompe lo que lo sostiene, cae al suelo; sin pared no hay a qué agarrarse", () => {
    const { c, r } = campo([{ ...torre, altura: 50 }], 5);
    r.pos!.z = 50;
    quitarDelMapa(c, [c.mapa!.elementos[0]!]);
    expect(finDeTurno(c).join(" ")).toMatch(/Ren se queda sin apoyo y cae: 50 m hasta el suelo/);
    finDeTurno(c);
    finDeTurno(c);
    expect([r.pos!.z, movimientosLibres(r)]).toEqual([5, 0]);
    finDeTurno(c);
    expect([r.pos!.z ?? 0, r.vida]).toEqual([0, 950]);
  });
  it("quien vuela no cae; los Ryotenbin caen con menos daño", () => {
    const { c, k, r } = campo([grieta({ y: 16, hondo: 14 })]);
    r.efectos.push({ nombre: "Volando", valor: 0, nivel: null, turnos: null, origen: "X" });
    expect(empujar(c, k, r, 4)).toEqual({ frase: "lo empuja 4 metros", daño: 0 });
    r.flota = true;
    expect(dañoDeCaida(r, 14).daño).toBe(12);
  });
  it("Shichishou: el triple de su salto; Aterrizaje de acero, la mitad del resto; Caída suave, todo", () => {
    for (const [textos, daño] of [[["x a los metros de caída sin daño"], 5], [["x a los metros de caída sin daño", "Ignora el daño de caída hasta el triple, y la mitad del resto"], 3], [["Ignora daño de caída"], 0]] as const) {
      const { c, r } = campo([]);
      registrarTecnica(r, tec("INGT003R", textos.map((t) => [null, t]), { naturaleza: "Yang" }), { combate: c });
      expect(dañoDeCaida(r, 20).daño).toBe(daño);
      r.cayendo = { metros: 1, suelo: { x: 0, y: 0 } };
      finDeTurno(c);
      expect(r.aterriza).toBeTruthy(); // le vale hasta que llegue abajo
      delete r.cayendo;
      finDeTurno(c);
      expect(r.aterriza).toBeUndefined();
    }
  });
  it("Aramijutsu: el Empuje por Ráfaga lo lanza hacia arriba y cae esos metros", () => {
    const { c, k, r } = campo([], 6, ["FUUT301E"]);
    registrarTecnica(k, tec("FUUT001R", [[10, "de Daño"], [7, "de Empuje por Ráfaga"], [30, "de Rango"]], { naturaleza: "Fuuton" }), { combate: c, con: ["FUUT301E"] });
    anotarDeclaracion(c, k);
    const res = resolverAtaque(c, "Kaito", "Ren", "ninguna") as ResultadoAtaque;
    expect(res.resumen).toMatch(/lo lanza 7 metros hacia arriba y cae: 7 m hasta el suelo/);
    expect(r.pos).toEqual({ x: 0, y: 6, z: 7 });
    finDeTurno(c);
    finDeTurno(c);
    expect(r.pos).toEqual({ x: 0, y: 6 });
  });
});

describe("jutsus que abren el suelo", () => {
  const lanza = (forma: string, con: string[] = ["DOTO103E"]) => {
    const x = campo([], 12, con);
    registrarTecnica(x.k, tec("DOTO001R", [[40, "de Resistencia"]], { variante: forma }), { combate: x.c });
    return x;
  };
  it("Kōzō Sōzō da a elegir muro, agujero o grieta", () => {
    expect(formasDeHueco("DOTO001R", [])).toEqual([]);
    expect(formasDeHueco("DOTO001R", ["DOTO103E"])).toEqual(["Muro", "Agujero", "Grieta"]);
    expect(formasDeHueco("IWADOT", [], 5)).toEqual(["Elevación", "Agujero", "Grieta"]);
    expect(formasDeHueco("IWADOT", [], 4)).toEqual([]);
  });
  it("el agujero mide como su muro, hacia abajo; Enkei Keisei le dobla el diámetro", () => {
    expect(lanza("Agujero").c.mapa!.elementos).toMatchObject([{ aspecto: "agujero", radio: 3, hondo: 2 }]);
    expect(lanza("Agujero", ["DOTO103E", "DOTO101E"]).c.mapa!.elementos).toMatchObject([{ radio: 6, hondo: 2 }]);
  });
  it("la grieta se abre donde diga, a su alcance, y quien siga encima cae al cerrar el turno", () => {
    const { c, k, r } = lanza("Grieta");
    expect(fijarCentro(c, k, "0, 30")).toHaveProperty("motivo");
    const m = fijarCentro(c, k, "0, 10");
    expect(m).toHaveProperty("resumen");
    r.pos = { x: 0, y: 10 };
    expect(c.mapa!.elementos).toMatchObject([{ aspecto: "grieta", x: 0, y: 10, ancho: 6, largo: 2, hondo: 10 }]);
    expect(mover(c, "Ren", { punto: { x: 0, y: 13 }, segundos: 1 })).toHaveProperty("resumen"); // aún puede salir
    r.pos = { x: 0, y: 10 };
    r.segundosMovidos = 3;
    expect(finDeTurno(c).join(" ")).toMatch(/Ren cae por Grieta de Kaito: 10 m hasta el fondo/);
    r.efectos.push(quieto);
    expect(finDeTurno(c).join(" ")).toMatch(/recibe 10 de Daño por la caída/);
  });
});

describe("líquidos que caen dentro", () => {
  const lleno = (c: ReturnType<typeof campo>["c"], tipo: string) => c.mapa!.elementos.filter((e) => e.tipo === tipo);
  it("un río llena el agujero y sube a quien esté dentro", () => {
    const { c, r } = campo([agujero(), { nombre: "Río", tipo: "agua", x: 0, y: 9, ancho: 20, largo: 4 }]);
    r.pos = { x: 0, y: 5, z: -2 };
    expect(finDeTurno(c).join(" ")).toMatch(/Agujero se llena: queda Pozo de agua, 2 m de radio, y Ren sube/);
    expect(r.pos).toEqual({ x: 0, y: 5 });
    expect(lleno(c, "agua").map((e) => e.nombre)).toEqual(["Pozo de agua", "Río"]);
  });
  it("con agua de jutsu hacen falta tantos metros como su radio", () => {
    const { c, k } = campo([agujero()]);
    verterAgua(c, k, { x: 0, y: 5 }, 1);
    expect(finDeTurno(c).join(" ")).toMatch(/tiene 1 de los 2 m de agua/);
    verterAgua(c, k, { x: 0, y: 5 }, 3);
    finDeTurno(c);
    expect(lleno(c, "agua")).toMatchObject([{ nombre: "Pozo de agua", radio: 2 }, { radio: 2 }]);
  });
  it("una grieta se traga el charco y nunca se llena; un río sigue cayendo", () => {
    const { c, k } = campo([grieta(), { nombre: "Río", tipo: "agua", x: 0, y: 9, ancho: 20, largo: 4 }]);
    verterAgua(c, k, { x: 0, y: 2 }, 3);
    finDeTurno(c);
    expect(c.mapa!.elementos.map((e) => e.nombre)).toEqual(["Grieta", "Río"]);
  });
  it("la lava que cae quema a los de abajo", () => {
    const { c, r } = campo([grieta()]);
    r.pos = { x: 0, y: 5, z: -20 };
    c.zonas = [{ de: "Kaito", tecnica: "Lava", quemadura: 20, turnos: 3, lava: true, turno: 1, sitios: [{ x: 0, y: 2.5, radio: 1 }] }];
    expect(finDeTurno(c).join(" ")).toMatch(/Ren se quema en la lava: 100 de Daño/);
    expect(c.zonas.length).toBe(0);
  });
  it("en un cráter, el agua se junta en el centro", () => {
    const { c, k } = campo([crater()]);
    verterAgua(c, k, { x: 0, y: 2 }, 1);
    finDeTurno(c);
    expect(lleno(c, "agua")).toMatchObject([{ x: 0, y: 5, radio: 1 }]);
    expect(encimaDe(c.mapa!.elementos, { x: 0, y: 5 }).z).toBeUndefined();
  });
});

it("el narrador y el mapa saben qué hay y cuánto baja", () => {
  const { c } = campo([grieta()]);
  expect(describirEscenario(c).join("\n")).toMatch(/Grieta \(suelo\) en \(0, 5\), 40 × 4, grieta, 20 m de profundidad/);
  expect(panelCombate(c).mapa!.elementos[0]).toMatchObject({ aspecto: "grieta", hondo: 20 });
});

// Las que dicen cuánto suben, Kaen Suishin y lo que falta del gato (Ivan, 24-12-2026).
describe("técnicas que lanzan hacia arriba", () => {
  const pega = (t: TecnicaLanzada, antes?: (x: ReturnType<typeof campo>) => void) => {
    const x = campo([], 1);
    antes?.(x);
    registrarTecnica(x.k, t, { combate: x.c });
    anotarDeclaracion(x.c, x.k);
    const res = resolverAtaque(x.c, "Kaito", "Ren", "ninguna") as ResultadoAtaque;
    return { ...x, res };
  };
  it("Kanketsusen sube 5 m, 10 desde el nivel 4, y Mujin Meisai no", () => {
    const alto = (nivel: number, mas: Partial<TecnicaLanzada> = {}) => pega(tec("IWASUI", [[10, "de Daño"]], { nivel, ...mas })).r.pos!.z ?? 0;
    expect([alto(1), alto(3), alto(4), alto(5), alto(4, { variante: "Mujin Meisai" })]).toEqual([5, 5, 10, 10, 0]);
  });
  it("Kurēn Rendan empuja y además lo sube 5 m; sin librarse, 5 de Daño", () => {
    const { c, r, res } = pega(tec("TAJU201E", [[10, "de Daño"], [15, "de Empuje"]], { naturaleza: "Especialidad" }));
    expect(res.resumen).toMatch(/lo empuja 15 metros y lo lanza 5 metros hacia arriba/);
    expect(r.pos).toEqual({ x: 0, y: 16, z: 5 });
    const antes = r.vida;
    finDeTurno(c);
    finDeTurno(c);
    expect([antes - r.vida, r.pos!.z ?? 0]).toEqual([5, 0]);
  });
  it("Shōjun Fukku: 2 m, 10 con el Raiton Chakura Mōdo, y cae a 5", () => {
    const fukku = () => tec("YOTS101E", [[10, "de Daño"]], { naturaleza: "Especialidad" });
    expect(pega(fukku()).r.pos).toEqual({ x: 0, y: 6, z: 2 });
    expect(pega(fukku(), ({ k }) => k.mantenidas.push({ id: "YOTS101B", nombre: "Raiton Chakura Mōdo", coste: 0 } as never)).r.pos).toEqual({ x: 0, y: 6, z: 10 });
  });
  it("a quien vuela no lo levanta", () => {
    const { r } = pega(tec("IWASUI", [[10, "de Daño"]], { nivel: 4 }), ({ r }) => r.efectos.push({ nombre: "Volando", valor: 0, nivel: null, turnos: 3, origen: "X", tecnica: "X" }));
    expect(r.cayendo).toBeUndefined();
  });
});

describe("mientras cae", () => {
  const cae = (especialidades: string[] = []) => {
    const x = campo([], 12, especialidades);
    x.k.pos = { x: 0, y: 0, z: 10 };
    x.k.cayendo = { metros: 10, suelo: { x: 0, y: 0 }, entero: true };
    return x;
  };
  it("sale como estado «Cayendo» en el panel, en el mapa y para el narrador, y se va al llegar abajo", () => {
    const { c, k } = cae();
    const suyo = () => ({ panel: panelCombate(c).luchadores[0]!.efectos, mapa: panelCombate(c).mapa!.posiciones[0]!.estados ?? [], texto: estadoCombate(c) });
    expect(suyo().panel).toEqual(["Cayendo (10 m hasta el suelo; 1 acción y 0 de movimiento)"]);
    expect(suyo().mapa).toEqual(["cayendo"]);
    expect(suyo().texto).toMatch(/Kaito.*Cayendo \(10 m/);
    finDeTurno(c);
    expect([suyo().panel, suyo().mapa]).toEqual([[], []]);
    expect(suyo().texto).not.toMatch(/Cayendo/);
  });
  it("Kaen Suishin resta los metros de más del Enshōka, y solo se declara cayendo", () => {
    const { c, k } = cae(["KATO203E"]);
    const t = { id: "KATO002R", naturaleza: "Katon" };
    expect(motivoDeclaradas(k, t, ["KATO203E"])).toBeNull();
    const ensho = tec("KATO002R", [[10, "de Daño"], [6, "de Radio"], [8, "de Metros de Rango"]], { naturaleza: "Katon" });
    registrarTecnica(k, ensho, { combate: c, con: ["KATO203E"] });
    expect(ensho.efectos.some((e) => /Metros de Rango/.test(e.tipo))).toBe(false);
    finDeTurno(c);
    expect(k.vida).toBe(1000 - 12); // 20 m menos 8
    expect(motivoDeclaradas(k, t, ["KATO203E"])).toMatch(/cayendo/);
  });
  it("Shichishou: cambia una vez dónde cae, hasta lo que salta, sin gastar movimiento", () => {
    const { c, k } = cae();
    registrarTecnica(k, tec("INGT003R", [[null, "×3 a los metros de caída sin daño"], [2, "de Esquiva al reposicionarse"]], { naturaleza: "Yang" }), { combate: c });
    expect(mover(c, "Kaito", { punto: { x: 9, y: 0 }, segundos: 1 })).toEqual({ resumen: "Kaito se recoloca en el aire: caerá en (5, 0)." });
    finDeTurno(c);
    expect(k.pos).toEqual({ x: 5, y: 0 });
  });
  it("Arrastre protege a quien cae al lado y Pisada silenciosa da Sigilo un turno", () => {
    const { c, k, r } = cae();
    r.pos = { x: 1, y: 0, z: 10 };
    r.cayendo = { metros: 0, suelo: { x: 1, y: 0 }, entero: true };
    const antes = k.cuerpoActual.sigilo;
    registrarTecnica(k, tec("INGT003R", [[null, "×3 a los metros de caída sin daño"], [null, "Puede aterrizar y cargar a otra persona"], [3, "de Sigilo tras caer"]], { naturaleza: "Yang" }), { combate: c, aliados: [r] });
    finDeTurno(c);
    expect(r.vida).toBe(1000); // 10 m, y el triple de su salto son 15
    expect(k.cuerpoActual.sigilo).toBe(antes + 3);
    finDeTurno(c);
    expect(k.cuerpoActual.sigilo).toBe(antes);
  });
});
