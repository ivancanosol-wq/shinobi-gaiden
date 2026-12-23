import { describe, expect, it } from "vitest";

import { aguaElectrica, ataquesContraPJ, buscarParticipante, cubre, empezarCombate, fijarCentro, porElAgua, prepararEscenario, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";
import type { ElementoMapa } from "./combate/posiciones.js";
import { anotarDeclaracion, faltaPorResolver, panelCombate } from "./turnos.js";

// El Raiton electrifica el agua (Ivan, 23-12-2026).
const cuerpo = { salud: 30, velocidad: 20, tenketsu: 10, sigilo: 10 };
const at = { FUE: 20, DES: 30, CCK: 40, INT: 30 };
const RIO: ElementoMapa = { nombre: "Río", tipo: "agua", x: 0, y: 20, ancho: 40, largo: 10 };
const tec = (mas: Partial<TecnicaLanzada> = {}, efectos: [number, string][] = [[20, "de Daño"], [40, "de Rango"]]): TecnicaLanzada => ({ id: "RAIT001R", nombre: "Denkō Tama No Jutsu", naturaleza: "Raiton", nivel: 1, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })), ...mas });
const AREA: [number, string][] = [[20, "de Daño"], [40, "de Rango"], [3, "de Radio"]];

/** Kaito fuera del agua; Ren y Goro en el río; Mei, en la orilla. */
const preparar = (elementos: ElementoMapa[] = [RIO], sitio: Record<string, [number, number]> = {}) => {
  const c = empezarCombate({ nombre: "Kaito", atributos: at, cuerpo }, ["Ren", "Goro", "Mei"].map((nombre) => ({ nombre, atributos: at, cuerpo })));
  const s: Record<string, [number, number]> = { Kaito: [0, 0], Ren: [0, 18], Goro: [15, 22], Mei: [10, 5], ...sitio };
  prepararEscenario(c, { posiciones: Object.entries(s).map(([nombre, [x, y]]) => ({ nombre, x, y })), elementos });
  const lanzar = (quien: string, t: TecnicaLanzada, centro?: string) => {
    const p = buscarParticipante(c, quien)!;
    registrarTecnica(p, t, { combate: c });
    if (centro) {
      const m = fijarCentro(c, p, centro);
      if (m && "motivo" in m) throw new Error(m.motivo);
    }
    anotarDeclaracion(c, p);
    return c.pendientes!.at(-1)!;
  };
  return { c, lanzar, de: (n: string) => buscarParticipante(c, n)! };
};
const defender = (p: ReturnType<typeof buscarParticipante>, id: string, nombre: string, efectos: [number, string][] = []) => registrarTecnica(p!, { id, nombre, naturaleza: "Taijutsu", nivel: 1, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })) });
const bien = (r: ReturnType<typeof resolverAtaque>) => {
  if ("motivo" in r) throw new Error(r.motivo);
  return r;
};

describe("Raiton en el agua", () => {
  it("si da a quien está en el agua, los demás que la tocan reciben el ataque entero, aparte", () => {
    const { c, lanzar, de } = preparar();
    const x = lanzar("Kaito", tec());
    const r = bien(resolverAtaque(c, "Kaito", "Ren", "ninguna"));
    expect(r.resumen).toContain("también alcanza a Goro");
    expect(porElAgua(c, x).map((p) => p.nombre)).toEqual(["Goro"]);
    expect(faltaPorResolver(c)).toContain("contra Goro");
    const g = bien(resolverAtaque(c, "Kaito", "Goro", "ninguna"));
    expect([g.receptor, g.daño]).toEqual(["Goro", r.daño]);
    expect(de("Goro").efectos.map((e) => e.nombre).sort()).toEqual(de("Ren").efectos.map((e) => e.nombre).sort());
    expect(faltaPorResolver(c)).toBeNull();
    // Mei, en la orilla, nada: la zona es solo la del agua.
    expect(resolverAtaque(c, "Kaito", "Mei", "ninguna")).toHaveProperty("motivo");
  });

  it("se defiende como en cualquier área, y ya no la vuelve a recibir", () => {
    const { c, lanzar, de } = preparar();
    lanzar("Kaito", tec());
    bien(resolverAtaque(c, "Kaito", "Ren", "ninguna"));
    const vida = de("Goro").vida;
    defender(de("Goro"), "DEFE002R", "Bloqueo", [[15, "de Resistencia"]]);
    const r = bien(resolverAtaque(c, "Kaito", "Goro", "bloqueo"));
    expect(vida - de("Goro").vida).toBeLessThan(20);
    expect(r.resumen).toContain("por el agua");
    expect(faltaPorResolver(c)).toBeNull();
  });

  it("esquivarla no salva al agua: da en ella", () => {
    const { c, lanzar, de } = preparar();
    const x = lanzar("Kaito", tec());
    defender(de("Ren"), "DEFE001R", "Esquiva");
    bien(resolverAtaque(c, "Kaito", "Ren", "esquiva"));
    expect(porElAgua(c, x).map((p) => p.nombre)).toEqual(["Goro"]);
  });

  it("si da a alguien en tierra, no toca el agua; otro elemento tampoco la electrifica", () => {
    const { c, lanzar } = preparar();
    const x = lanzar("Kaito", tec());
    bien(resolverAtaque(c, "Kaito", "Mei", "ninguna"));
    expect(aguaElectrica(c, x)).toBeNull();
    const y = lanzar("Mei", tec({ id: "SUIT002R", nombre: "Suiton", naturaleza: "Suiton" }));
    bien(resolverAtaque(c, "Mei", "Kaito", "ninguna"));
    expect(aguaElectrica(c, y)).toBeNull();
  });

  it("apuntando al agua donde no hay nadie, alcanza a los que están en ella", () => {
    const { c, lanzar } = preparar();
    const x = lanzar("Kaito", tec(), "-15, 20");
    expect(x.tecnica.tiro).toBeDefined();
    expect(porElAgua(c, x).map((p) => p.nombre)).toEqual(["Ren", "Goro"]);
    expect(cubre(c, x)).toBe(false);
    bien(resolverAtaque(c, "Kaito", "Goro", "ninguna"));
    expect(faltaPorResolver(c)).toContain("contra Ren");
  });

  it("un área que pilla un trozo de agua la electrifica entera", () => {
    const { c, lanzar } = preparar();
    const x = lanzar("Kaito", tec({ id: "RAITX" }, AREA), "-10, 13");
    expect(porElAgua(c, x).map((p) => p.nombre)).toEqual(["Ren", "Goro"]);
    bien(resolverAtaque(c, "Kaito", "Ren", "ninguna"));
  });

  it("dos aguas pegadas son la misma; separadas, no", () => {
    const junto: ElementoMapa = { nombre: "Lago", tipo: "agua", x: 24, y: 20, radio: 5 };
    const a = preparar([RIO, junto], { Goro: [26, 20] });
    const x = a.lanzar("Kaito", tec());
    bien(resolverAtaque(a.c, "Kaito", "Ren", "ninguna"));
    expect(porElAgua(a.c, x).map((p) => p.nombre)).toEqual(["Goro"]);
    const b = preparar([RIO, { ...junto, x: 40 }], { Goro: [40, 20] });
    const y = b.lanzar("Kaito", tec());
    bien(resolverAtaque(b.c, "Kaito", "Ren", "ninguna"));
    expect(porElAgua(b.c, y)).toEqual([]);
  });

  it("quien vuela o está encima de algo se libra; quien entra después, no", () => {
    const { c, lanzar, de } = preparar();
    const x = lanzar("Kaito", tec());
    bien(resolverAtaque(c, "Kaito", "Ren", "ninguna"));
    de("Goro").pos!.z = 2;
    expect(porElAgua(c, x)).toEqual([]);
    de("Mei").pos = { x: 10, y: 16 };
    expect(faltaPorResolver(c)).toContain("contra Mei");
  });

  it("quien la lanza también la recibe si está en el agua, sin defenderse", () => {
    const { c, lanzar, de } = preparar([RIO], { Kaito: [-15, 20] });
    lanzar("Kaito", tec());
    bien(resolverAtaque(c, "Kaito", "Ren", "ninguna"));
    expect(faltaPorResolver(c)).toContain("Kaito");
    expect(resolverAtaque(c, "Kaito", "Kaito", "esquiva")).toHaveProperty("motivo");
    const vida = de("Kaito").vida;
    bien(resolverAtaque(c, "Kaito", "Kaito", "ninguna"));
    expect(de("Kaito").vida).toBeLessThan(vida);
  });

  it("un choque que la para no deja que llegue al agua", () => {
    const { c, lanzar, de } = preparar();
    const x = lanzar("Kaito", tec());
    registrarTecnica(de("Ren"), tec({ id: "SUIT002R", nombre: "Suiton", naturaleza: "Suiton" }, [[90, "de Daño"], [40, "de Rango"]]), { combate: c });
    bien(resolverAtaque(c, "Kaito", "Ren", "choque"));
    expect(aguaElectrica(c, x)).toBeNull();
  });

  it("el jugador en el agua la ve venir, y el mapa la enseña hasta cerrar el turno", () => {
    const { c, lanzar } = preparar([RIO], { Kaito: [-15, 20], Mei: [0, 0] });
    const x = lanzar("Mei", tec(), "0, 18");
    bien(resolverAtaque(c, "Mei", "Ren", "ninguna"));
    expect(ataquesContraPJ(c)).toEqual([x]);
    expect(panelCombate(c).ataques).toHaveLength(1);
    expect(panelCombate(c).mapa!.elementos).toContainEqual(expect.objectContaining({ tipo: "suelo", aspecto: "rayo", ancho: 40, largo: 10, rival: true }));
  });

  it("con el campo inundado, alcanza a todos", () => {
    const { c, lanzar } = preparar([]);
    c.inundado = 1;
    const x = lanzar("Kaito", tec());
    bien(resolverAtaque(c, "Kaito", "Ren", "ninguna"));
    expect(porElAgua(c, x).map((p) => p.nombre)).toEqual(["Kaito", "Goro", "Mei"]);
  });
});
