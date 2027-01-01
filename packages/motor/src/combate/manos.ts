/**
 * Combate: las dos manos que piden los sellos y los brazos o piernas que se pierden (Ivan, 25-12-2026).
 *
 * - Los sellos van en la misma acción que el jutsu y piden las dos manos (normas 13.1). Los piden los jutsus
 *   de los cinco elementos y las técnicas cuyo texto dice que los llevan (`CON_SELLOS`).
 * - No se pueden hacer con un brazo inutilizado ni mientras una técnica cubre las manos (`CUBREN_LAS_MANOS`).
 * - Salvo lo que dice su texto: Kinzoku Raijutsu, el abanico de los Tatsumaki, la forma de humo de los Iburi,
 *   la colmena Kamizuru, el cascabel y el Shiryokugan de los Miroku, Neko Iki y, con un solo brazo,
 *   Shunshin No Kōri.
 * - Mimesis (TERU302E): con 30 o más de Lesión, contando el empuje, amputa. Se declara con «con», y quien la
 *   lanza dice qué extremidad («TERU302E:pierna»; si no, un brazo). Una amputación es para siempre.
 *
 *   Las fuentes de agua que pide las crea el Terumi en su cuerpo (Dominio De La Forma Del Agua): hacen falta 3,
 *   cada turno de más que mantenga el jutsu gasta 1 y al terminar pierde las que le queden. No vuelven solas:
 *   recupera 1 cada vez que renuncia a regenerar Chakra (Ivan, 26-12-2026: que no se pueda sin ellas).
 * - Dominio De La Forma Del Agua (TERU003R, el jutsu de la rama 3; 26-12-2026): un ninjutsu lanzado por la boca suma
 *   [MCCKx1] de Lesión por 5 de Chakra. Valen los Suiton, los que su texto dice que salen de la boca (`DE_LA_BOCA`,
 *   que lo llevan solos: `conDominio`) y, con Naizai Rensei, los Katon y los Doton. «TERU003R:N» gasta además N
 *   fuentes para cubrir el agua que pida.
 * - Naizai Rensei (TERU301E; Ivan, 26-12-2026): esas mismas fuentes son de Chakra y se gastan en cualquier ninjutsu
 *   elemental: «TERU301E:3», +[MCCKx1] de Daño cada una, y cubren el agua que pida el jutsu (1 fuente = 1 m de
 *   radio; fuentes.ts y ola.ts).
 *
 * Decisiones de Claude: con Naizai Rensei, las fuentes de dentro se suman al agua que haya; lleva dentro [MCCKx1] fuentes («limitadas por su Control de Chakra») y empieza el
 * combate con todas; si no llega a la Lesión extrema no las gasta; si se acaban, el jutsu mantenido se corta;
 * Lesión extrema suma la de lanzar por la boca (Dominio, con su coste).
 */
import type { EfectoActivo, Participante, TecnicaLanzada } from "./base.js";
import { extremidadesDeTabla } from "../tablas/momento.js";
import { BRAZO, PIERNA, brazosPerdidos } from "./cuerpo-ajeno.js";
import { empujeDe } from "./ataque.js";
import { atributosEnCombate, esDaño, normal, valorDe } from "./preparar.js";
import { calcularFormula } from "../pasivas.js";

const ELEMENTOS = /^(KATO|SUIT|FUUT|DOTO|RAIT)/;
/** Invocar: «con su sangre y los sellos» (todas las familias). */
export const INVOCAR = "INVOCAR";

/** Las que dicen en su texto que llevan sellos, fuera de los cinco elementos. */
export const CON_SELLOS = new Set([
  INVOCAR, "GENBUN", "GENMEI",
  "AMAG103E", "AMAG002R", "AMAG202E", "AMAG003R", "AMAG303E", "ARAS102E", "ARAS202E", "ARAS003R", "ARAS303E",
  "CHIN103E", "CHIN202E", "CHIN203E", "FUNA003R", "FUUM003R", "FUUM301E",
  "HYOU001R", "HYOU101E", "HYOU102E", "HYOU002R", "HYOU201E",
  "IBUR101E", "IBUR103E", "IBUR002R", "IBUR202E", "IBUR301E", "IBUR302E", "IZUN101B",
  "JIKI302E", "JINS202E", "JINS003R", "JINS301E",
  "KAMI103E", "KAMI202E", "KAMI203E", "KAMI302E", "KAMI303E", "KAZA003R", "KAZA302E", "KIDO001R", "KIDO303E",
  "KONJ101B", "KONJ102E", "KONJ303E", "KUSA202E", "KUSA203E", "KUSA003R", "KUSA301E", "KUSA302E", "KUSA303E",
  "MAKI202E", "MIRO001R", "MIRO103E", "MIRO003R", "ONIK101E", "ONIK103E", "ONIK201E", "ONIK202E", "ONIK301E", "ONIK303E",
  "ORIG101E", "ORIG303E", "OTEN103E", "PAKU001R", "PAKU103E", "PAKU201E", "RYOT101B", "RYOT001R",
  "SHOK001R", "SHOK101E", "SHOK102E", "SHOK103E", "SHOK002R", "SHOK201E", "SHOK202E", "SHOK203E", "SHOK003R", "SHOK302E", "SHOK303E",
  "SUZU101B", "TATS103E", "TATS301E", "TATS303E", "TERU101E", "TOKA101B", "YOIC003R", "YOIC301E", "YOIC302E",
  "YUKI001R", "YUKI003R", "YUKI302E",
  "INGA003R", "INGT001R", "INAR103E", "INLO001R", "INLO102E", "INMO202E", "INMU001R", "INMU302E", "INOS001R", "INOS301E", "INOS302E", "INSA002R", "INTO001R",
  "SPSE301E", "SPSE303E", "SPMU003R", "SPMU301E", "SPMU303E", "SPTO301E", "SPTO302E",
]);
/** Las que solo los llevan en una de sus formas. */
export const CON_SELLOS_SEGUN: Record<string, RegExp> = { ARAS002R: /kouten/, SPGT301E: /kedama/, TOKA303E: /musoku/, YOIC303E: /daburu ya/ };

const mantiene = (p: Participante, id: string, forma?: RegExp) => p.mantenidas.some((m) => m.id === id && (!forma || forma.test(normal(m.forma ?? ""))));
const YOCHU = "KAMI102E";
/** «No se pueden hacer sellos mientras estén activas». */
export const CUBREN_LAS_MANOS: Record<string, RegExp | undefined> = { KONJ001R: undefined, KONJ103E: undefined, INTO002R: undefined, INLO201E: undefined, SPGT301E: /hikaku/ };

function cubiertas(p: Participante, turno?: number): string | null {
  const m = p.mantenidas.find((x) => x.id in CUBREN_LAS_MANOS && mantiene(p, x.id, CUBREN_LAS_MANOS[x.id]));
  if (m) return m.nombre;
  const hasta = p.armasCreadas?.[YOCHU];
  return hasta != null && (turno === undefined || hasta >= turno) ? "Yochu No Jutsu" : null;
}

/** Su texto deja hacerla sin sellos. */
function sinSellos(p: Participante, id: string, con: string[]): boolean {
  const es = (clan: string) => id.startsWith(clan);
  return (
    mantiene(p, "MIRO302E", /kirameki/) ||
    (es("MIRO") && mantiene(p, "MIRO003R")) ||
    (es("IBUR") && mantiene(p, "IBUR001R")) ||
    (es("KAMI") && mantiene(p, "KAMI203E")) ||
    (es("IZUN") && mantiene(p, "IZUN101B")) ||
    (es("FUUT") && (con.some((x) => x.startsWith("FUUT201E")) || p.efectos.some((e) => e.origen === "TATS101B") || !!p.deEscena?.some((x) => x.id === "TATS101B"))) ||
    // «Todo jutsu Raiton que afecte a su propio cuerpo».
    (id === "RAIT003R" && !!p.especialidades?.includes("RAIT301E")) ||
    (id === "INOS301E" && mantiene(p, "INOS003R")) ||
    (id === "INOS302E" && mantiene(p, "INOS301E"))
  );
}

export const llevaSellos = (t: { id: string; variante?: string }) => ELEMENTOS.test(t.id) || CON_SELLOS.has(t.id) || !!(t.variante && CON_SELLOS_SEGUN[t.id]?.test(normal(t.variante)));

/** Por qué no tiene las dos manos para los sellos de esa técnica, o null. */
export function sinManos(p: Participante, t: { id: string; variante?: string }, con: string[] = [], turno?: number): string | null {
  if ((p.miembros && p.miembros > 1) || !llevaSellos(t) || sinSellos(p, t.id, con)) return null;
  const tapa = cubiertas(p, turno);
  if (tapa) return `${p.nombre} tiene las manos ocupadas con ${tapa}: mientras dure, no puede hacer sellos.`;
  const brazos = brazosPerdidos(p);
  if (!brazos || (brazos === 1 && t.id.startsWith("YUKI") && p.especialidades?.includes("YUKI201E"))) return null;
  return `${p.nombre} tiene ${brazos > 1 ? "los dos brazos inutilizados" : "un brazo inutilizado"} y los sellos de ese jutsu piden las dos manos (normas 13.1).`;
}

// ---- Qué extremidad ----

export const EN_EL_BRAZO = "Brazo";
export const EN_LA_PIERNA = "Pierna";
const SOEKI = "DOKA102E";
/** Las que dejan elegir la extremidad en «variante»; si no se dice, un brazo. */
export const formasDeExtremidad = (id: string): string[] => (id === SOEKI ? [EN_EL_BRAZO, EN_LA_PIERNA] : extremidadesDeTabla(id).map((x) => (x === PIERNA ? EN_LA_PIERNA : EN_EL_BRAZO)));
export const extremidadDe = (variante: string | undefined): string => (variante === EN_LA_PIERNA ? PIERNA : BRAZO);

// ---- Mimesis ----

export const MIMESIS = "TERU302E";
const FUENTES = "Fuentes de agua";
export const NAIZAI = "TERU301E";
export const DOMINIO = "TERU003R";
const LESION_EXTREMA = 30;
const LESION = /^de lesion$/;

const FUENTES_MINIMAS = 3;

/** Las fuentes que lleva dentro un Terumi con la rama 3 (o con una de sus especialidades). */
export function fuentesDentro(p: Participante): { valor: number; max: number } | null {
  if (!p.especialidades?.some((x) => x === DOMINIO || x === MIMESIS || x === NAIZAI)) return null;
  if (!p.recursos?.[FUENTES]) {
    const max = calcularFormula("MCCKx1", atributosEnCombate(p)) ?? 0;
    p.recursos = { ...p.recursos, [FUENTES]: { valor: max, max } };
  }
  return p.recursos![FUENTES]!;
}

const cuantas = (con: string[], id: string): number => Number(con.map((x) => x.trim().toUpperCase().split(":")).find(([x, n]) => x === id && /^\d+$/.test(n ?? ""))?.[1] ?? 0);
/** Fuentes que gasta en este uso con Naizai Rensei («TERU301E:3») y con el Dominio («TERU003R:3»). */
export const fuentesQueGasta = (con: string[]): number => cuantas(con, NAIZAI) + cuantas(con, DOMINIO);

/** Su texto ya dice que salen de la boca: Suikōsen, Enshōka y Gōka Dan. */
const DE_LA_BOCA = ["SUIT001R", "KATO002R", "KATO003R"];

/** Por qué no puede lanzar ese jutsu por la boca, o null. */
export function motivoBoca(p: Participante, t: { id: string; naturaleza: string }): string | null {
  if (DE_LA_BOCA.includes(t.id) || /suiton/.test(normal(t.naturaleza))) return null;
  if (/katon|doton/.test(normal(t.naturaleza))) return p.especialidades?.includes(NAIZAI) ? null : `${p.nombre} solo lanza por la boca jutsus Katon y Doton con Naizai Rensei (${NAIZAI}).`;
  return "Dominio De La Forma Del Agua solo vale con ninjutsus Suiton o que salgan de la boca (Katon y Doton, con Naizai Rensei).";
}

/** Los jutsus que ya salen de la boca llevan el Dominio de quien lo tiene sin declararlo. */
export const conDominio = (p: Participante | undefined, id: string, con: string[]): string[] =>
  p?.especialidades?.includes(DOMINIO) && DE_LA_BOCA.includes(id) && !con.some((x) => x.trim().toUpperCase().startsWith(DOMINIO)) ? [...con, DOMINIO] : con;

/** Mimesis ya paga lo que cuesta lanzar por la boca: no se cobra dos veces. */
export const yaPorLaBoca = (con: string[]): boolean => [DOMINIO, MIMESIS].every((id) => con.some((x) => x.trim().toUpperCase().startsWith(id)));

/** Por la boca: suma su Lesión, una vez, si el jutsu hace daño, y gasta las fuentes que cubren el agua. */
export function lanzarPorLaBoca(p: Participante, t: TecnicaLanzada, n: number): string {
  const lesion = !t.porLaBoca && t.efectos.some((e) => (e.valor ?? 0) > 0 && esDaño(e.tipo)) ? (calcularFormula("MCCKx1", atributosEnCombate(p)) ?? 0) : 0;
  t.porLaBoca = true;
  if (lesion) t.efectos.push({ valor: lesion, tipo: "de Lesión" });
  const f = n > 0 ? fuentesDentro(p) : null;
  if (f) {
    f.valor = Math.max(0, f.valor - n);
    t.fuentes = (t.fuentes ?? 0) + n;
  }
  return ["por la boca", lesion ? `+${lesion} de Lesión` : "", f ? `gasta ${n} fuente${n > 1 ? "s" : ""} de agua (le quedan ${f.valor})` : ""].filter(Boolean).join(", ");
}

/** Por qué no puede declarar Mimesis, Naizai Rensei o el Dominio con las fuentes que le quedan. */
export function motivoFuentes(p: Participante, con: string[]): string | null {
  const naizai = con.some((x) => x.trim().toUpperCase().startsWith(NAIZAI));
  const mimesis = con.some((x) => x.trim().toUpperCase().startsWith(MIMESIS));
  const boca = cuantas(con, DOMINIO);
  const f = naizai || mimesis || boca ? fuentesDentro(p) : null;
  if (!f) return null;
  const n = fuentesQueGasta(con);
  if (naizai && cuantas(con, NAIZAI) < 1) return `Con Naizai Rensei di cuántas fuentes gasta: «${NAIZAI}:N», con N de 1 a ${f.valor}.`;
  const quienes = [mimesis ? "Mimesis" : "", naizai ? "Naizai Rensei" : "", boca ? "lanzarlo por la boca" : ""].filter(Boolean);
  const pide = n + (mimesis ? FUENTES_MINIMAS : 0);
  return f.valor < pide
    ? `${quienes.join(" y ")} necesita${quienes.length > 1 ? "n" : ""} ${pide} fuente${pide === 1 ? "" : "s"} de agua dentro del cuerpo y a ${p.nombre} le quedan ${f.valor} de ${f.max}. Recupera 1 cada turno que renuncie a regenerar Chakra (regenerar_chakra con «fuente»).`
    : null;
}

/** Naizai Rensei: gasta las fuentes y suma su Daño, si el jutsu hace. */
export function gastarFuentes(p: Participante, t: TecnicaLanzada, n: number): string {
  const f = fuentesDentro(p);
  if (!f || n < 1) return "";
  f.valor = Math.max(0, f.valor - n);
  t.fuentes = (t.fuentes ?? 0) + n;
  const daño = t.efectos.some((e) => (e.valor ?? 0) > 0 && esDaño(e.tipo)) ? n * (calcularFormula("MCCKx1", atributosEnCombate(p)) ?? 0) : 0;
  if (daño) t.efectos.push({ valor: daño, tipo: "de Daño" });
  return `${daño ? `+${daño} de Daño con ` : "gasta "}${n} fuente${n > 1 ? "s" : ""} de Chakra (le quedan ${f.valor})`;
}

/** Renuncia a regenerar Chakra este turno y recupera una fuente. */
export function recuperarFuente(p: Participante): { motivo: string } | { fuentes: string } {
  const f = fuentesDentro(p);
  if (!f) return { motivo: `${p.nombre} no tiene el Dominio De La Forma Del Agua de los Terumi: no lleva la cuenta de sus fuentes de agua.` };
  if (p.mimesis) return { motivo: `${p.nombre} sigue con Mimesis: hasta que termine no recupera fuentes de agua.` };
  if (f.valor >= f.max) return { motivo: `${p.nombre} ya tiene todas sus fuentes de agua (${f.max}).` };
  f.valor++;
  return { fuentes: `${f.valor} / ${f.max}` };
}

/** Al cerrar el turno: seguir con el jutsu gasta 1 fuente más; si ha terminado, pierde las que queden. */
export function fuentesAlFinal(p: Participante, cortar: (id: string) => void): string[] {
  const f = p.mimesis ? fuentesDentro(p) : null;
  if (!f) return [];
  const m = p.mantenidas.find((x) => x.id === p.mimesis);
  if (m && f.valor > 0) {
    f.valor--;
    return [`${p.nombre} gasta 1 fuente de agua más en mantener Mimesis (le quedan ${f.valor}).`];
  }
  if (m) cortar(m.id);
  delete p.mimesis;
  f.valor = 0;
  return [m ? `${p.nombre} no tiene más fuentes de agua: ${m.nombre} se corta.` : `${p.nombre} termina la Mimesis y se queda sin fuentes de agua.`];
}

/** Mimesis: el empuje pasa a Lesión y, si llega a 30, solo quedan el daño, la Lesión, el Sangrado crítico y la extremidad que se lleva. */
export function amputar(p: Participante, t: TecnicaLanzada, con: string[], mantiene = false): string[] {
  const d = con.find((x) => x.startsWith(MIMESIS));
  if (!d) return [];
  const lesion = valorDe(t.efectos, LESION) + empujeDe(t.efectos);
  if (lesion < LESION_EXTREMA) return [`Mimesis: con el empuje solo suma ${lesion} de Lesión, y la Lesión extrema pide ${LESION_EXTREMA}: sale como un jutsu normal y no gasta fuentes de agua`];
  const f = fuentesDentro(p);
  if (f) {
    f.valor = mantiene ? Math.max(0, f.valor - FUENTES_MINIMAS) : 0;
    if (mantiene) p.mimesis = t.id;
  }
  const que = /pierna/i.test(d) ? PIERNA : BRAZO;
  t.efectos = [...t.efectos.filter((e) => e.valor !== null && esDaño(e.tipo)), { valor: lesion, tipo: "de Lesión" }, { valor: 23, tipo: "de Sangrado" }, { valor: 1, tipo: `de ${que} amputada` }];
  return [`Mimesis: ${lesion} de Lesión extrema; si llega al cuerpo, amputa ${que === PIERNA ? "una pierna" : "un brazo"} para siempre y deja Sangrado crítico${f ? `. Fuentes de agua: le quedan ${f.valor}` : ""}`];
}

// ---- Amputaciones: siguen tras la misión ----

export interface Amputaciones {
  brazos?: number;
  piernas?: number;
}
/** Un brazo o una pierna que no se recupera. */
export const amputada = (nombre: string, origen = MIMESIS): EfectoActivo => ({ nombre, valor: 1, nivel: null, turnos: null, origen, tecnica: "Mimesis", definitivo: true, amputado: true });

/** Lo que hay que guardar en su ficha, o null si no le falta nada. */
export function amputacionesDe(p: Participante): Amputaciones | null {
  const n = (nombre: string) => Math.min(2, p.efectos.filter((e) => e.amputado && e.nombre === nombre).length);
  const [brazos, piernas] = [n(BRAZO), n(PIERNA)];
  return brazos || piernas ? { ...(brazos ? { brazos } : {}), ...(piernas ? { piernas } : {}) } : null;
}

/** Al empezar un combate, las de su ficha (que mandan sobre las de la misión). */
export function aplicarAmputaciones(p: Participante, a: unknown): void {
  if (!a || typeof a !== "object") return;
  const { brazos = 0, piernas = 0 } = a as Amputaciones;
  p.efectos = p.efectos.filter((e) => !e.amputado);
  for (const [nombre, n] of [[BRAZO, brazos], [PIERNA, piernas]] as const) for (let i = 0; i < Math.min(2, Number(n) || 0); i++) p.efectos.push(amputada(nombre));
}

/** «Le falta un brazo», para la ficha y el narrador. */
export function textoAmputaciones(a: unknown): string | null {
  if (!a || typeof a !== "object") return null;
  const { brazos = 0, piernas = 0 } = a as Amputaciones;
  const partes = [brazos === 1 ? "un brazo" : brazos > 1 ? "los dos brazos" : "", piernas === 1 ? "una pierna" : piernas > 1 ? "las dos piernas" : ""].filter(Boolean);
  if (!partes.length) return null;
  return `Le falta${brazos + piernas > 1 ? "n" : ""} ${partes.join(" y ")}`;
}
