/**
 * Alcance y forma de las técnicas que solo lo dicen en su texto (Ivan, 22-12-2026): a qué
 * distancia llegan y cómo apuntan. Manda la línea de Efecto: el Rango o el Radio de aquí solo
 * se ponen si la técnica no lo lleva en ella. Las que no dan metros en su texto no están.
 *
 * - Un objetivo o proyectiles (cada uno, su golpe y su objetivo): solo `rango`.
 * - Área que cae en un punto: `rango` hasta el centro y `radio` desde él.
 * - Área alrededor del usuario: `usuario`.
 * - Cono (`cono`: grados) y línea (`linea`: metros de ancho): salen del usuario hacia donde
 *   apunta; largo, su Rango o, si no tiene, su Radio.
 *
 * Decisiones de Claude: un área cuadrada cuenta como un Radio de la mitad de su lado; con dos
 * alcances (por dominio o por forma sin nombre en el Efecto) vale el mayor. Un cono sin
 * grados ni ancho en su texto, 70 (Ivan, 22-12-2026).
 */
import type { EfectoCalculado } from "./pasivas.js";

export interface Alcance {
  rango?: number | string;
  radio?: number | string;
  usuario?: true;
  cono?: number;
  linea?: number;
  /** Golpe cuerpo a cuerpo: 2 metros (normas 13.11), o el `rango` que diga. */
  cuerpo?: true;
}
type PorVariante = { variantes: Record<string, Alcance> };

/** Grados de un cono cuyo texto no los dice (Ivan, 22-12-2026). */
const CONO = 70;

/** Lo que alcanza un golpe cuerpo a cuerpo (normas 13.11). */
export const METROS_CUERPO = 2;

/**
 * Técnicas que golpean con el cuerpo o con el arma en la mano aunque su tipo no diga «Taijutsu»
 * (Ivan, 22-12-2026). Si el rival está más lejos, primero hay que acercarse. Las que solo
 * refuerzan otros golpes (Dokudoku No Kiba, Rinkaichū, Hyō Kumite…) no están: manda el golpe.
 */
const GOLPES = [
  "IBUR003R", "IBUR303E", "KAZA303E", "KONJ001R", "KONJ103E", "ONIK102E", "RYOT202E", "HEIZ302E", "HYUG003R", "HYOU302E",
  "TAJU101E", "TAJU102E", "TAJU103E", "TAJU201E", "TAJU302E", "TAJU303E",
  "YOTS101E", "YOTS102E", "YOTS103E", "YOTS201E", "YOTS303E",
  "AMAG101E", "AMAG102E", "AMAG103E", "PAKU101E", "PAKU103E", "PAKU303E", "RAIT003R", "DEFE203E",
  "INLO002R", "INAV002R", "INAV201E", "INOS002R", "INMO103E", "INMO002R", "INTO203E", "SPLO302E",
];

export const ALCANCES: Record<string, Alcance | PorVariante> = {
  ...Object.fromEntries(GOLPES.map((id) => [id, { cuerpo: true as const }])),
  KONJ102E: { cuerpo: true, rango: 3 }, // «su alcance aumenta 1 metro»
  TAJU202E: { variantes: { "Senpū Rendan": { cuerpo: true } } },
  SPGT301E: { variantes: { Hikaku: { cuerpo: true } } },
  SPLO301E: { variantes: { "Dorobō No Hitto": { cuerpo: true }, "Rōgafūfūken": { cuerpo: true } } },
  SPOS303E: { variantes: { Kousou: { cuerpo: true } } },
  // Iwa
  ICHI103E: { rango: 25 },
  KAMI001R: { rango: 20 },
  KAMI103E: { usuario: true },
  KAMI003R: { radio: 20, usuario: true },
  KAZA101B: { rango: 20 },
  KAZA001R: { rango: 5 },
  KAZA002R: { rango: 15 },
  KAZA202E: { rango: 15 },
  KAZA003R: { rango: 20 },
  KAZA301E: { rango: 15, radio: 3 },
  KAZA302E: { rango: 10, radio: 2 },
  KONJ101E: { rango: 20, cono: 90 },
  KONJ003R: { rango: 15 },
  KONJ301E: { rango: 20 },
  KUSA303E: { usuario: true },
  ONIK002R: { rango: 20 },
  ONIK201E: { rango: 25 },
  ORIG101E: { rango: 40 },
  ORIG102E: { rango: 50, linea: 2 },
  ORIG301E: { rango: 25 },
  RYOT101B: { rango: 2 },
  RYOT001R: { rango: 6 },
  RYOT101E: { rango: 10, cono: CONO },
  // Kumo
  ARAS101E: { variantes: { Cerca: { rango: 10 }, Lejos: { rango: 20 } } },
  ARAS102E: { rango: 40, cono: CONO },
  ARAS103E: { variantes: { "Hibana Kyuu": { rango: 60 } } },
  ARAS201E: { radio: 1, usuario: true },
  ARAS202E: { rango: 25 },
  ARAS302E: { rango: 80 },
  CHIN001R: { rango: 10 },
  CHIN101E: { rango: 25 },
  CHIN102E: { rango: 40, radio: 10 },
  CHIN103E: { rango: 15 },
  CHIN201E: { rango: 10 },
  CHIN202E: { rango: 30 }, // charco a 20 m y 10 de cuello
  CHIN203E: { usuario: true },
  FUUM001R: { rango: 5 },
  FUUM101E: { rango: 20 },
  FUUM201E: { usuario: true },
  HYOU202E: { linea: 10 },
  HYOU003R: { rango: 10 },
  KIDO201E: { rango: 20 },
  KIDO203E: { variantes: { Suzaku: { rango: 40 }, "Ame No Nenkin": { radio: 12.5 } } },
  KIDO303E: { variantes: { "Okufukai Nesuto": { usuario: true }, "Akuma Ryoushi Kinya": { rango: 50 } } },
  MIRO101E: { rango: 10 },
  MIRO103E: { rango: 20 },
  TAJU301E: { rango: 10 },
  // Suna
  AMAG303E: { rango: 20 },
  PAKU203E: { rango: 40 },
  SHIJ001R: { cono: 14 }, // 5 m de ancho a los 20; el Rango, en su Efecto
  SHIJ101E: { rango: 30, cono: 19 }, // 10 m de ancho a los 30
  TATS102E: { radio: 7.5 },
  TATS103E: { radio: 10 },
  YOIC103E: { radio: 30 },
  // Invocaciones
  INGA002R: { rango: "MCCKx5" },
  INGA201E: { radio: 5 },
  INGA303E: { radio: "MCCKx5", usuario: true },
  INSE002R: { rango: 20 },
  INSE201E: { rango: 15 },
  INSE202E: { rango: 40 },
  INSE003R: { rango: 2 },
  INSE303E: { rango: 15 },
  INBA002R: { rango: 10 },
  INBA201E: { radio: "MCCKx5" },
  INBA202E: { radio: "MCCKx5" },
  INBA203E: { rango: 20 },
  INGT202E: { radio: "MCCKx15", usuario: true },
  INAR002R: { rango: 10 },
  INAR003R: { rango: "MCCKx5", radio: 2.5 },
  INMU301E: { radio: "MCCKx8", usuario: true },
  INLO001R: { rango: "MCCKx4" },
  INAV001R: { rango: "MCCKx7" },
  INAV303E: { radio: "MCCKx7", usuario: true },
  INOS001R: { rango: "MCCKx1" },
  INSA002R: { rango: 30, radio: "MCCKx1" },
  INSA201E: { radio: "MCCKx2" },
  INTO103E: { rango: "MCCKx5" },
  INTO201E: { rango: "MCCKx4" },
  INTO202E: { rango: "MCCKx12" },
  // Senjutsu
  SPSE301E: { rango: 20 },
  SPSE302E: { variantes: { "Nan No Kaizo": { rango: 15 } } },
  SPAR303E: { variantes: { "Shinkei Doku": { rango: 10 } } },
  SPAV301E: { rango: 50 },
  SPSA302E: { rango: 50 },
  SPSA303E: { variantes: { "Dokubutsu Kyūnyū": { radio: 1.5, usuario: true }, "Doku Kikan No Gisei": { usuario: true } } },
  SPAV303E: { usuario: true },
  // «N metros de Alcance» sin corchetes en su Efecto.
  SPGA302E: { rango: 30 },
  SPAR302E: { rango: 40 },
  SPLO303E: { rango: 50 },
  SPOS301E: { rango: 80 },
  SPTO303E: { variantes: { "Kame Kousou": { rango: 5 } } },
  SPMO301E: { rango: 45 },
  SPMO302E: { variantes: { "puño": { rango: 30 }, patada: { rango: 25, linea: 2 } } },
  // NPC
  OTEN001R: { rango: 15 },
  OTEN003R: { radio: 15 },
  EMAK002R: { rango: 25 },
  SUZU101B: { radio: 15, usuario: true },
  SUZU101E: { radio: 15, usuario: true },
  SUZU103E: { variantes: { "Haipā Boisu": { radio: 50, usuario: true }, "Tori Sanjo": { rango: 50 } } },
  SUZU202E: { radio: 20, usuario: true },
  SUZU303E: { rango: 20, linea: 20 },
  DOKA102E: { rango: 20 },
  DOKA201E: { radio: 12.5 },
  DOKA301E: { radio: 50, usuario: true },
  NAGA302E: { rango: 35, linea: 10 },
  KUJA101E: { rango: 20 },
  KUJA103E: { rango: 5 },
  KUJA201E: { rango: 10 },
  KUJA203E: { radio: 10, usuario: true },
  HYOT103E: { radio: 5 },
  HYOT301E: { variantes: { Kokuryuu: { rango: 30 }, Soryuu: { radio: 12.5 } } },
  TENB103E: { rango: 8 },
  TENB002R: { rango: 10 },
  TENB303E: { rango: 40, linea: 10 },
  HIGA102E: { rango: 30 },
  HIGA103E: { rango: 15 },
  HIGA202E: { rango: 30 },
  HIGA302E: { radio: 25 },
};

const clave = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

export function alcanceDe(id: string | undefined, variante?: string): Alcance | null {
  const a = id ? ALCANCES[id] : undefined;
  if (!a) return null;
  if (!("variantes" in a)) return a;
  const v = variante ? Object.entries(a.variantes).find(([n]) => clave(n) === clave(variante)) : undefined;
  return v?.[1] ?? null;
}

const ES_RANGO = /^de (rango|alcance)( maximo)?$/;
const ES_RADIO = /^de radio( central| al impactar| de area|\/rango)?$/;
/** Lo que una mejora de Rango deja si la técnica no dice su Rango: no lo limita, solo se cuenta. */
export const RANGO_SIN_BASE = "de Rango añadido (la técnica no dice su Rango)";

/**
 * Pone a los efectos de una técnica (`base`, sin mejoras; `todos`, con ellas) el Rango y el
 * Radio de su texto. Una mejora de Rango suma al de la técnica; si no lo dice en ningún
 * sitio, no la limita (sin esto, pagar «+[MCCKx1] de Rango» la dejaba en 1 a 5 metros).
 */
export function conAlcance(
  id: string | undefined,
  variante: string | undefined,
  base: EfectoCalculado[],
  todos: EfectoCalculado[],
  calcular: (formula: string) => number | null,
): EfectoCalculado[] {
  const a = alcanceDe(id, variante);
  const valor = (x: number | string | undefined) => (typeof x === "string" ? calcular(x) : (x ?? null));
  const tiene = (re: RegExp, l: EfectoCalculado[]) => l.some((e) => e.valor !== null && re.test(clave(e.tipo)));
  const propio = a?.rango ?? (a?.cuerpo ? METROS_CUERPO : undefined);
  let rango = tiene(ES_RANGO, base) ? null : valor(propio);
  let radio = tiene(ES_RADIO, base) ? null : valor(a?.radio);
  const conBase = rango !== null || tiene(ES_RANGO, base);
  const res: EfectoCalculado[] = [];
  for (const e of todos) {
    const k = clave(e.tipo);
    // «+[MCCKx5] metros de alcance», «Alcance de 4 m en lugar de 2», «Radio de 20 metros».
    const largo = /^alcance de (\d+) m en lugar de \d+$/.exec(k);
    const ancho = /^radio de (\d+) metros$/.exec(k);
    if (largo && a?.rango !== undefined) rango = Number(largo[1]);
    else if (ancho && a?.radio !== undefined) radio = Number(ancho[1]);
    else if (e.valor !== null && (ES_RANGO.test(k) || (a?.rango !== undefined && /^metros de (alcance|rango)$/.test(k)))) {
      // Las sombras Nara llevan el suyo aparte (Kagemane y Kōrin).
      if (!conBase && !id?.startsWith("NARA")) res.push({ valor: e.valor, tipo: RANGO_SIN_BASE });
      else if (rango !== null) rango += e.valor;
      else res.push(e);
    } else res.push(e);
  }
  if (rango !== null) res.push({ valor: rango, tipo: "de Rango" });
  if (radio !== null) res.push({ valor: radio, tipo: "de Radio" });
  return res;
}

/** Cómo apunta: para TecnicaLanzada. */
export function formaDe(id: string, variante?: string): { centroUsuario?: true; forma?: { cono?: number; linea?: number } } {
  const a = alcanceDe(id, variante);
  return {
    ...(a?.usuario ? { centroUsuario: true as const } : {}),
    ...(a?.cono ? { forma: { cono: a.cono } } : a?.linea ? { forma: { linea: a.linea } } : {}),
  };
}
