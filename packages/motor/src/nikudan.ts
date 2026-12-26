/**
 * Las dos partes del Baika No Jutsu: Nikudan Sensha (AKIM002R). Aparte de combate/nikudan.ts, y sin importar nada, para que
 * posiciones.ts pueda mirarlas.
 */
import type { Participante } from "./combate/base.js";

export const NIKUDAN = "AKIM002R";
export const RODAR = "Nikudan Sensha";
export const BAIKA = "Baika";

export const esParte = (forma: string | null | undefined, parte: string): boolean => !!forma && forma.toLowerCase() === parte.toLowerCase();
const parteDe = (p: Participante) => p.mantenidas.find((m) => m.id === NIKUDAN)?.forma;
/** Está expandido, quieto. */
export const enBaika = (p: Participante): boolean => esParte(parteDe(p), BAIKA);
/** Va rodando. */
export const rodando = (p: Participante): boolean => esParte(parteDe(p), RODAR);
/** En el Baika no se desplaza, ni con Shintai Kanri. */
export const motivoExpandido = (p: Participante): string | null => (enBaika(p) ? `${p.nombre} está expandido en el Baika: no se puede desplazar, salvo rodando con el Nikudan Sensha.` : null);
