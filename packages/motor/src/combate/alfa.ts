/**
 * Ōkami No Alfa (INUZ201E): el Ninken tiene «una mejora pasiva única, propia de un animal de caza», registrada como
 * rasgo suyo. Sale de esta lista y el jugador le pone el nombre y la descripción que quiera (Ivan, 26-12-2026: «Lista,
 * con nombre a tu gusto»; «Esas tres y dos más»). Solo un Alfa: dar otra mejora pide comprar otra vez la especialidad.
 * Le sirve a él y, unidos en Yoshi No Ko, también a su dueño («Al Alfa, y a ti si vais unidos»); a los demás Ninken, no.
 */
import type { Participante } from "./base.js";

export const ID_ALFA = "INUZ201E";
export type MejoraAlfa = "velocidad" | "sangrado" | "rastreo" | "mandibula" | "aguante";
/** Hasta dónde huele con Rastreo, en metros. */
export const OLER_ALFA = 10;
/** Cada mejora, con lo que da según el modificador de Destreza de su dueño. */
export const MEJORAS_ALFA: Record<MejoraAlfa, { nombre: string; efecto: (mod: number) => string }> = {
  velocidad: { nombre: "Velocidad", efecto: (m) => `+${m} de Velocidad` },
  sangrado: { nombre: "Sangrado", efecto: (m) => `+${m} de Sangrado en cada mordisco o zarpazo` },
  rastreo: { nombre: "Rastreo", efecto: () => `Memoriza un olor a ${OLER_ALFA} m, en vez de a 2` },
  mandibula: { nombre: "Mandíbula", efecto: (m) => `+${m * 2} de Daño al morder` },
  aguante: { nombre: "Aguante", efecto: () => "Un golpe no lo desestabiliza" },
};
export const esMejoraAlfa = (x: unknown): x is MejoraAlfa => typeof x === "string" && Object.hasOwn(MEJORAS_ALFA, x);
/** Lleva esa mejora. */
export const tieneAlfa = (p: Participante, m: MejoraAlfa): boolean => p.invocacion?.ninken?.alfa === m;
