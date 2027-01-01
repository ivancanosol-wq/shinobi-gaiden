/**
 * Cuándo, a quién y hasta cuándo hace algo una técnica, leído de su tabla (Ivan, 1-1-2027: «Sí, primero en Taijutsu»).
 *
 * El motor dice qué está pasando (`Situacion`: «al dar», entablado, con ventaja, con qué golpe…) y aquí se busca la
 * fila que toca. Si la tabla no la trae, o pide otra cosa, no se hace. También cuenta lo que la técnica pide entera
 * («¿Qué pide?»: Con Entablado, Sin Entablado). Una palabra que no se conoce es un fallo nuestro: avisa.
 */
import { leerEfecto, tecnicaDeTabla, accionDeTabla } from "./lector.js";
import type { FilaTabla, TecnicaTabla } from "./tipos.js";

export const MOMENTOS = ["Al lanzarla", "En respuesta", "Al cruzarse", "Al ganar", "Al perder", "Al dar", "Al dar limpio", "Al defenderse", "Mientras dure", "Cada turno", "Al librarse el rival", "Al acabar"] as const;
export type Momento = (typeof MOMENTOS)[number];

export interface Situacion {
  /** Lo que está pasando; si son varias cosas a la vez («Al dar» y «Al dar limpio»), todas. */
  momento: Momento | Momento[];
  entablado: boolean;
  ventaja?: boolean;
  /** Con qué golpe: su ID, y si es uno encadenado. Sin él no se mira «¿De qué?». */
  golpe?: { id: string; encadenado?: boolean };
  /** Si cumple «Con [X] de Y»: recibe la X. */
  tiene?: Record<string, (pide: string) => boolean>;
}

const tabla = (id: string): TecnicaTabla | null => tecnicaDeTabla(id) ?? accionDeTabla(id);

function cumple(condicion: string, s: Situacion): boolean {
  if ((MOMENTOS as readonly string[]).includes(condicion)) return [s.momento].flat().includes(condicion as Momento);
  if (condicion === "Con Entablado") return s.entablado;
  if (condicion === "Sin Entablado") return !s.entablado;
  if (condicion === "Con ventaja") return !!s.ventaja;
  const m = /^Con \[([^\]]+)\] de (.+)$/.exec(condicion);
  if (m) return !!s.tiene?.[m[2]!]?.(m[1]!);
  throw new Error(`La tabla pide «${condicion}» y el motor no sabe mirarlo.`);
}

/** «¿De qué?»: Esta, Rama, el nombre de un golpe (encadenado o no) o Entablado. */
function esDe(t: TecnicaTabla, que: string, golpe: NonNullable<Situacion["golpe"]>): boolean {
  if (que === "Esta") return !t.id || golpe.id === t.id;
  if (que === "Rama") return golpe.id.slice(0, 5) === `${t.id.slice(0, 4)}0` && golpe.id[6] === t.id[4];
  if (que === "Entablado") return true;
  const nombre = tecnicaDeTabla(golpe.id)?.nombre;
  return que === (golpe.encadenado ? `${nombre} encadenado` : nombre);
}

/** La fila de ese efecto que toca ahora, o null. `id`: el de la técnica o el nombre de la acción («Tirar al agarrado»). */
export function toca(id: string, que: string, s: Situacion): FilaTabla | null {
  const t = tabla(id);
  if (!t) throw new Error(`${id} no tiene tabla.`);
  const pide = pideEntablado(id);
  if (pide !== null && pide !== s.entablado && ![s.momento].flat().includes("Al acabar")) return null;
  return t.efectos.find((f) => leerEfecto(f["¿Qué efecto?"]).que === que && (!s.golpe || esDe(t, f["¿De qué?"], s.golpe)) && f["¿Cuándo?"].split(" + ").every((x) => cumple(x, s))) ?? null;
}

/** Con Entablado (true), Sin Entablado (false) o le da igual (null). */
export function pideEntablado(id: string): boolean | null {
  const pide = (tabla(id)?.preguntas["¿Qué pide?"] ?? "").split(" + ");
  return pide.includes("Con Entablado") ? true : pide.includes("Sin Entablado") ? false : null;
}
/** «Con un rival a 2 metros»: 2. */
export const pideRivalA = (id: string): number | null => Number(/Con un rival a (\d+) metros/.exec(tabla(id)?.preguntas["¿Qué pide?"] ?? "")?.[1]) || null;

/** «¿Con qué técnica va?»: el golpe de su rama o el que nombra; null si va sola. */
export function vaConDeTabla(id: string): { id: string; nombre: string } | null {
  const t = tecnicaDeTabla(id);
  const con = t?.preguntas["¿Con qué técnica va?"];
  // Lo que hace «Mientras dure» la otra se puede lanzar después, ya agarrado (Kōsoku Shime).
  if (!t || !con || con === "Ninguna" || t.efectos.some((f) => f["¿Cuándo?"].startsWith("Mientras dure"))) return null;
  // Ichi-Ni va tras un Golpe Rápido, pero el golpe en que se pone es el que encadena.
  const encadena = t.efectos.map((f) => /^Encadenar (.+?)(?: \[|$)/.exec(f["¿Qué efecto?"])?.[1]).find(Boolean);
  const suRama = `${id.slice(0, 4)}00${id[4]}R`;
  const golpe = con === "Rama" ? tecnicaDeTabla(suRama) : (POR_NOMBRE(id, encadena ?? con) ?? null);
  return golpe && { id: golpe.id, nombre: golpe.nombre };
}
const POR_NOMBRE = (de: string, nombre: string): TecnicaTabla | null => [1, 2, 3].map((n) => tecnicaDeTabla(`${de.slice(0, 4)}00${n}R`)).find((t) => t?.nombre === nombre) ?? null;

// ---- Lo demás de la fila ----

export const formulaDeFila = (f: FilaTabla): string => leerEfecto(f["¿Qué efecto?"]).formula ?? "0";
export const conMatiz = (f: FilaTabla, matiz: string): boolean => f["¿Con qué matiz?"].split(" + ").includes(matiz);
/** «Contra Golpe Rápido y Golpe Fuerte»: si vale contra ese. Sin «Contra», contra todo. */
export function valeContra(f: FilaTabla, nombre: string): boolean {
  const m = /^Contra (.+)$/.exec(f["¿Con qué matiz?"]);
  return !m || m[1]!.split(/, | y /).includes(nombre);
}
/** «¿A quién?»: quien la usa o su rival. */
export const aQuien = <T>(f: FilaTabla, usuario: T, rival: T): T => (/Enemigos/.test(f["¿A quién?"]) ? rival : usuario);
/** «¿Hasta cuándo?»: el último turno en que vale, o null si lo dice otra cosa (el estado, lo que dure…). */
export function hastaElTurno(f: FilaTabla, turno: number): number | null {
  const h = f["¿Hasta cuándo?"];
  if (["Al momento", "Este turno", "1 turno"].includes(h)) return turno;
  if (h === "Final del turno siguiente") return turno + 1;
  if (["El combate", "La misión", "Lo dice el estado", "Siguiente comparativa"].includes(h) || h.startsWith("Mientras dure")) return null;
  throw new Error(`La tabla dura «${h}» y el motor no sabe cuánto es.`);
}
/** «[Velocidad/2], 2 como poco» → 2. */
export const metrosMinimos = (id: string): number => Number(/(\d+) como poco/.exec(tabla(id)?.preguntas["¿Cuántos metros?"] ?? "")?.[1] ?? 0);
/** «¿Cuántos metros?» de un golpe: 2. null si no tiene tabla o lo suyo no es un número. */
export const metrosDeTabla = (id: string): number | null => Number(/^\d+$/.exec(tecnicaDeTabla(id)?.preguntas["¿Cuántos metros?"] ?? "")?.[0]) || null;
/** «¿Con qué se hace?»: con «Brazos y Piernas» vale cualquiera de los que le queden. */
export function leFaltan(id: string, perdidos: { brazos: number; piernas: number }): "los brazos" | "los brazos y las piernas" | "las piernas" | null {
  const con = tecnicaDeTabla(id)?.preguntas["¿Con qué se hace?"] ?? "";
  const [b, p] = [/Brazos/.test(con), /Piernas/.test(con)];
  if ((!b && !p) || (b && perdidos.brazos < 2) || (p && perdidos.piernas < 2)) return null;
  return b && p ? "los brazos y las piernas" : b ? "los brazos" : "las piernas";
}
