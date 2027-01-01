/**
 * Cuándo, a quién y hasta cuándo hace algo una técnica, leído de su tabla (Ivan, 1-1-2027: «Sí, primero en Taijutsu»).
 *
 * El motor dice qué está pasando (`Situacion`: «al dar», entablado, con ventaja, con qué golpe…) y aquí se busca la
 * fila que toca. Si la tabla no la trae, o pide otra cosa, no se hace. También cuenta lo que la técnica pide entera
 * («¿Qué pide?»: Con Entablado, Sin Entablado). Una palabra que no se conoce es un fallo nuestro: avisa.
 */
import { leerEfecto, tecnicaDeTabla, accionDeTabla } from "./lector.js";
import { DERRIBADO } from "./entablado.js";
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
  const f = t.efectos.find((x) => leerEfecto(x["¿Qué efecto?"]).que === que && (!s.golpe || esDe(t, x["¿De qué?"], s.golpe)) && x["¿Cuándo?"].split(" + ").every((y) => cumple(y, s)));
  return f ? entendida(t, f) : null;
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
  if (t && con && con !== "Ninguna" && duraDeTabla(id) !== "Instantáneo") throw new Error(`${t.nombre} va con otra técnica y no es instantánea: el motor no sabe hacerla.`);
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

/** Los matices que el motor sabe hacer; «Contra …» aparte. */
const MATICES = ["Ninguno", "Opcional", "Solo mejoras", "Mismo objetivo", "Acumulable", "A elegir", "Sin comparativa", "Sin reintento", "En la siguiente acción", "En el siguiente Ataque", "En Golpe Rápido encadenado", "En Golpe Fuerte encadenado", "En lugar de Daño", "En lugar de Ventaja en comparativa", "1 vez por Entablado"];
/** Lo que solo puede ser de quien la usa: el motor no sabe dárselo al rival. */
const DEL_USUARIO = /^(Permitir|Encadenar|Sumar efectos|Ahorrar|Acumular|Avanzar|a su comparativa|Quitar cooldown|Quitar Entablado)/;
/** Y lo que solo puede ser del rival. */
const DEL_RIVAL = /^(Entablar|Interrumpir|Comparativa|Inmovilización|Empuje|Mareo|Extremidad incapacitada|Llevar consigo)$/;
/** Lo que dura cada efecto cuando no lo mira nadie más: lo único que el motor sabe hacer con él. */
const DURACION: [RegExp, string[]][] = [
  [/^(Sumar efectos|Inmovilización|Ahorrar|a su comparativa)/, []], // lo lee quien lo hace
  [/^(Entablar|Derribar|Lesión)$/, ["Lo dice el estado"]],
  [/^Mareo$/, ["El combate"]],
  [/^Extremidad incapacitada$/, ["La misión"]],
  [/^Permitir Golpe Rápido$/, ["Mientras dure"]],
  [/^Acumular/, ["Mientras dure Entablado"]],
  [/./, ["Al momento"]],
];
/** Avisa si la fila dice algo que el motor no sabe hacer, en vez de hacer otra cosa en silencio. */
export function entendida(t: TecnicaTabla, f: FilaTabla): FilaTabla {
  const { que } = leerEfecto(f["¿Qué efecto?"]);
  const no = (p: keyof FilaTabla): never => {
    throw new Error(`${t.nombre}, «${f["¿Qué efecto?"]}»: la tabla dice «${f[p]}» en ${p} y el motor no sabe hacerlo.`);
  };
  if (!f["¿Con qué matiz?"].startsWith("Contra ") && !f["¿Con qué matiz?"].split(" + ").every((m) => MATICES.includes(m))) no("¿Con qué matiz?");
  const usuario = /Usuario/.test(f["¿A quién?"]);
  const rival = /Enemigos/.test(f["¿A quién?"]);
  if (!/^(Esta|Rama|Entablado|(Golpe Rápido|Golpe Fuerte|Agarre)( encadenado)?)$/.test(f["¿De qué?"])) no("¿De qué?");
  if (t.id) vaEnLugar(t.id);
  duraDeTabla(t.id || t.nombre);
  hastaElTurno(f, 0);
  const dura = DURACION.find(([re]) => re.test(que))![1];
  if (dura.length && !dura.includes(f["¿Hasta cuándo?"])) no("¿Hasta cuándo?");
  if ((!usuario && !rival) || (que === "Entablar" && !usuario) || (DEL_USUARIO.test(que) && !usuario) || (DEL_RIVAL.test(que) && !rival)) no("¿A quién?");
  // Una acción se hace en el momento y además del golpe con el que va.
  if (!t.id && (duraDeTabla(t.nombre) !== "Instantáneo" || vaEnLugar(t.nombre))) throw new Error(`«${t.nombre}» tiene que ser instantánea e ir además de su golpe: el motor no sabe hacerla de otra forma.`);
  for (const e of estadosDe(f)) if (!(e in ESTADOS)) no("¿Qué estado da?");
  return f;
}

// ---- «¿Qué estado da?» ----

/** Cada estado de las tablas (normas 14.4) y cómo lo llama el motor en `Participante.efectos`. */
const ESTADOS: Record<string, string> = {
  Entablado: "Entablado", Inmovilizado: "Control físico", Derribado: DERRIBADO, Mareado: "Mareo", Lesionado: "Lesión", "Brazo inútil": "Brazo incapacitado", "Pierna inútil": "Pierna incapacitada",
};
const estadosDe = (f: FilaTabla): string[] => (f["¿Qué estado da?"] === "Ninguno" ? [] : f["¿Qué estado da?"].split(" o "));
/** Los que da la fila, con el nombre del motor; con «A elegir», entre cuáles. */
export const daEstados = (f: FilaTabla): string[] => estadosDe(f).map((e) => ESTADOS[e] ?? e);
export const daEstado = (f: FilaTabla): string | null => daEstados(f)[0] ?? null;
/** Las extremidades que deja elegir esa técnica: «Extremidad incapacitada», «A elegir». */
export function extremidadesDeTabla(id: string): string[] {
  const f = tecnicaDeTabla(id)?.efectos.find((x) => x["¿Qué efecto?"] === "Extremidad incapacitada");
  return f ? (conMatiz(f, "A elegir") ? daEstados(f) : daEstados(f).slice(0, 1)) : [];
}

// ---- «¿Cuánto dura?», «¿Cómo va con ella?» y «¿Cuántas veces?» ----

const DURA = ["Instantáneo", "Mantenido", "Pasiva"] as const;
/** null si no tiene tabla. */
export function duraDeTabla(id: string): (typeof DURA)[number] | null {
  const d = tabla(id)?.preguntas["¿Cuánto dura?"];
  if (d === undefined) return null;
  const x = DURA.find((y) => y === d);
  if (!x) throw new Error(`La tabla de ${id} dura «${d}» y el motor no sabe qué es.`);
  return x;
}
/** Actúa sola, sin declararla. Sin tabla, null. */
export const esPasivaDeTabla = (id: string): boolean | null => (duraDeTabla(id) === null ? null : duraDeTabla(id) === "Pasiva");
/** El golpe con el que va pierde lo suyo (la finta de Kensei No Mōi). */
export function vaEnLugar(id: string): boolean {
  const c = tabla(id)?.preguntas["¿Cómo va con ella?"] ?? "Ninguno";
  if (!["Ninguno", "Además", "En lugar de sus efectos"].includes(c)) throw new Error(`La tabla de ${id} va «${c}» y el motor no sabe hacerlo.`);
  return c === "En lugar de sus efectos";
}
export const unaVezPor = (id: string, que: string): boolean => tabla(id)?.preguntas["¿Cuántas veces?"] === `1 vez por ${que}`;
/** «Contra Ninjutsu + Rango y Genjutsu + Rango»: con «+», todas esas categorías a la vez. */
export const valeContraCategorias = (f: FilaTabla, tiene: string[]): boolean => {
  const m = /^Contra (.+)$/.exec(f["¿Con qué matiz?"]);
  return !m || m[1]!.split(/, | y /).some((x) => x.split(" + ").every((y) => tiene.includes(y)));
};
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
