/**
 * Elemento principal y afinidad elemental del clan. Referencia: normas 10.2 y 12;
 * resumen-clanes.md (línea «Afinidad elemental»). Decisión de Ivan, 22-12-2026:
 * al crear la ficha se elige el primer elemento entre los de la afinidad del
 * clan (entre todos si no tiene), salvo con Incompatibilidad Elemental.
 */
export const ELEMENTOS_BASICOS = ["Katon", "Suiton", "Doton", "Fuuton", "Raiton"] as const;
export type ElementoBasico = (typeof ELEMENTOS_BASICOS)[number];

const plano = (s: string) =>
  s
    .toLowerCase()
    .replace(/ū/g, "uu")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\bfuton/g, "fuuton");

const nombrados = (texto: string): ElementoBasico[] => ELEMENTOS_BASICOS.filter((e) => plano(texto).includes(plano(e)));

export interface AfinidadClan {
  /** Los de su afinidad; vacío si el clan no tiene ninguna. */
  propios: ElementoBasico[];
  /** Los que puede elegir al crear y los que salen primero en la tirada: los propios o, sin afinidad, todos. */
  elementos: ElementoBasico[];
  /** Los que el clan no puede obtener nunca (Iburi: Fuuton). */
  vetados: ElementoBasico[];
}

/** Lee la afinidad: «Ninguno», «Todos, excepto Fuuton», «Yōton (Doton y Katon)»… */
export function afinidadDeClan(texto: string): AfinidadClan {
  const [si = "", no = ""] = plano(texto).split(/\bexcepto\b/);
  const vetados = nombrados(no);
  const propios = /\btodos\b/.test(si) ? ELEMENTOS_BASICOS.filter((e) => !vetados.includes(e)) : nombrados(si);
  return { propios, vetados, elementos: propios.length ? propios : ELEMENTOS_BASICOS.filter((e) => !vetados.includes(e)) };
}

export interface EleccionAfinidad {
  cuantos: number;
  opciones: string[];
  /** El texto tal cual del resumen de clanes, para enseñarlo al jugador. */
  texto: string;
}

/** El clan reclama más de un elemento: Jiki y Pakura (los dos) y Hyouji (los 2 caminos elegidos). */
const obligaVarios = (texto: string) => /\beleg|\belig/.test(plano(texto));

/** Qué se elige al crear la ficha: un elemento de la afinidad; los Hyouji, 2 de sus 3 caminos. */
export function eleccionElementalDe(afinidad: string): EleccionAfinidad {
  return {
    cuantos: /(?:elegir|elige)\s+(?:2|dos)\b/.test(plano(afinidad)) ? 2 : 1,
    opciones: afinidadDeClan(afinidad).elementos,
    texto: afinidad.trim(),
  };
}

/**
 * Elementos que puede aprender ya sin tirada (normas 12): el primero, el elegido
 * al crear (un PJ anterior al 22-12-2026 lo elige ahora entre los de su clan);
 * después, los que reclama su clan. Los Sarutobi eligen siempre entre Katon,
 * Fuuton y Doton mientras les falte alguno (Hi No Ishi, SARU101B).
 */
export function elementosSinTirada(d: {
  clan: string;
  afinidad: string;
  elementos: string[];
  eleccion: string[];
  pendiente?: string | null;
}): string[] {
  if (d.pendiente) return [];
  const { cuantos, opciones } = eleccionElementalDe(d.afinidad);
  if (!d.elementos.length) return d.eleccion.length ? [d.eleccion[0]!] : opciones;
  const tiene = new Set(d.elementos.map(plano));
  const faltan = (l: string[]) => l.filter((e) => !tiene.has(plano(e)));
  if (plano(d.clan) === "sarutobi") return faltan(["Katon", "Fuuton", "Doton"]);
  if (!obligaVarios(d.afinidad)) return [];
  return faltan(cuantos > 1 ? d.eleccion : opciones);
}

/**
 * Elementos principales (normas 10.2 y 12): los de la afinidad del clan; en los
 * Hyouji, sus 2 caminos. Un clan sin afinidad no tiene ninguno: todos los
 * elementos que consiga son secundarios (Ivan, 22-12-2026).
 */
export function elementosPrincipales(d: { afinidad: string; eleccion: string[] }): string[] {
  return eleccionElementalDe(d.afinidad).cuantos > 1 && d.eleccion.length ? d.eleccion : afinidadDeClan(d.afinidad).propios;
}

/** Camino elemental de una rama de clan («Rama 1 (camino Raiton: Kuroi Kaminari)», Hyouji), o null. */
export function caminoDeRama(titulo: string): ElementoBasico | null {
  const m = /\(camino ([^:)]+)/.exec(plano(titulo));
  return m ? (nombrados(m[1]!)[0] ?? null) : null;
}
