import { describe, expect, it } from "vitest";

import { buscarParticipante, empezarCombate, motivoCooldown, motivoReaccion, motivoRefuerzo, prepararEscenario, registrarTecnica, resolverAtaque, type DatosLuchador, type TecnicaLanzada } from "./combate.js";
import { anotarDeclaracion, cerrarTurno, faltaPorResolver, panelCombate } from "./turnos.js";

// Normas 13.7 (Ivan, 25-12-2026): Choque (DEFE003R) es una técnica que se lanza antes del ninjutsu.
const cuerpo = { salud: 60, velocidad: 20, tenketsu: 40, sigilo: 10 };
const atributos = { FUE: 20, DES: 30, CCK: 40, INT: 30 };
const tec = (id: string, naturaleza: string, daño: number, mas: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre: id, naturaleza, nivel: 1, coste: 30, efectos: daño ? [{ valor: daño, tipo: "de Daño" }] : [], ...mas });
const choque = (daño = 0) => tec("DEFE003R", "Taijutsu", daño, { nombre: "Choque", coste: 10 });
/** Sin mejoras: no se abre el pulso. */
const NADIE = { sinRefuerzo: ["Kaito", "Ren"] };

const duelo = (kaito: Partial<DatosLuchador> = {}, ren: Partial<DatosLuchador> = {}) => {
  const c = empezarCombate({ nombre: "Kaito", atributos, cuerpo, ...kaito }, [{ nombre: "Ren", atributos, cuerpo, ...ren }]);
  prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 5 }], elementos: [] });
  const de = (n: string) => buscarParticipante(c, n)!;
  const lanzar = (quien: string, t: TecnicaLanzada, respuesta?: string, reaccion = false) => {
    const notas = registrarTecnica(de(quien), t, { combate: c });
    anotarDeclaracion(c, de(quien), { reaccion, ...(respuesta ? { respuesta } : {}) });
    return notas;
  };
  return { c, k: de("Kaito"), r: de("Ren"), lanzar };
};
const ok = (r: ReturnType<typeof resolverAtaque>) => {
  if ("motivo" in r) throw new Error(r.motivo);
  return r;
};

describe("Choque: se lanza antes del ninjutsu", () => {
  it("prepara el siguiente ninjutsu y no es un ataque", () => {
    const { c, k, lanzar } = duelo();
    lanzar("Kaito", choque(10));
    expect(c.pendientes ?? []).toEqual([]);
    expect(k.cooldowns.DEFE003R).toBe(2);
    lanzar("Kaito", tec("TAIJ002R", "Taijutsu", 20));
    expect(k.choque).toEqual({ daño: 10 }); // un golpe no lo gasta
    lanzar("Kaito", tec("KATO001R", "Katon", 40));
    expect(k.choque).toBeUndefined();
    expect(k.ultima?.choque).toEqual({ daño: 10 });
  });
  it("solo vale para el turno en que se lanza", () => {
    const { c, k, lanzar } = duelo();
    lanzar("Kaito", choque());
    cerrarTurno(c);
    expect(k.choque).toBeUndefined();
  });
  it("sin Choque, los dos ninjutsus no chocan y el ataque llega entero", () => {
    const { c, k, lanzar } = duelo();
    lanzar("Ren", tec("DOTO001R", "Doton", 60));
    lanzar("Kaito", tec("KATO001R", "Katon", 80), undefined, true);
    const r = ok(resolverAtaque(c, "Ren", "Kaito", "choque"));
    expect(r).toMatchObject({ receptor: "Kaito", daño: 60 });
    expect(r.resumen).toMatch(/nadie ha lanzado antes Choque/);
    expect(k.vida).toBe(k.vidaMax - 60);
  });
  it("con Choque, sus mejoras suman y la diferencia sigue", () => {
    const { c, lanzar } = duelo();
    lanzar("Ren", tec("DOTO001R", "Doton", 60));
    lanzar("Kaito", choque(10));
    lanzar("Kaito", tec("KATO001R", "Katon", 45), undefined, true);
    expect(ok(resolverAtaque(c, "Ren", "Kaito", "choque", NADIE))).toMatchObject({ receptor: "Kaito", daño: 5 });
  });
  it("basta con que lo haya lanzado por adelantado quien ataca", () => {
    const { c, lanzar } = duelo();
    lanzar("Kaito", choque(15));
    lanzar("Kaito", tec("KATO001R", "Katon", 45));
    lanzar("Ren", tec("DOTO001R", "Doton", 50), undefined, true);
    expect(ok(resolverAtaque(c, "Kaito", "Ren", "choque", NADIE))).toMatchObject({ receptor: "Ren", daño: 10 });
  });
  it("por adelantado y sin jutsu rival, es un ataque normal sin sus mejoras", () => {
    const { c, lanzar } = duelo();
    lanzar("Kaito", choque(15));
    lanzar("Kaito", tec("KATO001R", "Katon", 45));
    expect(ok(resolverAtaque(c, "Kaito", "Ren", "ninguna"))).toMatchObject({ receptor: "Ren", daño: 45 });
  });
  it("Choque sin ninjutsu no para nada: el motor lo dice", () => {
    const { c, lanzar } = duelo();
    lanzar("Ren", tec("DOTO001R", "Doton", 60));
    lanzar("Kaito", choque(10));
    expect(resolverAtaque(c, "Ren", "Kaito", "choque")).toMatchObject({ motivo: expect.stringContaining("no el ninjutsu") });
  });
});

describe("Choque contra golpes y armas: Kōgeki Sakidori", () => {
  const punetazo = () => tec("TAIJ002R", "Taijutsu", 30);
  it("sin la especialidad no choca; con ella, al instante y sin las mejoras de Choque", () => {
    for (const [especialidades, daño, receptor] of [[[], 30, "Kaito"], [["DEFE301E"], 10, "Ren"]] as const) {
      const { c, k, lanzar } = duelo();
      k.especialidades = [...especialidades];
      c.participantes[1]!.pos = { x: 0, y: 1 };
      lanzar("Ren", punetazo());
      lanzar("Kaito", choque(25));
      lanzar("Kaito", tec("KATO001R", "Katon", 40), undefined, true);
      expect(ok(resolverAtaque(c, "Ren", "Kaito", "choque"))).toMatchObject({ daño, receptor });
    }
  });
  it("se avisa antes de pagar, pero no a una defensa ni al Golpe Rápido", () => {
    const { c, k, lanzar } = duelo();
    lanzar("Ren", tec("DOTO001R", "Doton", 60));
    expect(motivoReaccion(c, k, tec("KATO001R", "Katon", 40))).toMatch(/nadie ha lanzado antes Choque/);
    expect(motivoReaccion(c, k, tec("DOTO002R", "Doton", 0, { efectos: [{ valor: 40, tipo: "de Resistencia" }] }))).toBeNull();
    expect(motivoReaccion(c, k, tec("TAIJ001R", "Taijutsu", 10))).toBeNull();
    lanzar("Kaito", choque());
    expect(motivoReaccion(c, k, tec("KATO001R", "Katon", 40))).toBeNull();
  });
});

describe("El choque sigue mientras quien pierde refuerce", () => {
  it("el NPC va perdiendo, refuerza y le toca al jugador en su mensaje siguiente", () => {
    const { c, k, r, lanzar } = duelo();
    lanzar("Ren", tec("DOTO001R", "Doton", 50), "r1");
    // Mensaje del jugador: r2.
    lanzar("Kaito", choque(10), "r2");
    lanzar("Kaito", tec("KATO001R", "Katon", 60), "r2", true);
    const abre = ok(resolverAtaque(c, "Ren", "Kaito", "choque", { respuesta: "r2" }));
    expect(abre).toMatchObject({ daño: 0, receptor: null });
    expect(abre.resumen).toMatch(/Ren va perdiendo por 20/);
    expect(faltaPorResolver(c, "r2")).toMatch(/DOTO001R/);
    // Solo quien pierde se salta el cooldown, y hace falta sumar algo.
    expect(motivoCooldown(r, "DOTO001R")).toBeNull();
    expect(motivoCooldown(k, "KATO001R")).toMatch(/cooldown/);
    expect(motivoRefuerzo(r, "DOTO001R", 0)).toMatch(/di cuáles/);
    lanzar("Ren", tec("DOTO001R", "Doton", 80, { mejoraDaño: 30 }), "r2", true);
    expect(c.pendientes).toHaveLength(1);
    // 50 + 30 contra 70: ahora pierde Kaito, que contesta en r3.
    expect(k.forcejea).toEqual({ refuerza: "KATO001R" });
    expect(resolverAtaque(c, "Ren", "Kaito", "choque", { respuesta: "r2" })).toMatchObject({ motivo: expect.stringContaining("aún no ha dicho") });
    expect(faltaPorResolver(c, "r2")).toBeNull();
    cerrarTurno(c, "r2");
    expect(c.pendientes).toHaveLength(1);
    expect(panelCombate(c).choques?.[0]).toMatch(/Vas perdiendo por 10/);
    expect(panelCombate(c).ataques).toEqual([]);
    // r3: no refuerza.
    expect(faltaPorResolver(c, "r3")).toMatch(/DOTO001R/);
    expect(ok(resolverAtaque(c, "Ren", "Kaito", "choque", { respuesta: "r3" }))).toMatchObject({ receptor: "Kaito", daño: 10 });
    expect(k.vida).toBe(k.vidaMax - 10);
    expect(k.forcejea).toBeUndefined();
    expect(faltaPorResolver(c, "r3")).toBeNull();
  });
  it("mientras dura no se esquiva ni se mueve, y sigue tras guardarse la partida", () => {
    const { c: antes, lanzar } = duelo();
    lanzar("Ren", tec("DOTO001R", "Doton", 80), "r1");
    lanzar("Kaito", choque(), "r2");
    lanzar("Kaito", tec("KATO001R", "Katon", 60), "r2", true);
    ok(resolverAtaque(antes, "Ren", "Kaito", "choque", { respuesta: "r2" }));
    cerrarTurno(antes, "r2");
    const c = JSON.parse(JSON.stringify(antes)) as typeof antes;
    const k = buscarParticipante(c, "Kaito")!;
    expect(resolverAtaque(c, "Ren", "Kaito", "esquiva", { respuesta: "r3" })).toHaveProperty("motivo");
    // Refuerza con Choque y con el jutsu: 60 + 15 + 20 contra 80.
    registrarTecnica(k, choque(15), { combate: c });
    registrarTecnica(k, tec("KATO001R", "Katon", 80, { mejoraDaño: 20 }), { combate: c });
    anotarDeclaracion(c, k, { reaccion: true, respuesta: "r3" });
    expect(ok(resolverAtaque(c, "Ren", "Kaito", "choque", { respuesta: "r3" }))).toMatchObject({ receptor: "Ren", daño: 15 });
  });
  it("quien no puede pagarlo no lo alarga, y un empate se anula al momento", () => {
    const { c, r, lanzar } = duelo();
    lanzar("Ren", tec("DOTO001R", "Doton", 50));
    r.chakra = 10;
    lanzar("Kaito", choque());
    lanzar("Kaito", tec("KATO001R", "Katon", 60), undefined, true);
    expect(ok(resolverAtaque(c, "Ren", "Kaito", "choque"))).toMatchObject({ receptor: "Ren", daño: 10 });
    const otro = duelo();
    otro.lanzar("Ren", tec("DOTO001R", "Doton", 50));
    otro.lanzar("Kaito", choque());
    otro.lanzar("Kaito", tec("KATO001R", "Katon", 50), undefined, true);
    expect(ok(resolverAtaque(otro.c, "Ren", "Kaito", "choque"))).toMatchObject({ empate: true });
  });
});
