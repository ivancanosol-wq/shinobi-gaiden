import { describe, expect, it } from "vitest";

import {
  activarTrampa,
  buscarParticipante,
  colocarTrampa,
  empezarCombate,
  estadoCombate,
  finDeTurno,
  mover,
  moverPJ,
  pasaInadvertido,
  registrarTecnica,
  mirarA,
  sigiloPorPosicion,
  alLiberarse,
  prepararEscenario,
  quitarTetsubishi,
  tirarEmboscada,
  trampaDescubierta,
} from "./combate.js";

// Trampas y emboscadas (Ivan, 19-12-2026).
const cuerpo = { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
const pj = { nombre: "Shikaku", atributos: { FUE: 20, DES: 30, CCK: 40, INT: 30 }, cuerpo };
const ren = { nombre: "Ren", atributos: { FUE: 10, DES: 10, CCK: 50, INT: 60 }, cuerpo: { ...cuerpo, sigilo: 2 } };
// Dados fijos: cada número es la cara del d20 que sale (1 a 20).
const dados = (...caras: number[]) => {
  let i = 0;
  return () => (caras[i++ % caras.length]! - 0.5) / 20;
};
const combate = () => {
  const c = empezarCombate(pj, [ren]);
  prepararEscenario(c, { posiciones: [{ nombre: "Shikaku", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 20 }], elementos: [] });
  return c;
};

describe("trampas", () => {
  it("ponerla cuesta un turno completo; las preparadas entran sin gastar acciones", () => {
    const c = combate();
    const r = colocarTrampa(c, "Shikaku", { x: 0, y: 10, carga: "kit", lleva: "Kunai", activacion: "pisar", preparada: true });
    expect(r).toMatchObject({ trampa: { id: 1, desde: 1 } });
    // Sigilo del dueño (10) + [MINTx1] con el Kit.
    if ("trampa" in r) expect(r.trampa.sigilo).toBeGreaterThan(10);
    const s = colocarTrampa(c, "Shikaku", { x: 0, y: 12, carga: "kit", lleva: "Kunai", activacion: "distancia" });
    expect(s).toMatchObject({ trampa: { id: 2, desde: 2 } });
    expect(buscarParticipante(c, "Shikaku")!.acciones).toBe(3);
    expect(colocarTrampa(c, "Shikaku", { x: 0, y: 14, carga: "kit", lleva: "Kunai", activacion: "pisar", preparada: true })).toMatchObject({ motivo: expect.stringMatching(/antes de que nadie actúe/) });
    expect(trampaDescubierta(c, 2)).toMatch(/se pierde/);
    expect(c.trampas).toHaveLength(1);
  });

  it("pisarla sin verla: salta, el dueño la lanza sin gastar acción y el golpe es inadvertido", () => {
    const c = combate();
    colocarTrampa(c, "Shikaku", { x: 0, y: 10, carga: "kit", lleva: "Kunai", activacion: "pisar", preparada: true });
    // Trampa saca 15, Ren busca con 3.
    const r = mover(c, "Ren", { hacia: "Shikaku", segundos: 2 }, dados(15, 3));
    expect(r).toMatchObject({ resumen: expect.stringMatching(/no ve.*Salta/) });
    expect(buscarParticipante(c, "Shikaku")!.trampaDisparada).toBe(1);
    expect(buscarParticipante(c, "Ren")!.sorpresa?.valor).toBeGreaterThan(0);
    expect(c.trampas).toHaveLength(0);
  });

  it("si la ve, se para antes de pisarla y queda a la vista", () => {
    const c = combate();
    colocarTrampa(c, "Shikaku", { x: 0, y: 10, carga: "kit", lleva: "Kunai", activacion: "pisar", preparada: true });
    mover(c, "Ren", { hacia: "Shikaku", segundos: 2 }, dados(1, 20));
    const ren = buscarParticipante(c, "Ren")!;
    expect(ren.pos!.y).toBeGreaterThan(11);
    expect(c.trampas![0]!.vista).toBe(true);
  });

  it("a distancia: desde el turno siguiente y con la víctima en la zona", () => {
    const c = combate();
    colocarTrampa(c, "Shikaku", { x: 0, y: 20, radio: 2, carga: "kit", lleva: "Sello explosivo", activacion: "distancia" });
    expect(activarTrampa(c, "Shikaku", 1, "Ren")).toMatchObject({ motivo: expect.stringMatching(/siguiente/) });
    finDeTurno(c);
    expect(activarTrampa(c, "Shikaku", 1, "Ren", dados(15, 3))).toMatchObject({ vista: false });
  });

  it("Tetsubishi: uno más cada turno en la zona, Lesión por turno y 1 acción por quitarlo", () => {
    const c = combate();
    colocarTrampa(c, "Shikaku", { x: 0, y: 10, radio: 3, carga: "tetsubishi", activacion: "pisar", preparada: true });
    mover(c, "Ren", { punto: { x: 0, y: 10 }, segundos: 2 }, dados(15, 3));
    const ren = buscarParticipante(c, "Ren")!;
    const uno = ren.efectos.find((e) => e.nombre === "Tetsubishi")!.valor;
    const vida = ren.vida;
    finDeTurno(c);
    expect(ren.efectos.find((e) => e.nombre === "Tetsubishi")!.valor).toBe(uno * 2);
    expect(ren.vida).toBe(vida - uno * 2);
    expect(quitarTetsubishi(c, "Ren", 2)).toMatchObject({ resumen: expect.stringMatching(/ninguno/) });
    expect(ren.acciones).toBe(2);
  });
});

describe("emboscada", () => {
  it("quien llega descubre al oculto: empieza él", () => {
    const c = empezarCombate(pj, [ren]);
    expect(tirarEmboscada(c, "rivales", dados(2, 18))).toMatchObject({ empiezaPJ: true });
  });
  it("quien llega no lo ve: empieza el emboscado y su primer golpe es inadvertido", () => {
    const c = empezarCombate(pj, [ren]);
    expect(tirarEmboscada(c, "pj", dados(18, 2))).toMatchObject({ empiezaPJ: true });
    expect(buscarParticipante(c, "Ren")!.sorpresa?.de).toBe("Shikaku");
  });
});

describe("mapa del panel", () => {
  it("enseña tus trampas y las vistas, y no a los rivales ocultos", async () => {
    const { panelCombate } = await import("./turnos.js");
    const c = combate();
    colocarTrampa(c, "Shikaku", { x: 0, y: 10, carga: "kit", lleva: "Kunai", activacion: "pisar", preparada: true });
    colocarTrampa(c, "Ren", { x: 0, y: 5, carga: "kit", lleva: "Kunai", activacion: "pisar", preparada: true });
    let mapa = panelCombate(c).mapa!;
    expect(mapa.trampas.map((t) => t.tuya)).toEqual([true]);
    expect(mapa.posiciones.map((p) => p.nombre)).toEqual(["Shikaku", "Ren"]);
    // Un Hide que el PJ sí ve no le esconde; uno que pasa inadvertido, sí (Ivan, 22-12-2026).
    buscarParticipante(c, "Ren")!.hides = 1;
    expect(panelCombate(c).mapa!.posiciones).toHaveLength(2);
    expect(pasaInadvertido(c, "Ren", "Shikaku", true)).toBe(true);
    expect(pasaInadvertido(c, "Shikaku", "Ren", true)).toBe(false);
    mapa = panelCombate(c).mapa!;
    expect(mapa.posiciones.map((p) => p.nombre)).toEqual(["Shikaku"]);
  });
  it("una técnica con Hide inadvertida no sale en el panel hasta que se resuelve; él sigue en el mapa", async () => {
    const { anotarDeclaracion, panelCombate } = await import("./turnos.js");
    const c = combate();
    const ren = buscarParticipante(c, "Ren")!;
    registrarTecnica(ren, { id: "X", nombre: "Flecha", naturaleza: "Ninjutsu", nivel: 1, proyectil: true, efectos: [{ valor: 10, tipo: "de Daño" }] }, { combate: c });
    anotarDeclaracion(c, ren);
    expect(panelCombate(c)).toMatchObject({ contraTi: ["Ren: Flecha"], mapa: { areas: [{ nombre: "Flecha", rival: true }] } });
    pasaInadvertido(c, "Ren", "Shikaku", false);
    expect(panelCombate(c)).toMatchObject({ contraTi: [], mapa: { areas: [] } });
    expect(estadoCombate(c)).toContain("el PJ no ha visto (no lo cuentes hasta que se resuelva): X");
    expect(panelCombate(c).mapa!.posiciones).toHaveLength(2);
  });
});

describe("el jugador mueve a su PJ en el mapa", () => {
  it("solo hasta donde le llega este turno, y el narrador lo sabe hasta cerrar el turno", async () => {
    const { panelCombate } = await import("./turnos.js");
    const c = combate();
    // Velocidad 10: 5 m por segundo, 15 m en el turno.
    expect(panelCombate(c).mapa!.tu).toMatchObject({ x: 0, y: 0, porSegundo: 5, segundos: 3 });
    expect(moverPJ(c, { x: 16, y: 0 })).toEqual({ motivo: "Este turno llegas a 15 m como mucho." });
    const r = moverPJ(c, { x: 8, y: 0 });
    expect(r).toHaveProperty("resumen");
    expect(buscarParticipante(c, "Shikaku")!.pos).toEqual({ x: 8, y: 0 });
    expect(c.movidoPJ).toHaveLength(1);
    expect(panelCombate(c).mapa!.tu).toMatchObject({ x: 8, y: 0, segundos: 1 });
    expect(moverPJ(c, { x: 8, y: 6 })).toEqual({ motivo: "Este turno llegas a 5 m como mucho." });
    finDeTurno(c);
    expect(c.movidoPJ).toBeUndefined();
    expect(panelCombate(c).mapa!.tu!.segundos).toBe(3);
  });

  it("no se mueve si está inmovilizado", async () => {
    const { panelCombate } = await import("./turnos.js");
    const c = combate();
    buscarParticipante(c, "Shikaku")!.efectos.push({ nombre: "Inmovilización", valor: 0, nivel: null, turnos: 1 });
    // Inmovilizado por otro: el destino queda para cuando se libere (Ivan, 20-12-2026).
    expect(panelCombate(c).mapa!.tu).toMatchObject({ liberable: true });
    expect(moverPJ(c, { x: 3, y: 0 })).toHaveProperty("resumen");
    const pj = buscarParticipante(c, "Shikaku")!;
    expect(pj.pos).toEqual({ x: 0, y: 0 });
    expect(c.destinoPJ).toEqual({ x: 3, y: 0 });
    pj.efectos = [];
    expect(alLiberarse(c, pj)).toMatch(/se mueve/);
    expect(pj.pos).toEqual({ x: 3, y: 0 });
    expect(c.destinoPJ).toBeUndefined();
  });

  it("agarrado en un entablado no puede ni elegir destino", async () => {
    const { panelCombate } = await import("./turnos.js");
    const c = combate();
    buscarParticipante(c, "Shikaku")!.agarradoPor = "Ren";
    expect(moverPJ(c, { x: 3, y: 0 })).toHaveProperty("motivo");
    expect(panelCombate(c).mapa!.tu!.liberable).toBeUndefined();
  });
});

describe("Sigilo de frente o por la espalda (Ivan, 20-12-2026)", () => {
  const lanzada = (id: string, nombre: string, efectos: { tipo: string; valor: number }[] = []) =>
    ({ id, nombre, naturaleza: "Bukijutsu", nivel: 0, coste: 0, efectos: efectos.map((e) => ({ ...e, formula: "" })) }) as never;

  it("Uso De Herramientas resta de frente y no por la espalda", () => {
    const c = combate();
    const pj = buscarParticipante(c, "Shikaku")!;
    const ren = buscarParticipante(c, "Ren")!;
    pj.ultima = lanzada("BUKI003R", "Uso De Herramientas", [{ tipo: "de Sigilo al usarlo de frente", valor: -7 }]);
    mirarA(ren, pj.pos!); // Ren mira a Shikaku: de frente
    expect(sigiloPorPosicion(c, pj, ren).valor).toBe(-7);
    mirarA(ren, { x: 0, y: 40 }); // Ren le da la espalda
    expect(sigiloPorPosicion(c, pj, ren)).toEqual({ valor: 0, notas: [] });
  });

  it("Reikyori Mizudeppō: [MDESx1] por la espalda y a quemarropa", () => {
    const c = combate();
    const pj = buscarParticipante(c, "Shikaku")!;
    const ren = buscarParticipante(c, "Ren")!;
    pj.especialidades = ["HOZU301E"];
    pj.ultima = lanzada("HOZU003R", "Mizudeppō No Jutsu");
    ren.pos = { x: 0, y: 4 };
    mirarA(ren, { x: 0, y: 40 });
    // DES 30: MDES 2.
    expect(sigiloPorPosicion(c, pj, ren).valor).toBe(2);
    ren.pos = { x: 0, y: 12 }; // fuera de lo que cubre en un segundo (5 m)
    expect(sigiloPorPosicion(c, pj, ren).valor).toBe(0);
  });
});
