/**
 * Combate: lo que lleva puesto y ayuda al Bloqueo (tabla de objetos; Ivan, 1-1-2027).
 *
 * - Kareriroru Tate: va sujeto al antebrazo, así que cuenta en cada Bloqueo: [MFUEx1] más de Resistencia y los
 *   efectos de un arma o de un ninjutsu elemental no le entran, salvo los de Área.
 * - Bandana Ninja: una vez por combate, [MDESx1] más de Resistencia en un Bloqueo.
 *
 * Decisiones de Claude: lo que suman para el golpe antes que el Bloqueo, y no se le queda; un NPC gasta su bandana
 * en el primer golpe que le rompería el Bloqueo; quien no tiene ningún brazo sano no se cubre con el escudo.
 */
import { conMatiz } from "../tablas/momento.js";
import { bloqueaObjeto, esArco, filasDeObjeto, objetoDeTabla } from "../tablas/objetos.js";
import { leerEfecto } from "../tablas/lector.js";
import { radioDeArea } from "./ataque.js";
import type { Participante, TecnicaLanzada } from "./base.js";
import { brazosPerdidos } from "./cuerpo-ajeno.js";
import { esElemental, modoArmaDe } from "./resistencias.js";
import { normal } from "./preparar.js";
import { formulaDe } from "./tecnicas.js";

export const ESCUDO = "Kareriroru Tate";
export const BANDANA = "Bandana Ninja";
const AL_DEFENDERSE = { momento: "Al defenderse" } as const;
const esBandana = (nombre: string) => normal(nombre) === normal(BANDANA);

/** De lo que lleva encima, lo que le sirve al bloquear. El arco también bloquea, pero no suma nada y se rompe: no se ofrece. */
export const loQueProtege = (nombres: readonly string[]): string[] => [...new Set(nombres.flatMap((n) => (bloqueaObjeto(n) && !esArco(n) ? [objetoDeTabla(n)!.nombre] : [])))];

/** Por qué no puede bloquear con la bandana, o null. */
export const motivoBandana = (p: Participante): string | null =>
  !p.protege?.some(esBandana) ? `${p.nombre} no lleva la Bandana Ninja.` : p.bandanaUsada ? `${p.nombre} ya ha parado un golpe con la bandana en este combate.` : null;

const suma = (p: Participante, objeto: string): number =>
  filasDeObjeto(objeto, ["Bloqueo"], AL_DEFENDERSE, { que: "Resistencia" }).reduce((n, f) => n + Math.max(0, formulaDe(p, `[${leerEfecto(f["¿Qué efecto?"]).formula}]`)), 0);
export const resistenciaDeBandana = (p: Participante): number => suma(p, BANDANA);

/** Lo que es ese ataque para «Inmunidad a …». */
function esDe(t: TecnicaLanzada, que: string): boolean {
  if (que === "Inmunidad a Arma") return !!modoArmaDe(t);
  return que === "Inmunidad a Ninjutsu + Elemental" && /ninjutsu/.test(normal(t.naturaleza)) && esElemental(t);
}

/** Con qué se cubre al bloquear ese golpe: lo que aguanta de más, si no le entran sus efectos y lo que se cuenta. */
export function cubrirse(p: Participante, t: TecnicaLanzada, /** Daño que pasaría del Bloqueo. */ pasa: number): { resistencia: number; sinEfectos: boolean; nota: string } {
  const escudo = !!p.protege?.includes(ESCUDO) && brazosPerdidos(p) < 2;
  const area = radioDeArea(t) > 0 || !!t.forma;
  const delEscudo = escudo ? suma(p, ESCUDO) : 0;
  const sinEfectos = escudo && filasDeObjeto(ESCUDO, ["Bloqueo"], AL_DEFENDERSE).some((f) => esDe(t, f["¿Qué efecto?"]) && !(area && conMatiz(f, "Salvo Área")));
  const bandana = !motivoBandana(p) && (p.esPJ ? !!p.conBandana : pasa > delEscudo);
  const deBandana = bandana ? resistenciaDeBandana(p) : 0;
  if (bandana) p.bandanaUsada = true;
  const con = [...(escudo ? [`el ${ESCUDO} (+${delEscudo}${sinEfectos ? " y sin sus efectos" : ""})`] : []), ...(bandana ? [`la placa de la bandana (+${deBandana}, una vez por combate)`] : [])];
  return { resistencia: delEscudo + deBandana, sinEfectos, nota: con.length ? ` Se cubre con ${con.join(" y ")}.` : "" };
}
