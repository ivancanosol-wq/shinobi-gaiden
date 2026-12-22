import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { formaDe } from "./alcances.js";
import { efectosSuelta, formaDeSuelta, leerTecnicaSuelta, usoTecnicaSuelta } from "./sueltas.js";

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

  it("conos de aldea: Shinkūgyoku a nivel 2, Chidori Senbon y Karakusa Seiken (22-12-2026)", () => {
    const leer = (id: string) => leerTecnicaSuelta(doc.slice(doc.lastIndexOf("\n### ", doc.indexOf(`· ${id})`)) + 1).split(/\n(?=#{2,3} )/)[0]!)!;
    const cono = (id: string, nivel: number, variante?: string) => {
      const r = usoTecnicaSuelta(leer(id), { nivel, variante }, { nivel: 5, variantes: variante ? [variante] : [] }, atr);
      if ("motivo" in r) throw new Error(r.motivo);
      return { cono: formaDe(id, formaDeSuelta(r.variante, r.nivel)).forma?.cono, rango: r.efectos.find((e) => e.tipo === "de Rango")?.valor };
    };
    expect(cono("KONFUU", 2)).toEqual({ cono: 45, rango: 20 });
    expect(cono("KONFUU", 3).cono).toBeUndefined();
    expect(cono("KONRAI", 3, "Chidori Senbon")).toEqual({ cono: 70, rango: 20 });
    expect(cono("KONRAI", 3).cono).toBeUndefined();
    expect(cono("KUMSUI", 2, "Karakusa Seiken")).toEqual({ cono: 60, rango: 20 });
  });

  it("lee el daño detrás de la descripción: «Onda en cono: [X] de Daño», «de Daño total»", () => {
    const daño = (texto: string) => efectosSuelta(texto, atr, 2).find((e) => e.tipo === "de Daño")?.valor;
    expect(daño("6 balas de viento en cono de 45° y 20 m: [CCK/2] de Daño total")).toBe(20);
    expect(daño("Lluvia de senbon en cono de 20 m: [CCK/2] de Daño e Inmovilización de 2 segundos.")).toBe(20);
    expect(daño("Onda de agua en cono de 60° y 20 m: [CCK/2] de Daño; invisible salvo comparativa de Sigilo superada.")).toBe(20);
    // Lo que no es el golpe de la técnica se queda como está.
    expect(daño("Filo de viento sobre un arma: +[CCKx1] de Daño ninjutsu mientras se mantiene.")).toBeUndefined();
    expect(daño("Terremoto de 50 m: [CCKx2] de Daño a estructuras y barreras")).toBeUndefined();
  });

  it("la pasiva de Yang descuenta también aquí", () => {
    const r = usoTecnicaSuelta(t, { nivel: 1 }, { nivel: 1 }, atr, [{ nombre: "Yang", ramas: [{ nivel: 1 }] }]);
    expect((r as { chakra: number }).chakra).toBeLessThan(25);
  });
});
