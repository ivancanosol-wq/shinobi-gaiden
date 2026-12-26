import { afterEach, describe, expect, it, vi } from "vitest";
import { aCiegas, avanzar, buscarParticipante, declararMovimiento, empezarCombate, finDeTurno, ocultoPara, ponerNube, prepararEscenario, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";
import { anotarDeclaracion } from "./turnos.js";
import "./pruebas-sin-critico.js";

/** Normas 13.6 (Ivan, 26-12-2026): meterse en el humo o la niebla densa da una tirada de Sigilo gratis. */
const at = { FUE: 14, DES: 14, CCK: 14, INT: 14 };
const cu = { velocidad: 10, sigilo: 10, salud: 40, tenketsu: 40 };
const kunai = (): TecnicaLanzada => ({ id: "BUKI002R", nombre: "Kunai", naturaleza: "Bukijutsu", nivel: 1, arma: "arrojadiza", tamanos: [1], proyectiles: 1, efectos: [{ valor: 10, tipo: "de Daño" }, { valor: 40, tipo: "de Rango" }] });
const campo = (sigilo = 100, tipo: "humo" | "niebla" | "niebla_clara" = "humo") => {
  const c = empezarCombate({ nombre: "Tak", atributos: at, cuerpo: cu }, [{ nombre: "Haruki", atributos: at, cuerpo: cu }]);
  prepararEscenario(c, { posiciones: [{ nombre: "Tak", x: 0, y: 0 }, { nombre: "Haruki", x: 0, y: 12 }], elementos: [] });
  c.iniciativas = { Tak: 10, Haruki: 20 };
  const tak = buscarParticipante(c, "Tak")!;
  const haruki = buscarParticipante(c, "Haruki")!;
  tak.cuerpoActual.sigilo = sigilo;
  const nube = (x: number, segundo: number, radio = 2) => ponerNube(c, tak, { tipo, tecnica: "Humo", origen: "HUMO", turnos: 2, centro: { x, y: 0 }, radio, puesta: { turno: c.turno, segundo } });
  const lanza = (segundo: number) => {
    haruki.acciones = segundo;
    registrarTecnica(haruki, kunai(), { combate: c });
    anotarDeclaracion(c, haruki, {});
    return c.pendientes!.at(-1)!;
  };
  return { c, tak, haruki, nube, lanza };
};
afterEach(() => vi.restoreAllMocks());

describe("meterse en el humo", () => {
  it("entra en el segundo 2 y le lanzan en el 3: el kunai va al borde, donde lo vio, sin gastar acción", () => {
    const { c, tak, haruki, nube, lanza } = campo();
    nube(5, 1);
    declararMovimiento(c, "Tak", { punto: { x: 5, y: 0 }, segundos: 1, desde: 2 });
    const x = lanza(3);
    expect(x.tecnica.tiro!.hacia).toMatchObject({ x: 5, y: 0 });
    expect(resolverAtaque(c, "Haruki", "Tak", "ninguna")).toMatchObject({ falla: true, daño: 0 });
    expect(x.tecnica.tiro!.hacia).toMatchObject({ x: 3, y: 0 });
    expect(ocultoPara(haruki, tak)).toMatchObject({ visto: { x: 3, y: 0 }, humo: true });
    expect([tak.acciones ?? 0, tak.hides ?? 0]).toEqual([0, 0]);
    expect(aCiegas(c, haruki, tak, { ...kunai(), id: "NARA001R", arma: undefined, naturaleza: "Ninjutsu" })).toContain("necesita verlo");
  });
  it("lo del segundo en que entra andando le alcanza antes de cubrirse (Ivan, 26-12-2026)", () => {
    const { c, tak, haruki, nube, lanza } = campo();
    nube(5, 1);
    declararMovimiento(c, "Tak", { punto: { x: 5, y: 0 }, segundos: 1, desde: 2 });
    lanza(2);
    expect(resolverAtaque(c, "Haruki", "Tak", "ninguna")).toMatchObject({ receptor: "Tak", daño: 10 });
    expect(ocultoPara(haruki, tak)).toBeNull();
    avanzar(c, { cierre: true });
    expect(ocultoPara(haruki, tak)).toMatchObject({ visto: { x: 3, y: 0 } });
  });
  it("si lo descubren, o con niebla clara, le apuntan como siempre", () => {
    for (const { c, nube, lanza } of [campo(-100), campo(100, "niebla_clara")]) {
      nube(5, 1);
      declararMovimiento(c, "Tak", { punto: { x: 5, y: 0 }, segundos: 1, desde: 2 });
      lanza(3);
      expect(resolverAtaque(c, "Haruki", "Tak", "ninguna")).toMatchObject({ receptor: "Tak" });
    }
  });
  it("si le cae encima, tapa desde el segundo siguiente; quieto, le da a ciegas", () => {
    const { c, tak, haruki, nube, lanza } = campo();
    nube(0, 2);
    lanza(2);
    expect(resolverAtaque(c, "Haruki", "Tak", "ninguna")).toMatchObject({ receptor: "Tak" });
    expect(ocultoPara(haruki, tak)).toBeNull();
    avanzar(c, { cierre: true });
    expect(ocultoPara(haruki, tak)).toMatchObject({ visto: { x: 0, y: 0 } });
    lanza(3);
    expect(resolverAtaque(c, "Haruki", "Tak", "ninguna")).toMatchObject({ receptor: "Tak" });
  });
  it("quien ve a través no lo pierde de vista", () => {
    const { c, tak, haruki, nube } = campo();
    haruki.veEn = ["humo"];
    nube(0, 1);
    avanzar(c, { cierre: true });
    expect(ocultoPara(haruki, tak)).toBeNull();
  });
  it("sale, o se disipa: se le ve; moverse dentro otro turno pide otra tirada", () => {
    const { c, tak, haruki, nube } = campo();
    nube(0, 1, 4);
    avanzar(c, { cierre: true });
    expect(ocultoPara(haruki, tak)).not.toBeNull();
    delete c.segundo;
    finDeTurno(c);
    expect(ocultoPara(haruki, tak)).not.toBeNull();
    declararMovimiento(c, "Tak", { punto: { x: 2, y: 0 }, segundos: 1 });
    avanzar(c, { cierre: true });
    expect(ocultoPara(haruki, tak)).toMatchObject({ visto: { x: 0, y: 0 }, turno: c.turno });
    delete c.segundo;
    finDeTurno(c);
    expect(c.nubes).toHaveLength(0);
    expect(ocultoPara(haruki, tak)).toBeNull();
  });
  it("al jugador no se le dice dónde está el rival que se le pierde en el humo", () => {
    const { c, tak, haruki } = campo(10);
    haruki.cuerpoActual.sigilo = 100;
    ponerNube(c, haruki, { tipo: "humo", tecnica: "Humo", origen: "HUMO", turnos: 2, centro: { x: 0, y: 12 }, radio: 2, puesta: { turno: c.turno, segundo: 1 } });
    avanzar(c, { cierre: true });
    expect(ocultoPara(tak, haruki)).not.toBeNull();
    expect(haruki.inadvertido?.posicion).toBe(true);
    expect(c.hecho?.join(" ")).toContain("No le digas al jugador");
  });
});
