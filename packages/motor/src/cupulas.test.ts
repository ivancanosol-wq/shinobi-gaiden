import { describe, expect, it } from "vitest";

import { buscarParticipante, colocarEnMontaña, columnasAlFinal, empezarCombate, fijarCentro, finDeTurno, prepararEscenario, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";
import { empujar, enCueva, mover, obstaculoEntre, noLlega, posicionEntre } from "./combate/posiciones.js";
import { enVuelo } from "./combate/vuelo.js";
import { conCupulas, rutaEntre } from "./combate/ruta.js";
import { anotarDeclaracion, cerrarTurno, panelCombate } from "./turnos.js";

// Cúpulas, columnas y colinas (Ivan, 23-12-2026: «la cúpula se crea alrededor del jugador y este
// queda dentro, no encima», «es como una mini cueva», «columnas son como árboles pero más altas y resistentes»).
const cuerpo = { salud: 60, velocidad: 20, tenketsu: 10, sigilo: 10 };
// CCK 40 → MCCK 2; FUE 20 → MFUE 1.
const pj = { nombre: "Kaito", atributos: { FUE: 20, DES: 30, CCK: 40, INT: 30 }, cuerpo };
const ren = { nombre: "Ren", atributos: { FUE: 10, DES: 10, CCK: 50, INT: 60 }, cuerpo };
const tec = (id: string, nombre: string, nivel: number, efectos: [number | null, string][], mas: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre, naturaleza: "Ninjutsu", nivel, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })), ...mas });
const muralla = () => tec("DOTO001R", "Doryūheki No Jutsu", 3, [[40, "de Resistencia"]], { naturaleza: "Doton" });
const cascabel = () => tec("MIRO002R", "Karakara Kekkai", 2, [[40, "de Resistencia"]]);
const cadenas = () => tec("KONJ302E", "Kōton: Suchīrudōmu", 3, [[50, "de Resistencia"]]);
const bola = (daño: number) => tec("KATO003R", "Gōka Dan No Jutsu", 2, [[daño, "de Daño"], [50, "de Rango"]], { naturaleza: "Katon" });
const columna = (rango = 10) => tec("DOTO002R", "Ganchūrō No Jutsu", 1, [[20, "de Daño"], [rango, "de Rango"]], { naturaleza: "Doton", dañoBase: 20 });

const preparar = (metros = 20) => {
  const c = empezarCombate(pj, [ren]);
  prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: metros }], elementos: [] });
  return { c, k: buscarParticipante(c, "Kaito")!, r: buscarParticipante(c, "Ren")! };
};
type Todo = ReturnType<typeof preparar>;
const cupula = (c: Todo["c"]) => c.mapa!.elementos.find((e) => e.tipo === "cupula");
const domo = ({ c, k }: Todo) => {
  k.especialidades = ["DOTO101E"];
  registrarTecnica(k, muralla(), { combate: c, con: ["DOTO101E"] });
};

describe("Cúpulas", () => {
  it("Enkei Keisei: la muralla es una cúpula y quien la hace queda dentro, en el suelo, como en una cueva", () => {
    const x = preparar();
    domo(x);
    expect(cupula(x.c)).toMatchObject({ x: 0, y: 0, radio: 2, aspecto: "roca", jutsu: { resistencia: 40 } });
    expect(x.k.pos).toEqual({ x: 0, y: 0 });
    expect(enCueva(x.c, x.k.pos)).toBe(true);
    expect(enCueva(x.c, x.r.pos)).toBe(false);
    expect(panelCombate(x.c).mapa!.elementos).toContainEqual(expect.objectContaining({ tipo: "cupula", resistencia: 40, tuya: true }));
  });

  it("para lo que viene de fuera y, si se rompe, pasa lo que sobra", () => {
    const x = preparar();
    registrarTecnica(x.r, bola(25), { combate: x.c });
    anotarDeclaracion(x.c, x.r);
    domo(x);
    expect(resolverAtaque(x.c, "Ren", "Kaito", "choque")).toMatchObject({ daño: 0, resumen: expect.stringContaining("le quedan 15 de Resistencia") });
    registrarTecnica(x.r, bola(25), { combate: x.c });
    anotarDeclaracion(x.c, x.r);
    expect(resolverAtaque(x.c, "Ren", "Kaito", "ninguna")).toMatchObject({ daño: 10, receptor: "Kaito" });
    expect(cupula(x.c)).toBeUndefined();
  });

  it("para también los golpes y deja fuera al rival que está pegado", () => {
    const { c, k, r } = preparar(1.5);
    registrarTecnica(k, cascabel(), { combate: c });
    expect(cupula(c)!.radio).toBe(1.2);
    const golpe = tec("TAIJ001R", "Golpe", 1, [[25, "de Daño"]], { naturaleza: "Taijutsu" });
    expect(noLlega(c, r, k, golpe, posicionEntre(c, r, k))).toMatch(/se interpone/);
  });

  it("los ataques de quien está dentro no salen, tampoco los del que la hizo (Ivan, 23-12-2026)", () => {
    const x = preparar();
    const antes = bola(10);
    registrarTecnica(x.k, antes, { combate: x.c });
    anotarDeclaracion(x.c, x.k);
    registrarTecnica(x.k, cascabel(), { combate: x.c });
    // Lo que lanzó antes de levantarla ya había salido.
    expect(noLlega(x.c, x.k, x.r, antes, posicionEntre(x.c, x.k, x.r))).toBeNull();
    registrarTecnica(x.k, bola(25), { combate: x.c });
    anotarDeclaracion(x.c, x.k);
    x.c.pendientes = x.c.pendientes!.slice(1);
    const vida = x.r.vida;
    expect(resolverAtaque(x.c, "Kaito", "Ren", "ninguna")).toMatchObject({ resumen: expect.stringContaining("le quedan 15 de Resistencia") });
    expect(x.r.vida).toBe(vida);
  });

  it("con los dos dentro no estorba", () => {
    const { c, k, r } = preparar(6);
    registrarTecnica(k, tec("SUNRAI", "Idaina Rainu Hariken", 3, [[40, "de Resistencia al daño externo"]]), { combate: c });
    expect(cupula(c)).toMatchObject({ radio: 10, aspecto: "rayo", jutsu: { resistencia: 40 } });
    // La Resistencia es la de la cúpula: no se suma además como escudo.
    expect(k.escudo ?? 0).toBe(0);
    c.turno++;
    expect(noLlega(c, r, k, bola(10), posicionEntre(c, r, k))).toBeNull();
    registrarTecnica(k, tec("SUNRAI", "Idaina Rainu Hariken", 5, [[80, "de Daño"]]), { combate: c });
    expect(cupula(c)).toBeUndefined();
  });

  it("puede ir alrededor de un aliado a 10 m, no más lejos", () => {
    const { c, k } = preparar();
    k.pos = { x: 0, y: 0 };
    const t = cascabel();
    registrarTecnica(k, t, { combate: c });
    expect(fijarCentro(c, k, "0, 8")).toHaveProperty("resumen");
    expect(cupula(c)).toMatchObject({ x: 0, y: 8, radio: 1.5 });
    expect(fijarCentro(c, k, "0, 14")).toHaveProperty("motivo");
  });

  it("la de cadenas encierra al rival: ese turno puede salir; después tiene que romperla", () => {
    const { c, k, r } = preparar(8);
    registrarTecnica(k, cadenas(), { combate: c });
    expect(cupula(c)).toMatchObject({ x: 0, y: 8, radio: 2, altura: 3, aspecto: "acero" });
    c.turno++;
    expect(mover(c, "Ren", { punto: { x: 0, y: 14 }, segundos: 1 })).toMatchObject({ motivo: expect.stringContaining("romperla") });
    expect(mover(c, "Ren", { punto: { x: 1, y: 8 }, segundos: 1 })).toHaveProperty("resumen");
    expect(r.pos!.z).toBeUndefined();
    registrarTecnica(r, bola(60), { combate: c });
    anotarDeclaracion(c, r);
    expect(resolverAtaque(c, "Ren", "muro de Kaito", "ninguna")).toMatchObject({ resumen: expect.stringContaining("se rompe") });
    expect(mover(c, "Ren", { punto: { x: 0, y: 14 }, segundos: 1 })).toHaveProperty("resumen");
  });

  it("recién echada, se puede salir", () => {
    const { c, k } = preparar(8);
    registrarTecnica(k, cadenas(), { combate: c });
    expect(mover(c, "Ren", { punto: { x: 0, y: 14 }, segundos: 1 })).toHaveProperty("resumen");
  });

  it("desde fuera se rodea o se trepa; su dueño entra y sale", () => {
    const x = preparar(6);
    domo(x);
    const fuera = conCupulas(x.c.mapa!.elementos, x.r.pos, () => false);
    expect(rutaEntre(fuera, x.r.pos!, { x: 0, y: -6 }).metros).toBeGreaterThan(12.5);
    expect(mover(x.c, "Kaito", { punto: { x: 0, y: 4 }, segundos: 1 })).toHaveProperty("resumen");
    expect(mover(x.c, "Kaito", { punto: { x: 0, y: 0 }, segundos: 1 })).toHaveProperty("resumen");
    expect(x.k.pos).toEqual({ x: 0, y: 0 });
  });

  it("un Empuje estampa contra ella", () => {
    const { c, k, r } = preparar(8);
    registrarTecnica(k, cadenas(), { combate: c });
    expect(empujar(c, k, r, 5)).toMatchObject({ contra: true, daño: 3 });
  });

  it("la de viento empuja 5 m a los rivales que pilla y dura el turno", () => {
    const { c, k, r } = preparar(2);
    registrarTecnica(k, tec("TATS203E", "Gōfū Bōheki", 2, [[40, "de Resistencia"], [2, "de Radio"]]), { combate: c });
    expect(r.pos).toEqual({ x: 0, y: 7 });
    expect(cupula(c)).toMatchObject({ radio: 2, aspecto: "viento" });
    finDeTurno(c);
    expect(cupula(c)).toBeUndefined();
  });
});

describe("Ganchūrō", () => {
  const pilar = (c: Todo["c"]) => c.mapa!.elementos.find((e) => e.nombre === "Columna de Kaito");

  it("deja una columna delante de a quien golpea, tan alta como su Rango y con Resistencia", () => {
    const { c, k } = preparar(6);
    registrarTecnica(k, columna(), { combate: c });
    anotarDeclaracion(c, k);
    resolverAtaque(c, "Kaito", "Ren", "ninguna");
    expect(pilar(c)).toMatchObject({ tipo: "obstaculo", x: 0, y: 4.5, radio: 1, altura: 10, aspecto: "roca", jutsu: { resistencia: 20 } });
    expect(columnasAlFinal(c)).toEqual([]);
  });

  it("le da a un enemigo que vuela si supera los 10 m (Ivan, 23-12-2026)", () => {
    const { c, k, r } = preparar(6);
    r.efectos.push({ nombre: "Volando", valor: 0, nivel: null, turnos: null });
    expect(enVuelo(r)).toBe(true);
    expect(noLlega(c, k, r, columna(10), posicionEntre(c, k, r))).toMatch(/que vuela/);
    registrarTecnica(k, columna(15), { combate: c });
    anotarDeclaracion(c, k);
    expect(resolverAtaque(c, "Kaito", "Ren", "ninguna")).toMatchObject({ daño: 20, receptor: "Ren" });
    expect(pilar(c)).toBeDefined();
  });

  it("si no golpea a nadie, queda donde se acaba su Rango", () => {
    const { c, k } = preparar(20);
    registrarTecnica(k, columna(), { combate: c });
    anotarDeclaracion(c, k);
    expect(cerrarTurno(c).avisos.join(" ")).toContain("Columna de Kaito");
    expect(pilar(c)).toMatchObject({ x: 0, y: 10 });
  });

  it("Tsuchi No Oka: una colina sin daño ni Resistencia, que sale debajo de él", () => {
    const { c, k } = preparar(20);
    k.especialidades = ["DOTO202E"];
    registrarTecnica(k, columna(), { combate: c, con: ["DOTO202E"] });
    anotarDeclaracion(c, k);
    const colina = () => c.mapa!.elementos.find((e) => e.nombre === "Colina de Kaito")!;
    expect(c.pendientes ?? []).toEqual([]);
    expect(colina()).toMatchObject({ ancho: 10, largo: 3, altura: 10, aspecto: "montaña" });
    expect(colina().jutsu!.resistencia).toBeUndefined();
    // Sale debajo de él (Ivan, 23-12-2026) y lo sube; con centro en otro sitio, delante.
    expect(k.pos).toEqual({ x: 0, y: 0, z: 10 });
    expect(colina()).toMatchObject({ x: 0, y: 0 });
    expect(fijarCentro(c, k, "0, 20")).toHaveProperty("resumen");
    expect(k.pos!.z).toBeUndefined();
    expect(colina().y).toBeGreaterThan(1.5);
    expect(fijarCentro(c, k, "Kaito")).toHaveProperty("resumen");
    expect(k.pos).toEqual({ x: 0, y: 0, z: 10 });
    expect(pilar(c)).toBeUndefined();
  });
});

describe("Montañas y colinas", () => {
  it("quien la levanta elige dónde quedan los suyos a los que pilla, él incluido (Ivan, 23-12-2026)", () => {
    const aiko = { ...ren, nombre: "Aiko", aliado: true };
    const lejos = { ...ren, nombre: "Goro", aliado: true };
    const c = empezarCombate(pj, [ren, aiko, lejos]);
    prepararEscenario(c, { posiciones: [{ nombre: "Kaito", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 20 }, { nombre: "Aiko", x: 3, y: 1 }, { nombre: "Goro", x: 0, y: -6 }], elementos: [] });
    const k = buscarParticipante(c, "Kaito")!;
    const a = buscarParticipante(c, "Aiko")!;
    expect(colocarEnMontaña(c, k, "Aiko: detrás")).toHaveProperty("motivo");
    k.especialidades = ["DOTO202E"];
    registrarTecnica(k, columna(), { combate: c, con: ["DOTO202E"] });
    const colina = c.mapa!.elementos.find((e) => e.aspecto === "montaña")!;
    expect(a.pos).toEqual({ x: 3, y: 1, z: 10 });
    // Detrás: el lado contrario al rival, enfrente de donde estaba.
    expect(colocarEnMontaña(c, k, "Aiko: detrás")).toHaveProperty("resumen");
    expect(a.pos!.x).toBe(3);
    expect(a.pos!.y).toBeLessThan(colina.y - colina.largo! / 2);
    expect(obstaculoEntre(c, buscarParticipante(c, "Ren")!.pos!, a.pos!)?.nombre).toBe("Colina de Kaito");
    expect(colocarEnMontaña(c, k, "Aiko: delante")).toHaveProperty("resumen");
    expect(a.pos!.y).toBeGreaterThan(colina.y + colina.largo! / 2);
    expect(colocarEnMontaña(c, k, "Aiko: encima")).toHaveProperty("resumen");
    expect(a.pos!.z).toBe(10);
    // Ni a los rivales, ni a quien no ha pillado.
    expect(colocarEnMontaña(c, k, "Ren: encima")).toEqual({ motivo: expect.stringMatching(/no es de su bando/) });
    expect(colocarEnMontaña(c, k, "Goro: detrás")).toEqual({ motivo: expect.stringMatching(/no le ha pillado/) });
  });

  it("la montaña del Enkatsu Jiban también sale debajo de quien la lanza", () => {
    const { c, k } = preparar(20);
    registrarTecnica(k, tec("TENR302E", "Enkatsu Jiban No Jutsu", 3, [[60, "de Resistencia"]]), { combate: c });
    expect(k.pos).toEqual({ x: 0, y: 0, z: 20 });
    expect(colocarEnMontaña(c, k, "Kaito: detrás")).toHaveProperty("resumen");
    expect(k.pos!.z).toBeUndefined();
    expect(k.pos!.y).toBeLessThan(-5);
  });

  it("tapan a quien está detrás y no se cruzan por encima: se rodean (Ivan, 23-12-2026)", () => {
    const { c, k, r } = preparar(20);
    k.especialidades = ["DOTO202E"];
    registrarTecnica(k, columna(), { combate: c, con: ["DOTO202E"] });
    expect(colocarEnMontaña(c, k, "Kaito: detrás")).toHaveProperty("resumen");
    expect(obstaculoEntre(c, r.pos!, k.pos!)?.nombre).toBe("Colina de Kaito");
    expect(noLlega(c, r, k, bola(10), posicionEntre(c, r, k))).toMatch(/Colina de Kaito se interpone/);
    // Muy ancha y baja: por encima serían 24 m, pero hay que rodearla.
    const ancha = [{ nombre: "Montaña", tipo: "obstaculo", x: 0, y: 5, ancho: 100, largo: 2, altura: 7, aspecto: "montaña" }];
    const ruta = rutaEntre(ancha, { x: 0, y: 0 }, { x: 0, y: 10 });
    expect(ruta.metros).toBeGreaterThan(100);
    expect(ruta.metros).toBeLessThan(110);
    expect(ruta.puntos.every((p) => p.z === 0)).toBe(true);
    // Hasta arriba sí se sube.
    expect(rutaEntre(ancha, { x: 0, y: 0 }, { x: 0, y: 5, z: 7 }).metros).toBeCloseTo(12);
  });
});

describe("Rocoso de los Kaguya y del Bō", () => {
  it("Sawarabi No Mai suma [MFUEx1] a los jutsus Kaguya y Doton que ya tienen Resistencia", () => {
    const { c, k } = preparar();
    k.especialidades = ["KAGU103E"];
    const hueso = tec("KAGU001R", "Yanagi No Mai", 1, [[6, "de Resistencia"]]);
    registrarTecnica(k, hueso, { combate: c });
    expect(hueso.efectos[0]!.valor).toBe(7);
    const muro = muralla();
    registrarTecnica(k, muro, { combate: c });
    expect(muro.efectos[0]!.valor).toBe(41);
    const otro = cascabel();
    registrarTecnica(k, otro, { combate: c });
    expect(otro.efectos[0]!.valor).toBe(40);
  });

  it("Tsuchi No Bō suma [MCCKx1] a los Doton, también a la columna", () => {
    const { c, k } = preparar(6);
    k.especialidades = ["SARU303E"];
    registrarTecnica(k, columna(), { combate: c });
    anotarDeclaracion(c, k);
    resolverAtaque(c, "Kaito", "Ren", "ninguna");
    expect(c.mapa!.elementos.at(-1)!.jutsu!.resistencia).toBe(22);
  });
});

// Muros y cúpulas que faltaban en el mapa (Ivan, 23-12-2026: «¿también hay muros de hielo y de viento?»).
describe("Muros de agua y de viento, esfera de fuego y Bogo", () => {
  const mio = (c: Todo["c"]) => c.mapa!.elementos.find((e) => e.jutsu?.de === "Kaito");

  it("Senbon Yoroi (viento) y Suijinchū (agua, un turno) se levantan delante, con su Resistencia", () => {
    const a = preparar();
    registrarTecnica(a.k, tec("KIRFUU", "Akusei Bakuhatsu (Senbon Yoroi)", 3, [], { variante: "Senbon Yoroi" }), { combate: a.c });
    expect(mio(a.c)).toMatchObject({ tipo: "obstaculo", aspecto: "viento", ancho: 3, altura: 2, jutsu: { resistencia: 60, turnos: null } });
    const b = preparar();
    registrarTecnica(b.k, tec("KIRSUI", "Mizukagami", 1, [[20, "de Resistencia"]]), { combate: b.c });
    expect(mio(b.c)).toMatchObject({ tipo: "obstaculo", aspecto: "agua", ancho: 1, altura: 2, jutsu: { resistencia: 20, turnos: 1 } });
  });

  it("Akusei Bakuhatsu sin la variante no levanta nada", () => {
    const { c, k } = preparar();
    registrarTecnica(k, tec("KIRFUU", "Akusei Bakuhatsu", 4, [[60, "de Daño"]]), { combate: c });
    expect(mio(c)).toBeUndefined();
  });

  it("Tentogomi encierra al rival en una esfera de fuego de 3 m; Bogo rodea a quien la lanza", () => {
    const a = preparar(8);
    registrarTecnica(a.k, tec("KIRKAT", "Ketsueki Onsen (Tentogomi)", 4, [], { variante: "Tentogomi" }), { combate: a.c });
    expect(cupula(a.c)).toMatchObject({ x: 0, y: 8, radio: 1.5, aspecto: "fuego", jutsu: { resistencia: 80, encierra: true } });
    const b = preparar();
    registrarTecnica(b.k, tec("KUJA002R", "Kujaku Myōhō, Bogo", 2, [[20, "de Resistencia"]]), { combate: b.c });
    expect(cupula(b.c)).toMatchObject({ x: 0, y: 0, radio: 1.5, aspecto: "chakra" });
  });
});
