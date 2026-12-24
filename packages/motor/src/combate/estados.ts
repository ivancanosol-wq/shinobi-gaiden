/**
 * Los estados que se ven en la ficha de cada uno en el mapa (Ivan, 23 y 24-12-2026): cuáles salen, en
 * qué orden y cuáles tapan a otros. No cambia nada del combate: lo que hace cada efecto está en su archivo.
 */
import type { EfectoActivo, Participante } from "./base.js";
import { ACEITE } from "./aceite.js";
import { SUIRO } from "./agua.js";
import { UNOS_SEGUNDOS } from "./aldea.js";
import { ILUSION } from "./babas.js";
import { CONCIENCIA } from "./confusion.js";
import { AMNESIA, CONTROL_MENTAL, DECAIMIENTO, DOLOR, MARIONETA, PANICO, PETRIFICADO, POSESION } from "./cuerpo-ajeno.js";
import { textoCayendo } from "./huecos.js";
import { APLASTADO, PARALIZADO, PARO } from "./sapos-serpientes.js";
import { ENCERRADO } from "./suelos.js";
import { SUELO_HELADO } from "./yuki.js";

/** Los que ya conocían las apps del 24-12-2026: a esas no les puede llegar otro. */
export type EstadoVisible = "veneno" | "sangrado" | "lesion" | "quemadura" | "paralisis" | "inmovil" | "confusion" | "asfixia" | "cayendo";
export type EstadoNuevo = "piedra" | "paro" | "miedo" | "controlado" | "ilusion" | "infeccion" | "mareo" | "vision" | "restriccion" | "bloqueo" | "desarmado" | "aceite" | "lento" | "debil";
export type Estado = EstadoVisible | EstadoNuevo;

type Prueba = (e: EfectoActivo) => boolean;
const llamado =
  (...nombres: string[]): Prueba =>
  (e) =>
    nombres.includes(e.nombre);
const enSuiro: Prueba = (e) => e.nombre === "Inmovilización" && e.origen === SUIRO;

/**
 * Del que más importa al que menos: primero lo que no le deja actuar, luego lo que le va quitando Vida y al
 * final lo que solo le resta. Función y no constante: los nombres son de otros archivos (imports circulares).
 */
const estados = (): [Estado, Prueba][] => [
  ["piedra", llamado(PETRIFICADO)],
  ["asfixia", (e) => e.nombre === "Asfixia" || enSuiro(e)],
  ["paro", llamado(PARO)],
  ["inmovil", (e) => llamado("Inmovilización", ENCERRADO, APLASTADO, "Abrazo", UNOS_SEGUNDOS)(e) && !enSuiro(e)],
  ["controlado", llamado(CONTROL_MENTAL, MARIONETA, POSESION, CONCIENCIA, "Ugoki")],
  ["paralisis", llamado(PARALIZADO, "Parálisis")],
  // Daño por Turno que no es veneno: llamas, corrosión…
  ["quemadura", (e) => e.nombre === "Daño por Turno" && !e.veneno],
  ["veneno", (e) => !!e.veneno || /^Veneno\b/.test(e.nombre)],
  ["sangrado", llamado("Sangrado")],
  ["infeccion", llamado("Infección")],
  ["lesion", (e) => /^(Lesión|Brazo incapacitado|Pierna incapacitada)$/.test(e.nombre)],
  ["miedo", llamado(PANICO, DECAIMIENTO)],
  ["ilusion", llamado(ILUSION, AMNESIA, DOLOR)],
  ["confusion", llamado("Confusión")],
  ["mareo", llamado("Mareo")],
  ["vision", llamado("Reducción de Visión")],
  ["restriccion", llamado("Restricción")],
  ["bloqueo", llamado("Bloqueo")],
  ["desarmado", llamado("Desarmado")],
  ["aceite", llamado(ACEITE)],
  ["lento", llamado("Reducción de Velocidad", SUELO_HELADO)],
  ["debil", (e) => /^Reducción de (?!Visión$|Velocidad$)/.test(e.nombre)],
];

/** Lo que ya va dicho con otro: quien no puede moverse no necesita que se diga que va lento. */
const TAPA: Partial<Record<Estado, Estado[]>> = {
  piedra: ["inmovil", "paralisis", "lento"],
  asfixia: ["inmovil", "lento"],
  inmovil: ["lento"],
  paralisis: ["lento"],
};

/** Todos los de su ficha, en orden y sin los que ya dice otro. Sin bonos ni contraataques. */
export function estadosDe(p: Participante): Estado[] {
  const suyos = p.efectos.filter((e) => !e.bono && e.nombre !== "Contraataque");
  // Unos segundos sin moverse (aldea.ts): el efecto se va al cerrar el turno, pero le quitan movimiento en este.
  const tiene = ([nombre, es]: [Estado, Prueba]) => suyos.some(es) || (nombre === "inmovil" && !!p.segundosPerdidos);
  const hay = [...(textoCayendo(p) ? ["cayendo" as const] : []), ...estados().filter(tiene).map(([nombre]) => nombre)];
  return hay.filter((x) => !hay.some((y) => TAPA[y]?.includes(x)));
}

const CONOCIDOS: Estado[] = ["veneno", "sangrado", "lesion", "quemadura", "paralisis", "inmovil", "confusion", "asfixia", "cayendo"];
/** Para las apps sin actualizar, que fallan con uno que no conocen: lo nuevo, con el que más se le parece. */
const COMO: Partial<Record<Estado, EstadoVisible>> = { piedra: "inmovil", miedo: "confusion" };
export const estadosVisibles = (p: Participante): EstadoVisible[] =>
  [...new Set(estadosDe(p).map((e) => COMO[e] ?? e))].filter((e): e is EstadoVisible => CONOCIDOS.includes(e));
