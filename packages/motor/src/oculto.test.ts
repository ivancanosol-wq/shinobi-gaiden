import { describe, expect, it } from "vitest";
import {
  aCiegas,
  buscarParticipante,
  descubrir,
  empezarCombate,
  estadoCombate,
  fijarCentro,
  motivoBuscar,
  mover,
  ocultarse,
  ocultoPara,
  pasaInadvertido,
  prepararEscenario,
  registrarTecnica,
  resolverAtaque,
  type TecnicaLanzada,
} from "./combate.js";
import { anotarDeclaracion, cerrarTurno, faltaPorResolver, panelCombate } from "./turnos.js";
import "./pruebas-sin-critico.js";

/** Normas 13.6 (Ivan, 26-12-2026): a quien no se ha descubierto no se sabe dónde apuntarle. */
const atributos = { FUE: 14, DES: 14, CCK: 14, INT: 14 };
const cuerpo = { velocidad: 10, sigilo: 10, salud: 40, tenketsu: 40 };
const tec = (id: string, naturaleza: string, efectos: [number, string][], mas: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre: id, naturaleza, nivel: 1, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })), ...mas });
const kunai = () => tec("BUKI002R", "Bukijutsu", [[10, "de Daño"], [40, "de Rango"]], { arma: "arrojadiza", proyectiles: 1 });
const puno = () => tec("TAIJ001R", "Taijutsu", [[10, "de Daño"]]);
const bola = () => tec("KATO9", "Katon", [[10, "de Daño"], [30, "de Rango"], [3, "de Radio"]]);
const genjutsu = () => tec("GENJ9", "Genjutsu", [[10, "de Daño"], [30, "de Rango"]]);

const campo = () => {
  const c = empezarCombate({ nombre: "Yo", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo }] as Parameters<typeof empezarCombate>[1]);
  prepararEscenario(c, { posiciones: [{ nombre: "Yo", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 10 }], elementos: [] });
  const yo = buscarParticipante(c, "Yo")!;
  const ren = buscarParticipante(c, "Ren")!;
  const lanza = (p: typeof yo, t: TecnicaLanzada, centro?: string) => {
    registrarTecnica(p, t, { combate: c });
    anotarDeclaracion(c, p);
    if (centro) expect(fijarCentro(c, p, centro)).toHaveProperty("resumen");
    return p.ultima!;
  };
  return { c, yo, ren, lanza };
};
/** Se oculta en (0, 0) y se aparta sin que lo vean. */
const escondido = (x = 5) => {
  const k = campo();
  ocultarse(k.c, k.yo, k.ren);
  expect(mover(k.c, "Yo", { punto: { x, y: 0 }, segundos: 1 })).toHaveProperty("resumen");
  return k;
};

describe("atacar a quien no se ha descubierto", () => {
  it("un proyectil va a donde lo vio por última vez, aunque el narrador diga su nombre", () => {
    for (const centro of [undefined, "Yo"]) {
      const { c, yo, ren, lanza } = escondido();
      expect(lanza(ren, kunai(), centro).tiro!.hacia).toMatchObject({ x: 0, y: 0 });
      expect(resolverAtaque(c, "Ren", "Yo", "ninguna")).toMatchObject({ daño: 0, falla: true });
      expect(ocultoPara(ren, yo)).not.toBeNull();
    }
  });
  it("le da si sigue en esa línea, y entonces ya saben dónde está", () => {
    const { c, yo, ren, lanza } = escondido(0.5);
    lanza(ren, kunai());
    expect(resolverAtaque(c, "Ren", "Yo", "ninguna")).toMatchObject({ receptor: "Yo", resumen: expect.stringContaining("Ya se ve dónde está Yo") });
    expect(ocultoPara(ren, yo)).toBeNull();
  });
  it("un área cae en ese sitio: le da si sigue dentro de su Radio", () => {
    const lejos = escondido(5);
    expect(lejos.lanza(lejos.ren, bola())).toBeTruthy();
    const r = resolverAtaque(lejos.c, "Ren", "Yo", "ninguna");
    expect(r).toHaveProperty("motivo");
    expect(resolverAtaque(lejos.c, "Ren", "Yo", "fuera_de_alcance")).toMatchObject({ daño: 0 });
    expect(faltaPorResolver(lejos.c)).toBeNull();
    const cerca = escondido(2);
    cerca.lanza(cerca.ren, bola());
    expect(resolverAtaque(cerca.c, "Ren", "Yo", "ninguna")).toMatchObject({ receptor: "Yo" });
  });
  it("un golpe a ciegas le da si lo tiene al alcance, y puede defenderse; si no, falla", () => {
    const { c, yo, ren, lanza } = escondido(1);
    ren.pos = { x: 1, y: 1.5 };
    lanza(ren, puno());
    expect(resolverAtaque(c, "Ren", "Yo", "ninguna")).toMatchObject({ receptor: "Yo" });
    expect(ocultoPara(ren, yo)).toBeNull();
    const d = escondido(1);
    d.ren.pos = { x: 1, y: 1.5 };
    d.lanza(d.ren, puno());
    registrarTecnica(d.yo, { id: "DEFE001R", nombre: "Esquiva", naturaleza: "Taijutsu", nivel: 1, efectos: [] }, { combate: d.c });
    expect(resolverAtaque(d.c, "Ren", "Yo", "esquiva")).toMatchObject({ daño: 0 });
    const e = escondido(5);
    e.ren.pos = { x: 0, y: 1 };
    e.lanza(e.ren, puno());
    expect(resolverAtaque(e.c, "Ren", "Yo", "ninguna")).toMatchObject({ falla: true, resumen: expect.stringContaining("a ciegas") });
    expect(faltaPorResolver(e.c)).toBeNull();
  });
  it("sombras y genjutsus no pueden ir contra él; lo lanzado antes de que se ocultara, sí", () => {
    const { c, yo, ren } = escondido(1);
    expect(aCiegas(c, ren, yo, genjutsu())).toContain("necesita verlo");
    expect(aCiegas(c, ren, yo, tec("NARA101B", "Yin", [[30, "de Rango"]]))).toContain("necesita verlo");
    const d = campo();
    d.lanza(d.ren, genjutsu());
    ocultarse(d.c, d.yo, d.ren);
    expect(aCiegas(d.c, d.ren, d.yo, d.ren.ultima, d.c.pendientes![0])).toBeNull();
  });
  it("quien va hacia él, va a donde lo vio", () => {
    const { c, ren } = escondido(5);
    ren.pos = { x: 0, y: 4 };
    mover(c, "Ren", { hacia: "Yo", segundos: 1 });
    expect(ren.pos).toMatchObject({ x: 0, y: 1 });
  });
});

describe("hasta cuándo sigue oculto", () => {
  it("sigue el turno siguiente; al moverse sin tirar, lo ven", () => {
    const { c, yo, ren } = escondido();
    cerrarTurno(c);
    cerrarTurno(c);
    expect(ocultoPara(ren, yo)?.visto).toMatchObject({ x: 0, y: 0 });
    expect(estadoCombate(c)).toContain("Ren no sabe dónde está (lo vio en 0, 0)");
    // Con otra tirada ganada, sigue oculto y su último sitio es el de antes.
    ocultarse(c, yo, ren);
    mover(c, "Yo", { punto: { x: 8, y: 0 }, segundos: 1 });
    expect(ocultoPara(ren, yo)?.visto).toMatchObject({ x: 0, y: 0 });
    cerrarTurno(c);
    expect(mover(c, "Yo", { punto: { x: 9, y: 0 }, segundos: 1 })).toEqual({ resumen: expect.stringContaining("ya se le ve") });
    expect(ocultoPara(ren, yo)).toBeNull();
  });
  it("al atacar, lo ven cuando se resuelve", () => {
    const { c, yo, ren, lanza } = escondido();
    lanza(yo, kunai());
    expect(ocultoPara(ren, yo)).not.toBeNull();
    resolverAtaque(c, "Yo", "Ren", "ninguna");
    expect(ocultoPara(ren, yo)).toBeNull();
  });
  it("un rival oculto no sale en el mapa del jugador hasta que lo descubre, y el jugador tampoco le apunta", () => {
    const { c, yo, ren, lanza } = campo();
    pasaInadvertido(c, "Ren", "Yo", true);
    const rivales = () => panelCombate(c).mapa!.posiciones.filter((p) => p.nombre === "Ren");
    cerrarTurno(c);
    expect(rivales()).toEqual([]);
    ren.pos = { x: 6, y: 10 };
    expect(lanza(yo, kunai()).tiro!.hacia).toMatchObject({ x: 0, y: 10 });
    expect(resolverAtaque(c, "Yo", "Ren", "ninguna")).toMatchObject({ falla: true });
    descubrir(ren);
    expect(rivales()).toHaveLength(1);
  });
  it("buscarlo: una vez por turno, y solo si no se sabe dónde está", () => {
    const { c, yo, ren } = escondido();
    expect(motivoBuscar(c, ren, yo)).toBeNull();
    expect(motivoBuscar(c, ren, yo)).toContain("ya ha buscado");
    cerrarTurno(c);
    expect(motivoBuscar(c, ren, yo)).toBeNull();
    descubrir(yo);
    expect(motivoBuscar(c, ren, yo)).toContain("ya sabe dónde está");
  });
});
