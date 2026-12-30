/**
 * Combate: Daño aumentado (Ivan, 30-12-2026). Quien lo lleva recibe un tanto por ciento más de cada golpe.
 *
 * Siempre es un porcentaje y varios se suman: 12 % y 20 % son un 32 %. Perder Resistencia (Bakuonpa, Kami No
 * Ame) y la zona frágil de Ai Samui son esto mismo. Sin imports de otros archivos del combate, para que nadie
 * se encuentre la constante sin cargar.
 *
 * Decisiones de Claude: aumenta lo que llega tras esquivar, bloquear o chocar, antes de que actúen las
 * armaduras; el Daño por Turno no es un golpe y no sube.
 */
import type { Participante, TecnicaLanzada } from "./base.js";

export const DAÑO_AUMENTADO = "Daño aumentado";

/** El tanto por ciento de más que recibe de esta técnica. La marca de Ryōshi No Rakuin no cuenta para la flecha que la deja. */
export const dañoAumentado = (p: Participante, t: TecnicaLanzada): number =>
  p.efectos.reduce((s, e) => s + (e.nombre === DAÑO_AUMENTADO && !(e.deOtras && e.origen === t.id) ? e.valor : 0), 0);

export function conDañoAumentado(p: Participante, t: TecnicaLanzada, daño: number): { daño: number; frase?: string } {
  const mas = daño > 0 ? dañoAumentado(p, t) : 0;
  if (!mas) return { daño };
  const queda = Math.floor((daño * (100 + mas)) / 100);
  return { daño: queda, frase: `Daño aumentado de ${p.nombre} (${mas} %): ${daño} pasan a ser ${queda}` };
}
