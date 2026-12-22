import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

import {
  atributosEnCombate, caerEnIlusion, empezarCombate, fijarCentro, golpeDeInvocacion, liberar, motivoInmovilizado, mover, presaDeGatos,
  registrarTecnica, resistir, resolverAtaque, type Participante, type TecnicaLanzada,
} from "./combate.js";
import { formaDe } from "./alcances.js";
import { efectoDeLineaDeDaño } from "./lecturas.js";
import { leerCosteTecnica, usoDeTecnica } from "./pasivas.js";
import { anotarDeclaracion, cerrarTurno, faltaPorResolver } from "./turnos.js";

// Sin críticos: el dado siempre saca 1.
vi.spyOn(Math, "random").mockReturnValue(0);

// CCK 80: MCCK 4, CCK/2 40, CCK/4 20.
const cuerpo = { salud: 10, velocidad: 20, tenketsu: 10, sigilo: 10 };
const atr = { FUE: 20, DES: 30, CCK: 80, INT: 30 };
const doc = readFileSync(new URL("../../../docs/tecnicas-invocaciones.md", import.meta.url), "utf8");
const textoDe = (id: string) => doc.slice(doc.indexOf(`· ${id})`)).split(/\n(?:- \*\*|\n)/)[0]!;
function usar(id: string): TecnicaLanzada {
  const uso = usoDeTecnica({ datos: { naturaleza: "Yang", nivel: "Nivel 2", coste: leerCosteTecnica("10 de Chakra") } as never, efecto: efectoDeLineaDeDaño(textoDe(id)), tecnica: { id } }, [], "activar", atr);
  if ("motivo" in uso) throw new Error(uso.motivo);
  return { ...formaDe(id), id, nombre: id, naturaleza: "Yang", nivel: 2, efectos: uso.efectos };
}
const tec = (id: string, naturaleza: string, valor: number): TecnicaLanzada => ({ id, nombre: id, naturaleza, nivel: 0, efectos: [{ valor, tipo: "de Daño" }] });

/** Sala (la de las técnicas) contra Ren y Kai, a 10 m de ella. */
function combate(rival: Partial<typeof cuerpo> = {}) {
  const f = (nombre: string, extra = {}) => ({ nombre, atributos: atr, cuerpo: { ...cuerpo, ...extra } });
  const c = empezarCombate(f("Sala"), [f("Ren", rival), f("Kai")]);
  const [s, r, k] = ["Sala", "Ren", "Kai"].map((n) => c.participantes.find((p) => p.nombre === n)!) as [Participante, Participante, Participante];
  c.mapa = { elementos: [] } as never;
  s.pos = { x: 0, y: 0 };
  r.pos = { x: 10, y: 0 };
  k.pos = { x: 0, y: 10 };
  for (const p of [s, r, k]) {
    p.chakra = p.chakraMax = 5000;
    p.vida = p.vidaMax = 1000;
  }
  const lanzar = (p: Participante, t: TecnicaLanzada) => {
    registrarTecnica(p, t, { combate: c });
    anotarDeclaracion(c, p);
  };
  return { c, s, r, k, lanzar };
}
const ok = <T extends object>(x: T | { motivo: string }): T => {
  if ("motivo" in x) throw new Error(x.motivo as string);
  return x as T;
};

it("las cinco dicen a qué distancia llegan", () => {
  for (const [id, rango] of [["INGT103E", 30], ["INMU102E", 20], ["INMU203E", 25], ["INLO203E", 40]] as const) {
    expect(usar(id).efectos, id).toContainEqual({ valor: rango, tipo: "de Rango" });
    expect(textoDe(id), id).toContain(`${rango} metros`);
  }
});

describe("Yogyuu: diez murciélagos (Ivan, 22-12-2026)", () => {
  it("muerde uno a cada rival y los demás esperan al turno siguiente; duran 3 turnos", () => {
    const { c, s, r, lanzar } = combate();
    lanzar(s, usar("INMU102E"));
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna")).daño).toBe(20);
    expect(resolverAtaque(c, "Sala", "Ren", "ninguna")).toHaveProperty("motivo");
    expect(ok(resolverAtaque(c, "Sala", "Kai", "ninguna")).daño).toBe(20);
    expect(s.bandada?.hay).toBe(8);
    expect(cerrarTurno(c).avisos.join(" ")).toContain("8 murciélagos de Sala");
    expect(faltaPorResolver(c)).toBeNull(); // el jugador no está obligado
    ok(resolverAtaque(c, "Sala", "Ren", "ninguna"));
    cerrarTurno(c);
    ok(resolverAtaque(c, "Sala", "Ren", "ninguna"));
    expect(r.vida).toBe(940);
    expect(cerrarTurno(c).avisos.join(" ")).toContain("se van");
    expect(s.bandada).toBeUndefined();
  });
  it("los intentan esquivar uno a uno hasta que no puede más", () => {
    const { c, s, r, lanzar } = combate();
    r.esquiva = { nivel: 2, potencial: 6 };
    lanzar(s, usar("INMU102E"));
    const x = ok(resolverAtaque(c, "Sala", "Ren", "esquiva"));
    expect(x.daño).toBe(20);
    expect(x.resumen).toContain("3 murciélagos no lo consiguen");
    expect([r.esquiva.potencial, s.bandada?.hay]).toEqual([0, 9]);
  });
  it("si los esquiva a todos no muerde ninguno, y siguen vivos", () => {
    const { c, s, r, lanzar } = combate();
    r.esquiva = { nivel: 2, potencial: 100 };
    lanzar(s, usar("INMU102E"));
    expect(ok(resolverAtaque(c, "Sala", "Ren", "esquiva", { forma: "4" })).resumen).toContain("ninguno muerde");
    expect([r.vida, s.bandada?.hay]).toEqual([1000, 10]);
    // Quedan seis intentos para otro.
    expect(resolverAtaque(c, "Sala", "Kai", "ninguna", { forma: "7" })).toHaveProperty("motivo");
    expect(ok(resolverAtaque(c, "Sala", "Kai", "ninguna", { forma: "6" })).daño).toBe(20);
  });
  it("el Bloqueo aguanta mordiscos hasta romperse", () => {
    const { c, s, r, lanzar } = combate();
    r.bloqueo = { nivel: 2, resistencia: 50 } as never;
    lanzar(s, usar("INMU102E"));
    expect(ok(resolverAtaque(c, "Sala", "Ren", "bloqueo")).daño).toBe(10);
    expect(s.bandada?.hay).toBe(9);
  });
  it("un golpe elimina a uno; fuera de Rango no llegan", () => {
    const { c, s, r, lanzar } = combate();
    lanzar(s, usar("INMU102E"));
    r.pos = { x: 25, y: 0 };
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna")).receptor).toBeNull();
    lanzar(r, tec("DOTO002R", "Doton", 30));
    expect(ok(resolverAtaque(c, "Ren", "murciélago de Sala", "ninguna")).resumen).toContain("quedan 9");
    expect([s.vida, s.bandada?.hay]).toEqual([1000, 9]);
  });
});

describe("Kyūketsu Kōmori", () => {
  it("el invocador se cura la mitad de lo que entra", () => {
    const { c, s, r, lanzar } = combate();
    s.vida = 500;
    r.escudo = 10;
    lanzar(s, usar("INMU203E"));
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna")).resumen).toContain("recupera 15 PV");
    expect([s.vida, r.vida]).toEqual([515, 970]);
  });
  it("si lo esquiva, no se cura", () => {
    const { c, s, r, lanzar } = combate();
    s.vida = 500;
    r.esquiva = { nivel: 5, potencial: 20 };
    lanzar(s, usar("INMU203E"));
    ok(resolverAtaque(c, "Sala", "Ren", "esquiva"));
    expect(s.vida).toBe(500);
  });
});

describe("Ninpō: Shuryō: cascabeles", () => {
  const pisa = () => {
    // Ren no ve la trampa: su Sigilo es menor.
    const k = combate({ sigilo: 1 });
    k.lanzar(k.s, usar("INGT103E"));
    expect(k.c.pendientes ?? []).toHaveLength(0);
    ok(fijarCentro(k.c, k.s, "10, 10"));
    expect(k.c.trampas).toMatchObject([{ x: 10, y: 10, radio: 2.5 }]);
    expect(ok(mover(k.c, "Ren", { punto: { x: 10, y: 9 }, segundos: 3 })).resumen).toContain("Saltan los gatos");
    return k;
  };
  it("al pisarlos muerden, inmovilizan y envenenan hasta soltarse", () => {
    const { c, s, r } = pisa();
    expect(c.trampas).toHaveLength(0);
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna")).daño).toBe(40);
    expect(motivoInmovilizado(r)).toBeTruthy();
    // CCK 80 − 10 = 70 contra su Fuerza, 20.
    expect(resistir(s, r, "control_fisico", true)).toMatchObject({ atacante: 70, defensor: 20, gana: "atacante" });
    cerrarTurno(c);
    expect(r.vida).toBe(956);
    expect(presaDeGatos(r)?.valor).toBe(80);
    r.atributos = { ...r.atributos, FUE: 80 };
    expect(atributosEnCombate(r).FUE).toBe(80);
    expect(resistir(s, r, "control_fisico", true).gana).toBe("defensor"); // «FUE ≥»
    liberar(r);
    cerrarTurno(c);
    expect([r.vida, r.efectos.length]).toEqual([956, 0]);
  });
  it("si Sala cae, los gatos lo sueltan", () => {
    const { c, s, r } = pisa();
    ok(resolverAtaque(c, "Sala", "Ren", "ninguna"));
    s.vida = 0;
    cerrarTurno(c);
    expect(motivoInmovilizado(r)).toBeNull();
  });
  it("quien los ve no entra; el propio bando no los hace saltar", () => {
    const { c, s, r, lanzar } = combate({ sigilo: 30 });
    lanzar(s, usar("INGT103E"));
    ok(fijarCentro(c, s, "10, 10"));
    ok(mover(c, "Sala", { punto: { x: 10, y: 10 }, segundos: 3 }));
    expect(c.trampas).toHaveLength(1);
    ok(mover(c, "Ren", { punto: { x: 10, y: 9 }, segundos: 3 }));
    expect(c.pendientes ?? []).toHaveLength(0);
    expect(r.pos!.y).toBeLessThan(7.5);
  });
});

describe("Magen: Jinrō", () => {
  it("quien no la resiste pierde Vida y Chakra", () => {
    const { c, s, r, lanzar } = combate();
    lanzar(s, usar("INLO203E"));
    expect(c.pendientes).toHaveLength(1);
    expect(caerEnIlusion(s, r, s.ultima)).toContain("40 de Chakra menos");
    expect([r.vida, r.chakra]).toEqual([920, 4960]);
  });
});

describe("Kuma Kutsemono: el oso fantasma", () => {
  const conOso = () => {
    const k = combate();
    k.lanzar(k.s, usar("INOS102E"));
    const oso = k.c.participantes.find((p) => p.invocacion?.fantasma)!;
    oso.pos = { x: 9, y: 0 };
    return { ...k, oso };
  };
  it("zarpazo con desgarro de 5 turnos o mordisco, con las acciones de Sala", () => {
    const { c, s, r, oso } = conOso();
    expect(c.pendientes ?? []).toHaveLength(0);
    expect([oso.vidaMax, oso.cuerpo.velocidad, oso.invocador]).toEqual([400, 19, "Sala"]);
    const antes = s.acciones ?? 0;
    ok(golpeDeInvocacion(c, "Oso Fantasma"));
    anotarDeclaracion(c, oso);
    expect(s.acciones).toBe(antes + 1);
    expect(ok(resolverAtaque(c, "Oso Fantasma", "Ren", "ninguna")).daño).toBe(40);
    expect(r.efectos).toMatchObject([{ nombre: "Daño por Turno", valor: 4, turnos: 5 }]);
    cerrarTurno(c);
    ok(golpeDeInvocacion(c, "Oso Fantasma", "mordisco"));
    anotarDeclaracion(c, oso);
    expect(ok(resolverAtaque(c, "Oso Fantasma", "Ren", "ninguna")).daño).toBe(80);
  });
  it("no le afectan Taijutsu ni armas sin chakra; el ninjutsu sí", () => {
    const { c, r, oso, lanzar } = conOso();
    lanzar(r, tec("TAIJ001R", "Taijutsu", 50));
    expect(ok(resolverAtaque(c, "Ren", "Oso Fantasma", "ninguna")).manta).toContain("fantasmal");
    lanzar(r, { ...tec("BUKI001R", "Bukijutsu", 50), arma: "empuñada" });
    ok(resolverAtaque(c, "Ren", "Oso Fantasma", "ninguna", { tecnica: "BUKI001R" }));
    expect(oso.vida).toBe(400);
    lanzar(r, tec("DOTO002R", "Doton", 50));
    ok(resolverAtaque(c, "Ren", "Oso Fantasma", "ninguna", { tecnica: "DOTO002R" }));
    expect(oso.vida).toBe(350);
  });
  it("sigue sin mantenimiento y se va a 0 de Vida", () => {
    const { c, s, oso } = conOso();
    const chakra = s.chakra;
    cerrarTurno(c);
    expect(s.chakra).toBe(chakra);
    expect(c.participantes).toContain(oso);
    oso.vida = 0;
    cerrarTurno(c);
    expect(c.participantes).not.toContain(oso);
  });
});
