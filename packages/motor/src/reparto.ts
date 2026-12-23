/**
 * Reparto de lo ganado al subir de nivel: puntos de atributo, punto de cuerpo,
 * nivel de rama gratis (con sus 2 mejoras y su especialidad; Ivan, 23-12-2026) y
 * mejora suelta (Ivan, 8-12-2026).
 * Referencia: normas-juego-shinobi.md, secciones 6.2, 8.1 y 10.
 *
 * Se puede repartir solo una parte y dejar el resto para más tarde (app.md 4:
 * «Se puede entrar con puntos o ramas sin repartir»).
 */
import { especialidadesDeNivel, mejorasAlSubirRama, mejorasQueCaben, MEJORAS_MAX_POR_RAMA, NIVEL_MAX_RAMA } from "./arboles.js";
import { CUERPO_MAX_BASE, type Atributos, type Cuerpo } from "./atributos.js";

export interface Pendientes {
  atributo: number;
  cuerpo: number;
  ramaGratis: number;
  /** Mejoras sueltas por repartir: 1 por nivel subido (Ivan, 8-12-2026). */
  mejoraSuelta?: number;
}

export interface RamaEstado {
  rama: number;
  nivel: number;
  /** Posición (0 a 5) de las mejoras ya elegidas en la tabla de la rama. */
  mejoras: number[];
}

export interface ArbolEstado {
  ramas: RamaEstado[];
  especialidades: string[];
}

export interface PedidoNivelRama {
  rama: number;
  /** Las 2 mejoras nuevas (posición en la tabla de la rama). */
  mejoras: number[];
  /** Cuántas mejoras tiene la tabla de esa rama (normalmente 6). */
  mejorasEnTabla: number;
  /** La especialidad del nivel nuevo, de las de esa rama (`especialidadesEnRama`). */
  especialidad?: string | null;
  especialidadesEnRama: string[];
}

export interface PedidoReparto {
  atributos?: Partial<Atributos>;
  /** Puntos que se suman al cuerpo base (sin las mejoras de rango). */
  cuerpo?: Partial<Cuerpo>;
  nivelRama?: { arbol: ArbolEstado; pedido: PedidoNivelRama };
  /**
   * Una mejora suelta en una rama que ya tiene. Si es del mismo árbol que el
   * nivel de rama, pasa el mismo objeto `arbol` y se aplica después de él.
   */
  mejoraSuelta?: { arbol: ArbolEstado; rama: number; mejora: number; mejorasEnTabla: number };
}

export interface ResultadoReparto {
  problemas: string[];
  atributos: Atributos;
  cuerpo: Cuerpo;
  pendientes: Pendientes;
  /** El árbol con la rama subida (y la mejora suelta, si es del mismo árbol). */
  arbol?: ArbolEstado;
  /** El árbol con la mejora suelta, si es otro árbol. */
  arbolMejora?: ArbolEstado;
}

const CLAVES_ATR: (keyof Atributos)[] = ["FUE", "DES", "CCK", "INT"];
const CLAVES_CUERPO: (keyof Cuerpo)[] = ["salud", "velocidad", "tenketsu", "sigilo"];
const NOMBRE_CUERPO: Record<keyof Cuerpo, string> = {
  salud: "Salud",
  velocidad: "Velocidad",
  tenketsu: "Tenketsu",
  sigilo: "Sigilo",
};

function suma(o: Record<string, number | undefined> | undefined): number {
  return Object.values(o ?? {}).reduce<number>((s, v) => s + (v ?? 0), 0);
}

function esCantidad(v: unknown): boolean {
  return v === undefined || (typeof v === "number" && Number.isInteger(v) && v >= 0);
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

/** Especialidades de una rama que el PJ aún no tiene. `deLaRama`: las de su documento. */
export function especialidadesLibres(arbol: Pick<ArbolEstado, "especialidades">, deLaRama: string[]): string[] {
  const suyas = new Set(arbol.especialidades.map(norm));
  return deLaRama.filter((e) => !suyas.has(norm(e)));
}

/**
 * Normas 10 (Ivan, 23-12-2026): especialidades que le faltan a una rama para
 * las que da ese nivel. Al subir se elige la suya; en una rama que ya está a su
 * nivel solo falta en las de academia que empezaron sin ella, y se aprende en
 * una misión de aprendizaje.
 */
export function especialidadesQueFaltan(arbol: Pick<ArbolEstado, "especialidades">, deLaRama: string[], nivelRama: number): number {
  const libres = especialidadesLibres(arbol, deLaRama).length;
  const tiene = deLaRama.length - libres;
  return Math.max(0, Math.min(libres, especialidadesDeNivel(nivelRama) - tiene));
}

/** Al subir una rama a `nivelNuevo` se elige como mucho 1 especialidad (normas 10). */
export function especialidadesAlSubirRama(arbol: Pick<ArbolEstado, "especialidades">, deLaRama: string[], nivelNuevo: number): number {
  return Math.min(1, especialidadesQueFaltan(arbol, deLaRama, nivelNuevo));
}

/** Normas 10: por qué no se puede subir más esta rama, o null. */
export function motivoNoSubirRama(rama: Pick<RamaEstado, "nivel">): string | null {
  return rama.nivel >= NIVEL_MAX_RAMA ? `Esta rama ya está a nivel ${NIVEL_MAX_RAMA}, el máximo (normas 10)` : null;
}

/**
 * ¿Queda algo que de verdad se pueda repartir? Un nivel de rama gratis sin
 * ninguna rama por debajo del máximo, o una mejora suelta sin hueco en ninguna,
 * se guardan para cuando el PJ aprenda otra rama y no le impiden jugar.
 */
export function quedaPorRepartir(p: Pendientes, ramas: { nivel: number; mejoras: number }[]): boolean {
  return (
    p.atributo + p.cuerpo > 0 ||
    (p.ramaGratis > 0 && ramas.some((r) => !motivoNoSubirRama(r))) ||
    ((p.mejoraSuelta ?? 0) > 0 && ramas.some((r) => mejorasQueCaben(r.mejoras) > 0))
  );
}

/**
 * Comprueba y aplica un reparto. Si hay problemas, no cambia nada y los
 * devuelve todos.
 */
export function repartir(
  atributos: Atributos,
  cuerpo: Cuerpo,
  pendientes: Pendientes,
  pedido: PedidoReparto,
): ResultadoReparto {
  const problemas: string[] = [];
  const atr = { ...atributos };
  const cue = { ...cuerpo };
  const pend = { ...pendientes };

  // Normas 8.1: los puntos de atributo pendientes (14 en el nivel 1, 15 en los siguientes), sin mínimo en ninguno.
  const pa = pedido.atributos ?? {};
  if (!CLAVES_ATR.every((k) => esCantidad(pa[k])) || Object.keys(pa).some((k) => !CLAVES_ATR.includes(k as keyof Atributos))) {
    problemas.push("Los puntos de atributo deben ser números enteros positivos de FUE, DES, CCK o INT");
  } else if (suma(pa) > pend.atributo) {
    problemas.push(`Repartes ${suma(pa)} puntos de atributo y solo tienes ${pend.atributo} (normas 8.1)`);
  } else {
    for (const k of CLAVES_ATR) atr[k] += pa[k] ?? 0;
    pend.atributo -= suma(pa);
  }

  // Normas 6.2 y 8.1: 1 punto de cuerpo por nivel; cada estadística llega a 20 (sin contar los rangos).
  const pc = pedido.cuerpo ?? {};
  if (!CLAVES_CUERPO.every((k) => esCantidad(pc[k])) || Object.keys(pc).some((k) => !CLAVES_CUERPO.includes(k as keyof Cuerpo))) {
    problemas.push("Los puntos de cuerpo deben ser números enteros positivos de Salud, Velocidad, Tenketsu o Sigilo");
  } else if (suma(pc) > pend.cuerpo) {
    problemas.push(`Repartes ${suma(pc)} puntos de cuerpo y solo tienes ${pend.cuerpo} (normas 8.1)`);
  } else {
    for (const k of CLAVES_CUERPO) {
      if (cue[k] + (pc[k] ?? 0) > CUERPO_MAX_BASE) {
        problemas.push(`${NOMBRE_CUERPO[k]} no puede pasar de ${CUERPO_MAX_BASE} (normas 6.2)`);
      }
    }
    if (!problemas.length) {
      for (const k of CLAVES_CUERPO) cue[k] += pc[k] ?? 0;
      pend.cuerpo -= suma(pc);
    }
  }

  // Normas 8.1 y 10: +1 nivel en una rama que ya tiene, con 2 de sus 6 mejoras y 1 especialidad suya.
  let arbol: ArbolEstado | undefined;
  if (pedido.nivelRama) {
    const { arbol: a, pedido: p } = pedido.nivelRama;
    const rama = a.ramas.find((r) => r.rama === p.rama);
    const elegidas = [...new Set(p.mejoras)];
    if (pend.ramaGratis < 1) {
      problemas.push("No tienes niveles de rama gratis (normas 8.1)");
    } else if (!rama) {
      problemas.push("El nivel gratis solo sirve para una rama que ya tienes (normas 8.1)");
    } else {
      const motivo = motivoNoSubirRama(rama);
      const toca = mejorasAlSubirRama(rama.mejoras.length, p.mejorasEnTabla);
      const tocaEsp = especialidadesAlSubirRama(a, p.especialidadesEnRama, rama.nivel + 1);
      const especialidad = p.especialidad ? especialidadesLibres(a, p.especialidadesEnRama).find((e) => norm(e) === norm(p.especialidad!)) : undefined;
      if (motivo) problemas.push(motivo);
      else if (elegidas.length !== toca || elegidas.length !== p.mejoras.length) {
        problemas.push(toca ? `Elige ${toca} mejoras distintas de la rama (normas 10)` : "Esta rama ya tiene todas sus mejoras: sube de nivel sin elegir ninguna");
      } else if (elegidas.some((i) => !Number.isInteger(i) || i < 0 || i >= p.mejorasEnTabla)) {
        problemas.push("Esa mejora no existe en la rama");
      } else if (elegidas.some((i) => rama.mejoras.includes(i))) {
        problemas.push("Ya tienes esa mejora");
      } else if (p.especialidad && !especialidad) {
        problemas.push(`«${p.especialidad}» no es una especialidad libre de esa rama (normas 10)`);
      } else if (tocaEsp && !especialidad) {
        problemas.push("Elige 1 especialidad de la rama (normas 10)");
      } else if (!tocaEsp && especialidad) {
        problemas.push("Esta rama ya tiene las especialidades de ese nivel (normas 10)");
      }
      if (!problemas.length) {
        arbol = {
          ramas: a.ramas.map((r) =>
            r.rama === p.rama ? { ...r, nivel: r.nivel + 1, mejoras: [...r.mejoras, ...elegidas] } : r,
          ),
          especialidades: [...a.especialidades, ...(especialidad ? [especialidad] : [])],
        };
        pend.ramaGratis -= 1;
      }
    }
  }

  // Ivan, 8-12-2026: cada nivel da 1 mejora suelta en una rama que ya tiene, sin pasar de 4 (normas 10).
  let arbolMejora: ArbolEstado | undefined;
  if (pedido.mejoraSuelta) {
    const s = pedido.mejoraSuelta;
    const mismo = !!pedido.nivelRama && s.arbol === pedido.nivelRama.arbol;
    const base = mismo ? (arbol ?? s.arbol) : s.arbol;
    const rama = base.ramas.find((r) => r.rama === s.rama);
    if ((pend.mejoraSuelta ?? 0) < 1) problemas.push("No tienes mejoras sueltas por repartir");
    else if (!rama) problemas.push("La mejora suelta solo sirve para una rama que ya tienes");
    else if (!Number.isInteger(s.mejora) || s.mejora < 0 || s.mejora >= s.mejorasEnTabla) problemas.push("Esa mejora no existe en la rama");
    else if (rama.mejoras.includes(s.mejora)) problemas.push("Ya tienes esa mejora");
    else if (!mejorasQueCaben(rama.mejoras.length, s.mejorasEnTabla)) problemas.push(`Esa rama ya tiene ${MEJORAS_MAX_POR_RAMA} mejoras, el máximo (normas 10)`);
    if (!problemas.length && rama) {
      const nuevo: ArbolEstado = {
        ...base,
        ramas: base.ramas.map((r) => (r.rama === s.rama ? { ...r, mejoras: [...r.mejoras, s.mejora] } : r)),
      };
      if (mismo) arbol = nuevo;
      else arbolMejora = nuevo;
      pend.mejoraSuelta = (pend.mejoraSuelta ?? 0) - 1;
    }
  }

  if (problemas.length) return { problemas, atributos, cuerpo, pendientes };
  return { problemas, atributos: atr, cuerpo: cue, pendientes: pend, ...(arbol ? { arbol } : {}), ...(arbolMejora ? { arbolMejora } : {}) };
}
