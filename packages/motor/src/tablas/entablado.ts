/**
 * El estado Entablado (normas 14.4, «Entablado: los golpes de Taijutsu»): lo que hacen ahí los tres
 * golpes. No está en la tabla de Taijutsu porque lo dice el estado; `tablas.test.ts` lo compara con las normas.
 */
export interface GolpeEntablado {
  id: string;
  nombre: string;
  comparativa: string;
  /** El golpe al que gana, con +ventaja. */
  venceA: string;
}
export const ENTABLADO = {
  /** Quien usa el golpe que vence al otro, y quien ganó antes con un Agarre. */
  ventaja: "MFUEx1",
  /** Turnos sin poder entablar al romperse. */
  cooldown: 1,
  golpes: [
    { id: "TAIJ001R", nombre: "Golpe Rápido", comparativa: "MDESx2", venceA: "Agarre" },
    { id: "TAIJ002R", nombre: "Golpe Fuerte", comparativa: "MFUEx2", venceA: "Golpe Rápido" },
    { id: "TAIJ003R", nombre: "Agarre", comparativa: "MFUE+MDES", venceA: "Golpe Fuerte" },
  ] as GolpeEntablado[],
} as const;

/** Estado Derribado (normas 14.4). Aquí, sin imports, porque lo miran plan.ts y maniobras.ts, que se importan entre sí. */
export const DERRIBADO = "Derribado";
