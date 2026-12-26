import { describe, expect, it } from "vitest";

import {
  buscarParticipante,
  caminoDeSombra,
  empezarCombate,
  enVuelo,
  motivoRequisito,
  mover,
  posicionEntre,
  prepararEscenario,
  registrarTecnica,
  resolverAtaque,
  sombraEn,
  sombrasDelSol,
  cambiarEscena,
  finDeTurno,
  motivoTaiAtari,
  delatadoPorAstros,
  fijarCentro,
  unirSombra,
  cargarTaiAtari,
  type TecnicaLanzada,
} from "./combate.js";
import { anotarDeclaracion, panelCombate } from "./turnos.js";
import { apuntarKorin } from "./combate/posiciones.js";

// Posiciones y escenario (Ivan, 19-12-2026).
const cuerpo = { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
const pj = { nombre: "Shikaku", atributos: { FUE: 20, DES: 30, CCK: 40, INT: 30 }, cuerpo };
const ren = { nombre: "Ren", atributos: { FUE: 10, DES: 10, CCK: 50, INT: 60 }, cuerpo };
const tec = (id: string, nombre: string, naturaleza: string, nivel: number, efectos: [number | null, string][]): TecnicaLanzada => ({
  id,
  nombre,
  naturaleza,
  nivel,
  efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })),
});
const combate = (renEn: { x: number; y: number }) => {
  const c = empezarCombate(pj, [ren]);
  prepararEscenario(c, { posiciones: [{ nombre: "Shikaku", x: 0, y: 0 }, { nombre: "Ren", ...renEn }], elementos: [] });
  return c;
};

describe("posiciones y escenario", () => {
  it("técnicas de área: tras el primer objetivo, solo los que están dentro de su Radio", () => {
    const c = empezarCombate(pj, [ren, { ...ren, nombre: "Kai" }, { ...ren, nombre: "Lejos" }]);
    prepararEscenario(c, { posiciones: [{ nombre: "Shikaku", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 8 }, { nombre: "Kai", x: 3, y: 10 }, { nombre: "Lejos", x: 0, y: 25 }], elementos: [] });
    const t = buscarParticipante(c, "Shikaku")!;
    registrarTecnica(t, tec("KATO002R", "Bola de fuego", "Katon", 2, [[30, "de Daño"], [5, "de Radio"]]), { combate: c });
    anotarDeclaracion(c, t);
    expect(resolverAtaque(c, "Shikaku", "Ren", "ninguna")).toMatchObject({ daño: 30 });
    expect(resolverAtaque(c, "Shikaku", "Kai", "ninguna")).toMatchObject({ daño: 30 });
    expect(resolverAtaque(c, "Shikaku", "Lejos", "ninguna")).toMatchObject({ motivo: expect.stringMatching(/fuera del área/) });
  });
  it("técnicas de área: el centro lo dice el narrador (con su Rango) o es el usuario si sale de él", () => {
    const c = empezarCombate(pj, [ren, { ...ren, nombre: "Kai" }]);
    prepararEscenario(c, { posiciones: [{ nombre: "Shikaku", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 8 }, { nombre: "Kai", x: 0, y: 3 }], elementos: [] });
    const t = buscarParticipante(c, "Shikaku")!;
    // Cae en (0, 9), a 20 m de Rango: Ren dentro, Kai fuera (también como primer objetivo).
    registrarTecnica(t, tec("KATO002R", "Bola de fuego", "Katon", 2, [[30, "de Daño"], [3, "de Radio"], [20, "de Rango"]]), { combate: c });
    anotarDeclaracion(c, t);
    expect(fijarCentro(c, t, "0, 30")).toHaveProperty("motivo");
    expect(fijarCentro(c, t, "0, 9")).toMatchObject({ resumen: expect.stringMatching(/dentro Ren/) });
    expect(panelCombate(c).mapa?.areas).toContainEqual({ nombre: "Bola de fuego", x: 0, y: 9, radio: 3, rival: false });
    expect(resolverAtaque(c, "Shikaku", "Kai", "ninguna")).toHaveProperty("motivo");
    expect(resolverAtaque(c, "Shikaku", "Ren", "ninguna")).toMatchObject({ daño: 30 });
    // A su alrededor: centrada en el usuario; Kai (3 m) dentro, Ren (8 m) fuera.
    finDeTurno(c);
    const giro = { ...tec("FUUT003R", "Onda de viento", "Fuuton", 2, [[20, "de Daño"], [5, "de Radio"]]), centroUsuario: true };
    registrarTecnica(t, giro, { combate: c });
    anotarDeclaracion(c, t);
    expect(resolverAtaque(c, "Shikaku", "Ren", "ninguna")).toHaveProperty("motivo");
    expect(resolverAtaque(c, "Shikaku", "Kai", "ninguna")).toMatchObject({ daño: 20 });
  });
  it("Senpō: Hakkei (SPGT303E): entero al objetivo, la mitad del Daño a quien esté a 3 m o menos de él", () => {
    const c = empezarCombate(pj, [ren, { ...ren, nombre: "Kai" }, { ...ren, nombre: "Lejos" }]);
    prepararEscenario(c, { posiciones: [{ nombre: "Shikaku", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 1 }, { nombre: "Kai", x: 2, y: 2 }, { nombre: "Lejos", x: 0, y: 9 }], elementos: [] });
    const t = buscarParticipante(c, "Shikaku")!;
    registrarTecnica(t, tec("SPGT303E", "Senpō: Hakkei", "Especialidad", 5, [[40, "de Daño"], [6, "de Inmovilización"], [null, "Mitad de Daño a los Lados"]]), { combate: c });
    anotarDeclaracion(c, t);
    expect(resolverAtaque(c, "Shikaku", "Ren", "ninguna")).toMatchObject({ daño: 40 });
    const kai = resolverAtaque(c, "Shikaku", "Kai", "ninguna");
    expect(kai).toMatchObject({ daño: 20 });
    expect(buscarParticipante(c, "Kai")!.efectos.some((e) => e.nombre === "Inmovilización")).toBe(false);
    expect(resolverAtaque(c, "Shikaku", "Lejos", "ninguna")).toHaveProperty("motivo");
  });
  it("Tentai Kage (SHOK203E): zona que va con quien la lanza, sin niebla, +Daño Hiru de día y rivales sin ocultarse de noche", () => {
    const c = combate({ x: 0, y: 30 });
    const t = buscarParticipante(c, "Shikaku")!;
    const r = buscarParticipante(c, "Ren")!;
    cambiarEscena(c, { momento: "dia", niebla: "niebla" });
    expect(t.visionEscena).toContain("niebla");
    registrarTecnica(t, tec("SHOK203E", "Tentai Kage", "Especialidad", 1, [[20, "de Radio"], [null, "Hiru: 4 de Daño Extra a Efectos Hiru"]]), { combate: c });
    expect(c.auras).toHaveLength(1);
    expect(t.visionEscena).toBeUndefined();
    expect(r.visionEscena).toContain("niebla");
    const esfera = tec("SHOK001R", "Esfera", "Ninjutsu", 1, [[20, "de Daño"], [null, "Hiru: 5 de Daño por Quemadura"]]);
    registrarTecnica(t, esfera, { combate: c });
    expect(esfera.efectos).toContainEqual({ valor: 9, tipo: "de Daño por Quemadura" });
    // Va con él: al acercarse, Ren queda dentro.
    mover(c, "Shikaku", { hacia: "Ren", segundos: 3 });
    expect(r.visionEscena).toBeUndefined();
    for (let i = 0; i < 3; i++) finDeTurno(c);
    expect(c.auras ?? []).toHaveLength(0);
    // De noche, el rival en la zona brilla.
    cambiarEscena(c, { momento: "noche" });
    registrarTecnica(t, tec("SHOK203E", "Tentai Kage", "Especialidad", 1, [[20, "de Radio"], [null, "Hiru: 4 de Daño Extra a Efectos Hiru"]]), { combate: c });
    expect(delatadoPorAstros(c, r)).toMatch(/brilla/);
    expect(delatadoPorAstros(c, t)).toBeNull();
  });
  it("Tai Atari (JINS002R): solo tras 15 m de sprint este turno, +1/3 de la Velocidad al siguiente golpe", () => {
    const c = combate({ x: 0, y: 30 });
    const t = buscarParticipante(c, "Shikaku")!;
    mover(c, "Shikaku", { hacia: "Ren", segundos: 2 });
    expect(motivoTaiAtari(t)).toMatch(/10 m/);
    mover(c, "Shikaku", { hacia: "Ren", segundos: 1 });
    expect(motivoTaiAtari(t)).toBeNull();
    expect(cargarTaiAtari(t, "JINS002R", "Tai Atari")).toMatch(/\+3 de Daño/);
    const g = tec("TAIJ002R", "Golpe Fuerte", "Taijutsu", 1, [[10, "de Daño"]]);
    registrarTecnica(t, g, { combate: c });
    expect(g.efectos).toContainEqual({ valor: 3, tipo: "de Daño" });
    finDeTurno(c);
    expect(motivoTaiAtari(t)).toMatch(/0 m/);
  });
  it("el Rango de la técnica: más lejos, no llega", () => {
    const c = combate({ x: 0, y: 20 });
    registrarTecnica(c.participantes[0]!, tec("NARA101B", "Kagemane No Jutsu", "Yin", 0, [[10, "de Rango"]]));
    expect(resolverAtaque(c, "Shikaku", "Ren", "ninguna")).toMatchObject({ daño: 0, receptor: null, resumen: expect.stringMatching(/no alcanza.*20.*Rango es de 10/) });
  });

  it("cuerpo a cuerpo solo a 2 m o menos; hay que acercarse con mover", () => {
    const c = combate({ x: 0, y: 6 });
    const golpe = tec("TAIJ001R", "Golpe", "Taijutsu", 1, [[10, "de Daño"]]);
    registrarTecnica(c.participantes[0]!, golpe);
    expect(resolverAtaque(c, "Shikaku", "Ren", "ninguna")).toMatchObject({ daño: 0, resumen: expect.stringMatching(/cuerpo a cuerpo/) });
    // Velocidad 10: 5 m por segundo.
    expect(mover(c, "Shikaku", { hacia: "Ren", segundos: 1 })).toMatchObject({ resumen: expect.stringMatching(/5 m en 1 s/) });
    registrarTecnica(c.participantes[0]!, golpe);
    expect(resolverAtaque(c, "Shikaku", "Ren", "ninguna")).toMatchObject({ daño: 10 });
  });

  it("moverse: Velocidad/2 por segundo y como mucho 3 segundos por turno", () => {
    const c = combate({ x: 0, y: 40 });
    expect(mover(c, "Shikaku", { hacia: "Ren", segundos: 2, metros: 12 })).toMatchObject({ motivo: expect.stringMatching(/10 m/) });
    expect(mover(c, "Shikaku", { hacia: "Ren", segundos: 2 })).toMatchObject({ resumen: expect.stringMatching(/10 m/) });
    expect(mover(c, "Shikaku", { hacia: "Ren", segundos: 2 })).toMatchObject({ motivo: expect.stringMatching(/le quedan 1/) });
  });

  it("un obstáculo en medio corta lo que va a distancia", () => {
    const c = combate({ x: 0, y: 10 });
    prepararEscenario(c, { elementos: [{ nombre: "Roca", tipo: "obstaculo", x: 0, y: 5, radio: 1 }] });
    registrarTecnica(c.participantes[0]!, tec("KATO001R", "Bola de fuego", "Katon", 1, [[10, "de Daño"]]));
    expect(resolverAtaque(c, "Shikaku", "Ren", "ninguna")).toMatchObject({ daño: 0, resumen: expect.stringMatching(/Roca se interpone/) });
  });

  it("el Kagemane rodea un obstáculo, o se une a su sombra si la echa (Ivan, 22-12-2026)", () => {
    const c = combate({ x: 0, y: 10 });
    prepararEscenario(c, { elementos: [{ nombre: "Roca", tipo: "obstaculo", x: 0, y: 5, radio: 3 }] });
    // Rodeándola por un lado (3,5 m de la línea) son unos 12,2 m: con 11 de Rango no llega.
    registrarTecnica(c.participantes[0]!, tec("NARA101B", "Kagemane No Jutsu", "Yin", 0, [[11, "de Rango"]]));
    expect(resolverAtaque(c, "Shikaku", "Ren", "ninguna")).toMatchObject({ resumen: expect.stringMatching(/rodeando Roca/) });
    registrarTecnica(c.participantes[0]!, tec("NARA101B", "Kagemane No Jutsu", "Yin", 0, [[13, "de Rango"]]));
    expect(resolverAtaque(c, "Shikaku", "Ren", "ninguna")).toMatchObject({ receptor: "Ren" });
    // Si la roca echa sombra (tiene altura y hay sol), se une a ella y sigue recto.
    cambiarEscena(c, { momento: "dia" });
    prepararEscenario(c, { elementos: [{ nombre: "Roca", tipo: "obstaculo", x: 0, y: 5, radio: 3, altura: 2 }], sol: "este" });
    registrarTecnica(c.participantes[0]!, tec("NARA101B", "Kagemane No Jutsu", "Yin", 0, [[11, "de Rango"]]));
    expect(resolverAtaque(c, "Shikaku", "Ren", "ninguna")).toMatchObject({ receptor: "Ren" });
  });

  it("el Kagemane se dibuja como una franja: al extenderse, hasta su Rango, doblada en un obstáculo y mientras atrapa (Ivan, 22-12-2026)", () => {
    const c = combate({ x: 0, y: 10 });
    const s = c.participantes[0]!;
    const r = buscarParticipante(c, "Ren")!;
    const areas = () => panelCombate(c).mapa!.areas;
    const lanzar = (rango: number) => {
      c.pendientes = [];
      s.ultima = tec("NARA101B", "Kagemane No Jutsu", "Yin", 0, [[rango, "de Rango"]]);
      s.mantenidas = [{ id: "NARA101B", nombre: "Kagemane No Jutsu", porTurno: 15, desde: c.turno }];
    };
    lanzar(15);
    expect(areas()).toEqual([{ nombre: "Kagemane No Jutsu", x: 0, y: 0, radio: 0, rival: false, sombra: true, puntos: [{ x: -0.5, y: 0 }, { x: -0.5, y: 10 }, { x: 0.5, y: 10 }, { x: 0.5, y: 0 }] }]);
    lanzar(6);
    expect(areas()[0]!.puntos![1]).toEqual({ x: -0.5, y: 6 });
    prepararEscenario(c, { elementos: [{ nombre: "Roca", tipo: "obstaculo", x: 0, y: 5, radio: 3 }] });
    lanzar(20);
    expect(areas()[0]!.puntos).toHaveLength(6);
    // Por una sombra va con ella: la franja solo sale en lo que queda fuera.
    prepararEscenario(c, { elementos: [{ nombre: "Toldo", tipo: "sombra", x: 0, y: 5, ancho: 4, largo: 4 }] });
    expect(areas().map((a) => a.puntos!.map((p) => p.y))).toEqual([[0, 3, 3, 0], [7, 10, 10, 7]]);
    // Atrapado: sigue en el mapa aunque ya no haya nada pendiente, hasta que lo suelta o deja de mantenerlo.
    prepararEscenario(c, { elementos: [{ nombre: "Roca", tipo: "obstaculo", x: 0, y: 5, radio: 3 }] });
    unirSombra(c, s, r, true);
    expect(areas()).toHaveLength(1);
    c.pendientes = [];
    s.mantenidas = [{ id: "NARA101B", nombre: "Kagemane No Jutsu", porTurno: 15 }];
    expect(areas()).toMatchObject([{ sombra: true }]);
    s.mantenidas = [];
    expect(areas()).toEqual([]);
    finDeTurno(c);
    expect(r.enSombraDe).toBeUndefined();
  });

  it("el Empuje aleja al golpeado y la espalda la saca el motor", () => {
    const c = combate({ x: 0, y: 5 });
    registrarTecnica(c.participantes[0]!, tec("FUUT001R", "Ráfaga", "Fuuton", 1, [[10, "de Empuje"]]));
    resolverAtaque(c, "Shikaku", "Ren", "ninguna");
    expect(buscarParticipante(c, "Ren")!.pos).toEqual({ x: 0, y: 15 });
    // Ren mira a Shikaku (al sur); un aliado que llega desde el norte le da por la espalda.
    const r = buscarParticipante(c, "Ren")!;
    const s = buscarParticipante(c, "Shikaku")!;
    expect(posicionEntre(c, s, r).espalda).toBeUndefined();
    s.pos = { x: 0, y: 25 };
    r.mira = { x: 0, y: -1 };
    expect(posicionEntre(c, s, r).espalda).toBe(true);
  });

  it("Empuje contra algo sólido: se para delante y recibe los metros que faltaban (Ivan, 21-12-2026)", () => {
    const c = combate({ x: 0, y: 5 });
    // Muro de 2 m de grosor con la cara a 10 m: Ren recorre 5 de los 10 m y choca.
    prepararEscenario(c, { elementos: [{ nombre: "Muro", tipo: "obstaculo", x: 0, y: 11, ancho: 10, largo: 2, altura: 3 }] });
    const r = buscarParticipante(c, "Ren")!;
    const vida = r.vida;
    registrarTecnica(c.participantes[0]!, tec("FUUT001R", "Ráfaga", "Fuuton", 1, [[4, "de Daño"], [10, "de Empuje"]]));
    const res = resolverAtaque(c, "Shikaku", "Ren", "ninguna");
    expect(res).toMatchObject({ daño: 9, resumen: expect.stringMatching(/contra Muro, que le hace 5 de daño/) });
    expect(r.pos!.y).toBeCloseTo(10, 0);
    expect(r.vida).toBe(vida - 9);
    // Tras romper el Bloqueo, también empuja.
    r.pos = { x: 0, y: 5 };
    r.bloqueo = { resistencia: 1, nivel: 1 } as never;
    registrarTecnica(c.participantes[0]!, tec("FUUT001R", "Ráfaga", "Fuuton", 1, [[4, "de Daño"], [2, "de Empuje"]]));
    expect(resolverAtaque(c, "Shikaku", "Ren", "bloqueo")).toMatchObject({ resumen: expect.stringMatching(/lo empuja 2 metros/) });
    expect(r.pos).toEqual({ x: 0, y: 7 });
  });

  it("sombras: obstáculos y cuerpos con el sol; el Kagemane va a la sombra del objetivo", () => {
    const c = combate({ x: 0, y: 12 });
    cambiarEscena(c, { momento: "anochecer" });
    prepararEscenario(c, { elementos: [{ nombre: "Pino", tipo: "obstaculo", x: 5, y: 0, radio: 0.5, altura: 4 }], sol: "sur" });
    // Al anochecer, el triple: el pino echa 0,5 + 12 m hacia el norte.
    expect(sombrasDelSol(c).find((s) => s.de === "Pino")!.hasta).toEqual({ x: 5, y: 12.5 });
    expect(sombraEn(c, { x: 5, y: 8 })).toBe("sombra de Pino");
    // Ren mide 1,7: su sombra va de y=12 a y≈17,4. La de Shikaku va hacia él, 5,1 + 0,3 m, y por ella avanza gratis.
    expect(sombraEn(c, { x: 0, y: 0 }, "Shikaku")).toBeNull();
    const [s, r] = [buscarParticipante(c, "Shikaku")!, buscarParticipante(c, "Ren")!];
    expect(caminoDeSombra(c, s, r)).toMatchObject({ metros: 6, por: [] });
    // Con el sol al norte, la sombra de Ren viene hacia Shikaku y el Kagemane de 10 m llega.
    prepararEscenario(c, { sol: "norte" });
    expect(caminoDeSombra(c, s, r)!.metros).toBe(6);
    registrarTecnica(c.participantes[0]!, tec("NARA101B", "Kagemane No Jutsu", "Yin", 0, [[10, "de Rango"]]));
    expect(resolverAtaque(c, "Shikaku", "Ren", "ninguna")).toMatchObject({ receptor: "Ren" });
  });

  it("Enkaku Enshū No Jin: Radio Central desde el Nara; desde el extremo de la sombra, Radio a Distancia y dentro del Rango del Kagemane", () => {
    const c = empezarCombate(pj, [ren, { ...ren, nombre: "Kai" }]);
    prepararEscenario(c, { posiciones: [{ nombre: "Shikaku", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 18 }, { nombre: "Kai", x: 0, y: 4 }], elementos: [] });
    const t = buscarParticipante(c, "Shikaku")!;
    const enkaku = () => ({ ...tec("NARA103E", "Enkaku Enshū No Jin", "Especialidad", 1, [[5, "de Radio a Distancia"], [10, "de Radio Central"]]), centroUsuario: true });
    // Sin Kagemane activo, no hay extremo de sombra: solo desde el usuario.
    registrarTecnica(t, enkaku(), { combate: c });
    anotarDeclaracion(c, t);
    expect(fijarCentro(c, t, "0, 17")).toMatchObject({ motivo: expect.stringMatching(/Kagemane activo/) });
    expect(resolverAtaque(c, "Shikaku", "Kai", "ninguna")).not.toHaveProperty("motivo");
    expect(resolverAtaque(c, "Shikaku", "Ren", "ninguna")).toMatchObject({ motivo: expect.stringMatching(/fuera del área/) });
    finDeTurno(c);
    t.cooldowns = {};
    t.mantenidas.push({ id: "NARA101B", nombre: "Kagemane No Jutsu", porTurno: 15, efectos: [{ valor: 20, tipo: "de Rango" }] });
    registrarTecnica(t, enkaku(), { combate: c });
    anotarDeclaracion(c, t);
    expect(fijarCentro(c, t, "0, 25")).toMatchObject({ motivo: expect.stringMatching(/llega a 20 m/) });
    expect(fijarCentro(c, t, "0, 17")).toMatchObject({ resumen: expect.stringMatching(/5 m de Radio a Distancia: dentro Ren/) });
    expect(resolverAtaque(c, "Shikaku", "Kai", "ninguna")).toMatchObject({ motivo: expect.stringMatching(/fuera del área/) });
    expect(resolverAtaque(c, "Shikaku", "Ren", "ninguna")).not.toHaveProperty("motivo");
  });
  it("el Nara usa cualquier sombra del mapa y solo gasta Rango fuera de ellas (Ivan, 22-12-2026)", () => {
    const c = combate({ x: 0, y: 30 });
    const [s, r] = [buscarParticipante(c, "Shikaku")!, buscarParticipante(c, "Ren")!];
    // Dos toldos, uno a un lado: 5 m hasta el primero, 2 entre los dos y 3 hasta los pies de Ren.
    const toldos = [{ nombre: "Toldo", tipo: "sombra" as const, x: 0, y: 10, ancho: 4, largo: 10 }, { nombre: "Lona", tipo: "sombra" as const, x: 0, y: 22, ancho: 4, largo: 10 }];
    prepararEscenario(c, { elementos: toldos });
    expect(caminoDeSombra(c, s, r)).toMatchObject({ metros: 10, por: ["Toldo", "Lona"] });
    const lanzar = (rango: number) => {
      registrarTecnica(s, tec("NARA101B", "Kagemane No Jutsu", "Yin", 0, [[rango, "de Rango"]]));
      return resolverAtaque(c, "Shikaku", "Ren", "ninguna");
    };
    expect(lanzar(9)).toMatchObject({ receptor: null, resumen: expect.stringMatching(/a 10 metros fuera de las sombras, pasando por Toldo y Lona y su Rango es de 9/) });
    expect(lanzar(10)).toMatchObject({ receptor: "Ren" });
    // El Kōrin suma si con su Rango llega a tocar una sombra: con 5 toca el toldo; con 4, no.
    apuntarKorin(c, s, tec("NARA001R", "Kōrin", "Yin", 0, [[6, "de Rango"]]));
    expect(lanzar(4)).toMatchObject({ receptor: null, resumen: expect.stringMatching(/su Rango es de 4\./) });
    expect(lanzar(5)).toMatchObject({ receptor: "Ren" });
    // Una sombra apartada de la línea también vale si así gasta menos.
    prepararEscenario(c, { elementos: [{ nombre: "Muro en sombra", tipo: "sombra", x: 6, y: 15, ancho: 2, largo: 30 }] });
    expect(caminoDeSombra(c, s, r)).toMatchObject({ metros: 10, por: ["Muro en sombra"] });
    expect(panelCombate(c).mapa!.sombras).toEqual([]);
  });

  it("en el estadio, con 84 tramos de muro, el camino se calcula rápido", () => {
    const c = combate({ x: 50, y: 0 });
    cambiarEscena(c, { momento: "anochecer" });
    prepararEscenario(c, { elementos: Array.from({ length: 84 }, (_, i) => ({ nombre: `Muro ${i}`, tipo: "obstaculo" as const, x: 60 * Math.cos((i * Math.PI) / 42), y: 40 * Math.sin((i * Math.PI) / 42), radio: 2, altura: 15 })), sol: "norte" });
    const antes = performance.now();
    expect(caminoDeSombra(c, buscarParticipante(c, "Shikaku")!, buscarParticipante(c, "Ren")!)!.metros).toBeLessThan(50);
    expect(performance.now() - antes).toBeLessThan(500);
  });

  it("Kagesō (NARA102E): varios Kōrin en el mismo turno suman su Rango", () => {
    const c = combate({ x: 0, y: 12 });
    const t = buscarParticipante(c, "Shikaku")!;
    const korin = tec("NARA001R", "Kōrin", "Yin", 0, [[8, "de Rango"]]);
    apuntarKorin(c, t, korin);
    apuntarKorin(c, t, korin);
    expect(t.korin!.rango).toBe(8);
    t.especialidades = ["NARA102E"];
    apuntarKorin(c, t, korin);
    expect(t.korin!.rango).toBe(16);
  });
  it("cueva: sin cielo y se ve como de noche", () => {
    const c = combate({ x: 0, y: 3 });
    cambiarEscena(c, { momento: "dia" });
    prepararEscenario(c, { elementos: [{ nombre: "Cueva", tipo: "cueva", x: 0, y: 0, radio: 2 }] });
    expect(buscarParticipante(c, "Shikaku")!.visionEscena).toEqual(["noche"]);
    expect(buscarParticipante(c, "Ren")!.visionEscena).toBeUndefined();
  });

  it("vuelo: Velocidad en Vuelo mientras se mantiene, y «Solo en vuelo»", () => {
    const c = combate({ x: 0, y: 3 });
    const p = c.participantes[0]!;
    expect(motivoRequisito(p, "Solo en vuelo", "Kōka No Hane")).toMatch(/no está volando/);
    const v = p.cuerpoActual.velocidad;
    registrarTecnica(p, tec("ORIG202E", "Kami No Tsubasa", "Especialidad", 4, [[3, "de Velocidad en Vuelo"]]), { porTurno: 40 });
    expect(enVuelo(p)).toBe(true);
    expect(p.cuerpoActual.velocidad).toBe(v + 3);
    expect(motivoRequisito(p, "Solo en vuelo", "Kōka No Hane")).toBeNull();
  });

  it("técnicas que dejan quieto a quien las usa (Ivan, 19-12-2026)", () => {
    const c = combate({ x: 0, y: 30 });
    const shikaku = c.participantes[0]!;
    // Moverse antes de lanzar el Kagemane sí; después, ya no ese turno.
    expect(mover(c, "Shikaku", { hacia: "Ren", segundos: 1 })).toHaveProperty("resumen");
    registrarTecnica(shikaku, tec("NARA101B", "Kagemane No Jutsu", "Yin", 0, [[10, "de Rango"]]), { combate: c });
    expect(mover(c, "Shikaku", { hacia: "Ren", segundos: 1 })).toMatchObject({ motivo: expect.stringMatching(/sombra/) });
    finDeTurno(c);
    expect(mover(c, "Shikaku", { hacia: "Ren", segundos: 1 })).toHaveProperty("resumen");
    // Con Junbi (NARA101E) no se queda quieto.
    shikaku.especialidades = ["NARA101E"];
    registrarTecnica(shikaku, tec("NARA101B", "Kagemane No Jutsu", "Yin", 0, [[10, "de Rango"]]), { combate: c });
    expect(mover(c, "Shikaku", { hacia: "Ren", segundos: 1 })).toHaveProperty("resumen");
    // Mantenida que no deja moverse (Tatsumaki).
    registrarTecnica(shikaku, tec("FUUT003R", "Tatsumaki No Jutsu", "Fuuton", 2, [[10, "de Daño por Turno"]]), { combate: c, porTurno: 30 });
    expect(mover(c, "Shikaku", { hacia: "Ren", segundos: 1 })).toMatchObject({ motivo: expect.stringMatching(/Tatsumaki.*desactivar/) });
  });

  it("Kakuremino: Sigilo solo quieto; al moverse se deshace", () => {
    const c = combate({ x: 0, y: 30 });
    const shikaku = c.participantes[0]!;
    const antes = shikaku.cuerpoActual.sigilo;
    registrarTecnica(shikaku, tec("GENKAK", "Kakuremino No Jutsu", "Yin", 1, [[6, "de Sigilo mientras permanece inmóvil"]]), { combate: c, porTurno: 5 });
    expect(shikaku.cuerpoActual.sigilo).toBe(antes + 6);
    expect(mover(c, "Shikaku", { hacia: "Ren", segundos: 1 })).toMatchObject({ resumen: expect.stringMatching(/deshace Kakuremino/) });
    expect(shikaku.cuerpoActual.sigilo).toBe(antes);
  });
});
