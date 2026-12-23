import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";

import { empezarCombate, finDeTurno, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";
import { leerTecnicaSuelta, usoTecnicaSuelta } from "./sueltas.js";

vi.spyOn(Math, "random").mockReturnValue(0); // sin críticos

const doc = readFileSync(new URL("../../../docs/tecnicas-generales.md", import.meta.url), "utf8");
const atr = { FUE: 10, DES: 10, CCK: 40, INT: 20 };
const cuerpo = { salud: 60, velocidad: 20, tenketsu: 30, sigilo: 10 };

function escena(nivel: number) {
  const t = leerTecnicaSuelta(doc.slice(doc.lastIndexOf("\n### ", doc.indexOf("· GENHAR)")) + 1).split(/\n(?=#{2,3} )/)[0]!)!;
  const uso = usoTecnicaSuelta(t, { nivel }, null, atr);
  if ("motivo" in uso) throw new Error(uso.motivo);
  const c = empezarCombate({ nombre: "Yo", atributos: atr, cuerpo }, [{ nombre: "E", atributos: atr, cuerpo }]);
  const [yo, e] = [c.participantes.find((p) => p.nombre === "Yo")!, c.participantes.find((p) => p.nombre === "E")!];
  const notas = registrarTecnica(yo, { id: "GENHAR", nombre: t.nombre, naturaleza: t.naturaleza, nivel, efectos: uso.efectos }, { combate: c });
  const pega = (x: Partial<TecnicaLanzada> = {}) => {
    const [antes, mia] = [e.vida, yo.vida];
    registrarTecnica(e, { id: "TAIJ001R", nombre: "Golpe", naturaleza: "Taijutsu", nivel: 0, efectos: [{ valor: 45, tipo: "de Daño" }], ...x }, { combate: c });
    const r = resolverAtaque(c, "E", "Yo", "choque");
    if ("motivo" in r) throw new Error(r.motivo);
    return { aEl: antes - e.vida, aMi: mia - yo.vida };
  };
  return { c, yo, notas, pega };
}
const katon = (nivel: number): Partial<TecnicaLanzada> => ({ id: "KATO001R", naturaleza: "Katon", nivel, coste: 20 });

it("Hari Jizou a nivel 1: quien toca el pelo recibe [CCK/2] ese turno; solo para lo que no gasta Chakra", () => {
  const { c, yo, notas, pega } = escena(1);
  expect(notas.join()).toMatch(/recibe 20 de Daño/);
  expect(pega()).toEqual({ aEl: 20, aMi: 5 });
  expect(pega(katon(1))).toEqual({ aEl: 0, aMi: 45 });
  finDeTurno(c);
  expect(yo.efectos.some((x) => x.nombre === "Contraataque")).toBe(false);
});

it("a nivel 2 suma [MCCKx3] y para también técnicas de nivel 1 y 2", () => {
  const { pega } = escena(2);
  expect(pega()).toEqual({ aEl: 0, aMi: 0 });
  expect(pega(katon(2))).toEqual({ aEl: 0, aMi: 0 });
  expect(pega(katon(3))).toEqual({ aEl: 0, aMi: 45 });
});
