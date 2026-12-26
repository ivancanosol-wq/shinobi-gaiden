/**
 * Efectos y costes de `tecnicas-npc.md` escritos de una forma propia, puestos como los patrones que
 * el motor ya lee (22-12-2026). No cambian el documento: solo cómo se lee. Lo que no encaja en
 * ningún patrón no está aquí y lo decide Ivan.
 */

import { EFECTO_KIKOU } from "./combate/clima.js";
import { COSTE_RAKANKEN, EFECTO_RAKANKEN } from "./combate/clanes-npc.js";
import { VISION_CIEGO } from "./combate/pactos.js";
import { COSTE_DOKA, COSTE_TERRENO, EFECTO_DOKA, EFECTO_TERRENO } from "./combate/materiales.js";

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
  // Las que quedaban sueltas (combate/sueltas-npc.ts; Ivan, 23-12-2026).
  TENB102E: "[CCKx1] de Daño - 3 de Segundos de aturdimiento",
  TENB303E: `${["Salud", "Velocidad", "Tenketsu", "Sigilo"].map((sin) => `20 de ${["Salud", "Velocidad", "Tenketsu", "Sigilo"].filter((x) => x !== sin).join(", ").replace(/, (\w+)$/, " y $1")} - 20 de Daño recibido menos (Aberración salvo ${sin})`).join(" - ")} - [CCKx2] de Daño (Taren Fujizuho)`,
  HYOT202E: "[CCKx1] de Resistencia que rompe",
  TENR303E: "80 de Metros de barrera",
  NAGA003R: ["[CCK/2] de Daño - [MCCKx2] de Daño por Turno 5 turnos - 10 de Reducción de Velocidad, Destreza y Sigilo (5 turnos) (Doku Hebi)", ...["Ai Samui", "Ai Samui brazo", "Ai Samui pierna"].map((v) => `[CCK/2] de Daño - 20 de Porcentaje de fragilidad${/brazo/.test(v) ? " - 1 de Brazo incapacitado 1 turno" : /pierna/.test(v) ? " - 1 de Pierna incapacitada 1 turno" : ""} (${v})`)].join(" - "),
  NAGA101B: "5 de Ventaja al Liberarse (Rasgos) - 5 de Ventaja al Liberarse - 5 de Metros de alcance cuerpo a cuerpo (Nan No Kaizō)",
  EMAK202E: "1 de Clon de tinta (Sumi Bunshin) - 1 de Cortina de tinta (Sumigasumi)",
  // Bonos a otras técnicas (patrón 12).
  SUZU002R: "[MCCKx1] de Daño en las próximas 2 ofensivas",
  HIGA101B: "8 de Daño con armas cuerpo a cuerpo",
  KUJA101B: "5 de Daño o Resistencia del Clan",
  HYOT302E: "[MCCKx2] de Daño Hyōton",
  IZUN001R: "[MFUEx1] de Daño a golpes blancos y taijutsus - [MCCKx1] de Sangrado en golpes blancos", // el Sangrado, desde nivel 3
  SHII002R: "[MCCKx1] de Daño de Aliados - [MCCKx1] de Velocidad de Aliados",
  // Transformaciones que se mantienen: suben las estadísticas mientras duran (patrón 17).
  IZUN101B: "5 de Velocidad y Sigilo",
  IZUN201E: "10 de Fuerza y Resistencia - [MFUEx1] de Daño a golpes blancos y taijutsus",
  IZUN202E: "15 de Inteligencia - [MINTx1] de Daño en genjutsu",
  IZUN203E: "[MCCKx1] de Daño en todos los jutsus - [MCCKx1] de Daño recibido menos",
  IZUN303E: `5 de ${CUERPO} - [CCK/2] de Vida drenada por golpe - 25 de Chakra drenado por golpe`,
  NAGA303E: "20 de Inteligencia y Sigilo - 10 de Control de Chakra - [MINTx2] de Daño en genjutsu",
  TENB101B: `5 de ${CUERPO}`,
  TENB203E: `15 de ${CUERPO} - [MCCKx1] de Daño recibido menos`,
  // Agarres: Inmovilización [X] con la comparativa de su texto (combate/agarres.ts).
  NAGA002R: "[CCK/2] de Daño - 10 de Inmovilización",
  TENB002R: "[CCK/2] de Daño - 0 de Inmovilización",
  DOKA201E: "[CCKx1,5] de Daño - 10 de Inmovilización",
  KUJA201E: "[CCKx1] de Daño por Turno - 0 de Inmovilización",
  OTEN202E: "[CCKx1] de Resistencia (Muro) - 0 de Inmovilización (Encerrar)",
  // Las técnicas de la víctima cuestan más (combate/clima.ts). La primera es un genjutsu: se sufre al caer en él.
  NAGA102E: "[MINTx1] de Daño ilusorio por turno - 10 de Coste de Chakra en la ilusión",
  TENR301E: "[CCKx1] de Daño - 20 de Coste de Chakra",
  // El material de Dōka y el clima de los Otenki se eligen como variante (materiales.ts, clima.ts).
  DOKA101B: EFECTO_DOKA,
  OTEN101B: EFECTO_KIKOU,
  // Mecánica propia en combate/clanes-npc.ts.
  RAKA101B: EFECTO_RAKANKEN,
  SUZU101E: "[CCK/2] de Daño - 15 de Empuje hasta fuera - [MCCKx1] de Resistencia perdida",
  IZUN301E: "1 de Evasión (Suto Rakki) - [CCKx1] de Daño devorado (Houshoku Bakemono)",
  NAGA203E: "[MCCKx2] de Curación - 1 de Muda de piel",
  TENR102E: "[CCKx1,5] de Daño (Tenrou) - 1 de Resurrección (Tensei)",
  DOKA301E: EFECTO_TERRENO,
  // Animales de tinta: Batto ciega como la niebla espesa y su ejecución es ventaja de Velocidad (13.8);
  // cada ave de Tori Bakuha lleva un sello explosivo (objetos.md) con [MCCKx1] de Daño más.
  EMAK001R: `[MCCKx1] de Velocidad - ${VISION_CIEGO} de Reducción de Visión (1 turno)`,
  EMAK101B: "[CCK/2] de Daño - [MCCKx1] de Sangrado (Hiru) - 200 de Metros de rastreo (Nezumi) - 2000 de Metros de comunicación (Sakana)",
  EMAK102E: "[CCKx0,75] de Daño - [MCCKx1] de Daño - [MCCKx1] de Lesión - [MCCKx1] de Radio",
  // Mandan en el cuerpo o la mente de otro (combate/cuerpo-ajeno.ts; Ivan, 22-12-2026).
  NAGA301E: "1 de Petrificación ilusoria",
  NAGA302E: "1 de Petrificación",
  NAGA103E: "2 de Turnos de control mental",
  KUJA301E: "1 de Cuerpo movido",
  IZUN302E: "1 de Posesión",
  SHII103E: "1 de Técnica olvidada",
  SUZU302E: "1 de Dolor compartido",
  EMAK302E: "[MCCKx1] de Velocidad - 0 de Inmovilización",
  NAGA201E: "[CCK/2] de Daño - 1 de Brazo incapacitado (Brazo) - [CCK/2] de Daño - 1 de Pierna incapacitada (Pierna)",
  // Dejan sordo 2 turnos (combate/alterados.ts; Ivan, 24-12-2026).
  SUZU102E: "[CCKx1] de Daño - [CCKx1] de Resistencia contra defensas y armaduras (Iya Naoto) - [CCKx1] de Daño - [MINTx1] de Reducción de Sigilo - 2 de Turnos de sordera (Nakigoe)",
  SUZU301E: "[CCK/2] de Daño - [MINTx1] de Reducción de Sigilo - 2 de Turnos de sordera",
  // Seres con su Vida y sus golpes en el combate (combate/seres.ts).
  EMAK002R: "[CCKx1] de Vida del ser - [CCKx1] de Daño del ser",
  EMAK003R: "140 de Vida del ser - [CCKx1] de Daño del ser",
  EMAK301E: "[CCKx1,5] de Vida del ser - [CCKx1] de Daño del ser",
  SHII003R: "[CCKx1] de Vida del ser",
  KUJA003R: "[CCKx1] de Daño del ser (Kemono) - [CCKx1] de Daño del ser - [CCKx1] de Vida del ser (Gou)",
  KUJA302E: "[CCKx2] de Daño del ser",
  NAGA202E: "[CCKx1] de Vida del ser - [CCKx1,5] de Daño del ser - [MCCKx1] de Reducción del ser",
  SHII301E: "[CCKx1] de Resistencia (Mizaru) - [CCKx1] de Daño - [MCCKx1] de Parálisis 2 turnos (Kikazaru) - 0 de Inmovilización 2 turnos - [CCK/2] de Daño por Turno 2 turnos (Iwazaru)",
  SHII302E: "[MCCKx1] de Daño de Aliados - [MCCKx1] de Resistencia de los Doki",
  KUJA303E: "1 de Ente sellado",
  EMAK201E: "[CCKx1] de Daño - [MCCKx1] de Velocidad", // diez leones que corren: un ataque más rápido
  KUJA203E: "[CCK/2] de Daño - 5 de Daño", // «con +10 de Control de Chakra»
  // El altar de Yukigakure y la carne de los Tenbin (combate/clanes-npc.ts).
  HYOT303E: "[CCKx1,5] de Daño o Resistencia al siguiente jutsu",
  TENB301E: "[MCCKx3] de Curación - 50 de Vida cedida - 10 de Estadísticas cedidas",
  // Varias formas, cada una con su coste: variantes (patrón 6).
  RAKA302E: "[CCKx1,5] de Daño (impacto directo) - [CCK/2] de Daño (distancia) - [CCKx2] de Daño y Lesión grave (patada) - [CCKx2] de Daño y Lesión grave (cuchilla de chakra)",
  KUJA001R: "[CCK/2] de Daño (Normal) - [CCKx1] de Daño (Más poder)",
  KUJA101E: "[CCK/2] de Daño (Tsukamu) - [CCK/2] de Daño - [MCCKx1] de Sangrado (Zan)",
  KUJA002R: "[CCK/2] de Resistencia (Poder 1) - [CCK/2] de Resistencia - [MCCKx1] de Resistencia (Poder 2) - [CCKx1] de Resistencia (Poder 3)",
  HYOT203E: "[CCK/2] de Resistencia (Nivel 2) - [CCKx1] de Resistencia (Nivel 3) - [CCKx1] de Resistencia (Nivel 4) - [CCKx2] de Resistencia (Nivel 5)",
};

/** Costes: el de activar y, en las que tienen varias formas, uno por variante en su orden. */
const COSTE_NPC: Record<string, string> = {
  // Sin coste en su texto: el de la técnica de la que salen, el Shikan Bakudan y el Hakke No Jutsu.
  HEIZ203E: "35 de Chakra",
  HYUG101E: "15 de Chakra",
  KUJA101B: "5 de Chakra por turno", // más lo que quiera invertir, que sigue siendo su Chakra
  DOKA101B: COSTE_DOKA,
  OTEN101B: "20 de Chakra",
  RAKA101B: COSTE_RAKANKEN,
  TENB303E: `${["Salud", "Velocidad", "Tenketsu", "Sigilo"].map((sin) => `75 de Chakra (Aberración salvo ${sin}) · 65 de Chakra por turno (Aberración salvo ${sin})`).join(" · ")} · 125 de Chakra (Taren Fujizuho)`,
  NAGA101B: "35 de Chakra (Rasgos) · 20 de Chakra por turno (Rasgos) · 35 de Chakra (Nan No Kaizō) · 40 de Chakra por turno (Nan No Kaizō)",
  TENR303E: "80 de Chakra", // y lo mismo cada uno de los otros tres (sueltas-npc.ts)
  EMAK202E: "40 de Chakra (Sumi Bunshin) · 30 de Chakra (Sumigasumi) · 15 de Chakra por turno (Sumigasumi)",
  DOKA301E: COSTE_TERRENO,
  IZUN301E: "40 / 80 de Chakra",
  TENR102E: "70 / 85 de Chakra",
  KUJA001R: "25 / 35 de Chakra",
  KUJA101E: "30 / 45 de Chakra",
  SUZU102E: "50 / 45 de Chakra",
  SUZU103E: "75 / 80 de Chakra",
  HYOT301E: "75 / 70 de Chakra",
  KUJA003R: "50 de Chakra (Kemono) · 40 de Chakra por turno (Kemono) · 65 de Chakra (Gou) · 50 de Chakra por turno (Gou)",
  KUJA303E: "0 de Chakra", // más lo que selle, en «cantidad»
  TENB301E: "0 de Chakra", // cuesta 50 de Vida
};

/**
 * El Kujaku de los Kujaku es Chakra normal que han cambiado uno por uno y que vuelve al salir del
 * modo (KUJA101B): cada técnica gasta ese mismo Chakra.
 */
export const costeNPC = (id: string, texto: string): string => COSTE_NPC[id] ?? texto.replace(/\bde Kujaku\b/g, "de Chakra");

/** Formas que cobran de una manera distinta cada una (por animal o por turno). */
const COSTE_FORMA_NPC: Record<string, Record<string, string>> = {
  TENR101E: { kaken: "45 de Chakra y 30 por turno", kadate: "30 de Chakra" },
  // Gōruden Ozaru mejora el Ozaru «mientras ambas estén activas»: se pagan las dos cada turno.
  INMO303E: { ozaru: "85 de Chakra y 60 por turno", "gōruden ozaru": "80 de Chakra y 120 por turno" },
  SPMO303E: { "kongō rōheki": "100 de Chakra", "enyō fūsatsu": "80 de Chakra y 15 por turno" },
  INUZ003R: { "gatsūga": "50 de Chakra, 30 de Chakra por Turno", "gatsūga de tres": "75 de Chakra, 45 de Chakra por Turno" },
  SPBA303E: { barrera: "100 de Chakra", reparar: "40 de Chakra" },
  ARAS002R: { kouten: "45 de Chakra", "reizāmaku, barrera": "60 de Chakra", "reizāmaku, cubo": "60 de Chakra" },
  SPSA303E: { "dokubutsu kyūnyū": "35 de Chakra por turno", "doku kikan no gisei": "100 de Chakra" },
  // De clan, con la misma forma de cobrar: su texto da a Rensa Nenshou otro coste.
  KUSA102E: { "rensa nenshou": "15 de Chakra por Turno por Cadena" },
  EMAK101B: { hiru: "20 de Chakra por animal", nezumi: "15 de Chakra por animal", sakana: "10 de Chakra por turno" },
};
export const costeFormaNPC = (id: string, variante: string): string | null => COSTE_FORMA_NPC[id]?.[variante.trim().toLowerCase()] ?? null;

/** Árbol de cada técnica cuyo efecto depende del nivel que su usuario tiene en él, como lo llama la ficha. */
const ARBOL_NPC: Record<string, string> = { OTEN101B: "Otenki", RAKA201E: "Rakan", IZUN001R: "Izuno", TENR102E: "Tenrou", NAGA101B: "Nagamushi" };
export const arbolQueCuenta = (id: string): string | null => ARBOL_NPC[id] ?? null;
