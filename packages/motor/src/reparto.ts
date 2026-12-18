/**
 * Reparto de lo ganado al subir de nivel: puntos de atributo, punto de cuerpo,
 * nivel de rama gratis (con sus 2 mejoras) y mejora suelta (Ivan, 8-12-2026). Las especialidades no se dan
 * aquí: los niveles solo las desbloquean para aprenderlas en una misión de
 * aprendizaje (normas 10 y 11; Ivan, 8-12-2026).
 * Referencia: normas-juego-shinobi.md, secciones 6.2, 8.1 y 10.
 *
 * Se puede repartir solo una parte y dejar el resto para más tarde (app.md 4:
 * «Se puede entrar con puntos o ramas sin repartir»).
 */
import { nivelMaxRama, mejorasAlSubirRama, especialidadesDesbloqueadas, maxEspecialidadesPorArbol } from "./arboles.js";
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
  /** Especialidades regaladas al crear la ficha (normas 10; Ivan, 8-12-2026). */
  regaladas?: number;
}

export interface PedidoNivelRama {
  rama: number;
  /** Las 2 mejoras nuevas (posición en la tabla de la rama). */
  mejoras: number[];
  /** Cuántas mejoras tiene la tabla de esa rama (normalmente 6). */
  mejorasEnTabla: number;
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

/** Niveles acumulados en un árbol (normas 10: suma de los niveles de sus ramas). */
export function nivelesDelArbol(arbol: ArbolEstado): number {
  return arbol.ramas.reduce((s, r) => s + r.nivel, 0);
}

/**
 * Normas 10: especialidades que puede tener un árbol: una desbloqueada cada 3
 * niveles acumulados (se aprende en misión de aprendizaje), más las regaladas al crear (un extra, decisión de Ivan del
 * 8-12-2026), sin pasar del tope por nivel del PJ ni de 3 por árbol.
 */
export function especialidadesPermitidas(arbol: ArbolEstado, nivelPJ: number): number {
  const ganadas = (arbol.regaladas ?? 0) + especialidadesDesbloqueadas(nivelesDelArbol(arbol));
  return Math.min(3, maxEspecialidadesPorArbol(nivelPJ), ganadas);
}

/**
 * Normas 10 y 11 (Ivan, 8-12-2026): el árbol tiene una especialidad
 * desbloqueada que aún no ha aprendido. No es gratis: se aprende con una
 * misión de aprendizaje.
 */
export function puedeAprenderEspecialidad(arbol: ArbolEstado, nivelPJ: number): boolean {
  return especialidadesPermitidas(arbol, nivelPJ) > arbol.especialidades.length;
}

/** Normas 8.1 y 10: por qué no se puede subir esta rama con el nivel gratis, o null. */
export function motivoNoSubirRama(nivelPJ: number, rama: RamaEstado, _mejorasEnTabla?: number): string | null {
  const tope = nivelMaxRama(nivelPJ);
  if (rama.nivel >= tope) return `Con nivel ${nivelPJ} una rama llega como mucho a nivel ${tope} (normas 10)`;
  return null;
}

/**
 * Comprueba y aplica un reparto. Si hay problemas, no cambia nada y los
 * devuelve todos.
 */
export function repartir(
  nivelPJ: number,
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

  // Normas 8.1 y 10: +1 nivel en una rama que ya tiene, con 2 de sus 6 mejoras.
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
      const motivo = motivoNoSubirRama(nivelPJ, rama, p.mejorasEnTabla);
      if (motivo) problemas.push(motivo);
      else if (elegidas.length !== mejorasAlSubirRama(p.mejorasEnTabla - rama.mejoras.length) || elegidas.length !== p.mejoras.length) {
        const toca = mejorasAlSubirRama(p.mejorasEnTabla - rama.mejoras.length);
        problemas.push(toca ? `Elige ${toca} mejoras distintas de la rama (normas 10)` : "Esta rama ya tiene todas sus mejoras: sube de nivel sin elegir ninguna");
      } else if (elegidas.some((i) => !Number.isInteger(i) || i < 0 || i >= p.mejorasEnTabla)) {
        problemas.push("Esa mejora no existe en la rama");
      } else if (elegidas.some((i) => rama.mejoras.includes(i))) {
        problemas.push("Ya tienes esa mejora");
      }
      if (!problemas.length) {
        arbol = {
          ramas: a.ramas.map((r) =>
            r.rama === p.rama ? { ...r, nivel: r.nivel + 1, mejoras: [...r.mejoras, ...elegidas] } : r,
          ),
          especialidades: a.especialidades,
          ...(a.regaladas ? { regaladas: a.regaladas } : {}),
        };
        pend.ramaGratis -= 1;
      }
    }
  }

  // Ivan, 8-12-2026: cada nivel da 1 mejora suelta en una rama que ya tiene (máximo las de su tabla).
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
