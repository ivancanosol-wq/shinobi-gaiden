/** Enjambres de los Aburame: nombres y constantes, sin imports para no cruzarlos al cargar (como nikudan.ts). */
export const KIKAICHU = "ABUR101B";
/** Kikaichū No Hōi: se quedan sobre quien tocan y le dan Restricción. */
export const HOI = "ABUR001R";
export const TATE = "ABUR102E";
export const YUDO = "ABUR103E";
/** Reducción de Visión de cada enjambre que impacta (Ivan, 27-12-2026). */
export const VISION_POR_ENJAMBRE = 2;
export const GEKIDO = "ABUR101E";
/** Como arma arrojadiza en una técnica de Bukijutsu: sale con el nombre de su jutsu (armas-creadas.ts). */
export const ENJAMBRE_ARMA = "Kikaichū: Enjambre";
/** Un enjambre no se clava ni se queda en el suelo: vuelve con su dueño. */
export const esEnjambre = (nombre: string): boolean => nombre.startsWith(ENJAMBRE_ARMA);
/** Cómo lo puede pedir quien escribe. */
export const PIDE_ENJAMBRE = /^(enjambres?( de (kikaichu|insectos))?|kikaichus?)$/;
