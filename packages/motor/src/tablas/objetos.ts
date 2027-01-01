/**
 * Las armas y herramientas, leídas de su tabla (docs/revision/motor/objetos.json; cerrada por Ivan, 1-1-2027).
 *
 * De aquí salen el Tamaño, las manos, los metros, con qué se puede usar cada una y qué hace según cómo se use. Lo que
 * no está en la tabla (las armas que crea una técnica, el Kōketsu, la marioneta, la vasija) devuelve null y sigue con
 * sus propios datos. Una Chakura Tō es el arma que es.
 */
import { comoEfecto, leerEfecto, objetosDeTabla } from "./lector.js";
import { conMatiz, tocan, type Situacion } from "./momento.js";
import type { FilaTabla, TecnicaTabla } from "./tipos.js";

const n = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const clave = (nombre: string) => n(nombre).replace(/^chakura to\s*[:–—-]\s*/, "");
const POR_NOMBRE = new Map(objetosDeTabla().map((t) => [n(t.nombre), t]));
/** Cómo los llaman el inventario y el catálogo de la Tienda. */
const ALIAS: Record<string, string> = { "granada kunai": "kunai granada", shurikens: "shuriken", flechas: "flecha", "sellos explosivos": "sello explosivo", "bombas de humo": "bomba de humo", "nudilleras kunai": "nudillera kunai" };
const ARCO = "arco y flechas";

export const esArco = (nombre: string): boolean => clave(nombre) === ARCO;
/** `disparando`: del Arco y Flechas, la flecha y no el arco. */
export function objetoDeTabla(nombre: string, disparando = false): TecnicaTabla | null {
  const k = clave(nombre);
  return POR_NOMBRE.get(disparando && k === ARCO ? "flecha" : (ALIAS[k] ?? k)) ?? null;
}
const pregunta = (t: TecnicaTabla | null, p: string): string => t?.preguntas[p] ?? "";
const entera = (x: string): number | null => (/^\d+$/.test(x) ? Number(x) : null);

export const tamanoDeObjeto = (nombre: string, disparando = false): 1 | 2 | 3 | null => entera(pregunta(objetoDeTabla(nombre, disparando), "¿Qué Tamaño tiene?")) as 1 | 2 | 3 | null;
/** Cuántas manos pide; «Ninguna», 0. null si no tiene tabla. */
export const manosDeObjeto = (nombre: string): number | null => (objetoDeTabla(nombre) ? (entera(pregunta(objetoDeTabla(nombre), "¿Cuántas manos pide?")) ?? 0) : null);
/** Lo que suma al alcance de la técnica: «MDESx1». */
export const metrosDeObjeto = (nombre: string, disparando = false): string | null => /^\[(.+)\]$/.exec(pregunta(objetoDeTabla(nombre, disparando), "¿Cuántos metros suma?"))?.[1] ?? null;
/** Lo que cubre si es un Área: «MCCKx1». */
export function cubreObjeto(nombre: string): string {
  const x = /^\[(.+)\]$/.exec(pregunta(objetoDeTabla(nombre), "¿Cuánto cubre?"))?.[1];
  if (!x) throw new Error(`La tabla de ${nombre} no dice cuánto cubre.`);
  return x;
}

/** «¿Con qué técnica va?»: con cuáles de las cosas que mira el motor. */
export function usosDeObjeto(nombre: string): { empunar: boolean; arrojar: boolean; taijutsu: boolean; canalizar: boolean; bloquear: boolean } | null {
  if (!objetoDeTabla(nombre)) return null;
  const con = [false, true].flatMap((d) => pregunta(objetoDeTabla(nombre, d), "¿Con qué técnica va?").split(" y "));
  return {
    empunar: con.includes("Técnica + Bukijutsu + Melee"),
    arrojar: con.includes("Técnica + Bukijutsu + Proyectil"),
    taijutsu: con.includes("Técnica + Taijutsu + Ataque + Brazos"),
    canalizar: con.includes("Canalizar por el arma"),
    bloquear: con.includes("Bloqueo"),
  };
}
export const bloqueaObjeto = (nombre: string): boolean => !!usosDeObjeto(nombre)?.bloquear;
/** «Si no da a nadie, vuelve» o «Si se arroja, se clava». */
export const vuelveSiNoDa = (nombre: string): boolean => /vuelve/.test(pregunta(objetoDeTabla(nombre, true), "¿Qué le pasa al usarlo?"));
export const seClavaAlArrojar = (nombre: string): boolean => /se clava/.test(pregunta(objetoDeTabla(nombre, true), "¿Qué le pasa al usarlo?"));
/** Corta o se clava: lleva la categoría Corte. */
export const esDeCorte = (nombre: string): boolean => pregunta(objetoDeTabla(nombre, true), "¿Qué es?").split(", ").includes("Corte");

/** Para qué se usa: los matices «En …» y «Salvo …» de sus filas. */
export type UsoDeObjeto = "Melee" | "Proyectil" | "Activar un objeto" | "Sello explosivo" | "Agarre" | "Bloqueo" | "Sigilo" | "Ocultar" | "Golpe sigiloso";
const USOS: readonly string[] = ["Melee", "Proyectil", "Activar un objeto", "Sello explosivo", "Agarre", "Bloqueo", "Sigilo", "Ocultar", "Golpe sigiloso"];
/** Si esa fila vale usándolo así: sin «En …», siempre; con él, solo en eso. */
const vale = (f: FilaTabla, usos: readonly UsoDeObjeto[]): boolean =>
  f["¿Con qué matiz?"].split(" + ").every((m) => {
    const en = /^En (.+)$/.exec(m)?.[1];
    if (en && USOS.includes(en)) return usos.includes(en as UsoDeObjeto);
    const salvo = /^Salvo (.+)$/.exec(m)?.[1];
    return !(salvo && usos.includes(salvo as UsoDeObjeto));
  });
/** Las filas del objeto que tocan ahora; sin las de lo que se le haya roto. */
export function filasDeObjeto(nombre: string, usos: readonly UsoDeObjeto[], s: Partial<Situacion> & Pick<Situacion, "momento">, o: { disparando?: boolean; que?: string; /** Lo que ya no hace (Romper): «Todo» o el nombre de sus efectos. */ roto?: readonly string[] } = {}): FilaTabla[] {
  const t = objetoDeTabla(nombre, o.disparando);
  if (!t) return [];
  const roto = o.roto ?? [];
  if (roto.includes("Todo")) return [];
  return tocan(t, o.que ?? null, { entablado: false, ...s }).filter((f) => vale(f, usos) && !roto.some((r) => leerEfecto(f["¿Qué efecto?"]).que.includes(r)));
}
/** La fórmula de un efecto suyo usado así: «Lesión» del sello al estallar → «MCCKx1». Si no está, es un fallo nuestro: avisa. */
export function formulaDeObjeto(nombre: string, que: string, usos: readonly UsoDeObjeto[], s: Partial<Situacion> & Pick<Situacion, "momento"> = { momento: ["Al lanzarla", "Al dar", "Al dar limpio", "Mientras dure", "Cada turno", "Al defenderse"] }): string {
  const f = filasDeObjeto(nombre, usos, s, { que })[0];
  const x = f && leerEfecto(f["¿Qué efecto?"]).formula;
  if (!x) throw new Error(`La tabla de ${nombre} no tiene «${que}» con su número.`);
  return x;
}
/** Las fórmulas de un efecto con su corchete, para `formulaDe`: «[MINTx1]». */
export const corchete = (nombre: string, que: string, usos: readonly UsoDeObjeto[]): string => `[${formulaDeObjeto(nombre, que, usos)}]`;
export const esUnaDe = (f: FilaTabla): boolean => conMatiz(f, "Solo una");

/** Las armas de un par que se usan sueltas: de qué salen y cuántas trae cada par («¿Cuántos trae?»). */
const PIEZAS: Record<string, string> = { "espada kunai": "Espadas Kunai", "cadenas de las espadas kunai": "Espadas Kunai", "oishi no ha: una espada": "Ōishi no ha", "cadenas de oishi no ha": "Ōishi no ha" };
export const parDe = (nombre: string): string | null => PIEZAS[clave(nombre)] ?? null;
export const cuantasTrae = (nombre: string): number => Number(pregunta(objetoDeTabla(nombre), "¿Cuántos trae?")) || 1;
/** Se unen a otras armas empuñadas para llegar más lejos (Unir Arma). */
export const esCadena = (nombre: string): boolean => !!objetoDeTabla(nombre)?.efectos.some((f) => f["¿Qué efecto?"] === "Unir Arma");
/** Las piezas sueltas, para el catálogo de uso: su nombre, su Tamaño y lo que hacen. */
export const piezasDe = (par: string): { nombre: string; tamano: 1 | 2 | 3; efectos: string[] }[] =>
  objetosDeTabla().filter((t) => parDe(t.nombre) === par).map((t) => ({ nombre: t.nombre, tamano: tamanoDeObjeto(t.nombre)!, efectos: t.efectos.flatMap((f) => comoEfecto(f) ?? []) }));
