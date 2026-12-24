import { describe, expect, it } from "vitest";
import {
  CLONES_CONCENTRADOS,
  CONCENTRARSE,
  accionesLibres,
  accionesMaximas,
  buscarParticipante,
  clonesDe,
  clonesLibres,
  concentrarClones,
  concentrarse,
  dejarAturdido,
  describirPlan,
  empezarCombate,
  estadoCombate,
  finDeTurno,
  gastarAccion,
  motivoTecnicaDeClon,
  mover,
  movimientosLibres,
  movimientosMaximos,
  planearPJ,
  prepararEscenario,
  regenerarChakra,
  registrarTecnica,
  resolverAtaque,
  retirarInvocaciones,
  type Combate,
  type LanzaPlan,
  type Participante,
  type TecnicaLanzada,
  ventajaAlDescubrir,
} from "./combate.js";
import { anotarDeclaracion, cerrarTurno, panelCombate } from "./turnos.js";
import { estadosDe } from "./combate/estados.js";
import "./pruebas-sin-critico.js";

// Aturdido, Presencia, Concentrado y clones sólidos (Ivan, 24-12-2026). MCCK 2, Tenketsu 10.
const atributos = { FUE: 20, DES: 20, CCK: 40, INT: 20 };
const cuerpo = { salud: 20, velocidad: 20, tenketsu: 10, sigilo: 10 };
const tec = (id: string, efectos: [number, string][] = [], extra: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre: id, naturaleza: "Ninjutsu", nivel: 1, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })), ...extra });

function campo() {
  const c = empezarCombate({ nombre: "Yo", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo }]);
  prepararEscenario(c, { posiciones: [{ nombre: "Yo", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 5 }], elementos: [] });
  const yo = buscarParticipante(c, "Yo")!;
  const ren = buscarParticipante(c, "Ren")!;
  for (const p of [yo, ren]) {
    p.vida = p.vidaMax = 100;
    p.chakraMax = 500;
    p.chakra = 100;
  }
  const lanza = (p: typeof yo, t: TecnicaLanzada, porTurno?: number) => {
    const notas = registrarTecnica(p, t, { combate: c, porTurno });
    anotarDeclaracion(c, p);
    return notas;
  };
  return { c, yo, ren, lanza };
}

describe("Aturdido", () => {
  it("desde el turno siguiente, 1 acción y 1 de movimiento; vale el que más dure", () => {
    const { c, ren } = campo();
    dejarAturdido(ren, 2, { id: "A", nombre: "A" });
    dejarAturdido(ren, 1, { id: "B", nombre: "B" });
    expect(accionesMaximas(ren)).toBe(3);
    for (let i = 0; i < 2; i++) {
      finDeTurno(c);
      expect([accionesMaximas(ren), movimientosMaximos(ren)]).toEqual([1, 1]);
      expect(estadosDe(ren)).toContain("aturdido");
      expect(gastarAccion(ren)).toBeNull();
      expect(gastarAccion(ren)).toMatch(/aturdido/);
    }
    finDeTurno(c);
    expect([accionesMaximas(ren), movimientosMaximos(ren)]).toEqual([3, 3]);
  });

  it("Horobi No Uta: a los rivales que lo oyen mientras se mantiene, no a los suyos ni a los sordos", () => {
    const { c, yo, ren, lanza } = campo();
    lanza(yo, tec("INAV303E"), 10);
    finDeTurno(c);
    expect([ren.aturdido, yo.aturdido]).toEqual([true, undefined]);
    ren.efectos.push({ nombre: "Sordera", valor: 1, nivel: null, turnos: null });
    finDeTurno(c);
    finDeTurno(c);
    expect(ren.aturdido).toBeUndefined();
  });

  it("Otakebi aturde a quien golpea el muro con su cuerpo", () => {
    const { yo, ren, c, lanza } = campo();
    ren.pos = { x: 0, y: 1 };
    registrarTecnica(ren, tec("SUZU201E", [[90, "de Resistencia"]]), { combate: c });
    ren.reaccion = ren.ultima!;
    lanza(yo, tec("X", [[10, "de Daño"]], { naturaleza: "Taijutsu" }));
    const r = resolverAtaque(c, "Yo", "Ren", "choque");
    expect("resumen" in r && r.resumen).toMatch(/Yo queda aturdido 1 turno/);
  });
});

describe("Presencia", () => {
  it("Gakki suma [MCCKx1] al descubrir un ataque, no a quien solo se mueve; con sordera, nada", () => {
    const { yo } = campo();
    yo.gakki = true;
    expect(ventajaAlDescubrir(yo, true).valor).toBe(2);
    expect(ventajaAlDescubrir(yo, false).valor).toBe(0);
    yo.efectos.push({ nombre: "Sordera", valor: 1, nivel: null, turnos: null });
    expect(ventajaAlDescubrir(yo, true).valor).toBe(0);
  });

  it("Sanzengarasu quita Velocidad y Visión a los rivales y se va al atacar", () => {
    const { yo, ren, lanza } = campo();
    lanza(yo, tec("SPAV303E", [[20, "de Radio"]]), 10);
    expect(ren.efectos.map((e) => e.nombre)).toEqual(expect.arrayContaining(["Reducción de Velocidad", "Reducción de Visión"]));
    expect(ren.cuerpoActual.velocidad).toBeLessThan(20);
    lanza(yo, tec("X", [[10, "de Daño"]]));
    expect(ren.efectos.filter((e) => e.origen === "SPAV303E")).toHaveLength(0);
    expect(ren.cuerpoActual.velocidad).toBe(20);
  });
});

describe("Concentrado", () => {
  it("un segundo por acción: 4 × Tenketsu el primero y 2 × Tenketsu los demás al acabar", () => {
    const { c, ren } = campo();
    expect(concentrarse(ren, 3)).toMatchObject({ ganado: 40, porLlegar: 40 });
    expect(ren.chakra).toBe(140);
    expect(accionesLibres(ren)).toBe(0);
    finDeTurno(c);
    expect(ren.chakra).toBe(180);
    expect(ren.concentrado).toBeUndefined();
    expect(accionesLibres(ren)).toBe(3);
  });

  it("no da dos veces la regeneración del turno", () => {
    const { ren } = campo();
    regenerarChakra(ren);
    expect(concentrarse(ren, 1)).toMatchObject({ ganado: 20 });
  });

  it("no usa técnicas, no se mueve, no esquiva ni bloquea", () => {
    const { c, ren, yo, lanza } = campo();
    concentrarse(ren, 1);
    expect(gastarAccion(ren)).toMatch(/concentrado/);
    expect(mover(c, "Ren", { punto: { x: 2, y: 5 }, segundos: 1 })).toEqual({ motivo: expect.stringContaining("concentrado") });
    lanza(yo, tec("X", [[5, "de Daño"]]));
    for (const d of ["esquiva", "bloqueo"] as const) {
      registrarTecnica(ren, tec(d === "esquiva" ? "DEFE001R" : "DEFE002R"), { combate: c });
      expect(resolverAtaque(c, "Yo", "Ren", d)).toEqual({ motivo: expect.stringContaining("concentrado") });
    }
    expect(estadosDe(ren)).toContain("concentrado");
    expect(estadoCombate(c)).toContain("concentrado");
  });

  it("un golpe del 20 % de su Vida la rompe y pierde lo que faltaba; uno más flojo, no", () => {
    for (const [daño, sigue] of [[19, true], [20, false]] as const) {
      const { c, ren, yo, lanza } = campo();
      concentrarse(ren, 3);
      lanza(yo, tec("X", [[daño, "de Daño"]]));
      resolverAtaque(c, "Yo", "Ren", "ninguna");
      expect(!!ren.concentrado).toBe(sigue);
      finDeTurno(c);
      expect(ren.chakra).toBe(sigue ? 180 : 140);
    }
  });

  it("el PJ sigue concentrado hasta recibir lo que le lanzan al empezar el turno siguiente", () => {
    const { c, yo, ren, lanza } = campo();
    concentrarse(yo, 3);
    cerrarTurno(c);
    lanza(ren, tec("X", [[5, "de Daño"]]));
    const p = panelCombate(c);
    expect(p.ataques[0]!.sinEsquiva).toMatch(/concentrado/);
    expect(p.defensa!.bloqueo).toMatch(/concentrado/);
    expect(gastarAccion(yo)).toMatch(/primero recibe/);
    // En las ventanas: recibe el ataque y después actúa y se mueve.
    const X: LanzaPlan = { id: "Y", nombre: "Y", apunta: false };
    const ataque = p.ataques[0]!.id;
    expect(planearPJ(c, { reacciones: [{ ataque, defensa: "tecnica", lanza: X }] })).toHaveProperty("motivo");
    expect(planearPJ(c, { reacciones: [{ ataque, defensa: "ninguna" }], acciones: [X], mover: { x: 3, y: 0 } })).toHaveProperty("resumen");
    resolverAtaque(c, "Ren", "Yo", "ninguna");
    expect(yo.concentrado).toBeUndefined();
    expect(yo.chakra).toBe(180);
    expect(yo.pos).toMatchObject({ x: 3, y: 0 });
    expect(gastarAccion(yo)).toBeNull();
  });

  it("corta las mantenidas que piden concentración y los genjutsus, no las demás", () => {
    const { c, ren, yo, lanza } = campo();
    lanza(ren, tec("MAKI202E"), 5);
    lanza(ren, tec("G", [], { naturaleza: "Yin, genjutsu" }), 5);
    lanza(ren, tec("OTRA"), 5);
    lanza(yo, tec("INLO301E"), 5); // Hauringuurufu
    expect(ren.mantenidas.map((m) => m.id)).toEqual(["OTRA"]);
    void c;
  });

  it("Seikan Bakunen solo corta las de nivel 3 o menos, y deja seguir concentrado", () => {
    const { ren, yo, lanza } = campo();
    lanza(ren, tec("MAKI202E", [], { nivel: 3 }), 5);
    lanza(ren, tec("MAKI203E", [], { nivel: 5 }), 5);
    concentrarse(ren, 1);
    lanza(yo, tec("SHOK202E", [[10, "de Radio"]]), 5);
    expect(ren.mantenidas.map((m) => m.id)).toEqual(["MAKI203E"]);
    expect(ren.concentrado).toBeDefined();
  });

  it("aturdirlo la rompe, y aturdido no se concentra", () => {
    const { c, ren } = campo();
    concentrarse(ren, 2);
    expect(dejarAturdido(ren, 1, { id: "A", nombre: "A" })).toMatch(/pierde la concentración/);
    finDeTurno(c);
    expect(concentrarse(ren, 1)).toEqual({ motivo: expect.stringContaining("aturdido") });
  });

  it("Heddo Batto con Raiton Chakura Mōdo: 2 turnos sin concentrarse ni regenerar", () => {
    const { c, ren, yo, lanza } = campo();
    ren.pos = { x: 0, y: 1 };
    lanza(yo, tec("RCM", [], { nombre: "Raiton Chakura Mōdo" }), 1);
    lanza(yo, tec("YOTS102E", [[5, "de Daño"]], { naturaleza: "Taijutsu" }));
    resolverAtaque(c, "Yo", "Ren", "ninguna", { tecnica: "YOTS102E" });
    for (let i = 0; i < 2; i++) {
      finDeTurno(c);
      expect(concentrarse(ren, 1)).toEqual({ motivo: expect.stringContaining("no puede concentrarse") });
      expect(() => regenerarChakra(ren)).toThrow(/no puede concentrarse/);
    }
    finDeTurno(c);
    expect(concentrarse(ren, 1)).toHaveProperty("resumen");
  });

  it("en el plan va lo último, y gasta sus segundos", () => {
    const { c } = campo();
    const con = (cantidad: number): LanzaPlan => ({ id: CONCENTRARSE, nombre: "Concentrarse", apunta: false, cantidad });
    const X: LanzaPlan = { id: "X", nombre: "X", apunta: false };
    expect(planearPJ(c, { reacciones: [], acciones: [con(1), X] })).toEqual({ motivo: expect.stringContaining("déjalo para el final") });
    expect(planearPJ(c, { reacciones: [], acciones: [X, con(3)] })).toEqual({ motivo: expect.stringContaining("4 acciones") });
    expect(planearPJ(c, { reacciones: [], acciones: [X, con(2)] })).toHaveProperty("resumen");
    expect(describirPlan(c).join(" ")).toMatch(/se concentra 2 s/);
  });
});

describe("Sordera de las flechas (alterados.ts)", () => {
  it.each([["YOIC001R", 1, 2], ["YOIC101E", 2, 3]])("%s deja sordo a quien le estalla encima", (id, valor, turnos) => {
    const { c, yo, ren, lanza } = campo();
    lanza(yo, tec(id, [[10, "de Daño"]]));
    resolverAtaque(c, "Yo", "Ren", "ninguna");
    expect(ren.efectos.find((e) => e.nombre === "Sordera")).toMatchObject({ valor, turnos });
  });
});

describe("Shūhenshiryoku: no lo sorprenden (INAR102E)", () => {
  it("ni ataques ni trampas de nivel 3 o menos; los de más nivel, sí", () => {
    const { c, yo, ren, lanza } = campo();
    const golpe = (nivel: number) => {
      ren.vida = 100;
      ren.sorpresa = { de: "Yo", valor: 5 };
      yo.mantenidas = [{ id: "SPAR003R", nombre: "Mibōjin No Himitsu", porTurno: 0 }];
      lanza(yo, tec("X", [[10, "de Daño"]], { nivel }));
      resolverAtaque(c, "Yo", "Ren", "ninguna");
      return 100 - ren.vida;
    };
    const conSorpresa = golpe(3);
    ren.mantenidas = [{ id: "INAR102E", nombre: "Shūhenshiryoku", porTurno: 15 }];
    expect(golpe(3)).toBe(conSorpresa - 2);
    expect(golpe(4)).toBe(conSorpresa);
    expect(ventajaAlDescubrir(ren, true).valor).toBe(1);
  });
  it("con la Esquiva: el ataque de nivel 3 no le resta potencial", () => {
    const { c, yo, ren, lanza } = campo();
    ren.esquiva = { nivel: 3, potencial: 4 };
    ren.sorpresa = { de: "Yo", valor: 4 };
    ren.mantenidas = [{ id: "INAR102E", nombre: "Shūhenshiryoku", porTurno: 15 }];
    lanza(yo, tec("X", [[10, "de Daño"]], { nivel: 3 }));
    expect(resolverAtaque(c, "Yo", "Ren", "esquiva")).toMatchObject({ daño: 0 });
  });
});

describe("Clones sólidos: personajes propios (Ivan, 24-12-2026)", () => {
  const barro = (nivel = 3) => tec("KONDOT", [], { nivel, nombre: "Doton: Kage Bunshin" });
  const sacar = (c: Combate, p: Participante, t: TecnicaLanzada) => {
    registrarTecnica(p, t, { combate: c });
    return clonesDe(c, p);
  };
  const pega = (c: Combate, a: string, o: string) => {
    // Sabe a cuál le pega: el despiste, en despiste.test.ts.
    for (const p of c.participantes) buscarParticipante(c, a)!.despiste = { ...buscarParticipante(c, a)!.despiste, [p.nombre]: { turno: c.turno, clones: clonesDe(c, p).map((x) => x.nombre), ilusiones: 9, nota: "" } };
    for (const x of c.pendientes ?? []) delete x.tecnica.blanco;
    const r = resolverAtaque(c, a, o, "ninguna");
    if ("motivo" in r) throw new Error(r.motivo);
    return r;
  };

  it("20 % de Vida y Chakra, atributos −5, cuerpo −3, 1 acción y 3 de movimiento, y se mueven con o sin él", () => {
    const { c, yo } = campo();
    const k = sacar(c, yo, barro());
    expect(k.map((x) => x.nombre)).toEqual(["Clon de Yo", "Clon 2 de Yo", "Clon 3 de Yo"]);
    const x = k[0]!;
    expect([x.vidaMax, x.chakraMax]).toEqual([Math.floor(yo.vidaMax * 0.2), Math.floor(yo.chakraMax * 0.2)]);
    expect([x.atributos.FUE, x.cuerpo.tenketsu]).toEqual([yo.atributos.FUE - 5, yo.cuerpo.tenketsu - 3]);
    expect([accionesLibres(x), movimientosLibres(x)]).toEqual([1, 3]);
    yo.quieto = "algo lo deja quieto";
    expect(mover(c, x.nombre, { punto: { x: 4, y: 0 }, segundos: 1 })).toHaveProperty("resumen");
    delete yo.quieto;
    expect(mover(c, "Yo", { punto: { x: 2, y: 0 }, segundos: 1 })).toHaveProperty("resumen");
    expect(gastarAccion(x)).toBeNull();
    expect(gastarAccion(x)).not.toBeNull();
    expect(yo.acciones ?? 0).toBe(0);
    expect(clonesLibres(c, yo)).toHaveLength(2);
    finDeTurno(c);
    expect(clonesLibres(c, yo)).toHaveLength(3);
    // Otra vez la misma: «hasta 3».
    expect(sacar(c, yo, barro())).toHaveLength(3);
  });

  it("se deshacen aturdidos, sin Chakra o sin Vida, y con su dueño inconsciente; el de barro se rehace una vez", () => {
    const { c, yo } = campo();
    const [a, b, d] = sacar(c, yo, barro());
    a!.chakra = 0;
    expect(retirarInvocaciones(c).join()).toContain("se rehace");
    expect(a!.chakra).toBe(a!.chakraMax);
    a!.vida = 0;
    b!.aturdido = true;
    delete b!.invocacion!.clon!.rehace;
    retirarInvocaciones(c);
    expect(clonesDe(c, yo)).toEqual([d]);
    yo.vida = 0;
    retirarInvocaciones(c);
    expect(clonesDe(c, yo)).toEqual([]);
  });

  it("concentrados ganan Chakra para su dueño, si siguen en pie; no regeneran el suyo", () => {
    const { c, yo, ren, lanza } = campo();
    const k = sacar(c, yo, barro());
    expect(concentrarClones(c, yo, 4)).toHaveProperty("motivo");
    expect(concentrarClones(c, yo, 3)).toHaveProperty("resumen");
    expect(() => regenerarChakra(k[0]!)).toThrow(/es un clon/);
    delete k[0]!.invocacion!.clon!.rehace;
    lanza(ren, tec("X", [[500, "de Daño"]]));
    pega(c, "Ren", "clon de Yo");
    const antes = yo.chakra;
    finDeTurno(c);
    expect(yo.chakra - antes).toBe(2 * 2 * k[1]!.cuerpo.tenketsu);
  });

  it("el de papel cae con cualquier golpe y solo usa lo de su clan; el de pelo aguanta dos golpes físicos", () => {
    const { c, yo, ren, lanza } = campo();
    const [papel] = sacar(c, yo, tec("ORIG201E"));
    expect(motivoTecnicaDeClon(papel!, "KATO001R")).toMatch(/clan Origami/);
    expect(motivoTecnicaDeClon(papel!, "ORIG001R")).toBeNull();
    lanza(ren, tec("X", [[1, "de Daño"]]));
    pega(c, "Ren", papel!.nombre);
    expect(clonesDe(c, yo)).toEqual([]);
    ren.pos = { x: 0, y: 1 };
    sacar(c, yo, tec("INMO102E"));
    for (const quedan of [1, 1, 0]) {
      lanza(ren, tec("X", [[50, "de Daño"]], { naturaleza: "Taijutsu" }));
      pega(c, "Ren", "clon de Yo");
      expect(clonesDe(c, yo)).toHaveLength(quedan);
    }
  });

  it("el de veneno explota en 3 m, menos a su dueño; los del rival no se llaman clones ni se marcan en el mapa", () => {
    const { c, yo, ren } = campo();
    const [v] = sacar(c, yo, tec("INSA103E"));
    ren.pos = { x: v!.pos!.x + 2, y: v!.pos!.y };
    v!.vida = 0;
    retirarInvocaciones(c);
    expect(ren.efectos.find((e) => e.nombre === "Daño por Turno")).toMatchObject({ valor: 2, turnos: 4 });
    expect(yo.efectos.some((e) => e.nombre === "Daño por Turno")).toBe(false);
    sacar(c, yo, barro(1));
    expect(sacar(c, ren, barro(1))[0]!.nombre).toBe("Ren 2");
    const m = panelCombate(c);
    expect(m.mapa!.posiciones.filter((q) => q.clon).map((q) => q.nombre)).toEqual(["Clon de Yo"]);
    expect(m.luchadores.find((q) => q.nombre === "Ren")!.mantenidas).toEqual([]);
  });

  it("en el plan: cada clon, una técnica; no gastan las acciones ni el movimiento del original", () => {
    const { c, yo } = campo();
    sacar(c, yo, barro());
    const clon = (id: string, n: string): LanzaPlan => ({ id, nombre: id, apunta: false, clon: n });
    const dos: LanzaPlan = { id: CLONES_CONCENTRADOS, nombre: "Clones", apunta: false, cantidad: 2 };
    const tu: LanzaPlan = { id: CONCENTRARSE, nombre: "Concentrarse", apunta: false, cantidad: 3 };
    expect(planearPJ(c, { reacciones: [], acciones: [tu, clon("A", "Clon de Yo"), dos] })).toHaveProperty("resumen");
    expect(planearPJ(c, { reacciones: [], acciones: [clon("A", "Clon de Yo"), clon("B", "Clon 2 de Yo"), dos] })).toEqual({ motivo: expect.stringContaining("4 clones") });
    expect(planearPJ(c, { reacciones: [], acciones: [clon("A", "Clon de Yo"), clon("B", "Clon de Yo")] })).toEqual({ motivo: expect.stringContaining("una acción") });
    expect(planearPJ(c, { reacciones: [], acciones: [clon("A", "Clon de Yo")], mover: { x: 2, y: 0 } })).toHaveProperty("resumen");
    expect(describirPlan(c).join()).toContain("tecnica_npc, npc «Clon de Yo»");
  });
});
