import { describe, expect, it } from "vitest";
import { avisoDeCopia, buscarParticipante, declararMovimiento, empezarCombate, esperarHasta, gastarAccion, gestoQueImita, motivoNoActua, ponerControl, prepararEscenario, registrarTecnica, resolverAtaque, desactivarMantenida, finDeTurno, mover, unirSombra, avanzar, fotoDeFila, cortarFila, type ElementoMapa, type TecnicaLanzada } from "./combate.js";
import { anotarDeclaracion } from "./turnos.js";
import "./pruebas-sin-critico.js";

/** Ivan, 25-12-2026: el atrapado en el Kagemane solo imita; no puede copiar un paso si hay una pared, un árbol… en medio. */
const at = { FUE: 14, DES: 14, CCK: 14, INT: 14 };
const cu = { velocidad: 10, sigilo: 10, salud: 40, tenketsu: 40 };
const KAGE: TecnicaLanzada = { id: "NARA101B", nombre: "Kagemane No Jutsu", naturaleza: "Yin", nivel: 1, efectos: [{ valor: null, tipo: "Control Físico" }] };
const kunai = (): TecnicaLanzada => ({ id: "BUKI002R", nombre: "Ataque Arrojadizo", naturaleza: "Bukijutsu", arma: "arrojadiza", nivel: 0, arrojadas: ["Kunai"], tamanos: [1], efectos: [{ valor: 10, tipo: "de Daño" }] });

/** Kaito (Nara) en (0, 0) tiene a Ren en (0, 10) en su sombra. */
function atrapado(elementos: ElementoMapa[] = [], especialidades: string[] = []) {
  const c = empezarCombate({ nombre: "Kaito", atributos: at, cuerpo: cu, especialidades: ["NARA101E", ...especialidades] }, [{ nombre: "Ren", atributos: at, cuerpo: cu }]);
  prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 10 }], elementos });
  c.iniciativas = { Kaito: 10, Ren: 20 };
  const de = (n: string) => buscarParticipante(c, n)!;
  const [k, r] = [de("Kaito"), de("Ren")];
  const lanza = (n: string, a: string, segundo: number) => {
    const p = de(n);
    if (p.imitando === undefined) {
      expect(esperarHasta(c, p, segundo)).not.toHaveProperty("motivo");
      gastarAccion(p);
    } else p.enElSegundo = segundo;
    registrarTecnica(p, { ...kunai(), tiro: { desde: { ...p.pos! }, hacia: { ...de(a).pos! } } }, { combate: c });
    anotarDeclaracion(c, p);
  };
  const atrapa = () => {
    registrarTecnica(k, KAGE, { combate: c, porTurno: 15 });
    ponerControl(k, r, KAGE, "control_fisico");
  };
  const copia = () => {
    const g = gestoQueImita(c, r, "BUKI002R")!;
    r.imitando = g.id;
    lanza("Ren", "Kaito", g.segundo!);
    delete r.imitando;
  };
  const esquiva = () => registrarTecnica(k, { id: "DEFE001R", nombre: "Esquiva", naturaleza: "Taijutsu", nivel: 1, efectos: [] }, { combate: c });
  return { c, k, r, lanza, atrapa, copia, esquiva };
}
const arbol = (x: number, y: number, radio = 0.5): ElementoMapa => ({ nombre: "Árbol 1", tipo: "obstaculo", x, y, radio, altura: 5 });

describe("atrapado en el Kagemane", () => {
  it("no actúa por su cuenta hasta que la sombra lo suelta", () => {
    const { c, k, r, atrapa } = atrapado();
    atrapa();
    expect(motivoNoActua(r)).toMatch(/solo imita sus movimientos/);
    expect(mover(c, "Ren", { hacia: "Kaito", segundos: 1 })).toHaveProperty("motivo");
    desactivarMantenida(k, "NARA101B");
    avanzar(c, { cierre: true });
    r.efectos = r.efectos.filter((e) => e.origen !== "NARA101B");
    expect(motivoNoActua(r)).toBeNull();
  });
  it("copia los pasos vistos de frente, sin gastar movimiento", () => {
    const { c, k, r, atrapa } = atrapado();
    atrapa();
    mover(c, "Kaito", { punto: { x: 0, y: 3 }, segundos: 1 });
    expect(r.pos).toMatchObject({ x: 0, y: 7 });
    expect(mover(c, "Kaito", { punto: { x: 2, y: 3 }, segundos: 1 })).toMatchObject({ resumen: expect.stringMatching(/Ren imita a Kaito y va a \(-2, 7\)/) });
    expect([k.segundosMovidos, r.segundosMovidos ?? 0]).toEqual([2, 0]);
  });
  it("se queda contra lo que le corta el paso y no se acerca a menos de 1 m", () => {
    const { c, k, r, atrapa } = atrapado([arbol(-2, 10)]);
    atrapa();
    expect(mover(c, "Kaito", { punto: { x: 4, y: 0 }, segundos: 1 })).toMatchObject({ resumen: expect.stringMatching(/algo le corta el paso a los 1\.\d m/) });
    expect(r.pos!.x).toBeCloseTo(-1.5, 0);
    r.pos = { x: 4, y: 4 };
    mover(c, "Kaito", { punto: { x: 4, y: 2 }, segundos: 1 });
    expect([k.pos!.y, r.pos.y]).toEqual([2, 3]);
    mover(c, "Kaito", { punto: { x: 4, y: 2.8 }, segundos: 1 });
    expect(r.pos!.y).toBe(3);
  });
  it("lo que declaró por su cuenta se pierde; lo del mismo segundo que el del Nara sale como copia", () => {
    for (const [suyo, sale] of [[3, true], [2, false]] as const) {
      const { c, k, lanza, atrapa } = atrapado();
      registrarTecnica(k, KAGE, { combate: c, porTurno: 15 });
      gastarAccion(k);
      anotarDeclaracion(c, k);
      lanza("Kaito", "Ren", 3);
      lanza("Ren", "Kaito", suyo);
      const foto = fotoDeFila(c, c.pendientes!.find((x) => x.tecnica.id === "NARA101B"));
      atrapa();
      const avisos = cortarFila(c, foto).join(" ");
      expect(c.pendientes!.some((x) => x.atacante === "Ren")).toBe(sale);
      if (!sale) expect(avisos).toMatch(/no llega a salir: Ren está atrapado en la sombra.*Ren imita a Kaito: si lleva en la mano/);
      // Lo del Nara, lo último de su segundo.
      expect(c.pendientes!.at(-1)!.atacante).toBe("Kaito");
    }
  });
  it("copia la esquiva y se libra; con un árbol al lado no puede y le da", () => {
    for (const [elementos, daño] of [[[], 0], [[arbol(-0.7, 10)], 10]] as [ElementoMapa[], number][]) {
      const { c, r, lanza, atrapa, copia, esquiva } = atrapado(elementos);
      atrapa();
      esquiva();
      lanza("Kaito", "Ren", 1);
      expect(avisoDeCopia(c, buscarParticipante(c, "Kaito")!)).toMatch(/Ren imita/);
      copia();
      expect([avisoDeCopia(c, buscarParticipante(c, "Kaito")!), r.acciones ?? 0]).toEqual(["", 0]);
      expect(resolverAtaque(c, "Kaito", "Ren", "ninguna")).toMatchObject({ motivo: expect.stringMatching(/antes va/) });
      // Declaró antes, pero sabe lo que le van a copiar: puede esquivar.
      expect(resolverAtaque(c, "Ren", "Kaito", "esquiva", { hacia: { x: 2, y: 0 } })).toMatchObject({ receptor: null });
      expect(resolverAtaque(c, "Kaito", "Ren", "ninguna")).toMatchObject({ daño });
    }
  });
  it("andar a la vez no le libra, y lo copiado sale hacia el lado contrario", () => {
    const { c, r, lanza, atrapa, copia } = atrapado();
    atrapa();
    expect(declararMovimiento(c, "Kaito", { punto: { x: 3, y: 0 }, segundos: 1 })).toHaveProperty("resumen");
    lanza("Kaito", "Ren", 1);
    copia();
    const t = c.pendientes!.find((x) => x.imita !== undefined)!;
    expect(resolverAtaque(c, "Ren", "Kaito", "ninguna")).toHaveProperty("resumen");
    expect(r.pos).toMatchObject({ x: -3, y: 10 });
    expect(t.tecnica.tiro).toMatchObject({ desde: { x: -3, y: 10 }, hacia: { x: 0, y: 0 } });
    expect(resolverAtaque(c, "Kaito", "Ren", "ninguna")).toMatchObject({ receptor: "Ren" });
  });
  it("con el Kawamawari, que esquiva en el sitio, el atrapado también se libra", () => {
    const { c, lanza, atrapa, copia, esquiva } = atrapado([], ["DEFE103E"]);
    atrapa();
    esquiva();
    lanza("Kaito", "Ren", 1);
    copia();
    expect(resolverAtaque(c, "Ren", "Kaito", "esquiva")).toMatchObject({ resumen: expect.stringMatching(/Ren copia el giro/) });
    expect(resolverAtaque(c, "Kaito", "Ren", "ninguna")).toMatchObject({ daño: 0, resumen: expect.stringMatching(/no le da/) });
  });
});

describe("la sombra suelta a quien queda fuera de su Rango (Ivan, 26-12-2026)", () => {
  const con = (rango: number, elementos: ElementoMapa[] = []) => {
    const s = atrapado(elementos);
    const t: TecnicaLanzada = { ...KAGE, efectos: [{ valor: rango, tipo: "de Rango" }, ...KAGE.efectos] };
    registrarTecnica(s.k, t, { combate: s.c, porTurno: 15 });
    ponerControl(s.k, s.r, t, "control_fisico");
    unirSombra(s.c, s.k, s.r, true, t);
    return s;
  };
  const sigue = ({ k, r }: ReturnType<typeof con>) => [!motivoNoActua(r), k.mantenidas.some((m) => m.id === "NARA101B")];

  it("al acabar el segundo en que se aleja, y con el último se acaba el Kagemane", () => {
    const s = con(12);
    // Ren copia el paso hacia atrás: 10 + 2 × 2 = 14 m.
    declararMovimiento(s.c, "Kaito", { punto: { x: 0, y: -2 }, segundos: 1, desde: 1 });
    declararMovimiento(s.c, "Kaito", { punto: { x: 0, y: -4 }, segundos: 1, desde: 2 });
    avanzar(s.c, { cierre: true });
    expect(s.c.hecho!.join(" ")).toMatch(/suelta a Ren: necesita 14 m de Rango y tiene 12\. .*Kagemane No Jutsu se acaba/);
    expect(sigue(s)).toEqual([true, false]);
    // Suelto desde el segundo 2: ya no le copia el paso.
    expect([s.k.pos!.y, s.r.pos!.y]).toEqual([-4, 12]);
    expect(s.r.enSombraDe).toBeUndefined();
  });
  it("si no se pasa, sigue atrapado; al cerrar el turno también se mira", () => {
    const s = con(14);
    mover(s.c, "Kaito", { punto: { x: 0, y: -2 }, segundos: 1 });
    finDeTurno(s.c);
    expect(sigue(s)).toEqual([false, true]);
    mover(s.c, "Kaito", { punto: { x: 0, y: -3 }, segundos: 1 });
    expect(finDeTurno(s.c).join(" ")).toMatch(/necesita 16 m de Rango y tiene 14/);
    expect(sigue(s)).toEqual([true, false]);
  });
  it("por las sombras del mapa no gasta; si la sombra se va, lo suelta", () => {
    const s = con(6, [{ nombre: "Toldo", tipo: "sombra", x: 0, y: 5, ancho: 4, largo: 6 }]);
    finDeTurno(s.c);
    expect(sigue(s)).toEqual([false, true]);
    s.c.mapa!.elementos = [];
    finDeTurno(s.c);
    expect(sigue(s)).toEqual([true, false]);
  });
  it("el Kōrin con el que lo atrapó sigue contando mientras toque una sombra", () => {
    const toldo: ElementoMapa = { nombre: "Toldo", tipo: "sombra", x: 0, y: 3, ancho: 2, largo: 2 };
    const s = con(5, [toldo]);
    s.r.rangoDeSombra!.korin = 4;
    finDeTurno(s.c);
    finDeTurno(s.c);
    expect(sigue(s)).toEqual([false, true]);
    s.c.mapa!.elementos = [];
    finDeTurno(s.c);
    expect(sigue(s)).toEqual([true, false]);
  });
  it("en un combate de antes, con el Rango del Kagemane que mantiene", () => {
    const s = con(12);
    delete s.r.enSombraDe;
    delete s.r.rangoDeSombra;
    s.r.pos = { x: 0, y: 13 };
    finDeTurno(s.c);
    expect(sigue(s)).toEqual([true, false]);
  });
});
