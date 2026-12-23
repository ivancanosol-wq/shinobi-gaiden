import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { ALCANCES, RANGO_SIN_BASE, conAlcance, formaDe, type Alcance } from "./alcances.js";
import { empezarCombate, fijarCentro, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";
import { leerCosteTecnica, usoDeTecnica } from "./pasivas.js";
import { anotarDeclaracion, panelCombate } from "./turnos.js";

// Rango y forma que solo dice el texto de la técnica (Ivan, 22-12-2026). CCK 80: MCCK 4.
const cuerpo = { salud: 10, velocidad: 20, tenketsu: 10, sigilo: 10 };
const atr = { FUE: 20, DES: 30, CCK: 80, INT: 30 };
const carpeta = new URL("../../../docs/", import.meta.url);
const docs = readdirSync(carpeta).filter((f) => /^(clan|elemento|tecnicas)-.*\.md$/.test(f)).map((f) => readFileSync(new URL(f, carpeta), "utf8"));
function textoDe(id: string): string {
  const doc = docs.find((d) => d.includes(`· ${id}`));
  if (!doc) throw new Error(`${id} no está en docs`);
  // Las de aldea (ID sin números) llevan su texto en la tabla de niveles y las variantes: la sección entera.
  return doc.slice(doc.indexOf(`· ${id}`)).split(/\d/.test(id) ? /\n(?:- \*\*|\n)/ : /\n#{2,3} /)[0]!;
}
function usar(id: string, mejoras: string[] = [], variante?: string, efecto?: string): TecnicaLanzada {
  const linea = efecto ?? /\*\*Efecto:\*\* (.*)/.exec(textoDe(id))?.[1] ?? "[CCKx1] de Daño";
  const uso = usoDeTecnica(
    { datos: { naturaleza: "Ninjutsu", nivel: "Nivel 1", coste: leerCosteTecnica("10 de Chakra") } as never, efecto: linea, tecnica: { id }, ...(variante ? { variante } : {}) },
    mejoras.map((m, indice) => ({ indice, nombre: "", nivel: "CERO", coste: "", efecto: m })), "activar", atr,
  );
  if ("motivo" in uso) throw new Error(uso.motivo);
  return { id, nombre: id, naturaleza: "Ninjutsu", nivel: 1, efectos: uso.efectos, ...formaDe(id, variante) };
}
const valor = (t: TecnicaLanzada, tipo: string) => t.efectos.filter((e) => e.tipo === tipo).reduce((s, e) => s + e.valor!, 0);

/** Yo en (0, 0) y un enemigo por punto: E1, E2… */
function campo(...puntos: [number, number][]) {
  const c = empezarCombate({ nombre: "Yo", atributos: atr, cuerpo }, puntos.map((_, i) => ({ nombre: `E${i + 1}`, atributos: { FUE: 90, DES: 90, CCK: 90, INT: 90 }, cuerpo })));
  const yo = c.participantes.find((p) => p.nombre === "Yo")!;
  c.mapa = { ...(c.mapa ?? {}), elementos: [] } as never;
  yo.pos = { x: 0, y: 0 };
  puntos.forEach(([x, y], i) => (c.participantes.find((p) => p.nombre === `E${i + 1}`)!.pos = { x, y }));
  const lanzar = (t: TecnicaLanzada, centro?: string) => {
    registrarTecnica(yo, t, { combate: c });
    anotarDeclaracion(c, yo);
    return centro ? fijarCentro(c, yo, centro) : null;
  };
  /** null si le da; si no, el motivo. */
  const dar = (n: number) => {
    const r = resolverAtaque(c, "Yo", `E${n}`, "ninguna");
    if ("motivo" in r) return r.motivo;
    return r.receptor === null ? r.resumen : null;
  };
  return { c, lanzar, dar };
}

describe("tabla de alcances", () => {
  const lista = Object.entries(ALCANCES).flatMap(([id, a]) => ("variantes" in a ? [...Object.values(a.variantes), ...(a.resto ? [a.resto] : [])] : [a as Alcance]).map((x) => [id, x] as const));
  // Un radio puede venir como lado o diámetro; aquí, los que son suma de dos medidas.
  const DERIVADOS: Record<string, string[]> = { CHIN202E: ["20", "10"] };
  // Las que remiten al Rango de otra técnica.
  const REMITE: Record<string, string> = { HOSH302E: "HOSH003R" };
  it.each(lista)("%s: sus metros están en su texto", (id, a) => {
    const t = `${textoDe(id)}${REMITE[id] ? textoDe(REMITE[id]) : ""}`.replace(/,/g, ".");
    if (a.cuerpo) return;
    for (const v of [a.rango, a.radio]) {
      if (v === undefined) continue;
      const posibles = typeof v === "string" ? [[v]] : [[String(v)], [String(v * 2)], DERIVADOS[id] ?? [String(v)]];
      expect(posibles.some((p) => p.every((n) => new RegExp(`(^|[^\\d.])${n}(?![\\d])`).test(t))), `${id} ${v}: ${t}`).toBe(true);
    }
  });
});

describe("Rango del texto", () => {
  it("un objetivo o un proyectil: solo hasta su Rango", () => {
    const { lanzar, dar } = campo([24, 0], [26, 0]);
    lanzar(usar("ICHI103E"));
    expect(dar(2)).toContain("su Rango es de 25");
    expect(dar(1)).toBeNull();
  });
  it("una mejora de Rango suma al de la técnica; sin Rango en ningún sitio, no la limita", () => {
    expect(valor(usar("ICHI103E", ["+[MCCKx2] de Rango"]), "de Rango")).toBe(33);
    const t = usar("IBUR201E", ["+[MCCKx1] de Rango"], undefined, "[CCKx1] de Daño");
    expect(valor(t, "de Rango")).toBe(0);
    expect(valor(t, RANGO_SIN_BASE)).toBe(4);
    const { lanzar, dar } = campo([30, 0]);
    lanzar(t);
    expect(dar(1)).toBeNull();
  });
  it("si el Efecto ya lleva Rango, manda el Efecto", () => {
    const e = [{ valor: 7, tipo: "de Rango" }];
    expect(conAlcance("ICHI103E", undefined, e, e, () => null)).toEqual(e);
  });
  it("«Radio de N metros» y «Alcance de 4 m en lugar de 2» cambian el suyo", () => {
    expect(valor(usar("INSA002R", ["Radio de 9 metros"]), "de Radio")).toBe(9);
    expect(valor(usar("INSE003R", ["Alcance de 4 m en lugar de 2"]), "de Rango")).toBe(4);
  });
  it("cada variante, con el suyo", () => {
    expect(valor(usar("ARAS101E", [], "Cerca"), "de Rango")).toBe(10);
    expect(valor(usar("ARAS101E", [], "Lejos"), "de Rango")).toBe(20);
    expect(usar("SUZU103E", [], "Haipā Boisu").centroUsuario).toBe(true);
  });
  it("golpes que no dicen «Taijutsu»: 2 metros, más sus mejoras de Rango", () => {
    const { lanzar, dar } = campo([1.5, 0], [4, 0]);
    lanzar(usar("TAJU101E"));
    expect(dar(2)).toContain("es cuerpo a cuerpo");
    expect(dar(1)).toBeNull();
    expect(valor(usar("KONJ001R", ["+[MCCKx1] de Rango"]), "de Rango")).toBe(6);
    expect(valor(usar("KONJ102E"), "de Rango")).toBe(3);
    expect(valor(usar("SPGT301E", [], "Kedama"), "de Rango")).toBe(30);
  });
  it("Raitoningu Sutorēto: 2 metros, o 5 con el Raiton Chakura Mōdo", () => {
    const { c, lanzar, dar } = campo([4.5, 0]);
    lanzar(usar("YOTS201E"));
    expect(dar(1)).toContain("es cuerpo a cuerpo");
    const otro = campo([4.5, 0]);
    otro.c.participantes.find((p) => p.nombre === "Yo")!.mantenidas.push({ id: "YOTS101B", nombre: "Raiton Chakura Mōdo", coste: 0 } as never);
    otro.lanzar(usar("YOTS201E"));
    expect(otro.dar(1)).toBeNull();
    expect(c.turno).toBe(1);
  });
  it("cargas: no salen de más lejos de lo que recorren", () => {
    const { lanzar, dar } = campo([4, 0]);
    lanzar(usar("YOTS302E"));
    expect(dar(1)).toContain("solo llega a 3 metros");
  });
});

describe("áreas, conos y líneas", () => {
  it("área en un punto: el centro dentro del Rango y desde él, quien esté en el Radio aunque pase del Rango", () => {
    const { lanzar, dar } = campo([15, 0], [17, 0], [20, 0]);
    expect(campo([15, 0]).lanzar(usar("KAZA301E"), "16, 0")).toHaveProperty("motivo");
    expect(lanzar(usar("KAZA301E"), "E1")).toHaveProperty("resumen");
    expect(dar(2)).toBeNull();
    expect(dar(1)).toBeNull();
    expect(dar(3)).toContain("fuera del área");
  });
  it("sin centro, el primer objetivo es el centro y tiene que estar a su Rango", () => {
    const { lanzar, dar } = campo([15, 0], [17, 0]);
    lanzar(usar("KAZA301E"));
    expect(dar(1)).toBeNull();
    expect(dar(2)).toBeNull();
    const otro = campo([15, 0], [17, 0]);
    otro.lanzar(usar("KAZA301E"));
    expect(otro.dar(2)).toContain("su Rango es de 15");
  });
  it("alrededor del usuario: su Radio desde él", () => {
    const { lanzar, dar } = campo([0, 9], [11, 0]);
    lanzar(usar("KUJA203E"));
    expect(dar(1)).toBeNull();
    expect(dar(2)).toContain("fuera del área");
  });
  it("cono: 45° a cada lado de donde apunta, hasta su Rango", () => {
    const { lanzar, dar } = campo([10, 0], [10, 8], [5, 10], [25, 0], [-5, 0], [19, 15]);
    lanzar(usar("KONJ101E"));
    expect(dar(1)).toBeNull();
    expect(dar(2)).toBeNull();
    expect(dar(3)).toContain("fuera del cono");
    expect(dar(4)).toContain("su Rango es de 20");
    expect(dar(5)).toContain("fuera del cono");
    // Se corta en recto: la esquina, a 24 m en diagonal pero a 19 hacia delante, entra.
    expect(dar(6)).toBeNull();
  });
  it("cono cuyo texto no dice los grados: 70, 35 a cada lado (Ivan)", () => {
    const { lanzar, dar } = campo([10, 0], [10, 6.9], [10, 7.6]);
    lanzar(usar("ARAS102E"));
    expect(dar(1)).toBeNull();
    expect(dar(2)).toBeNull();
    expect(dar(3)).toContain("fuera del cono");
  });
  it("cono con su ancho en el texto: 5 m a los 20 (Disonante Agudo)", () => {
    expect(formaDe("SHIJ001R").forma).toEqual({ cono: 14 });
    expect(2 * 20 * Math.tan((14 * Math.PI) / 360)).toBeCloseTo(5, 0);
  });
  it("el mapa dibuja el cono y la línea hacia donde apuntan", () => {
    const uno = campo([10, 0]);
    uno.lanzar(usar("KONJ101E"));
    const cono = panelCombate(uno.c).mapa?.areas[0];
    expect(cono).toMatchObject({ radio: 0, rival: false });
    expect(cono?.puntos).toEqual([{ x: 0, y: 0 }, { x: 20, y: 20 }, { x: 20, y: -20 }]);
    const dos = campo([10, 0], [0, 10]);
    dos.lanzar(usar("ORIG102E"));
    expect(panelCombate(dos.c).mapa?.areas).toEqual([]);
    fijarCentro(dos.c, dos.c.participantes.find((p) => p.nombre === "Yo")!, "E2");
    expect(panelCombate(dos.c).mapa?.areas[0]?.puntos).toEqual([{ x: -1, y: 0 }, { x: -1, y: 50 }, { x: 1, y: 50 }, { x: 1, y: 0 }]);
    // Un proyectil, toda su trayectoria, hasta su Rango (Ivan, 22-12-2026); un golpe de cerca, nada.
    const tres = campo([10, 0]);
    tres.lanzar({ ...usar("ICHI103E"), proyectil: true });
    expect(panelCombate(tres.c).mapa?.areas).toEqual([{ nombre: "ICHI103E", x: 0, y: 0, radio: 0, rival: false, hasta: { x: 25, y: 0 } }]);
    const cuatro = campo([1, 0]);
    cuatro.lanzar(usar("TAJU101E"));
    expect(panelCombate(cuatro.c).mapa?.areas).toEqual([]);
  });
  it("cada forma con el suyo y, si no se dice cuál, el del resto (Rangos aprobados por Ivan)", () => {
    expect(valor(usar("IBUR101E", [], "Kerumi Nakami"), "de Rango")).toBe(2);
    expect(valor(usar("IBUR101E"), "de Rango")).toBe(20);
    expect(usar("TATS002R").forma).toBeUndefined();
    expect(usar("TATS002R", [], "Ookakeami").forma).toEqual({ linea: 10 });
    expect(valor(usar("JIKI302E", [], "Sabaku Taisō"), "de Rango")).toBe(0);
    expect(usar("SPGA301E", [], "Kawazu Naki").forma).toEqual({ cono: 30 });
  });
  it("Aian Tēru: la franja sale por delante y por detrás", () => {
    const { c, lanzar, dar } = campo([8, 0], [-8, 0], [0, 8], [-12, 0]);
    lanzar(usar("TOKA103E"));
    expect(dar(1)).toBeNull();
    expect(dar(2)).toBeNull();
    expect(dar(3)).toContain("no está en la línea");
    expect(dar(4)).toContain("su Rango es de 10");
    expect(panelCombate(c).mapa?.areas[0]?.puntos).toEqual([{ x: -10, y: 1 }, { x: 10, y: 1 }, { x: 10, y: -1 }, { x: -10, y: -1 }]);
  });
  it("Yadama: a su alrededor menos hacia delante; con centro se dice hacia dónde mira", () => {
    const { c, lanzar, dar } = campo([5, 0], [-10, 0], [0, 10], [-16, 0]);
    lanzar(usar("SPTO301E"), "E1");
    expect(dar(1)).toContain("está delante");
    expect(dar(2)).toBeNull();
    expect(dar(3)).toBeNull();
    expect(dar(4)).toContain("fuera del área");
    const areas = panelCombate(c).mapa!.areas;
    expect(areas).toHaveLength(1);
    expect(areas[0]!.puntos![1]).toEqual({ x: 12.3, y: 8.6 });
  });
  it("Getsuei: de noche, 5 m de Radio", () => {
    const { c, lanzar } = campo([10, 0]);
    const t = usar("SHOK101E");
    c.escena = { momento: "noche" } as never;
    lanzar(t);
    expect(valor(t, "de Radio")).toBe(5);
  });
  it("línea: su ancho, hacia el punto que se diga", () => {
    const { lanzar, dar } = campo([30, 0.8], [30, 3], [-10, 0]);
    expect(lanzar(usar("ORIG102E"), "40, 0")).toHaveProperty("resumen");
    expect(dar(1)).toBeNull();
    expect(dar(2)).toContain("no está en la línea");
    expect(dar(3)).toContain("no está en la línea");
  });
});
