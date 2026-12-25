/**
 * Combate: Confusiones que solo dice el texto de la técnica, y los efectos de las ilusiones (Ivan,
 * 23-12-2026: «si hay más técnicas que causen confusión, que la apliquen»). Las demás salen de su
 * línea de Efecto (efectosAlCuerpo).
 *
 * - Lo que deja una ilusión o un control mental que no hace daño (Confusión, Parálisis, Reducciones…)
 *   se pone al perder la comparativa (resistir_control): caerEnSusEfectos.
 * - Hachi No Tsubasa Ni (KAMI003R) y Nigeki Kessatsu (AMAG101E): a quien reciben su golpe.
 * - Bachi (RAKA101E): «a la cabeza deja Confuso»; en la cabeza, con un crítico, como Funshashiki.
 * - Sairento Kiringu (TERU001R): mientras la mantiene, sus golpes cuerpo a cuerpo desde un punto ciego.
 * - Kyōatsu Tenka (TERU102E): fuera del estado Oculto, cada ofensiva que llega; es Control Mental y
 *   se resiste solo (Inteligencia contra Destreza, 13.8).
 * - Jikan No Kōsei (UCHI102E): las ilusiones hechas con el Sharingan añaden la Confusión básica.
 * - Shinten Kugutsu Jūin (YAMA202E): una carga por turno, todas de golpe al acabar.
 * - Sekai No Ishi (YIN101E), Sasayaki No Mure (YIN201E) y Oshoke (YANG302E): una vez por combate a cada uno.
 *
 * Decisiones de Claude: donde el texto no da número, [MINTx1], que es lo que lleva cualquier técnica
 * de Confusión sin mejoras; un golpe «desde el estado Oculto» es el que el rival no ha visto venir.
 */
import { calcularFormula } from "../pasivas.js";
import { esCritico } from "../dados.js";
import { aplicarEfecto, conKugiri, efectosAlCuerpo, type ResultadoAtaque } from "./ataque.js";
import type { EfectoActivo, Participante, TecnicaLanzada } from "./base.js";
import { SHARINGAN } from "./clones.js";
import { resistir } from "./comparativas.js";
import { dañoDe } from "./medidores.js";
import { esCuerpoACuerpo } from "./posiciones.js";
import { atributosEnCombate, nivelIntensidad, valorDe } from "./preparar.js";
import { conResistencias } from "./resistencias.js";

const KIRINGU = "TERU001R";
const TENKA = "TERU102E";
const KOSEI = "UCHI102E";
const JUIN = "YAMA202E";
const SHINTENSHIN = "YAMA101B";
const UNA_VEZ = ["YIN101E", "YIN201E", "YANG302E"];
const comoId = (t: TecnicaLanzada) => t.como ?? t.id;
export const CONCIENCIA = "Conciencia encerrada";
const DE_CONFUSION = /^de confusion$/;

const suma = (a: Participante) => calcularFormula("MINTx1", atributosEnCombate(a)) ?? 0;

function confundir(o: Participante, valor: number, t: { id: string; nombre: string }): string | null {
  const nivel = nivelIntensidad(valor);
  if (!nivel) return null;
  aplicarEfecto(o, { nombre: "Confusión", valor, nivel, turnos: null, origen: t.id, tecnica: t.nombre });
  return `${t.nombre} deja a ${o.nombre} con Confusión de nivel ${nivel} (Sigilo ${o.cuerpoActual.sigilo}).`;
}

/** Sairento Kiringu se activa en uno mismo: no se resuelve contra nadie. */
export const confundeAlGolpear = (t: Pick<TecnicaLanzada, "id">): boolean => t.id === KIRINGU;

/** «Solo una vez por combate a cada objetivo». */
export const motivoUnaVez = (o: Participante, t: TecnicaLanzada | null | undefined): string | null =>
  t && o.yaConfundido?.includes(comoId(t)) ? `${t.nombre} ya afectó a ${o.nombre} en este combate: no le hace nada otra vez.` : null;
export function apuntarUnaVez(o: Participante, t: TecnicaLanzada): void {
  if (UNA_VEZ.includes(comoId(t))) o.yaConfundido = [...new Set([...(o.yaConfundido ?? []), comoId(t)])];
}

/** Tras un golpe resuelto. `oculto`: el rival no lo ha visto venir; `espalda`: desde un punto ciego. */
export function confundirAlGolpear(atq: Participante, obj: Participante, t: TecnicaLanzada, r: ResultadoAtaque, perdida: number, oculto: boolean, espalda: boolean): string | null {
  if (r.receptor !== obj.nombre) return null;
  apuntarUnaVez(obj, t);
  if (perdida <= 0) return null;
  const frases: (string | null)[] = [];
  const enLaCabeza = t.id === "RAKA101E" && r.dado !== undefined && esCritico(r.dado);
  if (enLaCabeza || t.id === "AMAG101E" || (t.id === "KAMI003R" && dañoDe(t) > 0)) frases.push(confundir(obj, suma(atq), t));
  const kiringu = atq.mantenidas.find((m) => m.id === KIRINGU);
  if (kiringu && (oculto || espalda) && esCuerpoACuerpo(t)) frases.push(confundir(obj, valorDe(kiringu.efectos ?? [], DE_CONFUSION) || suma(atq), kiringu));
  if (atq.especialidades?.includes(TENKA) && !oculto && dañoDe(t) > 0 && resistir(atq, obj, "control_mental").gana === "atacante")
    frases.push(confundir(obj, suma(atq), { id: TENKA, nombre: "Kyōatsu Tenka" }));
  return frases.filter(Boolean).join(" ") || null;
}

/** Pierde la comparativa contra una ilusión o un control mental: lo que deja en el cuerpo. */
export function caerEnSusEfectos(a: Participante, o: Participante, t: TecnicaLanzada | null, ilusion: boolean): string | null {
  if (!t || (!ilusion && dañoDe(t) > 0) || t.sufrida?.includes(o.nombre)) return null;
  t.sufrida = [...(t.sufrida ?? []), o.nombre];
  apuntarUnaVez(o, t);
  const frases: string[] = [];
  if (t.id === JUIN) {
    o.efectos.push({ nombre: CONCIENCIA, valor: 0, nivel: null, turnos: null, origen: SHINTENSHIN, tecnica: t.nombre, de: a.nombre, lanzador: a.nombre, carga: valorDe(t.efectos, DE_CONFUSION) });
    return `La conciencia de ${o.nombre} queda encerrada en el cuerpo de ${a.nombre}: una carga de Confusión por turno, todas de golpe cuando acabe el Shintenshin.`;
  }
  const mantiene = a.mantenidas.some((m) => m.id === t.id) ? a.nombre : undefined;
  const efectos = conResistencias(o, conKugiri(a, o, t, efectosAlCuerpo(t.efectos, t.id, mantiene)), t);
  for (const e of efectos) aplicarEfecto(o, e);
  if (efectos.length) frases.push(`${o.nombre} sufre ${efectos.map((e) => `${e.nombre} ${e.nivel ?? e.valor}`).join(", ")}: ya está puesto, no lo resuelvas también con resolver_ataque.`);
  if (ilusion && a.especialidades?.includes(KOSEI) && a.mantenidas.some((m) => SHARINGAN.includes(m.id)) && !efectos.some((e) => e.nombre === "Confusión")) {
    const f = confundir(o, suma(a), { id: KOSEI, nombre: "Jikan No Kōsei" });
    if (f) frases.push(f);
  }
  return frases.join(" ") || null;
}
/** Ya la sufrió al perder la comparativa: el golpe no la pone otra vez. */
export const motivoYaSufrida = (o: Participante, t: TecnicaLanzada | null | undefined): string | null =>
  t?.sufrida?.includes(o.nombre) ? `${o.nombre} ya sufre ${t.nombre}: el motor puso sus efectos en resistir_control. No la resuelvas otra vez.` : null;

/** Al cerrar el turno: otra carga por seguir encerrado. */
export function cargasDeConciencia(p: Participante): void {
  for (const e of p.efectos) if (e.nombre === CONCIENCIA) e.valor += 1;
}
/** Cada conciencia vuelve a su cuerpo: las cargas, de golpe. */
export function alVolverEnSi(p: Participante, e: EfectoActivo): string | null {
  if (e.nombre !== CONCIENCIA || !e.valor) return null;
  return confundir(p, e.valor * (e.carga ?? 0), { id: JUIN, nombre: e.tecnica ?? "Shinten Kugutsu Jūin" });
}
