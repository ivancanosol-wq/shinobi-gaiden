import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { formaDe } from "./alcances.js";
import { empezarCombate, finDeTurno, mover, moverPJ, registrarTecnica, resolverAtaque, type Combate, type TecnicaLanzada } from "./combate.js";
import { clonesDe } from "./combate.js";
import { formaDeSuelta, leerTecnicaSuelta, usoTecnicaSuelta } from "./sueltas.js";
import { anotarDeclaracion, cerrarTurno, panelCombate } from "./turnos.js";

// Técnicas de aldea con mecánica propia (Ivan, 22-12-2026). CCK 40: [CCK/2] = 20.
const doc = readFileSync(new URL("../../../docs/tecnicas-aldeas.md", import.meta.url), "utf8");
const atr = { FUE: 10, DES: 10, CCK: 40, INT: 20 };
const cuerpo = { salud: 60, velocidad: 20, tenketsu: 30, sigilo: 10 };

function lanzada(id: string, nivel: number, variante?: string): TecnicaLanzada {
  const t = leerTecnicaSuelta(doc.slice(doc.lastIndexOf("\n### ", doc.indexOf(`· ${id})`)) + 1).split(/\n(?=#{2,3} )/)[0]!)!;
  const uso = usoTecnicaSuelta(t, { nivel, variante }, null, atr);
  if ("motivo" in uso) throw new Error(uso.motivo);
  return { ...formaDe(id, formaDeSuelta(uso.variante, nivel)), id, nombre: uso.variante ? `${t.nombre} (${uso.variante})` : t.nombre, naturaleza: t.naturaleza, nivel, efectos: uso.efectos };
}
const golpe = (id: string, naturaleza: string, efectos: TecnicaLanzada["efectos"] = [{ valor: 5, tipo: "de Daño" }]): TecnicaLanzada => ({ id, nombre: id, naturaleza, nivel: 1, efectos });

/** Yo en (0, 0) y un rival por punto: E1, E2… */
function campo(...puntos: [number, number][]) {
  const c = empezarCombate({ nombre: "Yo", atributos: atr, cuerpo }, puntos.map((_, i) => ({ nombre: `E${i + 1}`, atributos: atr, cuerpo })));
  const de = (n: string) => c.participantes.find((p) => p.nombre === n)!;
  c.mapa = { ...(c.mapa ?? {}), elementos: [] } as never;
  de("Yo").pos = { x: 0, y: 0 };
  puntos.forEach(([x, y], i) => (de(`E${i + 1}`).pos = { x, y }));
  const lanzar = (n: string, t: TecnicaLanzada) => {
    const notas = registrarTecnica(de(n), t, { combate: c });
    anotarDeclaracion(c, de(n));
    return notas;
  };
  return { c, de, lanzar };
}
const da = (c: Combate, a: string, o: string, defensa: "ninguna" | "esquiva" = "ninguna", respuesta?: string) => {
  const r = resolverAtaque(c, a, o, defensa, respuesta ? { respuesta } : {});
  if ("motivo" in r) throw new Error(r.motivo);
  return r;
};

describe("Doton: Kage Bunshin a nivel 4: el clon daña al deshacerse", () => {
  it("a quien lo destruye cuerpo a cuerpo; de lejos, no", () => {
    for (const [naturaleza, daño] of [["Taijutsu", 20], ["Katon", 0]] as const) {
      const { c, de, lanzar } = campo([1, 0]);
      lanzar("E1", lanzada("KONDOT", 4));
      lanzar("Yo", golpe("X", naturaleza));
      const vida = de("Yo").vida;
      clonesDe(c, de("E1"))[0]!.vida = 1;
      da(c, "Yo", "clon de E1");
      expect(vida - de("Yo").vida).toBe(daño);
      expect(clonesDe(c, de("E1"))).toHaveLength(3); // «hasta 3 clones»; el deshecho se rehace
    }
  });
});

describe("Koukiaru Taiyou a nivel 2: una llamarada por turno", () => {
  it("la del lanzamiento y otras dos, sin gastar Chakra ni acciones; luego se acaba", () => {
    const { c, de, lanzar } = campo([10, 0]);
    lanzar("Yo", lanzada("SUNKAT", 2));
    for (let turno = 1; turno <= 3; turno++) {
      expect(c.pendientes).toHaveLength(1);
      const { chakra, acciones } = de("Yo");
      expect(da(c, "Yo", "E1").daño).toBe(10);
      expect([de("Yo").chakra, de("Yo").acciones]).toEqual([chakra, acciones]);
      cerrarTurno(c);
    }
    expect(c.pendientes).toHaveLength(0);
  });

  it("la de un NPC espera a que el PJ reaccione, y no sale si ha caído", () => {
    const { c, de, lanzar } = campo([10, 0]);
    lanzar("E1", lanzada("SUNKAT", 2));
    da(c, "E1", "Yo");
    cerrarTurno(c, "r2");
    expect(resolverAtaque(c, "E1", "Yo", "ninguna", { respuesta: "r2" })).toHaveProperty("motivo");
    expect(da(c, "E1", "Yo", "ninguna", "r3").daño).toBe(10);
    de("E1").vida = 0;
    cerrarTurno(c, "r3");
    expect(c.pendientes).toHaveLength(0);
  });
});

describe("Jishin a nivel 5: solo barreras y muros", () => {
  it("rompe los que hay en 50 m y no toca a nadie", () => {
    const { c, de, lanzar } = campo([10, 0], [60, 0]);
    const muro = (n: string) => registrarTecnica(de(n), golpe("MURO", "Doton", [{ valor: 100, tipo: "de Resistencia" }]), { combate: c, porTurno: 10 });
    muro("E1");
    muro("E2");
    const vidas = c.participantes.map((p) => p.vida);
    const notas = lanzar("Yo", lanzada("KUMDOT", 5));
    expect(notas.join(" ")).toMatch(/E1: MURO se queda en 20/);
    expect(de("E1").mantenidas[0]!.efectos![0]!.valor).toBe(20);
    expect(de("E2").mantenidas[0]!.efectos![0]!.valor).toBe(100);
    expect(c.participantes.map((p) => p.vida)).toEqual(vidas);
    expect(c.pendientes ?? []).toHaveLength(0);
    lanzar("Yo", lanzada("KUMDOT", 5));
    expect(de("E1").mantenidas).toHaveLength(0);
  });
});

describe("Kōtei No Ikari: entero al primero, mitad al segundo, nada al tercero", () => {
  it("cuenta el puesto en la línea, no el orden en que se resuelve", () => {
    const { c, lanzar } = campo([5, 0], [10, 0], [15, 0], [10, 8]);
    lanzar("Yo", lanzada("KUMKAT", 4)); // [CCKx1,5] = 60
    expect(da(c, "Yo", "E2").daño).toBe(30);
    expect(da(c, "Yo", "E1").daño).toBe(60);
    expect(da(c, "Yo", "E3")).toMatchObject({ daño: 0, receptor: null });
    expect(resolverAtaque(c, "Yo", "E4", "ninguna")).toHaveProperty("motivo");
  });

  it("quien la esquiva no cuenta; a nivel 3 solo da al primero", () => {
    const { c, de, lanzar } = campo([5, 0], [10, 0]);
    lanzar("Yo", lanzada("KUMKAT", 4));
    de("E1").esquiva = { nivel: 5, potencial: 20 };
    da(c, "Yo", "E1", "esquiva");
    expect(da(c, "Yo", "E2").daño).toBe(60);
    const otro = campo([5, 0], [10, 0]);
    otro.lanzar("Yo", lanzada("KUMKAT", 3));
    expect(da(otro.c, "Yo", "E1").daño).toBe(40);
    expect(da(otro.c, "Yo", "E2").daño).toBe(0);
  });

  it("atraviesa los obstáculos", () => {
    const { c, lanzar } = campo([10, 0]);
    c.mapa!.elementos = [{ nombre: "roca", tipo: "obstaculo", x: 5, y: 0, radio: 1 }] as never;
    lanzar("Yo", lanzada("KUMKAT", 4));
    expect(da(c, "Yo", "E1").daño).toBe(60);
  });
});

describe("Inmovilización de 2 segundos", () => {
  it("quita 2 de los 3 segundos de movimiento del turno siguiente, y solo de ese", () => {
    const { c, de, lanzar } = campo([10, 0]);
    lanzar("E1", lanzada("KONRAI", 2, "Chidori Senbon"));
    expect(da(c, "E1", "Yo").daño).toBe(20);
    cerrarTurno(c);
    expect(panelCombate(c).mapa!.tu!.segundos).toBe(1);
    expect(mover(c, "Yo", { alejarse_de: "E1", segundos: 2 })).toHaveProperty("motivo");
    expect(moverPJ(c, { x: -30, y: 0 })).toHaveProperty("motivo");
    expect(mover(c, "Yo", { alejarse_de: "E1", segundos: 1 })).toHaveProperty("resumen");
    finDeTurno(c);
    expect(panelCombate(c).mapa!.tu!.segundos).toBe(3);
    expect(de("Yo").efectos.some((e) => /segundos/.test(e.nombre))).toBe(false);
  });

  it("con 1 para moverse o esquivar, solo esquiva una vez; bloquear, sí puede", () => {
    const { c, de, lanzar } = campo([10, 0]);
    lanzar("E1", lanzada("KONRAI", 2, "Chidori Senbon"));
    da(c, "E1", "Yo");
    cerrarTurno(c);
    de("Yo").esquiva = { nivel: 5, potencial: 20 };
    lanzar("E1", golpe("X", "Katon"));
    lanzar("E1", golpe("Y", "Katon"));
    da(c, "E1", "Yo", "esquiva");
    expect(resolverAtaque(c, "E1", "Yo", "esquiva")).toHaveProperty("motivo");
    de("Yo").bloqueo = { resistencia: 20 };
    expect(panelCombate(c).luchadores.find((l) => l.bando === "pj")!.movimiento).toEqual({ usadas: 1, max: 3, paraMoverse: 0 });
    expect(resolverAtaque(c, "E1", "Yo", "bloqueo")).toHaveProperty("resumen");
  });

  it("haber bloqueado no le quita la acción de moverse, salvo que gaste las 3", () => {
    const { c, de } = campo([10, 0]);
    Object.assign(de("Yo"), { segundosPerdidos: 2, defendidos: 2, bloqueados: 2 });
    expect(panelCombate(c).mapa!.tu!.segundos).toBe(1);
    Object.assign(de("Yo"), { defendidos: 3, bloqueados: 3 });
    expect(panelCombate(c).mapa!.tu!.segundos).toBe(0);
  });

  it("si se esquiva, nada; Chakra No Hari también vale eligiendo inmovilizar", () => {
    const { c, de, lanzar } = campo([10, 0]);
    de("Yo").esquiva = { nivel: 5, potencial: 20 };
    lanzar("E1", lanzada("KONNIN", 2, "Chakra No Hari (Inmovilización)"));
    expect(c.pendientes).toHaveLength(1);
    da(c, "E1", "Yo", "esquiva");
    cerrarTurno(c);
    expect(panelCombate(c).mapa!.tu!.segundos).toBe(3);
    lanzar("E1", lanzada("KONNIN", 2, "Chakra No Hari (Inmovilización)"));
    expect(da(c, "E1", "Yo").daño).toBe(0);
    cerrarTurno(c);
    expect(panelCombate(c).mapa!.tu!.segundos).toBe(1);
  });
});
