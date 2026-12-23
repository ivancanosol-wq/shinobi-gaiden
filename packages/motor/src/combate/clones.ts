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
import { CLON_CORROSIVO } from "./babas.js";
import { dañoDe } from "./medidores.js";
import { CLON_DE_ARENA } from "./satetsu.js";
import { METROS_CUERPO } from "../alcances.js";
import { esCuerpoACuerpo } from "./posiciones.js";
import { buscarParticipante, valorDe } from "./preparar.js";

export const CLONES_ILUSORIOS = ["GENBUN"];
export const SHARINGAN = ["UCHI101B", "UCHI102B"];

/** Lanzar un Bunshin: apunta sus clones. */
export function crearClones(p: Participante, t: TecnicaLanzada): string[] {
  // Doton: Kage Bunshin a nivel 4 (KONDOT; Ivan, 22-12-2026): su clon daña al deshacerse a quien lo destruye de cerca.
  const barro = valorDe(t.efectos, /^de dano al deshacerse$/);
  if (barro > 0) {
    p.clones = { tecnica: t.nombre, cantidad: 1, barro: { ...t, efectos: [{ valor: barro, tipo: "de Daño" }] } };
    return [`${p.nombre} tiene un clon de barro (${t.nombre}): se ataca con resolver_ataque y objetivo «clon de ${p.nombre}»; quien lo destruya a ${METROS_CUERPO} m o menos recibe ${barro} de Daño.`];
  }
  // Iryo Kage Bushin (INBA102E, babas.ts): clones que corroen a quien tocan.
  if (t.id === CLON_CORROSIVO) {
    const cantidad = t.golpes ?? 1;
    p.clones = { tecnica: t.nombre, cantidad, corrosivo: true, barro: { ...t, efectos: t.efectos.map((e) => ({ ...e })) } };
    return [`${p.nombre} tiene ${cantidad} clon${cantidad > 1 ? "es" : ""} de ${t.nombre}: cada uno ataca con resolver_ataque (tecnica «${t.id}») y se deshace al tocar; el que no toque sigue en pie. A un clon se le ataca con objetivo «clon de ${p.nombre}»`];
  }
  // Sabaku Bunshin (JIKI201E, satetsu.ts): uno, con Resistencia propia.
  if (t.id === CLON_DE_ARENA) {
    const vida = valorDe(t.efectos, /^de resistencia del clon$/);
    p.clones = { tecnica: t.nombre, cantidad: 1, arena: true, vida };
    return [`${p.nombre} tiene un clon de arena con ${vida} de Resistencia (${t.nombre}): se ataca con objetivo «clon de ${p.nombre}»; solo usa jutsus del clan y de cerca (3 m) se ve que es de arena.`];
  }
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
  // El de barro es sólido: con el Sharingan también se le puede atacar a propósito.
  if (!o.clones.barro && !o.clones.arena && a.mantenidas.some((m) => SHARINGAN.includes(m.id))) {
    return { motivo: `${a.nombre} tiene el Sharingan activo y distingue los clones del original: resuelve el ataque contra ${o.nombre}.` };
  }
  return conPendiente(c, a, o, opciones, () => {
    const t = a.ultima;
    if (o.clones!.arena) {
      const daño = t ? dañoDe(t) : 0;
      const queda = (o.clones!.vida ?? 0) - daño;
      if (queda > 0) o.clones!.vida = queda;
      else delete o.clones;
      return { resumen: `${a.nombre} golpea al clon de arena de ${o.nombre} con ${daño} de daño: ${queda > 0 ? `le quedan ${queda} de Resistencia` : "se deshace y su Unidad de Satetsu queda libre"}.`, daño: 0, receptor: null, efectos: [] };
    }
    o.clones!.cantidad -= 1;
    const quedan = o.clones!.cantidad;
    const confusion = o.clones!.confusion ?? 0;
    const barro = o.clones!.barro;
    const corrosivo = o.clones!.corrosivo;
    if (quedan <= 0) delete o.clones;
    const efectos = confusion ? efectosAlCuerpo([{ valor: confusion, tipo: "de Confusión" }], "clon") : [];
    const r = efectos.length ? recibir(a, 0, efectos) : { efectos: [] };
    const nombreT = t ? ` con ${t.nombre}` : "";
    if (barro) {
      const cerca = !!t && esCuerpoACuerpo(t);
      const daño = cerca ? valorDe(barro.efectos, /^de dano$/) : 0;
      return {
        resumen: `${a.nombre} destruye ${corrosivo ? "un clon" : "el clon de barro"} de ${o.nombre}${nombreT}: ${cerca ? `${corrosivo ? "su baba corrosiva" : "al deshacerse"} le cae encima y recibe ${daño} de daño` : `se deshace lejos de ${a.nombre} y no le daña`}.`,
        daño,
        receptor: cerca ? a.nombre : null,
        ...(cerca ? recibir(a, daño, [], barro) : { efectos: [] }),
      } as ResultadoAtaque;
    }
    return {
      resumen: `${a.nombre} ataca a un clon de ${o.nombre}${nombreT}: se desvanece${confusion ? ` y ${a.nombre} queda confuso (${confusion} de Confusión)` : ""}. ${quedan > 0 ? `Le quedan ${quedan}.` : "No le quedan clones."}`,
      daño: 0,
      receptor: efectos.length ? a.nombre : null,
      ...r,
    } as ResultadoAtaque;
  });
}
