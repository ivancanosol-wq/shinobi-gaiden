import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

import { ARMAS_FORJADAS, SIN_MOVERSE, armasForjadas, caerEnLaIlusion, empezarCombate, finDeTurno, motivoNoSeMueve, quitarIlusiones, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";
import { efectoDeLineaDeDaño } from "./lecturas.js";
import { leerCosteTecnica, usoDeTecnica } from "./pasivas.js";

// Salamandra, tortuga y mono (Ivan, 22-12-2026). CCK 80: MCCK 4; DES 30: MDES 2.
const cuerpo = { salud: 10, velocidad: 20, tenketsu: 10, sigilo: 10 };
const atr = { FUE: 20, DES: 30, CCK: 80, INT: 30 };
const doc = readFileSync(new URL("../../../docs/tecnicas-invocaciones.md", import.meta.url), "utf8");
/** La técnica tal como está en el documento, con mejoras escritas como en su tabla. */
function usar(id: string, mejoras: string[] = []): TecnicaLanzada {
  const texto = doc.slice(doc.indexOf(`· ${id})`)).split(/\n(?:- \*\*|\n)/)[0]!;
  const efecto = /\*\*Efecto:\*\* (.*)/.exec(texto)?.[1] ?? efectoDeLineaDeDaño(texto);
  const uso = usoDeTecnica({ datos: { naturaleza: "Yang", nivel: "Nivel 1", coste: leerCosteTecnica("10 de Chakra") } as never, efecto, tecnica: { id } }, mejoras.map((m, indice) => ({ indice, nombre: "", nivel: "CERO", coste: "", efecto: m })), "activar", atr);
  if ("motivo" in uso) throw new Error(uso.motivo);
  return { id, nombre: id, naturaleza: "Yang", nivel: 1, efectos: uso.efectos };
}
const tec = (id: string, naturaleza: string, daño: number, extra: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre: id, naturaleza, nivel: 0, efectos: [{ valor: daño, tipo: "de Daño" }], ...extra });
function combate() {
  const c = empezarCombate({ nombre: "Sala", atributos: atr, cuerpo }, [{ nombre: "Ren", atributos: { FUE: 90, DES: 90, CCK: 90, INT: 90 }, cuerpo }]);
  const s = c.participantes.find((p) => p.nombre === "Sala")!;
  const r = c.participantes.find((p) => p.nombre === "Ren")!;
  const pegar = (t: TecnicaLanzada, defensa: "ninguna" | "bloqueo" = "ninguna") => {
    registrarTecnica(s, t, { combate: c });
    const antes = r.vida;
    const res = resolverAtaque(c, "Sala", "Ren", defensa);
    expect(res).not.toHaveProperty("motivo");
    return antes - r.vida;
  };
  return { c, s, r, pegar };
}
const efecto = (p: { efectos: { nombre: string }[] }, nombre: string) => p.efectos.find((e) => e.nombre === nombre);

describe("salamandra", () => {
  it("Doku Mizumi: Daño y −Velocidad 2 turnos; Quemadura, 3", () => {
    const { r, pegar } = combate();
    expect(pegar(usar("INSA002R", ["+[MCCKx1] de Daño", "+1 turno de ralentización"]))).toBe(44);
    expect(efecto(r, "Reducción de Velocidad")).toMatchObject({ valor: 2, turnos: 3 });
    expect(efecto(r, "Reducción de Visión")).toBeUndefined();
    // Sanshoo No Kakurega: la Velocidad la pierde al salir de la ilusión (Ivan, 25-12-2026).
    const k = combate();
    const t = usar("INSA303E");
    registrarTecnica(k.s, t, { combate: k.c });
    caerEnLaIlusion(k.c, k.s, k.r, t);
    expect(efecto(k.r, "Reducción de Velocidad")).toBeUndefined();
    quitarIlusiones(k.r);
    expect(efecto(k.r, "Reducción de Velocidad")).toMatchObject({ valor: 2, turnos: 3 });
  });

  it("Yūdokuna Tatchi: a golpes y taijutsus; con «Veneno en armas», a las que cortan", () => {
    const { c, s, pegar } = combate();
    registrarTecnica(s, usar("INSA003R", ["+[MCCKx1] al daño de la técnica"]), { porTurno: 20, combate: c });
    expect(pegar(tec("TAIJ001R", "Taijutsu", 10))).toBe(34);
    expect(pegar(tec("BUKI001R", "Bukijutsu", 10, { clava: true }))).toBe(10);
    registrarTecnica(s, usar("INSA003R", ["Puede aplicarlo a armas cortantes"]), { porTurno: 20, combate: c });
    expect(pegar(tec("BUKI001R", "Bukijutsu", 10, { clava: true }))).toBe(30);
    expect(pegar(tec("BUKI001R", "Bukijutsu", 10))).toBe(10);
  });

  it("Doku Heiki: forja, suma Daño por arma, envenena y no deja moverse, pero sí atacar", () => {
    const { c, s, r, pegar } = combate();
    registrarTecnica(s, { ...usar("INSA202E"), golpes: 3 }, { combate: c });
    expect(armasForjadas(s)).toBe(3);
    expect(pegar(tec("BUKI002R", "Bukijutsu", 10, { forjadas: 2 }))).toBe(18);
    expect(armasForjadas(s)).toBe(1);
    expect(efecto(r, "Daño por Turno")).toMatchObject({ valor: 4, turnos: 3, veneno: true });
    expect(motivoNoSeMueve(r)).toContain("aunque sí atacar");
    finDeTurno(c);
    expect(motivoNoSeMueve(r)).not.toBeNull();
    finDeTurno(c);
    expect(motivoNoSeMueve(r)).toBeNull();
    pegar(tec("BUKI002R", "Bukijutsu", 10, { forjadas: 5 }));
    expect(efecto(s, ARMAS_FORJADAS)).toBeUndefined();
    expect(pegar(tec("BUKI002R", "Bukijutsu", 10, { forjadas: 1 }))).toBe(10);
  });

  it("Enjō Nōryoku: +[CCK/4] a la siguiente de veneno, una vez; las nubes ciegan siempre", () => {
    const { c, s, r, pegar } = combate();
    registrarTecnica(s, usar("INSA203E"), { combate: c });
    expect(pegar(tec("KATO001R", "Katon", 10))).toBe(10);
    expect(pegar(usar("INSA002R"))).toBe(60);
    expect(efecto(r, "Reducción de Visión")).toMatchObject({ valor: 10, turnos: 2 });
    expect(pegar(usar("INSA002R"))).toBe(40);
  });

  it("Enjō en armas y golpes: ciega con un 20 en 1d20, si hacen daño", () => {
    const { c, s, r, pegar } = combate();
    const dado = vi.spyOn(Math, "random");
    try {
      registrarTecnica(s, { ...usar("INSA202E"), golpes: 3 }, { combate: c });
      const lanzar = (cara: number, daño: number, bloqueo = 0) => {
        registrarTecnica(s, usar("INSA203E"), { combate: c });
        dado.mockReturnValue((cara - 1) / 20);
        if (bloqueo) r.bloqueo = { resistencia: bloqueo };
        return pegar(tec("BUKI002R", "Bukijutsu", daño, { forjadas: 1 }), bloqueo ? "bloqueo" : "ninguna");
      };
      expect(lanzar(19, 60)).toBe(84);
      expect(efecto(r, "Reducción de Visión")).toBeUndefined();
      expect(lanzar(20, 8, 200)).toBe(0);
      expect(efecto(r, "Reducción de Visión")).toBeUndefined();
      expect(lanzar(20, 0)).toBe(36); // 24 y el +50 % del mismo crítico
      expect(efecto(r, "Reducción de Visión")).toMatchObject({ valor: 10, turnos: 2 });
    } finally {
      dado.mockRestore();
    }
  });
});

describe("tortuga y mono", () => {
  it("Tsume: bono a los golpes; quita Velocidad (se renueva) y hace Sangrado", () => {
    const { c, s, r, pegar } = combate();
    registrarTecnica(s, usar("INTO002R", ["+[MCCKx1] de Daño", "La pérdida de Velocidad dura 2 turnos", "Los zarpazos causan sangrado de [MCCKx1] 2 turnos"]), { porTurno: 30, combate: c });
    const v = r.cuerpoActual.velocidad;
    expect(pegar(tec("TAIJ001R", "Taijutsu", 10))).toBe(34);
    pegar(tec("TAIJ002R", "Taijutsu", 10));
    expect(r.cuerpoActual.velocidad).toBe(v - 2);
    expect(efecto(r, "Reducción de Velocidad")).toMatchObject({ valor: 2, turnos: 3 });
    expect(r.efectos.filter((e) => e.nombre === "Sangrado")).toHaveLength(1);
    expect(pegar(tec("KATO001R", "Katon", 10))).toBe(10);
    finDeTurno(c); finDeTurno(c); finDeTurno(c);
    expect(r.cuerpoActual.velocidad).toBe(v);
    expect(efecto(r, "Sangrado")).toBeUndefined();
  });

  it("Kongōnyoi: a los golpes empuñados, no a los arrojados", () => {
    const { c, s, pegar } = combate();
    registrarTecnica(s, usar("INMO001R", ["+[MCCKx1] de Daño del bastón"]), { porTurno: 10, combate: c });
    expect(pegar(tec("BUKI001R", "Bukijutsu", 10))).toBe(34);
    expect(pegar(tec("BUKI002R", "Bukijutsu", 10))).toBe(10);
  });

  it("Kame Tsufu, un solo golpe; Kame Hasami, no deja moverse", () => {
    const { r, pegar } = combate();
    expect(pegar(usar("INTO202E"))).toBe(200);
    expect(motivoNoSeMueve(r)).toBeNull();
    expect(pegar(usar("INTO203E"))).toBe(40);
    expect(efecto(r, SIN_MOVERSE)).toMatchObject({ turnos: 2 });
  });

  it("Hadae: inmune a cortes y clavadas; el resto, −25 % (−30 % con la mejora) y menos lo contundente", () => {
    const { c, s } = combate();
    const da = (t: TecnicaLanzada) => {
      const r = c.participantes.find((p) => p.nombre === "Ren")!;
      registrarTecnica(r, t, { combate: c });
      const antes = s.vida;
      resolverAtaque(c, "Ren", "Sala", "ninguna");
      return antes - s.vida;
    };
    registrarTecnica(s, usar("INTO003R"), { porTurno: 25, combate: c });
    expect(da({ ...tec("BUKI001R", "Bukijutsu", 40), efectos: [{ valor: 40, tipo: "de Daño" }, { valor: 5, tipo: "de Sangrado" }] })).toBe(0);
    expect(efecto(s, "Sangrado")).toBeUndefined();
    expect(da(tec("KATO001R", "Katon", 40))).toBe(30);
    registrarTecnica(s, usar("INTO003R", ["+[MCCKx1] de Resistencia", "−30%/−40% de Daño", "También reduce el daño contundente en −[MCCKx1]"]), { porTurno: 25, combate: c });
    expect(da(tec("KATO002R", "Katon", 40))).toBe(28);
    expect(da(tec("TAIJ001R", "Taijutsu", 40))).toBe(24);
  });

  it("línea «Daño:»: lee las simples y deja las compuestas", () => {
    expect(efectoDeLineaDeDaño("  - **Daño:** [CCKx1]")).toBe("[CCKx1] de Daño");
    expect(efectoDeLineaDeDaño("  - **Daño:** [CCK/2] por mordisco + veneno [MCCKx1] por turno.")).toBe("[CCK/2] de Daño - [MCCKx1] de veneno por turno");
    expect(efectoDeLineaDeDaño("  - **Daño:** mordisco [MCCKx1] + veneno [MCCKx1] por turno.")).toBe("");
    expect(efectoDeLineaDeDaño("  - **Potencia:** [MINTx1] · **Daño:** [MCCKx1] por turno · **Reducción:** [MDESx1]")).toBe("");
  });
});
