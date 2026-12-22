import { describe, expect, it, vi } from "vitest";

import {
  atributosEnCombate, cambiarEscena, empezarCombate, motivoNieve, mover, prepararEscena, registrarTecnica, resolverAtaque, terrenoHumedo,
  type Participante, type TecnicaLanzada,
} from "./combate.js";
import { FORMAS_DEL_TEXTO } from "./lecturas.js";
import { efectoDeVariante, leerCosteTecnica, usoDeTecnica } from "./pasivas.js";
import { cerrarTurno } from "./turnos.js";

// Sin críticos: el dado siempre saca 1.
vi.spyOn(Math, "random").mockReturnValue(0);

const cuerpo = { salud: 10, velocidad: 20, tenketsu: 10, sigilo: 10 };
const atr = { FUE: 20, DES: 30, CCK: 80, INT: 30 };
const tec = (id: string, naturaleza: string, valor: number, extra: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre: id, naturaleza, nivel: 0, efectos: [{ valor, tipo: "de Daño" }], ...extra });

function combate() {
  const f = (nombre: string) => ({ nombre, atributos: atr, cuerpo });
  const c = empezarCombate(f("Sala"), [f("Ren")]);
  const [s, r] = ["Sala", "Ren"].map((n) => c.participantes.find((p) => p.nombre === n)!) as [Participante, Participante];
  c.mapa = { elementos: [] } as never;
  s.pos = { x: 0, y: 0 };
  r.pos = { x: 1, y: 0 };
  for (const p of [s, r]) {
    p.chakra = p.chakraMax = 5000;
    p.vida = p.vidaMax = 1000;
  }
  return { c, s, r };
}
const ok = <T extends object>(x: T | { motivo: string }): T => {
  if ("motivo" in x) throw new Error(x.motivo as string);
  return x as T;
};

describe("Koujin con Gomu (DOKA103E; Ivan, 22-12-2026)", () => {
  const goma = (): TecnicaLanzada => {
    const efecto = efectoDeVariante(`[CCKx1] de Daño (Kongou) - [MCCKx2] de Daño por Turno (Tetsu) - ${FORMAS_DEL_TEXTO.DOKA103E}`, "Gomu") as string;
    const uso = usoDeTecnica({ datos: { naturaleza: "Especialidad", nivel: "Nivel 3", coste: leerCosteTecnica("50 de Chakra") } as never, efecto, tecnica: { id: "DOKA103E" } }, [], "activar", atr);
    if ("motivo" in uso) throw new Error(uso.motivo);
    return { id: "DOKA103E", nombre: "Koujin", naturaleza: "Especialidad", nivel: 3, efectos: uso.efectos };
  };

  it.each(["ninguna", "choque"] as const)("reparte el Taijutsu: mitad para cada uno (defensa %s)", (defensa) => {
    const { c, s, r } = combate();
    registrarTecnica(s, tec("TAIJ001R", "Taijutsu", 41), { combate: c });
    registrarTecnica(r, goma(), { combate: c });
    const g = ok(resolverAtaque(c, "Sala", "Ren", defensa));
    expect(r.vida).toBe(979);
    expect(s.vida).toBe(980);
    expect(g.resumen).toContain("devuelve 20 de daño a Sala");
  });

  it("solo el Taijutsu y solo ese turno", () => {
    const { c, s, r } = combate();
    registrarTecnica(r, goma(), { combate: c });
    registrarTecnica(s, tec("X", "Yang", 40), { combate: c });
    ok(resolverAtaque(c, "Sala", "Ren", "ninguna"));
    expect([r.vida, s.vida]).toEqual([960, 1000]);
    cerrarTurno(c);
    registrarTecnica(s, tec("TAIJ001R", "Taijutsu", 40), { combate: c });
    ok(resolverAtaque(c, "Sala", "Ren", "ninguna"));
    expect([r.vida, s.vida]).toEqual([920, 1000]);
  });
});

describe("lluvia y nieve para Yukigakure (HYOT101B; Ivan, 22-12-2026)", () => {
  const conNieve = () => {
    const x = combate();
    prepararEscena(x.r, [{ id: "HYOT101B", efectos: [] }]);
    return x;
  };
  const cck = (p: Participante) => atributosEnCombate(p).CCK;

  it.each(["lluvia", "nieve"] as const)("con %s, +5 de Control de Chakra una sola vez y solo a ellos", (clima) => {
    const { c, s, r } = conNieve();
    expect(motivoNieve(c, r, "HYOT001R")).toMatch(/terreno húmedo/);
    expect(cambiarEscena(c, { clima })[0]).toContain(`con ${clima}`);
    cerrarTurno(c);
    expect([cck(r), cck(s)]).toEqual([85, 80]);
    expect(motivoNieve(c, r, "HYOT001R")).toBeNull();
  });

  it("si para de llover, el suelo sigue húmedo; en una cueva, no", () => {
    const { c, r } = conNieve();
    cambiarEscena(c, { clima: "lluvia" });
    cambiarEscena(c, { clima: null });
    expect(cck(r)).toBe(85);
    c.mapa!.elementos.push({ nombre: "Cueva", tipo: "cueva", x: 1, y: 0, radio: 3 });
    cambiarEscena(c, {});
    expect(cck(r)).toBe(80);
  });

  it("vale el agua del escenario, y se pierde al salir de ella", () => {
    const { c, r } = conNieve();
    c.mapa!.elementos.push({ nombre: "Estanque", tipo: "agua", x: 1, y: 0, radio: 3 });
    cambiarEscena(c, {});
    expect(cck(r)).toBe(85);
    ok(mover(c, "Ren", { punto: { x: 10, y: 0 }, segundos: 3 }));
    expect(terrenoHumedo(c, r)).toBe(false);
    expect(cck(r)).toBe(80);
  });

  it("el Suiton de cualquiera moja el campo; el Nanairo Chakra no necesita terreno", () => {
    const { c, s, r } = conNieve();
    expect(motivoNieve(c, r, "HYOT003R")).toBeNull();
    registrarTecnica(s, tec("SUIT001R", "Suiton", 10), { combate: c });
    expect(cck(r)).toBe(85);
  });
});
