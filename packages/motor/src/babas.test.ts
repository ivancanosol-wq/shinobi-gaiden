import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

import {
  ILUSION, SERPIENTE_YAMATA, aplicarCuracion, caerEnIlusion, cambiarRespiracion, empezarCombate, estaInconsciente, fijarCentro, limpiarBaba,
  registrarTecnica, resolverAtaque, salirDeIlusion, type Participante, type TecnicaLanzada,
} from "./combate.js";
import { conAlcance, formaDe } from "./alcances.js";
import { efectoDeLineaDeDaño } from "./lecturas.js";
import { leerCosteTecnica, usoDeTecnica } from "./pasivas.js";
import { anotarDeclaracion, cerrarTurno, faltaPorResolver, panelCombate } from "./turnos.js";

// Sin críticos: el dado siempre saca 1.
vi.spyOn(Math, "random").mockReturnValue(0);

// CCK 80: MCCK 4. MDES de 30: 2.
const cuerpo = { salud: 10, velocidad: 20, tenketsu: 10, sigilo: 10 };
const atr = { FUE: 20, DES: 30, CCK: 80, INT: 30 };
const doc = readFileSync(new URL("../../../docs/tecnicas-invocaciones.md", import.meta.url), "utf8");
const textoDe = (id: string) => doc.slice(doc.indexOf(`· ${id})`)).split(/\n(?:- \*\*|\n)/)[0]!;
function usar(id: string, extra: Partial<TecnicaLanzada> = {}): TecnicaLanzada {
  const uso = usoDeTecnica({ datos: { naturaleza: "Yang", nivel: "Nivel 1", coste: leerCosteTecnica("10 de Chakra") } as never, efecto: efectoDeLineaDeDaño(textoDe(id)), tecnica: { id } }, [], "activar", atr);
  if ("motivo" in uso) throw new Error(uso.motivo);
  return { ...formaDe(id), id, nombre: id, naturaleza: "Yang", nivel: 1, efectos: uso.efectos, ...extra };
}
const tec = (id: string, naturaleza: string, valor: number, tipo = "de Daño"): TecnicaLanzada => ({ id, nombre: id, naturaleza, nivel: 0, efectos: [{ valor, tipo }] });

/** Sala (la de las técnicas) contra Ren y Kai, a 10 m de ella. */
function combate(pjEsSala = true) {
  const f = (nombre: string) => ({ nombre, atributos: atr, cuerpo });
  const c = pjEsSala ? empezarCombate(f("Sala"), [f("Ren"), f("Kai")]) : empezarCombate(f("Ren"), [f("Sala"), f("Kai")]);
  const de = (n: string) => c.participantes.find((p) => p.nombre === n)!;
  const [s, r, k] = [de("Sala"), de("Ren"), de("Kai")];
  c.mapa = { elementos: [] } as never;
  s.pos = { x: 0, y: 0 };
  r.pos = { x: 10, y: 0 };
  k.pos = { x: 0, y: 10 };
  for (const p of [s, r, k]) p.chakra = p.chakraMax = 5000;
  const lanzar = (p: Participante, t: TecnicaLanzada, porTurno?: number) => {
    const notas = registrarTecnica(p, t, { combate: c, ...(porTurno ? { porTurno } : {}) });
    anotarDeclaracion(c, p);
    return notas;
  };
  return { c, s, r, k, lanzar };
}
const ok = <T extends object>(x: T | { motivo: string }): T => {
  if ("motivo" in x) throw new Error(x.motivo as string);
  return x as T;
};
const porTurno = (p: Participante) => p.efectos.filter((e) => e.nombre === "Daño por Turno");

describe("rangos", () => {
  it("todas dicen a qué distancia llegan, también en su texto", () => {
    for (const [id, rango] of [["INSE201E", 15], ["INSE203E", 18], ["INBA102E", 40], ["INBA201E", 20], ["INBA202E", 30], ["INBA203E", 20], ["INBA301E", 30]] as const) {
      expect(usar(id).efectos, id).toContainEqual({ valor: rango, tipo: "de Rango" });
      expect(doc.split("\n").find((l) => l.includes(`· ${id})`)), id).toMatch(new RegExp(`\\b${rango} m`));
    }
    expect(conAlcance).toBeDefined();
  });
});

describe("Hachi Hebi: ocho serpientes", () => {
  it("reparte: las que van al mismo son un solo golpe", () => {
    const { c, s, r, k, lanzar } = combate();
    lanzar(s, usar("INSE201E"), 45);
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna", { tecnica: "INSE201E", forma: "3" })).daño).toBe(12);
    expect(resolverAtaque(c, "Sala", "Kai", "ninguna", { forma: "6" })).toHaveProperty("motivo");
    expect(ok(resolverAtaque(c, "Sala", "Kai", "ninguna")).daño).toBe(20); // las 5 que quedan
    expect(resolverAtaque(c, "Sala", "Ren", "ninguna")).toHaveProperty("motivo");
    expect(porTurno(r)).toMatchObject([{ valor: 4, turnos: 3, veneno: true }]);
    expect(porTurno(k)).toHaveLength(1);
    cerrarTurno(c);
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna")).daño).toBe(32);
    expect(porTurno(r)).toHaveLength(1);
  });
  it("las mejoras de Daño, solo en el primer golpe", () => {
    const { c, s, lanzar } = combate();
    const t = usar("INSE201E", { dañoBase: 4, mejoraDaño: 8 });
    t.efectos.find((e) => e.tipo === "de Daño")!.valor = 12;
    lanzar(s, t, 45);
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna", { forma: "4" })).daño).toBe(24);
    expect(ok(resolverAtaque(c, "Sala", "Kai", "ninguna", { forma: "4" })).daño).toBe(16);
  });
  it("en un choque valen la mitad y, si pierden, no vuelven", () => {
    const { c, s, r, lanzar } = combate();
    lanzar(s, usar("INSE201E"), 45);
    registrarTecnica(r, tec("DOTO002R", "Doton", 30), { combate: c });
    const x = ok(resolverAtaque(c, "Sala", "Ren", "choque", { forma: "5" }));
    expect(x).toMatchObject({ daño: 20, receptor: "Sala" });
    expect(x.resumen).toContain("le quedan 3");
    cerrarTurno(c);
    expect(resolverAtaque(c, "Sala", "Kai", "ninguna", { forma: "4" })).toHaveProperty("motivo");
    expect(ok(resolverAtaque(c, "Sala", "Kai", "ninguna")).daño).toBe(12);
  });
  it("atacar a una acaba con ella", () => {
    const { c, s, r, lanzar } = combate();
    lanzar(s, usar("INSE201E"), 45);
    ok(resolverAtaque(c, "Sala", "Ren", "ninguna"));
    lanzar(r, tec("DOTO002R", "Doton", 30));
    expect(ok(resolverAtaque(c, "Ren", "serpiente de Sala", "ninguna")).resumen).toContain("le quedan 7");
    expect(s.vida).toBe(s.vidaMax);
  });
});

describe("Yamata: ocho cabezas y Vida compartida", () => {
  it("una vez a cada rival cada turno; el veneno empieza el turno siguiente y dura 3", () => {
    const { c, s, r, k, lanzar } = combate();
    lanzar(s, usar("INSE203E"), 50);
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna")).daño).toBe(80);
    expect(resolverAtaque(c, "Sala", "Ren", "ninguna")).toHaveProperty("motivo");
    ok(resolverAtaque(c, "Sala", "Kai", "ninguna", { tecnica: "INSE203E", forma: "embestida" }));
    expect(porTurno(k)).toHaveLength(0);
    const vida = r.vida;
    cerrarTurno(c);
    expect(r.vida).toBe(vida);
    s.mantenidas = [];
    for (const n of [4, 8, 12, 12]) {
      c.pendientes = [];
      cerrarTurno(c);
      expect(vida - r.vida).toBe(n);
    }
  });
  it("mordido cada turno, el veneno no se queda esperando", () => {
    const { c, s, r, lanzar } = combate();
    r.vida = r.vidaMax = 5000;
    lanzar(s, usar("INSE203E"), 50);
    ok(resolverAtaque(c, "Sala", "Ren", "ninguna"));
    cerrarTurno(c);
    ok(resolverAtaque(c, "Sala", "Ren", "ninguna"));
    const vida = r.vida;
    cerrarTurno(c);
    expect(vida - r.vida).toBe(4);
  });
  it("la serpiente recibe la mitad y, al morir, se deshace", () => {
    const { c, s, r, lanzar } = combate();
    lanzar(s, usar("INSE203E"), 50);
    ok(resolverAtaque(c, "Sala", "Ren", "ninguna"));
    const serpiente = s.efectos.find((e) => e.nombre === SERPIENTE_YAMATA)!;
    expect(serpiente.valor).toBe(240);
    s.vida = s.vidaMax = 1000;
    lanzar(r, tec("DOTO002R", "Doton", 100));
    ok(resolverAtaque(c, "Ren", "Sala", "ninguna"));
    expect([s.vida, serpiente.valor]).toEqual([950, 190]);
    lanzar(r, tec("DOTO003R", "Doton", 500));
    expect(ok(resolverAtaque(c, "Ren", "Sala", "ninguna", { tecnica: "DOTO003R" })).manta).toContain("muere");
    expect(s.vida).toBe(640);
    expect(s.mantenidas).toHaveLength(0);
    cerrarTurno(c);
    expect(c.pendientes).toHaveLength(0);
  });
});

describe("Iryo Kage Bushin: clones que corroen", () => {
  it("el que toca hace 80 y se deshace; el esquivado sigue el turno siguiente", () => {
    const { c, s, r, lanzar } = combate();
    lanzar(s, usar("INBA102E", { golpes: 2 }));
    r.esquiva = { nivel: 5, potencial: 20 };
    expect(ok(resolverAtaque(c, "Sala", "Ren", "esquiva")).receptor).toBeNull();
    expect(s.clones?.cantidad).toBe(2);
    expect(ok(resolverAtaque(c, "Sala", "Kai", "ninguna")).daño).toBe(80);
    expect(s.clones?.cantidad).toBe(1);
    expect(resolverAtaque(c, "Sala", "Kai", "ninguna")).toHaveProperty("motivo"); // uno por clon y turno
    expect(cerrarTurno(c).avisos.join(" ")).toContain("1 clon de");
    // El jugador no está obligado a mandarlo.
    expect(faltaPorResolver(c)).toBeNull();
    lanzar(s, tec("DOTO002R", "Doton", 10));
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna")).daño).toBe(10);
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna", { tecnica: "INBA102E" })).daño).toBe(80);
    expect(s.clones).toBeUndefined();
  });
  it("quien lo destruye de cerca también se quema", () => {
    const { c, s, r, lanzar } = combate();
    lanzar(s, usar("INBA102E", { golpes: 2 }));
    const vida = r.vida;
    lanzar(r, tec("TAIJ001R", "Taijutsu", 10));
    expect(ok(resolverAtaque(c, "Ren", "clon de Sala", "ninguna")).resumen).toContain("corrosiva");
    expect(vida - r.vida).toBe(80);
    expect(s.clones?.cantidad).toBe(1);
  });
});

describe("Sansei Ame: baba inflamable", () => {
  it("un Katon la enciende: 40 a todos los de dentro, una sola vez", () => {
    const { c, s, r, k, lanzar } = combate();
    k.pos = { x: 12, y: 5 };
    lanzar(s, usar("INBA201E"));
    expect(c.pendientes ?? []).toHaveLength(0);
    ok(fijarCentro(c, s, "10, 0"));
    expect(panelCombate(c).mapa?.areas).toContainEqual(expect.objectContaining({ x: 10, y: 0, radio: 20 }));
    s.pos = { x: -30, y: 0 };
    lanzar(s, tec("KATO002R", "Katon", 10));
    const antes = [r.vida, k.vida, s.vida];
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna")).resumen).toContain("enciende la nube");
    expect([antes[0]! - r.vida, antes[1]! - k.vida, antes[2]! - s.vida]).toEqual([50, 40, 0]);
    expect(c.babas).toHaveLength(0);
  });
  it("otro elemento no; 3 turnos de lluvia y 2 de charcos", () => {
    const { c, s, lanzar } = combate();
    lanzar(s, usar("INBA201E"));
    lanzar(s, tec("DOTO002R", "Doton", 10));
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna")).resumen).not.toContain("enciende");
    const quedan = Array.from({ length: 5 }, () => (cerrarTurno(c), c.babas!.length));
    expect(quedan).toEqual([1, 1, 1, 1, 0]);
  });
});

describe("Jūyōna Kenshutsu: gas tóxico", () => {
  it("envenena a quien respira dentro hasta curarlo; con el 20 % de Vida, inconsciente", () => {
    const { c, s, r, k, lanzar } = combate();
    s.pos = { x: -20, y: 0 };
    r.vida = r.vidaMax = 100;
    cambiarRespiracion(k, true);
    lanzar(s, usar("INBA202E"));
    ok(fijarCentro(c, s, "5, 0"));
    cerrarTurno(c);
    expect(r.vida).toBe(96);
    expect(k.vida).toBe(k.vidaMax);
    // La nube tiene 3 m de alto: subido a un árbol no la respira.
    cambiarRespiracion(k, false);
    k.pos = { ...k.pos!, z: 5 };
    cerrarTurno(c);
    expect(porTurno(k)).toHaveLength(0);
    r.vida = 96;
    r.pos = { x: 200, y: 0 };
    for (let i = 0; i < 5; i++) cerrarTurno(c);
    expect(r.vida).toBe(76); // sigue fuera de la nube
    r.vida = 20;
    expect(estaInconsciente(r)).toBe(true);
    expect(aplicarCuracion(r, [{ valor: 5, tipo: "de Curación" }]).curadas).toContain("toxina de la babosa");
    expect(estaInconsciente(r)).toBe(false);
  });
});

describe("Fushoku-Sei Suraimu: baba corrosiva", () => {
  it("40 al impactar y otros 40 el turno siguiente", () => {
    const { c, s, r, lanzar } = combate();
    lanzar(s, usar("INBA203E"));
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna")).daño).toBe(40);
    const vida = r.vida;
    const pierde = Array.from({ length: 3 }, () => (cerrarTurno(c), vida - r.vida));
    expect(pierde).toEqual([0, 40, 40]);
  });
  it("se limpia con un Suiton de ese turno, no sin nada", () => {
    const { c, s, r, lanzar } = combate();
    lanzar(s, usar("INBA203E"));
    ok(resolverAtaque(c, "Sala", "Ren", "ninguna"));
    cerrarTurno(c);
    const vida = r.vida;
    expect(limpiarBaba(c, r)).toHaveProperty("motivo");
    registrarTecnica(r, tec("SUIT001R", "Suiton", 10), { combate: c });
    ok(limpiarBaba(c, r));
    cerrarTurno(c);
    expect(r.vida).toBe(vida);
  });
});

describe("Mugon No Namekuji: ilusión", () => {
  const ilusion = () => {
    const k = combate();
    k.lanzar(k.s, usar("INBA301E"), 55);
    expect(k.c.pendientes).toHaveLength(1);
    caerEnIlusion(k.s, k.r, k.s.ultima);
    k.c.pendientes = [];
    return k;
  };
  it("4 por turno mientras siga; al liberarse, −Velocidad 2 turnos", () => {
    const { c, r } = ilusion();
    const vida = r.vida;
    cerrarTurno(c);
    cerrarTurno(c);
    expect(vida - r.vida).toBe(8);
    const v = r.cuerpoActual.velocidad;
    const resta = r.efectos.find((e) => e.nombre === ILUSION)!.alSalir!;
    expect(resta).toBeGreaterThan(0);
    expect(salirDeIlusion(r)).toContain("2 turnos");
    const vel = [r.cuerpoActual.velocidad, ...Array.from({ length: 3 }, () => (cerrarTurno(c), r.cuerpoActual.velocidad))];
    expect(vel).toEqual([v - resta, v - resta, v - resta, v]);
    expect(vida - r.vida).toBe(8);
  });
  it("si deja de mantenerla, también sale", () => {
    const { c, s, r } = ilusion();
    const v = r.cuerpoActual.velocidad;
    s.mantenidas = [];
    cerrarTurno(c);
    expect(r.efectos.some((e) => e.nombre === ILUSION)).toBe(false);
    expect(r.cuerpoActual.velocidad).toBeLessThan(v);
    cerrarTurno(c);
    cerrarTurno(c);
    expect(r.cuerpoActual.velocidad).toBe(v);
  });
});
