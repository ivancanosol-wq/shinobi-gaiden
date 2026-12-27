/**
 * Combate: Fukumimizu No Tsubo (ABUR302E; Ivan, 27-12-2026), la vasija de los Aburame.
 *
 * - Guarda otros tantos enjambres como su Tenketsu, que no se regeneran. Al usarla por primera vez en el combate se
 *   dice qué lleva, y ya no cambia: una raza nueva o los mismos insectos del cuerpo.
 * - Misma raza: es la reserva. Sin gastar nada, al acabar cada turno repone los que hayan muerto (`reponerDeLaVasija`).
 * - Otra raza: cambiar los del cuerpo por los de la vasija gasta el turno completo (`cambiarRaza`). Los que estaban
 *   pegados vuelven, y hasta que acaba el turno ni atacan, ni defienden, ni los para Tate (`cambiaEnjambres`).
 * - Con los Rinkaichū solo vale de reserva (rinkaichu.ts).
 * - Cada raza hace lo suyo en vez del Bloqueo (`RAZAS`, en ../kikaichu.ts) y todas quitan visión.
 */
import { MISMA_RAZA, NORMALES, RAZAS, TSUBO, accionesDeInsectos, type Raza } from "../kikaichu.js";
import { accionesMaximas } from "./acciones.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { despegar } from "./kikaichu.js";

export interface Vasija {
  valor: number;
  max: number;
  /** La raza que hay dentro ahora; sin ella, los normales. */
  raza?: Raza;
  /** Los mismos que en el cuerpo: solo repone. */
  reserva?: true;
}

const nombreDe = (r: Raza | undefined): string => r ?? NORMALES;

/** Lo que puede hacer ahora con ella; vacío si no la tiene o ya solo es la reserva. */
export function formasDeVasija(id: string, especialidades: string[], p?: Participante | null): string[] {
  if (id !== TSUBO || !especialidades.includes(TSUBO)) return [];
  if (p?.rinkaichu) return p.vasija ? [] : [MISMA_RAZA];
  if (!p?.vasija) return [...Object.keys(RAZAS), MISMA_RAZA];
  return p.vasija.reserva ? [] : [nombreDe(p.vasija.raza)];
}

/** Antes de pagar. */
export function motivoVasija(p: Participante, id: string, variante?: string | null): string | null {
  if (id !== TSUBO) return null;
  if (p.recursos?.Enjambres?.aLaVez === undefined || !p.especialidades?.includes(TSUBO)) return `${p.nombre} no tiene Fukumimizu No Tsubo.`;
  const formas = formasDeVasija(id, p.especialidades, p);
  if (!formas.length) return `La vasija de ${p.nombre} lleva los mismos insectos que su cuerpo: repone sola los que mueren.`;
  if (!variante || !formas.includes(variante)) return p.vasija ? `En la vasija de ${p.nombre} hay ahora ${formas[0]!.toLowerCase()}: di variante «${formas[0]}».` : `Di qué lleva la vasija de ${p.nombre} en «variante»: ${formas.join(", ")}.`;
  const cuesta = accionesDeInsectos(id, variante)!;
  return accionesMaximas(p) - (p.acciones ?? 0) < cuesta ? `Cambiar los insectos del cuerpo por los de la vasija gasta el turno completo (${cuesta} acciones), y a ${p.nombre} no le quedan.` : null;
}

/** Al usarla. */
export function usarVasija(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  const r = p.recursos?.Enjambres;
  if (!c || t.id !== TSUBO || !r || !t.variante) return [];
  if (t.variante === MISMA_RAZA) {
    p.vasija = { valor: r.max, max: r.max, reserva: true };
    return [`La vasija de ${p.nombre} lleva ${r.max} enjambres de los mismos: al acabar cada turno repone los que hayan muerto.`];
  }
  const sale = p.vasija ?? { valor: r.max, max: r.max, raza: t.variante as Raza };
  const vuelven = despegar(c, p);
  p.vasija = { valor: r.valor, max: r.max, ...(p.razaKikaichu ? { raza: p.razaKikaichu } : {}) };
  r.valor = sale.valor;
  if (sale.raza) p.razaKikaichu = sale.raza;
  else delete p.razaKikaichu;
  p.cambiaEnjambres = true;
  return [
    ...vuelven,
    `${p.nombre} cambia los insectos de su cuerpo por los de la vasija: ahora manda ${nombreDe(sale.raza).toLowerCase()} (${r.valor}/${r.max}). ${sale.raza ? `En vez de Bloqueo, ${RAZAS[sale.raza].valor} ${RAZAS[sale.raza].tipo} por enjambre. ` : ""}Hasta que acabe el turno no atacan ni defienden.`,
  ];
}

/** Al acabar el turno: la reserva repone los muertos, y los recién cambiados ya pueden actuar. */
export function vasijaAlFinal(p: Participante): string[] {
  delete p.cambiaEnjambres;
  const r = p.recursos?.Enjambres;
  if (!r || !p.vasija?.reserva) return [];
  const n = Math.min(p.vasija.valor, r.max - r.valor);
  if (n <= 0) return [];
  r.valor += n;
  p.vasija.valor -= n;
  return [`La vasija de ${p.nombre} repone ${n} enjambre${n === 1 ? "" : "s"} (${r.valor}/${r.max}; en la vasija quedan ${p.vasija.valor}).`];
}
