/**
 * Clones ilusorios del Bunshin No Jutsu (GENBUN; Ivan, 18-12-2026: «el Sharingan ve si los clones
 * son falsos», «acotado a lo que he dicho»). El motor solo cuenta cuántos tiene cada uno:
 * - al lanzar el Bunshin, los de su nivel («2 clones», «5 clones»…), que sustituyen a los anteriores;
 * - el narrador ataca a uno con `resolver_ataque` y objetivo «clon de X»: el clon se desvanece y,
 *   si el Bunshin lo dice («[MINTx1] de Confusión a quien ataque a uno de ellos»), el atacante sufre
 *   esa Confusión; el ataque se gasta;
 * - con el Sharingan activo no se ataca a un clon por error (su texto: «distingue los clones del
 *   original»): el golpe va al original. El Byakugan no los distingue (Ivan, 18-12-2026).
 * Ni Vida ni posición: no son participantes.
 */
import { efectosAlCuerpo, recibir, type ResultadoAtaque } from "./ataque.js";
import { conPendiente, type Combate, type Participante, type TecnicaLanzada } from "./base.js";
import { buscarParticipante } from "./preparar.js";

export const CLONES_ILUSORIOS = ["GENBUN"];
export const SHARINGAN = ["UCHI101B", "UCHI102B"];

/** Lanzar un Bunshin: apunta sus clones. */
export function crearClones(p: Participante, t: TecnicaLanzada): string[] {
  if (!CLONES_ILUSORIOS.includes(t.id.replace(/:.*$/, ""))) return [];
  const texto = t.efectos.map((e) => (e.valor !== null ? `${e.valor} ${e.tipo}` : e.tipo)).join(" - ");
  const cantidad = Number(/(\d+)\s+clones\b/i.exec(texto)?.[1] ?? 0);
  if (!cantidad) return [];
  const confusion = Number(/(\d+)\s+de\s+confusi[oó]n\s+a\s+quien\s+ataque/i.exec(texto)?.[1] ?? 0);
  p.clones = { tecnica: t.nombre, cantidad, ...(confusion ? { confusion } : {}) };
  return [`${p.nombre} tiene ${cantidad} clones ilusorios (${t.nombre}): quien no los distinga puede atacar a uno (resolver_ataque con objetivo «clon de ${p.nombre}»).`];
}

/** «clon de X» o «clones de X» como objetivo. */
export const objetivoClon = (nombre: string) => /^clon(?:es)?\s+de\s+(.+)$/i.exec(nombre.trim())?.[1]?.trim() ?? null;

export function atacarClon(
  c: Combate,
  nombreAtacante: string,
  nombreDueño: string,
  opciones: { tecnica?: string; respuesta?: string },
): ResultadoAtaque | { motivo: string } {
  const a = buscarParticipante(c, nombreAtacante);
  const o = buscarParticipante(c, nombreDueño);
  if (!a || !o) return { motivo: `No encuentro a ${a ? nombreDueño : nombreAtacante} en el combate.` };
  if (!o.clones?.cantidad) return { motivo: `${o.nombre} no tiene clones.` };
  if (a.mantenidas.some((m) => SHARINGAN.includes(m.id))) {
    return { motivo: `${a.nombre} tiene el Sharingan activo y distingue los clones del original: resuelve el ataque contra ${o.nombre}.` };
  }
  return conPendiente(c, a, o, opciones, () => {
    const t = a.ultima;
    o.clones!.cantidad -= 1;
    const quedan = o.clones!.cantidad;
    const confusion = o.clones!.confusion ?? 0;
    if (quedan <= 0) delete o.clones;
    const efectos = confusion ? efectosAlCuerpo([{ valor: confusion, tipo: "de Confusión" }], "clon") : [];
    const r = efectos.length ? recibir(a, 0, efectos) : { efectos: [] };
    const nombreT = t ? ` con ${t.nombre}` : "";
    return {
      resumen: `${a.nombre} ataca a un clon de ${o.nombre}${nombreT}: se desvanece${confusion ? ` y ${a.nombre} queda confuso (${confusion} de Confusión)` : ""}. ${quedan > 0 ? `Le quedan ${quedan}.` : "No le quedan clones."}`,
      daño: 0,
      receptor: efectos.length ? a.nombre : null,
      ...r,
    } as ResultadoAtaque;
  });
}
