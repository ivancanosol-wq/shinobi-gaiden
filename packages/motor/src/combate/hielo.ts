/**
 * Combate: terreno húmedo y Yukigakure (Control de Nieve, HYOT101B; Ivan, 22-12-2026: «sí»).
 *
 * El narrador marca en la escena la lluvia o la nieve («clima»). El terreno está húmedo donde
 * llueve o nieva (en una cueva no), sobre el agua del escenario, bajo ella o en el suelo de hielo (suelo-hielo.ts) y, si alguien lanza un
 * Suiton o si deja de llover o nevar, en todo el campo hasta el final del combate (decisión de
 * Claude: el texto dice que aprovechan las técnicas de otros). Sobre él, los de Yukigakure tienen
 * +5 de Control de Chakra; fuera de él no pueden usar su Hyōton.
 */
import { quitarEfecto } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { bajoElAguaDe, enAgua, enCueva, enHielo, enVuelo } from "./posiciones.js";
import { moverAumento } from "./preparar.js";
import { ajustarEscena } from "./medidores.js";
import { elementoLanzada } from "./resistencias.js";

export const CONTROL_DE_NIEVE = "HYOT101B";
/** «+5 a Control de Chakra» (HYOT101B). */
export const BONO_NIEVE = 5;
/** Sus técnicas de Hyōton: las del Nanairo Chakra no lo son. */
const HYOTON_DE_NIEVE = ["HYOT101B", "HYOT001R", "HYOT101E", "HYOT102E", "HYOT103E", "HYOT002R", "HYOT201E", "HYOT202E", "HYOT301E"];

export const llueveONieva = (c: Combate): boolean => c.escena?.clima === "lluvia" || c.escena?.clima === "nieve";

export function terrenoHumedo(c: Combate | undefined, p: Participante): boolean {
  if (!c) return false;
  if (bajoElAguaDe(c, p)) return true;
  if (enVuelo(p)) return false;
  return enAgua(c, p.pos) || enHielo(c, p.pos) || ((llueveONieva(c) || !!c.mojado) && !enCueva(c, p.pos));
}

/** Pone o quita el +5 de Control de Chakra según el terreno que pisa. */
export function ajustarNieve(c: Combate, p: Participante): string[] {
  if (!p.deEscena?.some((x) => x.id === CONTROL_DE_NIEVE)) return [];
  const previa = p.efectos.find((e) => e.nombre === "Terreno húmedo");
  if (terrenoHumedo(c, p) === !!previa) return [];
  if (previa) {
    quitarEfecto(p, previa);
    p.efectos = p.efectos.filter((e) => e !== previa);
    return [`${p.nombre} deja el terreno húmedo: pierde los ${BONO_NIEVE} de Control de Chakra (Control de Nieve).`];
  }
  const aumento = { CCK: BONO_NIEVE };
  moverAumento(p, aumento, 1);
  p.efectos.push({ nombre: "Terreno húmedo", valor: BONO_NIEVE, nivel: null, turnos: null, origen: CONTROL_DE_NIEVE, tecnica: "Control de Nieve", aumento });
  return [`${p.nombre} sobre nieve o terreno húmedo: +${BONO_NIEVE} de Control de Chakra (Control de Nieve).`];
}

/** Un Suiton moja el campo hasta el final del combate. */
export function mojarTerreno(c: Combate | undefined, t: TecnicaLanzada): string[] {
  // El altar (Niji Saidan, HYOT302E) pone 100 m de nieve alrededor.
  if (!c || c.mojado || !(elementoLanzada(t).includes("suiton") || t.id === "HYOT302E")) return [];
  c.mojado = true;
  return c.participantes.flatMap((p) => ajustarEscena(c, p));
}

/** Por qué no puede lanzar un Hyōton de Yukigakure, o null. */
export function motivoNieve(c: Combate | undefined, p: Participante, id: string): string | null {
  if (!c || !HYOTON_DE_NIEVE.includes(id.replace(/:.*$/, "")) || terrenoHumedo(c, p)) return null;
  return `${p.nombre} solo puede usar su Hyōton sobre nieve o terreno húmedo (Control de Nieve). Vale si llueve o nieva (cambiar_escena, medio «lluvia» o «nieve»), si está en agua del escenario o si alguien ha lanzado un Suiton en este combate.`;
}
