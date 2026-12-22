/**
 * Técnicas de aldea y generales (normas 10.2 y 10.3; tecnicas-aldeas.md y
 * tecnicas-generales.md): van sueltas, sin árbol ni mejoras de rama. Cada una
 * tiene una tabla de niveles (1 a 5) con su coste y su efecto, y variantes que
 * se eligen al aprender el nivel indicado y sustituyen el efecto base, al coste
 * del nivel con que se lanza.
 */
import { conAlcance } from "./alcances.js";
import {
  calcularFormula,
  efectoElemental,
  costeConPasivas,
  efectosDe,
  leerCosteTecnica,
  sumarEfectos,
  type ArbolPasivas,
  type Atr,
  type CosteTecnica,
  type EfectoCalculado,
  type PasivaAplicada,
} from "./pasivas.js";

export interface NivelSuelta {
  nivel: number;
  coste: CosteTecnica;
  efecto: string;
}

export interface VarianteSuelta {
  nombre: string;
  /** Nivel desde el que se puede elegir. */
  desde: number;
  efecto: string;
}

export interface TecnicaSueltaDoc {
  id: string;
  nombre: string;
  /** «Yin» o «Yang». */
  naturaleza: string;
  /** «Ninjutsu», «Genjutsu», «Taijutsu»… */
  tipo: string;
  nivelMaximo: number;
  niveles: NivelSuelta[];
  variantes: VarianteSuelta[];
  /** Rasgo «Arrojadiza» en su cabecera: en todos los niveles. Si no, lo lleva el texto del nivel o de la variante. */
  arrojadiza?: boolean;
}

const ARROJADIZA = /\barrojadiza\b/i;

/** Lee una técnica suelta del texto de su sección («- **Rasengan** (Yang · Ninjutsu · Nivel máximo 5 · KONNIN)»). */
export function leerTecnicaSuelta(texto: string): TecnicaSueltaDoc | null {
  const cab = /^-\s+\*\*(.+?)\*\*\s*\(([^)]*)\)/m.exec(texto);
  if (!cab) return null;
  const partes = cab[2]!.split("·").map((p) => p.trim());
  const id = partes.find((p) => /^[A-Z]{4,8}$/.test(p));
  if (!id) return null;
  const nivelMaximo = Number(/Nivel máximo (\d)/i.exec(cab[2]!)?.[1]) || 5;
  const niveles: NivelSuelta[] = [];
  for (const l of texto.split(/\r?\n/)) {
    const m = /^\s*\|\s*(\d)\s*\|\s*([^|]+?)\s*\|\s*(.+?)\s*\|\s*$/.exec(l);
    if (m) niveles.push({ nivel: Number(m[1]), coste: leerCosteTecnica(m[2]!), efecto: m[3]! });
  }
  const variantes: VarianteSuelta[] = [];
  for (const l of texto.split(/\r?\n/)) {
    const m = /^\s*-\s+\*\*(.+?)\*\*\s*\(desde nivel (\d)\):\s*(.+)$/i.exec(l);
    if (m) variantes.push({ nombre: m[1]!.trim(), desde: Number(m[2]), efecto: m[3]!.trim() });
  }
  return { id, nombre: cab[1]!.trim(), naturaleza: partes[0] ?? "", tipo: partes[1] ?? "", nivelMaximo, niveles, variantes, ...(partes.some((p) => ARROJADIZA.test(p)) ? { arrojadiza: true } : {}) };
}

/** Efectos de una frase de la tabla («[CCK/2] de Daño; lanza al objetivo 10 m»), con los números del usuario. */
export function efectosSuelta(efecto: string, atr: Atr, nivel: number): EfectoCalculado[] {
  return sumarEfectos(
    efecto
      .split(/;\s*/)
      .map((p) => p.trim().replace(/\.$/, ""))
      .filter(Boolean)
      .map((p) => {
        // «Onda de agua en cono de 60°: [CCK/2] de Daño»: lo de delante describe; el efecto va detrás de los dos puntos.
        const m = /^([^[\]]+):\s+(\[.+)$/.exec(p);
        return m ? [...efectosDe(m[2]!, atr, nivel), { valor: null, tipo: m[1]! }] : efectosDe(p, atr, nivel);
      }),
  );
}

/** Con qué nombre busca su alcance una técnica suelta (alcances.ts): su variante o su nivel. */
export const formaDeSuelta = (variante: string | null | undefined, nivel: number): string => variante ?? `nivel ${nivel}`;

/** «6 balas…: [CCK/2] de Daño total» (Shinkūgyoku): es el daño de todas; entre varios blancos se divide (patrón 2). */
export const esDañoTotal = (t: TecnicaSueltaDoc, nivel: number, variante: string | null): boolean =>
  /\] de Daño total\b/i.test((variante ? t.variantes.find((v) => v.nombre === variante)?.efecto : t.niveles.find((n) => n.nivel === nivel)?.efecto) ?? "");

export interface UsoSuelta {
  chakra: number;
  sinPasivas: number;
  pasivas: PasivaAplicada[];
  nivel: number;
  efectos: EfectoCalculado[];
  /** Coste por turno si se mantiene (la variante puede traer el suyo). */
  porTurno: number | null;
  variante: string | null;
  /** Lanza proyectiles físicos: las barreras contra armas lo paran como un arma arrojada. */
  arrojadiza?: boolean;
}

/**
 * Usar una técnica suelta (normas 10.2 y 10.3): el usuario la lanza al nivel
 * que quiera hasta el que tiene, sin pasar del tope por su nivel (normas 10).
 * Con una variante elegida, su efecto sustituye al del nivel, al mismo coste.
 * Las pasivas de Yin y Yang descuentan como en el resto de técnicas.
 */
export function usoTecnicaSuelta(
  t: TecnicaSueltaDoc,
  pedido: { nivel: number; variante?: string | null },
  tiene: { nivel: number; variantes?: string[] } | null,
  atr: Atr,
  arboles: ArbolPasivas[] = [],
  tope = 5,
): UsoSuelta | { motivo: string } {
  const nivel = pedido.nivel;
  if (!Number.isInteger(nivel) || nivel < 1 || nivel > t.nivelMaximo) return { motivo: `«${t.nombre}» va del nivel 1 al ${t.nivelMaximo}.` };
  if (tiene && nivel > tiene.nivel) return { motivo: `Tiene «${t.nombre}» a nivel ${tiene.nivel}: no puede lanzarla a nivel ${nivel} (normas 10.2).` };
  if (nivel > tope) return { motivo: `A su nivel una técnica llega como mucho a nivel ${tope} (normas 10).` };
  const fila = t.niveles.find((n) => n.nivel === nivel);
  if (!fila) return { motivo: `No encuentro el nivel ${nivel} de «${t.nombre}» en los documentos.` };
  let efecto = fila.efecto;
  let porTurno = fila.coste.porTurno;
  let variante: string | null = null;
  if (pedido.variante) {
    const v = t.variantes.find((x) => x.nombre.toLowerCase() === pedido.variante!.toLowerCase());
    if (!v) return { motivo: `«${t.nombre}» no tiene la variante «${pedido.variante}». Tiene: ${t.variantes.map((x) => x.nombre).join(', ') || 'ninguna'}.` };
    if (tiene && !(tiene.variantes ?? []).some((x) => x.toLowerCase() === v.nombre.toLowerCase())) {
      return { motivo: `No ha aprendido la variante «${v.nombre}» (se elige al aprender el nivel ${v.desde}).` };
    }
    if (nivel < v.desde) return { motivo: `La variante «${v.nombre}» es desde nivel ${v.desde}.` };
    efecto = v.efecto;
    variante = v.nombre;
    const pt = /\((\d+) de Chakra por turno\)/i.exec(v.efecto);
    if (pt) porTurno = Number(pt[1]);
  }
  const coste = costeConPasivas({ naturaleza: t.naturaleza, coste: fila.coste }, "activar", arboles);
  if ("motivo" in coste) return coste;
  const deTabla = efectosSuelta(efecto, atr, nivel);
  const propios = conAlcance(t.id, formaDeSuelta(variante, nivel), deTabla, deTabla, (f) => calcularFormula(f, atr));
  // Normas 12: el macro-efecto de su elemento, como cualquier jutsu de esa naturaleza.
  return { ...coste, nivel, efectos: [...propios, ...efectoElemental(t.naturaleza, propios, atr)], porTurno, variante, ...(t.arrojadiza || ARROJADIZA.test(efecto) ? { arrojadiza: true } : {}) };
}
