/**
 * Los estados que se ven en la ficha de cada uno en el mapa (Ivan, 23 y 24-12-2026): cuáles salen, en
 * qué orden y cuáles tapan a otros. No cambia nada del combate: lo que hace cada efecto está en su archivo.
 */
import { ABSORTO, BAJO_CONTROL, CONTROL_FISICO, EN_ILUSION } from "./ilusiones.js";
import { ID_POSTURA, type Combate, type EfectoActivo, type Participante } from "./base.js";
import { ACEITE } from "./aceite.js";
import { SUIRO } from "./agua.js";
import { UNOS_SEGUNDOS } from "./aldea.js";
import { ILUSION } from "./babas.js";
import { CONCIENCIA } from "./confusion.js";
import { AMNESIA, CONTROL_MENTAL, DECAIMIENTO, DOLOR, MARIONETA, PANICO, PETRIFICADO, POSESION } from "./cuerpo-ajeno.js";
import { DAÑO_AUMENTADO } from "./dano-aumentado.js";
import { textoCayendo } from "./huecos.js";
import { APLASTADO, PARALIZADO, PARO } from "./sapos-serpientes.js";
import { ENCERRADO } from "./suelos.js";
import { CONGELADO, DORMIDO, ESPUMA, SILENCIO, SORDO, heladoUnosSegundos } from "./alterados.js";
import { INFECCION_CONTROLADA } from "./remedios.js";
import { DERRIBADO } from "../tablas/entablado.js";
import { SUELO_HELADO } from "./yuki.js";

/** Los que ya conocían las apps del 24-12-2026: a esas no les puede llegar otro. */
export type EstadoVisible = "veneno" | "sangrado" | "lesion" | "quemadura" | "paralisis" | "inmovil" | "confusion" | "asfixia" | "cayendo";
export type EstadoNuevo = "congelado" | "dormido" | "sordo" | "silencio" | "aturdido" | "concentrado" | "postura" | "piedra" | "paro" | "miedo" | "controlado" | "ilusion" | "infeccion" | "mareo" | "vision" | "restriccion" | "bloqueo" | "desarmado" | "aceite" | "girando" | "lento" | "debil" | "vulnerable" | "derribado";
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
  ["piedra", llamado(PETRIFICADO, ESPUMA)],
  ["congelado", (e) => e.nombre === CONGELADO || (e.nombre === UNOS_SEGUNDOS && !!e.hielo)],
  ["asfixia", (e) => e.nombre === "Asfixia" || enSuiro(e)],
  ["paro", llamado(PARO)],
  ["dormido", llamado(DORMIDO)],
  ["inmovil", (e) => llamado("Inmovilización", ENCERRADO, APLASTADO, "Abrazo", UNOS_SEGUNDOS, ABSORTO, CONTROL_FISICO)(e) && !enSuiro(e) && !e.hielo],
  ["aturdido", llamado("Aturdido")],
  ["controlado", llamado(CONTROL_MENTAL, MARIONETA, POSESION, CONCIENCIA, BAJO_CONTROL, "Ugoki")],
  ["paralisis", llamado(PARALIZADO, "Parálisis")],
  // Daño por Turno que no es veneno: llamas, corrosión…
  ["quemadura", (e) => e.nombre === "Daño por Turno" && !e.veneno],
  ["veneno", (e) => !!e.veneno || /^Veneno\b/.test(e.nombre)],
  ["sangrado", llamado("Sangrado")],
  ["infeccion", llamado("Infección", INFECCION_CONTROLADA)],
  ["lesion", (e) => /^(Lesión|Brazo incapacitado|Pierna incapacitada)$/.test(e.nombre)],
  ["miedo", llamado(PANICO, DECAIMIENTO)],
  ["ilusion", llamado(ILUSION, EN_ILUSION, AMNESIA, DOLOR)],
  ["confusion", llamado("Confusión")],
  ["mareo", llamado("Mareo")],
  ["silencio", llamado(SILENCIO)],
  ["sordo", llamado(SORDO)],
  ["vision", llamado("Reducción de Visión")],
  ["vulnerable", llamado(DAÑO_AUMENTADO)],
  ["restriccion", llamado("Restricción")],
  ["bloqueo", llamado("Bloqueo")],
  ["desarmado", llamado("Desarmado")],
  ["aceite", llamado(ACEITE)],
  ["derribado", llamado(DERRIBADO)],
  ["lento", llamado("Reducción de Velocidad", SUELO_HELADO)],
  ["debil", (e) => /^Reducción de (?!Visión$|Velocidad$)/.test(e.nombre)],
];

/**
 * Lo que ya va dicho con otro: quien no puede moverse no necesita que se diga que va lento. De los que
 * dejan quieto sale solo el que manda: piedra, congelado, dormido, inmovilizado y aturdido, en ese orden.
 */
const TAPA: Partial<Record<Estado, Estado[]>> = {
  piedra: ["congelado", "dormido", "inmovil", "aturdido", "paralisis", "lento", "concentrado"],
  asfixia: ["dormido", "inmovil", "aturdido", "lento", "concentrado"],
  congelado: ["dormido", "inmovil", "aturdido", "paralisis", "lento", "concentrado"],
  dormido: ["inmovil", "aturdido", "lento", "concentrado"],
  inmovil: ["aturdido", "lento", "concentrado"],
  aturdido: ["concentrado"],
  cayendo: ["concentrado"],
  paralisis: ["lento"],
};

/** Postura Defensiva activa (Ivan, 24-12-2026), si no la ha puesto con un Hide que no se ha visto. */
const enPostura = (p: Participante) => p.mantenidas.some((m) => m.id === ID_POSTURA) && !p.inadvertido?.tecnicas?.includes(ID_POSTURA);

const girando = (p: Participante) => p.mantenidas.find((m) => m.id === "INUZ003R");
/** El Tsūga en el que sigue, suyo o el Gatsūga de su dueño, o undefined (Ivan, 29-12-2026: que se vea que sigue en él hasta que lo deje). */
export const giroDe = (p: Participante, c?: Combate) => girando(p) ?? c?.participantes.map(girando).find((m) => m?.medias?.includes(p.nombre));

/** Todos los de su ficha, en orden y sin los que ya dice otro. Sin bonos ni contraataques. Con el combate, también si un Ninken gira en el Gatsūga de su dueño. */
export function estadosDe(p: Participante, c?: Combate): Estado[] {
  const suyos = p.efectos.filter((e) => !e.bono && e.nombre !== "Contraataque");
  // Unos segundos sin moverse (aldea.ts): el efecto se va al cerrar el turno, pero le quitan movimiento en este.
  const tiene = ([nombre, es]: [Estado, Prueba]) => suyos.some(es) || (nombre === "inmovil" && !!p.segundosPerdidos && !heladoUnosSegundos(p)) || (nombre === "congelado" && heladoUnosSegundos(p));
  const giro = giroDe(p, c);
  const hay = [...(giro && !p.inadvertido?.tecnicas?.includes(giro.id) ? ["girando" as const] : []), ...(textoCayendo(p) ? ["cayendo" as const] : []), ...estados().filter(tiene).map(([nombre]) => nombre), ...("concentrado" in p && p.concentrado ? ["concentrado" as const] : []), ...(enPostura(p) ? ["postura" as const] : [])];
  return hay.filter((x) => !hay.some((y) => TAPA[y]?.includes(x)));
}

const CONOCIDOS: Estado[] = ["veneno", "sangrado", "lesion", "quemadura", "paralisis", "inmovil", "confusion", "asfixia", "cayendo"];
/** Para las apps sin actualizar, que fallan con uno que no conocen: lo nuevo, con el que más se le parece. */
const COMO: Partial<Record<Estado, EstadoVisible>> = { piedra: "inmovil", congelado: "inmovil", dormido: "inmovil", miedo: "confusion" };
export const estadosVisibles = (p: Participante): EstadoVisible[] =>
  [...new Set(estadosDe(p).map((e) => COMO[e] ?? e))].filter((e): e is EstadoVisible => CONOCIDOS.includes(e));
