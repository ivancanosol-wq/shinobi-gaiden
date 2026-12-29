import { describe, expect, it } from "vitest";
import {
  buscarParticipante,
  conPendiente,
  declaraDespues,
  declararMovimiento,
  empezarCombate,
  enSuSegundo,
  esperarHasta,
  fijarCentro,
  gastarAccion,
  marcarSorpresa,
  motivoReaccion,
  movimientosLibres,
  ocultarse,
  ordenAlDeclarar,
  planearPJ,
  ponerEnSuSitio,
  prepararEscenario,
  recogerClavada,
  regenerarEnSuSegundo,
  registrarTecnica,
  resolverAtaque,
  tirarEmboscada,
  type Defensa,
  type LanzaPlan,
  type TecnicaLanzada,
} from "./combate.js";
import { anotarDeclaracion, cerrarTurno, faltaPorResolver, panelCombate } from "./turnos.js";
import { dondeSeCruzan } from "./combate/trayectoria.js";
import "./pruebas-sin-critico.js";

/** Ivan, 25-12-2026: 1 segundo = 1 acción y 1 de movimiento; se declara de menos a más iniciativa y se resuelve segundo a segundo. */
const at = { FUE: 14, DES: 14, CCK: 14, INT: 14 };
const cu = { velocidad: 10, sigilo: 10, salud: 40, tenketsu: 40 };
type E = [number, string][];
const tec = (id: string, efectos: E = [[10, "de Daño"]], mas: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre: id, naturaleza: "Ninjutsu", nivel: 1, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })), ...mas });
const kunai = (id: string, efectos?: E) => tec(id, efectos, { naturaleza: "Bukijutsu", arma: "arrojadiza", nivel: 0 });

/** Aiko (aliada) y Ren (rival), a 10 m del PJ y entre sí. `orden`: de quien declara primero al último. */
function duelo(orden = ["Aiko", "Ren", "Kaito"]) {
  const c = empezarCombate({ nombre: "Kaito", atributos: at, cuerpo: cu }, [{ nombre: "Ren", atributos: at, cuerpo: cu }, { nombre: "Aiko", atributos: at, cuerpo: cu, aliado: true }]);
  prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", x: 10, y: 0 }, { nombre: "Aiko", x: 10, y: 10 }] });
  c.iniciativas = Object.fromEntries(orden.map((n, i) => [n, 10 + i]));
  const de = (n: string) => buscarParticipante(c, n)!;
  const lanza = (n: string, t: TecnicaLanzada, a?: string, o: { segundo?: number; respuesta?: string } = {}) => {
    const p = de(n);
    if (o.segundo) expect(esperarHasta(c, p, o.segundo)).not.toHaveProperty("motivo");
    expect(gastarAccion(p)).toBeNull();
    if (a) t.tiro = { desde: { ...p.pos! }, hacia: { ...de(a).pos! } };
    registrarTecnica(p, t, { combate: c });
    anotarDeclaracion(c, p, { respuesta: o.respuesta });
  };
  const postura = (n: string) => {
    gastarAccion(de(n));
    registrarTecnica(de(n), { id: "DEFE101B", nombre: "Postura Defensiva", naturaleza: "Taijutsu", nivel: 1, efectos: [] }, { combate: c, porTurno: 25 });
  };
  const activa = (n: string, id: "DEFE001R" | "DEFE002R") => registrarTecnica(de(n), { id, nombre: id, naturaleza: "Taijutsu", nivel: 1, efectos: [] }, { combate: c });
  const da = (a: string, o: string, d: Defensa = "ninguna", tecnica?: string, mas = {}) => resolverAtaque(c, a, o, d, { tecnica, ...mas });
  const segundos = () => (c.pendientes ?? []).map((x) => [x.tecnica.id, x.segundo]);
  return { c, de, lanza, postura, activa, da, segundos };
}
const ok = <T extends object>(r: T | { motivo: string }): T => {
  expect(r).not.toHaveProperty("motivo");
  return r as T;
};

describe("moverse a un punto que no alcanza", () => {
  it("a quien lleva el narrador no se le rechaza: anda hacia ahí hasta donde le da; al jugador, sí", () => {
    const { c, de } = duelo();
    expect(ok(declararMovimiento(c, "Ren", { punto: { x: 30, y: 0 }, segundos: 3 })).resumen).toContain("se queda en 15 de los 20 m");
    expect(declararMovimiento(c, "Kaito", { punto: { x: 0, y: -30 }, segundos: 3 })).toEqual({ motivo: "Kaito llega a 15 m en 3 s y ese punto está a 30." });
    faltaPorResolver(c);
    cerrarTurno(c);
    expect(de("Ren").pos).toMatchObject({ x: 25, y: 0 });
  });
});

describe("el orden al declarar", () => {
  it("declara primero quien menos saca, y las invocaciones van con su dueño", () => {
    const { c, de } = duelo(["Ren", "Kaito", "Aiko"]);
    expect(ordenAlDeclarar(c).map((p) => p.nombre)).toEqual(["Ren", "Kaito", "Aiko"]);
    expect(declaraDespues(c, de("Kaito"), de("Ren"))).toBe(true);
    c.participantes.push({ ...structuredClone(de("Ren")), nombre: "Sapo", invocador: "Ren" });
    expect(declaraDespues(c, de("Kaito"), de("Sapo"))).toBe(true);
    expect(declaraDespues(c, de("Sapo"), de("Ren"))).toBe(false);
    expect(panelCombate(c)).toMatchObject({ orden: ["Ren", "Kaito", "Aiko"], despuesDeTi: [] });
  });
  it("emboscada: abre un bando el primer turno; después, por la Velocidad", () => {
    const { c, de } = duelo();
    de("Ren").cuerpo.velocidad = 14;
    tirarEmboscada(c, "rivales", (() => { const d = [0.9, 0]; return () => d.shift()!; })());
    expect(ordenAlDeclarar(c)[0]!.nombre).toBe("Ren");
    expect(ordenAlDeclarar(c, 2).at(-1)!.nombre).toBe("Ren");
  });
  it("lo de un NPC que declara antes espera al jugador; lo del que declara después se resuelve ya", () => {
    const { c, de, lanza } = duelo(["Aiko", "Kaito", "Ren"]);
    lanza("Aiko", kunai("K1"), "Ren", { respuesta: "r1" });
    lanza("Ren", kunai("K2"), "Kaito", { respuesta: "r1" });
    expect(conPendiente(c, de("Aiko"), de("Ren"), { respuesta: "r1" }, () => ({}))).toHaveProperty("motivo");
    expect(faltaPorResolver(c, "r1")).toMatch(/K2/);
    expect(faltaPorResolver(c, "r1")).not.toMatch(/K1/);
    ok(resolverAtaque(c, "Ren", "Kaito", "ninguna", { respuesta: "r1" }));
    expect(faltaPorResolver(c, "r1")).toBeNull();
  });
});

describe("segundo a segundo", () => {
  it("los controles sin daño (Kagemane, Agarre…) también ocupan su segundo y hay que resolverlos", () => {
    for (const [id, naturaleza] of [["NARA101B", "Yin"], ["TAIJ003R", "Taijutsu"], ["YIN001R", "Yin"], ["YAMA101B", "Yin"]] as const) {
      const { c, lanza, segundos } = duelo(["Ren", "Kaito", "Aiko"]);
      lanza("Ren", tec(id, [], { naturaleza }), "Kaito", { segundo: 2 });
      lanza("Ren", kunai("K"), "Kaito");
      expect(segundos()).toEqual([[id, 2], ["K", 3]]);
      expect(faltaPorResolver(c, "r2")).toMatch(id);
    }
  });
  it("no acepta moverse hacia algo que no existe", () => {
    const { c } = duelo();
    expect(declararMovimiento(c, "Ren", { hacia: "7.1, 7.7", segundos: 1 })).toEqual({ motivo: expect.stringMatching(/no es nadie/) });
    expect(c.movimientos ?? []).toEqual([]);
  });
  it("un golpe con 0 de Daño también es un ataque: queda pendiente y hay que resolverlo", () => {
    const { c, de, lanza, da } = duelo(["Ren", "Kaito", "Aiko"]);
    de("Ren").pos = { x: 6, y: 0 };
    ok(declararMovimiento(c, "Ren", { hacia: "Kaito", segundos: 1 }));
    lanza("Ren", tec("TAIJ001R", [[0, "de Daño"]], { naturaleza: "Taijutsu" }), "Kaito");
    expect(c.pendientes).toHaveLength(1);
    expect(faltaPorResolver(c, "r2")).toMatch(/TAIJ001R/);
    expect(ok(da("Ren", "Kaito"))).toMatchObject({ daño: 0 });
  });
  it("cada acción va en su segundo; esperar deja pasar una, y se resuelve por segundos", () => {
    const { da, lanza, segundos } = duelo();
    lanza("Aiko", kunai("A1"), "Ren");
    lanza("Aiko", kunai("A2"), "Ren");
    lanza("Kaito", kunai("K2"), "Ren", { segundo: 2 });
    lanza("Ren", tec("KATO001R"), "Kaito");
    expect(segundos()).toEqual([["A1", 1], ["KATO001R", 1], ["A2", 2], ["K2", 2]]);
    expect(da("Kaito", "Ren")).toEqual({ motivo: expect.stringMatching(/segundo a segundo: antes va A1/) });
  });
  it("esperar gasta la acción que deja pasar; con menos de 3, elige el segundo", () => {
    const { c, de, lanza, segundos } = duelo();
    lanza("Kaito", kunai("K"), "Ren", { segundo: 3 });
    expect(gastarAccion(de("Kaito"))).toMatch(/ya ha hecho sus 3/);
    de("Ren").aturdido = true;
    lanza("Ren", kunai("R"), "Kaito", { segundo: 2 });
    expect(segundos()).toEqual([["R", 2], ["K", 3]]);
    expect(esperarHasta(c, de("Aiko"), 4)).toHaveProperty("motivo");
  });
  it("«si bloquea, bloquearía los dos»: lo del mismo segundo se para con una defensa; lo de otro, con otra", () => {
    const { de, lanza, activa, da } = duelo(["Aiko", "Kaito", "Ren"]);
    lanza("Aiko", kunai("A1"), "Ren");
    lanza("Kaito", kunai("K1"), "Ren");
    lanza("Kaito", kunai("K2"), "Ren");
    activa("Ren", "DEFE002R");
    ok(da("Aiko", "Ren", "bloqueo"));
    ok(da("Kaito", "Ren", "bloqueo", "K1"));
    expect([de("Ren").acciones, movimientosLibres(de("Ren"))]).toEqual([1, 2]);
    ok(da("Kaito", "Ren", "bloqueo", "K2"));
    expect([de("Ren").acciones, movimientosLibres(de("Ren"))]).toEqual([2, 1]);
  });
  it("en el mismo segundo salen los dos: el kunai lo tumba y su bola de fuego sale; lo del siguiente, no", () => {
    const { c, de, lanza, da } = duelo(["Ren", "Kaito", "Aiko"]);
    lanza("Ren", tec("KATO001R"), "Kaito");
    lanza("Ren", tec("KATO002R"), "Kaito");
    lanza("Kaito", kunai("K", [[9999, "de Daño"]]), "Ren");
    const [fuego, k, otro] = c.pendientes!;
    c.pendientes = [k!, fuego!, otro!];
    const r = ok(da("Kaito", "Ren"));
    expect(r.resumen).toMatch(/KATO002R de Ren no llega a salir/);
    expect(c.pendientes!.filter((x) => x.atacante === "Ren").map((x) => x.tecnica.id)).toEqual(["KATO001R"]);
    expect(faltaPorResolver(c)).toMatch(/KATO001R/);
    expect(ok(da("Ren", "Kaito")).daño).toBe(10);
    expect(de("Kaito").vida).toBe(de("Kaito").vidaMax - 10);
  });
});

describe("el movimiento, a la vez", () => {
  it("«si te inmovilizan en el 1 y te mueves en el 2 no te llegas a mover; al revés, sí». Sus acciones siguen", () => {
    const red: E = [[30, "de Inmovilización"]];
    const uno = duelo(["Ren", "Kaito", "Aiko"]);
    uno.lanza("Ren", tec("X1"), "Kaito");
    uno.lanza("Ren", tec("X2"), "Kaito");
    ok(declararMovimiento(uno.c, "Ren", { punto: { x: 10, y: -4 }, segundos: 1, desde: 2 }));
    uno.lanza("Aiko", tec("RED", red));
    uno.c.pendientes = [uno.c.pendientes!.find((x) => x.tecnica.id === "RED")!, ...uno.c.pendientes!.filter((x) => x.tecnica.id !== "RED")];
    ok(uno.da("Aiko", "Ren"));
    ok(uno.da("Ren", "Kaito", "ninguna", "X1"));
    expect(uno.de("Ren").pos).toMatchObject({ x: 10, y: 0 });
    expect(uno.c.pendientes!.map((x) => x.tecnica.id)).toContain("X2");
    ok(uno.da("Ren", "Kaito", "ninguna", "X2"));
    const dos = duelo(["Ren", "Kaito", "Aiko"]);
    ok(declararMovimiento(dos.c, "Ren", { punto: { x: 10, y: -4 }, segundos: 1 }));
    dos.lanza("Aiko", tec("RED", red), undefined, { segundo: 2 });
    ok(dos.da("Aiko", "Ren"));
    expect(dos.de("Ren").pos).toMatchObject({ x: 10, y: -4 });
  });
  it("andar no libra de lo que llega en ese segundo; de lo del siguiente, sí", () => {
    const a = duelo(["Ren", "Kaito", "Aiko"]);
    a.lanza("Kaito", kunai("K"), "Ren");
    ok(declararMovimiento(a.c, "Ren", { punto: { x: 10, y: -4 }, segundos: 1 }));
    expect(ok(a.da("Kaito", "Ren")).daño).toBe(10);
    expect(a.de("Ren").pos).toMatchObject({ x: 10, y: -4 });
    const b = duelo(["Ren", "Kaito", "Aiko"]);
    b.lanza("Kaito", kunai("K"), "Ren", { segundo: 2 });
    ok(declararMovimiento(b.c, "Ren", { punto: { x: 10, y: -4 }, segundos: 1 }));
    expect(faltaPorResolver(b.c)).toBeNull();
    expect(cerrarTurno(b.c).avisos.join(" ")).toMatch(/Segundo 1: Ren se mueve hasta \(10, -4\)/);
    expect(b.de("Ren").vida).toBe(b.de("Ren").vidaMax);
  });
  it("contra alguien que corre, quien declara después apunta a donde estará; quien declara antes o no le ve correr, a donde está", () => {
    const tiro = (orden: string[], mas: { centro?: string; oculto?: boolean } = {}) => {
      const { c, de, lanza, da } = duelo(orden);
      de("Kaito").pos = { x: 0, y: 8 };
      ok(declararMovimiento(c, "Kaito", { segundos: 2, punto: { x: 0, y: 1 } }));
      if (mas.oculto) ocultarse(c, de("Kaito"), de("Ren"));
      de("Aiko").pos = { x: -30, y: 30 };
      de("Aiko").escapado = true;
      lanza("Ren", kunai("K"), undefined, { segundo: 2 });
      if (mas.centro) ok(fijarCentro(c, de("Ren"), mas.centro));
      return { hacia: de("Ren").ultima!.tiro!.hacia, da };
    };
    const ve = tiro(["Kaito", "Ren", "Aiko"]);
    expect(ve.hacia).toMatchObject({ x: 0, y: 1 });
    ok(ve.da("Ren", "Kaito"));
    expect(tiro(["Kaito", "Ren", "Aiko"], { centro: "Kaito" }).hacia).toMatchObject({ x: 0, y: 1 });
    expect(tiro(["Kaito", "Ren", "Aiko"], { centro: "3, 3" }).hacia).toMatchObject({ x: 3, y: 3 });
    expect(tiro(["Ren", "Kaito", "Aiko"]).hacia).toMatchObject({ x: 0, y: 8 });
    expect(tiro(["Kaito", "Ren", "Aiko"], { oculto: true }).hacia).toMatchObject({ x: 0, y: 8 });
  });
  it("dos golpes en el mismo segundo: a quien se le viene encima le alcanza; quien se va recibe el que ya le llegaba", () => {
    const golpe = (id: string) => tec(id, [[6, "de Daño"]], { naturaleza: "Taijutsu" });
    const prueba = (x: number, hacia: string) => {
      const { c, de, lanza, da } = duelo(["Ren", "Kaito", "Aiko"]);
      de("Ren").pos = { x, y: 0 };
      lanza("Ren", golpe("TAIJ001R"));
      lanza("Kaito", golpe("TAIJ002R"));
      ok(declararMovimiento(c, "Kaito", { segundos: 1, ...(hacia ? { hacia } : { alejarse_de: "Ren" }) }));
      return { c, de, da };
    };
    const cerca = prueba(4, "Ren");
    ok(cerca.da("Ren", "Kaito", "ninguna", "TAIJ001R"));
    ok(cerca.da("Kaito", "Ren", "ninguna", "TAIJ002R"));
    expect(cerca.de("Kaito").vida).toBeLessThan(cerca.de("Kaito").vidaMax);
    expect(cerca.de("Ren").vida).toBeLessThan(cerca.de("Ren").vidaMax);
    const lejos = prueba(1.5, "");
    ok(lejos.da("Ren", "Kaito", "ninguna", "TAIJ001R"));
    expect(lejos.de("Kaito").vida).toBeLessThan(lejos.de("Kaito").vidaMax);
  });
  it("lo que lanza sale de donde está en ese segundo; cruzar una línea cuenta si es en su segundo", () => {
    const { c, de, lanza } = duelo(["Ren", "Kaito", "Aiko"]);
    lanza("Kaito", kunai("K"), "Ren");
    planearPJ(c, { reacciones: [], mover: { x: 0, y: 4 }, cuando: "antes" });
    lanza("Aiko", kunai("Q"), "Ren", { segundo: 2 });
    ok(resolverAtaque(c, "Kaito", "Ren", "ninguna"));
    expect(c.pendientes!.find((x) => x.tecnica.id === "K")!.tecnica.tiro!.desde).toMatchObject({ x: 0, y: 4 });
    expect(de("Kaito").pos).toMatchObject({ x: 0, y: 4 });
    // Dos en la misma línea: pasa por ella en el 1 (sin riesgo) o en el 2 (se lo cruza).
    for (const [desde, cruza] of [[1, false], [2, true]] as const) {
      const x = duelo(["Ren", "Kaito", "Aiko"]);
      x.lanza("Kaito", kunai("K"), "Ren", { segundo: 2 });
      x.de("Aiko").pos = { x: 5, y: 2 };
      ok(declararMovimiento(x.c, "Aiko", { punto: { x: 5, y: -2.5 }, segundos: 1, desde }));
      if (cruza) expect(faltaPorResolver(x.c)).toMatch(/contra Aiko/);
      else ok(x.da("Kaito", "Ren"));
      expect(!!x.c.pendientes?.[0]?.cruzan?.includes("Aiko")).toBe(cruza);
    }
  });
  it("el plan del jugador reparte sus segundos: los que no usa para defenderse", () => {
    const { c, lanza, activa } = duelo(["Ren", "Kaito", "Aiko"]);
    lanza("Ren", tec("X"), "Kaito");
    activa("Kaito", "DEFE001R");
    const id = c.pendientes![0]!.id!;
    ok(planearPJ(c, { reacciones: [{ ataque: id, defensa: "esquiva", hacia: { x: 0, y: 3 } }], mover: { x: 0, y: 12 }, cuando: "antes" }));
    expect(c.movimientos!.map((m) => m.segundo)).toEqual([2, 3]);
    ok(planearPJ(c, { reacciones: [], mover: { x: 0, y: 4 }, cuando: "despues" }));
    expect(c.movimientos!.map((m) => m.segundo)).toEqual([3]);
    // Esperar deja pasar acciones.
    const t = (segundo?: number) => ({ id: "BUKI002R", nombre: "Kunai", apunta: false, ...(segundo ? { segundo } : {}) });
    ok(planearPJ(c, { reacciones: [], acciones: [t(3)] }));
    expect(c.movimientos).toBeUndefined();
    expect(planearPJ(c, { reacciones: [], acciones: [t(3), t()] })).toEqual({ motivo: "Eso gasta 4 acciones y te quedan 3." });
  });
});

describe("Postura Defensiva", () => {
  it("quien declara antes no puede reaccionar; en Postura, esquiva solo sin gastar acciones ni movimiento", () => {
    const { de, lanza, postura, activa, da } = duelo(["Kaito", "Ren", "Aiko"]);
    activa("Kaito", "DEFE001R");
    lanza("Ren", kunai("R"), "Kaito");
    expect(da("Ren", "Kaito", "esquiva")).toEqual({ motivo: expect.stringMatching(/Kaito declaró antes que Ren/) });
    Object.assign(de("Kaito"), { cooldowns: {}, esquiva: null });
    postura("Kaito");
    const { chakra, pos } = structuredClone(de("Kaito"));
    const r = ok(da("Ren", "Kaito"));
    expect(r).toMatchObject({ daño: 0, resumen: expect.stringMatching(/en Postura Defensiva, esquiva solo/) });
    expect([de("Kaito").acciones, movimientosLibres(de("Kaito"))]).toEqual([1, 3]);
    expect(de("Kaito").chakra).toBe(chakra - 20);
    expect(de("Kaito").pos).not.toEqual(pos);
  });
  it("sin potencial, o si no puede esquivarlo, bloquea solo; y así cada ataque del turno", () => {
    const { de, lanza, postura, da } = duelo(["Kaito", "Ren", "Aiko"]);
    postura("Kaito");
    const potencial = 4; // MDES + MINT con 14
    const golpe = (id: string) => tec(id, [[20, "de Daño"]], { nivel: 1 });
    lanza("Ren", { ...golpe("F"), nivel: 3 }, "Kaito");
    expect(ok(da("Ren", "Kaito", "ninguna", "F")).resumen).toMatch(/bloquea solo/);
    expect(de("Kaito").esquiva).toBeNull();
    de("Kaito").pos = { x: 0, y: 0 };
    lanza("Ren", golpe("G"), "Kaito");
    expect(ok(da("Ren", "Kaito", "ninguna", "G")).resumen).toMatch(/esquiva solo/);
    expect(de("Kaito").esquiva!.potencial).toBeLessThanOrEqual(potencial);
    de("Kaito").esquiva!.potencial = 0;
    lanza("Ren", golpe("H"), "Kaito");
    expect(ok(da("Ren", "Kaito", "ninguna", "H")).resumen).toMatch(/bloquea solo/);
    expect([de("Kaito").acciones, movimientosLibres(de("Kaito"))]).toEqual([1, 3]);
  });
  it("inmovilizado no se defiende, y al turno siguiente ya no está", () => {
    const { c, de, lanza, postura, da } = duelo(["Kaito", "Ren", "Aiko"]);
    postura("Kaito");
    de("Kaito").efectos.push({ nombre: "Inmovilización", valor: 5, nivel: null, turnos: null });
    lanza("Ren", kunai("R"), "Kaito");
    expect(ok(da("Ren", "Kaito")).daño).toBe(10);
    cerrarTurno(c);
    expect(de("Kaito").mantenidas).toEqual([]);
  });
  it("también puede usarla quien declara el último, y elegir otra defensa", () => {
    const { de, lanza, postura, activa, da } = duelo(["Ren", "Aiko", "Kaito"]);
    lanza("Ren", kunai("R"), "Kaito");
    postura("Kaito");
    activa("Kaito", "DEFE002R");
    // La acción de ese segundo ya la ha gastado en la Postura: bloquear a mano, no; esquivar, sí.
    expect(da("Ren", "Kaito", "bloqueo")).toEqual({ motivo: expect.stringMatching(/ya ha gastado su acción del segundo 1/) });
    activa("Kaito", "DEFE001R");
    expect(ok(da("Ren", "Kaito", "esquiva")).resumen).not.toMatch(/solo/);
    expect([de("Kaito").acciones, movimientosLibres(de("Kaito"))]).toEqual([1, 2]);
  });
});

/** Ivan, 26-12-2026: bloquear gasta la acción y el movimiento de su segundo, y regenerar Chakra, 1 acción sin defenderse en ese segundo. */
describe("bloquear gasta la acción de su segundo", () => {
  const T = (segundo?: number, id = "T"): LanzaPlan => ({ id, nombre: id, apunta: false, ...(segundo ? { segundo } : {}) });
  /** Ren le lanza uno en cada uno de esos segundos; Kaito declara el último y tiene activo el Bloqueo. */
  const bajoFuego = (...en: number[]) => {
    const d = duelo(["Aiko", "Ren", "Kaito"]);
    for (const s of en) d.lanza("Ren", kunai(`R${s}`), "Kaito", { segundo: s });
    d.activa("Kaito", "DEFE002R");
    return { ...d, id: (s: number) => d.c.pendientes!.find((x) => x.tecnica.id === `R${s}`)!.id! };
  };
  it("quien espera al 3 puede bloquear en el 2, y no le queda nada más", () => {
    const { de, lanza, da } = bajoFuego(2);
    lanza("Kaito", tec("K"), "Ren", { segundo: 3 });
    expect(ok(da("Ren", "Kaito", "bloqueo", "R2")).daño).toBe(0);
    expect(de("Kaito").saltados).toEqual([1]);
    expect(gastarAccion(de("Kaito"))).toMatch(/ya ha hecho sus 3/);
  });
  it("en el segundo en que ya ha lanzado algo no bloquea, pero sí esquiva", () => {
    const { lanza, activa, da } = bajoFuego(1);
    lanza("Kaito", tec("K"), "Ren");
    expect(da("Ren", "Kaito", "bloqueo", "R1")).toEqual({ motivo: expect.stringMatching(/acción del segundo 1/) });
    activa("Kaito", "DEFE001R");
    ok(da("Ren", "Kaito", "esquiva", "R1"));
  });
  it("lo que lanza después de bloquear va en los segundos que quedan", () => {
    const { de, lanza, da, segundos } = bajoFuego(2);
    ok(da("Ren", "Kaito", "bloqueo", "R2"));
    expect(de("Kaito").acciones).toBe(2);
    lanza("Kaito", tec("K"), "Ren");
    expect(segundos()).toContainEqual(["K", 3]);
  });
  it("deshacer la espera devuelve sus segundos; el turno siguiente empieza limpio", () => {
    const { c, de } = duelo();
    const r = ok(esperarHasta(c, de("Kaito"), 3)) as { deshacer: () => void };
    expect(de("Kaito").saltados).toEqual([1, 2]);
    r.deshacer();
    expect([de("Kaito").acciones ?? 0, de("Kaito").saltados]).toEqual([0, undefined]);
    esperarHasta(c, de("Kaito"), 3);
    cerrarTurno(c);
    expect(de("Kaito").saltados).toBeUndefined();
  });
  it("con la acción de más del crítico de iniciativa, también bloquea en un segundo ya usado", () => {
    const { de, lanza, da } = bajoFuego(1);
    de("Kaito").accionExtra = 1;
    lanza("Kaito", tec("K"), "Ren");
    ok(da("Ren", "Kaito", "bloqueo", "R1"));
    expect(de("Kaito").acciones).toBe(2);
  });
  it("el plan pone lo que lanza alrededor de los bloqueos", () => {
    const { c, id } = bajoFuego(2);
    const reacciones = [{ ataque: id(2), defensa: "bloqueo" as const }];
    ok(planearPJ(c, { reacciones, acciones: [T(undefined, "A"), T(undefined, "B")] }));
    expect(c.planPJ!.acciones!.map((t) => t.segundo)).toEqual([undefined, 3]);
    // Esperar al 3 y bloquear en el 2: antes contaba dos veces ese segundo.
    ok(planearPJ(c, { reacciones, acciones: [T(3)] }));
    // Pide lanzarla en el que bloquea: va en el siguiente.
    ok(planearPJ(c, { reacciones, acciones: [T(2)] }));
    expect(c.planPJ!.acciones![0]!.segundo).toBe(3);
    expect(planearPJ(c, { reacciones, acciones: [T(undefined, "A"), T(undefined, "B"), T(undefined, "C")] })).toEqual({ motivo: "Eso gasta 4 acciones y te quedan 3." });
  });
  it("bloquea en el 1 y se defiende del 2 con una técnica; las dos cosas en el mismo segundo, no", () => {
    const { c, id } = bajoFuego(1, 2);
    ok(planearPJ(c, { reacciones: [{ ataque: id(1), defensa: "bloqueo" }, { ataque: id(2), defensa: "tecnica", lanza: T() }] }));
    expect(c.planPJ!.reacciones[1]!.lanza!.segundo).toBe(2);
    const dos = bajoFuego(1);
    dos.lanza("Aiko", kunai("A"), "Kaito");
    const a = dos.c.pendientes!.find((x) => x.tecnica.id === "A")!;
    a.atacante = "Ren";
    expect(planearPJ(dos.c, { reacciones: [{ ataque: dos.id(1), defensa: "bloqueo" }, { ataque: a.id!, defensa: "tecnica", lanza: T() }] })).toEqual({ motivo: expect.stringMatching(/una sola acción/) });
  });
  it("solo se concentra cuando ya no le queda nada que bloquear, y una técnica de dos acciones no se parte", () => {
    expect(enSuSegundo([{ id: "CONCENTRARSE", cantidad: 1 }], [2])).toEqual([{ gasta: 2, desde: 3, segundo: 3 }]);
    expect(enSuSegundo([{ id: "T", atar: 1 }], [1])).toEqual([{ gasta: 2, desde: 2, segundo: 3 }]);
    expect(enSuSegundo([{ id: "T", atar: 1 }], [2])[0]).toMatchObject({ gasta: 3, desde: 3 });
    expect(enSuSegundo([{ id: "T" }, { id: "T", segundo: 3 }, { id: "T", clon: "Clon 1" }])).toEqual([{ gasta: 1, desde: 1, segundo: 1 }, { gasta: 2, desde: 3, segundo: 3 }, { gasta: 0, desde: 1, segundo: 1 }]);
  });
});

describe("regenerar Chakra gasta 1 acción y ese segundo no se defiende", () => {
  it("ni esquiva, ni bloquea, ni le defiende la Postura; en los demás segundos, sí", () => {
    const { c, de, lanza, postura, da } = duelo(["Kaito", "Aiko", "Ren"]);
    postura("Kaito");
    // Sin Esquiva, bloquea y sigue en su sitio.
    de("Kaito").cooldowns.DEFE001R = 5;
    de("Kaito").chakra = 100;
    expect(regenerarEnSuSegundo(c, de("Kaito"))).toMatchObject({ ganado: 160, segundo: 2 });
    expect(de("Kaito").acciones).toBe(2);
    lanza("Ren", kunai("R1"), "Kaito");
    lanza("Ren", kunai("R2"), "Kaito");
    expect(ok(da("Ren", "Kaito", "ninguna", "R1")).daño).toBe(0);
    expect(ok(da("Ren", "Kaito", "ninguna", "R2")).daño).toBe(10);
  });
  it("quien declara el último tampoco: va en el siguiente a los que ya se ha defendido", () => {
    const { c, de, lanza, activa, da } = duelo(["Aiko", "Ren", "Kaito"]);
    lanza("Ren", kunai("R1"), "Kaito");
    lanza("Ren", kunai("R2"), "Kaito");
    activa("Kaito", "DEFE001R");
    ok(da("Ren", "Kaito", "esquiva", "R1"));
    de("Kaito").chakra = 100;
    expect(regenerarEnSuSegundo(c, de("Kaito")).segundo).toBe(2);
    for (const d of ["esquiva", "bloqueo"] as const) expect(da("Ren", "Kaito", d, "R2")).toEqual({ motivo: expect.stringMatching(/regenera Chakra en el segundo 2/) });
    cerrarTurno(c);
    expect(de("Kaito").regeneraEn).toBeUndefined();
  });
  it("sin acciones no regenera, y si falla no gasta nada", () => {
    const { c, de } = duelo();
    de("Ren").acciones = 3;
    expect(() => regenerarEnSuSegundo(c, de("Ren"))).toThrow(/no le quedan acciones/);
    de("Aiko").regenerado = true;
    expect(() => regenerarEnSuSegundo(c, de("Aiko"), {}, 3)).toThrow(/ya ha regenerado/);
    expect(de("Aiko").acciones ?? 0).toBe(0);
  });
});

describe("fallos de los combates de prueba (25-12-2026)", () => {
  it("a quien se cubre en ese segundo le alcanza antes, y el tiro va a donde estaba (Ivan, 26-12-2026)", () => {
    for (const [segundo, da] of [[1, true], [2, false]] as const) {
      const d = duelo(["Kaito", "Ren", "Aiko"]);
      d.c.mapa!.elementos.push({ nombre: "Poste", tipo: "obstaculo", x: 1, y: 2, radio: 0.4, altura: 4 });
      declararMovimiento(d.c, "Kaito", { segundos: 1, punto: { x: 0, y: 2.2 } });
      d.lanza("Ren", kunai("R"), undefined, { segundo });
      fijarCentro(d.c, d.de("Ren"), "Kaito");
      const x = d.c.pendientes![0]!;
      expect(x.tecnica.tiro!.hacia).toMatchObject({ x: 0, y: 2.2 });
      const r = ok(d.da("Ren", "Kaito"));
      expect(r.receptor).toBe(da ? "Kaito" : null);
      expect(x.tecnica.tiro!.hacia).toMatchObject({ x: 0, y: da ? 0 : 2.2 });
    }
  });
  it("lo que se queda corto al declararse se mide en su segundo, cuando ya se han movido los dos", () => {
    const { c, de, lanza, da } = duelo(["Ren", "Kaito", "Aiko"]);
    ok(declararMovimiento(c, "Kaito", { hacia: "Ren", segundos: 1 }));
    ok(declararMovimiento(c, "Ren", { hacia: "Kaito", segundos: 1 }));
    const corto = (id: string) => kunai(id, [[10, "de Daño"], [4, "de Rango"]]);
    const declara = (a: string, o: string) => {
      const volver = ponerEnSuSitio(c, de(a), 2);
      lanza(a, corto(a), o, { segundo: 2 });
      volver();
    };
    declara("Kaito", "Ren");
    declara("Ren", "Kaito");
    expect(ok(da("Kaito", "Ren"))).toMatchObject({ daño: 10, receptor: "Ren" });
    expect(ok(da("Ren", "Kaito"))).toMatchObject({ daño: 10, receptor: "Kaito" });
    expect(de("Kaito").pos!.x).toBeGreaterThan(0);
  });
  it("dos armas que chocan en el aire se gastan las dos, y solo si van en el mismo segundo", () => {
    const { lanza, da, de, c } = duelo(["Ren", "Kaito", "Aiko"]);
    const arma = (id: string) => ({ ...kunai(id), tamanos: [1] });
    lanza("Ren", arma("R1"), "Kaito");
    lanza("Ren", arma("R2"), "Kaito");
    lanza("Kaito", arma("K1"), "Ren");
    expect(ok(da("Ren", "Kaito", "choque", "R1")).resumen).toMatch(/se desvían todas/);
    expect(da("Kaito", "Ren")).toEqual({ motivo: expect.stringMatching(/ya ha chocado/) });
    lanza("Kaito", arma("K3"), "Ren", { segundo: 3 });
    expect(da("Ren", "Kaito", "choque", "R2")).toEqual({ motivo: expect.stringMatching(/sale en el segundo 3 y R2 llega en el 2/) });
    expect(ok(da("Ren", "Kaito", "ninguna", "R2")).daño).toBe(10);
    ok(da("Kaito", "Ren"));
    expect([de("Ren").vida, faltaPorResolver(c)]).toEqual([de("Ren").vidaMax - 10, null]);
  });
});

describe("las armas que se desvían al chocar caen al suelo (Ivan, 25-12-2026)", () => {
  const arma = (id: string, arrojadas: string[], tamanos = arrojadas.map(() => 1)): TecnicaLanzada => ({ ...kunai(id), tamanos, arrojadas });
  it("de frente, a medio camino; se pueden recoger y no caen otra vez al cerrar el turno", () => {
    const { c, de, lanza, da } = duelo(["Ren", "Kaito", "Aiko"]);
    lanza("Ren", arma("R", ["Kunai con Hilo metálico"]), "Kaito");
    // Kaito tira Sigilo para ver el hilo: aquí lo ve siempre.
    de("Ren").ultima!.hiloVisto = true;
    lanza("Kaito", arma("K", ["Shuriken"]), "Ren");
    expect(ok(da("Ren", "Kaito", "choque"))).toMatchObject({ daño: 0, resumen: expect.stringMatching(/se desvían todas\. Kunai con Hilo metálico de Ren, en el suelo, en \(5, 0\)\. Shuriken de Kaito, en el suelo, en \(5, 0\)\./) });
    cerrarTurno(c);
    expect(c.clavadas).toMatchObject([{ de: "Ren", x: 5, y: 0 }, { de: "Kaito", x: 5, y: 0 }]);
    de("Kaito").pos = { x: 4, y: 0 };
    ok(recogerClavada(c, de("Kaito"), 1));
    expect(c.clavadas).toHaveLength(1);
  });
  it("como reacción también, y la que sigue y da no cae", () => {
    const { c, de, lanza, da } = duelo(["Ren", "Kaito", "Aiko"]);
    lanza("Ren", arma("R", ["Fūma Shuriken"], [3]), "Kaito");
    registrarTecnica(de("Kaito"), arma("K", ["Kunai", "Shuriken"]), { combate: c });
    anotarDeclaracion(c, de("Kaito"), { reaccion: true });
    expect(ok(da("Ren", "Kaito", "choque"))).toMatchObject({ receptor: "Kaito", daño: 10 });
    cerrarTurno(c);
    expect(c.clavadas!.map((k) => k.nombre)).toEqual(["Kunai", "Shuriken"]);
  });
  it("si las líneas se cortan, donde se cortan", () => {
    expect(dondeSeCruzan({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 6, y: 6 }, { x: 6, y: 0 })).toEqual({ x: 6, y: 0 });
    expect(dondeSeCruzan({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 0 })).toEqual({ x: 5, y: 0 });
  });
});

describe("un arma que no ha visto venir (Ivan, 25-12-2026)", () => {
  const arma = (id: string): TecnicaLanzada => ({ ...kunai(id), tamanos: [1], arrojadas: ["Kunai"] });
  it("no se puede desviar, ni como reacción ni con lo que ya había lanzado; si la detecta, sí", () => {
    for (const visto of [false, true]) {
      const { c, de, lanza, da } = duelo(["Ren", "Kaito", "Aiko"]);
      lanza("Ren", arma("R"), "Kaito");
      if (!visto) marcarSorpresa(c, "Ren", "Kaito", 5);
      const no = motivoReaccion(c, de("Kaito"), arma("K"));
      lanza("Kaito", arma("K"), "Ren");
      const r = da("Ren", "Kaito", "choque");
      if (visto) {
        expect(no).toBeNull();
        expect(ok(r).resumen).toMatch(/se desvían todas/);
        continue;
      }
      expect(no).toMatch(/no ha visto venir R de Ren/);
      expect(r).toEqual({ motivo: expect.stringMatching(/no ha visto venir R de Ren.*«ninguna»/) });
      expect(ok(da("Ren", "Kaito")).daño).toBe(10);
      expect(ok(da("Kaito", "Ren")).daño).toBe(10);
    }
  });
  it("la sorpresa es del ataque oculto, no de otro que sí se ve", () => {
    const { c, de, lanza, da } = duelo(["Ren", "Kaito", "Aiko"]);
    lanza("Ren", arma("R1"), "Kaito");
    lanza("Ren", arma("R2"), "Kaito");
    marcarSorpresa(c, "Ren", "Kaito", 5);
    lanza("Kaito", arma("K1"), "Ren");
    lanza("Kaito", arma("K2"), "Ren");
    expect(ok(da("Ren", "Kaito", "choque", "R1")).resumen).toMatch(/se desvían todas/);
    expect(de("Kaito").sorpresa).toBeDefined();
    expect(da("Ren", "Kaito", "choque", "R2")).toHaveProperty("motivo");
    ok(da("Ren", "Kaito", "ninguna", "R2"));
    expect(de("Kaito").sorpresa).toBeUndefined();
  });
  it("tampoco se puede bloquear ni esquivar, ni con la Postura Defensiva", () => {
    const { c, de, lanza, postura, activa, da } = duelo(["Ren", "Kaito", "Aiko"]);
    const prepara = () => {
      lanza("Ren", arma("R"), "Kaito");
      marcarSorpresa(c, "Ren", "Kaito", 1);
    };
    activa("Kaito", "DEFE002R");
    prepara();
    expect(da("Ren", "Kaito", "bloqueo")).toEqual({ motivo: expect.stringMatching(/no puede esquivarlo, bloquearlo/) });
    de("Kaito").esquiva = { nivel: 3, potencial: 30 };
    expect(da("Ren", "Kaito", "esquiva")).toEqual({ motivo: expect.stringMatching(/no puede esquivarlo/) });
    de("Kaito").esquiva = null;
    expect(movimientosLibres(de("Kaito"))).toBe(3);
    expect(ok(da("Ren", "Kaito")).daño).toBe(10);
    postura("Kaito");
    prepara();
    expect(ok(da("Ren", "Kaito"))).toMatchObject({ daño: 10, resumen: expect.stringMatching(/^Kaito no ha visto venir .*no puede esquivarlo/) });
  });
});
