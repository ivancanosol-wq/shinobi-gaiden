import { afterEach, describe, expect, it, vi } from "vitest";
import { cambiarEscena, distinguir, empezarCombate, finDeTurno, ocultoPara, olfatear, ponerNube, prepararEscenario, quienLoRastrea, sacarNinken, sigiloAnte, visionAnte } from "./combate.js";
import { mirarElHumo } from "./combate/en-el-humo.js";
import "./pruebas-sin-critico.js";

/** El rastro de Yoshi No Ko (INUZ002R; Ivan, 26-12-2026). */
const at = { FUE: 14, DES: 14, CCK: 14, INT: 14 };
const cu = { velocidad: 10, sigilo: 10, salud: 40, tenketsu: 40 };
const campo = (especialidades: string[] = []) => {
  const c = empezarCombate({ nombre: "Kiba", atributos: at, cuerpo: cu, especialidades }, [{ nombre: "Ren", atributos: at, cuerpo: cu }]);
  const [kiba, ren] = [c.participantes[0]!, c.participantes[1]!];
  const [perro] = sacarNinken(c, kiba, ["Akamaru"]);
  prepararEscenario(c, { posiciones: [{ nombre: "Kiba", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 8 }], elementos: [] });
  c.iniciativas = { Kiba: 10, Ren: 20 };
  c.segundo = 1;
  perro!.pos = { x: 0, y: 7 };
  return { c, kiba, ren, perro: perro! };
};
afterEach(() => vi.restoreAllMocks());

describe("el rastro del Ninken", () => {
  it("gasta su acción y queda listo 2 segundos después; 1 con Shuryō Mark", () => {
    const { c, kiba, ren, perro } = campo();
    expect(olfatear(c, kiba, ren)).toMatchObject({ motivo: expect.stringMatching(/no es un Ninken/) });
    expect(olfatear(c, perro, ren)).toMatchObject({ resumen: expect.stringMatching(/en el segundo 3/) });
    expect(perro.acciones).toBe(1);
    expect(olfatear(c, perro, ren)).toMatchObject({ motivo: expect.stringMatching(/ya está memorizando/) });
    const cuando = [2, 3].map((s) => ((c.segundo = s), quienLoRastrea(c, kiba, ren)?.nombre));
    expect(cuando).toEqual([undefined, "Akamaru"]);
    const m = campo(["INUZ203E"]);
    expect(olfatear(m.c, m.perro, m.ren)).toMatchObject({ resumen: expect.stringMatching(/en el segundo 2/) });
  });

  it("sigue en los turnos siguientes y se pierde si cae el Ninken", () => {
    const { c, kiba, ren, perro } = campo();
    olfatear(c, perro, ren);
    finDeTurno(c);
    finDeTurno(c);
    expect(quienLoRastrea(c, kiba, ren)).toBe(perro);
    perro.vida = 0;
    expect(quienLoRastrea(c, kiba, ren)).toBeUndefined();
  });

  it("los clones no engañan ni al Ninken ni a su dueño", () => {
    const { c, kiba, ren, perro } = campo();
    ren.clones = { cantidad: 2 } as never;
    ren.cuerpoActual.sigilo = 100;
    expect(distinguir(c, kiba, ren).ve).toBe(false);
    olfatear(c, perro, ren);
    c.segundo = 3;
    expect([distinguir(c, kiba, ren), distinguir(c, perro, ren).ve]).toMatchObject([{ ve: true, nota: expect.stringMatching(/rastro del verdadero Ren/) }, true]);
  });

  it("lo ve en el humo y en la niebla, también si ya lo había perdido dentro", () => {
    const { c, kiba, ren, perro } = campo();
    ren.cuerpoActual.sigilo = 100;
    ponerNube(c, ren, { tipo: "humo", tecnica: "Humo", origen: "HUMO", turnos: 5, centro: { x: 0, y: 8 }, radio: 2, puesta: { turno: c.turno - 1, segundo: 1 } });
    mirarElHumo(c);
    expect(ocultoPara(kiba, ren)).toMatchObject({ humo: true });
    olfatear(c, perro, ren);
    c.segundo = 3;
    expect(mirarElHumo(c).join()).toMatch(/Akamaru sigue el rastro de Ren/);
    expect(ocultoPara(kiba, ren)).toBeNull();
  });

  it("no cuentan ni los modificadores de su Sigilo ni la Reducción de Visión de la niebla", () => {
    const { c, kiba, ren, perro } = campo();
    cambiarEscena(c, { niebla: "niebla" });
    ren.cuerpoActual.sigilo = 25;
    expect([sigiloAnte(c, kiba, ren, 5), visionAnte(c, kiba, ren)]).toEqual([30, 10]);
    olfatear(c, perro, ren);
    c.segundo = 3;
    expect([sigiloAnte(c, kiba, ren, 5), visionAnte(c, kiba, ren)]).toEqual([10, 0]);
    // «La noche tampoco sirve» (Ivan, 26-12-2026).
    kiba.visionEscena = ["noche", "niebla"];
    expect(visionAnte(c, kiba, ren)).toBe(0);
  });
});
