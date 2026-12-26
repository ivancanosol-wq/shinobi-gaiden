import { describe, expect, it } from "vitest";
import { avisarDesvio, buscarParticipante, detonarClavada, empezarCombate, gastarAccion, esperarHasta, marcarSorpresa, prepararEscenario, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";
import { anotarDeclaracion } from "./turnos.js";
import "./pruebas-sin-critico.js";

/** Ivan, 26-12-2026: quien declara antes avisa de que con el kunai que arroja desvía el que le lancen. */
const at = { FUE: 14, DES: 14, CCK: 14, INT: 14 };
const cu = { velocidad: 10, sigilo: 10, salud: 40, tenketsu: 40 };
function duelo() {
  const c = empezarCombate({ nombre: "Tak", atributos: at, cuerpo: cu }, [{ nombre: "Haruki", atributos: at, cuerpo: cu }]);
  prepararEscenario(c, { posiciones: [{ nombre: "Tak", x: 0, y: 0 }, { nombre: "Haruki", x: 4, y: 0 }] });
  c.iniciativas = { Tak: 10, Haruki: 20 };
  const de = (n: string) => buscarParticipante(c, n)!;
  const lanza = (n: string, a: string, segundo: number, mas: Partial<TecnicaLanzada> = {}) => {
    const p = de(n);
    esperarHasta(c, p, segundo);
    expect(gastarAccion(p)).toBeNull();
    const t: TecnicaLanzada = { id: "BUKI002R", nombre: "Ataque Arrojadizo", naturaleza: "Bukijutsu", nivel: 0, arma: "arrojadiza", tamanos: [1], efectos: [{ valor: 5, tipo: "de Daño" }, { valor: 10, tipo: "de Rango" }], tiro: { desde: { ...p.pos! }, hacia: { ...de(a).pos! } }, ...mas };
    registrarTecnica(p, t, { combate: c });
    anotarDeclaracion(c, p, {});
  };
  return { c, de, lanza };
}

describe("Desvío avisado", () => {
  it("chocan aunque Tak declare antes, y ninguno llega", () => {
    const { c, de, lanza } = duelo();
    lanza("Tak", "Haruki", 2);
    expect(avisarDesvio(c, de("Tak"))).toHaveProperty("resumen");
    lanza("Haruki", "Tak", 2);
    expect(c.pendientes!.map((x) => x.atacante)).toEqual(["Haruki", "Tak"]);
    expect(resolverAtaque(c, "Tak", "Haruki", "ninguna")).toHaveProperty("motivo");
    const r = resolverAtaque(c, "Haruki", "Tak", "ninguna");
    expect(r).toMatchObject({ resumen: expect.stringContaining("chocan en el aire"), receptor: null });
    expect(resolverAtaque(c, "Tak", "Haruki", "ninguna")).toHaveProperty("motivo");
    expect([de("Tak").vida, de("Haruki").vida]).toEqual([de("Tak").vidaMax, de("Haruki").vidaMax]);
  });
  it("sin avisar no puede, ni en otro segundo", () => {
    const uno = duelo();
    uno.lanza("Tak", "Haruki", 2);
    uno.lanza("Haruki", "Tak", 2);
    resolverAtaque(uno.c, "Tak", "Haruki", "ninguna");
    expect(resolverAtaque(uno.c, "Haruki", "Tak", "choque")).toHaveProperty("motivo");
    const dos = duelo();
    dos.lanza("Tak", "Haruki", 2);
    avisarDesvio(dos.c, dos.de("Tak"));
    dos.lanza("Haruki", "Tak", 3);
    expect(resolverAtaque(dos.c, "Tak", "Haruki", "ninguna")).toMatchObject({ receptor: "Haruki" });
    expect(resolverAtaque(dos.c, "Haruki", "Tak", "ninguna")).toMatchObject({ receptor: "Tak" });
  });
  it("si no le lanzan un arma o no la ve venir, la suya sigue", () => {
    const jutsu = duelo();
    jutsu.lanza("Tak", "Haruki", 2);
    avisarDesvio(jutsu.c, jutsu.de("Tak"));
    jutsu.lanza("Haruki", "Tak", 2, { id: "KATO101E", arma: undefined, tamanos: undefined, naturaleza: "Ninjutsu" });
    expect(resolverAtaque(jutsu.c, "Haruki", "Tak", "ninguna")).toMatchObject({ receptor: "Tak" });
    expect(resolverAtaque(jutsu.c, "Tak", "Haruki", "ninguna")).toMatchObject({ receptor: "Haruki" });
    const oculto = duelo();
    oculto.lanza("Tak", "Haruki", 2);
    avisarDesvio(oculto.c, oculto.de("Tak"));
    oculto.lanza("Haruki", "Tak", 2);
    marcarSorpresa(oculto.c, "Haruki", "Tak", 5);
    expect(resolverAtaque(oculto.c, "Haruki", "Tak", "ninguna")).toMatchObject({ receptor: "Tak" });
    expect(resolverAtaque(oculto.c, "Tak", "Haruki", "ninguna")).toMatchObject({ receptor: "Haruki" });
  });
  it("un kunai con sello cae sin estallar y su dueño lo detona desde el turno siguiente", () => {
    const { c, de, lanza } = duelo();
    lanza("Tak", "Haruki", 2, { arrojadas: ["Kunai"] });
    avisarDesvio(c, de("Tak"));
    const boom = [{ valor: 20, tipo: "de Daño" }, { valor: 3, tipo: "de Radio" }];
    lanza("Haruki", "Tak", 2, { arrojadas: ["Kunai con Sello explosivo"], tiro: undefined, vuelo: { x: 4, y: 0 }, centro: { x: 0, y: 0 }, explosion: boom, explosivo: true, efectos: [{ valor: 5, tipo: "de Daño" }, ...boom] });
    expect(resolverAtaque(c, "Haruki", "Tak", "ninguna")).toMatchObject({ resumen: expect.stringContaining("se desvían todas"), receptor: null });
    expect(de("Tak").vida).toBe(de("Tak").vidaMax);
    const k = c.clavadas!.find((x) => x.nombre === "Kunai con Sello explosivo")!;
    expect(k).toMatchObject({ de: "Haruki", x: 2, y: 0, desde: 2 });
    expect(detonarClavada(c, de("Haruki"), k.id)).toHaveProperty("motivo");
    c.turno = 2;
    expect(detonarClavada(c, de("Haruki"), k.id)).toHaveProperty("resumen");
  });
});
