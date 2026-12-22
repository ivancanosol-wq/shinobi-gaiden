import { describe, expect, it } from "vitest";
import { alLiberarse, buscarParticipante, describirPlan, empezarCombate, movimientosLibres, loQueNoLlega, planearPJ, prepararEscenario, puntoDelPlan, registrarTecnica, resolverAtaque, seguirPlan, type Combate, type LanzaPlan } from "./combate.js";
import { anotarDeclaracion, cerrarTurno, panelCombate } from "./turnos.js";
import "./pruebas-sin-critico.js";

const at = { FUE: 14, DES: 14, CON: 12, INT: 14, SAB: 12, CCK: 14 };
const cu = { velocidad: 10, sigilo: 10, reflejos: 10, vision: 10, salud: 10, tenketsu: 10 };
const combate = (elementos: Parameters<typeof prepararEscenario>[1]["elementos"] = []) => {
  const c = empezarCombate({ nombre: "Shikaku", atributos: at, cuerpo: cu }, [{ nombre: "Ren", atributos: at, cuerpo: cu }]);
  prepararEscenario(c, { posiciones: [{ nombre: "Shikaku", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 10 }], elementos });
  return c;
};
const pj = (c: Combate) => buscarParticipante(c, "Shikaku")!;
const lanza = (c: Combate, id = "X", efectos = [{ valor: 10, tipo: "de Daño" }], centro?: { x: number; y: number }) => {
  const ren = buscarParticipante(c, "Ren")!;
  registrarTecnica(ren, { id, nombre: `Flecha ${id}`, naturaleza: "Ninjutsu", nivel: 1, efectos, ...(centro ? { centro } : {}) }, { combate: c });
  anotarDeclaracion(c, ren);
  return c.pendientes!.at(-1)!.id!;
};
const esquiva = (c: Combate) => registrarTecnica(pj(c), { id: "DEFE001R", nombre: "Esquiva", naturaleza: "Taijutsu", nivel: 1, efectos: [] }, { combate: c });
const bloqueo = (c: Combate) => registrarTecnica(pj(c), { id: "DEFE002R", nombre: "Bloqueo", naturaleza: "Taijutsu", nivel: 1, efectos: [] }, { combate: c });

describe("acciones de movimiento (Ivan, 22-12-2026)", () => {
  it("bloquear gasta 1 acción y 1 de movimiento por ataque; sin alguna de las dos no se puede", () => {
    const c = combate();
    for (const id of ["A", "B", "C", "D"]) lanza(c, id);
    bloqueo(c);
    for (const id of ["A", "B", "C"]) expect(resolverAtaque(c, "Ren", "Shikaku", "bloqueo", { tecnica: id })).toHaveProperty("resumen");
    expect(movimientosLibres(pj(c))).toBe(0);
    expect(resolverAtaque(c, "Ren", "Shikaku", "bloqueo", { tecnica: "D" })).toEqual({ motivo: expect.stringContaining("para bloquear") });
    expect(resolverAtaque(c, "Ren", "Shikaku", "ninguna", { tecnica: "D" })).toHaveProperty("resumen");
    expect(pj(c).acciones).toBe(3);
    cerrarTurno(c);
    expect(movimientosLibres(pj(c))).toBe(3);
  });
  it("sin acciones no se bloquea, pero sí se esquiva; el plan cuenta los bloqueos", () => {
    const c = combate();
    const ids = [lanza(c, "A"), lanza(c, "B")];
    esquiva(c);
    bloqueo(c);
    pj(c).acciones = 2;
    expect(planearPJ(c, { reacciones: ids.map((ataque) => ({ ataque, defensa: "bloqueo" })) })).toEqual({ motivo: "Eso gasta 2 acciones y te quedan 1." });
    pj(c).acciones = 3;
    expect(resolverAtaque(c, "Ren", "Shikaku", "bloqueo", { tecnica: "A" })).toEqual({ motivo: expect.stringContaining("no le quedan acciones para bloquear") });
    expect(resolverAtaque(c, "Ren", "Shikaku", "esquiva", { tecnica: "A" })).toHaveProperty("resumen");
    expect(pj(c).acciones).toBe(3);
    expect(movimientosLibres(pj(c))).toBe(2);
  });
  it("quieto por una técnica suya puede bloquear, pero no esquivar; inmovilizado, nada", () => {
    const c = combate();
    lanza(c);
    esquiva(c);
    bloqueo(c);
    pj(c).quieto = "medita";
    expect(resolverAtaque(c, "Ren", "Shikaku", "esquiva")).toHaveProperty("motivo");
    pj(c).efectos.push({ nombre: "Inmovilización", valor: 5, nivel: null, turnos: 1 });
    expect(resolverAtaque(c, "Ren", "Shikaku", "bloqueo")).toHaveProperty("motivo");
    pj(c).efectos = [];
    expect(resolverAtaque(c, "Ren", "Shikaku", "bloqueo")).toHaveProperty("resumen");
  });
  it("chocar no gasta movimiento, ni pide tenerlo", () => {
    const c = combate();
    lanza(c);
    pj(c).segundosMovidos = 3;
    registrarTecnica(pj(c), { id: "Y", nombre: "Muro", naturaleza: "Ninjutsu", nivel: 1, efectos: [{ valor: 30, tipo: "de Daño" }] }, { combate: c });
    anotarDeclaracion(c, pj(c), { reaccion: true });
    expect(resolverAtaque(c, "Ren", "Shikaku", "choque")).toHaveProperty("resumen");
    expect(pj(c).defendidos ?? 0).toBe(0);
  });
  it("quien se defiende de un ataque con una técnica no lo esquiva después (Ivan, 22-12-2026)", () => {
    const c = combate();
    const a = lanza(c, "A");
    const muro = { id: "Y", nombre: "Muro", apunta: false };
    esquiva(c);
    planearPJ(c, { reacciones: [{ ataque: a, defensa: "tecnica", lanza: muro }] });
    registrarTecnica(pj(c), { id: "Y", nombre: "Muro", naturaleza: "Ninjutsu", nivel: 1, efectos: [{ valor: 5, tipo: "de Daño" }] }, { combate: c });
    anotarDeclaracion(c, pj(c), { reaccion: true });
    puntoDelPlan(c, "Y");
    expect(resolverAtaque(c, "Ren", "Shikaku", "esquiva")).toEqual({ motivo: expect.stringContaining("ya se ha defendido") });
    expect(resolverAtaque(c, "Ren", "Shikaku", "choque")).toHaveProperty("resumen");
    // Otro ataque sí lo esquiva.
    lanza(c, "B");
    expect(resolverAtaque(c, "Ren", "Shikaku", "esquiva", { tecnica: "B" })).toHaveProperty("resumen");
  });
  it("tras chocar con el primer golpe de un ataque, no esquiva los demás", () => {
    const c = combate();
    lanza(c, "A");
    c.pendientes!.at(-1)!.tecnica.golpes = 2;
    esquiva(c);
    registrarTecnica(pj(c), { id: "Y", nombre: "Muro", naturaleza: "Ninjutsu", nivel: 1, efectos: [{ valor: 5, tipo: "de Daño" }] }, { combate: c });
    anotarDeclaracion(c, pj(c), { reaccion: true });
    expect(resolverAtaque(c, "Ren", "Shikaku", "choque")).toHaveProperty("resumen");
    expect(resolverAtaque(c, "Ren", "Shikaku", "esquiva", { tecnica: "A" })).toEqual({ motivo: expect.stringContaining("ya se ha defendido") });
  });
  it("el plan dice al narrador las mejoras elegidas, con sus posiciones", () => {
    const c = combate();
    planearPJ(c, { reacciones: [], acciones: [{ id: "KATO001R", nombre: "Bola", apunta: false, mejoras: [{ indice: 0, nombre: "4 de Daño" }, { indice: 2, nombre: "Rango" }, { indice: 1, nombre: "Impacto", de: "Hōenka" }] }] });
    expect(describirPlan(c)).toEqual(["Acción 1: lanza Bola (KATO001R), mejoras 0 y 2 (4 de Daño, Rango), prestadas 1 (Impacto, de Hōenka)."]);
  });
  it("Kawamawari esquiva sin gastar movimiento, también quieto, salvo contra un área", () => {
    const c = combate();
    pj(c).especialidades = ["DEFE103E"];
    pj(c).quieto = "medita";
    lanza(c, "A");
    lanza(c, "B", [{ valor: 10, tipo: "de Daño" }, { valor: 5, tipo: "de Radio" }], { x: 0, y: 0 });
    esquiva(c);
    expect(panelCombate(c).ataques).toMatchObject([{ enElSitio: true, sinEsquiva: null }, { area: { x: 0, y: 0, radio: 5 }, sinEsquiva: expect.any(String) }]);
    expect(resolverAtaque(c, "Ren", "Shikaku", "esquiva", { tecnica: "A" })).toEqual(expect.objectContaining({ resumen: expect.stringContaining("Kawamawari") }));
    expect(movimientosLibres(pj(c))).toBe(3);
    expect(resolverAtaque(c, "Ren", "Shikaku", "esquiva", { tecnica: "B" })).toHaveProperty("motivo");
  });
});

describe("el plan de las ventanas", () => {
  it("al esquivar va a donde eligió y después se mueve, todo con 3 de movimiento", () => {
    const c = combate();
    const a = lanza(c);
    esquiva(c);
    expect(planearPJ(c, { reacciones: [{ ataque: a, defensa: "esquiva", hacia: { x: 4, y: 0 } }], mover: { x: 14, y: 0 } })).toHaveProperty("resumen");
    expect(pj(c).pos).toEqual({ x: 0, y: 0 });
    expect(describirPlan(c)).toHaveLength(2);
    expect(panelCombate(c).plan?.mover).toEqual({ x: 14, y: 0 });
    const r = resolverAtaque(c, "Ren", "Shikaku", "esquiva");
    expect((r as { resumen: string }).resumen).toMatch(/hasta \(4, 0\).*hasta \(14, 0\)/);
    expect(pj(c).pos).toEqual({ x: 14, y: 0 });
    expect(movimientosLibres(pj(c))).toBe(0);
  });
  it("no deja gastar más de lo que hay ni esquivar más lejos de un segundo, menos de 1 m o dentro del área", () => {
    const c = combate();
    const a = lanza(c, "A", [{ valor: 10, tipo: "de Daño" }, { valor: 3, tipo: "de Radio" }], { x: 0, y: 0 });
    const plan = (hacia: { x: number; y: number }, mover?: { x: number; y: number }) => planearPJ(c, { reacciones: [{ ataque: a, defensa: "esquiva", hacia }], ...(mover ? { mover } : {}) });
    expect(plan({ x: 6, y: 0 })).toEqual({ motivo: expect.stringContaining("5 m como mucho") });
    expect(plan({ x: 2, y: 0 })).toEqual({ motivo: expect.stringContaining("dentro del área") });
    expect(plan({ x: 4, y: 0 }, { x: 15, y: 0 })).toEqual({ motivo: "Eso gasta 4 acciones de movimiento y te quedan 3." });
    expect(c.planPJ).toBeUndefined();
    expect(planearPJ(c, { reacciones: [{ ataque: 99, defensa: "ninguna" }] })).toHaveProperty("motivo");
  });
  it("sin ataques se mueve al enviar; «después», al cerrar el turno; y el plan se borra", () => {
    const c = combate();
    planearPJ(c, { reacciones: [], mover: { x: 5, y: 0 } });
    expect(seguirPlan(c)).toContain("(5, 0)");
    planearPJ(c, { reacciones: [], mover: { x: 5, y: 5 }, cuando: "despues" });
    expect(seguirPlan(c)).toBeNull();
    expect(cerrarTurno(c).avisos[0]).toContain("(5, 5)");
    expect(pj(c).pos).toEqual({ x: 5, y: 5 });
    expect(c.planPJ).toBeUndefined();
  });
  it("se defiende con una técnica y lanza otras: cada una, 1 acción, con su punto y su alcance", () => {
    const c = combate();
    const a = lanza(c);
    const muro = { id: "DOTO001R", nombre: "Muro", apunta: true, alcance: 10, hacia: { x: 0, y: 3 } };
    const bola = { id: "KATO001R", nombre: "Bola", apunta: true, alcance: 8, hacia: { x: 0, y: 10 } };
    const plan = (acciones: LanzaPlan[], mover?: { x: number; y: number }) => planearPJ(c, { reacciones: [{ ataque: a, defensa: "tecnica", lanza: muro }], acciones, ...(mover ? { mover } : {}) });
    expect(plan([bola])).toEqual({ motivo: "Bola llega a 8 m y ese punto está a 10 m." });
    // Si antes se acerca, sí llega.
    expect(plan([bola], { x: 0, y: 4 })).toHaveProperty("resumen");
    expect(describirPlan(c).join(" ")).toMatch(/se defiende con Muro \(DOTO001R\) hacia \(0, 3\).*Acción 1: lanza Bola \(KATO001R\) hacia \(0, 10\)/);
    expect(plan([{ ...bola, hacia: undefined }])).toEqual({ motivo: expect.stringContaining("hacia dónde lanzas Bola") });
    expect(plan([muro])).toEqual({ motivo: expect.stringContaining("cooldown") });
    const golpe = { id: "TAIJ001R", nombre: "Golpe", apunta: false };
    expect(plan([golpe, golpe, golpe])).toEqual({ motivo: "Eso gasta 4 acciones y te quedan 3." });
  });
  it("si lo dejan inmovilizado, no se mueve", () => {
    const c = combate();
    const a = lanza(c);
    planearPJ(c, { reacciones: [{ ataque: a, defensa: "ninguna" }], mover: { x: 5, y: 0 } });
    pj(c).efectos.push({ nombre: "Inmovilización", valor: 5, nivel: null, turnos: 1 });
    expect((resolverAtaque(c, "Ren", "Shikaku", "ninguna") as { resumen: string }).resumen).toContain("no llega a moverse");
    expect(pj(c).pos).toEqual({ x: 0, y: 0 });
    expect(alLiberarse(c, pj(c))).toBeNull();
  });
});

describe("si no llegan las acciones, sobra lo último escrito (Ivan, 22-12-2026)", () => {
  const bloqueo = { clave: "ataque1", acciones: 1, movimiento: 1 };
  const tecnica = (n: number) => ({ clave: `accion${n}`, acciones: 1, movimiento: 0 });
  const mover = { clave: "mover", acciones: 0, movimiento: 1, moverse: true };
  const esquiva = { clave: "ataque2", acciones: 0, movimiento: 1, moverse: true };
  it("quita desde el final solo lo que gasta lo que falta", () => {
    const libres = { acciones: 3, movimiento: 3 };
    expect(loQueNoLlega([bloqueo, tecnica(0), tecnica(1), mover], libres)).toEqual([]);
    expect(loQueNoLlega([bloqueo, tecnica(0), tecnica(1), tecnica(2), mover], libres)).toEqual(["accion2"]);
    expect(loQueNoLlega([tecnica(0), tecnica(1), tecnica(2), bloqueo], libres)).toEqual(["ataque1"]);
  });
  it("movimiento, también con el tope de quien está inmovilizado unos segundos", () => {
    expect(loQueNoLlega([bloqueo, mover], { acciones: 3, movimiento: 1 })).toEqual(["mover"]);
    expect(loQueNoLlega([esquiva, bloqueo, mover], { acciones: 3, movimiento: 3, paraMoverse: 1 })).toEqual(["mover"]);
  });
});
