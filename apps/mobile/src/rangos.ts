import type { Aldea, Rango } from '@/api/tipos';
import { ALDEAS } from '@/aldeas';

/**
 * Lo que luce la app según el rango shinobi del PJ (Ivan, 24-12-2026; normas 8.3): solo es adorno, no
 * cambia ninguna regla. Los dibujos están en components/adorno-rango.tsx.
 */
export interface AdornoRango {
  nombre: string;
  /** Del brillo a la sombra. */
  metal: readonly [string, string, string];
  /** Los colores del degradado del marco y del aro. */
  tonos: readonly string[];
  material: Material;
  /** Esquinas de la tarjeta y de las losas. */
  esquinas: 'ninguna' | 'lisas' | 'labradas';
  /** Brillo que cruza la tarjeta: 0, nada; 1, entero. */
  brillo: number;
  /** Destellos que se encienden en el marco (hasta 6). */
  destellos: number;
}

export type Material = 'madera' | 'bronce' | 'plata' | 'oro' | 'esmeralda' | 'diamante' | 'estelar';

const MATERIALES: Record<Material, Pick<AdornoRango, 'metal' | 'tonos' | 'material'>> = {
  madera: { material: 'madera', metal: ['#DDB27A', '#A8713C', '#573214'], tonos: ['#C58E55', '#A8713C', '#8A5A2C', '#B47C46'] },
  bronce: { material: 'bronce', metal: ['#F6CFA0', '#C07C3E', '#6B3C16'], tonos: ['#F0BE88', '#C07C3E', '#8A5424', '#D9975A', '#7A4519'] },
  plata: { material: 'plata', metal: ['#FFFFFF', '#C3CEDA', '#5C6B80'], tonos: ['#FFFFFF', '#C3CEDA', '#8493A6', '#EEF3F8', '#7C8A9C'] },
  oro: { material: 'oro', metal: ['#FFF0B0', '#E3AE35', '#855508'], tonos: ['#FFF0B0', '#E3AE35', '#B47C14', '#FFE083', '#A66E0E'] },
  esmeralda: { material: 'esmeralda', metal: ['#C4FFE2', '#1FA86A', '#064D33'], tonos: ['#7BF0B8', '#22B573', '#0B7A4D', '#4FE0A0', '#086040'] },
  diamante: { material: 'diamante', metal: ['#FFFFFF', '#A9DEF5', '#3A78A3'], tonos: ['#FFFFFF', '#B5E6FA', '#7CC0E4', '#F2FBFF', '#9CBCF2', '#FFFFFF'] },
  estelar: { material: 'estelar', metal: ['#FFFFFF', '#B79CFF', '#35256E'], tonos: ['#5FE3F5', '#9C8CFF', '#FF8AD4', '#FFD67A', '#7DF5B8', '#6FB4FF', '#C58BFF'] },
};

/** El orden de los materiales es de Ivan (24-12-2026): de la madera de la Academia al marco estelar del Kage. */
export const ADORNOS: Record<Rango, AdornoRango> = {
  ACADEMIA: { nombre: 'Academia', ...MATERIALES.madera, esquinas: 'ninguna', brillo: 0, destellos: 0 },
  GENIN: { nombre: 'Genin', ...MATERIALES.bronce, esquinas: 'ninguna', brillo: 0.4, destellos: 0 },
  CHUNIN: { nombre: 'Chūnin', ...MATERIALES.plata, esquinas: 'lisas', brillo: 0.6, destellos: 0 },
  TOKUBETSU_JONIN: { nombre: 'Tokubetsu Jōnin', ...MATERIALES.oro, esquinas: 'lisas', brillo: 1, destellos: 3 },
  JONIN: { nombre: 'Jōnin', ...MATERIALES.oro, esquinas: 'labradas', brillo: 1, destellos: 3 },
  ANBU: { nombre: 'ANBU', ...MATERIALES.esmeralda, esquinas: 'labradas', brillo: 1, destellos: 4 },
  SANNIN: { nombre: 'Sannin', ...MATERIALES.diamante, esquinas: 'labradas', brillo: 1, destellos: 5 },
  KAGE: { nombre: 'Kage', ...MATERIALES.estelar, esquinas: 'labradas', brillo: 1, destellos: 6 },
};

export const LISTA_RANGOS: Rango[] = ['ACADEMIA', 'GENIN', 'CHUNIN', 'TOKUBETSU_JONIN', 'JONIN', 'ANBU', 'SANNIN', 'KAGE'];

export function adornoDe(rango: Rango | null): AdornoRango | null {
  return rango ? (ADORNOS[rango] ?? null) : null;
}

const ESCALA: Rango[] = ['GENIN', 'CHUNIN', 'JONIN', 'ANBU', 'SANNIN', 'KAGE'];

/** Rangos de la escala (normas 8.3) hasta el actual; la de madera de la Academia se deja al graduarse. Tokubetsu Jōnin es un camino aparte que acaba en él. */
export function escalaHasta(rango: Rango | null): Rango[] {
  if (!rango) return [];
  if (rango === 'ACADEMIA') return ['ACADEMIA'];
  if (rango === 'TOKUBETSU_JONIN') return ['GENIN', 'CHUNIN', 'TOKUBETSU_JONIN'];
  return ESCALA.slice(0, ESCALA.indexOf(rango) + 1);
}

/** Un Kage lleva el título de su aldea (Hokage, Raikage…); si es renegado, ya no. */
export function nombreDeRango(rango: Rango, aldea: Aldea | null, renegado: boolean): string {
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
