/** Lo que expone escritorio/preload.js en la app de Windows. En el móvil y la demo no existe. */
export type PuenteEscritorio = {
  pantallaCompleta: () => Promise<boolean>;
  ponerPantallaCompleta: (activa: boolean) => Promise<boolean>;
};

export function puente(): PuenteEscritorio | null {
  const g = globalThis as { escritorio?: PuenteEscritorio };
  return g.escritorio ?? null;
}

/**
 * Los botones de minimizar y cerrar la app van arriba a la derecha, encima de todo (preload.js):
 * ahí no se pone nada que se toque (Ivan, 23-12-2026). Alto y ancho que ocupan; 0 fuera del PC.
 */
export const botonesDeLaApp = () => (puente() ? { alto: 48, ancho: 100 } : { alto: 0, ancho: 0 });
