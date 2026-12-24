import { describe, expect, it } from "vitest";
import { buscarParticipante, describirEscenario, distanciaEntre, empezarCombate, empujar, mover, moverPJ, obstaculoEntre, posicionEntre, prepararEscenario, type ElementoMapa } from "./combate.js";
import { apoyoDe, desnivel, encimaDe, finalDeRuta, recortarRuta, rutaEntre } from "./combate/ruta.js";
import { ESCENARIOS } from "./escenarios.js";
import { finDeTurno } from "./combate.js";
import { panelCombate } from "./turnos.js";
import { colocarTrampa } from "./combate.js";

const at = { FUE: 14, DES: 14, CON: 12, INT: 14, SAB: 12, CCK: 14 };
const cu = { velocidad: 10, sigilo: 10, reflejos: 10, vision: 10, salud: 10, tenketsu: 10 };
const pj = { nombre: "Shikaku", nivel: 5, atributos: at, cuerpo: cu };
const ren = { nombre: "Ren", nivel: 5, atributos: at, cuerpo: cu };

const muro: ElementoMapa = { nombre: "Muro", tipo: "obstaculo", x: 0, y: 6, ancho: 40, largo: 2, altura: 4 };
const arbol: ElementoMapa = { nombre: "Árbol 1", tipo: "obstaculo", x: 0, y: 6, radio: 1, altura: 10 };
const gigante: ElementoMapa = { nombre: "Árbol gigante", tipo: "obstaculo", x: 0, y: 6, radio: 3, altura: 40 };

const combate = (elementos: ElementoMapa[], yRen = 12) => {
  const c = empezarCombate(pj, [ren]);
  const r = prepararEscenario(c, { posiciones: [{ nombre: "Shikaku", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: yRen }], elementos });
  expect(r).toHaveProperty("resumen");
  return c;
};

describe("rutas: trepar o rodear (Ivan, 22-12-2026)", () => {
  it("sin nada en medio va recto", () => {
    expect(rutaEntre([], { x: 0, y: 0 }, { x: 3, y: 4 }).metros).toBe(5);
  });
  it("un muro ancho se trepa: suma los metros de subir y bajar", () => {
    const r = rutaEntre([muro], { x: 0, y: 0 }, { x: 0, y: 12 });
    expect(r.metros).toBeCloseTo(12 + 4 + 4);
    expect(desnivel(r)).toEqual({ sube: 4, baja: 4 });
  });
  it("un árbol estrecho se rodea", () => {
    const r = rutaEntre([arbol], { x: 0, y: 0 }, { x: 0, y: 12 });
    expect(r.metros).toBeGreaterThan(12);
    expect(r.metros).toBeLessThan(13);
    expect(desnivel(r)).toEqual({ sube: 0, baja: 0 });
  });
  it("ningún rodeo pasa por dentro de un obstáculo, en los lugares de la biblioteca", () => {
    for (const e of ESCENARIOS) {
      const t = performance.now();
      const r = rutaEntre(e.elementos, { x: 0, y: 0 }, { x: 5, y: 30 });
      expect(performance.now() - t, e.nombre).toBeLessThan(1000);
      for (let i = 1; i < r.puntos.length; i++) {
        const [a, b] = [r.puntos[i - 1]!, r.puntos[i]!];
        for (let k = 0.05; k < 1; k += 0.05) {
          const p = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
          const z = a.z + (b.z - a.z) * k;
          expect(z, `${e.nombre} ${JSON.stringify(p)}`).toBeGreaterThanOrEqual((a.x === b.x && a.y === b.y ? Math.min(0, a.z, b.z) : (encimaDe(e.elementos, p).z ?? 0)) - 0.01);
        }
      }
    }
  });
  it("de tejado a tejado salta el hueco que cabe en Velocidad/4, sin bajar", () => {
    const casas: ElementoMapa[] = [
      { nombre: "A", tipo: "obstaculo", x: 0, y: 0, ancho: 4, largo: 4, altura: 5 },
      { nombre: "B", tipo: "obstaculo", x: 6, y: 0, ancho: 4, largo: 4, altura: 5 },
    ];
    const de = { x: 0, y: 0, z: 5 };
    const a = { x: 6, y: 0, z: 5 };
    expect(rutaEntre(casas, de, a, { salto: 2.5 }).metros).toBeCloseTo(6);
    expect(rutaEntre(casas, de, a, { salto: 1 }).metros).toBeCloseTo(16);
  });
  it("volando, en línea recta", () => {
    expect(rutaEntre([muro], { x: 0, y: 0 }, { x: 0, y: 12 }, { vuela: true }).metros).toBe(12);
  });
  it("si no llega arriba se queda agarrado a la pared, y desde ahí sigue sin repetir metros", () => {
    const entera = rutaEntre([gigante], { x: 0, y: 0 }, encimaDe([gigante], gigante));
    expect(entera.metros).toBeCloseTo(6 + 40);
    const aqui = finalDeRuta([gigante], recortarRuta(entera, 15));
    expect(aqui.z).toBeCloseTo(12);
    expect(apoyoDe([gigante], aqui)).toMatchObject({ encima: false });
    expect(rutaEntre([gigante], aqui, encimaDe([gigante], gigante)).metros).toBeCloseTo(28 + 3.15, 0);
  });
});

describe("subirse a las cosas en combate", () => {
  it("el PJ se sube a un árbol y se queda encima", () => {
    const c = combate([{ ...arbol, altura: 8 }]);
    // 6 m hasta el centro y 8 de alto: 14 m, 3 segundos.
    const r = moverPJ(c, { x: 0, y: 6 });
    expect(r).toHaveProperty("resumen");
    expect((r as { resumen: string }).resumen).toMatch(/trepando 8 m.*subido a Árbol 1, a 8 m de alto/);
    expect(buscarParticipante(c, "Shikaku")!.pos).toEqual({ x: 0, y: 6, z: 8 });
    expect(describirEscenario(c)[0]).toContain("subido a Árbol 1");
    const mapa = panelCombate(c).mapa!;
    expect(mapa.tu).toMatchObject({ z: 8, salto: 2.5, segundos: 0 });
    expect(mapa.posiciones[0]).toMatchObject({ z: 8 });
    finDeTurno(c);
    // Bajar también cuenta.
    expect(moverPJ(c, { x: 0, y: 0 })).toHaveProperty("resumen");
    expect(buscarParticipante(c, "Shikaku")!.pos).toEqual({ x: 0, y: 0 });
  });
  it("dice cuánto hay trepando si no llega", () => {
    expect(moverPJ(combate([muro]), { x: 0, y: 12 })).toEqual({ motivo: "Este turno llegas a 15 m como mucho y hasta ahí hay 20, trepando 4 m, bajando 4 m." });
  });
  it("un NPC trepa con hacia «Árbol gigante» hasta donde llega, en varios turnos", () => {
    const c = combate([gigante]);
    for (let i = 0; i < 5; i++) {
      expect(mover(c, "Ren", { hacia: "Árbol gigante", segundos: 3 })).toHaveProperty("resumen");
      finDeTurno(c);
    }
    expect(buscarParticipante(c, "Ren")!.pos).toEqual({ x: 0, y: 6, z: 40 });
  });
  it("la altura cuenta para la distancia y el cuerpo a cuerpo, y deja tirar por encima", () => {
    const c = combate([{ ...arbol, altura: 8 }, { nombre: "Roca", tipo: "obstaculo", x: 0, y: 9, radio: 0.5, altura: 2 }]);
    moverPJ(c, { x: 0, y: 6 });
    const [a, b] = [buscarParticipante(c, "Shikaku")!, buscarParticipante(c, "Ren")!];
    expect(posicionEntre(c, a, b).distancia).toBe(10);
    expect(distanciaEntre(a.pos!, b.pos!)).toBe(10);
    // A media altura pasa por encima de la roca; desde el suelo, no.
    expect(obstaculoEntre(c, a.pos!, b.pos!)).toBeNull();
    expect(obstaculoEntre(c, { x: 0, y: 7.5 }, b.pos!)?.nombre).toBe("Roca");
  });
  it("«hacia» alguien al otro lado de un muro cuenta lo que trepa", () => {
    const c = combate([muro]);
    mover(c, "Ren", { hacia: "Shikaku", segundos: 3 });
    // 12 + 4 + 4 = 20 m hasta el PJ; con 15 baja del muro y anda un poco.
    const p = buscarParticipante(c, "Ren")!.pos!;
    expect(p.z).toBeUndefined();
    expect(p.y).toBeCloseTo(5, 0);
  });
  it("el Empuje lo tira de donde estaba subido", () => {
    const c = combate([{ ...arbol, altura: 8 }]);
    moverPJ(c, { x: 0, y: 6 });
    const [a, b] = [buscarParticipante(c, "Shikaku")!, buscarParticipante(c, "Ren")!];
    expect(empujar(c, b, a, 5)).toMatchObject({ frase: expect.stringMatching(/^lo empuja 5 metros y cae por .*8 m hasta el suelo/), daño: 0 });
    finDeTurno(c);
    finDeTurno(c); // se agarra al árbol
    expect([a.pos!.z, a.vida]).toEqual([1, a.vidaMax]);
    expect(a.pos).toMatchObject({ x: 0, y: 4.9 });
  });
  it("si desaparece lo que lo sostiene, está en el suelo; y dentro de una casa se dice con alto 0", () => {
    const c = combate([{ ...arbol, altura: 8 }]);
    moverPJ(c, { x: 0, y: 6 });
    prepararEscenario(c, { elementos: [] });
    expect(buscarParticipante(c, "Shikaku")!.pos).toEqual({ x: 0, y: 6 });
    prepararEscenario(c, { elementos: [muro], posiciones: [{ nombre: "Shikaku", x: 0, y: 6, alto: 0 }, { nombre: "Ren", x: 3, y: 6 }] });
    expect(buscarParticipante(c, "Shikaku")!.pos).toEqual({ x: 0, y: 6 });
    expect(buscarParticipante(c, "Ren")!.pos).toEqual({ x: 3, y: 6, z: 4 });
    finDeTurno(c);
    // Sale por la puerta, sin trepar.
    expect(moverPJ(c, { x: 0, y: 0 })).toHaveProperty("resumen");
  });
  it("una trampa del suelo no salta con quien está encima de algo", () => {
    const c = combate([{ ...arbol, altura: 8 }]);
    colocarTrampa(c, "Ren", { x: 0, y: 8, radio: 3, carga: "kit", lleva: "Kunai", activacion: "pisar", preparada: true });
    moverPJ(c, { x: 0, y: 6 });
    expect(c.trampas).toHaveLength(1);
    expect(buscarParticipante(c, "Shikaku")!.pos).toEqual({ x: 0, y: 6, z: 8 });
  });
});
