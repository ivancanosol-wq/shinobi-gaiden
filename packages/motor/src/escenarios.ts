// Biblioteca de escenarios (decisión de Ivan, 20-12-2026): los lugares de cada aldea con el
// mismo mapa para todas (puertas, calle comercial, residencial, hospital, academia, campo de
// entrenamiento, estadio del examen), los propios de cada aldea y los de fuera. El narrador elige uno por su
// nombre en `escenario` («lugar») y el motor pone el terreno con números (normas 13.11);
// las descripciones están en lore.md 8.7 (aprobadas por Ivan, 20-12-2026). El PJ empieza en (0, 0), mirando al norte (y+).

import { normal } from "./combate/preparar.js";
import type { ElementoMapa } from "./combate/posiciones.js";

export interface Escenario {
  nombre: string;
  /** Aldea a la que pertenece; sin aldea, vale para todas (en la aldea o fuera, según `fuera`). */
  aldea?: "Konoha" | "Kiri" | "Suna" | "Iwa" | "Kumo";
  /** Lugar fuera de las aldeas. */
  fuera?: boolean;
  elementos: ElementoMapa[];
}

// Atajos: rectángulo (centro, ancho este-oeste, largo norte-sur, altura) y redondo (centro, radio, altura).
const rect = (nombre: string, tipo: ElementoMapa["tipo"], x: number, y: number, ancho: number, largo: number, altura?: number): ElementoMapa => ({
  nombre,
  tipo,
  x,
  y,
  ancho,
  largo,
  ...(altura ? { altura } : {}),
});
const redondo = (nombre: string, tipo: ElementoMapa["tipo"], x: number, y: number, radio: number, altura?: number): ElementoMapa => ({
  nombre,
  tipo,
  x,
  y,
  radio,
  ...(altura ? { altura } : {}),
});
// Montañas de roca y de hielo, y lo que baja del suelo (combate/huecos.ts; Ivan, 24-12-2026).
const monte = (nombre: string, x: number, y: number, ancho: number, largo: number, altura: number): ElementoMapa => ({ ...rect(nombre, "obstaculo", x, y, ancho, largo, altura), aspecto: "montaña" });
const deHielo = (e: ElementoMapa): ElementoMapa => ({ ...e, aspecto: "hielo" });
const grieta = (nombre: string, x: number, y: number, ancho: number, largo: number, hondo: number): ElementoMapa => ({ ...rect(nombre, "suelo", x, y, ancho, largo), aspecto: "grieta", hondo });
const agujero = (nombre: string, x: number, y: number, radio: number, hondo: number): ElementoMapa => ({ ...redondo(nombre, "suelo", x, y, radio), aspecto: "agujero", hondo });
const crater = (nombre: string, x: number, y: number, radio: number, hondo: number): ElementoMapa => ({ ...redondo(nombre, "suelo", x, y, radio), aspecto: "crater", hondo });
const arboles = (nombre: string, puntos: [number, number][], radio = 1, altura = 10) =>
  puntos.map(([x, y], i) => redondo(`${nombre} ${i + 1}`, "obstaculo", x, y, radio, altura));

/** Estadio del examen: medidas del campo ovalado y tramos del muro (de 5 m, pegados). */
const ESTADIO = { ancho: 120, largo: 80 };
const TRAMOS_ESTADIO = 84;

export const ESCENARIOS: Escenario[] = [
  // --- Zonas de aldea, el mismo mapa en todas ---
  {
    nombre: "Puertas de la aldea",
    elementos: [
      rect("Muralla oeste", "obstaculo", -19, 12, 30, 3, 10),
      rect("Muralla este", "obstaculo", 19, 12, 30, 3, 10),
      rect("Caseta de guardia", "obstaculo", 7, 6, 4, 4, 3),
    ],
  },
  {
    nombre: "Calle comercial",
    elementos: [
      rect("Tiendas del oeste", "obstaculo", -10, 0, 8, 60, 6),
      rect("Tiendas del este", "obstaculo", 10, 0, 8, 60, 6),
      redondo("Puesto de comida", "obstaculo", -4, 6, 1, 2),
      redondo("Puesto de fruta", "obstaculo", 4, -8, 1, 2),
      redondo("Carro", "obstaculo", -3, 18, 1, 2),
    ],
  },
  {
    nombre: "Zona residencial",
    elementos: [
      rect("Casa 1", "obstaculo", -10, 10, 8, 8, 5),
      rect("Casa 2", "obstaculo", 10, 10, 8, 8, 5),
      rect("Casa 3", "obstaculo", -10, -10, 8, 8, 5),
      rect("Casa 4", "obstaculo", 10, -10, 8, 8, 5),
      rect("Casa 5", "obstaculo", -10, 26, 8, 8, 5),
      rect("Casa 6", "obstaculo", 10, 26, 8, 8, 5),
      redondo("Pozo", "obstaculo", 0, 18, 1, 1),
    ],
  },
  {
    nombre: "Hospital",
    elementos: [rect("Hospital", "obstaculo", 0, 18, 30, 14, 12), ...arboles("Árbol del patio", [[-9, 2], [9, 2]], 1, 6)],
  },
  {
    nombre: "Academia",
    elementos: [
      rect("Edificio de la Academia", "obstaculo", 0, 22, 30, 10, 10),
      redondo("Árbol del columpio", "obstaculo", -10, 6, 1.5, 8),
      ...arboles("Diana", [[8, -4], [10, -4], [12, -4]], 0.5, 2),
    ],
  },
  {
    nombre: "Campo de entrenamiento",
    elementos: [
      ...arboles("Poste", [[-2, 6], [0, 6], [2, 6]], 0.3, 1.5),
      redondo("Piedra memorial", "obstaculo", -7, 10, 1, 2),
      rect("Río", "agua", 22, 0, 8, 80),
      redondo("Foso de arena", "arena", 9, 7, 4),
      ...arboles("Árbol", [[-16, -12], [-18, 4], [-15, 18], [-6, 22], [6, 24], [12, 16]]),
    ],
  },

  // --- Konoha ---
  {
    nombre: "Bosque de Sakura",
    aldea: "Konoha",
    elementos: [
      ...arboles("Cerezo", [[-6, 6], [5, 9], [-11, -4], [9, -6], [-3, 16], [12, 18], [-14, 14], [2, -14]], 1, 7),
      redondo("Estanque", "agua", 0, 26, 6),
    ],
  },
  {
    nombre: "Bosque de la Muerte",
    aldea: "Konoha",
    elementos: [
      ...arboles("Árbol gigante", [[-8, 8], [9, 5], [-4, -10], [12, -12], [-15, -2], [3, 20], [-12, 22], [18, 16]], 3, 40),
      rect("Río", "agua", 0, 34, 60, 8),
      rect("Valla", "obstaculo", 0, -24, 60, 1, 4),
    ],
  },
  {
    nombre: "Valle del Fin",
    aldea: "Konoha",
    elementos: [
      rect("Río del valle", "agua", 0, 20, 40, 100),
      redondo("Estatua de Hashirama", "obstaculo", -26, 40, 6, 60),
      redondo("Estatua de Madara", "obstaculo", 26, 40, 6, 60),
      rect("Pared del valle oeste", "obstaculo", -36, 20, 8, 100, 80),
      rect("Pared del valle este", "obstaculo", 36, 20, 8, 100, 80),
    ],
  },

  // --- Kiri ---
  {
    nombre: "Isla del Norte",
    aldea: "Kiri",
    elementos: [rect("Mar", "agua", 0, 30, 80, 30), rect("Playa", "arena", 0, 11, 80, 8), ...arboles("Roca", [[-8, 6], [10, 10], [2, -8]], 2, 3), rect("Muelle", "obstaculo", 16, 14, 3, 10, 1)],
  },
  {
    nombre: "Isla del Oeste",
    aldea: "Kiri",
    elementos: [rect("Mar", "agua", -30, 0, 30, 80), rect("Playa", "arena", -11, 0, 8, 80), ...arboles("Pino", [[6, 8], [10, -6], [-4, 14], [14, 18]], 1, 9), redondo("Roca", "obstaculo", -6, -6, 2, 3)],
  },
  {
    nombre: "Fortaleza Shoseki",
    aldea: "Kiri",
    elementos: [
      rect("Muro de la fortaleza", "obstaculo", 0, 18, 40, 4, 12),
      rect("Torre oeste", "obstaculo", -22, 18, 6, 6, 18),
      rect("Torre este", "obstaculo", 22, 18, 6, 6, 18),
      rect("Foso", "agua", 0, 12, 50, 6),
    ],
  },
  {
    nombre: "Puerto y canales",
    aldea: "Kiri",
    elementos: [
      rect("Canal", "agua", 0, 10, 60, 6),
      rect("Dársena", "agua", 0, 32, 60, 16),
      rect("Almacén", "obstaculo", -14, -6, 12, 8, 6),
      rect("Barco", "obstaculo", 10, 30, 4, 12, 5),
      ...arboles("Cajas", [[4, -2], [-4, 2]], 1, 2),
    ],
  },

  // --- Suna ---
  {
    nombre: "Desfiladero de entrada",
    aldea: "Suna",
    elementos: [rect("Pared oeste", "obstaculo", -9, 10, 10, 60, 40), rect("Pared este", "obstaculo", 9, 10, 10, 60, 40)],
  },
  {
    nombre: "Mercado de especias",
    aldea: "Suna",
    elementos: [
      rect("Casas de adobe del oeste", "obstaculo", -10, 0, 8, 50, 5),
      rect("Casas de adobe del este", "obstaculo", 10, 0, 8, 50, 5),
      ...arboles("Toldo", [[-4, 4], [4, -6], [-3, -14]], 1, 2),
    ],
  },
  {
    nombre: "Oasis",
    aldea: "Suna",
    elementos: [redondo("Agua del oasis", "agua", 0, 14, 8), ...arboles("Palmera", [[-10, 10], [9, 6], [-6, 24], [8, 22]], 0.6, 8)],
  },

  // --- Iwa ---
  {
    nombre: "Puentes de roca",
    aldea: "Iwa",
    // Un barranco de 14 m de ancho que corta el mapa: se cruza por el puente del centro (4 m) o por el del este (3 m).
    elementos: [
      grieta("Barranco oeste", -21, 13, 38, 14, 60),
      grieta("Barranco del centro", 11, 13, 18, 14, 60),
      grieta("Barranco este", 32.5, 13, 19, 14, 60),
      redondo("Torre de roca", "obstaculo", -11, -8, 5, 30),
      redondo("Torre de roca norte", "obstaculo", -10, 29, 6, 30),
      redondo("Torre de roca este", "obstaculo", 14, 28, 5, 25),
      monte("Montaña del norte", 0, 46, 84, 12, 60),
      ...arboles("Roca", [[9, -4], [-5, 22]], 1.5, 3),
    ],
  },
  {
    nombre: "Cañón de roca",
    aldea: "Iwa",
    // Entre dos montañas, con una grieta que se estrecha: 3 m en el centro, 5 en los lados.
    elementos: [
      monte("Montaña oeste", -30, 10, 16, 80, 70),
      monte("Montaña este", 30, 10, 16, 80, 70),
      grieta("Grieta ancha oeste", -14, 9, 16, 5, 40),
      grieta("Grieta", 0, 9, 12, 3, 40),
      grieta("Grieta ancha este", 14, 9, 16, 5, 40),
      ...arboles("Peñasco", [[-9, 2], [8, 3], [-6, 18], [11, 20], [2, 26]], 2, 5),
      ...arboles("Aguja de roca", [[-15, -8], [15, 28], [-14, 30]], 2, 18),
    ],
  },
  {
    nombre: "Cantera",
    aldea: "Iwa",
    // Donde se entrena el Doton: pozos de sacar piedra, cráteres y bloques cortados.
    elementos: [
      agujero("Foso de la cantera", -9, 9, 4, 4),
      agujero("Foso pequeño", 10, 4, 2, 3),
      crater("Cráter grande", 7, 17, 6, 2.5),
      crater("Cráter pequeño", -6, -9, 3, 1.5),
      rect("Bloque de piedra 1", "obstaculo", -3, 5, 3, 2, 2),
      rect("Bloque de piedra 2", "obstaculo", 4, 9, 2, 3, 2),
      rect("Bloque de piedra 3", "obstaculo", -4, 18, 4, 2, 3),
      monte("Pared de la cantera", 0, 32, 60, 10, 25),
      monte("Escalón de roca", -24, 10, 10, 34, 8),
    ],
  },
  {
    nombre: "Minas",
    aldea: "Iwa",
    elementos: [redondo("Galería", "cueva", 0, 0, 30), ...arboles("Pilar", [[-6, 6], [6, 6], [-6, -6], [6, -6]], 1, 4), agujero("Pozo de la mina", -13, 3, 3, 15), grieta("Grieta de la galería", 4, 14, 16, 2, 25), ...arboles("Roca", [[-3, 17], [14, 9]], 1.5, 2), rect("Vagonetas", "obstaculo", 12, 0, 2, 6, 1.5)],
  },
  {
    nombre: "Montaña Roja",
    aldea: "Iwa",
    // Un campo de lava (Ivan, 24-12-2026: «más volcánico»): un río que solo se cruza por el paso de roca del
    // centro (8 m) o saltando de roca en roca, un lago al pie de la ladera y charcas por el lado del PJ.
    elementos: [
      rect("Río de lava oeste", "lava", -10, 11, 12, 5),
      rect("Río de lava oeste", "lava", -22, 8.5, 16, 5),
      rect("Río de lava este", "lava", 10, 11, 12, 5),
      rect("Río de lava este", "lava", 22, 13.5, 16, 5),
      redondo("Lago de lava", "lava", -14, 23, 5),
      redondo("Charca de lava oeste", "lava", -10, -7, 2),
      redondo("Charca de lava este", "lava", 11, -4, 2.5),
      ...arboles("Roca volcánica", [[-9, 11], [10, 11], [-3, 20], [12, 22]], 2, 4),
      ...arboles("Roca de basalto", [[-5, 4], [7, 3], [3, -12], [6, 26]], 1, 6),
      rect("Ladera volcánica", "obstaculo", 0, 34, 60, 8, 20),
    ],
  },
  {
    nombre: "Templo Heiwa",
    aldea: "Iwa",
    elementos: [rect("Templo", "obstaculo", 0, 20, 20, 12, 10), ...arboles("Farol de piedra", [[-5, 8], [5, 8]], 0.5, 2), rect("Estanque", "agua", -14, 6, 6, 8), monte("Montaña del templo", 0, 36, 70, 14, 50), ...arboles("Peñasco", [[16, 4], [-18, 18]], 2, 5)],
  },

  // --- Kumo ---
  {
    nombre: "Escaleras de la montaña",
    aldea: "Kumo",
    elementos: [
      monte("Roca nevada del oeste", -9, 10, 6, 50, 30),
      rect("Torre de la aldea", "obstaculo", 10, 26, 8, 8, 30),
      grieta("Precipicio", 21, 6, 8, 56, 80),
      deHielo(redondo("Carámbano caído", "obstaculo", 9, 6, 1.5, 4)),
      deHielo(redondo("Bloque de hielo", "obstaculo", -3, 18, 1.5, 3)),
      monte("Pico nevado", 34, 6, 16, 60, 90),
    ],
  },
  {
    nombre: "Cumbres heladas",
    aldea: "Kumo",
    // Nieve y hielo: un lago entre picos y una grieta de glaciar que se salta por el centro (2 m).
    elementos: [
      redondo("Lago helado", "hielo", -13, 14, 6),
      grieta("Grieta del glaciar oeste", -9, 6, 12, 3, 35),
      grieta("Grieta del glaciar", 0, 6, 6, 2, 35),
      grieta("Grieta del glaciar este", 11, 6, 16, 3.5, 35),
      ...arboles("Aguja de hielo", [[6, 13], [-4, 18], [13, 20], [9, -6]], 1.5, 9).map(deHielo),
      deHielo(rect("Pared de hielo", "obstaculo", 18, 13, 3, 10, 12)),
      monte("Pico nevado oeste", -32, 10, 18, 60, 100),
      monte("Pico nevado norte", 0, 36, 82, 14, 120),
    ],
  },
  {
    nombre: "Lago de la cordillera",
    aldea: "Kumo",
    // El lago baja por un río que cae en una garganta (cascada).
    elementos: [
      redondo("Lago de montaña", "agua", -14, 24, 11),
      rect("Río de deshielo", "agua", 4, 22, 18, 5),
      grieta("Garganta", 17, 15, 8, 40, 70),
      ...arboles("Roca nevada", [[-6, 7], [6, 11], [-12, 2], [7, -7]], 2, 4),
      deHielo(redondo("Bloque de hielo", "obstaculo", 1, 14, 1.5, 3)),
      monte("Pico nevado norte", -2, 46, 70, 14, 90),
      monte("Pico nevado este", 31, 12, 14, 56, 90),
    ],
  },
  {
    nombre: "Cascada de la Verdad",
    aldea: "Kumo",
    elementos: [rect("Poza", "agua", 0, 18, 30, 16), { ...rect("Pared de la cascada", "obstaculo", 0, 30, 40, 6, 50), aspecto: "montaña" }, grieta("Garganta de la poza", 18, 16, 6, 24, 40), ...arboles("Roca", [[-8, 4], [8, 6]], 1.5, 2)],
  },
  {
    nombre: "Puerto Kaminari",
    aldea: "Kumo",
    elementos: [rect("Mar", "agua", 0, 30, 80, 30), rect("Playa", "arena", 12, 11, 30, 8), rect("Muelle", "obstaculo", -8, 10, 3, 10, 1), rect("Almacén", "obstaculo", 14, -4, 10, 8, 6)],
  },
  {
    nombre: "Templo Miroku",
    aldea: "Kumo",
    elementos: [rect("Templo", "obstaculo", 0, 20, 20, 12, 10), ...arboles("Campana", [[-6, 8]], 1, 3), ...arboles("Pino", [[10, 4], [-12, -4]], 1, 9), monte("Pico nevado del templo", 0, 38, 70, 16, 80), deHielo(redondo("Bloque de hielo", "obstaculo", -14, 12, 1.5, 3)), grieta("Barranco del templo", 20, 8, 6, 34, 50)],
  },

  {
    // Arena de la tercera prueba del examen chūnin (normas 8.4): campo ovalado de 120 m
    // (este-oeste) por 80 m (norte-sur), cerrado por un muro de 15 m (gradas por fuera) que
    // echa sombra; dentro, solo dos zonas de arena. El muro son tramos redondos pegados, porque el mapa solo tiene
    // rectángulos y círculos. El PJ empieza en el centro.
    nombre: "Estadio del examen",
    elementos: [...Array.from({ length: TRAMOS_ESTADIO }, (_, i) => {
      const a = (2 * Math.PI * i) / TRAMOS_ESTADIO;
      const x = (ESTADIO.ancho / 2 + 2.5) * Math.sin(a);
      const y = (ESTADIO.largo / 2 + 2.5) * Math.cos(a);
      return redondo(`Muro ${i + 1}`, "obstaculo", Math.round(x * 10) / 10, Math.round(y * 10) / 10, 2.5, 15);
    }), redondo("Zona de arena oeste", "arena", -28, 8, 12), redondo("Zona de arena este", "arena", 28, -8, 12)],
  },

  // --- Fuera de las aldeas ---
  {
    nombre: "Llanura",
    fuera: true,
    elementos: [],
  },
  {
    nombre: "Camino",
    fuera: true,
    elementos: [...arboles("Árbol", [[-8, 4], [9, 10], [-10, 20], [8, -8], [-7, -14]])],
  },
  {
    nombre: "Bosque",
    fuera: true,
    elementos: arboles("Árbol", [[-4, 5], [5, 7], [-9, -3], [8, -4], [-2, 14], [10, 16], [-12, 12], [2, -10], [-6, 22], [13, 2]]),
  },
  {
    nombre: "Puente sobre el río",
    fuera: true,
    elementos: [rect("Río (oeste del puente)", "agua", -11, 12, 18, 10), rect("Río (este del puente)", "agua", 11, 12, 18, 10), ...arboles("Árbol", [[-8, -4], [9, 24]])],
  },
  {
    nombre: "Cueva",
    fuera: true,
    elementos: [redondo("Cueva", "cueva", 0, 0, 30), ...arboles("Roca", [[-5, 8], [6, 12], [0, -6]], 1.5, 3)],
  },
  {
    nombre: "Costa",
    fuera: true,
    elementos: [rect("Mar", "agua", 0, 30, 80, 30), rect("Playa", "arena", 0, 9, 80, 12), ...arboles("Roca", [[-10, 6], [7, 10]], 2, 3)],
  },
  {
    nombre: "Lago",
    fuera: true,
    elementos: [redondo("Lago", "agua", 0, 22, 14), redondo("Orilla de arena", "arena", 10, 10, 5), ...arboles("Árbol", [[-14, 4], [12, 6], [-18, 26]])],
  },
  {
    nombre: "Desierto",
    fuera: true,
    elementos: arboles("Duna", [[-10, 10], [12, 18], [0, -12]], 5, 4),
  },
  {
    nombre: "Paso de montaña",
    fuera: true,
    elementos: [rect("Pared oeste", "obstaculo", -8, 10, 6, 60, 30), rect("Pared este", "obstaculo", 9, 10, 6, 60, 30), redondo("Roca caída", "obstaculo", 2, 12, 1.5, 2)],
  },
];

/** El escenario de la biblioteca por su nombre (sin tildes ni mayúsculas; vale «Konoha: Valle del Fin»). */
export function escenarioDe(nombre: string): Escenario | undefined {
  const n = normal(nombre.replace(/^\s*(konoha|kiri|suna|iwa|kumo)\s*[:,-]\s*/i, ""));
  return ESCENARIOS.find((e) => normal(e.nombre) === n);
}

/**
 * De qué aldea es el sitio: la que lleve delante («Suna: Academia»), la suya o, en los lugares que
 * valen para todas, la del PJ. El desierto que rodea Suna cuenta como Suna (Ivan, 23-12-2026).
 */
export function aldeaDelLugar(pedido: string, lugar: Escenario, aldeaPJ?: string): string | undefined {
  if (normal(lugar.nombre) === "desierto") return "suna";
  if (lugar.fuera) return undefined;
  const delante = /^\s*(konoha|kiri|suna|iwa|kumo)\s*[:,-]/i.exec(pedido)?.[1];
  return normal(lugar.aldea ?? delante ?? aldeaPJ ?? "") || undefined;
}

/** Los nombres de la biblioteca agrupados, para la herramienta del narrador. */
export function listaDeEscenarios(): string {
  const de = (f: (e: Escenario) => boolean) =>
    ESCENARIOS.filter(f)
      .map((e) => e.nombre)
      .join(", ");
  const aldeas = ["Konoha", "Kiri", "Suna", "Iwa", "Kumo"] as const;
  return [
    `En cualquier aldea: ${de((e) => !e.aldea && !e.fuera)}.`,
    ...aldeas.map((a) => `${a}: ${de((e) => e.aldea === a)}.`),
    `Fuera de las aldeas: ${de((e) => !!e.fuera)}.`,
  ].join(" ");
}
