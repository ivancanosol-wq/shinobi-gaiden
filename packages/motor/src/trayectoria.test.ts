import { describe, expect, it } from "vitest";
import { ataquesContraPJ, buscarParticipante, empezarCombate, fijarCentro, lineasDeCono, mover, planearPJ, prepararEscenario, registrarTecnica, resolverAtaque, type Combate, type TecnicaLanzada } from "./combate.js";
import { anotarDeclaracion, cerrarTurno, faltaPorResolver, panelCombate } from "./turnos.js";
import "./pruebas-sin-critico.js";

const atributos = { FUE: 14, DES: 14, INT: 14, CCK: 14 };
const cuerpo = { velocidad: 10, sigilo: 10, salud: 10, tenketsu: 10 };
/** Kenta (PJ) en 0,0; Sora, su aliada; Ren y Aiko, rivales. */
const campo = (pos: Record<string, [number, number]>) => {
  const c = empezarCombate({ nombre: "Kenta", atributos, cuerpo }, [
    { nombre: "Ren", atributos, cuerpo },
    { nombre: "Aiko", atributos, cuerpo },
    { nombre: "Sora", atributos, cuerpo, bando: "aliado" },
  ] as Parameters<typeof empezarCombate>[1]);
  prepararEscenario(c, { posiciones: Object.entries({ Kenta: [0, 0], Sora: [-30, -30], Ren: [30, 30], Aiko: [30, -30], ...pos }).map(([nombre, [x, y]]) => ({ nombre, x: x!, y: y! })), elementos: [] });
  return c;
};
const flecha = (): TecnicaLanzada => ({ id: "F", nombre: "Flecha", naturaleza: "Ninjutsu", nivel: 1, proyectil: true, efectos: [{ valor: 10, tipo: "de Daño" }, { valor: 20, tipo: "de Rango" }] });
const franja = (): TecnicaLanzada => ({ id: "L", nombre: "Oleada", naturaleza: "Suiton", nivel: 1, forma: { linea: 2 }, efectos: [{ valor: 10, tipo: "de Daño" }, { valor: 20, tipo: "de Rango" }] });
const lanza = (c: Combate, quien: string, t: TecnicaLanzada, punto?: string) => {
  const p = buscarParticipante(c, quien)!;
  registrarTecnica(p, t, { combate: c });
  anotarDeclaracion(c, p);
  return punto ? fijarCentro(c, p, punto) : null;
};
const esquiva = (c: Combate, quien: string) => registrarTecnica(buscarParticipante(c, quien)!, { id: "DEFE001R", nombre: "Esquiva", naturaleza: "Taijutsu", nivel: 1, efectos: [] }, { combate: c });

describe("proyectiles (Ivan, 22-12-2026)", () => {
  it("va al punto: si el rival se aparta de la línea, no le da; detrás del punto, sí", () => {
    const c = campo({ Ren: [0, 15] });
    expect(lanza(c, "Kenta", flecha(), "0, 8")).toEqual({ resumen: expect.stringContaining("Ren") });
    mover(c, "Ren", { punto: { x: 3, y: 15 }, segundos: 1 });
    const r = resolverAtaque(c, "Kenta", "Ren", "ninguna");
    expect(r).toMatchObject({ falla: true, daño: 0 });
    const d = campo({ Ren: [0, 15] });
    lanza(d, "Kenta", flecha(), "0, 8");
    expect(resolverAtaque(d, "Kenta", "Ren", "ninguna")).toMatchObject({ receptor: "Ren" });
  });
  it("cada uno en la línea reacciona, del más cercano al más lejano; se para en quien le da", () => {
    const c = campo({ Ren: [0, 5], Aiko: [0.5, 12] });
    lanza(c, "Kenta", flecha(), "0, 12");
    expect(resolverAtaque(c, "Kenta", "Aiko", "ninguna")).toEqual({ motivo: expect.stringContaining("antes pasa por Ren") });
    esquiva(c, "Ren");
    expect(resolverAtaque(c, "Kenta", "Ren", "esquiva")).toMatchObject({ receptor: null });
    expect(faltaPorResolver(c)).toContain("contra Aiko");
    expect(resolverAtaque(c, "Kenta", "Aiko", "ninguna")).toMatchObject({ receptor: "Aiko" });
    expect(faltaPorResolver(c)).toBeNull();
    const d = campo({ Ren: [0, 5], Aiko: [0.5, 12] });
    lanza(d, "Kenta", flecha(), "0, 12");
    resolverAtaque(d, "Kenta", "Ren", "ninguna");
    expect(faltaPorResolver(d)).toBeNull();
    expect(resolverAtaque(d, "Kenta", "Aiko", "ninguna")).toEqual({ motivo: expect.stringContaining("se ha parado en Ren") });
  });
  it("el PJ reacciona también al de un aliado que pasa por él, y no al que pasa lejos", () => {
    const c = campo({ Sora: [0, -5], Ren: [0, 9] });
    lanza(c, "Sora", flecha(), "0, 9");
    expect(ataquesContraPJ(c)).toHaveLength(1);
    const d = campo({ Ren: [10, 0] });
    lanza(d, "Ren", flecha(), "10, 10");
    expect(ataquesContraPJ(d)).toHaveLength(0);
    // Si cruza la línea al moverse, pasa a ser un ataque contra él.
    buscarParticipante(d, "Kenta")!.pos = { x: 9, y: 5 };
    expect(mover(d, "Kenta", { punto: { x: 12, y: 5 }, segundos: 1 })).toEqual({ resumen: expect.stringContaining("Cruza la trayectoria de Flecha") });
    expect(ataquesContraPJ(d)).toHaveLength(1);
    expect(faltaPorResolver(d)).toContain("contra Kenta");
    expect(resolverAtaque(d, "Ren", "Kenta", "ninguna")).toMatchObject({ receptor: "Kenta" });
  });
  it("lo que cubre un sitio vacío espera: da a quien esquive hacia ahí, se lance antes o después", () => {
    for (const cubrePrimero of [true, false]) {
      const c = campo({ Ren: [0, 10] });
      const van: [TecnicaLanzada, string][] = [[{ ...flecha(), id: "CUBRE" }, "3, 10"], [flecha(), "0, 10"]];
      for (const [t, punto] of cubrePrimero ? van : van.reverse()) lanza(c, "Kenta", t, punto);
      esquiva(c, "Ren");
      expect(resolverAtaque(c, "Kenta", "Ren", "esquiva", { hacia: { x: 0, y: 7 } })).toEqual({ motivo: expect.stringContaining("Ahí sigues en la trayectoria") });
      // Sin decir la técnica, primero va la que lo tiene en su camino.
      expect(resolverAtaque(c, "Kenta", "Ren", "esquiva", { hacia: { x: 3, y: 10 } })).toMatchObject({ receptor: null, resumen: expect.stringContaining("Cruza la trayectoria") });
      expect(faltaPorResolver(c)).toContain("(CUBRE) de Kenta contra Ren");
      expect(resolverAtaque(c, "Kenta", "Ren", "ninguna")).toMatchObject({ receptor: "Ren" });
      expect(faltaPorResolver(c)).toBeNull();
    }
  });
  it("si nadie pasa por donde cubre, no hay que resolverlo y el cierre lo cuenta", () => {
    const c = campo({ Ren: [0, 10] });
    expect(lanza(c, "Kenta", flecha(), "3, 10")).toEqual({ resumen: expect.stringContaining("cubre ese sitio") });
    expect(faltaPorResolver(c)).toBeNull();
    expect(cerrarTurno(c).avisos.join(" ")).toContain("se deshace");
    expect(c.clavadas).toBeUndefined();
  });
  it("el arma que no da a nadie se clava al final de su trayectoria, en el suelo o en un obstáculo (Ivan, 22-12-2026)", () => {
    const kunai = (): TecnicaLanzada => ({ ...flecha(), arma: "arrojadiza", arrojadas: ["Kunai"] });
    // Cubre un sitio vacío: llega a su Rango, 20 m.
    const c = campo({ Ren: [5, 5] });
    lanza(c, "Kenta", kunai(), "0, 8");
    expect(cerrarTurno(c).avisos.join(" ")).toContain("Kunai de Kenta, clavado en el suelo, en (0, 20): no ha dado a nadie.");
    expect(panelCombate(c).mapa!.clavadas).toEqual([{ id: 1, nombre: "Kunai", x: 0, y: 20 }]);
    // Una roca en medio la para.
    const d = campo({ Ren: [5, 5] });
    d.mapa!.elementos.push({ nombre: "Roca", tipo: "obstaculo", x: 0, y: 10, radio: 2, altura: 3 });
    lanza(d, "Kenta", kunai(), "0, 5");
    cerrarTurno(d);
    expect(d.clavadas).toEqual([{ id: 1, desde: 2, nombre: "Kunai", de: "Kenta", x: 0, y: 8, en: "Roca" }]);
    // Esquivado, sigue y se clava; si da, no.
    for (const defensa of ["esquiva", "ninguna"] as const) {
      const e = campo({ Ren: [0, 10] });
      lanza(e, "Kenta", kunai(), "0, 10");
      esquiva(e, "Ren");
      resolverAtaque(e, "Kenta", "Ren", defensa, { hacia: { x: 3, y: 10 } });
      cerrarTurno(e);
      expect(e.clavadas?.length ?? 0).toBe(defensa === "esquiva" ? 1 : 0);
    }
  });
  it("para esquivarlo hay que salir de la línea, no retroceder por ella", () => {
    const c = campo({ Ren: [0, 10], Aiko: [40, 40] });
    lanza(c, "Ren", flecha(), "0, 0");
    esquiva(c, "Kenta");
    const plan = (x: number, y: number) => planearPJ(c, { reacciones: [{ ataque: c.pendientes![0]!.id!, defensa: "esquiva", hacia: { x, y } }] });
    expect(plan(0, -4)).toEqual({ motivo: expect.stringContaining("sigues en la trayectoria") });
    expect(plan(2, 0)).toHaveProperty("resumen");
  });
  it("el mapa dibuja toda la línea, hasta su Rango y desde donde salió", () => {
    const c = campo({ Ren: [0, 10] });
    lanza(c, "Ren", flecha(), "0, 0");
    expect(panelCombate(c).mapa?.areas).toEqual([{ nombre: "Flecha", x: 0, y: 10, radio: 0, rival: true, hasta: { x: 0, y: -10 } }]);
  });
});

describe("áreas en línea recta (Ivan, 22-12-2026)", () => {
  it("quien atraviesa la zona recibe su daño aunque acabe fuera, y no lo esquiva", () => {
    const c = campo({ Ren: [3, 5] });
    lanza(c, "Kenta", franja(), "0, 10");
    expect(mover(c, "Ren", { punto: { x: -2, y: 5 }, segundos: 1 })).toEqual({ resumen: expect.stringContaining("Atraviesa la zona de Oleada") });
    expect(faltaPorResolver(c)).toContain("contra Ren");
    esquiva(c, "Ren");
    expect(resolverAtaque(c, "Kenta", "Ren", "esquiva")).toEqual({ motivo: expect.stringContaining("no puede esquivarlo") });
    expect(resolverAtaque(c, "Kenta", "Ren", "ninguna")).toMatchObject({ receptor: "Ren" });
    expect(faltaPorResolver(c)).toBeNull();
  });
  it("si barre también hacia atrás, cuenta quien cruza por detrás", () => {
    const c = campo({ Ren: [3, -5] });
    lanza(c, "Kenta", { ...franja(), forma: { linea: 2, atras: true } }, "0, 10");
    mover(c, "Ren", { punto: { x: -2, y: -5 }, segundos: 1 });
    expect(c.pendientes![0]!.cruzan).toEqual(["Ren"]);
  });
  it("quien ya estaba dentro y sale, no la atraviesa", () => {
    const c = campo({ Ren: [0, 5] });
    lanza(c, "Kenta", franja(), "0, 10");
    mover(c, "Ren", { punto: { x: 3, y: 5 }, segundos: 1 });
    expect(c.pendientes![0]!.cruzan).toBeUndefined();
  });
});

describe("varios proyectiles en cono (Ivan, 22-12-2026)", () => {
  /** Hōenka: el daño es el total. */
  const hoenka = (n: number): TecnicaLanzada => ({ id: "KATO001R", nombre: "Hōenka", naturaleza: "Katon", nivel: 1, efectos: [{ valor: 30, tipo: "de Daño" }, { valor: 2, tipo: "de nivel de Lesión por Quemadura" }, { valor: n, tipo: "de Proyectiles" }, { valor: 20, tipo: "de Rango" }] });
  /** Soles o redes: cada uno, un golpe entero. */
  const soles = (n: number): TecnicaLanzada => ({ id: "X", nombre: "Soles", naturaleza: "Katon", nivel: 1, golpes: n, efectos: [{ valor: 10, tipo: "de Daño" }, { valor: 20, tipo: "de Rango" }] });

  it("se reparten por igual en 20°, de un borde al otro", () => {
    const l = lineasDeCono({ x: 0, y: 0 }, { x: 0, y: 10 }, 5);
    const grados = l.map((p) => Math.round((Math.atan2(p.x, p.y) * 1800) / Math.PI) / 10 + 0);
    expect(grados).toEqual([10, 5, 0, -5, -10]);
    expect(lineasDeCono({ x: 0, y: 0 }, { x: 0, y: 10 }, 2).map((p) => Math.round(p.x * 10) / 10)).toEqual([1.7, -1.7]);
    expect(lineasDeCono({ x: 0, y: 0 }, { x: 0, y: 10 }, 1)).toEqual([{ x: 0, y: 10 }]);
  });
  it("a cada uno le llega la parte de los que pasan por él; los demás siguen", () => {
    // Con tres, a 10° a cada lado y uno de frente.
    const c = campo({ Ren: [0, 10], Aiko: [1.9, 10.5] });
    expect(lanza(c, "Kenta", hoenka(3), "0, 10")).toEqual({ resumen: expect.stringMatching(/3 proyectiles: por orden, 1 hacia Ren, 1 hacia Aiko/) });
    expect(resolverAtaque(c, "Kenta", "Ren", "ninguna")).toMatchObject({ receptor: "Ren", daño: 10 });
    expect(faltaPorResolver(c)).toContain("contra Aiko");
    expect(resolverAtaque(c, "Kenta", "Aiko", "ninguna")).toMatchObject({ receptor: "Aiko", daño: 10 });
    expect(faltaPorResolver(c)).toBeNull();
    expect(resolverAtaque(c, "Kenta", "Ren", "ninguna")).toHaveProperty("motivo");
  });
  it("de muy cerca le llegan varios a la vez: un solo ataque, y la Quemadura por cada uno", () => {
    const c = campo({ Ren: [0, 1] });
    lanza(c, "Kenta", hoenka(3), "0, 5");
    const r = resolverAtaque(c, "Kenta", "Ren", "ninguna");
    expect(r).toMatchObject({ receptor: "Ren", daño: 30, resumen: expect.stringContaining("3 de 3 proyectiles") });
    expect(buscarParticipante(c, "Ren")!.efectos.find((e) => e.nombre === "Lesión")?.valor).toBe(6);
    expect(faltaPorResolver(c)).toBeNull();
  });
  it("cada uno se queda en el primero que alcanza; si lo esquiva, sigue", () => {
    const c = campo({ Ren: [0, 6], Aiko: [0, 12] });
    lanza(c, "Kenta", hoenka(3), "0, 12");
    expect(resolverAtaque(c, "Kenta", "Aiko", "ninguna")).toEqual({ motivo: expect.stringContaining("antes llegan a Ren") });
    resolverAtaque(c, "Kenta", "Ren", "ninguna");
    expect(resolverAtaque(c, "Kenta", "Aiko", "ninguna")).toEqual({ motivo: expect.stringContaining("se ha parado en Ren") });
    expect(faltaPorResolver(c)).toBeNull();
    const d = campo({ Ren: [0, 6], Aiko: [0, 12] });
    lanza(d, "Kenta", hoenka(3), "0, 12");
    esquiva(d, "Ren");
    expect(resolverAtaque(d, "Kenta", "Ren", "esquiva")).toMatchObject({ receptor: null });
    expect(faltaPorResolver(d)).toContain("contra Aiko");
    expect(resolverAtaque(d, "Kenta", "Aiko", "ninguna")).toMatchObject({ receptor: "Aiko", daño: 10 });
  });
  it("los que son un golpe cada uno se resuelven uno a uno, solo los que le llegan", () => {
    const c = campo({ Ren: [0, 1.4] });
    lanza(c, "Kenta", soles(3), "0, 5");
    for (let i = 0; i < 3; i++) {
      expect(i ? faltaPorResolver(c) : "contra Ren").toContain("contra Ren");
      expect(resolverAtaque(c, "Kenta", "Ren", "ninguna")).toMatchObject({ daño: 10 });
    }
    expect(faltaPorResolver(c)).toBeNull();
    const d = campo({ Ren: [0, 10] });
    lanza(d, "Kenta", soles(3), "0, 10");
    expect(resolverAtaque(d, "Kenta", "Ren", "ninguna")).toMatchObject({ daño: 10 });
    expect(faltaPorResolver(d)).toBeNull();
  });
  it("si son pares, al centro no va ninguno; apuntando a una persona, uno va a ella", () => {
    const c = campo({ Ren: [0, 10] });
    lanza(c, "Kenta", hoenka(2), "0, 10");
    expect(resolverAtaque(c, "Kenta", "Ren", "ninguna")).toMatchObject({ falla: true, daño: 0 });
    const d = campo({ Ren: [0, 10] });
    lanza(d, "Kenta", hoenka(2), "Ren");
    expect(resolverAtaque(d, "Kenta", "Ren", "ninguna")).toMatchObject({ receptor: "Ren", daño: 15 });
  });
  it("armas arrojadas: cada una lleva su parte del daño y del Sangrado", () => {
    const c = campo({ Ren: [0, 10] });
    lanza(c, "Kenta", { id: "BUKI002R", nombre: "Ataque Arrojadizo", naturaleza: "Bukijutsu", nivel: 2, arma: "arrojadiza", proyectiles: 3, efectos: [{ valor: 30, tipo: "de Daño" }, { valor: 9, tipo: "de Sangrado" }, { valor: 15, tipo: "de Rango" }] }, "Ren");
    expect(resolverAtaque(c, "Kenta", "Ren", "ninguna")).toMatchObject({ daño: 10 });
    expect(buscarParticipante(c, "Ren")!.efectos.find((e) => e.nombre === "Sangrado")?.valor).toBe(3);
  });
  it("quien cruza una de las líneas al moverse tiene que reaccionar, y el mapa las dibuja todas", () => {
    const c = campo({ Ren: [0, 10], Aiko: [40, 40] });
    buscarParticipante(c, "Kenta")!.pos = { x: 3, y: 0 };
    lanza(c, "Ren", hoenka(3), "0, 0");
    expect(ataquesContraPJ(c)).toHaveLength(0);
    expect(panelCombate(c).mapa?.areas).toHaveLength(3);
    expect(mover(c, "Kenta", { punto: { x: 1, y: 0 }, segundos: 1 })).toEqual({ resumen: expect.stringContaining("Cruza la trayectoria de 1 proyectil de Hōenka") });
    expect(ataquesContraPJ(c)).toHaveLength(1);
    expect(resolverAtaque(c, "Ren", "Kenta", "ninguna")).toMatchObject({ receptor: "Kenta", daño: 10 });
    expect(panelCombate(c).mapa?.areas).toHaveLength(2);
  });
  it("las que van solas a por su rival no salen en cono", () => {
    const c = campo({ Ren: [0, 10] });
    lanza(c, "Kenta", { ...soles(3), id: "MIRO102E" }, "Ren");
    expect(c.pendientes![0]!.tecnica.tiro?.cono).toBeUndefined();
  });
});
