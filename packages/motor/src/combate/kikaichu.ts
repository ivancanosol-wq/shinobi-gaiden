/**
 * Combate: los enjambres de los Aburame (Kikaichu, ABUR101B; Ivan, 27-12-2026: como los de los
 * Kamizuru, que ya llevaba el motor).
 *
 * - Tiene tantos como su Tenketsu y manda a la vez [MDESx1] (`recursos.Enjambres.aLaVez`, que solo
 *   llevan los Aburame). Mueren y vuelven como los Kamizuru (enjambresMuertos, atacarEnjambres).
 * - Por muchos que impacten, un solo Bloqueo por técnica.
 * - Se arrojan como un arma pequeña con cualquier técnica de Bukijutsu (armas-creadas.ts).
 * - Renunciando al Chakra que regenera ese turno, crea otro si le falta alguno (`crearEnjambre`).
 */
import { esEnjambre, GEKIDO, KIKAICHU } from "../kikaichu.js";
import type { Participante, TecnicaLanzada } from "./base.js";
import { recuperarRecurso } from "./medidores.js";
import { normal } from "./preparar.js";
import { formulaDe } from "./tecnicas.js";

/** Cuántos puede mandar ahora; null si no es un Aburame. */
export function enjambresListos(p: Participante | null | undefined): number | null {
  const r = p?.recursos?.Enjambres;
  return r?.aLaVez === undefined ? null : Math.min(r.valor, r.aLaVez);
}

export function motivoEnjambres(p: Participante, cuantos: number): string | null {
  const listos = enjambresListos(p);
  if (!cuantos || (listos !== null && cuantos <= listos)) return null;
  return listos === null ? `${p.nombre} no tiene enjambres de Kikaichū.` : `${p.nombre} puede mandar ${listos} enjambre${listos === 1 ? "" : "s"} a la vez ([MDESx1], de los ${p.recursos!.Enjambres!.valor} que le quedan).`;
}

/** Al lanzarla: los que arroja como arma, su único Bloqueo y el Gekido, que suma por cada uno. */
export function prepararEnjambres(p: Participante, t: TecnicaLanzada): string[] {
  const arrojados = (t.armas ?? []).filter(esEnjambre).length;
  if (arrojados) {
    t.enjambres = arrojados;
    if (!t.efectos.some((e) => normal(e.tipo).trim() === "de bloqueo")) t.efectos = [...t.efectos, { valor: formulaDe(p, "[MCCKx1]"), tipo: "de Bloqueo" }];
  }
  if ((!arrojados && t.id !== KIKAICHU) || !t.enjambres || !p.especialidades?.includes(GEKIDO)) return [];
  const valor = formulaDe(p, "[MCCKx1]") * t.enjambres;
  if (valor <= 0) return [];
  t.efectos = [...t.efectos, { valor, tipo: "de Daño" }];
  return [`Kikaichū No Gekido: +${valor} de Daño por ${t.enjambres === 1 ? "1 enjambre" : `${t.enjambres} enjambres`}`];
}

/** En vez de regenerar Chakra este turno. */
export function crearEnjambre(p: Participante): { motivo: string } | { enjambres: string } {
  const r = p.recursos?.Enjambres;
  if (r?.aLaVez === undefined) return { motivo: `${p.nombre} no tiene enjambres de Kikaichū.` };
  if (!recuperarRecurso(p, "Enjambres", 1)) return { motivo: `${p.nombre} ya tiene todos sus enjambres (${r.max}).` };
  return { enjambres: `${r.valor}/${r.max}` };
}
