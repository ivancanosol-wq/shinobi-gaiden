import Svg, { Circle, G, Path } from 'react-native-svg';

import type { Aldea } from '@/api/tipos';

/**
 * Símbolos de las aldeas dibujados a trazo de tinta (viewBox 100×100).
 * Son versiones propias y simplificadas; para cambiarlos basta con tocar
 * los trazos de TRAZOS.
 */
const TRAZOS: Record<Aldea, string[]> = {
  // Hoja con espiral, punta y tallo.
  KONOHA: [
    'M52 54 c-3 0 -4 -4 -1 -5 c5 -2 9 3 7 8 c-3 7 -14 7 -17 -1 c-4 -10 4 -20 15 -20 c13 0 21 12 18 24 c-3 14 -18 22 -32 18 c-14 -4 -21 -18 -17 -32 c3 -11 12 -18 22 -21 L80 14 L62 30',
    'M30 80 L18 92',
  ],
  // Cuatro trazos de niebla ondulada.
  KIRI: [
    'M22 20 c8 10 -6 20 2 30 c8 10 -6 20 2 30',
    'M40 14 c8 12 -6 24 2 36 c8 12 -6 24 2 36',
    'M58 14 c8 12 -6 24 2 36 c8 12 -6 24 2 36',
    'M76 20 c8 10 -6 20 2 30 c8 10 -6 20 2 30',
  ],
  // Reloj de arena.
  SUNA: [
    'M22 18 L78 18 M22 82 L78 82',
    'M28 18 C28 40 50 42 50 50 C50 58 72 60 72 82',
    'M72 18 C72 40 50 42 50 50 C50 58 28 60 28 82',
    'M40 72 L60 72',
  ],
  // Dos peñas.
  IWA: ['M14 80 L40 26 L54 52 L64 38 L86 80 Z', 'M40 26 L34 50 L46 58 M64 38 L62 60'],
  // Nube con remolino y rayo.
  KUMO: [
    'M18 66 c-10 0 -10 -16 2 -16 c0 -14 18 -18 24 -8 c4 -12 26 -12 28 4 c12 -2 16 20 2 20 Z',
    'M42 58 c0 -7 11 -7 11 0 c0 4 -6 5 -6 1',
    'M50 72 L42 86 L54 84 L48 96',
  ],
};

export function SimboloAldea({
  aldea,
  tamano = 48,
  color,
  grosor = 6,
  opacidad = 1,
  tachado = false,
  colorTachado,
}: {
  aldea: Aldea;
  tamano?: number;
  color: string;
  grosor?: number;
  opacidad?: number;
  /** Renegado: un tajo atraviesa el símbolo, como en la bandana rayada. */
  tachado?: boolean;
  colorTachado?: string;
}) {
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 100 100" opacity={opacidad}>
      <G fill="none" stroke={color} strokeWidth={grosor} strokeLinecap="round" strokeLinejoin="round">
        {TRAZOS[aldea].map((d, i) => (
          <Path key={i} d={d} />
        ))}
      </G>
      {tachado ? (
        <Path
          d="M4 62 L96 38"
          stroke={colorTachado ?? color}
          strokeWidth={grosor * 1.2}
          strokeLinecap="round"
        />
      ) : null}
    </Svg>
  );
}

/** Emblema del juego: círculo zen a pincel con un shuriken. */
export function EmblemaComun({
  tamano = 160,
  tinta,
  sello,
  papel,
  parte,
}: {
  tamano?: number;
  tinta: string;
  sello: string;
  papel: string;
  /** Solo el círculo o solo el shuriken, para poder girar este último. */
  parte?: 'circulo' | 'shuriken';
}) {
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 100 100">
      {parte !== 'shuriken' ? (
        <Path
          fill={tinta}
          opacity={0.9}
          d="M58 8 C82 12 96 34 92 58 C88 82 64 96 42 92 C20 88 6 68 8 46 C10 28 22 14 38 9 C26 16 15 30 15 47 C15 68 30 85 49 86 C70 87 86 72 87 52 C88 32 75 16 58 12 Z"
        />
      ) : null}
      {parte !== 'circulo' ? (
        <G transform="translate(50 50) rotate(20)">
          <Path fill={sello} d="M0 -30 L7 -7 L30 0 L7 7 L0 30 L-7 7 L-30 0 L-7 -7 Z" />
          <Circle r={5} fill={papel} />
        </G>
      ) : null}
    </Svg>
  );
}
