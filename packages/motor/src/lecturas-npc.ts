/**
 * Efectos y costes de `tecnicas-npc.md` escritos de una forma propia, puestos como los patrones que
 * el motor ya lee (22-12-2026). No cambian el documento: solo cómo se lee. Lo que no encaja en
 * ningún patrón no está aquí y lo decide Ivan.
 */

const CUERPO = "Salud, Velocidad, Tenketsu y Sigilo";

export const EFECTO_NPC: Record<string, string> = {
  // «N m de Empuje», «Empuje de N m» y «N m de Rango»: el Empuje y el Rango de siempre.
  RAKA101E: "[CCK/2] de Daño - 5 de Empuje",
  TENB101E: "[CCKx1] de Daño - 10 de Empuje",
  TENR002R: "[MCCKx5] de Empuje",
  TENR201E: "[CCK/2] de Daño - 5 de Empuje",
  HYOT003R: "[CCK/2] de Daño - 15 de Rango",
  // Un turno son tres segundos: la «Inmovilización de N segundos» de aldea.ts.
  EMAK203E: "[CCKx1,5] de Daño - Inmovilización de 3 segundos",
  NAGA101E: "Inmovilización de 3 segundos - [CCK/2] de Daño",
  // «Ignora [X] de Resistencia»: ese Daño de más contra una defensa (patrón 9).
  RAKA003R: "[CCKx1] de Daño - [MFUEx1] de Daño a defensas",
  // Bonos a otras técnicas (patrón 12).
  SUZU002R: "[MCCKx1] de Daño en las próximas 2 ofensivas",
  HIGA101B: "8 de Daño con armas cuerpo a cuerpo",
  KUJA101B: "5 de Daño o Resistencia del Clan",
  HYOT302E: "[MCCKx2] de Daño Hyōton",
  IZUN001R: "[MFUEx1] de Daño a golpes blancos y taijutsus",
  // Transformaciones que se mantienen: suben las estadísticas mientras duran (patrón 17).
  IZUN101B: "5 de Velocidad y Sigilo",
  IZUN201E: "10 de Fuerza y Resistencia - [MFUEx1] de Daño a golpes blancos y taijutsus",
  IZUN202E: "15 de Inteligencia - [MINTx1] de Daño en genjutsu",
  IZUN203E: "[MCCKx1] de Daño en todos los jutsus - [MCCKx1] de Daño recibido menos",
  IZUN303E: `5 de ${CUERPO}`,
  NAGA303E: "20 de Inteligencia y Sigilo - 10 de Control de Chakra - [MINTx2] de Daño en genjutsu",
  TENB101B: `5 de ${CUERPO}`,
  TENB203E: `15 de ${CUERPO} - [MCCKx1] de Daño recibido menos`,
  // Varias formas, cada una con su coste: variantes (patrón 6).
  RAKA302E: "[CCKx1,5] de Daño (impacto directo) - [CCK/2] de Daño (distancia) - [CCKx2] de Daño y Lesión grave (patada) - [CCKx2] de Daño y Lesión grave (cuchilla de chakra)",
  KUJA001R: "[CCK/2] de Daño (Normal) - [CCKx1] de Daño (Más poder)",
  KUJA101E: "[CCK/2] de Daño (Tsukamu) - [CCK/2] de Daño - [MCCKx1] de Sangrado (Zan)",
  KUJA002R: "[CCK/2] de Resistencia (Poder 1) - [CCK/2] de Resistencia - [MCCKx1] de Resistencia (Poder 2) - [CCKx1] de Resistencia (Poder 3)",
  HYOT203E: "[CCK/2] de Resistencia (Nivel 2) - [CCKx1] de Resistencia (Nivel 3) - [CCKx1] de Resistencia (Nivel 4) - [CCKx2] de Resistencia (Nivel 5)",
};

/** Costes: el de activar y, en las que tienen varias formas, uno por variante en su orden. */
const COSTE_NPC: Record<string, string> = {
  KUJA101B: "5 de Chakra por turno", // más lo que quiera invertir, que sigue siendo su Chakra
  DOKA101B: "15 de Chakra por turno",
  KUJA001R: "25 / 35 de Chakra",
  KUJA101E: "30 / 45 de Chakra",
  SUZU102E: "50 / 45 de Chakra",
  SUZU103E: "75 / 80 de Chakra",
  HYOT301E: "75 / 70 de Chakra",
};

/**
 * El Kujaku de los Kujaku es Chakra normal que han cambiado uno por uno y que vuelve al salir del
 * modo (KUJA101B): cada técnica gasta ese mismo Chakra.
 */
export const costeNPC = (id: string, texto: string): string => COSTE_NPC[id] ?? texto.replace(/\bde Kujaku\b/g, "de Chakra");
