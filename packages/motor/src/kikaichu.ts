/** Enjambres de los Aburame: nombres y constantes, sin imports para no cruzarlos al cargar (como nikudan.ts). */
export const KIKAICHU = "ABUR101B";
/** Kikaichū No Hōi: se quedan sobre quien tocan y le dan Restricción. */
export const HOI = "ABUR001R";
export const TATE = "ABUR102E";
export const YUDO = "ABUR103E";
/** Reducción de Visión de cada enjambre que impacta (Ivan, 27-12-2026). */
export const VISION_POR_ENJAMBRE = 2;
export const GEKIDO = "ABUR101E";
/** Kikai Hyouji: mete enjambres suyos en las trampas al ponerlas. */
export const HYOUJI = "ABUR202E";
/** Kōsatsu No Hime: el Explorador va y vuelve en un turno, o se queda dentro del cuerpo. */
export const KOSATSU = "ABUR301E";
/** Jumon No Kansatsu: los insectos del Jumon No Kikai exploran y rastrean alrededor de su trampa. */
export const KANSATSU = "ABUR203E";
/** Fukumimizu No Tsubo: la vasija y sus razas (vasija.ts). */
export const TSUBO = "ABUR302E";
/** Lo que hace cada raza nueva en vez del Bloqueo, por enjambre que llega (Ivan, 27-12-2026). */
export const RAZAS = {
  Venenosos: { valor: 1, tipo: "de Infección" },
  Chupadores: { valor: 5, tipo: "de Chakra Drenado" },
  Pegajosos: { valor: 1, tipo: "de Reducción de Velocidad (2 turnos)" },
} as const;
export type Raza = keyof typeof RAZAS;
export const NORMALES = "Normales";
/** La vasija con los mismos insectos que el cuerpo: solo de reserva. */
export const MISMA_RAZA = "Misma raza";
/** Los que se meten en el cuerpo del rival (rinkaichu.ts). */
export const RINKAICHU = "ABUR303E";
/** Acciones de elegir los insectos: el turno completo para cambiarlos por los de la vasija; ninguna si solo es la reserva o si lleva los Rinkaichū. */
export const accionesDeInsectos = (id: string, variante?: string | null): number | null => (id === RINKAICHU ? 0 : id !== TSUBO ? null : variante === MISMA_RAZA ? 0 : 3);
