/**
 * Coste en Chakra de una técnica y pasivas que lo rebajan.
 * Referencia: normas-juego-shinobi.md, secciones 10 y 12 (Yin y Yang son
 * árboles), y los jutsu base de `elemento-yin.md` (YIN101B) y
 * `elemento-yang.md` (YANG101B).
 *
 * El narrador ya no pone a mano el Chakra que cuesta una técnica: el backend lee
 * su coste en los documentos y el motor aplica las pasivas (decisión del
 * usuario, 8-12-2026: «las técnicas pasivas, que vayan por motor»).
 */
import { KIKAICHU, RINKAICHU, TSUBO } from "./kikaichu.js";
import { efectosDeBubun, vecesBubun } from "./bubun.js";
import { nivelesDeArbol } from "./unidades.js";
import { conAlcance } from "./alcances.js";
import { aumentoAlVolar, lecturaDe } from "./lecturas.js";
import { modificador } from "./atributos.js";
import { costePorUnidad } from "./unidades.js";

/** Coste leído de la ficha técnica: «15 de Chakra, 5 de Chakra por Turno». */
export interface CosteTecnica {
  /** Chakra al usarla o activarla; null si no indica coste fijo. */
  activacion: number | null;
  /** Chakra por turno para mantenerla; null si no se mantiene. */
  porTurno: number | null;
  /** El texto original del coste, por si trae algo más (por clon, por arma…). */
  texto: string;
}

/**
 * Lee el coste del paréntesis de una técnica: «Yang · Nivel cero · 15 de
 * Chakra, 5 de Chakra por Turno · YANG001R». Se queda con el primer número de
 * Chakra que no es «por algo» (activación) y con el número «por turno».
 */
export function leerCosteTecnica(texto: string): CosteTecnica {
  const t = texto.trim();
  const porTurno = /(\d+)\s*(?:puntos\s+)?(?:de\s+chakra\s+)?por\s+turno/i.exec(t);
  // Activación: «N de Chakra» que no va seguido de «por …» (por turno, por clon…).
  let activacion: number | null = null;
  // «N de Chakra del usuario y M de la invocación por X»: todo va por unidad (unidades.ts).
  if (!/de\s+chakra\s+del\s+usuario\s+y\s+\d+\s+de\s+la\s+invocaci[oó]n\s+por/i.test(t))
  for (const m of t.matchAll(/(\d+)\s+de\s+chakra(?!\s+(?:natural|por\b))/gi)) {
    activacion = Number(m[1]);
    break;
  }
  return { activacion, porTurno: porTurno ? Number(porTurno[1]) : null, texto: t };
}

/** Datos del paréntesis de una técnica: «Yang · Nivel 1 · 20 de Chakra · YANG102E». */
export interface DatosTecnica {
  naturaleza: string;
  nivel: string;
  coste: CosteTecnica;
  id: string;
  /**
   * Rasgo «Arrojadiza» (Ivan, 17-12-2026): lanza proyectiles físicos, que las barreras
   * contra armas paran como un arma arrojada. Con «(forma)», solo en esa forma.
   */
  arrojadiza?: true | string;
  /** «Requiere Bunkai activado», «Solo en vuelo»: lo comprueba Claude. */
  requisito?: string;
}

/** El paréntesis de datos de una técnica en su línea: el que lleva su ID, con lo que haya detrás («· Requiere Kusari», «· Arrojadiza»). */
export function parentesisDe(linea: string, id: string): string | null {
  const dentro = "(?:[^()]|\\([^()]*\\))*";
  return new RegExp(`\\((${dentro}·\\s*${id}\\b${dentro})\\)`).exec(linea)?.[1] ?? null;
}

export function leerDatosTecnica(parentesis: string): DatosTecnica | null {
  const partes = parentesis.split("·").map((p) => p.trim());
  let fin = partes.findIndex((p, i) => i > 0 && /^[A-Z]{3,}(\d{3}[A-Z])?$/.test(p));
  if (fin < 0) fin = partes.length - 1;
  if (fin < 2) return null;
  // «Especialidad · 20 de Chakra · ID»: sin nivel. «Nivel cero · Sin coste · ID»: sin tipo.
  const conNivel = partes.slice(0, fin).findIndex((p) => /^nivel\b/i.test(p));
  const n = conNivel >= 0 ? conNivel : fin >= 3 ? 1 : -1;
  const extra = partes.slice(fin + 1);
  const rasgo = extra.map((p) => /^arrojadiza(?:\s*\((.+)\))?$/i.exec(p)).find(Boolean);
  const requisito = extra.filter((p) => !/^arrojadiza\b/i.test(p)).join(" · ");
  return {
    naturaleza: n === 0 ? "" : partes[0]!,
    nivel: n < 0 ? "" : partes[n]!,
    coste: leerCosteTecnica(partes.slice(n < 0 ? 1 : n + 1, fin).join(" · ")),
    id: partes[fin]!,
    ...(rasgo ? { arrojadiza: rasgo[1] ?? (true as const) } : {}),
    ...(requisito ? { requisito } : {}),
  };
}

/** Lo que el motor necesita saber de los árboles del PJ. */
export interface ArbolPasivas {
  /** «Yang», «Clan Nara», «Taijutsu»… */
  nombre: string;
  /** Documento del árbol, si lo hay: «elemento-yang». */
  documento?: string;
  ramas: { nivel: number }[];
}

export const DESCUENTO_MAXIMO_YIN_YANG = 10;

/**
 * Jutsu base Yin (YIN101B) y Yang (YANG101B): con el árbol, las técnicas de esa
 * naturaleza cuestan 1 menos, más 1 por cada nivel de rama adquirido después de conseguirlo, hasta 10.
 */
export function descuentoYinYang(ramas: { nivel: number }[]): number {
  return Math.min(DESCUENTO_MAXIMO_YIN_YANG, 1 + nivelesDeArbol(ramas));
}

function arbolDe(arboles: ArbolPasivas[], naturaleza: "Yin" | "Yang"): ArbolPasivas | undefined {
  const doc = `elemento-${naturaleza.toLowerCase()}`;
  return arboles.find((a) => a.documento === doc || a.nombre.trim().toLowerCase() === naturaleza.toLowerCase());
}

/** Naturaleza Yin o Yang de una técnica («Yang», «Yin»), o null si no es ninguna. */
export function naturalezaYinYang(naturaleza: string): "Yin" | "Yang" | null {
  const n = naturaleza.trim().toLowerCase();
  return n === "yin" ? "Yin" : n === "yang" ? "Yang" : null;
}

export interface PasivaAplicada {
  /** «Yang (YANG101B)». */
  nombre: string;
  descuento: number;
}

export interface CosteCalculado {
  /** Chakra que se resta, ya con las pasivas. */
  chakra: number;
  /** Coste antes de las pasivas (técnica + extra). */
  sinPasivas: number;
  pasivas: PasivaAplicada[];
}

/** Especialidades «Sin coste indicado» que se lanzan: Kyōyū Kankaku con un Nara y un Akimichi (gigante.ts) Kage Shuriken, que cobra lo del primer lanzamiento (armas-turno.ts), el Kawarimi (defensas.ts), la presión de Kansetsu Dageki (maniobras.ts), Jihi y Ranhansha (liberarse.ts), la vasija y los Rinkaichū de los Aburame (vasija.ts, rinkaichu.ts). */
export const SE_LANZAN_GRATIS = ["YAMA303E", "BUKI202E", "DEFE101E", "TAIJ302E", "RESI103E", "RESI203E", KIKAICHU, TSUBO, RINKAICHU];

/**
 * Coste final de usar o mantener una técnica.
 * - `modo` «activar» cobra el coste de activación; «mantener», el de un turno.
 * - `extra`: Chakra añadido que la técnica indica aparte (mejoras, por clon…).
 * Las pasivas de Yin y Yang valen para técnicas «mantenidas o de activación
 * única», así que se aplican a los dos costes. Nunca baja de 0.
 */
export function costeConPasivas(
  datos: { naturaleza: string; coste: CosteTecnica },
  modo: "activar" | "mantener",
  arboles: ArbolPasivas[],
  extra = 0,
  /** Especialidad sin coste que sí se lanza (`SE_LANZAN_GRATIS`). */
  gratisPropia = false,
): CosteCalculado | { motivo: string } {
  // «55 de Chakra por turno» sin más: lanzarla ya es pagar el primer turno.
  // También si cada variante dice el suyo («15 de Chakra por turno (Kami) · 25 de Chakra por turno (Kami 3)»).
  const soloPorTurno = datos.coste.texto.split(" · ").every((x) => /^\d+ de chakra por turno( \([^()]+\))?$/i.test(x));
  const base = modo === "activar" && !soloPorTurno ? datos.coste.activacion : datos.coste.porTurno;
  // «10 de Chakra por Enjambre»: el coste lo pone cada unidad (unidades.ts), aquí 0.
  const porUnidad = modo === "activar" && costePorUnidad(datos.coste.texto) > 0;
  // «Sin coste» en un jutsu de árbol (Ataque Arrojadizo, Uso De Herramientas, Resistencia Física,
  // Entablar Taijutsu…): se lanza gratis y solo se pagan sus mejoras. En las especialidades, el motor
  // sigue preguntando: muchas son pasivas o cobran de otra forma.
  const gratis = modo === "activar" && /^sin coste/i.test(datos.coste.texto) && (gratisPropia || !/^(especialidad|pasiva)/i.test(datos.naturaleza));
  if (base === null && extra <= 0 && !porUnidad && !gratis) {
    return {
      motivo:
        modo === "mantener"
          ? `Esta técnica no tiene coste por turno (coste: «${datos.coste.texto}»).`
          : `Esta técnica no indica un coste fijo de Chakra (coste: «${datos.coste.texto}»). Si cuesta algo, pásalo en «extra».`,
    };
  }
  const sinPasivas = (base ?? 0) + Math.max(0, extra);
  const pasivas: PasivaAplicada[] = [];
  const yy = naturalezaYinYang(datos.naturaleza);
  const arbol = yy ? arbolDe(arboles, yy) : undefined;
  if (yy && arbol) {
    pasivas.push({ nombre: `${yy} (${yy.toUpperCase()}101B)`, descuento: descuentoYinYang(arbol.ramas) });
  }
  const descuento = pasivas.reduce((s, p) => s + p.descuento, 0);
  return { chakra: Math.max(0, sinPasivas - descuento), sinPasivas, pasivas };
}

// ---------------------------------------------------------------------------
// Efectos con números: «[MCCKx1] de Daño» → «4 de Daño» con los atributos del PJ
// ---------------------------------------------------------------------------

export type Atr = {
  FUE: number;
  DES: number;
  CCK: number;
  INT: number;
  /** En combate: lo que suman los estados a cada modificador (Gigante +1, Diminuto ±1; normas 14). */
  bonusM?: Partial<Record<"FUE" | "DES" | "CCK" | "INT", number>>;
};
const ATRIBUTO = "(M?)(FUE|DES|CCK|INT)";

function valorAtributo(m: string, nombre: "FUE" | "DES" | "CCK" | "INT", atr: Atr): number {
  const v = atr[nombre] as number;
  return m ? modificador(Math.max(0, Math.min(100, v))) + (atr.bonusM?.[nombre] ?? 0) : v; // normas 6.1
}

/**
 * Calcula una fórmula de las técnicas con los atributos del PJ (normas 6.1:
 * M = modificador). Formatos de los docs: «MCCKx1», «CCK/2», «CCKx1,5»,
 * «MINT-10», «10-MCCK», «MINT», «2». Devuelve null si no es una fórmula.
 * Se redondea hacia abajo.
 */
export function calcularFormula(formula: string, atr: Atr): number | null {
  const f = formula.replace(/\s+/g, "");
  if (/^[+-]?\d+$/.test(f)) return Number(f);
  let m = new RegExp(`^${ATRIBUTO}(?:([x*/+-])(\\d+(?:,\\d+)?))?$`).exec(f);
  if (m) {
    const a = valorAtributo(m[1]!, m[2] as "FUE" | "DES" | "CCK" | "INT", atr);
    const n = m[4] ? Number(m[4].replace(",", ".")) : null;
    if (n === null) return a;
    const r = m[3] === "/" ? a / n : m[3] === "+" ? a + n : m[3] === "-" ? a - n : a * n;
    return Math.floor(r);
  }
  // «MFUE+MDES», «MDES+MINT»: suma de dos (Agarre, Esquiva).
  m = new RegExp(`^${ATRIBUTO}\\+${ATRIBUTO}$`).exec(f);
  if (m) return valorAtributo(m[1]!, m[2] as "FUE" | "DES" | "CCK" | "INT", atr) + valorAtributo(m[3]!, m[4] as "FUE" | "DES" | "CCK" | "INT", atr);
  // «MFUE+2xMDES» (la Katana).
  const suma = /^([^+]+)\+(\d+)x([A-Z]+)$/.exec(f);
  if (suma) {
    const [a, b] = [calcularFormula(suma[1]!, atr), calcularFormula(`${suma[3]}x${suma[2]}`, atr)];
    return a === null || b === null ? null : a + b;
  }
  m = new RegExp(`^(\\d+)-${ATRIBUTO}$`).exec(f);
  if (m) return Number(m[1]) - valorAtributo(m[2]!, m[3] as "FUE" | "DES" | "CCK" | "INT", atr);
  return null;
}

/** Cambia cada fórmula entre corchetes de un efecto por su número: «[MCCKx1] de Daño» → «4 de Daño». */
export function calcularEfecto(efecto: string, atr: Atr): string {
  return efecto.replace(/\[([^\[\]]+)\]/g, (todo, dentro: string) => {
    const n = calcularFormula(dentro, atr);
    return n === null ? todo : String(n);
  });
}

// ---------------------------------------------------------------------------
// Usar una técnica: coste, nivel y efectos con números (normas 13.3)
// ---------------------------------------------------------------------------

/** Una mejora de la tabla de su rama: «[MCCKx1] Curación | 1 | 15 de Chakra | [MCCKx1] de Curación». */
export interface MejoraTecnica {
  indice: number;
  nombre: string;
  nivel: string;
  coste: string;
  efecto: string;
}

/** «Nivel cero», «CERO», «Nivel 2», «1» → número. */
export function numeroDeNivel(texto: string): number {
  const t = texto.trim().toLowerCase();
  if (/cero|^0$|nivel 0/.test(t)) return 0;
  const n = /(\d+)/.exec(t);
  return n ? Number(n[1]) : 0;
}

/** Normas 13.3: el nivel de un jutsu es como mucho 5. */
export const NIVEL_MAXIMO_JUTSU = 5;

export interface EfectoCalculado {
  valor: number | null;
  /** «de Curación», «de Daño»… */
  tipo: string;
}

/**
 * Trocea un efecto («[MCCKx1] de Resistencia - [+1] de Daño por Nivel del
 * Jutsu») y calcula cada parte con los atributos. «por Nivel del Jutsu» se
 * multiplica por el nivel con que se lanza.
 */
export function efectosDe(efecto: string, atr: Atr, nivel: number): EfectoCalculado[] {
  return conPatronesDeDaño(efectosSueltos(efecto, atr, nivel));
}

// «… - […]», «…, […]» (Golpe Rápido, Agarre), «… · 1 de …» y «… de Daño y [MDESx1] de …» (patrón 7: «y» con otra fórmula son dos efectos).
const SEPARADOR_EFECTOS = /\s+-\s+|,\s+(?=\[)|\s+·\s+(?=\[|\d|[−-]\d|[−-]\[)|\s+y\s+(?=\[)/;

/**
 * Patrón 6, variantes: una línea con dos o más formas que terminan con su nombre
 * entre paréntesis («[MDESx1] de Daño (Pequeño) - [MDESx2] de Daño (Mediano)»,
 * «… de Fuerza y Resistencia - … de Daño (Musoku Ryu) - … de Daño - … de Radio
 * (Ryūseigun)»). Cada nombre cierra su grupo: los efectos sin nombre que van
 * antes son de esa variante; los que quedan al final, de todas.
 */
export function variantesDe(efecto: string): string[] {
  efecto = eleccionComoVariante(modoComoVariante(efecto));
  const nombres = efecto
    .split(SEPARADOR_EFECTOS)
    .map((p) => /\(([^()]*)\)\s*$/.exec(p.trim())?.[1]?.trim())
    .filter((n): n is string => !!n && !ETIQUETA_CONDICION.test(claveTipo(n)));
  const unicas = [...new Map(nombres.map((n) => [claveTipo(n), n])).values()];
  return unicas.length >= 2 ? unicas : [];
}

/** «… en modo Sotoro - … en modo Santoro» (Inuzuka): cada modo es una variante, como «(Sotoro)». */
function modoComoVariante(efecto: string): string {
  const partes = efecto.split(SEPARADOR_EFECTOS);
  const modos = partes.filter((p) => /\s+en modo\s+[^()]+$/i.test(p.trim()));
  if (modos.length < 2) return efecto;
  return partes.map((p) => p.trim().replace(/\s+en modo\s+([^()]+)$/i, " ($1)")).join(" - ");
}

const A_ELEGIR = [
  /^(\[[^\[\]]+\] de Reducción de) (Fuerza|Destreza|Velocidad) o (Fuerza|Destreza|Velocidad)()$/i,
  /^(\[[^\[\]]+\] de) (Sangrado|Lesión) o (Sangrado|Lesión)( en ataques cuerpo a cuerpo| al atacante cuerpo a cuerpo|)$/i,
];
const aElegir = (p: string) => A_ELEGIR.map((re) => re.exec(p)).find((m) => m) ?? null;

/**
 * «[X] de Reducción de Fuerza o Destreza» (Yamanaka) y «[X] de Sangrado o Lesión»
 * (Yang): se elige uno, y cada uno es una variante con su nombre, «(Fuerza)» y
 * «(Destreza)». Van delante para que los demás efectos de la línea sigan siendo de todas.
 */
function eleccionComoVariante(efecto: string): string {
  const partes = efecto.split(SEPARADOR_EFECTOS).map((p) => p.trim());
  const i = partes.findIndex((p) => aElegir(p));
  if (i < 0) return efecto;
  const [, base, a, b, resto] = aElegir(partes[i]!)!;
  return [`${base} ${a}${resto} (${a})`, `${base} ${b}${resto} (${b})`, ...partes.filter((_, k) => k !== i)].join(" - ");
}

/** El efecto de una sola variante, sin su nombre; con un nombre que no está, el motivo. */
export function efectoDeVariante(efecto: string, variante: string): string | { motivo: string } {
  efecto = eleccionComoVariante(modoComoVariante(efecto));
  const variantes = variantesDe(efecto);
  if (!variantes.length) return efecto;
  const elegida = variantes.find((v) => claveTipo(v) === claveTipo(variante));
  if (!elegida) return { motivo: `Esa técnica tiene estas variantes: ${variantes.join(", ")}. Pasa una en «variante».` };
  const grupos: { nombre: string | null; partes: string[] }[] = [];
  let actual: string[] = [];
  for (const p of efecto.split(SEPARADOR_EFECTOS).map((x) => x.trim()).filter(Boolean)) {
    const m = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(p);
    if (m && variantes.some((v) => claveTipo(v) === claveTipo(m[2]!))) {
      grupos.push({ nombre: m[2]!, partes: [...actual, m[1]!.trim()] });
      actual = [];
    } else actual.push(p);
  }
  const comunes = actual;
  const suyas = grupos.filter((g) => claveTipo(g.nombre!) === claveTipo(elegida)).flatMap((g) => g.partes);
  return [...suyas, ...comunes].join(" - ");
}

/**
 * Coste de una variante (Jigokuzuki, YOTS303E; Ivan, 20-12-2026: «cada dedo tiene unos
 * efectos concretos»): «120 de Chakra (Busō Kaijo)» es de la variante que nombra, y una
 * lista «60 / 75 / 95 / 115 de Chakra» se reparte, en orden, entre las variantes que no
 * tienen coste propio. Sin coste para esa variante, null (se cobra el de la técnica).
 */
export function costeDeVariante(texto: string, variantes: string[], elegida: string): number | null {
  const propias = [...texto.matchAll(/(\d+)\s+de\s+chakra\s*\(([^()]+)\)/gi)];
  const suya = propias.find((m) => claveTipo(m[2]!) === claveTipo(elegida));
  if (suya) return Number(suya[1]);
  const resto = variantes.filter((v) => !propias.some((m) => claveTipo(m[2]!) === claveTipo(v)));
  const i = resto.findIndex((v) => claveTipo(v) === claveTipo(elegida));
  for (const m of texto.matchAll(/((?:\d+\s*\/\s*)+\d+)\s+de\s+chakra/gi)) {
    const valores = m[1]!.split("/").map((x) => Number(x.trim()));
    if (i >= 0 && valores.length === resto.length) return valores[i]!;
  }
  return null;
}

/**
 * La variante tiene su propio coste («100 de Chakra (Kuroyuketsu)»): entonces no hereda
 * el mantenimiento de otra («25 de Chakra por Turno (Chi No Meiyaku)»), salvo que el suyo lo diga.
 */
export function porTurnoDeVariante(texto: string, elegida: string, porTurno: number | null): number | null {
  const propia = [...texto.matchAll(/(\d+)\s+de\s+chakra(\s+por\s+turno)?\s*\(([^()]+)\)/gi)].filter((m) => claveTipo(m[3]!) === claveTipo(elegida));
  if (!propia.length) return porTurno;
  const suyo = propia.find((m) => m[2]);
  return suyo ? Number(suyo[1]) : null;
}

function efectosSueltos(efecto: string, atr: Atr, nivel: number): EfectoCalculado[] {
  return efecto
    .split(SEPARADOR_EFECTOS) // «… - […]», «…, […]» (Golpe Rápido, Agarre) y «… · 1 de …»
    .map((p) => p.trim())
    .filter(Boolean)
    .flatMap((p) => {
      // «1 de Reducción de Velocidad»: un número suelto también es un valor.
      const suelto = /^(\d+)\s+(de\s.*)$/.exec(p);
      if (suelto) return compuesto({ valor: Number(suelto[1]), tipo: suelto[2]!.trim() });
      // «Lesión grave» sin número: es una Lesión crítica (normas 14).
      if (/^lesi(?:ó|o)n grave$/i.test(p)) return [{ valor: 23, tipo: "de Lesión" }];
      // Pactos (Ivan, 22-12-2026): «−[X] de Velocidad (N turnos)» es su Reducción; «+[X] de …», ese bono.
      // «+[X] de Daño» a secas en una técnica se deja: en las de NPC dice a qué suma en su texto.
      const menos = /^[−-](\[[^\[\]]+\]) de (Fuerza|Destreza|Velocidad|Sigilo)(?: (\d+) turnos?)?$/i.exec(p);
      if (menos) p = `${menos[1]} de Reducción de ${menos[2]}${menos[3] ? ` (${menos[3]} turnos)` : ""}`;
      else if (/^\+\[/.test(p) && !/^\+\[[^\[\]]+\] de daño$/i.test(p)) p = p.slice(1);
      // «+5 al CCK del usuario para la comparación» (Presa firme, Presa fuerte): lo que suma a quien retiene.
      const presa = /^\+(\d+) (al CCK del usuario para la comparaci[oó]n)$/i.exec(p);
      if (presa) return [{ valor: Number(presa[1]), tipo: presa[2]! }];
      const m = /^\[([^\[\]]+)\]\s*(.*)$/.exec(p);
      if (!m) return [{ valor: null, tipo: calcularEfecto(p, atr) }];
      let valor = calcularFormula(m[1]!, atr);
      let tipo = m[2]!.trim();
      if (valor !== null && /\s+por\s+nivel\s+del\s+jutsu$/i.test(tipo)) {
        valor *= nivel;
        tipo = tipo.replace(/\s+por\s+nivel\s+del\s+jutsu$/i, "");
      }
      return valor === null ? [{ valor: null, tipo: p }] : compuesto({ valor, tipo: calcularEfecto(tipo, atr) });
    });
}

/**
 * «[X] de Daño y Lesión Grave», «de Daño y Sangrado», «de Daño y Empuje»: X de
 * Daño y, además, el efecto (normas 14: la Lesión grave es una Lesión crítica).
 * Patrón «Daño y N de efecto»: «de Daño y 1 de Sangrado» → X de Daño y 1 de Sangrado.
 */
function compuesto(e: EfectoCalculado): EfectoCalculado[] {
  const t = e.tipo.trim();
  const n = /^de da(?:ñ|n)o y (\d+) (de [^()+]+)$/i.exec(t);
  if (n && e.valor !== null && !/\b(por|o|si|con|contra|a|al)\b/i.test(n[2]!.replace(/^de\s+/i, ""))) return [{ valor: e.valor, tipo: "de Daño" }, { valor: Number(n[1]), tipo: n[2]!.trim() }];
  // «[X] de Velocidad y Sangrado», «de Velocidad y Empuje»: X a los dos (Inuzuka, Hoshigaki).
  const v = /^de velocidad y (sangrado|empuje)$/i.exec(t);
  if (v && e.valor !== null) return [{ valor: e.valor, tipo: "de Velocidad" }, { valor: e.valor, tipo: `de ${v[1]!.charAt(0).toUpperCase()}${v[1]!.slice(1).toLowerCase()}` }];
  // «de Daño e Inmovilización de 2 segundos» (Chidori Senbon): el daño va al motor; los segundos los narra Claude.
  const i = /^de da(?:ñ|n)o e (inmovilizaci(?:ó|o)n de \d+ segundos)$/i.exec(t);
  if (i && e.valor !== null) return [{ valor: e.valor, tipo: "de Daño" }, { valor: null, tipo: i[1]! }];
  const m = /^de da(?:ñ|n)o y (lesi(?:ó|o)n grave|lesi(?:ó|o)n|sangrado|empuje)$/i.exec(t);
  if (!m || e.valor === null) return [e];
  const otro = m[1]!.toLowerCase();
  const segundo: EfectoCalculado = /grave/.test(otro)
    ? { valor: Math.max(23, e.valor), tipo: "de Lesión" }
    : { valor: e.valor, tipo: `de ${otro.charAt(0).toUpperCase()}${otro.slice(1)}` };
  return [{ valor: e.valor, tipo: "de Daño" }, segundo];
}

/**
 * Patrones de daño escrito de otra forma (petición de Ivan, 13-12-2026: «ve
 * creando patrones según lo que encuentres»). Cada uno dice cómo se lee; antes
 * de crear uno nuevo, mirar si encaja en alguno de estos. Lo que depende de una
 * condición (contra armas, al chocar, en un modo, «o») no entra: lo narra Claude.
 *
 * 1. Etiqueta: «de Daño (Punzada)», «de Daño y Lesión grave (Genshi No Ikari)».
 *    El paréntesis solo nombra la forma del golpe; se quita. Solo si es el único
 *    daño de la línea (con dos, «(Cerca)» y «(Lejos)», son alternativas) y no hay
 *    otra etiqueta distinta en la línea (serían variantes de la técnica).
 * 2. Repartido: «de Daño repartido entre las esferas». Es el daño total; si se
 *    reparte entre varios blancos, «cantidad» lo divide (unidades.ts) y Claude
 *    llama a resolver_ataque con cada blanco. «Por Enjambre / Clon / Senbon»
 *    se multiplica por las que se mandan (unidades.ts).
 *    «de Daño total» (Shinkūgyoku) es lo mismo.
 * 3. Dónde: «de Daño en área», «de Daño en el impacto»: es daño sin más.
 * 4. Por golpe: «de Daño (por golpe)», «(por mano)», «(por serie)»: el daño de cada
 *    golpe; Claude llama a resolver_ataque con cada uno.
 * 5. Daño y otro efecto: «de Daño y 1 de Sangrado» se separa en los dos (compuesto).
 * 6. Variantes: varias formas con su nombre en una línea; Claude dice cuál usa
 *    (variantesDe y efectoDeVariante, más arriba). También «Reducción de Fuerza o
 *    Destreza» (en la técnica y en sus mejoras) y «Sangrado o Lesión»: se elige uno.
 * 7. «… de Daño y [MDESx1] de Inmovilización»: «y» seguido de otra fórmula separa
 *    dos efectos (SEPARADOR_EFECTOS).
 * 8 a 12. Daño con condición (al chocar, contra defensas, contra heridos) y bonos
 *    de Daño a otras técnicas (propios, de aliados, del campo, de la ficha), contraataques (13) y lo que vale «con» una técnica activa
 *    (14): en combate.ts (DAÑO_SI, BONOS, CONTRAATAQUES, aplicarModos), porque
 *    dependen de lo que pasa en el combate. Armas y herramientas: armas.ts.
 */
const ETIQUETA_CONDICION = /\b(si|con|contra|por(?! (golpe|mano|serie)\b)|o|al|x\d|choca|choque|contraataque|atrapado|modo|turnos?|sin)\b/;

function patronDeDaño(tipo: string): string | null {
  const t = claveTipo(tipo);
  if (!/^dano\b/.test(t) || /^dano por turno\b/.test(t)) return null;
  const etiqueta = /^(.*?)\s*\(([^()]*)\)$/.exec(tipo.trim());
  if (etiqueta) {
    if (ETIQUETA_CONDICION.test(claveTipo(etiqueta[2]!))) return null;
    const base = etiqueta[1]!.trim();
    if (patronDeDaño(base)) return patronDeDaño(base);
    return /^de da(?:ñ|n)o$/i.test(base) || compuesto({ valor: 1, tipo: base }).length > 1 ? base : null;
  }
  if (/^dano repartido entre (los|las) \S+$/.test(t)) return "de Daño";
  if (t === "dano total") return "de Daño";
  if (/^dano en (area|el impacto)$/.test(t)) return "de Daño";
  return null;
}

function conPatronesDeDaño(efectos: EfectoCalculado[]): EfectoCalculado[] {
  // «de Chakra Drenado repartido entre las Abejas»: el total, como el daño repartido (patrón 2).
  efectos = efectos.map((e) => (/^de chakra drenado repartido entre /i.test(e.tipo) ? { ...e, tipo: "de Chakra Drenado" } : e));
  const candidatos = efectos.filter((e) => e.valor !== null && patronDeDaño(e.tipo) !== null);
  const otrosDaños = efectos.filter((e) => e.valor !== null && /^dano\b/.test(claveTipo(e.tipo)) && !/^dano por turno\b/.test(claveTipo(e.tipo)));
  if (candidatos.length !== 1 || otrosDaños.length !== 1) return efectos;
  // Dos etiquetas distintas en la línea («(Tsuyoi Doku)» y «(Shinkei Doku)») son variantes: las elige Claude.
  const etiquetas = new Set(efectos.flatMap((e) => /\(([^()]*)\)\s*$/.exec(e.tipo)?.[1]?.toLowerCase() ?? []));
  if (etiquetas.size > 1) return efectos;
  return efectos.flatMap((e) => (e === candidatos[0] ? compuesto({ valor: e.valor, tipo: patronDeDaño(e.tipo)! }) : [e]));
}

const claveTipo = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/^de\s+/, "")
    .trim();

/** Suma los efectos del mismo tipo (la técnica y sus mejoras). */
/**
 * Patrón 16: «Daño o Resistencia», «Daño/Resistencia», «Resistencia/Daño» (mejoras de
 * los Senju, los Akimichi, los Sarutobi…): si la técnica hace Daño, suma al Daño; si
 * crea o defiende (tiene Resistencia), a la Resistencia. Si no tiene ninguno de los dos,
 * se deja como está y Claude lo aplica. «Daño y Resistencia»: a los dos.
 */
export function dañoOResistencia(efectos: EfectoCalculado[]): EfectoCalculado[] {
  const o = /^(dano( o |\/)resistencia|resistencia\/dano)$/;
  const y = /^dano y resistencia$/;
  const hay = (re: RegExp) => efectos.some((e) => e.valor !== null && re.test(claveTipo(e.tipo)));
  const daño = hay(/^dano$/);
  const resistencia = hay(/^resistencia$/);
  if (!efectos.some((e) => e.valor !== null && (o.test(claveTipo(e.tipo)) || y.test(claveTipo(e.tipo))))) return efectos;
  return sumarEfectos([
    efectos.flatMap((e) => {
      const k = claveTipo(e.tipo);
      if (e.valor === null) return [e];
      if (y.test(k)) return [{ valor: e.valor, tipo: "de Daño" }, { valor: e.valor, tipo: "de Resistencia" }];
      if (o.test(k) && (daño || resistencia)) return [{ valor: e.valor, tipo: daño ? "de Daño" : "de Resistencia" }];
      return [e];
    }),
  ]);
}

export function sumarEfectos(listas: EfectoCalculado[][]): EfectoCalculado[] {
  const res: EfectoCalculado[] = [];
  for (const e of listas.flat()) {
    const igual = e.valor !== null ? res.find((r) => r.valor !== null && claveTipo(r.tipo) === claveTipo(e.tipo)) : undefined;
    if (igual) igual.valor! += e.valor!;
    else res.push({ ...e });
  }
  return res;
}

export const textoEfecto = (e: EfectoCalculado) => (e.valor === null ? e.tipo : `${e.valor} ${e.tipo}`);

/**
 * Normas 12 y jutsu base de cada elemento: todo jutsu Katon aplica Quemadura
 * ([MCCKx1] de Lesión), Fūton Ráfaga ([MCCKx1] de Sangrado), Raiton Electro
 * ([MCCKx1] de Parálisis, 1 turno) y Suiton Presión ([MCCKx1] de Empuje) al
 * impactar, con el Control de Chakra de quien lo lanza. Si la técnica ya lo
 * trae, no se repite. El Rocoso del Doton, en `conRocoso`.
 */
const MACRO_ELEMENTAL: Record<string, { tipo: string; clave: RegExp }> = {
  katon: { tipo: "de Lesión por Quemadura", clave: /quemadura/i },
  fuuton: { tipo: "de Sangrado por Ráfaga", clave: /r(á|a)faga/i },
  raiton: { tipo: "de Parálisis por Electro", clave: /electro/i },
  suiton: { tipo: "de Empuje por Presión", clave: /presi(ó|o)n|empuje/i },
};

export function naturalezaElemental(naturaleza: string): string {
  const n = naturaleza.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return n === "futon" ? "fuuton" : n;
}

export function efectoElemental(naturaleza: string, efectos: EfectoCalculado[], atr: Atr): EfectoCalculado[] {
  const m = MACRO_ELEMENTAL[naturalezaElemental(naturaleza)];
  if (!m || efectos.some((e) => m.clave.test(e.tipo))) return [];
  const valor = calcularFormula("MCCKx1", atr);
  return valor && valor > 0 ? [{ valor, tipo: m.tipo }] : [];
}

/**
 * Rocoso (jutsu base del Doton, 23-12-2026): todo jutsu Doton que tiene Resistencia la mejora
 * en [CCK/2] de quien lo lanza. Lo que levanta se queda en el campo (combate/terreno.ts).
 */
export function conRocoso(naturaleza: string, efectos: EfectoCalculado[], atr: Atr): EfectoCalculado[] {
  if (naturalezaElemental(naturaleza) !== "doton" || !efectos.some((e) => e.valor !== null && /^de resistencia$/i.test(e.tipo.trim()))) return efectos;
  const valor = calcularFormula("CCK/2", atr);
  return valor && valor > 0 ? sumarEfectos([efectos, [{ valor, tipo: "de Resistencia" }]]) : efectos;
}

export interface UsoTecnica {
  /** Chakra que se cobra, ya con las pasivas. */
  chakra: number;
  sinPasivas: number;
  pasivas: PasivaAplicada[];
  /** Nivel del jutsu: el suyo más el de las mejoras aplicadas (normas 13.3). */
  nivel: number;
  efectos: EfectoCalculado[];
}

/** «Las mejoras de Velocidad no suben el nivel de jutsu esquivable ni gastan potencial» (Esquiva, DEFE001R). */
const subeNivel = (id: string | undefined, m: MejoraTecnica) => id !== "DEFE001R" || !/de velocidad/i.test(m.efecto);

/**
 * Usar una técnica con las mejoras que el usuario aplica esta vez (normas 13.3:
 * él decide el nivel; a más mejoras, más Chakra). Al activar se paga la técnica
 * más cada mejora; al mantener, solo su coste por turno. Los efectos salen con
 * los números del usuario, sumando los del mismo tipo.
 */
export function usoDeTecnica(
  tecnica: { datos: DatosTecnica; efecto: string; tecnica?: { id: string }; variante?: string },
  mejoras: MejoraTecnica[],
  modo: "activar" | "mantener",
  atr: Atr,
  arboles: ArbolPasivas[] = [],
  extra = 0,
  /** Normas 10: nivel máximo de técnica según el nivel del usuario (nivelMaxTecnica). */
  tope = NIVEL_MAXIMO_JUTSU,
): UsoTecnica | { motivo: string } {
  const nivel = numeroDeNivel(tecnica.datos.nivel) + mejoras.reduce((s, m) => s + (subeNivel(tecnica.tecnica?.id, m) ? numeroDeNivel(m.nivel) : 0), 0);
  if (nivel > NIVEL_MAXIMO_JUTSU) {
    return { motivo: `Con esas mejoras el jutsu sería de nivel ${nivel}; el máximo es ${NIVEL_MAXIMO_JUTSU} (normas 13.3).` };
  }
  if (nivel > tope) {
    return { motivo: `Con esas mejoras el jutsu sería de nivel ${nivel}; a su nivel el máximo es ${tope} (normas 10).` };
  }
  const costeMejoras = modo === "activar" ? mejoras.reduce((s, m) => s + (leerCosteTecnica(m.coste).activacion ?? 0), 0) : 0;
  const coste = costeConPasivas(tecnica.datos, modo, arboles, Math.max(0, extra) + costeMejoras, SE_LANZAN_GRATIS.includes(tecnica.tecnica?.id ?? ""));
  if ("motivo" in coste) return coste;
  const id = tecnica.tecnica?.id;
  // Tsume (INTO002R): su «+[X] de Daño» también es un bono (lecturas.ts).
  const base = id === "INTO002R" ? tecnica.efecto.replace(/^\+(?=\[)/, "") : aumentoAlVolar(id, tecnica.efecto);
  // En una mejora, «+[X] de Daño» suma a la técnica.
  const suman = mejoras.map((m) => efectosDe(aumentoAlVolar(id, m.efecto).trim().replace(/^\+(?=\[)/, ""), atr, nivel));
  const deBase = efectosDe(base, atr, nivel);
  const sumados = sumarEfectos([deBase, ...suman].map((x) => lecturaDe(id, x)));
  // El Rango y el Radio que solo dice su texto (alcances.ts).
  const propios = dañoOResistencia(conAlcance(id, tecnica.variante, deBase, sumados, (f) => calcularFormula(f, atr)));
  const efectos = [...conRocoso(tecnica.datos.naturaleza, propios, atr), ...efectoElemental(tecnica.datos.naturaleza, propios, atr)];
  const veces = vecesBubun(id, tecnica.variante);
  const total = veces > 1 ? { ...coste, chakra: coste.chakra * veces, sinPasivas: coste.sinPasivas * veces } : coste;
  return { ...total, nivel, efectos: efectosDeBubun(id, tecnica.variante, efectos) };
}
