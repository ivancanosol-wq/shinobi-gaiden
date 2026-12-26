import { describe, expect, it } from "vitest";
import { apuntarACortar, buscarParticipante, colocarTrampa, declararMovimiento, detonarClavada, empezarCombate, esperarHasta, gastarAccion, leerCorte, prepararEscenario, registrarTecnica, sitioDelCorte, type Combate, type TecnicaLanzada } from "./combate.js";
import { anotarDeclaracion, cerrarTurno } from "./turnos.js";
import "./pruebas-sin-critico.js";

/** Ivan, 26-12-2026: un kunai a un hilo lo inutiliza; a un sello explosivo, hace que no explote. */
const at = { FUE: 14, DES: 14, CCK: 30, INT: 14 };
const cu = { velocidad: 10, sigilo: 10, salud: 40, tenketsu: 40 };
function campo(clavadas: Partial<NonNullable<Combate["clavadas"]>[number]>[] = []) {
  const c = empezarCombate({ nombre: "Tak", atributos: at, cuerpo: cu }, [{ nombre: "Haruki", atributos: at, cuerpo: cu }]);
  prepararEscenario(c, { posiciones: [{ nombre: "Tak", x: 0, y: 0 }, { nombre: "Haruki", x: 0, y: 20 }] });
  c.iniciativas = { Tak: 10, Haruki: 20 };
  c.clavadas = clavadas.map((k, i) => ({ id: i + 1, desde: 1, nombre: "Kunai con Sello explosivo", de: "Haruki", x: 4, y: 0, ...k }));
  c.ultimaClavada = clavadas.length;
  const de = (n: string) => buscarParticipante(c, n)!;
  const arroja = (n: string, a: string, segundo = 1, mas: Partial<TecnicaLanzada> = {}) => {
    const p = de(n);
    esperarHasta(c, p, segundo);
    expect(gastarAccion(p)).toBeNull();
    registrarTecnica(p, { id: "BUKI002R", nombre: "Ataque Arrojadizo", naturaleza: "Bukijutsu", nivel: 0, arma: "arrojadiza", tamanos: [1], arrojadas: ["Kunai"], efectos: [{ valor: 5, tipo: "de Daño" }, { valor: 10, tipo: "de Rango" }], ...mas }, { combate: c });
    anotarDeclaracion(c, p, {});
    return apuntarACortar(c, p, leerCorte(a)!);
  };
  return { c, de, arroja };
}
const avisos = (c: Parameters<typeof cerrarTurno>[0]) => cerrarTurno(c).avisos.join(" ");

describe("Cortar un hilo o anular un sello", () => {
  it("entiende a qué apunta", () => {
    expect(leerCorte("hilo de trampa 2")).toEqual({ que: "hilo", id: 2, trampa: true });
    expect(leerCorte("sello explosivo n.º 3")).toEqual({ que: "sello", id: 3 });
    expect([leerCorte("4, 5"), leerCorte("Haruki")]).toEqual([null, null]);
  });
  it("el sello clavado no explota, el kunai suyo se queda ahí y a quien está al lado no le pasa nada", () => {
    const { c, de, arroja } = campo([{}]);
    de("Haruki").pos = { x: 4, y: 0.5 };
    expect(arroja("Tak", "sello 1")).toEqual({ resumen: expect.stringContaining("lo inutiliza") });
    expect(avisos(c)).toMatch(/no explota.*Kunai de Tak/);
    expect(c.clavadas!.map((k) => [k.nombre, k.de, k.x])).toEqual([["Kunai", "Haruki", 4], ["Kunai", "Tak", 4]]);
    expect(de("Haruki").vida).toBe(de("Haruki").vidaMax);
    expect(detonarClavada(c, de("Haruki"), 1)).toHaveProperty("motivo");
  });
  it("evita una detonación de un segundo posterior, no la del mismo", () => {
    for (const [segundo, explota] of [[2, false], [1, true]] as const) {
      const { c, de, arroja } = campo([{ nombre: "Sello explosivo", colocado: true }]);
      de("Tak").pos = { x: 2.5, y: 0 };
      expect(arroja("Tak", "sello 1")).toHaveProperty("resumen");
      esperarHasta(c, de("Haruki"), segundo);
      expect(detonarClavada(c, de("Haruki"), 1)).toEqual({ resumen: expect.stringContaining("Pilla a Tak") });
      expect(c.pendientes!.find((x) => x.detona)).toMatchObject({ segundo, alcanza: ["Tak"] });
      const dicho = avisos(c);
      if (explota) expect(dicho).not.toContain("no explota");
      else expect(dicho).toContain("no explota, aunque iba a detonarlo");
    }
  });
  it("quien declara después ve la detonación y la evita si llega antes", () => {
    const { c, de, arroja } = campo([{ de: "Tak" }]);
    de("Haruki").pos = { x: 4, y: 1.8 };
    esperarHasta(c, de("Tak"), 3);
    detonarClavada(c, de("Tak"), 1);
    expect(sitioDelCorte(c, de("Haruki"), { que: "sello", id: 1 }, 3)).toHaveProperty("motivo");
    expect(arroja("Haruki", "sello 1", 2)).toHaveProperty("resumen");
    expect(avisos(c)).toContain("no explota");
    expect(c.pendientes).toEqual([]);
    expect(c.clavadas![0]).toMatchObject({ id: 1, nombre: "Kunai", de: "Tak" });
  });
  it("corta el hilo de una trampa que ha descubierto: ya se puede cruzar", () => {
    const { c, de, arroja } = campo();
    expect(colocarTrampa(c, "Haruki", { x: 3, y: 0, carga: "kit", lleva: "Sello explosivo", activacion: "hilo", hilo: { desde: { x: 3, y: -2 }, hasta: { x: 3, y: 2 } }, preparada: true })).toHaveProperty("trampa");
    expect(sitioDelCorte(c, de("Tak"), { que: "hilo", id: 1, trampa: true }, 1)).toEqual({ motivo: expect.stringContaining("no ha descubierto") });
    c.trampas![0]!.vista = true;
    expect(arroja("Tak", "hilo de trampa 1")).toEqual({ resumen: expect.stringContaining("(3, 0)") });
    declararMovimiento(c, "Tak", { segundos: 1, punto: { x: 4, y: 0 }, desde: 2 });
    expect(avisos(c)).toMatch(/corta el hilo.*ya no salta.*se mueve hasta \(4, 0\)/);
    expect(c.trampas).toEqual([]);
  });
  it("corta el hilo de un arma clavada, solo si lo ha visto; el sello sigue", () => {
    const { c, de, arroja } = campo([{ nombre: "Kunai con Sello explosivo con Hilo metálico", hiloVisto: false }]);
    de("Haruki").pos = { x: 4, y: 8 };
    expect(sitioDelCorte(c, de("Tak"), { que: "hilo", id: 1 }, 1)).toHaveProperty("motivo");
    c.clavadas![0]!.hiloVisto = true;
    expect(arroja("Tak", "hilo 1")).toHaveProperty("resumen");
    expect(avisos(c)).toContain("ya no puede tirar de él");
    expect(c.clavadas![0]!.nombre).toBe("Kunai con Sello explosivo");
  });
  it("si se queda corto no hace nada, y si hay alguien en medio va contra él", () => {
    const { c, de, arroja } = campo([{ x: 8 }]);
    de("Haruki").pos = { x: 4, y: 0 };
    arroja("Tak", "sello 1");
    expect(() => cerrarTurno(c)).not.toThrow();
    const lejos = campo([{ x: 15 }]);
    expect(lejos.arroja("Tak", "sello 1")).toEqual({ resumen: expect.stringContaining("no llega") });
    expect(avisos(lejos.c)).not.toContain("no explota");
  });
});
