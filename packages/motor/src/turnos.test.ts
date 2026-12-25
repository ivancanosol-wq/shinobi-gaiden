import { describe, expect, it } from "vitest";

import { empezarCombate, finDeTurno, motivoKawarimi, reduccionDeteccion, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";
import { anotarDeclaracion, cerrarTurno, esOfensiva, faltaPorResolver, motivoFin, panelCombate } from "./turnos.js";

const cuerpo = { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
const pj = { nombre: "Takeo", atributos: { FUE: 20, DES: 30, CCK: 40, INT: 30 }, cuerpo };
const ren = { nombre: "Ren", atributos: { FUE: 10, DES: 10, CCK: 50, INT: 60 }, cuerpo };
const tec = (id: string, nombre: string, naturaleza: string, nivel: number, efectos: [number | null, string][]): TecnicaLanzada => ({
  id,
  nombre,
  naturaleza,
  nivel,
  efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })),
});
const katon = tec("KATO001R", "Bola de fuego", "Katon", 1, [[40, "de Daño"]]);
const fuuton = tec("FUUT001R", "Ráfaga", "Fuuton", 1, [[45, "de Daño"]]);
const esquiva = tec("DEFE001R", "Esquiva", "Taijutsu", 1, [[4, "de Potencial de Esquiva"]]);
const postura = tec("DEFE101B", "Postura Defensiva", "Taijutsu", 1, [[2, "de Disminución de Sigilo Oponente"]]);

/** Lanza y anota como lo hace el backend. */
function lanza(c: ReturnType<typeof empezarCombate>, quien: number, t: TecnicaLanzada, respuesta?: string, reaccion = false) {
  const p = c.participantes[quien]!;
  registrarTecnica(p, t, { combate: c });
  anotarDeclaracion(c, p, { respuesta, reaccion });
}

describe("turnos por el motor (Ivan, 18-12-2026)", () => {
  it("las defensas no son ataques; lo que daña, sí", () => {
    expect(esOfensiva(katon)).toBe(true);
    expect(esOfensiva(esquiva)).toBe(false);
    expect(esOfensiva(postura)).toBe(false);
    expect(esOfensiva(tec("YANG001R", "Cura", "Yang", 1, [[10, "de Curación"]]))).toBe(false);
  });

  it("un NPC no resuelve contra el PJ el ataque que acaba de declarar; en la respuesta siguiente, sí", () => {
    const c = empezarCombate(pj, [ren]);
    lanza(c, 1, katon, "r1");
    expect(c.pendientes).toHaveLength(1);
    const ya = resolverAtaque(c, "Ren", "Takeo", "ninguna", { respuesta: "r1" });
    expect(ya).toHaveProperty("motivo", expect.stringMatching(/todavía no ha reaccionado/));
    // Respuesta siguiente: el PJ esquiva (reacción) y ataca; Ren resuelve con la Bola de fuego aunque lo último del PJ sea otra cosa.
    lanza(c, 0, esquiva, "r2");
    lanza(c, 0, fuuton, "r2");
    expect(faltaPorResolver(c, "r2")).toMatch(/Bola de fuego.*Ráfaga|Ráfaga.*Bola de fuego/);
    const r = resolverAtaque(c, "Ren", "Takeo", "esquiva", { respuesta: "r2" });
    expect(r).toMatchObject({ daño: 0 });
    // El PJ no ataca con su Esquiva: su pendiente es la Ráfaga.
    const r2 = resolverAtaque(c, "Takeo", "Ren", "ninguna", { respuesta: "r2" });
    expect(r2).toMatchObject({ daño: 45 });
    expect(faltaPorResolver(c, "r2")).toBeNull();
    const cierre = cerrarTurno(c);
    expect(cierre.turno).toBe(1);
    expect(c.turno).toBe(2);
    expect(c.pendientes).toEqual([]);
    expect(c.ultimoCierre?.turno).toBe(1);
  });

  it("las cosas pasan en el orden en que se narran: no se resuelve el jutsu antes que el kunai (Ivan, 19-12-2026)", () => {
    const c = empezarCombate(pj, [ren]);
    const kunai = tec("BUKI002R", "Ataque Arrojadizo", "Bukijutsu", 1, [[10, "de Daño"]]);
    lanza(c, 0, kunai, "r1");
    lanza(c, 0, fuuton, "r1");
    const salto = resolverAtaque(c, "Takeo", "Ren", "ninguna", { respuesta: "r1", tecnica: "FUUT001R" });
    expect(salto).toHaveProperty("motivo", expect.stringMatching(/orden en que se narran.*Ataque Arrojadizo/));
    expect(resolverAtaque(c, "Takeo", "Ren", "ninguna", { respuesta: "r1" })).toMatchObject({ daño: 10 });
    expect(resolverAtaque(c, "Takeo", "Ren", "ninguna", { respuesta: "r1" })).toMatchObject({ daño: 45 });
    // Un ataque de NPC recién declarado (el PJ aún no ha reaccionado) no frena los siguientes.
    const d = empezarCombate(pj, [ren]);
    lanza(d, 1, katon, "r1");
    lanza(d, 0, fuuton, "r0");
    expect(resolverAtaque(d, "Takeo", "Ren", "ninguna", { respuesta: "r1" })).toMatchObject({ daño: 45 });
  });

  it("al cerrar se reinician las acciones; un ataque del PJ sin resolver bloquea el cierre", () => {
    const c = empezarCombate(pj, [ren]);
    c.participantes[0]!.acciones = 3;
    lanza(c, 0, katon, "r1");
    expect(faltaPorResolver(c, "r1")).toMatch(/Bola de fuego \(KATO001R\) de Takeo/);
    resolverAtaque(c, "Takeo", "Ren", "fuera_de_alcance", { respuesta: "r1" });
    cerrarTurno(c);
    expect(c.participantes[0]!.acciones).toBe(0);
  });

  it("el combate termina solo si caen todos los rivales o el PJ escapa", () => {
    const c = empezarCombate(pj, [ren]);
    expect(motivoFin(c)).toBeNull();
    c.participantes[1]!.vida = 0;
    expect(motivoFin(c)).toMatch(/rivales/);
    const d = empezarCombate(pj, [ren]);
    d.participantes[0]!.escapado = true;
    expect(motivoFin(d)).toMatch(/escapado/);
  });

  it("Postura Defensiva: reinicia Esquiva y Choque, y vale solo ese turno, también para el Kawarimi (Ivan, 25-12-2026)", () => {
    const c = empezarCombate(pj, [ren]);
    const t = c.participantes[0]!;
    lanza(c, 0, esquiva);
    lanza(c, 0, tec("DEFE003R", "Choque", "Taijutsu", 1, []));
    lanza(c, 0, katon, undefined, true);
    expect(t.cooldowns).toMatchObject({ DEFE001R: 2, DEFE003R: 2, KATO001R: 2 });
    registrarTecnica(t, postura, { combate: c, porTurno: 25 });
    // El ninjutsu con el que chocó sigue en el suyo (Ivan, 25-12-2026).
    expect(t.cooldowns).toEqual({ KATO001R: 2 });
    expect(t.esquiva).toBeNull();
    expect(motivoKawarimi(t, c.turno)).toBeNull();
    expect(reduccionDeteccion(t, c.turno)).toBe(2);
    const chakra = t.chakra;
    finDeTurno(c);
    expect([t.chakra, t.mantenidas]).toEqual([chakra, []]);
    expect(motivoKawarimi(t, c.turno)).toMatch(/este mismo turno/);
    expect(reduccionDeteccion(t, c.turno)).toBe(0);
  });

  it("zona en llamas: quema sola a quien alcanzó, hasta que sale", () => {
    const c = empezarCombate({ ...pj, especialidades: ["KATO202E"] }, [ren]);
    registrarTecnica(c.participantes[0]!, tec("KATO001R", "Bola de fuego", "Katon", 1, [[40, "de Daño"], [6, "de Lesión por Quemadura"]]));
    resolverAtaque(c, "Takeo", "Ren", "ninguna");
    expect(c.zonas?.[0]?.dentro).toEqual(["Ren"]);
    expect(finDeTurno(c).join(" ")).toMatch(/Ren sigue en las llamas/);
  });

  it("panel: del PJ, los números; del rival, solo su aspecto", () => {
    const c = empezarCombate(pj, [ren]);
    lanza(c, 1, katon, "r1");
    c.participantes[1]!.vida = Math.floor(c.participantes[1]!.vidaMax / 2);
    const p = panelCombate(c);
    expect(p.luchadores[0]).toMatchObject({ bando: "pj", vida: { actual: expect.any(Number) }, acciones: { usadas: 0, max: 3 }, movimiento: { usadas: 0, max: 3 } });
    expect(p.luchadores[1]).toMatchObject({ bando: "rival", aspecto: "herido" });
    // De un rival, en tanto por ciento y nunca sus números (Ivan, 23-12-2026).
    expect(p.luchadores[1]!.vida).toEqual({ actual: Math.ceil((c.participantes[1]!.vida / c.participantes[1]!.vidaMax) * 100), max: 100 });
    expect(p.luchadores[1]!.chakra!.max).toBe(100);
    expect(p.contraTi).toEqual(["Ren: Bola de fuego"]);
  });
});
