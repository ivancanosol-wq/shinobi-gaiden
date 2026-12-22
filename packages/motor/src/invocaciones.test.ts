import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { calcularVida, modificador } from "./atributos.js";
import { empezarCombate, finDeTurno, buscarParticipante, golpeDeInvocacion, abrazoDeInvocacion, resistir, liberar, estaInconsciente, motivoInmovilizado, invocar, desinvocar, registrarTecnica, resolverAtaque, caparazonDeInvocacion, retirarInvocaciones, delBandoPJ, quienGasta } from "./combate.js";
import { bonoDeMejora, buscarFamilia, calcularInvocacion, fichasDeJefes, leerFamilias, motivoTecnicaDeInvocacion, sumarBonos, tamanoQueDesbloquea } from "./invocaciones.js";

const doc = (f: string) => readFileSync(new URL(`../../../docs/${f}`, import.meta.url), "utf8");
const familias = leerFamilias(doc("tecnicas-invocaciones.md"));
const jefes = fichasDeJefes(doc("personajes-del-mundo.md"));
const cuerpo = { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
const atributos = { FUE: 50, DES: 25, CCK: 75, INT: 30 }; // M3, M2, M4, M2
const pj = { nombre: "Takeo", atributos, cuerpo };
const rival = { nombre: "Ren", atributos: { FUE: 10, DES: 10, CCK: 50, INT: 60 }, cuerpo };

describe("invocaciones (tecnicas-invocaciones.md)", () => {
  it("lee las 12 familias con su tabla y sus jefes", () => {
    expect(familias.map((f) => f.codigo)).toEqual(["GA", "SE", "BA", "GT", "AR", "MU", "LO", "AV", "OS", "SA", "TO", "MO"]);
    for (const f of familias) {
      expect(f.tamanos.pequeño.vida).toBe(20);
      expect(f.tamanos.mediano.vida).toBe(40);
      expect(f.tamanos.grande.vida).toBe(70);
      expect([f.tamanos.pequeño.mantener, f.tamanos.grande.invocar]).toEqual([5, 45]);
      expect(f.jefes.length).toBeGreaterThan(0);
    }
    const gama = buscarFamilia(familias, "Gama")!;
    expect(gama.jefes.map((j) => j.nombre)).toEqual(["Fukasaku", "Shima"]);
    expect(gama.tamanos.mediano).toMatchObject({ velocidad: -2, sigilo: 0, daño: { formula: "[MFUEx2]", tipo: "de Lesión" } });
    expect(buscarFamilia(familias, "Serpientes")!.tamanos.grande.veneno).toEqual({ formula: "[MCCKx2]", turnos: 3 });
    expect(buscarFamilia(familias, "INLO001R")!.nombre).toBe("Lobos");
    // Cada jefe tiene su ficha en personajes-del-mundo.md.
    for (const j of familias.flatMap((f) => f.jefes)) expect(jefes.some((x) => j.nombre.startsWith(x.nombre) || x.nombre.startsWith(j.nombre))).toBe(true);
  });

  it("mejoras: un patrón para los bonos y otro para los tamaños", () => {
    const atr = atributos;
    expect(bonoDeMejora("+5% de Vida a la invocación", atr)).toEqual({ vidaPct: 5 });
    expect(bonoDeMejora("[MCCKx1] de Resistencia de la invocación", atr)).toEqual({ resistencia: 4 });
    expect(bonoDeMejora("+[MCCKx1] de Daño de los lobos", atr)).toEqual({ daño: 4 });
    expect(bonoDeMejora("+[MDESx1] de Velocidad de la invocación", atr)).toEqual({ velocidad: 2 });
    expect(bonoDeMejora("+[MCCKx1] de veneno de las salamandras", atr)).toEqual({ veneno: 4 });
    expect(bonoDeMejora("+[MCCKx1] de Resistencia al caparazón", atr)).toEqual({ caparazon: 4 });
    expect(bonoDeMejora("+[MCCKx1] de Daño del guerrero", atr)).toBeNull();
    expect(bonoDeMejora("+[MCCKx1] de Resistencia de la cúpula", atr)).toBeNull();
    expect(tamanoQueDesbloquea("Desbloquea el sapo de tamaño mediano")).toBe("mediano");
    expect(tamanoQueDesbloquea("Desbloquea el huargo (requiere el mediano)")).toBe("grande");
    expect(tamanoQueDesbloquea("+5% de Vida a la invocación")).toBeNull();
  });

  it("lobo grande: Vida en % del invocador + jutsu base + mejoras; golpe con su bono", () => {
    const vida = calcularVida(cuerpo, atributos);
    const n = calcularInvocacion(buscarFamilia(familias, "Lobos")!, "grande", { atributos, cuerpo, vidaMax: vida }, sumarBonos([{ vidaPct: 5 }, { daño: 4 }]));
    expect(n.vidaMax).toBe(Math.floor((vida * 75) / 100) + modificador(75));
    expect(n.cuerpo).toMatchObject({ velocidad: 9, sigilo: 7 });
    expect(n.golpe).toEqual([
      { valor: modificador(50) * 3 + 4, tipo: "de Daño" },
      { valor: modificador(50) * 2, tipo: "de Sangrado" },
    ]);
    expect([n.coste, n.porTurno]).toEqual([45, 15]);
    const babosa = calcularInvocacion(buscarFamilia(familias, "Babosas")!, "pequeño", { atributos, cuerpo, vidaMax: vida }, sumarBonos([]));
    expect(babosa.golpe).toEqual([
      { valor: 1, tipo: "de Daño" }, // [MFUEx1/2] con M3
      { valor: 2, tipo: "de Reducción de Velocidad" },
    ]);
    const serp = calcularInvocacion(buscarFamilia(familias, "Serpientes")!, "mediano", { atributos, cuerpo, vidaMax: vida }, sumarBonos([]));
    expect(serp.golpe[1]).toEqual({ valor: 4, tipo: "de Daño por Turno (veneno, 2 turnos)" });
  });

  it("la invocación va en el bando de quien la invoca y recibe los bonos a aliados", () => {
    const c = empezarCombate(pj, [rival]);
    const yo = buscarParticipante(c, "Takeo")!;
    const ren = buscarParticipante(c, "Ren")!;
    const n = calcularInvocacion(buscarFamilia(familias, "Lobos")!, "pequeño", { atributos, cuerpo: yo.cuerpo, vidaMax: yo.vidaMax }, sumarBonos([]));
    invocar(c, "Takeo", "Lobo", { normal: n });
    invocar(c, "Ren", "Lobo de Ren", { normal: n });
    const [mio, suyo] = [buscarParticipante(c, "Lobo")!, buscarParticipante(c, "Lobo de Ren")!];
    expect([delBandoPJ(c, mio), delBandoPJ(c, suyo)]).toEqual([true, false]);
    const [v, vs] = [mio.cuerpoActual.velocidad, suyo.cuerpoActual.velocidad];
    registrarTecnica(yo, { id: "SHIJ002R", nombre: "Presto", naturaleza: "Ninjutsu", nivel: 1, efectos: [{ valor: 3, tipo: "de Velocidad y Destreza de Aliados" }] }, { porTurno: 10, combate: c });
    registrarTecnica(yo, { id: "X", nombre: "Apoyo", naturaleza: "Ninjutsu", nivel: 1, efectos: [{ valor: 5, tipo: "de Daño de Aliados" }] }, { porTurno: 10, combate: c });
    expect([mio.cuerpoActual.velocidad, suyo.cuerpoActual.velocidad]).toEqual([v + 3, vs]);
    expect(mio.efectos.some((e) => e.bono)).toBe(true);
    expect([...ren.efectos, ...suyo.efectos]).toEqual([]);
  });

  it("en combate: invoca, ataca con la acción del invocador, se paga y se desinvoca", () => {
    const c = empezarCombate(pj, [rival]);
    const yo = buscarParticipante(c, "Takeo")!;
    const n = calcularInvocacion(buscarFamilia(familias, "Serpientes")!, "mediano", { atributos, cuerpo: yo.cuerpo, vidaMax: yo.vidaMax }, sumarBonos([{ resistencia: 4 }]));
    const r = invocar(c, "Takeo", "Serpiente", { normal: n });
    expect("motivo" in r).toBe(false);
    const s = buscarParticipante(c, "Serpiente")!;
    expect(delBandoPJ(c, s)).toBe(true);
    expect(yo.chakra).toBe(yo.chakraMax - 30);
    expect(s.escudo).toBe(4);
    expect(golpeDeInvocacion(c, "Serpiente")).toHaveProperty("resumen");
    expect(yo.acciones).toBe(2); // invocar + golpe
    const a = resolverAtaque(c, "Serpiente", "Ren", "ninguna");
    expect(a).toMatchObject({ daño: modificador(50) * 2 });
    expect(buscarParticipante(c, "Ren")!.efectos.some((e) => e.nombre === "Daño por Turno")).toBe(true);
    const antes = yo.chakra;
    finDeTurno(c);
    expect(yo.chakra).toBe(antes - 10); // mantener la mediana
    // A 0 de Vida se desinvoca.
    s.vida = 0;
    expect(retirarInvocaciones(c)[0]).toMatch(/se desinvoca/);
    expect(buscarParticipante(c, "Serpiente")).toBeUndefined();
    expect(yo.mantenidas.some((m) => m.id.startsWith("INVOCACION"))).toBe(false);
  });

  it("sin Chakra para mantenerla, se va; por decisión, también", () => {
    const c = empezarCombate(pj, [rival]);
    const yo = buscarParticipante(c, "Takeo")!;
    const n = calcularInvocacion(buscarFamilia(familias, "Tortugas")!, "grande", { atributos, cuerpo, vidaMax: yo.vidaMax }, sumarBonos([{ caparazon: 4 }]));
    invocar(c, "Takeo", "Tortuga", { normal: n });
    expect(caparazonDeInvocacion(c, "Tortuga")).toMatchObject({ resumen: expect.stringContaining(`Resistencia ${modificador(75) * 3 + 4}`) });
    yo.chakra = 3;
    const avisos = finDeTurno(c);
    expect(avisos.join(" ")).toMatch(/Tortuga se desinvoca/);
    invocar(c, "Takeo", "Tortuga 2", { normal: n }, { sinAccion: true });
    expect(desinvocar(c, "Tortuga 2")).toHaveProperty("resumen");
  });

  it("jefe: lucha con su ficha y solo con sus árboles", () => {
    const c = empezarCombate(pj, [rival]);
    const fuk = jefes.find((j) => j.nombre === "Fukasaku")!;
    const r = invocar(c, "Takeo", "Fukasaku", { jefe: fuk, familia: "Gama", coste: 90, porTurno: 45 });
    expect("motivo" in r).toBe(false);
    const f = buscarParticipante(c, "Fukasaku")!;
    expect(f.vidaMax).toBe(661);
    expect(f.atributos.CCK).toBe(100);
    // Ivan (21-12-2026): el jefe tiene su Chakra y sus acciones; la normal, las del invocador.
    expect(f.chakraMax).toBeGreaterThan(0);
    expect(quienGasta(c, f)).toBe(f);
    expect(golpeDeInvocacion(c, "Fukasaku")).toHaveProperty("motivo");
    const puede = (t: object, j = fuk, d = f.invocacion!) => motivoTecnicaDeInvocacion(d, { id: "X001R", nombre: "X", documento: "", ...t }, j);
    expect(puede({ documento: "elemento-suiton.md", rama: 1, mejoras: ["cualquiera"] })).toBeNull();
    expect(puede({ documento: "elemento-katon", rama: 1 })).toMatch(/su ficha/);
    // Especialidades: solo las tres de su ficha.
    expect(puede({ id: "SUIT101E", nombre: "Suirō", documento: "elemento-suiton", rama: 1 })).toBeNull();
    expect(puede({ id: "SUIT103E", nombre: "Otra", documento: "elemento-suiton", rama: 1 })).toMatch(/no tiene la especialidad/);
    // Senpō: los de su familia, no los de otra ni el Modo Sennin.
    expect(puede({ documento: "tecnicas-senjutsu", arbol: "Senjutsu (Gama)", rama: 3 })).toBeNull();
    expect(puede({ documento: "tecnicas-senjutsu", arbol: "Senjutsu (Lobos)", rama: 3 })).toMatch(/Senpō de Gama/);
    expect(puede({ documento: "tecnicas-senjutsu", arbol: null, rama: 1 })).toMatch(/Senpō de Gama/);
    // Ivan (16-12-2026): sin mejoras en sus Senpō ni en sus técnicas propias.
    expect(puede({ documento: "tecnicas-senjutsu", arbol: "Senjutsu (Gama)", rama: 3, mejoras: ["Daño"] })).toMatch(/no tiene mejoras/);
    const enma = jefes.find((j) => j.nombre === "Enma")!;
    expect(puede({ documento: "tecnicas-academia", arbol: "Bukijutsu", rama: 1 }, enma, { familia: "Monos", tamano: null, jefe: "Enma", arboles: enma.arboles })).toBeNull();
    // Técnicas propias: las que nombra su ficha y son de su familia.
    const hay = jefes.find((j) => j.nombre === "Hayabusa")!;
    const aves = { familia: "Aves", tamano: null, jefe: "Hayabusa", arboles: hay.arboles };
    const inv = (id: string, nombre: string, arbol: string) => puede({ id, nombre, documento: "tecnicas-invocaciones", arbol, rama: 1 }, hay, aves);
    expect(inv("INAV001R", "Kuchiyose: Taka No Jutsu", "Aves")).toBeNull();
    expect(inv("INAV201E", "Daikouka", "Aves")).toMatch(/técnicas propias/);
    expect(inv("INAV101B", "Kuchiyose: Tori", "Aves")).toMatch(/técnicas propias/);
    // Mejoras: Genbu solo tiene dos «[1] Sigilo» en el Henge Yin.
    const gen = jefes.find((j) => j.nombre === "Genbu")!;
    const yin = (n: number) => puede({ documento: "elemento-yin", rama: 3, mejoras: Array(n).fill("[1] Sigilo") }, gen, { familia: "Tortugas", tamano: null, jefe: "Genbu", arboles: gen.arboles });
    expect(yin(2)).toBeNull();
    expect(yin(3)).toMatch(/no tiene la mejora/);
  });

  it("jefe con el golpe grande de su familia, con sus propios atributos", () => {
    const makami = jefes.find((j) => j.nombre === "Makami")!;
    const lobos = buscarFamilia(familias, "Lobos")!;
    const golpe = calcularInvocacion(lobos, "grande", { atributos: makami.atributos, cuerpo: makami.cuerpo, vidaMax: 0 }, sumarBonos([])).golpe;
    const c = empezarCombate(pj, [rival]);
    invocar(c, "Takeo", "Makami", { jefe: makami, familia: "Lobos", coste: 90, porTurno: 45, golpe });
    expect(golpeDeInvocacion(c, "Makami")).toHaveProperty("resumen");
    const r = resolverAtaque(c, "Makami", "Ren", "ninguna");
    expect("motivo" in r ? 0 : r.daño).toBeGreaterThan(0);
  });

  it("invocación normal: solo las de su familia", () => {
    const lobo = { familia: "Lobos", tamano: "pequeño" as const, arboles: ["invocaciones"] };
    const t = { id: "INLO002R", nombre: "Surudoi Ha", documento: "tecnicas-invocaciones" };
    expect(motivoTecnicaDeInvocacion(lobo, { ...t, arbol: "Lobos" })).toBeNull();
    expect(motivoTecnicaDeInvocacion(lobo, { ...t, arbol: "Gama" })).toMatch(/árbol de invocación/);
  });

  it("los 13 jefes: cada árbol con sus ramas, y el golpe grande solo si lo dice su ficha", () => {
    expect(jefes).toHaveLength(13);
    for (const j of jefes) {
      expect(j.detalle.length).toBeGreaterThan(1);
      for (const a of j.detalle) expect(a.ramas.length).toBeGreaterThan(1);
    }
    expect(jefes.filter((j) => !j.golpeGrande).map((j) => j.nombre)).toEqual(["Fukasaku", "Shima", "Hebi Hime", "Katsuyu", "Gozan"]);
  });
});

describe("Abrazo de Hebi Hime (Ivan, 16-12-2026)", () => {
  const hebi = () => {
    const c = empezarCombate(pj, [rival]);
    const ficha = jefes.find((j) => j.nombre === "Hebi Hime")!;
    const r = invocar(c, "Takeo", "Hebi Hime", { jefe: ficha, familia: "Serpientes", coste: 90, porTurno: 45 });
    expect(r).not.toHaveProperty("motivo");
    return c;
  };
  it("muerde con [CCKx1], atrapa y asfixia si no se libera en 2 turnos", () => {
    const c = hebi();
    const h = buscarParticipante(c, "Hebi Hime")!;
    const ren = buscarParticipante(c, "Ren")!;
    const vida = ren.vida;
    expect(abrazoDeInvocacion(c, "Hebi Hime")).toHaveProperty("resumen");
    resolverAtaque(c, "Hebi Hime", "Ren", "ninguna");
    expect(ren.vida).toBe(vida - h.atributos.CCK);
    expect(motivoInmovilizado(ren)).toMatch(/Abrazo de Hebi Hime/);
    // Liberarse: Fuerza de Ren contra el Control de Chakra de ella.
    expect(resistir(h, ren, "control_fisico", true)).toMatchObject({ atacante: h.atributos.CCK, defensor: 10 });
    finDeTurno(c);
    expect(estaInconsciente(ren)).toBe(false);
    finDeTurno(c);
    expect(estaInconsciente(ren)).toBe(true);
  });
  it("liberarse a tiempo lo suelta; Fukasaku no tiene Abrazo", () => {
    const c = hebi();
    abrazoDeInvocacion(c, "Hebi Hime");
    resolverAtaque(c, "Hebi Hime", "Ren", "ninguna");
    const ren = buscarParticipante(c, "Ren")!;
    liberar(ren);
    finDeTurno(c);
    finDeTurno(c);
    expect(estaInconsciente(ren)).toBe(false);
    expect(abrazoDeInvocacion(c, "Takeo")).toHaveProperty("motivo");
  });
});
