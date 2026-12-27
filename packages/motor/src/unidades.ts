/**
 * Técnicas que se mandan por unidades y daño repartido (decisión de Ivan,
 * 14-12-2026). Dos patrones para todas las técnicas:
 *
 * 1. «por X» de cosas que se mandan: «[MCCKx2] de Daño por Enjambre», «10 de
 *    Chakra por Enjambre», «35 de Chakra por Clon», «[CCK/2] de Daño por Senbon».
 *    El narrador dice cuántas usa y el motor multiplica el daño y el coste,
 *    sin pasar del máximo que da el árbol (si lo da).
 * 2. Repartido: «de Daño repartido entre las Esferas» es el daño total; el
 *    narrador dice entre cuántos blancos lo reparte y el motor lo divide.
 *    Si además cobra cada una («25 de Chakra por Abeja», «10 de Chakra por
 *    Esfera»), «cantidad» son las que manda (el Chakra se multiplica, el efecto
 *    sigue siendo el total) y «blancos», a cuántos van.
 *    Si su texto dice «Empieza con 1 enjambre y gana uno más con cada nivel que
 *    adquiera en el árbol, hasta un máximo de 4», el máximo sube con cada nivel de
 *    rama del árbol (maximoPorNivel; decisión de Ivan, 17-12-2026).
 * 3. Las que cobran cada una y no reparten (redes, haces, soles, flechas, series):
 *    el Efecto es el de cada una. Cada una es un golpe aparte, que se esquiva o
 *    se para aparte: si una falla, las demás siguen (decisión de Ivan, 17-12-2026).
 */
import { HOI } from "./kikaichu.js";
import type { EfectoCalculado } from "./pasivas.js";

export const UNIDADES = ["enjambre", "clon", "senbon", "punto de hidratacion"] as const;
export type Unidad = (typeof UNIDADES)[number];

const normal = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

const POR_UNIDAD = new RegExp(`\\bpor (${UNIDADES.join("|")})(es|s)?$`);

/** La unidad de una técnica, por su coste o por su efecto. */
export function unidadDe(costeTexto: string, efectos: EfectoCalculado[], id?: string): Unidad | null {
  // Kikaichū No Hōi manda enjambres, aunque su ficha no diga cuántos.
  if (id === HOI) return "enjambre";
  const c = /\d+\s+de\s+chakra\s+por\s+(enjambre|clon|senbon)/i.exec(costeTexto);
  if (c) return normal(c[1]!) as Unidad;
  for (const e of efectos) {
    // Kikaichu (ABUR101B): manda enjambres, aunque ni cobran ni suman por cada uno.
    if (normal(e.tipo) === "de enjambres simultaneos") return "enjambre";
    const m = POR_UNIDAD.exec(normal(e.tipo));
    if (m) return m[1] as Unidad;
  }
  return null;
}

export const DEL_USUARIO_Y_INVOCACION = /(\d+)\s+de\s+chakra\s+del\s+usuario\s+y\s+(\d+)\s+de\s+la\s+invocaci[oó]n\s+por\s+(\p{L}+)/iu;

/** Chakra de cada unidad («10 de Chakra por Enjambre»); 0 si no lo dice. */
export function costePorUnidad(costeTexto: string): number {
  // «20 de Chakra del usuario y 15 de la invocación por proyectil» (Abura Shotto): lo paga todo el usuario (Ivan, 21-12-2026).
  const dos = DEL_USUARIO_Y_INVOCACION.exec(costeTexto);
  if (dos) return Number(dos[1]) + Number(dos[2]);
  const conocida = /(\d+)\s+de\s+chakra\s+por\s+(?:enjambre|clon|senbon)/i.exec(costeTexto);
  if (conocida) return Number(conocida[1]);
  // Las demás («por Abeja», «por Esfera», «por Sol»…), solo si no hay un coste fijo de activación.
  if (/\d+\s+de\s+chakra(?!\s+(?:natural|por\b))/i.test(costeTexto)) return 0;
  return Number(/(\d+)\s+de\s+chakra\s+por\s+(?!turno)\p{L}+/iu.exec(costeTexto)?.[1] ?? 0);
}

/** Cómo llama la ficha a lo que cobra por unidad («abeja», «esfera»…), o null. */
export function nombreDeUnidad(costeTexto: string): string | null {
  const dos = DEL_USUARIO_Y_INVOCACION.exec(costeTexto);
  if (dos) return dos[3]!.toLowerCase();
  return costePorUnidad(costeTexto) ? (/de\s+chakra\s+por\s+(?!turno)(\p{L}+)/iu.exec(costeTexto)?.[1]?.toLowerCase() ?? null) : null;
}

/**
 * Cuántas puede mandar a la vez, según el texto de cada técnica. Donde sube «con
 * mayor dominio», el máximo con dominio.
 */
export const MAXIMO_DE_LA_TECNICA: Record<string, number> = {
  NAGA202E: 2, // Aokuchinawa: «hasta 2 serpientes»
  NAGA201E: 4, // Hebikimo: dos serpientes, «4 desde el nivel 3» (maximoDeLaTecnica)
  KAZA203E: 3, // Yōgan Gurōbu: «lanza 3 globos»
  ARAS003R: 5, // Neonraito: «hasta cuatro esferas (cinco con mayor dominio)»
  MIRO101E: 8, // Kenage Kyuutai: «hasta 4; 6 u 8 con mayor dominio»
  PAKU002R: 2, // Boru Kasai: «dos pequeños soles»
  PAKU201E: 2, // Hinotama: explotan los soles del Boru Kasai
  PAKU202E: 3, // Kajosatsu: «tres soles de medio metro»
  KIDO101E: 3, // Kumo Sōka: «hasta 3 redes simultáneas»
  MIRO102E: 5, // Hyakuman Reeza: «hasta 3 haces (5 con mayor dominio)»
  SHOK101E: 3, // Getsuei: «hasta 3 columnas»
  EMAK101B: 10, // Chouju Giga: «10 por uso»
  INSA001R: 3, // Abura Shotto: «hasta 3 bolas» (+2 con la mejora «Bolas extra»: extraPorUso)
  INBA102E: 2, // Iryo Kage Bushin: «hasta 2 clones»
  INGA201E: 4, // Tsuba Haki: «hasta 4 bolas de saliva»
  AMAG102E: 3, // Jinteki Shakusetsu: «ráfagas de 3 golpes hasta un máximo de 9»
};

/** Con un coste fijo de activación, cuántas manda: cada una es un golpe aparte (Ivan, 22-12-2026). */
export const VARIAS_A_LA_VEZ: Record<string, { nombre: string; minimo: number; maximo: number }> = {
  EMAK102E: { nombre: "ave", minimo: 1, maximo: 10 }, // Tori Bakuha: «10 por uso»
  INSE303E: { nombre: "serpiente", minimo: 3, maximo: 5 }, // Sen'Eijashu: «de 3 a 5 serpientes»
};

/** Proyectiles que manda siempre, sin cobrar cada uno (texto de la técnica). */
const FIJOS: Record<string, number> = {
  KAZA202E: 4, // Shakugaryūgan: «4 bolas de roca fundida»
  FUUM101E: 10, // Fuuma Senbon: «una ráfaga de 10 hilos»
};
/** AMAG202E, Keikyoku: «puede formar 3 agujas», y las adicionales de su Efecto. */
export const proyectilesFijos = (id: string, efectos: EfectoCalculado[]): number =>
  id === "AMAG202E" ? 3 + efectos.reduce((s, e) => s + (/^de agujas adicionales$/.test(normal(e.tipo)) ? (e.valor ?? 0) : 0), 0) : (FIJOS[id] ?? 0);

/** Golpes que da siempre, uno tras otro. Renzokusen (ARAS302E): «dispara cinco rayos eléctricos»; con sellos, el Rayo Único. */
export const golpesFijos = (id: string, variante?: string): number => (id === "ARAS302E" && variante === "Cinco rayos" ? 5 : 0);

/** «30 de Chakra por Turno por Sol» (Kajosatsu) o «por turno y por serpiente» (Sen'Eijashu): mantenerla cuesta eso por cada una. */
export const turnoPorUnidad = (costeTexto: string) => /por\s+turno\s+(?:y\s+)?por\s+\p{L}+/iu.test(costeTexto);

/** Niveles adquiridos en un árbol: la suma de los de sus ramas sin contar el primero, el de la rama con la que se consigue (normas 10; Ivan, 23-12-2026). */
export const nivelesDeArbol = (ramas: { nivel: number }[]) => Math.max(0, ramas.reduce((s, r) => s + Math.max(0, r.nivel), 0) - 1);

/**
 * «Empieza con 1 enjambre y gana uno más con cada nivel que adquiera en el árbol,
 * hasta un máximo de 4» (Hachi No Jutsu) o «Crea 1 abeja y gana una más…»
 * (Hachikuton): cuántas tiene con esos niveles de árbol. Null si el texto no lo dice.
 */
export function maximoPorNivel(texto: string, niveles: number): { unidad: string; maximo: number; tope: number } | null {
  const m = /(?:empieza con|crea) (\d+) (\w+) y gana un[oa] mas con (?:cada nivel|los niveles) que adquiera en el arbol, hasta un maximo de (\d+)/.exec(normal(texto));
  if (!m) return null;
  const tope = Number(m[3]);
  return { unidad: m[2]!, maximo: Math.min(tope, Number(m[1]) + Math.max(0, niveles)), tope };
}

/** Para la ficha: «2 de Enjambres Simultáneos» con los niveles de su árbol, o "". */
export function unidadesDeFicha(texto: string, niveles: number): string {
  const m = maximoPorNivel(texto, niveles);
  return m ? `${m.maximo} de ${m.unidad[0]!.toUpperCase()}${m.unidad.slice(1)}s Simultáneos` : "";
}

/** Multiplica por las unidades los efectos «… por <unidad>». */
export function porUnidades(efectos: EfectoCalculado[], unidad: Unidad, cantidad: number): EfectoCalculado[] {
  const re = new RegExp(`\\bpor ${unidad}(es|s)?$`);
  // «por Punto de Hidratación» (Mizudeppō): los puntos invertidos se gastan del medidor; el resultado es Daño sin más.
  const sinUnidad = (t: string) => (unidad.startsWith("punto") ? t.replace(/\s+por\s+punto\s+de\s+\S+$/i, "") : t);
  return efectos.map((e) => (e.valor !== null && re.test(normal(e.tipo)) ? { valor: e.valor * cantidad, tipo: sinUnidad(e.tipo) } : e));
}

/**
 * Máximo de unidades a la vez, si la ficha lo da: «[MDESx1] de Enjambres
 * Simultaneos» (Aburame; en los Kamizuru la pone unidadesDeFicha según su árbol) o
 * «hasta un máximo de 4» en su jutsu base.
 */
export function maximoDeUnidades(unidad: Unidad, pasivas: { efecto: string; descripcion: string }[]): number | null {
  for (const p of pasivas) {
    const n = new RegExp(`(\\d+)\\s+de\\s+${unidad}(es|s)?\\s+simult`, "i").exec(normal(p.efecto));
    if (n) return Number(n[1]);
  }
  for (const p of pasivas) {
    const d = normal(p.descripcion);
    if (!new RegExp(`${unidad}`).test(d)) continue;
    const m = /hasta un maximo de (\d+)/.exec(d);
    if (m) return Number(m[1]);
  }
  return null;
}

/** ¿Su daño se reparte entre varios blancos? */
export const esRepartido = (efectoTexto: string) => /de (da[ñn]o|chakra drenado) repartido/i.test(efectoTexto);

/** Divide el daño (o el Chakra drenado) entre los blancos (hacia abajo). */
export function repartirDaño(efectos: EfectoCalculado[], blancos: number): EfectoCalculado[] {
  return efectos.map((e) => (e.valor !== null && /^de (dano|chakra drenado)( repartido.*| por (enjambre|clon|senbon))?$/.test(normal(e.tipo)) ? { ...e, valor: Math.floor(e.valor / blancos) } : e));
}

/** Mejora «+N proyectiles por uso» (Bolas extra de Abura Shotto): sube el máximo de la técnica. */
export const extraPorUso = (efectos: EfectoCalculado[]) =>
  efectos.reduce((s, e) => s + Number(/^\+(\d+) proyectiles por uso$/i.exec(e.tipo.trim())?.[1] ?? 0), 0);

/** El máximo de la tabla con el nivel del jutsu: Hebikimo (NAGA201E), 2 serpientes hasta el nivel 3. */
export const maximoDeLaTecnica = (id: string, nivel: number): number | undefined => (id === "NAGA201E" && nivel < 3 ? 2 : MAXIMO_DE_LA_TECNICA[id]);
