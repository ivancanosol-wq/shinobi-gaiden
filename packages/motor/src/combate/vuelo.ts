/**
 * «Volando» (Ivan, 23-12-2026: «todo lo que vuele pasa por encima de obstáculos y cables», «podría
 * aplicar como un estado o efecto positivo»). Es un efecto que dan las técnicas que hablan de volar:
 * quien lo tiene va en línea recta por encima de los obstáculos, no toca hilos ni pisa trampas; un
 * empuje sí lo estampa contra ellos (Ivan). Dura lo que se mantenga la técnica.
 *
 * Las invocaciones que vuelan siempre (murciélagos y aves) y los seres alados lo llevan en `vuela`.
 * Los jutsus hechos de criaturas que vuelan (abejas, insectos Aburame, aves, murciélagos) también pasan por encima;
 * los proyectiles corrientes, no: se paran en lo que haya en medio (decisión de Claude).
 */
import { cuerpoParado } from "./alterados.js";
import type { EfectoCalculado } from "../pasivas.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { atributosEnCombate, normal } from "./preparar.js";
import { obstaculoEntre, type ElementoMapa } from "./posiciones.js";
import type { Punto } from "./ruta.js";

export const VOLANDO = "Volando";

const VUELO = /^de (reduccion de )?velocidad en vuelo$/;

/** «[X] de Velocidad en Vuelo» suma X a la Velocidad mientras vuela; «Reducción de…», la resta. */
export function velocidadEnVuelo(e: EfectoCalculado): number | null {
  const m = VUELO.exec(normal(e.tipo).trim());
  if (!m || e.valor === null) return null;
  return m[1] ? -e.valor : e.valor;
}

/** Técnicas que hacen volar sin decir «Velocidad en Vuelo» en su Efecto, y a cuántos llevan además del usuario. */
const DE_VUELO: Record<string, { variante?: RegExp; nombre?: RegExp; nivel?: number; turnos?: number; pasajeros?: number; soloAliado?: true }> = {
  AKIM101E: {}, // Chō Mōdo: sus alas de mariposa (Ivan, 26-12-2026)
  HEIZ303E: {}, // Kiri Hishō
  JIKI202E: { pasajeros: Infinity }, // Sabaku Fuyū
  TOKA303E: { variante: /musoku/ }, // Musoku Ryu
  INAV003R: { pasajeros: 1 }, // Fushichō No Hikō: con la mejora Pasajero (`pasajero`)
  INAV103E: { turnos: 1 }, // Sanran Karasu
  INMU303E: {}, // Kagemanto
  KUJA102E: {}, // Kujaku Myōhō, Yoku
  EMAK103E: { pasajeros: 1 }, // Kyodaina Taka
  SUNFUU: { nombre: /\(suketo\)/ }, // Suketo, patinaje sobre el aire
  IWADOT: { nivel: 2, turnos: 2, pasajeros: 1, soloAliado: true }, // Keijūgan
};

export const PLATAFORMA = "JIKI202E";

/** Familias de invocaciones que «vuelan siempre» (tecnicas-invocaciones.md). */
export const familiaQueVuela = (familia: string): boolean => /^(murcielagos|aves)\b/.test(normal(familia).trim());

/** Está volando: con el efecto, o porque es una criatura que vuela. Congelado, dormido o de piedra, no (alterados.ts). */
export const enVuelo = (p: Participante): boolean => (!!p.invocacion?.vuela || p.efectos.some((e) => e.nombre === VOLANDO)) && !cuerpoParado(p);

export function ponerVolando(q: Participante, de: { origen: string; tecnica: string; dueño?: string; turnos?: number; valor?: number }): void {
  quitarVolando(q, de.origen);
  q.efectos.push({ nombre: VOLANDO, valor: de.valor ?? 0, nivel: null, turnos: de.turnos ?? null, origen: de.origen, tecnica: de.tecnica, ...(de.dueño ? { de: de.dueño } : {}) });
}

export function quitarVolando(p: Participante, origen: string): void {
  p.efectos = p.efectos.filter((e) => !(e.nombre === VOLANDO && e.origen === origen));
}

/** Moguragakure No Jutsu: mientras lo mantiene está dentro de la tierra. */
export const MOGURA = "DOTO003R";
export const bajoTierra = (p: Participante): boolean => p.mantenidas.some((m) => m.id === MOGURA);

/** Al lanzar una técnica de vuelo: «Volando» a quien la usa y a quienes lleve (`aliados`). */
export function echarAVolar(p: Participante, t: TecnicaLanzada, mantenida: boolean, aliados?: Participante[]): string[] {
  const r = DE_VUELO[t.id];
  // Alas doradas: su aumento sustituye al normal del Fushichō.
  if (t.efectos.some((e) => /a cualquier altura/.test(normal(e.tipo)))) t.efectos = t.efectos.filter((e) => !/ en altura$/.test(normal(e.tipo).trim()));
  const vale = r ? (!r.variante || r.variante.test(normal(t.variante ?? ""))) && (!r.nombre || r.nombre.test(normal(t.nombre))) && (r.nivel === undefined || r.nivel === t.nivel) : t.efectos.some((e) => velocidadEnVuelo(e) !== null);
  if (!vale || (!mantenida && !r?.turnos)) return [];
  const caben = t.id === "INAV003R" && !t.pasajero ? 0 : (r?.pasajeros ?? 0);
  const otros = [...new Set(aliados ?? [])].filter((q) => q !== p).slice(0, caben);
  const van = r?.soloAliado ? otros : [p, ...otros];
  // Sabaku Fuyū: se desplaza a su Control de Chakra, −10 por cada persona que lleve, él incluido.
  const valor = t.id === PLATAFORMA ? Math.max(1, atributosEnCombate(p).CCK - 10 * van.length) : 0;
  for (const q of van) ponerVolando(q, { origen: t.id, tecnica: t.nombre, valor, ...(mantenida ? { dueño: p.nombre } : { turnos: r!.turnos! }) });
  return van.length ? [`${van.map((q) => q.nombre).join(" y ")}: Volando${mantenida ? " mientras se mantenga" : r!.turnos === 1 ? " este turno" : ` ${r!.turnos} turnos`} (pasa por encima de obstáculos, hilos y trampas)`] : [];
}

/** Vuelan «con ventaja de Velocidad», a cualquier altura (Ivan, 23-12-2026): alas Kamizuru y Musoku Ryu. */
const CON_VENTAJA = ["KAMI003R", "TOKA303E"];
/** La abeja gigante de Suzumebachi, que «se mueve con ventaja de Velocidad». */
const KYODAIBACHI = "KAMI303E";

/** Qué vuelo le da ventaja de Velocidad en ese ataque, o null. */
export function ventajaVolando(p: Participante, t: Pick<TecnicaLanzada, "id" | "nombre">): string | null {
  if (t.id === KYODAIBACHI) return t.nombre;
  return p.efectos.find((e) => e.nombre === VOLANDO && CON_VENTAJA.includes(e.origen ?? ""))?.tecnica ?? null;
}

/** Jutsus hechos de criaturas que vuelan: abejas, insectos de los Aburame (Ivan, 23-12-2026), aves, murciélagos, bichos y serpientes de chakra. */
const VUELAN = new Set([
  "ABUR101B", "ABUR001R", "ABUR201E", "ABUR202E", "KAMI101B", "KAMI101E", "KAMI103E", "KAMI303E", "AMAG201E", "NAGA201E", "EMAK001R", "EMAK101E", "EMAK102E",
  "INMU102E", "INMU203E", "INAV001R", "SPMU301E",
]);

export const vuelaSola = (t: Pick<TecnicaLanzada, "id" | "variante" | "arrojadas">): boolean => VUELAN.has(t.id) || (t.id === "KAMI001R" && /shippu/.test(normal(t.variante ?? ""))) || (!!t.arrojadas?.length && t.arrojadas.every((a) => /^(enjambre|kikaichu)/.test(normal(a).trim())));

/** El obstáculo que tapa esa técnica entre dos puntos; lo que vuela pasa por encima. */
export const obstaculoPara = (c: Combate, t: Pick<TecnicaLanzada, "id" | "variante" | "arrojadas">, a: Punto, b: Punto, sinContar?: (e: ElementoMapa) => boolean): ElementoMapa | null => (vuelaSola(t) ? null : obstaculoEntre(c, a, b, sinContar));
