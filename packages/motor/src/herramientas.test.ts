import { describe, expect, it } from "vitest";
import { usoDeArmas, type ObjetoEnUso } from "./armas.js";
import { modificador } from "./atributos.js";
import {
  accionesLibres,
  ataquesContraPJ,
  atar,
  buscarParticipante,
  cambiarEscena,
  caminoDeSombra,
  colocarTrampa,
  costeDeAtar,
  detonarClavada,
  empezarCombate,
  fijarCentro,
  humoAlLanzar,
  motivoAtar,
  mover,
  movimientosLibres,
  pagarAtado,
  planearPJ,
  prepararAntes,
  armasAlGanar,
  soltarHilo,
  prepararEscenario,
  recogerClavada,
  reduccionVision,
  registrarTecnica,
  resolverAtaque,
  sigiloDelHumo,
  sombrasDeHilos,
  tirarDelHilo,
  usosDeClavada,
  type Combate,
  type TecnicaLanzada,
} from "./combate.js";
import { anotarDeclaracion, cerrarTurno, faltaPorResolver, panelCombate } from "./turnos.js";
import "./pruebas-sin-critico.js";

// Herramientas de Bukijutsu (Ivan, 22-12-2026).
const atributos = { FUE: 30, DES: 40, INT: 30, CCK: 40 };
const cuerpo = { velocidad: 10, sigilo: 10, salud: 20, tenketsu: 10 };
const MCCK = modificador(40);
const MDES = modificador(40);
const kunai: ObjetoEnUso = { nombre: "Kunai", categoria: "arrojadizas", tamano: 1, efectos: ["[MDESx1] de Sangrado"], uso: "Empuñar, arrojar" };
const granada: ObjetoEnUso = { nombre: "Kunai Granada", categoria: "arrojadizas", tamano: 3, efectos: ["[MFUEx3] de Sangrado o Lesión", "Empuñada solo con Enlace", "[MFUEx1] de Radio"], uso: "Arrojar (empuñar solo con un enlace)" };
const herramienta = (nombre: string, ...efectos: string[]): ObjetoEnUso => ({ nombre, categoria: "herramientas", tamano: 1, efectos });
const sello = herramienta("Sello explosivo", "[CCKx0,75] de Daño", "[MCCKx1] de Lesión", "[MCCKx1] de Radio");
const hilo = herramienta("Hilo metálico", "[MDESx5] de Rango", "[MINTx1] de Sigilo", "Aumenta en +1 el nivel para ser evadido");
const humo = herramienta("Bomba de humo", "[MINTx1] de Sigilo", "[MDESx2] de Radio", "Impide moverse o reaccionar con normalidad durante 2 segundos");

const campo = (pos: Record<string, [number, number]>, elementos: Parameters<typeof prepararEscenario>[1]["elementos"] = []) => {
  const c = empezarCombate({ nombre: "Kenta", atributos, cuerpo }, [
    { nombre: "Ren", atributos: { ...atributos, DES: 20 }, cuerpo },
    { nombre: "Aiko", atributos, cuerpo },
    { nombre: "Sora", atributos, cuerpo, aliado: true },
  ] as Parameters<typeof empezarCombate>[1]);
  prepararEscenario(c, { posiciones: Object.entries({ Kenta: [0, 0], Sora: [-60, -60], Ren: [60, 60], Aiko: [60, -60], ...pos }).map(([nombre, [x, y]]) => ({ nombre, x: x!, y: y! })), elementos });
  return c;
};
/** Lanza esas armas como lo hace el servidor. */
const arroja = (c: Combate, quien: string, objetos: ObjetoEnUso[], punto: string, clavado = false, nivel = 0) => {
  const p = buscarParticipante(c, quien)!;
  const u = usoDeArmas("BUKI002R", objetos, p.atributos, 1, false, [], clavado);
  if ("motivo" in u) throw new Error(u.motivo);
  const nombre = objetos.map((o) => o.nombre).join(" con ");
  const t: TecnicaLanzada = {
    id: "BUKI002R", nombre: "Ataque Arrojadizo", naturaleza: "Bukijutsu", nivel, arma: "arrojadiza", proyectiles: 1, arrojadas: [nombre],
    efectos: [{ valor: 15, tipo: "de Daño" }, { valor: 20, tipo: "de Rango" }, ...u.efectos.filter((e) => !/rango/i.test(e.tipo))],
    ...(u.explosivo ? { explosivo: true } : {}), ...(u.explosion ? { explosion: u.explosion } : {}), ...(u.hilo ? { hilo: true as const } : {}), ...(u.humo ? { humo: true as const } : {}),
  };
  registrarTecnica(p, t, { combate: c });
  anotarDeclaracion(c, p);
  return fijarCentro(c, p, punto);
};
const en = (c: Combate, n: string) => buscarParticipante(c, n)!;
const esquiva = (c: Combate, quien: string, nivel: number) => registrarTecnica(en(c, quien), { id: "DEFE001R", nombre: "Esquiva", naturaleza: "Taijutsu", nivel, efectos: [] }, { combate: c });

describe("atar", () => {
  it("cuesta 1 acción más, salvo lo que ya va atado o con Kōgu No Ketsugō", () => {
    const c = campo({});
    const p = en(c, "Kenta");
    expect(costeDeAtar(p, ["Kunai con Hilo metálico con Sello explosivo", "Kunai"]).acciones).toBe(3);
    expect(costeDeAtar({ especialidades: ["BUKI303E"] }, ["Kunai con Hilo metálico"]).acciones).toBe(0);
    expect(atar(p, "Kunai", ["Hilo metálico"])).toHaveProperty("resumen");
    expect(accionesLibres(p)).toBe(2);
    expect(costeDeAtar(p, ["Kunai con Hilo metálico"])).toEqual({ acciones: 0, quedan: [], dobles: [] });
    // Otra más, sin preparar: 1 de la técnica + 1 de atar caben en 2; con dos herramientas, no.
    expect(motivoAtar(p, ["Kunai con Sello explosivo"])).toBeNull();
    expect(motivoAtar(p, ["Kunai con Sello explosivo con Bomba de humo"])).toContain("cuesta 1 acción");
    pagarAtado(p, ["Kunai con Hilo metálico"]);
    expect(p.atadas).toBeUndefined();
    expect(accionesLibres(p)).toBe(2);
    expect(atar(p, "Kunai", ["Tetsubishi"])).toHaveProperty("motivo");
  });
  it("sello e hilo juntos: un turno completo, salvo que se llevaran ya preparados (Ivan, 22-12-2026)", () => {
    const juntos = ["Kunai con Sello explosivo con Hilo metálico"];
    const c = campo({});
    const p = en(c, "Kenta");
    expect(motivoAtar(p, juntos)).toContain("gasta 4 acciones");
    expect(atar(p, "Kunai", ["Hilo metálico", "Sello explosivo"])).toHaveProperty("resumen");
    expect(accionesLibres(p)).toBe(0);
    // En cualquier orden.
    expect(costeDeAtar(p, juntos)).toEqual({ acciones: 0, quedan: [], dobles: [] });
    // La especialidad no quita ese turno; un NPC con ella ya las trae hechas.
    expect(costeDeAtar({ especialidades: ["BUKI303E"] }, juntos).acciones).toBe(3);
    expect(costeDeAtar({ especialidades: ["BUKI303E"], esPJ: false }, juntos).acciones).toBe(0);
  });
  it("Shunkan Riyō (BUKI301E): sello e hilo juntos en 1 acción, gastando el doble (Ivan, 22-12-2026)", () => {
    const juntos = ["Kunai con Sello explosivo con Hilo metálico"];
    const lleva = (n: number) => () => n;
    const p = en(campo({}), "Kenta");
    p.especialidades = ["BUKI301E"];
    expect(costeDeAtar(p, juntos, lleva(2))).toEqual({ acciones: 1, quedan: [], dobles: ["Sello explosivo", "Hilo metálico"] });
    expect(motivoAtar(p, juntos, lleva(2))).toBeNull();
    // Sin dos de cada uno, el turno completo.
    expect(costeDeAtar(p, juntos, lleva(1))).toMatchObject({ acciones: 3, dobles: [] });
    // Para dos armas hacen falta cuatro; con tres, la segunda cuesta 3.
    expect(costeDeAtar(p, [...juntos, ...juntos], lleva(4)).acciones).toBe(2);
    expect(costeDeAtar(p, [...juntos, ...juntos], lleva(3)).acciones).toBe(4);
    // Si el hilo ya iba atado, solo gasta de más el sello. Una herramienta sola no gasta el doble.
    p.atadas = ["Kunai con Hilo metálico"];
    expect(costeDeAtar(p, juntos, lleva(2))).toEqual({ acciones: 1, quedan: [], dobles: ["Sello explosivo"] });
    expect(costeDeAtar(p, ["Shuriken con Sello explosivo"], lleva(5))).toMatchObject({ acciones: 1, dobles: [] });
    // Dejarla atada, igual: el hilo que ya va en otra arma no se puede gastar.
    expect(atar(p, "Kunai", ["Sello explosivo", "Hilo metálico"], lleva(3))).toMatchObject({ dobles: ["Sello explosivo", "Hilo metálico"], resumen: expect.stringMatching(/gasta de más/) });
    expect(accionesLibres(p)).toBe(2);
    expect(atar(p, "Kunai", ["Sello explosivo", "Hilo metálico"], lleva(3))).toHaveProperty("motivo");
  });
  it("Kōgu No Ketsugō: al empezar el combate se dice qué se llevaba preparado, una vez (Ivan, 22-12-2026)", () => {
    const c = campo({});
    const kunai = { arma: "Kunai", lleva: ["Hilo metálico", "Sello explosivo"] };
    expect(panelCombate(c).preparar).toBeUndefined();
    expect(prepararAntes(c, [kunai])).toHaveProperty("motivo");
    en(c, "Kenta").especialidades = ["BUKI303E"];
    expect(panelCombate(c).preparar).toBe(true);
    expect(prepararAntes(c, [{ arma: "Kunai", lleva: ["Tetsubishi"] }])).toHaveProperty("motivo");
    expect(prepararAntes(c, [kunai, kunai])).toHaveProperty("resumen");
    expect(accionesLibres(en(c, "Kenta"))).toBe(3);
    expect(costeDeAtar(en(c, "Kenta"), ["Kunai con Hilo metálico con Sello explosivo"])).toMatchObject({ acciones: 0, quedan: ["Kunai con Hilo metálico con Sello explosivo"] });
    expect(panelCombate(c)).toMatchObject({ preparadas: [expect.any(String), expect.any(String)] });
    expect(panelCombate(c).preparar).toBeUndefined();
    expect(prepararAntes(c, [])).toHaveProperty("motivo");
    // Más tarde ya no se pregunta.
    const otro = campo({});
    en(otro, "Kenta").especialidades = ["BUKI303E"];
    otro.turno = 2;
    expect(panelCombate(otro).preparar).toBeUndefined();
  });
  it("en las ventanas del turno cuenta con las acciones de lanzarla", () => {
    const c = campo({});
    const t = { id: "BUKI002R", nombre: "Ataque Arrojadizo", apunta: true, hacia: { x: 0, y: 5 }, atar: 1 };
    expect(planearPJ(c, { reacciones: [], acciones: [t, t] })).toEqual({ motivo: "Eso gasta 4 acciones y te quedan 3." });
    expect(planearPJ(c, { reacciones: [], acciones: [{ ...t, sello: "clavado" }] })).toEqual({ resumen: expect.stringContaining("sello clavado") });
  });
});

describe("sello explosivo", () => {
  it("al llegar: estalla en el primero que hay en su línea; a los demás solo les llega la explosión", () => {
    const c = campo({ Ren: [0, 8], Aiko: [1.5, 9] });
    arroja(c, "Kenta", [kunai, sello], "0, 12");
    expect(resolverAtaque(c, "Kenta", "Ren", "ninguna")).toMatchObject({ receptor: "Ren" });
    const deRen = en(c, "Ren").vidaMax - en(c, "Ren").vida;
    expect(resolverAtaque(c, "Kenta", "Aiko", "ninguna")).toMatchObject({ receptor: "Aiko", daño: 30 });
    expect(deRen).toBeGreaterThan(30);
    expect(en(c, "Aiko").efectos.some((e) => e.nombre === "Sangrado")).toBe(false);
    // El arma no queda clavada: ha estallado.
    cerrarTurno(c);
    expect(c.clavadas).toBeUndefined();
  });
  it("al llegar, también le estalla a quien la lanza y queda pendiente contra los demás de su Radio", () => {
    const c = campo({ Ren: [0, 1], Aiko: [0, 2], Sora: [1, 1] });
    arroja(c, "Kenta", [kunai, sello], "0, 1");
    expect(resolverAtaque(c, "Kenta", "Ren", "ninguna")).toMatchObject({ receptor: "Ren", resumen: expect.stringMatching(/Le pilla a Kenta.*30 de Daño.*pilla también a Aiko y a Sora/) });
    expect(en(c, "Kenta").vida).toBe(en(c, "Kenta").vidaMax - 30);
    expect(faltaPorResolver(c)).toContain("contra Aiko");
    expect(resolverAtaque(c, "Kenta", "Aiko", "ninguna")).toMatchObject({ daño: 30 });
    expect(resolverAtaque(c, "Kenta", "Sora", "ninguna")).toMatchObject({ daño: 30 });
    expect(faltaPorResolver(c)).toBeNull();
    expect(en(c, "Kenta").vida).toBe(en(c, "Kenta").vidaMax - 30);
    // Aunque el objetivo la esquive, estalla igual; lejos, a quien la lanza no le llega.
    const d = campo({ Ren: [0, 1] });
    arroja(d, "Kenta", [kunai, sello], "0, 1");
    esquiva(d, "Ren", 3);
    resolverAtaque(d, "Kenta", "Ren", "esquiva");
    expect(en(d, "Kenta").vida).toBe(en(d, "Kenta").vidaMax - 30);
    const e = campo({ Ren: [0, 8] });
    arroja(e, "Kenta", [kunai, sello], "0, 8");
    resolverAtaque(e, "Kenta", "Ren", "ninguna");
    expect(en(e, "Kenta").vida).toBe(en(e, "Kenta").vidaMax);
    expect(faltaPorResolver(e)).toBeNull();
    // Se ha ido de ahí: estalla donde iba.
    const f = campo({ Ren: [0, 1] });
    arroja(f, "Kenta", [kunai, sello], "0, 1");
    en(f, "Ren").pos = { x: 20, y: 1 };
    en(f, "Sora").pos = { x: 1, y: 1 };
    expect(resolverAtaque(f, "Kenta", "Ren", "fuera_de_alcance")).toHaveProperty("motivo");
    en(f, "Sora").pos = { x: 60, y: 1 };
    expect(resolverAtaque(f, "Kenta", "Ren", "fuera_de_alcance")).toMatchObject({ daño: 0 });
    expect(faltaPorResolver(f)).toBeNull();
    expect(en(f, "Kenta").vida).toBe(en(f, "Kenta").vidaMax - 30);
    expect(en(f, "Ren").vida).toBe(en(f, "Ren").vidaMax);
  });
  it("si el de delante se aparta antes, llega hasta el punto; una roca la para", () => {
    const c = campo({ Ren: [0, 5] });
    arroja(c, "Kenta", [kunai, sello], "0, 15");
    expect(panelCombate(c).mapa!.areas).toContainEqual(expect.objectContaining({ x: 0, y: 5, radio: MCCK }));
    en(c, "Ren").pos = { x: 3, y: 5 };
    expect(panelCombate(c).mapa!.areas).toContainEqual(expect.objectContaining({ x: 0, y: 15, radio: MCCK }));
    const d = campo({ Ren: [30, 5] }, [{ nombre: "Roca", tipo: "obstaculo", x: 0, y: 10, radio: 1, altura: 4 }]);
    arroja(d, "Kenta", [kunai, sello], "0, 15");
    expect(panelCombate(d).mapa!.areas).toContainEqual(expect.objectContaining({ x: 0, y: 9 }));
  });
  it("clavado: se detona desde el turno siguiente, con 1 acción, y alcanza a todos, también a quien lo detona", () => {
    const c = campo({ Ren: [12, 15] });
    arroja(c, "Kenta", [kunai, sello], "0, 20", true);
    cerrarTurno(c);
    expect(c.clavadas).toMatchObject([{ id: 1, nombre: "Kunai con Sello explosivo", x: 0, y: 20, desde: 2 }]);
    // De otro no se puede detonar.
    expect(detonarClavada(c, en(c, "Ren"), 1)).toHaveProperty("motivo");
    en(c, "Ren").pos = { x: 1, y: 20 };
    en(c, "Sora").pos = { x: 0, y: 18 };
    en(c, "Kenta").pos = { x: -1, y: 20 };
    const r = detonarClavada(c, en(c, "Kenta"), 1);
    expect(r).toEqual({ resumen: expect.stringMatching(/Le pilla a Kenta.*Pilla a Ren y a Sora/) });
    expect(accionesLibres(en(c, "Kenta"))).toBe(2);
    expect(en(c, "Kenta").vida).toBe(en(c, "Kenta").vidaMax - 30);
    expect(c.clavadas).toEqual([]);
    expect(resolverAtaque(c, "Kenta", "Ren", "ninguna")).toMatchObject({ daño: 30 });
    expect(faltaPorResolver(c)).toContain("contra Sora");
    expect(resolverAtaque(c, "Kenta", "Sora", "ninguna")).toMatchObject({ daño: 30 });
    expect(faltaPorResolver(c)).toBeNull();
  });
  it("recién clavado no se detona, y sin nadie cerca no queda nada pendiente", () => {
    const c = campo({});
    arroja(c, "Kenta", [kunai, sello], "0, 20", true);
    cerrarTurno(c);
    c.clavadas![0]!.desde = 3;
    expect(detonarClavada(c, en(c, "Kenta"), 1)).toEqual({ motivo: expect.stringContaining("turno siguiente") });
    c.clavadas![0]!.desde = 2;
    expect(detonarClavada(c, en(c, "Kenta"), 1)).toEqual({ resumen: expect.stringContaining("No pilla a nadie") });
    expect(faltaPorResolver(c)).toBeNull();
  });
  describe("los sellos estallan en cadena (Ivan, 26-12-2026)", () => {
    const S = "Sello explosivo";
    const daño = (c: Combate, n: string) => { const p = en(c, n); const v = p.vida; const r = resolverAtaque(c, "Kenta", n, "ninguna", { tecnica: "BUKI003R" }); return { r, pierde: v - p.vida }; };
    const listo = (clavadas: object[]) => {
      const c = campo({ Kenta: [0, -60], Ren: [0, 10], Aiko: [40, 40] });
      for (const p of c.participantes) p.vida = p.vidaMax = 5000;
      c.clavadas = clavadas.map((k, i) => ({ id: i + 1, desde: 1, nombre: S, de: "Kenta", x: 0, y: 10, ...k }));
      return c;
    };
    const uno = (() => { const c = listo([{}]); detonarClavada(c, en(c, "Kenta"), 1); return daño(c, "Ren").pierde; })();

    it("los pegados a la misma persona, un solo golpe con la suma y una sola acción", () => {
      const c = listo([{ pegado: "Ren" }, { pegado: "Ren" }, { pegado: "Ren", desde: 9 }]);
      expect(detonarClavada(c, en(c, "Kenta"), 1)).toEqual({ resumen: expect.stringMatching(/otros 2 sellos.*en un solo golpe/) });
      expect([en(c, "Kenta").acciones, c.clavadas, c.pendientes!.length]).toEqual([1, [], 1]);
      expect(daño(c, "Ren").pierde).toBe(uno * 3);
    });

    it("en cadena: de uno a otro, también armas clavadas de un rival y trampas; el que no llega, no", () => {
      const c = listo([{}, { x: 1.9, nombre: `Kunai con ${S}`, de: "Ren" }, { x: 40, y: 40 }]);
      c.trampas = [{ id: 1, nombre: "Trampa", dueño: "Kenta", x: 3.8, y: 10, radio: 1, lleva: S } as never];
      const r = detonarClavada(c, en(c, "Kenta"), 1);
      expect(r).toEqual({ resumen: expect.stringContaining("Enciende otros 2 sellos") });
      expect([c.clavadas!.map((k) => k.id), c.trampas]).toEqual([[3], []]);
    });

    it("un arma con sello que estalla al llegar también los enciende, dé a alguien o no", () => {
      const c = campo({ Ren: [0, 8], Aiko: [40, 40] });
      for (const p of c.participantes) p.vida = p.vidaMax = 5000;
      c.clavadas = [{ id: 1, desde: 1, nombre: S, de: "Kenta", x: 0, y: 9 }];
      arroja(c, "Kenta", [kunai, sello], "0, 8");
      expect(resolverAtaque(c, "Kenta", "Ren", "ninguna")).toMatchObject({ receptor: "Ren", resumen: expect.stringContaining("Enciende otro sello") });
      expect(c.clavadas).toEqual([]);
      const antes = en(c, "Ren").vida;
      expect(faltaPorResolver(c)).toContain("contra Ren");
      resolverAtaque(c, "Kenta", "Ren", "ninguna");
      expect(antes - en(c, "Ren").vida).toBe(uno);
      expect(faltaPorResolver(c)).toBeNull();
      // Se ha ido de ahí: estalla donde iba, y los enciende igual.
      const d = campo({ Ren: [0, 8] });
      d.clavadas = [{ id: 1, desde: 1, nombre: S, de: "Kenta", x: 0, y: 9 }];
      arroja(d, "Kenta", [kunai, sello], "0, 8");
      en(d, "Ren").pos = { x: 30, y: 30 };
      expect(resolverAtaque(d, "Kenta", "Ren", "fuera_de_alcance")).toMatchObject({ daño: 0, resumen: expect.stringContaining("Enciende otro sello") });
      expect(d.clavadas).toEqual([]);
      expect(faltaPorResolver(d)).toBeNull();
    });

    it("por segundos: enciende a los que tenga al alcance cuando estalla, y a los que se iban a detonar después", () => {
      const c = listo([{ pegado: "Ren" }, { x: 0, y: 25 }, { pegado: "Ren" }]);
      c.iniciativas = { Kenta: 20, Ren: 10, Aiko: 5, Sora: 1 };
      const [kenta, ren] = [en(c, "Kenta"), en(c, "Ren")];
      detonarClavada(c, kenta, 1);
      detonarClavada(c, kenta, 3);
      expect(c.pendientes!.map((x) => x.segundo)).toEqual([1, 2]);
      expect(c.clavadas).toHaveLength(1);
      // Antes de estallar, Ren llega junto al otro.
      ren.pos = { x: 0, y: 24 };
      const { r, pierde } = daño(c, "Ren");
      expect(pierde).toBe(uno * 2);
      expect(r).toMatchObject({ resumen: expect.stringContaining("Enciende otros 2 sellos") });
      expect(daño(c, "Ren").pierde).toBe(uno);
      expect([c.clavadas, c.pendientes!.filter((x) => !x.resueltoContra.length)]).toEqual([[], []]);
    });
  });

  it("la explosión de un sello pegado sale de donde esté quien lo lleva cuando llega (Ivan, 26-12-2026)", () => {
    const c = campo({});
    const [kenta, ren] = [en(c, "Kenta"), en(c, "Ren")];
    kenta.pos = { x: 0, y: -60 };
    ren.pos = { x: 0, y: 10 };
    c.clavadas = [{ id: 1, desde: 1, nombre: "Sello explosivo", de: "Kenta", colocado: true, pegado: "Ren", x: 0, y: 0 }];
    expect(detonarClavada(c, kenta, 1)).toEqual({ resumen: expect.stringContaining("en (0, 10)") });
    ren.pos = { x: 30, y: 10 };
    const r = resolverAtaque(c, "Kenta", "Ren", "ninguna", { tecnica: "BUKI003R" });
    expect(r).toMatchObject({ receptor: "Ren" });
    expect((r as { daño: number }).daño).toBeGreaterThan(0);
  });

  it("la que detona un rival es un ataque contra el PJ; si sale de su Radio, ya no", () => {
    const c = campo({ Ren: [0, 30] });
    c.clavadas = [{ id: 1, desde: 1, nombre: "Kunai con Sello explosivo", de: "Ren", x: 1, y: 0 }];
    detonarClavada(c, en(c, "Ren"), 1, "r1");
    expect(ataquesContraPJ(c)).toHaveLength(1);
    expect(resolverAtaque(c, "Ren", "Kenta", "ninguna", { respuesta: "r1" })).toEqual({ motivo: expect.stringContaining("todavía no ha reaccionado") });
    en(c, "Kenta").pos = { x: -20, y: 0 };
    expect(ataquesContraPJ(c)).toHaveLength(0);
    expect(faltaPorResolver(c)).toBeNull();
  });
});

describe("hilo metálico", () => {
  it("+1 nivel para esquivarla", () => {
    const c = campo({ Ren: [0, 8] });
    arroja(c, "Kenta", [kunai, hilo], "0, 8", false, 1);
    esquiva(c, "Ren", 1);
    expect(resolverAtaque(c, "Kenta", "Ren", "esquiva", { hacia: { x: 3, y: 8 } })).toEqual({ motivo: expect.stringContaining("+1 por el hilo") });
    esquiva(c, "Ren", 2);
    expect(resolverAtaque(c, "Kenta", "Ren", "esquiva", { hacia: { x: 3, y: 8 } })).toMatchObject({ receptor: null });
  });
  it("tirar del hilo: vuelve en línea recta y es un ataque contra quien esté en medio", () => {
    const c = campo({ Ren: [30, 0] });
    arroja(c, "Kenta", [kunai, hilo], "0, 20");
    // El hilo llega a [MDESx5].
    en(c, "Kenta").pos = { x: 0, y: 12 };
    cerrarTurno(c);
    en(c, "Ren").pos = { x: 0, y: 15 };
    expect(usosDeClavada(c, en(c, "Kenta"), c.clavadas![0]!)).toEqual(["tirar_hilo"]);
    expect(tirarDelHilo(c, en(c, "Kenta"), 1)).toEqual({ objetos: ["Kunai", "Hilo metálico"], resumen: expect.stringContaining("está Ren") });
    expect(faltaPorResolver(c)).toContain("Kunai de vuelta");
    expect(resolverAtaque(c, "Kenta", "Ren", "ninguna")).toMatchObject({ receptor: "Ren", daño: 15 + MDES });
    // Vuelve con el hilo puesto.
    expect(en(c, "Kenta").atadas).toEqual(["Kunai con Hilo metálico"]);
    cerrarTurno(c);
    expect(c.clavadas).toEqual([]);
  });
  it("sin nadie en medio no ataca; si da a alguien, cae a sus pies y se puede recuperar", () => {
    const c = campo({ Ren: [0, 10] });
    arroja(c, "Kenta", [kunai, hilo], "0, 10");
    resolverAtaque(c, "Kenta", "Ren", "ninguna");
    cerrarTurno(c);
    expect(c.clavadas).toMatchObject([{ x: 0, y: 10, en: "Ren", aLosPies: true }]);
    expect(tirarDelHilo(c, en(c, "Kenta"), 1)).toHaveProperty("objetos");
    expect(faltaPorResolver(c)).toBeNull();
  });
  it("una suelta que da a alguien no se cuenta; recoger, cualquiera a 2 m", () => {
    const c = campo({ Ren: [0, 10] });
    arroja(c, "Kenta", [kunai], "0, 10");
    resolverAtaque(c, "Kenta", "Ren", "ninguna");
    cerrarTurno(c);
    expect(c.clavadas).toBeUndefined();
    arroja(c, "Kenta", [kunai], "20, 0");
    cerrarTurno(c);
    expect(recogerClavada(c, en(c, "Ren"), 1)).toEqual({ motivo: expect.stringContaining("más de 2 m") });
    en(c, "Ren").pos = { x: 20, y: 1 };
    expect(recogerClavada(c, en(c, "Ren"), 1)).toEqual({ objetos: ["Kunai"], resumen: "Ren recoge Kunai de Kenta.".replace(" de ", ", de ") });
    expect(c.clavadas).toEqual([]);
  });
});

describe("Kunai Granada", () => {
  it("vuela como un arma; con hilo suelta las hojas una vez y con sello explota más", () => {
    const u = usoDeArmas("BUKI002R", [granada], { ...atributos, DES: 60 }, 1, false);
    expect("efectos" in u && u.efectos.some((e) => /Radio/.test(e.tipo))).toBe(false);
    const c = campo({ Ren: [0, 9] });
    c.clavadas = [{ id: 1, desde: 1, nombre: "Kunai Granada con Hilo metálico", de: "Kenta", x: 0, y: 10 }, { id: 2, desde: 1, nombre: "Kunai Granada con Sello explosivo", de: "Kenta", x: 60, y: 60 }];
    expect(detonarClavada(c, en(c, "Kenta"), 1)).toEqual({ resumen: expect.stringContaining("suelta las hojas") });
    expect(resolverAtaque(c, "Kenta", "Ren", "ninguna")).toMatchObject({ daño: MDES * 3 });
    expect(detonarClavada(c, en(c, "Kenta"), 1)).toEqual({ motivo: expect.stringContaining("ya ha soltado") });
    expect(detonarClavada(c, en(c, "Kenta"), 2)).toEqual({ resumen: expect.stringContaining(`${MCCK + modificador(30)} m de Radio`) });
  });
});

describe("bomba de humo", () => {
  it("2 turnos: Sigilo para los de dentro y 2 segundos sin moverse para los de menos Destreza", () => {
    const c = campo({ Ren: [0, 10], Aiko: [1, 10] });
    arroja(c, "Kenta", [kunai, humo], "0, 10");
    expect(humoAlLanzar(c, en(c, "Kenta"))).toContain("Ren, con menos Destreza");
    // La bomba no convierte el kunai en un área.
    expect(resolverAtaque(c, "Kenta", "Ren", "ninguna")).toMatchObject({ daño: 15 + MDES });
    expect(sigiloDelHumo(c, en(c, "Aiko"))).toBe(modificador(30));
    expect(sigiloDelHumo(c, en(c, "Kenta"))).toBe(0);
    // Como la niebla (Ivan): dentro, Reducción de Visión 10; al salir, no.
    expect(reduccionVision(en(c, "Aiko"))).toBe(10);
    expect(reduccionVision(en(c, "Kenta"))).toBe(0);
    mover(c, "Aiko", { punto: { x: 9, y: 10 }, segundos: 2 });
    expect(reduccionVision(en(c, "Aiko"))).toBe(0);
    expect(panelCombate(c).mapa!.areas).toContainEqual(expect.objectContaining({ nombre: "Bomba de humo", radio: MDES * 2 }));
    cerrarTurno(c);
    expect(movimientosLibres(en(c, "Ren"))).toBe(1);
    expect(movimientosLibres(en(c, "Aiko"))).toBe(3);
    expect(cerrarTurno(c).avisos.join(" ")).toContain("Se disipa la humareda de Bomba de humo");
    expect(c.nubes).toEqual([]);
    expect(reduccionVision(en(c, "Ren"))).toBe(0);
  });
});

describe("trampas con hilo tendido", () => {
  const dados = (...caras: number[]) => {
    let i = 0;
    return () => (caras[i++ % caras.length]! - 0.5) / 20;
  };
  const conHilo = (c: Combate, lleva = "Sello explosivo", x = 2) =>
    colocarTrampa(c, "Kenta", { x, y: 10, carga: "kit", lleva, activacion: "hilo", hilo: { desde: { x: -4, y: 10 }, hasta: { x: 4, y: 10 } }, preparada: true });
  it("sin verlo, explota donde está el sello y lo pilla en el hilo", () => {
    const c = campo({ Ren: [0, 13] });
    expect(conHilo(c)).toHaveProperty("trampa");
    // Oculto 19, busca 2.
    const r = mover(c, "Ren", { punto: { x: 0, y: 8 }, segundos: 1 }, dados(19, 2));
    expect(r).toEqual({ resumen: expect.stringMatching(/cruza el hilo.*Salta.*Pilla a Ren/) });
    expect(en(c, "Ren").pos).toMatchObject({ x: 0, y: 10 });
    expect(en(c, "Ren").sorpresa?.valor).toBeGreaterThan(0);
    expect(c.trampas).toEqual([]);
    expect(en(c, "Kenta").trampaDisparada).toBeUndefined();
    expect(resolverAtaque(c, "Kenta", "Ren", "ninguna")).toMatchObject({ daño: 30 });
  });
  it("si lo ve, lo atraviesa sin que salte y ya no vuelve a tirar", () => {
    const c = campo({ Ren: [0, 13] });
    conHilo(c);
    expect(mover(c, "Ren", { punto: { x: 0, y: 8 }, segundos: 1 }, dados(2, 19))).toEqual({ resumen: expect.stringContaining("lo atraviesa sin que salte") });
    expect(en(c, "Ren").pos).toMatchObject({ x: 0, y: 8 });
    expect(c.trampas).toHaveLength(1);
    expect(mover(c, "Ren", { punto: { x: 0, y: 12 }, segundos: 1 }, dados(19, 2))).toEqual({ resumen: expect.not.stringContaining("hilo") });
  });
  it("el bando de quien la puso lo cruza sin tirar; por fuera del hilo no salta", () => {
    const c = campo({ Ren: [6, 13], Sora: [0, 13] });
    conHilo(c);
    expect(mover(c, "Sora", { punto: { x: 0, y: 8 }, segundos: 1 }, dados(19, 2))).toEqual({ resumen: expect.not.stringContaining("hilo") });
    expect(mover(c, "Ren", { punto: { x: 6, y: 8 }, segundos: 1 }, dados(19, 2))).toEqual({ resumen: expect.not.stringContaining("hilo") });
    expect(panelCombate(c).mapa!.trampas).toMatchObject([{ tuya: true, hilo: { desde: { x: -4 } } }]);
  });
  it("el hilo suma [MINTx1] de Sigilo, también al sol, y un Nara avanza por su sombra (Ivan, 22-12-2026)", () => {
    const sigilo = (sol: boolean) => {
      const c = campo({ Ren: [0, 13] });
      if (sol) {
        cambiarEscena(c, { momento: "dia" });
        prepararEscenario(c, { elementos: [], sol: "oeste" });
      }
      conHilo(c);
      return c.trampas![0]!.sigilo;
    };
    // Sigilo 10, más [MINTx1] del Kit y [MINTx1] del hilo.
    expect(sigilo(false)).toBe(10 + 2 * modificador(30));
    expect(sigilo(true)).toBe(sigilo(false));

    // El hilo va de x = -4 a 4: por su sombra se avanza gratis esos 8 m.
    const c = campo({ Ren: [6, 10] });
    cambiarEscena(c, { momento: "dia" });
    prepararEscenario(c, { posiciones: [{ nombre: "Kenta", x: -6, y: 10 }], elementos: [], sol: "sur" });
    const sin = caminoDeSombra(c, en(c, "Kenta"), en(c, "Ren"))!;
    conHilo(c);
    const con = caminoDeSombra(c, en(c, "Kenta"), en(c, "Ren"))!;
    expect(sin.metros - con.metros).toBeCloseTo(8, 0);
    expect(con.por).toEqual([expect.stringMatching(/hilo/)]);
    // En el mapa del jugador no sale la sombra de un hilo rival que no ha visto.
    const antes = panelCombate(c).mapa!.sombras.length;
    c.trampas![0]!.dueño = "Ren";
    expect(panelCombate(c).mapa!.sombras).toHaveLength(antes - 1);
    c.trampas![0]!.vista = true;
    expect(panelCombate(c).mapa!.sombras).toHaveLength(antes);
    // El que une un arma clavada con la mano de su dueño, también; de noche, ninguno.
    c.clavadas = [{ id: 1, desde: 1, nombre: "Kunai con Hilo metálico", de: "Kenta", x: 0, y: 14 }];
    expect(sombrasDeHilos(c).map((s) => s.de)).toEqual([expect.stringMatching(/^hilo de /), "hilo de Kunai con Hilo metálico de Kenta"]);
    cambiarEscena(c, { momento: "noche" });
    expect(sombrasDeHilos(c)).toEqual([]);
  });
  it("con un arma la lanza el narrador, como las demás trampas; el hilo no mide más de [MDESx5]", () => {
    const c = campo({ Ren: [0, 13] });
    conHilo(c, "Kunai");
    mover(c, "Ren", { punto: { x: 0, y: 8 }, segundos: 1 }, dados(19, 2));
    expect(en(c, "Kenta").trampaDisparada).toBe(1);
    expect(colocarTrampa(campo({}), "Kenta", { x: 0, y: 0, carga: "kit", lleva: "Kunai", activacion: "hilo", hilo: { desde: { x: 0, y: 0 }, hasta: { x: 0, y: 200 } }, preparada: true })).toEqual({ motivo: expect.stringContaining("[MDESx5]") });
  });
});

describe("soltar el hilo y recuperar las armas al ganar (Ivan, 23-12-2026)", () => {
  const conClavada = () => {
    const c = campo({});
    cambiarEscena(c, { momento: "amanecer" });
    c.mapa!.sol = "sur";
    c.clavadas = [{ id: 1, desde: 1, nombre: "Kunai con Hilo metálico", de: "Kenta", x: 0, y: 8 }];
    return c;
  };
  it("soltarlo lo deja clavado donde está, sin gastar nada; suelto no se tira de él", () => {
    const c = conClavada();
    const yo = en(c, "Kenta");
    const antes = accionesLibres(yo);
    expect(panelCombate(c).mapa!.clavadas![0]).toMatchObject({ hilo: { x: 0, y: 0 }, decide: "soltar" });
    expect(soltarHilo(c, yo, 1, true)).toHaveProperty("resumen");
    expect(accionesLibres(yo)).toBe(antes);
    expect(usosDeClavada(c, yo, c.clavadas![0]!)).toEqual([]);
    expect(tirarDelHilo(c, yo, 1)).toEqual({ motivo: expect.stringContaining("soltó el hilo") });
    expect(soltarHilo(c, yo, 1, true)).toHaveProperty("motivo");
    // Aunque se vaya lejos, la punta sigue ahí, con su sombra.
    yo.pos = { x: -40, y: 0 };
    expect(panelCombate(c).mapa!.clavadas![0]).toEqual({ id: 1, nombre: "Kunai con Hilo metálico", x: 0, y: 8, hilo: { x: 0, y: 0 }, suelto: true });
    expect(sombrasDeHilos(c)).toHaveLength(1);
    expect(soltarHilo(c, yo, 1, false)).toHaveProperty("motivo");
    // A 2 m de la punta lo vuelve a coger.
    yo.pos = { x: 2, y: 0 };
    expect(soltarHilo(c, yo, 1, false)).toHaveProperty("resumen");
    expect(usosDeClavada(c, yo, c.clavadas![0]!)).toEqual(["tirar_hilo"]);
  });
  it("no se suelta el de otro, ni sin hilo, ni si ya no llega", () => {
    const c = conClavada();
    expect(soltarHilo(c, en(c, "Ren"), 1, true)).toHaveProperty("motivo");
    c.clavadas![0]!.y = 200;
    expect(soltarHilo(c, en(c, "Kenta"), 1, true)).toEqual({ motivo: expect.stringContaining("más lejos") });
    c.clavadas![0]!.nombre = "Kunai";
    expect(soltarHilo(c, en(c, "Kenta"), 1, true)).toEqual({ motivo: expect.stringContaining("no lleva hilo") });
  });
  it("al ganar recupera las suyas; si queda un rival en pie o ha caído, no", () => {
    const c = conClavada();
    c.clavadas!.push({ id: 2, desde: 1, nombre: "Kunai", de: "Ren", x: 1, y: 1 });
    en(c, "Ren").vida = 0;
    expect(armasAlGanar(c)).toEqual([]);
    en(c, "Aiko").escapado = true;
    expect(armasAlGanar(c).map((k) => k.id)).toEqual([1]);
    en(c, "Kenta").vida = 0;
    expect(armasAlGanar(c)).toEqual([]);
  });
});
