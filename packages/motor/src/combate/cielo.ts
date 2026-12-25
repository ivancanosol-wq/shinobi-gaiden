/**
 * Combate: Hiru To Yoru (SHOK003R; Ivan, 24-12-2026: que cambie la hora en su zona). Mientras lo mantiene, en
 * [MCCKx10] m alrededor de donde estaba al lanzarlo es de noche si era de día (también al amanecer o al
 * anochecer) y de día si era de noche: para la vista, los efectos Hiru y Yoru, Hinoiri y las sombras.
 *
 * Decisiones de Claude: la zona no se mueve con él, mide como mucho los 100 m de su texto y empieza en cuanto lo
 * lanza (sus 2 segundos caben en el turno). Bajo tierra o en una cueva no hay cielo que cambiar.
 */
import type { Combate, MomentoEscena, Participante, TecnicaLanzada } from "./base.js";
import { buscarParticipante, normal } from "./preparar.js";

export const HIRU_TO_YORU = "SHOK003R";
const RADIO_MAXIMO = 100;

export interface Bola {
  de: string;
  tecnica: string;
  x: number;
  y: number;
  radio: number;
}

/** Las que siguen encendidas: se apagan al dejar de mantenerlas. */
export const bolasDe = (c: Combate): Bola[] => (c.bolas ?? []).filter((b) => buscarParticipante(c, b.de)?.mantenidas.some((m) => m.id === HIRU_TO_YORU));

/** La hora en ese punto, sin contar cuevas. */
export function momentoEn(c: Combate, p: { x: number; y: number } | undefined): MomentoEscena | undefined {
  const m = c.escena?.momento;
  if (!m || m === "sin_cielo" || !p || !bolasDe(c).some((b) => Math.hypot(b.x - p.x, b.y - p.y) <= b.radio + 0.05)) return m;
  return m === "noche" ? "dia" : "noche";
}

/** Al lanzarla. Su Radio es el de la zona, no un ataque. */
export function lanzarBola(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (t.id !== HIRU_TO_YORU) return [];
  const radio = Math.min(RADIO_MAXIMO, t.efectos.find((e) => normal(e.tipo).trim() === "de radio")?.valor ?? 0);
  t.efectos = t.efectos.filter((e) => normal(e.tipo).trim() !== "de radio");
  if (!c || !p.pos || radio <= 0) return [];
  c.bolas = [...bolasDe(c).filter((b) => b.de !== p.nombre), { de: p.nombre, tecnica: t.nombre, x: p.pos.x, y: p.pos.y, radio }];
  const m = c.escena?.momento;
  return [m && m !== "sin_cielo" ? `en ${radio} m a la redonda se hace ${m === "noche" ? "de día" : "de noche"} mientras la mantenga` : `cambia la hora en ${radio} m a la redonda; marca la escena (momento) para que el motor lo aplique`];
}
