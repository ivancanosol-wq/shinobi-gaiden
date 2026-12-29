import { describe, expect, it } from "vitest";
import { avanzar, blancoAlDeclarar, buscarParticipante, clonesDe, declararMovimiento, describirPlan, empezarCombate, planearPJ, ponerEnSuSegundo, prepararEscenario, registrarTecnica, resolverAtaque, type LanzaPlan } from "./combate.js";
import { anotarDeclaracion, panelCombate } from "./turnos.js";
import "./pruebas-sin-critico.js";

/** Ivan, 26-12-2026: las ventanas del turno van segundo a segundo, con un destino en cada uno. */
const at = { FUE: 14, DES: 14, CCK: 14, INT: 14 };
const cu = { velocidad: 10, sigilo: 10, salud: 40, tenketsu: 40 };
function duelo() {
  const c = empezarCombate({ nombre: "Tak", atributos: at, cuerpo: cu }, [{ nombre: "Haruki", atributos: at, cuerpo: cu }]);
  prepararEscenario(c, { posiciones: [{ nombre: "Tak", x: 0, y: 0 }, { nombre: "Haruki", x: 0, y: 20 }] });
  c.iniciativas = { Tak: 20, Haruki: 10 };
  return { c, tak: buscarParticipante(c, "Tak")!, haruki: buscarParticipante(c, "Haruki")! };
}
const ataque = (d: ReturnType<typeof duelo>, segundo: number) => {
  d.haruki.acciones = segundo;
  registrarTecnica(d.haruki, { id: "X", nombre: "Flecha", naturaleza: "Ninjutsu", nivel: 1, efectos: [{ valor: 10, tipo: "de Daño" }] }, { combate: d.c });
  anotarDeclaracion(d.c, d.haruki, {});
  const x = d.c.pendientes!.at(-1)!;
  x.segundo = segundo;
  return x.id!;
};

describe("un destino por segundo", () => {
  it("cada paso sale de donde acaba el anterior y se puede dejar un segundo quieto", () => {
    const { c, tak } = duelo();
    expect(planearPJ(c, { reacciones: [], pasos: [{ segundo: 1, hacia: { x: 5, y: 0 } }, { segundo: 3, hacia: { x: 5, y: -5 } }] })).toHaveProperty("resumen");
    expect(describirPlan(c)[0]).toContain("en el segundo 1, a (5, 0); en el segundo 3, a (5, -5)");
    avanzar(c, { cierre: true });
    expect(tak.pos).toMatchObject({ x: 5, y: -5 });
    expect(tak.segundosMovidos).toBe(2);
  });
  it("no pasa de lo que corre en un segundo ni pone dos destinos en el mismo; al cambiar el plan, el de antes se va", () => {
    const { c } = duelo();
    expect(planearPJ(c, { reacciones: [], pasos: [{ segundo: 1, hacia: { x: 9, y: 0 } }] })).toEqual({ motivo: expect.stringContaining("llega a 5 m") });
    expect(planearPJ(c, { reacciones: [], pasos: [{ segundo: 1, hacia: { x: 1, y: 0 } }, { segundo: 1, hacia: { x: 2, y: 0 } }] })).toHaveProperty("motivo");
    planearPJ(c, { reacciones: [], pasos: [{ segundo: 1, hacia: { x: 5, y: 0 } }] });
    planearPJ(c, { reacciones: [], pasos: [{ segundo: 2, hacia: { x: 0, y: 5 } }] });
    expect(c.movimientos).toEqual([{ quien: "Tak", segundo: 2, punto: { x: 0, y: 5 } }]);
  });
  it("el segundo en que esquiva no da para moverse; los demás, sí, desde donde queda", () => {
    const d = duelo();
    const id = ataque(d, 2);
    registrarTecnica(d.tak, { id: "DEFE001R", nombre: "Esquiva", naturaleza: "Taijutsu", nivel: 1, efectos: [] }, { combate: d.c });
    const reacciones = [{ ataque: id, defensa: "esquiva" as const, hacia: { x: 5, y: 4 } }];
    expect(planearPJ(d.c, { reacciones: [{ ...reacciones[0]!, hacia: { x: 4, y: 0 } }], pasos: [{ segundo: 2, hacia: { x: 1, y: 0 } }] })).toEqual({ motivo: expect.stringContaining("para defenderte") });
    expect(planearPJ(d.c, { reacciones, pasos: [{ segundo: 1, hacia: { x: 5, y: 0 } }, { segundo: 3, hacia: { x: 5, y: 9 } }] })).toHaveProperty("resumen");
    // Sin el paso del 1, desde el centro no llega a esquivar tan lejos.
    expect(planearPJ(d.c, { reacciones, pasos: [{ segundo: 3, hacia: { x: 5, y: 9 } }] })).toHaveProperty("motivo");
  });
  it("moverse es lo último del segundo: lo que lanza sale de donde acabó el anterior (Ivan, 27-12-2026)", () => {
    const { c } = duelo();
    const kunai: LanzaPlan = { id: "BUKI002R", nombre: "Kunai", apunta: true, alcance: 10, hacia: { x: 0, y: 15 }, segundo: 2 };
    const pasos = [{ segundo: 1, hacia: { x: 0, y: 5 } }, { segundo: 2, hacia: { x: 0, y: 10 } }];
    expect(planearPJ(c, { reacciones: [], pasos, acciones: [kunai] })).toHaveProperty("resumen");
    expect(planearPJ(c, { reacciones: [], pasos, acciones: [{ ...kunai, segundo: 1 }] })).toEqual({ motivo: expect.stringContaining("llega a 10 m") });
  });
  it("con el Tsūga, desde su segundo ni anda ni se defiende, y lo que no es de su clan va antes (28-12-2026)", () => {
    const d = duelo();
    const tsuga: LanzaPlan = { id: "INUZ003R", nombre: "Tsūga", apunta: true, alcance: 10, hacia: { x: 0, y: 9 }, segundo: 2 };
    const kunai: LanzaPlan = { id: "BUKI002R", nombre: "Kunai", apunta: true, alcance: 10, hacia: { x: 0, y: 9 } };
    expect(planearPJ(d.c, { reacciones: [], pasos: [{ segundo: 1, hacia: { x: 3, y: 0 } }], acciones: [kunai, tsuga] })).toHaveProperty("resumen");
    expect(planearPJ(d.c, { reacciones: [], pasos: [{ segundo: 3, hacia: { x: 3, y: 0 } }], acciones: [tsuga] })).toEqual({ motivo: expect.stringContaining("corre todo lo que te queda de turno desde el segundo 2") });
    expect(planearPJ(d.c, { reacciones: [], acciones: [{ ...tsuga, segundo: undefined }, kunai] })).toEqual({ motivo: expect.stringContaining("Kunai va antes de Tsūga") });
    const id = ataque(d, 3);
    expect(planearPJ(d.c, { reacciones: [{ ataque: id, defensa: "bloqueo" }], acciones: [tsuga] })).toEqual({ motivo: expect.stringContaining("no te queda movimiento para defenderte") });
  });
});

describe("los clones, en las mismas ventanas", () => {
  const conClon = () => {
    const d = duelo();
    registrarTecnica(d.tak, { id: "KONDOT", nombre: "Doton: Kage Bunshin", naturaleza: "Ninjutsu", nivel: 2, efectos: [] }, { combate: d.c });
    const clon = clonesDe(d.c, d.tak)[0]!;
    clon.pos = { x: 2, y: 0 };
    return { ...d, clon };
  };
  it("se mueve por su cuenta y el mapa dice cuánto anda", () => {
    const { c, tak, clon } = conClon();
    expect(panelCombate(c).mapa!.posiciones.find((q) => q.nombre === clon.nombre)?.anda).toMatchObject({ segundos: 3, porSegundo: expect.any(Number) });
    expect(planearPJ(c, { reacciones: [], pasos: [{ segundo: 2, hacia: { x: 2, y: 3 }, clon: clon.nombre }, { segundo: 2, hacia: { x: -4, y: 0 } }] })).toHaveProperty("resumen");
    expect(describirPlan(c).join(" ")).toContain(`${clon.nombre} se mueve: en el segundo 2, a (2, 3)`);
    avanzar(c, { cierre: true });
    expect([tak.pos, clon.pos]).toMatchObject([{ x: -4, y: 0 }, { x: 2, y: 3 }]);
    expect(planearPJ(c, { reacciones: [], pasos: [{ segundo: 1, hacia: { x: 2, y: 3 }, clon: "Haruki" }] })).toHaveProperty("motivo");
  });
  it("el azar entre él y su clon mira dónde estarán cuando les llegue", () => {
    const { c, tak, haruki, clon } = conClon();
    haruki.pos = { x: 0, y: 9 };
    clon.pos = { x: 9, y: 0 };
    c.iniciativas = { Tak: 10, Haruki: 20 };
    declararMovimiento(c, "Tak", { punto: { x: 0, y: 5 }, segundos: 1 });
    haruki.acciones = 2;
    // Ahora mismo ninguno está a 5 m; cuando le llegue, solo Tak.
    for (let i = 0; i < 20; i++) {
      delete haruki.despiste;
      registrarTecnica(haruki, { id: "BUKI002R", nombre: "Ataque Arrojadizo", naturaleza: "Bukijutsu", nivel: 0, arma: "arrojadiza", tamanos: [1], efectos: [{ valor: 5, tipo: "de Daño" }, { valor: 5, tipo: "de Rango" }] }, { combate: c });
      expect(blancoAlDeclarar(c, haruki, haruki.ultima!)?.nombre).toBe(tak.nombre);
    }
  });
});

describe("Postura Defensiva", () => {
  it("lo que no pasa por donde está no gasta su Esquiva ni su Chakra", () => {
    const { c, tak, haruki } = duelo();
    c.iniciativas = { Tak: 10, Haruki: 20 };
    haruki.pos = { x: 0, y: 5 };
    registrarTecnica(tak, { id: "DEFE101B", nombre: "Postura Defensiva", naturaleza: "Taijutsu", nivel: 1, efectos: [] }, { combate: c, porTurno: 25 });
    registrarTecnica(haruki, { id: "BUKI002R", nombre: "Ataque Arrojadizo", naturaleza: "Bukijutsu", nivel: 0, arma: "arrojadiza", tamanos: [1], efectos: [{ valor: 5, tipo: "de Daño" }, { valor: 10, tipo: "de Rango" }], tiro: { desde: { x: 0, y: 5 }, hacia: { x: 5, y: 5 } } }, { combate: c });
    anotarDeclaracion(c, haruki, {});
    const chakra = tak.chakra;
    expect(resolverAtaque(c, "Haruki", "Tak", "ninguna")).toMatchObject({ falla: true });
    expect([tak.chakra, tak.esquiva, tak.cooldowns.DEFE001R]).toEqual([chakra, null, undefined]);
  });
});

describe("Kawamawari: el contraataque del mismo segundo en que evade es sigiloso", () => {
  const kunai = { id: "BUKI002R", nombre: "Ataque Arrojadizo", naturaleza: "Bukijutsu", nivel: 0, arma: "arrojadiza" as const, tamanos: [1], efectos: [{ valor: 5, tipo: "de Daño" }, { valor: 10, tipo: "de Rango" }] };
  /** Tak declara primero: Postura en el 1 y su kunai en `suyo`. Haruki le lanza el suyo en el 2. */
  const cruce = (suyo: number, especialidades = ["DEFE103E"]) => {
    const { c, tak, haruki } = duelo();
    c.iniciativas = { Tak: 10, Haruki: 20 };
    haruki.pos = { x: 0, y: 5 };
    tak.especialidades = especialidades;
    // Haruki no descubre nada de lo sigiloso.
    tak.cuerpoActual.sigilo = 100;
    registrarTecnica(tak, { id: "DEFE101B", nombre: "Postura Defensiva", naturaleza: "Taijutsu", nivel: 1, efectos: [] }, { combate: c, porTurno: 25 });
    const lanza = (p: typeof tak, a: typeof tak, segundo: number) => {
      p.acciones = segundo;
      registrarTecnica(p, { ...kunai, tiro: { desde: p.pos!, hacia: a.pos!, aPersona: true } }, { combate: c });
      anotarDeclaracion(c, p, {});
      ponerEnSuSegundo(c, segundo);
    };
    lanza(tak, haruki, suyo);
    lanza(haruki, tak, 2);
    return { c, tak, haruki };
  };
  it("se resuelve después de la evasión y Haruki no puede defenderse", () => {
    const { c, tak, haruki } = cruce(2);
    expect(resolverAtaque(c, "Haruki", "Tak", "ninguna")).toMatchObject({ receptor: null });
    expect(tak.pos).toMatchObject({ x: 0, y: 0 });
    // Aunque le quedara la acción de ese segundo, no lo ve venir.
    haruki.saltados = [2];
    expect(resolverAtaque(c, "Tak", "Haruki", "bloqueo")).toEqual({ motivo: expect.stringContaining("Kawamawari") });
    const r = resolverAtaque(c, "Tak", "Haruki", "ninguna");
    expect(r).toMatchObject({ receptor: "Haruki" });
    expect(haruki.vida).toBeLessThan(haruki.vidaMax);
  });
  it("en otro segundo, o sin la especialidad, se ve venir", () => {
    for (const { c } of [cruce(3), cruce(2, [])]) {
      resolverAtaque(c, "Haruki", "Tak", "ninguna");
      const r = resolverAtaque(c, "Tak", "Haruki", "ninguna");
      expect(JSON.stringify(r)).not.toContain("Kawamawari");
    }
  });
});
