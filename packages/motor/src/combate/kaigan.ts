/**
 * Combate: Kaigan (TENR101B), el jutsu base de los Tenrō: «inmune a cualquier técnica que afecte
 * inherentemente a los sentimientos o al miedo» (23-12-2026). Pasiva y sin coste.
 *
 * El motor no puede leer cuáles son: van en la tabla DE_SENTIMIENTOS, por lo que dice su texto. Una
 * técnica nueva que cause miedo o emociones se añade ahí. Shironitsune No Shin (INOS203E) queda
 * fuera: enseña a la víctima su muerte, pero no dice que cause miedo.
 */
import type { Participante, TecnicaLanzada } from "./base.js";
import { normal } from "./preparar.js";

const DE_SENTIMIENTOS: Record<string, { que: string; /** Solo esta mitad de la técnica. */ variante?: RegExp; /** Solo si se resuelve con resistir_control. */ alResistir?: boolean }> = {
  ONIK203E: { que: "el pánico" },
  // Su ataque desde el sigilo es un golpe normal; el terror es la Confusión que se resiste.
  TERU103E: { que: "el terror", alResistir: true },
  YIN303E: { que: "el miedo" },
  SHIJ301E: { que: "la tristeza" },
  // Asagao Tera, la otra mitad, es para los aliados.
  MIRO301E: { que: "lo que sofoca las emociones", variante: /fuka kanjou/ },
};

/** Por qué esta técnica no le hace nada a quien tiene Kaigan, o null. */
export function motivoKaigan(o: Participante, t: TecnicaLanzada | null | undefined, resistiendo = false): string | null {
  const x = o.kaigan && t ? DE_SENTIMIENTOS[t.id] : undefined;
  if (!x || (x.alResistir && !resistiendo)) return null;
  if (x.variante && !x.variante.test(normal(t!.variante ?? ""))) return null;
  return `${o.nombre} tiene Kaigan: ${x.que} de ${t!.variante ?? t!.nombre} no le hace nada.`;
}
