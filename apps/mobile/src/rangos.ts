import type { Aldea, Rango } from '@/api/tipos';
import { ALDEAS } from '@/aldeas';

/**
 * Lo que luce la app según el rango shinobi del PJ (Ivan, 24-12-2026; normas 8.3): solo es adorno, no
 * cambia ninguna regla. Los dibujos están en components/adorno-rango.tsx.
 */
export interface AdornoRango {
  nombre: string;
  /** Shurikens de la cinta: cuánto ha subido (Tokubetsu Jōnin y Jōnin están a la misma altura). */
  estrellas: number;
  /** Del brillo a la sombra. */
  metal: readonly [string, string, string];
  /** Esquinas de la tarjeta y de las losas. */
  esquinas: 'ninguna' | 'lisas' | 'labradas';
  /** Halo que gira detrás del medallón y brillo que cruza la tarjeta. */
  vivo: boolean;
}

const ACERO = ['#F2F5F7', '#A9B4BD', '#56626C'] as const;
const BRONCE = ['#F6CFA0', '#C07C3E', '#6B3C16'] as const;
const PLATA = ['#FFFFFF', '#C3CEDA', '#66758A'] as const;
const NEGRO = ['#8D93A3', '#474C5B', '#191B24'] as const;
const ORO = ['#FFF0B0', '#E3AE35', '#855508'] as const;

/** Academia no lleva adorno: es el punto de partida. */
export const ADORNOS: Record<Exclude<Rango, 'ACADEMIA'>, AdornoRango> = {
  GENIN: { nombre: 'Genin', estrellas: 1, metal: ACERO, esquinas: 'ninguna', vivo: false },
  CHUNIN: { nombre: 'Chūnin', estrellas: 2, metal: BRONCE, esquinas: 'lisas', vivo: false },
  TOKUBETSU_JONIN: { nombre: 'Tokubetsu Jōnin', estrellas: 3, metal: BRONCE, esquinas: 'lisas', vivo: false },
  JONIN: { nombre: 'Jōnin', estrellas: 3, metal: PLATA, esquinas: 'labradas', vivo: false },
  ANBU: { nombre: 'ANBU', estrellas: 4, metal: NEGRO, esquinas: 'labradas', vivo: false },
  SANNIN: { nombre: 'Sannin', estrellas: 5, metal: ORO, esquinas: 'labradas', vivo: true },
  KAGE: { nombre: 'Kage', estrellas: 6, metal: ORO, esquinas: 'labradas', vivo: true },
};

export const LISTA_RANGOS: Rango[] = ['ACADEMIA', 'GENIN', 'CHUNIN', 'TOKUBETSU_JONIN', 'JONIN', 'ANBU', 'SANNIN', 'KAGE'];

export function adornoDe(rango: Rango | null): AdornoRango | null {
  return rango && rango !== 'ACADEMIA' ? (ADORNOS[rango] ?? null) : null;
}

/** Un Kage lleva el título de su aldea (Hokage, Raikage…); si es renegado, ya no. */
export function nombreDeRango(rango: Rango, aldea: Aldea | null, renegado: boolean): string {
  if (rango === 'ACADEMIA') return 'Academia';
  if (rango === 'KAGE' && aldea && !renegado) return ALDEAS[aldea].kage;
  return ADORNOS[rango]?.nombre ?? '';
}

/** Color del sombrero de cada Kage. */
export const SOMBRERO: Record<Aldea, string> = {
  KONOHA: '#C8332B',
  KIRI: '#2F6FB5',
  SUNA: '#3C8A4E',
  IWA: '#8A5A34',
  KUMO: '#D9A028',
};
