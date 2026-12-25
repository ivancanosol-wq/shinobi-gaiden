import { describe, expect, it } from "vitest";

import { buscarParticipante, empezarCombate, finDeTurno, prepararEscenario, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";
import { anotarDeclaracion, panelCombate } from "./turnos.js";

// Normas 13.4 (Ivan, 24-12-2026): Golpe Rápido y Golpe Fuerte fuera del entablado.
const cuerpo = { salud: 60, velocidad: 20, tenketsu: 10, sigilo: 10 };
const atributos = { FUE: 20, DES: 30, CCK: 40, INT: 30 };
const tec = (id: string, nombre: string, naturaleza: string, daño: number, mas: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre, naturaleza, elemento: null, nivel: 1, efectos: [{ valor: daño, tipo: "de Daño" }], ...mas }) as TecnicaLanzada;
const rapido = () => tec("TAIJ001R", "Golpe Rápido", "Taijutsu", 10);
const fuerte = () => tec("TAIJ002R", "Golpe Fuerte", "Taijutsu", 20);
const bola = () => tec("KATO001R", "Gōkakyū", "Katon", 60, { elemento: "Katon" });

const duelo = (metros = 1, sigiloRen = 10) => {
  const c = empezarCombate({ nombre: "Kaito", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo: { ...cuerpo, sigilo: sigiloRen } }]);
  prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: metros }], elementos: [] });
  const lanzar = (quien: string, t: TecnicaLanzada, reaccion = false) => {
    const p = buscarParticipante(c, quien)!;
    registrarTecnica(p, t, { combate: c });
    anotarDeclaracion(c, p, { reaccion });
  };
  return { c, kaito: buscarParticipante(c, "Kaito")!, ren: buscarParticipante(c, "Ren")!, lanzar };
};
const resumen = (r: ReturnType<typeof resolverAtaque>) => ("motivo" in r ? r.motivo : r.resumen);

describe("Golpe Rápido como respuesta", () => {
  it("cancela para todos un jutsu a distancia de quien está al lado y le hace su daño", () => {
    const { c, kaito, ren, lanzar } = duelo();
    lanzar("Ren", bola());
    lanzar("Kaito", rapido(), true);
    expect(resumen(resolverAtaque(c, "Ren", "Kaito", "choque"))).toMatch(/el jutsu se cancela/);
    expect(kaito.vida).toBe(kaito.vidaMax);
    expect(ren.vida).toBe(ren.vidaMax - 10);
    expect(c.pendientes).toEqual([]);
  });

  it("de lejos no llega: no hace nada y el jutsu le da entero (Ivan, 25-12-2026)", () => {
    const { c, kaito, ren, lanzar } = duelo(10);
    lanzar("Ren", bola());
    lanzar("Kaito", rapido(), true);
    expect(resumen(resolverAtaque(c, "Ren", "Kaito", "choque"))).toMatch(/no choca con Gōkakyū.*impacta a Kaito con 60/);
    expect(kaito.vida).toBe(kaito.vidaMax - 60);
    expect(ren.vida).toBe(ren.vidaMax);
  });

  it("no cancela lo que ya estaba en marcha ni un arma arrojada", () => {
    const { c, ren, lanzar } = duelo();
    lanzar("Ren", bola());
    ren.mantenidas.push({ id: "KATO001R", nombre: "Gōkakyū", porTurno: 0, desde: c.turno - 1 });
    lanzar("Kaito", rapido(), true);
    expect(resumen(resolverAtaque(c, "Ren", "Kaito", "choque"))).toMatch(/no choca con/);
    const otro = duelo();
    otro.lanzar("Ren", tec("BUKI002R", "Kunai", "Bukijutsu", 15, { arma: "arrojadiza" } as Partial<TecnicaLanzada>));
    otro.lanzar("Kaito", rapido(), true);
    expect(resumen(resolverAtaque(otro.c, "Ren", "Kaito", "choque"))).not.toMatch(/cancela/);
  });
});

describe("Golpe Fuerte sin parar", () => {
  it("el siguiente ataque contra ese rival tira Sigilo solo", () => {
    const { c, kaito, ren, lanzar } = duelo(1, 1);
    kaito.cuerpoActual.sigilo = 40;
    lanzar("Kaito", fuerte());
    expect(resumen(resolverAtaque(c, "Kaito", "Ren", "ninguna"))).toMatch(/pierde de vista/);
    ren.esquiva = { nivel: 3, potencial: 4 };
    finDeTurno(c);
    ren.esquiva = { nivel: 3, potencial: 4 };
    lanzar("Kaito", rapido());
    expect(resumen(resolverAtaque(c, "Kaito", "Ren", "esquiva"))).toMatch(/Ren no lo ve.*no puede esquivar/);
    expect(resumen(resolverAtaque(c, "Kaito", "Ren", "ninguna"))).not.toMatch(/Tras el Golpe Fuerte/);
    expect(kaito.trasGolpeFuerte).toBeUndefined();
  });

  it("si lo bloquean, no", () => {
    const { c, kaito, ren, lanzar } = duelo();
    ren.bloqueo = { resistencia: 5 };
    lanzar("Kaito", fuerte());
    resolverAtaque(c, "Kaito", "Ren", "bloqueo");
    expect(kaito.trasGolpeFuerte).toBeUndefined();
  });

  it("se pierde si antes ataca a otro o pasa más de un turno", () => {
    const { c, kaito, ren, lanzar } = duelo(1, 1);
    kaito.trasGolpeFuerte = { contra: "Otro", hasta: c.turno + 1 };
    lanzar("Kaito", rapido());
    expect(resumen(resolverAtaque(c, "Kaito", "Ren", "ninguna"))).not.toMatch(/Tras el Golpe Fuerte/);
    expect(kaito.trasGolpeFuerte).toBeUndefined();
    kaito.trasGolpeFuerte = { contra: "Ren", hasta: c.turno - 1 };
    lanzar("Kaito", fuerte());
    expect(resumen(resolverAtaque(c, "Kaito", "Ren", "ninguna"))).not.toMatch(/Tras el Golpe Fuerte, /);
    expect(ren.sorpresa).toBeUndefined();
  });
});

describe("Postura Defensiva en el mapa", () => {
  it("sale como un estado mientras está activa, salvo la de un rival que no se ha visto", () => {
    const { c, kaito, ren } = duelo();
    const de = (n: string) => panelCombate(c).mapa!.posiciones.find((p) => p.nombre === n)!;
    const postura = { id: "DEFE101B", nombre: "Postura Defensiva", porTurno: 25 };
    kaito.mantenidas.push(postura);
    ren.mantenidas.push(postura);
    ren.inadvertido = { tecnicas: ["DEFE101B"] };
    expect(de("Kaito").chapas).toEqual(["postura"]);
    expect(de("Kaito").estados).toBeUndefined();
    expect(de("Ren").chapas).toBeUndefined();
  });
});
