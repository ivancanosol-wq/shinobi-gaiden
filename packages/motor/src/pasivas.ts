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
import { modificador } from "./atributos.js";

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
}

export function leerDatosTecnica(parentesis: string): DatosTecnica | null {
  const partes = parentesis.split("·").map((p) => p.trim());
  if (partes.length < 4) return null;
  return {
    naturaleza: partes[0]!,
    nivel: partes[1]!,
    coste: leerCosteTecnica(partes.slice(2, -1).join(" · ")),
    id: partes[partes.length - 1]!,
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
 * naturaleza cuestan 1 menos, más 1 por cada nivel de rama del árbol, hasta 10.
 */
export function descuentoYinYang(ramas: { nivel: number }[]): number {
  const niveles = ramas.reduce((s, r) => s + Math.max(0, r.nivel), 0);
  return Math.min(DESCUENTO_MAXIMO_YIN_YANG, 1 + niveles);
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
): CosteCalculado | { motivo: string } {
  const base = modo === "activar" ? datos.coste.activacion : datos.coste.porTurno;
  if (base === null && extra <= 0) {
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

type Atr = { FUE: number; DES: number; CCK: number; INT: number };
const ATRIBUTO = "(M?)(FUE|DES|CCK|INT)";

function valorAtributo(m: string, nombre: keyof Atr, atr: Atr): number {
  const v = atr[nombre];
  return m ? modificador(Math.max(0, v)) : v; // normas 6.1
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
    const a = valorAtributo(m[1]!, m[2] as keyof Atr, atr);
    const n = m[4] ? Number(m[4].replace(",", ".")) : null;
    if (n === null) return a;
    const r = m[3] === "/" ? a / n : m[3] === "+" ? a + n : m[3] === "-" ? a - n : a * n;
    return Math.floor(r);
  }
  m = new RegExp(`^(\\d+)-${ATRIBUTO}$`).exec(f);
  if (m) return Number(m[1]) - valorAtributo(m[2]!, m[3] as keyof Atr, atr);
  return null;
}

/** Cambia cada fórmula entre corchetes de un efecto por su número: «[MCCKx1] de Daño» → «4 de Daño». */
export function calcularEfecto(efecto: string, atr: Atr): string {
  return efecto.replace(/\[([^\[\]]+)\]/g, (todo, dentro: string) => {
    const n = calcularFormula(dentro, atr);
    return n === null ? todo : String(n);
  });
}
