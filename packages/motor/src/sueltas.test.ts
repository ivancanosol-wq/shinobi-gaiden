import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { leerTecnicaSuelta, usoTecnicaSuelta } from "./sueltas.js";

const doc = readFileSync(new URL("../../../docs/tecnicas-aldeas.md", import.meta.url), "utf8");
const seccion = doc.slice(doc.indexOf("### Ninjutsu: Rasengan"), doc.indexOf("### Genjutsu: Uzugensou"));
const atr = { FUE: 10, DES: 10, CCK: 40, INT: 20 };

describe("técnicas de aldea y generales (normas 10.2 y 10.3)", () => {
  const t = leerTecnicaSuelta(seccion)!;

  it("lee el ID, los 5 niveles y las variantes de los docs", () => {
    expect(t).toMatchObject({ id: "KONNIN", nombre: "Rasengan", naturaleza: "Yang", nivelMaximo: 5 });
    expect(t.niveles.map((n) => n.coste.activacion)).toEqual([25, 35, 50, 75, 100]);
    expect(t.variantes.map((v) => [v.nombre, v.desde])).toEqual([["Hien", 1], ["Chakra No Hari", 2], ["Tsuya Akari", 1]]);
  });

  it("cobra el coste del nivel y calcula el efecto con los atributos", () => {
    const r = usoTecnicaSuelta(t, { nivel: 3 }, { nivel: 3 }, atr);
    expect(r).toMatchObject({ chakra: 50, nivel: 3 });
    expect((r as { efectos: unknown[] }).efectos[0]).toEqual({ valor: 40, tipo: "de Daño" });
  });

  it("no pasa del nivel que tiene ni del tope por nivel del PJ", () => {
    expect(usoTecnicaSuelta(t, { nivel: 3 }, { nivel: 2 }, atr)).toHaveProperty("motivo");
    expect(usoTecnicaSuelta(t, { nivel: 3 }, { nivel: 3 }, atr, [], 2)).toHaveProperty("motivo");
  });

  it("variante: solo si la aprendió; sustituye el efecto y trae su coste por turno", () => {
    expect(usoTecnicaSuelta(t, { nivel: 1, variante: "Hien" }, { nivel: 1 }, atr)).toHaveProperty("motivo");
    const r = usoTecnicaSuelta(t, { nivel: 1, variante: "Hien" }, { nivel: 1, variantes: ["Hien"] }, atr);
    expect(r).toMatchObject({ chakra: 25, porTurno: 10, variante: "Hien" });
  });

  it("la pasiva de Yang descuenta también aquí", () => {
    const r = usoTecnicaSuelta(t, { nivel: 1 }, { nivel: 1 }, atr, [{ nombre: "Yang", ramas: [{ nivel: 1 }] }]);
    expect((r as { chakra: number }).chakra).toBeLessThan(25);
  });
});
