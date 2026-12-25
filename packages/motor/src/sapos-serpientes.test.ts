import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

import {
  APLASTADO, PARALIZADO, PARO, aplicarCuracion, aplicarSecuelas, desactivarMantenida, empezarCombate, estaInconsciente, fijarCentro, motivoCargando, motivoInmovilizado, motivoNoSeMueve,
  registrarTecnica, resolverAtaque, secuelasDelCombate, textoSecuelas, tratarSecuelas, type TecnicaLanzada,
} from "./combate.js";
import { formaDe } from "./alcances.js";
import { efectoDeLineaDeDaño } from "./lecturas.js";
import { efectoDeVariante, leerCosteTecnica, usoDeTecnica } from "./pasivas.js";
import { anotarDeclaracion, cerrarTurno, faltaPorResolver, panelCombate } from "./turnos.js";
import { costePorUnidad, turnoPorUnidad } from "./unidades.js";

// Sin críticos: el dado siempre saca 1.
vi.spyOn(Math, "random").mockReturnValue(0);

// CCK 80: MCCK 4.
const cuerpo = { salud: 10, velocidad: 20, tenketsu: 10, sigilo: 10 };
const atr = { FUE: 20, DES: 30, CCK: 80, INT: 30 };
const fuerte = { FUE: 90, DES: 90, CCK: 90, INT: 90 };
const doc = readFileSync(new URL("../../../docs/tecnicas-invocaciones.md", import.meta.url), "utf8");
const textoDe = (id: string) => doc.slice(doc.indexOf(`· ${id})`)).split(/\n(?:- \*\*|\n)/)[0]!;
function usar(id: string, extra: Partial<TecnicaLanzada> = {}, variante?: string): TecnicaLanzada {
  let efecto = efectoDeLineaDeDaño(textoDe(id));
  if (variante) efecto = efectoDeVariante(efecto, variante) as string;
  const uso = usoDeTecnica({ datos: { naturaleza: "Yang", nivel: "Nivel 1", coste: leerCosteTecnica("10 de Chakra") } as never, efecto, tecnica: { id } }, [], "activar", atr);
  if ("motivo" in uso) throw new Error(uso.motivo);
  return { ...formaDe(id), id, nombre: id, naturaleza: "Yang", nivel: 1, efectos: uso.efectos, ...extra };
}
const tec = (id: string, naturaleza: string, valor: number, tipo = "de Daño"): TecnicaLanzada => ({ id, nombre: id, naturaleza, nivel: 0, efectos: [{ valor, tipo }] });
function combate(pjEsSala = true) {
  const sala = { nombre: "Sala", atributos: atr, cuerpo };
  const ren = { nombre: "Ren", atributos: fuerte, cuerpo };
  const c = pjEsSala ? empezarCombate(sala, [ren]) : empezarCombate(ren, [sala]);
  const s = c.participantes.find((p) => p.nombre === "Sala")!;
  const r = c.participantes.find((p) => p.nombre === "Ren")!;
  const lanzar = (p: typeof s, t: TecnicaLanzada) => {
    const notas = registrarTecnica(p, t, { combate: c });
    anotarDeclaracion(c, p, { reaccion: false });
    return notas;
  };
  return { c, s, r, lanzar };
}
const ok = <T extends object>(r: T | { motivo: string }): T => {
  expect(r).not.toHaveProperty("motivo");
  return r as T;
};
const tiene = (p: { efectos: { nombre: string }[] }, n: string) => p.efectos.some((e) => e.nombre === n);

describe("Yatai Kuzushi: el sapo que cae", () => {
  it("80 de Daño y 2 turnos enteros sin moverse ni actuar", () => {
    const { c, s, r, lanzar } = combate();
    lanzar(s, usar("INGA103E"));
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna"))).toMatchObject({ daño: 80, resumen: expect.stringContaining("160 de daño") });
    cerrarTurno(c);
    expect(motivoInmovilizado(r)).toContain("sapo");
    expect(motivoNoSeMueve(r)).toContain("sapo");
    cerrarTurno(c);
    expect(tiene(r, APLASTADO)).toBe(true);
    cerrarTurno(c);
    expect(motivoInmovilizado(r)).toBeNull();
  });
  it("si se bloquea entero, no lo atrapa", () => {
    const { c, s, r, lanzar } = combate();
    registrarTecnica(r, tec("DEFE002R", "Taijutsu", 180, "de Resistencia"), { porTurno: 15, combate: c });
    lanzar(s, usar("INGA103E"));
    ok(resolverAtaque(c, "Sala", "Ren", "bloqueo"));
    expect(tiene(r, APLASTADO)).toBe(false);
  });
  it("con [MCCKx40] de daño al sapo, queda libre", () => {
    const { c, s, r, lanzar } = combate();
    lanzar(s, usar("INGA103E"));
    ok(resolverAtaque(c, "Sala", "Ren", "ninguna"));
    c.participantes.push({ ...empezarCombate({ nombre: "Aki", atributos: fuerte, cuerpo }, [{ nombre: "x", atributos: atr, cuerpo }]).participantes[0]!, esPJ: false });
    const aki = c.participantes[2]!;
    lanzar(aki, tec("KATO001R", "Katon", 100));
    expect(ok(resolverAtaque(c, "Aki", "sapo de Sala", "ninguna")).resumen).toContain("le quedan 60");
    expect(resolverAtaque(c, "Aki", "sapo de Sala", "ninguna")).toHaveProperty("motivo");
    lanzar(aki, tec("KATO002R", "Katon", 60));
    const vida = r.vida;
    expect(ok(resolverAtaque(c, "Aki", "sapo de Sala", "ninguna", { tecnica: "KATO002R" })).resumen).toContain("queda libre");
    expect(r.vida).toBe(vida);
    expect(motivoInmovilizado(r)).toBeNull();
  });
});

describe("Tsuba Haki: bolas de saliva", () => {
  it("cada bola cae donde se diga y pilla a quien esté a 5 m", () => {
    const { c, s, r, lanzar } = combate();
    expect(costePorUnidad("30 de Chakra por proyectil")).toBe(30);
    s.pos = { x: 0, y: 0 };
    r.pos = { x: 0, y: 10 };
    lanzar(s, usar("INGA201E", { golpes: 3 }));
    ok(fijarCentro(c, s, "Ren; 0, 13; 0, 30"));
    expect(panelCombate(c).mapa?.areas ?? []).toHaveLength(0); // sin escenario no hay mapa
    const vida = r.vida;
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna")).daño).toBe(40);
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna")).daño).toBe(40);
    expect(resolverAtaque(c, "Sala", "Ren", "ninguna")).toEqual({ motivo: expect.stringContaining("solo le llegan 2") });
    expect(vida - r.vida).toBe(80);
    expect(fijarCentro(c, s, "Ren; Ren; Ren; Ren")).toHaveProperty("motivo");
  });
  it("sin separar, todas al mismo sitio; la mejora de Daño va en una", () => {
    const { c, s, r, lanzar } = combate();
    s.pos = { x: 0, y: 0 };
    r.pos = { x: 0, y: 10 };
    const t = usar("INGA201E", { golpes: 2, mejoraDaño: 4 });
    t.efectos.find((e) => e.tipo === "de Daño")!.valor! += 4;
    lanzar(s, t);
    ok(fijarCentro(c, s, "Ren"));
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna")).daño).toBe(44);
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna")).daño).toBe(40);
    expect(resolverAtaque(c, "Sala", "Ren", "ninguna")).toHaveProperty("motivo");
  });
});

describe("Sanhebi: embestida o mordisco", () => {
  const contra = (variante: string, id: string, naturaleza: string, resistencia: number) => {
    const { c, s, r, lanzar } = combate();
    lanzar(s, usar("INSE101E", {}, variante));
    registrarTecnica(r, tec(id, naturaleza, resistencia, "de Resistencia"), { combate: c });
    return ok(resolverAtaque(c, "Sala", "Ren", "choque")).daño;
  };
  it("un muro le aguanta la mitad; una barrera de chakra o de viento, nada", () => {
    expect(contra("Embestida", "DOTO001R", "Doton", 100)).toBe(30);
    expect(contra("Embestida", "DOTO001R", "Doton", 160)).toBe(0);
    expect(contra("Embestida", "MIRO002R", "Ninjutsu", 160)).toBe(80);
    expect(contra("Embestida", "FUUT009R", "Fuuton", 160)).toBe(80);
  });
  it("el mordisco es un golpe normal de 40", () => {
    expect(contra("Mordisco", "DOTO001R", "Doton", 30)).toBe(10);
    expect(contra("Mordisco", "MIRO002R", "Ninjutsu", 40)).toBe(0);
  });
  it("el Bloqueo es físico: aguanta la mitad", () => {
    const { c, s, r, lanzar } = combate();
    registrarTecnica(r, tec("DEFE002R", "Taijutsu", 180, "de Resistencia"), { porTurno: 15, combate: c });
    lanzar(s, usar("INSE101E", {}, "Embestida"));
    expect(ok(resolverAtaque(c, "Sala", "Ren", "bloqueo")).daño).toBe(0);
    expect(r.bloqueo?.resistencia).toBe(20);
  });
});

describe("Doku Outsu: el veneno al corazón", () => {
  /** Ren sangra, Sala carga y dispara el turno siguiente. */
  function herido(sangra = true, renEsPJ = false) {
    const k = combate(!renEsPJ);
    if (sangra) k.r.efectos.push({ nombre: "Sangrado", valor: 5, nivel: "básico", turnos: null });
    k.lanzar(k.s, usar("INSE202E"));
    cerrarTurno(k.c);
    ok(resolverAtaque(k.c, "Sala", "Ren", "ninguna"));
    return k;
  }
  it("un turno cargando, sin jutsus nuevos, y el siguiente dispara 80", () => {
    const { c, s, r, lanzar } = combate();
    lanzar(s, usar("INSE202E"));
    expect(c.pendientes ?? []).toHaveLength(0);
    expect(motivoCargando(s, "KATO001R", "Katon")).toContain("acumulando");
    expect(motivoCargando(s, "TAIJ001R", "Taijutsu")).toBeNull();
    expect(motivoCargando(s, "DEFE002R", "Defensivo")).toBeNull();
    expect(cerrarTurno(c).avisos.join(" ")).toContain("dispara el veneno");
    expect(motivoCargando(s, "KATO001R", "Katon")).toBeNull();
    expect(c.pendientes).toHaveLength(1);
    const acciones = s.acciones ?? 0;
    expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna")).daño).toBe(80);
    expect(s.acciones ?? 0).toBe(acciones);
    expect(tiene(r, PARO)).toBe(false); // no sangraba
    expect(cerrarTurno(c).avisos.join(" ")).not.toContain("dispara");
  });
  it("si al dispararlo no puede actuar, pierde el veneno; una Inmovilización sola no se lo quita (Ivan, 25-12-2026)", () => {
    const { c, s, lanzar } = combate();
    lanzar(s, usar("INSE202E"));
    s.cuerpoActual.velocidad = 0;
    s.efectos.push({ nombre: "Parálisis", valor: 99, nivel: null, turnos: null });
    expect(cerrarTurno(c).avisos.join(" ")).toContain("pierde el veneno");
    expect(c.pendientes).toHaveLength(0);
    const b = combate();
    b.lanzar(b.s, usar("INSE202E"));
    b.s.efectos.push({ nombre: "Inmovilización", valor: 5, nivel: null, turnos: null });
    expect(cerrarTurno(b.c).avisos.join(" ")).toContain("dispara el veneno");
  });
  it("si ya sangraba: paralizado el turno siguiente y muerto al acabar el tercero", () => {
    const { c, r } = herido();
    cerrarTurno(c);
    expect(motivoInmovilizado(r)).toContain("paralizado");
    cerrarTurno(c);
    expect(motivoInmovilizado(r)).toBeNull();
    cerrarTurno(c);
    expect(estaInconsciente(r)).toBe(false);
    expect(cerrarTurno(c)).toMatchObject({ muertePJ: false, fin: expect.stringContaining("rivales") });
    expect(r.vida).toBe(0);
  });
  it("también mata al PJ", () => {
    const { c } = herido(true, true);
    for (let i = 0; i < 3; i++) expect(cerrarTurno(c).muertePJ).toBe(false);
    expect(cerrarTurno(c).muertePJ).toBe(true);
  });
  it("una técnica sanadora lo corta", () => {
    const { c, r } = herido();
    expect(aplicarCuracion(r, [{ valor: 5, tipo: "de Curación" }]).curadas).toContain("veneno de Doku Outsu");
    expect(tiene(r, PARALIZADO) || tiene(r, PARO)).toBe(false);
    for (let i = 0; i < 5; i++) cerrarTurno(c);
    expect(r.vida).toBeGreaterThan(0);
  });
  it("sigue tras el combate: el vendaje no lo cura, el hospital sí", () => {
    const { r } = herido();
    const sec = secuelasDelCombate(r)!;
    expect(textoSecuelas(sec)).toContain("camino del corazón");
    expect(tratarSecuelas(sec, "vendaje").quedan?.paro).toBeDefined();
    expect(tratarSecuelas(sec, "hospital").quedan).toBeNull();
    const otro = combate().r;
    aplicarSecuelas(otro, sec);
    expect(tiene(otro, PARO)).toBe(true);
  });
});

describe("Sen'Eijashu: serpientes de las muñecas", () => {
  it("cada mordisco, 40; el veneno se renueva", () => {
    const { c, s, r, lanzar } = combate();
    expect(turnoPorUnidad("45 de Chakra y 10 por turno y por serpiente")).toBe(true);
    lanzar(s, usar("INSE303E", { golpes: 3 }));
    for (let i = 0; i < 3; i++) expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna")).daño).toBe(40);
    expect(resolverAtaque(c, "Sala", "Ren", "ninguna")).toHaveProperty("motivo");
    expect(r.efectos.filter((e) => e.nombre === "Daño por Turno")).toMatchObject([{ valor: 4, turnos: 3, veneno: true }]);
  });
  describe("mantenidas (Ivan, 22-12-2026): muerden cada turno", () => {
    function mantener() {
      const k = combate();
      registrarTecnica(k.s, usar("INSE303E", { golpes: 3 }), { porTurno: 30, combate: k.c });
      anotarDeclaracion(k.c, k.s);
      for (let i = 0; i < 3; i++) ok(resolverAtaque(k.c, "Sala", "Ren", "ninguna"));
      return k;
    }
    it("vuelven a morder las tres, sin acción, cobrando 30 por turno", () => {
      const { c, s } = mantener();
      for (let turno = 0; turno < 2; turno++) {
        const chakra = s.chakra;
        expect(cerrarTurno(c).avisos.join(" ")).toContain("vuelven a morder");
        expect(s.chakra).toBe(chakra - 30);
        expect(c.pendientes).toHaveLength(1);
        expect(faltaPorResolver(c)).toContain("INSE303E");
        for (let i = 0; i < 3; i++) expect(ok(resolverAtaque(c, "Sala", "Ren", "ninguna")).daño).toBe(40);
        expect(resolverAtaque(c, "Sala", "Ren", "ninguna")).toHaveProperty("motivo");
        expect(s.acciones ?? 0).toBe(0);
        expect(faltaPorResolver(c)).toBeNull();
      }
    });
    it("no muerden si las desactiva o no puede pagarlas", () => {
      const a = mantener();
      desactivarMantenida(a.s, "INSE303E");
      cerrarTurno(a.c);
      expect(a.c.pendientes).toHaveLength(0);
      const b = mantener();
      b.s.chakra = 29;
      cerrarTurno(b.c);
      expect(b.c.pendientes).toHaveLength(0);
      expect(b.s.serpientes).toBeUndefined();
    });
    it("sin poder actuar, ese turno no; después siguen. Inmovilizado, sí (Ivan, 25-12-2026)", () => {
      const { c, s } = mantener();
      const v = s.cuerpoActual.velocidad;
      s.cuerpoActual.velocidad = 0;
      s.efectos.push({ nombre: "Parálisis", valor: 99, nivel: null, turnos: null });
      cerrarTurno(c);
      expect(c.pendientes).toHaveLength(0);
      s.cuerpoActual.velocidad = v;
      s.efectos = [{ nombre: "Inmovilización", valor: 5, nivel: null, turnos: null }];
      cerrarTurno(c);
      expect(c.pendientes).toHaveLength(1);
    });
  });
  it("en un choque valen la mitad", () => {
    const { c, s, r, lanzar } = combate();
    lanzar(s, usar("INSE303E", { golpes: 3 }));
    registrarTecnica(r, { ...tec("KATO001R", "Katon", 15), choque: { daño: 0 } }, { combate: c });
    expect(ok(resolverAtaque(c, "Sala", "Ren", "choque")).daño).toBe(5);
  });
});
