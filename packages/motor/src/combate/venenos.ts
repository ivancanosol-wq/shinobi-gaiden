/**
 * Combate: veneno que escala con los otros venenos del rival (Hyaku-Biki No Doku Kumo, INAR201E;
 * Ivan, 21-12-2026).
 *
 * - Al lanzarla, cubre de veneno lo que toque quien la lanza: armas cortantes, su invocación o sus
 *   garras (las de quienes nombre el narrador en `aliados`; si no, las suyas), durante 5 turnos.
 *   Se cobra por arma con `cantidad` (unidades.ts: «55 de Chakra por arma»).
 * - Solo actúa por cortes o clavadas (`cortaOClava`) que llegan al cuerpo. Por cada otro veneno
 *   que tenga el golpeado (Daño por Turno de veneno de otra técnica), +[X] de Daño por Turno y
 *   −[Y] de Velocidad, hasta el máximo de su texto, durante los turnos que dice «en el cuerpo».
 *   Sin otros venenos no hace nada (lectura literal del texto; Ivan, 21-12-2026).
 *
 * Por patrón, no por ID: lo reconoce la línea de Efecto.
 */
import { aplicarEfecto, type ResultadoAtaque } from "./ataque.js";
import type { Combate, EfectoActivo, Participante, TecnicaLanzada } from "./base.js";
import { cortaOClava } from "./resistencias.js";
import { normal } from "./preparar.js";

const ESCALA =
  /veneno escala segun cuantos venenos mas tenga el rival: por cada uno, \+(\d+) de dano por turno y [−-](\d+) de velocidad \(maximo (\d+)\)\. dura (\d+) turnos en el cuerpo/;
/** «Dura 5 turnos y sólo actúa por cortes o clavadas» (texto de la técnica, fuera del Efecto). */
const TURNOS_EN_ARMAS = 5;
export const VENENO_QUE_ESCALA = "Veneno que escala";

/** Lo que da la técnica, si es de este patrón. */
function escalaDe(t: TecnicaLanzada) {
  for (const e of t.efectos) {
    const m = ESCALA.exec(normal(e.tipo));
    if (m) return { daño: Number(m[1]), velocidad: Number(m[2]), maximo: Number(m[3]), enCuerpo: Number(m[4]), turnos: TURNOS_EN_ARMAS };
  }
  return null;
}

/** Al lanzarla: las armas de quien la recibe quedan cubiertas de veneno. */
export function cubrirDeVeneno(c: Combate | undefined, p: Participante, t: TecnicaLanzada, aliados?: Participante[]): string[] {
  const v = escalaDe(t);
  if (!v) return [];
  // «Pone las manos sobre armas cortantes, su invocación o sus garras» (Ivan, 21-12-2026: lo que diga
  // el texto): lo que toque, cada arma a 55 de Chakra. Claude nombra en `aliados` a quienes llevan
  // las armas tocadas (su invocación, un compañero o él mismo); si no nombra a nadie, las suyas.
  void c;
  const quienes = aliados?.length ? aliados : [p];
  for (const q of quienes) {
    q.efectos = [
      ...q.efectos.filter((x) => !(x.nombre === VENENO_QUE_ESCALA && x.origen === t.id)),
      { nombre: VENENO_QUE_ESCALA, valor: v.daño, nivel: null, turnos: v.turnos, origen: t.id, tecnica: t.nombre, escala: { velocidad: v.velocidad, maximo: v.maximo, turnos: v.enCuerpo } },
    ];
  }
  return [
    `${t.nombre}: las armas de ${quienes.map((x) => x.nombre).join(", ")} quedan envenenadas ${v.turnos} turnos; cada corte o clavada que llegue al cuerpo da, por cada otro veneno del golpeado (máximo ${v.maximo}), ${v.daño} de Daño por Turno y ${v.velocidad} de Reducción de Velocidad durante ${v.enCuerpo} turnos`,
  ];
}

/** Otros venenos del golpeado: Daño por Turno de veneno de técnicas distintas. */
export function otrosVenenos(p: Participante, salvo: string): number {
  return new Set(p.efectos.filter((e) => e.nombre === "Daño por Turno" && e.veneno && e.origen !== salvo).map((e, i) => e.origen ?? `sin-${i}`)).size;
}

/** Tras un golpe resuelto: si corta o clava y llega al cuerpo, el veneno escala. Devuelve la frase o null. */
export function golpeDeVeneno(c: Combate, atq: Participante, obj: Participante, t: TecnicaLanzada, r: ResultadoAtaque): string | null {
  void c;
  if (r.receptor !== obj.nombre || atq === obj || !(r.daño > 0 || r.efectos.length)) return null;
  const capa = atq.efectos.find((e) => e.nombre === VENENO_QUE_ESCALA && e.escala);
  if (!capa || !cortaOClava(t)) return null;
  const n = Math.min(capa.escala!.maximo, otrosVenenos(obj, capa.origen!));
  if (n === 0) return `${capa.tecnica}: ${obj.nombre} no tiene otros venenos y el veneno no hace nada.`;
  const turnos = capa.escala!.turnos;
  const daño: EfectoActivo = { nombre: "Daño por Turno", valor: capa.valor * n, nivel: null, turnos, origen: capa.origen, tecnica: capa.tecnica, veneno: true };
  const vel: EfectoActivo = { nombre: "Reducción de Velocidad", valor: capa.escala!.velocidad * n, nivel: null, turnos, origen: capa.origen, tecnica: capa.tecnica };
  aplicarEfecto(obj, daño);
  aplicarEfecto(obj, vel);
  return `${capa.tecnica}: ${n} veneno${n > 1 ? "s" : ""} más en ${obj.nombre}: ${daño.valor} de Daño por Turno (veneno) y ${vel.valor} de Reducción de Velocidad durante ${turnos} turnos.`;
}
