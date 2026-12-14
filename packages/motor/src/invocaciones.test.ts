import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { calcularVida, modificador } from "./atributos.js";
import { empezarCombate, finDeTurno, buscarParticipante, golpeDeInvocacion, invocar, desinvocar, resolverAtaque, caparazonDeInvocacion, retirarInvocaciones, delBandoPJ } from "./combate.js";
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
      { valor: modificador(50) * 3 + 4, tipo: "de Sangrado" },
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
    expect(f.vidaMax).toBe(655);
    expect(f.atributos.CCK).toBe(100);
    expect(golpeDeInvocacion(c, "Fukasaku")).toHaveProperty("motivo");
    expect(motivoTecnicaDeInvocacion(f.invocacion!, "elemento-suiton.md")).toBeNull();
    expect(motivoTecnicaDeInvocacion(f.invocacion!, "tecnicas-senjutsu")).toBeNull();
    expect(motivoTecnicaDeInvocacion(f.invocacion!, "elemento-katon")).toMatch(/su ficha/);
    const enma = jefes.find((j) => j.nombre === "Enma")!;
    expect(motivoTecnicaDeInvocacion({ familia: "Monos", tamano: null, jefe: "Enma", arboles: enma.arboles }, "tecnicas-academia", "Bukijutsu")).toBeNull();
  });
});
