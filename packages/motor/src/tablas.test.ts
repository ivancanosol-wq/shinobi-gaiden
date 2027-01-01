import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { calcularFormula, efectosDe } from "./pasivas.js";
import { ENTABLADO } from "./tablas/entablado.js";
import { QUIEN_LO_HACE, accionesDeTabla, comoEfecto, condicionDeTabla, datosDeTabla, efectoDeTabla, esperaDeTabla, formulaDeTabla, leerEfecto, mejorasDeTabla, seccionesDeTabla, tecnicaDeTabla } from "./tablas/lector.js";
import { entendida } from "./tablas/momento.js";
import { BUKIJUTSU } from "./tablas/bukijutsu.datos.js";
import { OBJETOS } from "./tablas/objetos.datos.js";
import { TAIJUTSU } from "./tablas/taijutsu.datos.js";

const docs = (f: string) => readFileSync(new URL(`../../../docs/${f}`, import.meta.url), "utf8");

/** Lo que va entre corchetes y lee quien lo hace: metros de una carrera, Tamaño, Tenketsu, cuánto cambia el Tamaño y qué se rompe. */
const NO_ES_UN_NUMERO = /^(Velocidad\/2|.* x Tamaño|4 x Tenketsu|[x/+]\d|Sangrado|Sigilo|Todo)$/;

describe("Tablas de las técnicas (Ivan, 31-12-2026: el motor lee su documento)", () => {
  it("la copia del motor es la de docs/revision/motor: si falla, node packages/motor/scripts/tablas.mjs", () => {
    expect(TAIJUTSU).toEqual(JSON.parse(docs("revision/motor/taijutsu.json")));
    expect(BUKIJUTSU).toEqual(JSON.parse(docs("revision/motor/bukijutsu.json")));
    expect(OBJETOS).toEqual(JSON.parse(docs("revision/motor/objetos.json")));
  });

  it("el estado Entablado es el de las normas 14.4", () => {
    const normas = docs("normas-juego-shinobi.md");
    const tabla = normas.slice(normas.indexOf("**Entablado: los golpes de Taijutsu**"));
    for (const g of ENTABLADO.golpes) expect(tabla).toContain(`| ${g.nombre} | [${g.comparativa}] | ${g.venceA} |`);
    expect(tabla).toContain(`quien usa el golpe que vence al otro tiene +[${ENTABLADO.ventaja}] a su comparativa`);
    expect(normas).toContain(`Entablar tiene entonces ${ENTABLADO.cooldown} turno de cooldown para los dos`);
    expect(normas).toContain("| Derribado | Levantarte gasta 1 de movimiento en el turno siguiente |");
  });

  it("el motor sabe hacer todos los efectos de las tablas, y ninguno de su lista sobra", () => {
    const filas = seccionesDeTabla().flatMap((s) => [...s.tecnicas.flatMap((t) => t.efectos), ...s.mejoras]);
    const usados = new Set(filas.map((f) => leerEfecto(f["¿Qué efecto?"]).que));
    expect([...usados].filter((q) => !QUIEN_LO_HACE[q])).toEqual([]);
    expect(Object.keys(QUIEN_LO_HACE).filter((q) => !usados.has(q))).toEqual([]);
  });

  it("sabe calcular todos sus números, y los que van a la técnica se leen enteros", () => {
    const atr = { FUE: 75, DES: 75, CCK: 75, INT: 75 };
    const filas = seccionesDeTabla().flatMap((s) => [...s.tecnicas.flatMap((t) => t.efectos), ...s.mejoras]);
    for (const f of filas) {
      const { formula } = leerEfecto(f["¿Qué efecto?"]);
      if (formula && !NO_ES_UN_NUMERO.test(formula)) expect(calcularFormula(formula, atr), f["¿Qué efecto?"]).not.toBeNull();
      const e = comoEfecto(f);
      if (e) expect(efectosDe(e, atr, 1)[0]?.valor, e).not.toBeNull();
    }
  });

  it("entiende cada palabra de cada fila: lo que no conozca da error, no se ignora", () => {
    for (const t of seccionesDeTabla().flatMap((s) => s.tecnicas)) for (const f of t.efectos) expect(() => entendida(t, f)).not.toThrow();
  });

  it("lee signos, corchetes y condiciones", () => {
    expect(leerEfecto("−[MFUEx2] de Vida")).toEqual({ signo: "−", formula: "MFUEx2", que: "de Vida" });
    expect(leerEfecto("Encadenar Golpe Rápido [MDESx1]")).toEqual({ signo: null, formula: "MDESx1", que: "Encadenar Golpe Rápido" });
    expect(leerEfecto("Quitar Entablado")).toEqual({ signo: null, formula: null, que: "Quitar Entablado" });
    expect(condicionDeTabla("TAIJ301E", "Sellos")).toBe("7-MDES");
    expect(condicionDeTabla("TAIJ302E", "Lesión")).toBe("más de 35");
    expect(() => formulaDeTabla("TAIJ301E", "Lesión")).toThrow(/no tiene/);
  });

  it("Chakra, nivel, acciones y espera de cada una", () => {
    expect(datosDeTabla("TAIJ003R")).toEqual({ nivel: "Nivel 1", activacion: 35, porTurno: 25 });
    expect(datosDeTabla("TAIJ101E")).toEqual({ nivel: "Nivel cero", activacion: null, porTurno: null });
    expect([accionesDeTabla("TAIJ001R"), accionesDeTabla("TAIJ303E"), accionesDeTabla("KATO001R")]).toEqual([1, 0, null]);
    expect([esperaDeTabla("TAIJ002R"), esperaDeTabla("TAIJ303E"), esperaDeTabla("TAIJ302E")]).toEqual(["turno siguiente", "este turno", null]);
    expect(efectoDeTabla("TAIJ002R")).toBe("[FUEx1] de Daño, [MFUEx2] de Comparativa en Entablar Taijutsu");
    expect(tecnicaDeTabla("KATO001R")).toBeNull();
  });

  it("las mejoras de la rama 3 van en su sitio de la ficha: 0 a 2, comparativa; 3 a 5, Fuerza", () => {
    expect(mejorasDeTabla("TAIJ003R", 3)!.map((m) => [m.indice, m.nombre, m.nivel, m.coste])).toEqual([
      ...[0, 1, 2].map((i) => [i, "[1] Comparativa en entablar taijutsu", "1", "15 de Chakra"]),
      [3, "[MDESx1] Fuerza", "CERO", "5 de Chakra"],
      [4, "[MDESx2] Fuerza", "1", "15 de Chakra"],
      [5, "[MDESx3] Fuerza", "2", "25 de Chakra"],
    ]);
    expect(mejorasDeTabla("KATO001R", 1)).toBeNull();
  });
});
