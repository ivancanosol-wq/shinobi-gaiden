import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { empezarCombate, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";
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

  const generales = readFileSync(new URL("../../../docs/tecnicas-generales.md", import.meta.url), "utf8");
  const leerDoc = (id: string) => {
    const d = doc.includes(`· ${id})`) ? doc : generales;
    return leerTecnicaSuelta(d.slice(d.lastIndexOf("\n### ", d.indexOf(`· ${id})`)) + 1).split(/\n(?=#{2,3} )/)[0]!)!;
  };
  const usar = (id: string, nivel: number, variante?: string) => {
    const r = usoTecnicaSuelta(leerDoc(id), { nivel, variante }, null, atr);
    if ("motivo" in r) throw new Error(r.motivo);
    return r;
  };
  const num = (r: { efectos: { valor: number | null; tipo: string }[] }) => r.efectos.filter((e) => e.valor !== null).map((e) => [e.valor, e.tipo]);

  it("el daño dentro de una frase: con su nombre detrás, en línea, a N m, en N m (Ivan, 22-12-2026)", () => {
    expect(num(usar("KONNIN", 5))).toEqual([[80, "de Daño"]]);
    expect(num(usar("KONTAI", 5, "Ryūjin"))).toEqual([[80, "de Daño"], [35, "de Rango"]]);
    expect(num(usar("KONNIN", 2, "Chakra No Hari"))).toContainEqual([20, "de Daño"]);
  });

  it("«cada uno»: cuántos golpes manda", () => {
    expect(usar("KONSUI", 5, "Mizu Shuriken").golpes).toBe(5);
    expect(usar("KIRRAI", 5).golpes).toBe(4);
    expect(usar("IWATAI", 4, "Tatakai No Ikari").golpes).toBe(6);
    expect(usar("KUMNIN", 4, "Chakurabāsuto").golpes).toBe(2);
    expect(usar("KONNIN", 1).golpes).toBeUndefined();
  });

  it("Daño y Daño por Turno, Lesión grave y reducciones: los patrones de siempre", () => {
    expect(num(usar("KONFUU", 2, "Fūjin No Jutsu")).slice(0, 2)).toEqual([[10, "de Daño"], [10, "de Daño por Turno durante 2 turnos"]]);
    expect(num(usar("KUMDOT", 3)).slice(0, 2)).toEqual([[20, "de Daño"], [23, "de Lesión"]]);
    expect(num(usar("KUMTAI", 4, "Burēku Senaka"))).toContainEqual([6, "de Reducción de Velocidad (2 turnos)"]);
  });

  it("«Daño o Inmovilización»: se elige; si no se dice, Daño", () => {
    expect(num(usar("GENHAR", 4))).toEqual([[40, "de Daño"]]);
    expect(num(usar("GENHAR", 4, "Inmovilización"))).toEqual([]);
    expect(usar("KONNIN", 2, "Chakra No Hari (Inmovilización)")).toMatchObject({ variante: "Chakra No Hari" });
    expect(usoTecnicaSuelta(leerDoc("KONNIN"), { nivel: 1, variante: "Inmovilización" }, null, atr)).toHaveProperty("motivo");
  });

  it("bonos y contraataque en combate: Hien a las armas, Kajūgan al siguiente golpe, Go-Banme a nivel 2", () => {
    const cuerpo = { salud: 30, velocidad: 20, tenketsu: 10, sigilo: 10 };
    const pelea = () => {
      const c = empezarCombate({ nombre: "Yo", atributos: atr, cuerpo }, [{ nombre: "Rival", atributos: atr, cuerpo }]);
      const [yo, rival] = ["Yo", "Rival"].map((n) => c.participantes.find((p) => p.nombre === n)!);
      return { c, yo: yo!, rival: rival! };
    };
    const tec = (id: string, naturaleza: string, efectos: TecnicaLanzada["efectos"]): TecnicaLanzada => ({ id, nombre: id, naturaleza, nivel: 1, efectos });
    const daño = (t: TecnicaLanzada) => t.efectos.filter((e) => e.tipo === "de Daño").reduce((s, e) => s + e.valor!, 0);
    const golpe = (n = "Bukijutsu") => tec("X", n, [{ valor: 10, tipo: "de Daño" }]);

    const a = pelea();
    const hien = usar("KONNIN", 1, "Hien");
    registrarTecnica(a.yo, tec("KONNIN", "Yang", hien.efectos), { porTurno: hien.porTurno, combate: a.c });
    const corte = golpe();
    registrarTecnica(a.yo, corte, { combate: a.c });
    expect(daño(corte)).toBe(30);

    const b = pelea();
    registrarTecnica(b.yo, tec("IWADOT", "Yin", usar("IWADOT", 1).efectos), { combate: b.c });
    const uno = golpe("Taijutsu");
    const dos = golpe("Taijutsu");
    registrarTecnica(b.yo, uno, { combate: b.c });
    registrarTecnica(b.yo, dos, { combate: b.c });
    expect(daño(uno)).toBeGreaterThan(10);
    expect(daño(dos)).toBe(10);

    const d = pelea();
    registrarTecnica(d.rival, tec("IWATAI", "Yang", usar("IWATAI", 2).efectos), { combate: d.c });
    registrarTecnica(d.yo, golpe("Taijutsu"), { combate: d.c });
    const vida = d.yo.vida;
    resolverAtaque(d.c, "Yo", "Rival", "ninguna");
    expect(vida - d.yo.vida).toBe(10);
  });

  it("la pasiva de Yang descuenta también aquí", () => {
    const r = usoTecnicaSuelta(t, { nivel: 1 }, { nivel: 1 }, atr, [{ nombre: "Yang", ramas: [{ nivel: 1 }] }]);
    expect((r as { chakra: number }).chakra).toBeLessThan(25);
  });
});
