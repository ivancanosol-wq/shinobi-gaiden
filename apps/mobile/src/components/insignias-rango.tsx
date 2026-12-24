import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { Rango } from '@/api/tipos';
import { useTema } from '@/components/tema';
import { ADORNOS, escalaHasta, nombreDeRango, SOMBRERO } from '@/rangos';

/**
 * Insignias de la tarjeta del menú (Ivan, 24-12-2026): cada rango tiene la suya, con su forma, su color y su
 * dibujo, y se van sumando al ascender. La del rango actual es la grande.
 */
const TINTA = '#1B1A20';
const PAPEL = '#FBF6EA';
const ROJO = '#C8332B';

/** Puntos de un polígono o una estrella de n puntas, en una caja de -20 a 20. */
function figura(n: number, fuera: number, dentro = fuera, giro = 0): string {
  const pasos = dentro === fuera ? n : n * 2;
  const puntos = Array.from({ length: pasos }, (_, i) => {
    const r = dentro !== fuera && i % 2 ? dentro : fuera;
    const a = ((giro - 90 + (360 / pasos) * i) * Math.PI) / 180;
    return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${puntos.join(' L')} Z`;
}

const CIRCULO = 'M0 -17 A17 17 0 1 1 0 17 A17 17 0 1 1 0 -17 Z';

/** Contorno de cada insignia y su esmalte. */
const FORMAS: Record<Rango, { d: string; esmalte: string }> = {
  // Tablilla de madera.
  ACADEMIA: { d: 'M-13 -17 L13 -17 Q16 -17 16 -14 L16 14 Q16 17 13 17 L-13 17 Q-16 17 -16 14 L-16 -14 Q-16 -17 -13 -17 Z', esmalte: '#C08A50' },
  // Placa de la bandana.
  GENIN: { d: 'M-15 -11 L15 -11 Q18 -11 18 -8 L18 8 Q18 11 15 11 L-15 11 Q-18 11 -18 8 L-18 -8 Q-18 -11 -15 -11 Z', esmalte: '#35557A' },
  CHUNIN: { d: CIRCULO, esmalte: '#4B7A3A' },
  TOKUBETSU_JONIN: { d: 'M0 -18 L16 -12 L16 1 C16 10 8 16 0 19 C-8 16 -16 10 -16 1 L-16 -12 Z', esmalte: '#C2611C' },
  JONIN: { d: figura(6, 18.5), esmalte: '#1F4E8C' },
  ANBU: { d: figura(4, 19.5), esmalte: '#7E1F2C' },
  SANNIN: { d: figura(8, 19, 15.5), esmalte: '#5B3A8C' },
  KAGE: { d: figura(12, 19.5, 15), esmalte: '#F6DE92' },
};

function dibujo(rango: Rango, metal: readonly [string, string, string], sombrero: string): ReactNode {
  switch (rango) {
    case 'ACADEMIA':
      // Diana de prácticas sobre las vetas de la tabla.
      return (
        <G>
          <Path d="M-14 -11 C-6 -14 6 -9 14 -12 M-14 11 C-5 8 6 14 14 11 M-14 0 L-11 0 M11 1 L14 1" fill="none" stroke={metal[2]} strokeWidth={1.2} opacity={0.6} />
          <Circle r={9.5} fill={PAPEL} stroke={TINTA} strokeWidth={1} />
          <Circle r={6} fill={ROJO} />
          <Circle r={3} fill={PAPEL} />
          <Path d="M10 -13 L2 -1 L0 0 L0.6 -2.2 L8 -14.5 Z" fill="#EEF2F5" stroke={TINTA} strokeWidth={0.9} strokeLinejoin="round" />
        </G>
      );
    case 'GENIN':
      // Placa de metal con la hoja, sus dos clavos y las cintas.
      return (
        <G>
          <Rect x={-9.5} y={-7} width={19} height={14} rx={2} fill={metal[0]} stroke={TINTA} strokeWidth={1} />
          <Path d="M0 0 c-1 -2 2 -3 3 -1 c1 3 -3 5 -5 3 c-3 -3 -1 -7 3 -7 L6 -5" fill="none" stroke={TINTA} strokeWidth={1.7} strokeLinecap="round" />
          <Circle cx={-14} cy={0} r={1.8} fill={metal[0]} />
          <Circle cx={14} cy={0} r={1.8} fill={metal[0]} />
        </G>
      );
    case 'CHUNIN':
      // Los pergaminos del examen: el del Cielo sobre el de la Tierra.
      return (
        <G strokeLinejoin="round">
          {(['#8FB6E8', PAPEL] as const).map((papel, i) => (
            <G key={papel} transform={`rotate(${i ? 40 : -40})`} stroke={TINTA} strokeWidth={1}>
              <Rect x={-11} y={-3.5} width={22} height={7} fill={papel} />
              <Rect x={-13} y={-4.5} width={4} height={9} rx={1} fill="#8A5A34" />
              <Rect x={9} y={-4.5} width={4} height={9} rx={1} fill="#8A5A34" />
              <Rect x={-2} y={-3.5} width={4} height={7} fill={ROJO} />
            </G>
          ))}
        </G>
      );
    case 'TOKUBETSU_JONIN':
      // Kunai de especialista.
      return (
        <G stroke={TINTA} strokeWidth={1} strokeLinejoin="round">
          <Path d="M0 15 L5.5 1 L1.8 -3 L-1.8 -3 L-5.5 1 Z" fill="#EEF2F5" />
          <Path d="M0 14 L0 -2" />
          <Rect x={-1.8} y={-9} width={3.6} height={6.5} fill={ROJO} />
          <Circle cx={0} cy={-11.5} r={2.6} fill="none" stroke="#EEF2F5" strokeWidth={1.8} />
        </G>
      );
    case 'JONIN':
      return (
        <G strokeLinejoin="round">
          <Path d="M0 -14 C2 -6 6 -5 14 0 C6 2 5 6 0 14 C-2 6 -6 5 -14 0 C-6 -2 -5 -6 0 -14 Z" fill="#EEF2F5" stroke={TINTA} strokeWidth={1} />
          <Circle r={2.8} fill="#1F4E8C" stroke={TINTA} strokeWidth={1} />
        </G>
      );
    case 'ANBU':
      return (
        <G strokeLinejoin="round" strokeLinecap="round">
          <Path d="M-9.5 -11 L-4 -7.5 L4 -7.5 L9.5 -11 C11 -2 9 5 0 11 C-9 5 -11 -2 -9.5 -11 Z" fill={PAPEL} stroke={TINTA} strokeWidth={1} />
          <Path d="M-6.5 -1.5 L-2 0.5 M6.5 -1.5 L2 0.5" stroke={TINTA} strokeWidth={2} />
          <Path d="M0 -6 L0 -3 M-6.5 3 L-3.5 4 M6.5 3 L3.5 4" stroke={ROJO} strokeWidth={1.8} />
        </G>
      );
    case 'SANNIN':
      // Tres magatamas, una por cada uno de los legendarios.
      return (
        <G>
          {[0, 120, 240].map((g) => (
            <Path key={g} transform={`rotate(${g}) translate(0 -7.5)`} d="M-4 0 A4 4 0 1 1 4 0 C4 4 0 6.5 -5 6 C-2.5 5 -1.5 4 -1 3.6 C-3 3 -4 2 -4 0 Z" fill={metal[0]} stroke={TINTA} strokeWidth={0.8} />
          ))}
        </G>
      );
    case 'KAGE':
      return (
        <G strokeLinejoin="round" stroke={TINTA} strokeWidth={1}>
          <Path d="M0 -11 C4 -6 9 1 14 5 C8 9 -8 9 -14 5 C-9 1 -4 -6 0 -11 Z" fill={PAPEL} />
          <Path d="M0 -11 C2 -6 5 2 6 7.6 C3 8.2 -3 8.2 -6 7.6 C-5 2 -2 -6 0 -11 Z" fill={sombrero} />
          <Ellipse cx={0} cy={2.5} rx={2.6} ry={2.4} fill={PAPEL} stroke="none" />
        </G>
      );
  }
}

/** Una insignia suelta. */
export function InsigniaRango({ rango, tamano }: { rango: Rango; tamano: number }) {
  const { simbolo } = useTema();
  const { metal } = ADORNOS[rango];
  const { d, esmalte } = FORMAS[rango];
  return (
    <Svg width={tamano} height={tamano} viewBox="-22 -22 44 44">
      <Path d={d} fill={TINTA} opacity={0.35} transform="translate(0 1.8)" stroke={TINTA} strokeWidth={4} strokeLinejoin="round" />
      <Path d={d} fill={esmalte} stroke={metal[2]} strokeWidth={4.6} strokeLinejoin="round" />
      <Path d={d} fill="none" stroke={metal[1]} strokeWidth={2.6} strokeLinejoin="round" />
      <Path d={d} fill="none" stroke={metal[0]} strokeWidth={0.8} strokeLinejoin="round" />
      {dibujo(rango, metal, simbolo ? SOMBRERO[simbolo] : ROJO)}
    </Svg>
  );
}

/** La del rango actual, en grande, y detrás las de los rangos por los que se pasa para llegar a él. */
export function FilaInsignias() {
  const { rango, simbolo, renegado } = useTema();
  const escala = escalaHasta(rango);
  if (!rango || !escala.length) return null;
  return (
    <View
      style={styles.fila}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Insignias: ${escala.map((r) => (r === rango ? nombreDeRango(r, simbolo, renegado) : ADORNOS[r].nombre)).join(', ')}`}
    >
      {[...escala].reverse().map((r) => (
        <InsigniaRango key={r} rango={r} tamano={r === rango ? 38 : 25} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 1, marginLeft: -2 },
});
