import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ataquesContraPJ,
  blancoDelCentro,
  buscarParticipante,
  clonesDe,
  distinguir,
  empezarCombate,
  estadoCombate,
  fijarCentro,
  aLaVista,
  finDeTurno,
  pasaInadvertido,
  reduccionVision,
  prepararEscenario,
  registrarTecnica,
  resolverAtaque,
  mover,
  sinDelatar,
  type Combate,
  type Participante,
  type TecnicaLanzada,
} from "./combate.js";
import { deshacerClon } from "./combate/clones.js";
import { anotarDeclaracion, panelCombate } from "./turnos.js";

// Los clones despistan (Ivan, 24-12-2026: «Tirada para distinguirte»).
const atributos = { FUE: 20, DES: 20, CCK: 40, INT: 20 };
const cuerpo = { salud: 20, velocidad: 20, tenketsu: 10, sigilo: 10 };
const tec = (id: string, efectos: [number, string][] = [], extra: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre: id, naturaleza: "Ninjutsu", nivel: 1, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })), ...extra });
const puno = () => tec("PUNO", [[10, "de Daño"]], { naturaleza: "Taijutsu" });
const kunai = () => tec("KUNAI", [[10, "de Daño"]], { proyectil: true });
const bomba = () => tec("BOMBA", [[10, "de Daño"], [3, "de Radio"]]);
const barro = () => tec("KONDOT", [], { nivel: 3, nombre: "Doton: Kage Bunshin" });
const humo = () => ({ ...tec("GENBUN", [], { nivel: 1, nombre: "Bunshin No Jutsu" }), efectos: [{ valor: null, tipo: "3 clones" }] });

/** Los dados, en orden (de 0 a 1); al acabarse, el último. */
const dados = (...n: number[]) => {
  const m = vi.spyOn(Math, "random");
  n.slice(0, -1).forEach((x) => m.mockReturnValueOnce(x));
  m.mockReturnValue(n.at(-1)!);
};
const tirada = (n: number) => (n - 0.5) / 20;
afterEach(() => void vi.restoreAllMocks());

function campo() {
  const c = empezarCombate({ nombre: "Yo", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo }]);
  prepararEscenario(c, { posiciones: [{ nombre: "Yo", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 5 }], elementos: [] });
  const yo = buscarParticipante(c, "Yo")!;
  const ren = buscarParticipante(c, "Ren")!;
  for (const p of [yo, ren]) Object.assign(p, { vida: 100, vidaMax: 100, chakra: 100, chakraMax: 500 });
  const lanza = (p: Participante, t: TecnicaLanzada) => {
    const notas = registrarTecnica(p, t, { combate: c });
    anotarDeclaracion(c, p);
    return notas;
  };
  return { c, yo, ren, lanza };
}
const sabe = (c: Combate, p: Participante, de: string, ve: boolean) => (p.despiste = { [de]: { turno: c.turno, clones: ve ? clonesDe(c, buscarParticipante(c, de)!).map((x) => x.nombre) : [], ilusiones: ve ? 9 : 0, nota: "" } });

describe("La tirada para distinguir", () => {
  it("1d20 + Sigilo contra el Sigilo del original, una vez por turno", () => {
    const { c, yo, ren, lanza } = campo();
    lanza(yo, barro());
    dados(tirada(10), tirada(9)); // primero el dado del que se oculta
    expect(distinguir(c, ren, yo)).toMatchObject({ ve: false, nota: expect.stringContaining("9 + 10 = 19 contra 10 + 10 = 20") });
    dados(tirada(1), tirada(19));
    expect(distinguir(c, ren, yo).nota).toContain("9 + 10 = 19"); // la misma de este turno
  });

  it("cada tirada ganada delata a un clon, y ya no vuelve a engañar; los nuevos, sí", () => {
    const { c, yo, ren, lanza } = campo();
    lanza(yo, barro());
    const engañan = () => sinDelatar(c, ren, yo).solidos.map((x) => x.nombre);
    const turno = (gana: boolean, cual = 0) => {
      c.turno++;
      dados(tirada(10), tirada(gana ? 12 : 3), cual);
      return distinguir(c, ren, yo);
    };
    expect(turno(true, 0.4)).toMatchObject({ ve: false, nota: expect.stringContaining("Ren delata a Clon 2 de Yo") });
    expect(engañan()).toEqual(["Clon de Yo", "Clon 3 de Yo"]);
    turno(false);
    expect(engañan()).toHaveLength(2);
    // Y su ataque ya no se va contra el delatado.
    dados(0.9);
    lanza(ren, puno());
    expect(ren.ultima!.blanco!.nombre).toBe("Clon 3 de Yo");
    turno(true);
    expect(turno(true)).toMatchObject({ ve: true, nota: expect.stringContaining("ya sabe cuál es el verdadero Yo") });
    lanza(ren, puno());
    expect(ren.ultima!.blanco).toMatchObject({ nombre: "Yo", ve: true });
    lanza(yo, barro());
    expect(engañan()).toHaveLength(3);
  });

  it("el Sharingan no falla; el Byakugan tira como los demás; la mala visión resta", () => {
    const { c, yo, ren, lanza } = campo();
    lanza(yo, barro());
    dados(tirada(10), tirada(10));
    ren.efectos.push({ nombre: "Reducción de Visión", valor: 5, nivel: null, turnos: 3, origen: "X" });
    expect(distinguir(c, ren, yo).ve).toBe(false);
    expect(sinDelatar(c, ren, yo).solidos).toHaveLength(3);
    ren.mantenidas = [{ id: "UCHI101B", nombre: "Sharingan", porTurno: 0 }];
    expect(distinguir(c, ren, yo).ve).toBe(true);
    ren.efectos = [];
    delete ren.despiste;
    ren.mantenidas = [{ id: "HYUG101B", nombre: "Byakugan", porTurno: 0, efectos: [{ valor: 8, tipo: "de Reducción de Sigilo" }] }];
    dados(tirada(10), tirada(9));
    distinguir(c, ren, yo);
    expect(sinDelatar(c, ren, yo).solidos).toHaveLength(3);
  });

  it("Sumi Bunshin: quien detecta su chakra compara Control de Chakra", () => {
    const { c, yo, ren, lanza } = campo();
    lanza(yo, tec("EMAK202E", [], { variante: "Sumi Bunshin" }));
    ren.mantenidas = [{ id: "SENSOR", nombre: "Sensor", porTurno: 0, efectos: [{ valor: 8, tipo: "de Reducción de Sigilo" }] }];
    expect(distinguir(c, ren, yo)).toMatchObject({ ve: false, nota: expect.stringContaining("Control de Chakra 40 contra 40") });
    ren.atributos.CCK = 45;
    c.turno++;
    expect(distinguir(c, ren, yo).ve).toBe(true);
  });
});

describe("A quién va el ataque de un rival", () => {
  it("si no lo distingue, al azar entre los que le llegan; si es a un clon, no viene contra el PJ", () => {
    const { c, yo, ren, lanza } = campo();
    lanza(yo, barro());
    sabe(c, ren, "Yo", false);
    dados(0.3); // de 4, el segundo
    lanza(ren, puno());
    expect(ren.ultima!.blanco).toMatchObject({ nombre: "Clon de Yo", de: "Yo" });
    expect(ataquesContraPJ(c)).toEqual([]);
    expect(panelCombate(c).contraTi).toEqual([]);
    expect(resolverAtaque(c, "Ren", "Yo", "ninguna")).toEqual({ motivo: expect.stringContaining("«Clon de Yo»") });
    ren.pos = { ...clonesDe(c, yo)[0]!.pos!, y: 1 };
    expect(resolverAtaque(c, "Ren", "Clon de Yo", "ninguna")).toMatchObject({ receptor: "Clon de Yo" });
  });

  it("si lo distingue, elige; nombrar al original en «centro» no cambia lo sorteado", () => {
    const { c, yo, ren, lanza } = campo();
    lanza(yo, barro());
    sabe(c, ren, "Yo", true);
    lanza(ren, puno());
    expect(ataquesContraPJ(c)).toHaveLength(1);
    c.pendientes = [];
    sabe(c, ren, "Yo", false);
    dados(0.9);
    lanza(ren, puno());
    expect(ren.ultima!.blanco!.nombre).toBe("Clon 3 de Yo");
    dados(0);
    expect(blancoDelCentro(c, ren, "Yo")).toMatchObject({ centro: "", nota: expect.stringContaining("Clon 3 de Yo") });
  });

  it("un proyectil sale hacia el que le ha tocado; y un área también", () => {
    const { c, yo, ren, lanza } = campo();
    lanza(yo, barro());
    sabe(c, ren, "Yo", false);
    const [k] = clonesDe(c, yo);
    k!.pos = { x: 8, y: 0 };
    dados(0.3);
    lanza(ren, kunai());
    expect(ren.ultima!.tiro!.hacia).toMatchObject({ x: 8, y: 0 });
    expect(ataquesContraPJ(c)).toEqual([]);
    c.pendientes = [];
    lanza(ren, bomba());
    const { centro } = blancoDelCentro(c, ren, "0, 0");
    expect(centro).toBe("Clon de Yo");
    fijarCentro(c, ren, centro);
    expect(ren.ultima!.centro).toMatchObject({ x: 8, y: 0 });
  });

  it("las ilusiones del Bunshin No Jutsu también se llevan el golpe, pero no un área", () => {
    const { c, yo, ren, lanza } = campo();
    lanza(yo, humo());
    sabe(c, ren, "Yo", false);
    dados(0.9);
    lanza(ren, kunai());
    expect(ren.ultima!.blanco).toMatchObject({ nombre: "clon de Yo", ilusorio: true });
    expect(ren.ultima!.tiro).toBeUndefined();
    expect(ataquesContraPJ(c)).toEqual([]);
    expect(resolverAtaque(c, "Ren", "Yo", "ninguna")).toHaveProperty("motivo");
    expect(resolverAtaque(c, "Ren", "clon de Yo", "ninguna")).toHaveProperty("resumen");
    expect(yo.clones!.cantidad).toBe(2);
    c.pendientes = [];
    lanza(ren, bomba());
    expect(ren.ultima!.blanco!.nombre).toBe("Yo");
  });
});

describe("Los clones de un rival, a la vista del jugador", () => {
  it("si no lo distingue, todos iguales en el panel y en el mapa; los delatados, con ojos en X", () => {
    const { c, yo, ren, lanza } = campo();
    dados(tirada(15), tirada(3), 0); // la tirada, y no se cruza con ningún clon
    const notas = lanza(ren, barro());
    expect(notas.join(" ")).toContain("Yo no distingue al verdadero Ren");
    ren.vida = 60;
    let m = panelCombate(c);
    const rivales = () => m.luchadores.filter((l) => l.bando === "rival");
    expect(rivales().map((l) => [l.nombre, l.vida?.actual, l.iguales])).toEqual([["Ren", 60, 4]]);
    expect(m.mapa!.posiciones.filter((p) => p.bando === "rival").map((p) => [p.nombre, p.falso])).toEqual(Array(4).fill(["Ren", undefined]));
    expect(estadoCombate(c)).toContain("El PJ no distingue al verdadero Ren");
    sabe(c, yo, "Ren", true);
    m = panelCombate(c);
    expect(m.mapa!.posiciones.filter((p) => p.falso).map((p) => p.nombre)).toEqual(["Clon de Ren", "Clon 2 de Ren", "Clon 3 de Ren"]);
    expect(rivales().map((l) => [l.nombre, l.vida?.actual, l.iguales, l.clon])).toEqual([["Ren", 60, undefined, undefined], ...["Clon de Ren", "Clon 2 de Ren", "Clon 3 de Ren"].map((n) => [n, 100, undefined, true])]);
    expect(estadoCombate(c)).not.toContain("no distingue");
  });

  it("los ataques de un clon salen a nombre del original", () => {
    const { c, yo, ren, lanza } = campo();
    lanza(ren, barro());
    sabe(c, yo, "Ren", false);
    lanza(clonesDe(c, ren)[1]!, puno());
    expect(panelCombate(c).contraTi).toEqual(["Ren: PUNO"]);
    expect(panelCombate(c).ataques![0]!.de).toBe("Ren");
  });

  it("al sacarlos se cruza con uno; al empezar cada turno, el PJ tira y puede delatar a otro", () => {
    const { c, yo, ren, lanza } = campo();
    dados(tirada(15), tirada(3), 0.3);
    lanza(ren, barro());
    expect(ren.pos).not.toEqual({ x: 0, y: 5 });
    expect(clonesDe(c, ren)[0]!.pos).toMatchObject({ x: 0, y: 5 });
    dados(tirada(3), tirada(15), 0.4);
    expect(finDeTurno(c).join(" ")).toContain("Yo delata a Ren 3");
    const m = panelCombate(c);
    expect(m.mapa!.posiciones.filter((p) => p.bando === "rival").map((p) => [p.nombre, !!p.falso])).toEqual([["Ren", false], ["Ren", false], ["Clon 2 de Ren", true], ["Ren", false]]);
  });

  it("con el original oculto, el clon que se ve pasa por él (Ivan, 24-12-2026)", () => {
    const { c, yo, ren, lanza } = campo();
    lanza(yo, tec("KONDOT", [], { nivel: 1 }));
    const [k] = clonesDe(c, yo);
    pasaInadvertido(c, "Yo", "Ren", true);
    sabe(c, ren, "Yo", false);
    dados(0);
    lanza(ren, puno());
    expect(ren.ultima!.blanco!.nombre).toBe(k!.nombre); // el original no entra en el sorteo
    expect(estadoCombate(c)).toMatch(/Para Ren, Clon de Yo puede ser Yo: que lo trate como al original .*no sabe dónde está el de verdad/);
    // Detrás de una roca, igual.
    delete yo.ocultoDe;
    expect(aLaVista(c, ren, yo)).toBe(true);
    c.mapa!.elementos = [{ nombre: "Roca", tipo: "obstaculo", x: 0, y: 2.5, radio: 1, altura: 3 }];
    expect(aLaVista(c, ren, yo)).toBe(false);
  });

  it("si el jugador solo ve al clon de un rival, no sabe que hay clones", () => {
    const { c, yo, ren, lanza } = campo();
    dados(tirada(3), tirada(15), 0); // la tirada del PJ lo delata al salir…
    lanza(ren, tec("KONDOT", [], { nivel: 1 }));
    const [k] = clonesDe(c, ren);
    expect(sinDelatar(c, yo, ren).solidos).toEqual([]);
    pasaInadvertido(c, "Ren", "Yo", false); // …pero los ha sacado con Hide, sin que lo vea
    expect(sinDelatar(c, yo, ren).solidos).toEqual([k]);
    expect(k!.inadvertido).toEqual({ posicion: true });
    delete k!.inadvertido;
    pasaInadvertido(c, "Ren", "Yo", true); // el original se aparta sin que se vea y queda el clon
    const m = panelCombate(c);
    expect(m.mapa!.posiciones.filter((p) => p.bando === "rival")).toEqual([expect.objectContaining({ nombre: "Ren", x: k!.pos!.x, y: k!.pos!.y })]);
    expect(m.luchadores.filter((l) => l.bando === "rival").map((l) => [l.nombre, l.iguales])).toEqual([["Ren", undefined]]);
    dados(tirada(15), tirada(3), 0);
    expect(finDeTurno(c).join(" ")).not.toContain("clon");
  });

  it("al desaparecer, un Kage Bunshin deja 1 m de niebla densa hasta el final del turno siguiente (Ivan, 24-12-2026)", () => {
    const { c, yo, lanza } = campo();
    lanza(yo, tec("KONDOT", [], { nivel: 1 }));
    const [k] = clonesDe(c, yo);
    const sitio = { ...k!.pos! };
    k!.invocacion!.clon!.rehace = 0;
    k!.vida = 0;
    expect(deshacerClon(c, k!)).toContain("niebla densa");
    expect(c.nubes).toEqual([expect.objectContaining({ tipo: "niebla", centro: sitio, radio: 1 })]);
    yo.pos = { ...sitio };
    finDeTurno(c);
    expect(reduccionVision(yo)).toBe(10);
    expect(reduccionVision(buscarParticipante(c, "Ren")!)).toBe(0);
    finDeTurno(c);
    expect(c.nubes).toEqual([]);
    expect(reduccionVision(yo)).toBe(0);
  });

  it("el jugador elige a cuál ataca", () => {
    const { c, yo, ren, lanza } = campo();
    lanza(ren, barro());
    sabe(c, yo, "Ren", false);
    lanza(yo, puno());
    expect(yo.ultima!.blanco).toBeUndefined();
    yo.pos = { ...ren.pos!, y: ren.pos!.y - 1 };
    expect(resolverAtaque(c, "Yo", "Ren", "ninguna")).toMatchObject({ receptor: "Ren" });
  });
});

describe("Perderlos de vista (Ivan, 25-12-2026)", () => {
  const deHumo = (c: Combate, x: number, y: number, radio = 3) => (c.nubes = [{ tipo: "humo", tecnica: "Bomba de humo", origen: "HUMO", de: "Yo", turnos: 3, centro: { x, y }, radio }]);
  function delatados(sitio = { x: 0, y: 1 }) {
    const { c, yo, ren, lanza } = campo();
    ren.pos = { x: 0, y: 12 };
    dados(tirada(10));
    lanza(yo, barro());
    clonesDe(c, yo).forEach((k, i) => (k.pos = { x: sitio.x + i / 10, y: sitio.y }));
    sabe(c, ren, "Yo", true);
    return { c, yo, ren, engañan: () => sinDelatar(c, ren, yo).solidos.length };
  }

  it("si el original y sus clones entran en el humo, los delatados vuelven a despistar", () => {
    const { c, ren, yo, engañan } = delatados();
    expect(engañan()).toBe(0);
    deHumo(c, 0, 0);
    // Dentro no se les puede delatar, aunque gane la tirada.
    dados(0.999);
    expect(finDeTurno(c).join(" ")).toContain("Ren pierde de vista a Yo");
    expect(engañan()).toBe(3);
    expect(distinguir(c, ren, yo).ve).toBe(false);
    expect(engañan()).toBe(3);
    // Al salir, hay que volver a delatarlos.
    c.nubes = [];
    finDeTurno(c);
    ren.cuerpoActual.sigilo = 60;
    distinguir(c, ren, yo);
    expect(engañan()).toBe(2);
  });

  it("si solo entra un clon delatado y al original se le ve, se sabe quién es", () => {
    const { c, engañan } = delatados({ x: 8, y: 0 });
    deHumo(c, 8, 0, 2);
    finDeTurno(c);
    expect(engañan()).toBe(0);
  });

  it("con entrar moviéndose basta, y el muro tapa igual; quien ve en el humo no los pierde", () => {
    const a = delatados();
    deHumo(a.c, 0, 1, 1.5);
    a.yo.pos = { x: 6, y: 1 };
    expect(mover(a.c, "Yo", { punto: { x: 1, y: 1 }, segundos: 1 })).toMatchObject({ resumen: expect.stringContaining("pierde de vista") });
    expect(a.engañan()).toBe(3);

    const m = delatados();
    m.c.mapa!.elementos.push({ nombre: "Muro", tipo: "obstaculo", x: 0, y: 5, ancho: 10, largo: 1 });
    finDeTurno(m.c);
    expect(m.engañan()).toBe(3);

    const b = delatados();
    deHumo(b.c, 0, 0);
    b.ren.veEn = ["humo"];
    finDeTurno(b.c);
    expect(b.engañan()).toBe(0);
  });

  it("al PJ le pasa lo mismo con los de un rival, y la niebla de todo el campo o la clara no cuentan", () => {
    const { c, yo, ren, lanza } = campo();
    dados(tirada(10));
    lanza(ren, barro());
    sabe(c, yo, "Ren", true);
    dados(0.001);
    c.nubes = [{ tipo: "niebla", tecnica: "Niebla", origen: "X", de: "Ren", turnos: 3 }, { tipo: "niebla_clara", tecnica: "Vapor", origen: "Y", de: "Ren", turnos: 3, centro: { x: 0, y: 5 }, radio: 9 }];
    finDeTurno(c);
    expect(sinDelatar(c, yo, ren).solidos).toHaveLength(0);
    deHumo(c, ren.pos!.x, ren.pos!.y, 6);
    finDeTurno(c);
    expect(sinDelatar(c, yo, ren).solidos).toHaveLength(3);
    expect(panelCombate(c).luchadores.filter((l) => l.nombre.includes("Clon"))).toEqual([]);
  });
});

describe("Marco del rango en el mapa (Ivan, 27-12-2026)", () => {
  it("cada uno lleva el suyo, un clon el de su original y quien no es ninja, ninguno", () => {
    const { c, yo, ren, lanza } = campo();
    const marcos = () => panelCombate(c).mapa!.posiciones.map((p) => [p.rango, p.aldea]);
    expect(marcos()).toEqual([[undefined, undefined], [undefined, undefined]]);
    Object.assign(yo, { rango: "tokubetsu_jonin", aldea: "konoha" });
    Object.assign(ren, { rango: "kage", aldea: "suna" });
    lanza(ren, barro());
    expect(clonesDe(c, ren).length).toBeGreaterThan(0);
    const [mio, ...suyos] = marcos();
    expect(mio).toEqual(["TOKUBETSU_JONIN", undefined]);
    expect(suyos.length).toBe(1 + clonesDe(c, ren).length);
    for (const s of suyos) expect(s).toEqual(["KAGE", "SUNA"]);
  });
});
