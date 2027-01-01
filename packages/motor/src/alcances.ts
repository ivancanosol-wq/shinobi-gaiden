/**
 * Alcance y forma de las técnicas que solo lo dicen en su texto (Ivan, 22-12-2026): a qué
 * distancia llegan y cómo apuntan. Manda la línea de Efecto: el Rango o el Radio de aquí solo
 * se ponen si la técnica no lo lleva en ella.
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
  /** Una línea que también sale hacia atrás (Aian Tēru). */
  atras?: true;
  /** Alrededor del usuario, menos en este cono (grados) por delante de él (Yadama). */
  salvoCono?: number;
  /** Golpe cuerpo a cuerpo: 2 metros (normas 13.13), o el `rango` que diga. */
  cuerpo?: true;
}
/** `resto`: el de las demás formas, o cuando no se dice cuál. */
type PorVariante = { variantes: Record<string, Alcance>; resto?: Alcance };

/** Grados de un cono cuyo texto no los dice (Ivan, 22-12-2026). */
const CONO = 70;

/** Lo que alcanza un golpe cuerpo a cuerpo (normas 13.13). */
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
  "TAIJ302E", "TAIJ303E", "AMAG101E", "AMAG102E", "AMAG103E", "PAKU101E", "PAKU103E", "PAKU303E", "RAIT003R", "DEFE203E",
  "INLO002R", "INAV002R", "INAV201E", "INOS002R", "INMO103E", "INMO002R", "INTO203E", "SPLO302E",
];

export const ALCANCES: Record<string, Alcance | PorVariante> = {
  ...Object.fromEntries(GOLPES.map((id) => [id, { cuerpo: true as const }])),
  KONJ102E: { cuerpo: true, rango: 3 }, // «su alcance aumenta 1 metro»
  TAJU202E: { variantes: { "Senpū Rendan": { cuerpo: true } } },
  SPGT301E: { variantes: { Hikaku: { cuerpo: true }, Kedama: { rango: 30 } } },
  TENB302E: { cuerpo: true },
  SPLO301E: { variantes: { "Dorobō No Hitto": { cuerpo: true }, "Rōgafūfūken": { cuerpo: true } } },
  SPOS303E: { variantes: { Kousou: { cuerpo: true } } },
  // Iwa
  ICHI103E: { rango: 25 },
  KAMI001R: { rango: 20 },
  KAMI102E: { usuario: true }, // las larvas; los aguijones, en EFECTO_POR_SEXO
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
  ONIK203E: { rango: 30 },
  SHIJ301E: { rango: 20 },
  MIRO301E: { variantes: { "Fuka Kanjou": { radio: 10, usuario: true } } },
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
  CHIN101E: { variantes: { Lanza: { rango: 10 }, Chorros: { rango: 25 } } },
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
  HOSH302E: { rango: "MCCKx5" }, // «el mismo rango que el Suiton: Bakusui Shōha»: el radio de su esfera (combate/agua.ts)
  INGA002R: { rango: "MCCKx5" },
  INGA201E: { radio: 5 },
  INGA303E: { radio: "MCCKx5", usuario: true },
  INSE002R: { rango: 20 },
  INSE201E: { rango: 15 },
  INSE202E: { rango: 40 },
  INSE203E: { rango: 18 },
  INSE003R: { rango: 2 },
  INSE303E: { rango: 15 },
  INBA002R: { rango: 10 },
  INBA102E: { rango: 40 },
  INBA201E: { rango: 20, radio: "MCCKx5" },
  INBA202E: { rango: 30, radio: "MCCKx5" },
  INBA301E: { rango: 30 },
  INBA203E: { rango: 20 },
  INGT103E: { rango: 30, radio: 2.5 },
  INGT202E: { radio: "MCCKx15", usuario: true },
  INAR002R: { rango: 10 },
  INAR003R: { rango: "MCCKx5", radio: 2.5 },
  INMU102E: { rango: 20 },
  INMU203E: { rango: 25 },
  INMU301E: { radio: "MCCKx8", usuario: true },
  INLO001R: { rango: "MCCKx4" },
  INLO203E: { rango: 40 },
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
  // Rangos aprobados por Ivan el 22-12-2026: su texto no decía a qué distancia llegan.
  ICHI101B: { rango: 10 },
  ICHI201E: { rango: 20 },
  ICHI003R: { rango: 30 },
  ICHI302E: { rango: 30 },
  KAMI101B: { rango: 20 },
  ABUR101B: { rango: 20 }, // como las abejas de los Kamizuru (27-12-2026)
  KAZA101E: { rango: 10 },
  KAZA201E: { rango: 25 },
  KAZA203E: { rango: 30 },
  KONJ303E: { rango: 30 },
  KUSA101E: { rango: 5 },
  KUSA301E: { rango: 15 },
  ORIG001R: { rango: 20 },
  ORIG103E: { rango: 25 },
  ORIG302E: { rango: 30 },
  RYOT103E: { rango: 40, linea: 2 },
  ARAS101B: { rango: 10 },
  ARAS001R: { rango: 15 },
  ARAS003R: { rango: 20 },
  FUUM102E: { rango: 20 },
  FUUM103E: { rango: 40 },
  FUUM303E: { rango: 20 }, // el nexo aguanta 20 m (nexo.ts)
  ARAS301E: { radio: 2.5 }, // «una explosión de 5 metros de diámetro»
  HYOU101E: { rango: 25 },
  HYOU002R: { rango: 20 },
  HYOU201E: { rango: 25, linea: 3 },
  HYOU301E: { rango: 15, linea: 4 },
  KIDO001R: { rango: 15 },
  KIDO101E: { rango: 20 },
  KIDO102E: { rango: 25 },
  KIDO002R: { rango: 15 },
  MIRO001R: { rango: 15 },
  MIRO102E: { rango: 25 },
  MIRO303E: { rango: 20 },
  TOKA102E: { radio: 5, usuario: true },
  TOKA103E: { rango: 10, linea: 2, atras: true },
  AMAG201E: { rango: 25 },
  AMAG202E: { rango: 25 },
  JIKI301E: { rango: 15 },
  JIKI302E: { variantes: { "Sabaku Taisō": {} }, resto: { rango: 30, linea: 30 } },
  JINS301E: { rango: 20 },
  JINS302E: { rango: 25 },
  MAKI202E: { rango: 25 },
  MAKI203E: { rango: 40 },
  PAKU202E: { rango: 30 },
  PAKU302E: { radio: 5, usuario: true }, // «a todo lo que haya en 5 metros»
  SHIJ102E: { rango: 25 },
  SHIJ303E: { radio: 20, usuario: true },
  SHOK001R: { rango: 15 },
  SHOK101E: { rango: 20 },
  SHOK102E: { rango: 15 },
  TATS101E: { rango: 20 },
  TATS002R: { variantes: { Ookakeami: { rango: 10, linea: 10 } }, resto: { rango: 10 } },
  IBUR101E: { variantes: { "Kerumi Nakami": { cuerpo: true } }, resto: { rango: 20 } },
  FUUM002R: { variantes: { "Kakushi Sureddo": { radio: 10, usuario: true } } },
  INMO201E: { rango: 30, cono: CONO },
  INMO202E: { rango: 6 },
  INSA001R: { rango: 20 },
  SPMU301E: { rango: 30 },
  SPTO301E: { radio: 15, usuario: true, salvoCono: CONO },
  SPTO003R: { rango: 15 },
  SPGA301E: { variantes: { "Kawazu Naki": { rango: 30, cono: 30 } } },
  // De aldea (sueltas.ts): por variante o, sin ella, por el nivel al que se lanzan.
  KONFUU: { variantes: { "nivel 2": { rango: 20, cono: 45 }, "nivel 3": { rango: 30, radio: 2 }, "Fūjin No Jutsu": { rango: 15 } } },
  KONNIN: { variantes: { "Chakra No Hari": { rango: 15 }, "Tsuya Akari": { rango: 4 } } },
  KONTAI: { variantes: { "Ryūjin": { rango: 35, linea: 2 } } },
  KONKAT: { variantes: { "nivel 5": { rango: 35, radio: 5 } } },
  KONSUI: { variantes: { "nivel 3": { rango: 20 } } },
  SUNKAT: { variantes: { "nivel 2": { rango: 25 }, "nivel 3": { rango: 25 }, Hikasei: { rango: 20 } } },
  SUNDOT: { variantes: { "nivel 2": { radio: 10, usuario: true } } },
  KONGEN: { variantes: { "nivel 4": { rango: 20, cono: 180 }, "nivel 5": { rango: 20, cono: 180 } } },
  KIRGEN: { variantes: { "nivel 1": { radio: 10, usuario: true }, "nivel 3": { radio: 20, usuario: true }, "nivel 4": { radio: 30, usuario: true }, "nivel 5": { radio: 30, usuario: true } } },
  IWAGEN: { variantes: { "nivel 2": { radio: 20, usuario: true } } },
  SUNGEN: { variantes: { "nivel 3": { radio: 20, usuario: true }, "nivel 4": { radio: 30, usuario: true }, "nivel 5": { radio: 30, usuario: true } } },
  SUNFUU: { variantes: { "nivel 3": { rango: 60, linea: 2 } } },
  IWATAI: { variantes: { "Tatakai No Ikari": { radio: 5, usuario: true } } },
  IWAKAT: { variantes: { "nivel 3": { radio: 20, usuario: true }, "nivel 4": { radio: 10 }, "nivel 5": { rango: 40, radio: 20 } } },
  KUMKAT: { variantes: { "nivel 3": { rango: 15, linea: 2 }, "nivel 4": { rango: 30, linea: 2 }, "nivel 5": { rango: 30, linea: 2 } } },
  GENHAR: { variantes: { "nivel 3": { radio: 25, usuario: true }, "Hari Jigoku": { radio: 25, usuario: true } } },
  KONRAI: { variantes: { "nivel 4": { rango: 10 }, "Chidori Senbon": { rango: 20, cono: CONO } } },
  KUMSUI: { variantes: { "Karakusa Seiken": { rango: 20, cono: 60 } } },
  // NPC
  OTEN001R: { rango: 15 },
  OTEN003R: { radio: 15 },
  EMAK001R: { rango: 15 }, // sin metros en su texto: la escala por nivel de Ivan
  EMAK002R: { rango: 25 },
  EMAK101B: { variantes: { Hiru: { rango: 10 } } },
  EMAK102E: { rango: 20 }, // escala por nivel
  SUZU101B: { radio: 15, usuario: true },
  SUZU101E: { radio: 15, usuario: true },
  SUZU103E: { variantes: { "Haipā Boisu": { radio: 50, usuario: true }, "Tori Sanjo": { rango: 50 } } },
  SUZU202E: { radio: 20, usuario: true },
  SUZU303E: { rango: 20, linea: 20 },
  DOKA102E: { rango: 20 },
  DOKA201E: { radio: 12.5 },
  DOKA301E: { radio: 50, usuario: true },
  NAGA302E: { rango: 35, linea: 10 },
  // Sin metros en su texto: la escala por nivel de Ivan (combate/cuerpo-ajeno.ts y seres.ts).
  NAGA301E: { rango: 25 },
  NAGA103E: { rango: 40 },
  NAGA201E: { rango: 20 },
  KUJA301E: { rango: 30 },
  IZUN302E: { cuerpo: true },
  SHII103E: { rango: 40 },
  SHII301E: { variantes: { Kikazaru: { cuerpo: true }, Iwazaru: { cuerpo: true } } },
  SHII303E: { rango: 30 },
  SUZU302E: { rango: 30 },
  EMAK201E: { rango: 25 },
  EMAK302E: { rango: 40 },
  // Hakurai y Amane Dachi: el golpe, o su chakra como proyectil (escala por nivel aprobada por Ivan: nivel 4, 30 m).
  RAKA302E: { variantes: { "impacto directo": { cuerpo: true }, distancia: { rango: 30 }, patada: { cuerpo: true }, "cuchilla de chakra": { rango: 30 } } },
  KUJA101E: { rango: 20 },
  KUJA103E: { rango: 5 },
  KUJA201E: { rango: 10 },
  KUJA203E: { radio: 10, usuario: true },
  HYOT103E: { radio: 5 },
  HYOT301E: { variantes: { Kokuryuu: { rango: 30 }, Soryuu: { radio: 12.5 } } },
  TENR102E: { variantes: { Tenrou: { cuerpo: true } } },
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
  return v?.[1] ?? a.resto ?? null;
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
export function formaDe(id: string, variante?: string): { centroUsuario?: true; forma?: { cono?: number; linea?: number; atras?: true }; salvoCono?: number } {
  const a = alcanceDe(id, variante);
  return {
    ...(a?.usuario ? { centroUsuario: true as const } : {}),
    ...(a?.cono ? { forma: { cono: a.cono } } : a?.linea ? { forma: { linea: a.linea, ...(a.atras ? { atras: true as const } : {}) } } : {}),
    ...(a?.salvoCono ? { salvoCono: a.salvoCono } : {}),
  };
}
