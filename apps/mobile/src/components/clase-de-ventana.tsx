import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { espacio, fuentes, radio } from '@/theme';

/**
 * Qué se está decidiendo en una ventana del turno (Ivan, 28-12-2026: que quede muy claro cuándo eliges para moverte y
 * cuándo para apuntar u otra cosa): cada clase, su color, su dibujo y su frase, en la franja de arriba y en el marco del
 * mapa. Los colores son los mismos en todos los temas, para aprenderlos una vez.
 */
export type ClaseDeVentana = 'moverte' | 'apuntar' | 'esquivar' | 'defenderte' | 'como';

export const CLASES: Record<ClaseDeVentana, { titulo: string; frase: string; color: string }> = {
  moverte: { titulo: 'Moverte', frase: 'Tocas a dónde vas tú. Es lo último del segundo.', color: '#2C6E3F' },
  apuntar: { titulo: 'Apuntar', frase: 'Tocas a dónde va lo que lanzas. Tú no te mueves.', color: '#A8321F' },
  esquivar: { titulo: 'Esquivar', frase: 'Tocas a dónde te apartas del ataque.', color: '#1F5C8C' },
  defenderte: { titulo: 'Defenderte', frase: 'Eliges qué haces contra este ataque.', color: '#1F5C8C' },
  como: { titulo: 'Cómo lo haces', frase: 'Mejoras, forma o armas. Aún no apuntas ni te mueves.', color: '#6A4A86' },
};

function Dibujo({ clase }: { clase: ClaseDeVentana }) {
  const trazo = { stroke: '#FFFFFF', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={30} height={30} viewBox="0 0 24 24">
      {clase === 'moverte' ? (
        // Dos huellas, una delante de otra.
        <>
          <Path d="M7 12.5c-2 0-3-1.8-3-4.2S5.2 3.8 7 3.8s2.8 2 2.8 4.3S9 12.5 7 12.5Z" fill="#FFFFFF" />
          <Circle cx={7} cy={15.6} r={1.9} fill="#FFFFFF" />
          <Path d="M16.5 16c-2 0-2.8-1.8-2.8-4.2s1-4.5 2.8-4.5 3 2 3 4.5-1 4.2-3 4.2Z" fill="#FFFFFF" />
          <Circle cx={16.6} cy={19.2} r={1.9} fill="#FFFFFF" />
        </>
      ) : clase === 'apuntar' ? (
        <>
          <Circle cx={12} cy={12} r={7} {...trazo} />
          <Path d="M12 2v5M12 17v5M2 12h5M17 12h5" {...trazo} />
          <Circle cx={12} cy={12} r={1.6} fill="#FFFFFF" />
        </>
      ) : clase === 'esquivar' ? (
        <Path d="M4 19c0-8 5-11 14-11M13 3.5 18.5 8 13 12.5M12 19h7" {...trazo} />
      ) : clase === 'defenderte' ? (
        <Path d="M12 3 5 5.5v6c0 4.5 3 7.5 7 9.5 4-2 7-5 7-9.5v-6L12 3Z" {...trazo} />
      ) : (
        <Path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.8v4.4M9 14.8v4.4" {...trazo} />
      )}
    </Svg>
  );
}

/** La franja que dice qué se decide aquí. */
export function FranjaDeClase({ clase, frase }: { clase: ClaseDeVentana; frase?: string }) {
  const c = CLASES[clase];
  return (
    <View accessibilityRole="header" style={[styles.franja, { backgroundColor: c.color }]}>
      <Dibujo clase={clase} />
      <View style={{ flex: 1 }}>
        <Text style={styles.titulo}>{c.titulo}</Text>
        <Text style={styles.frase}>{frase ?? c.frase}</Text>
      </View>
    </View>
  );
}

/** El marco del mapa, del mismo color. */
export const MarcoDeClase = ({ clase, children }: { clase: ClaseDeVentana; children: ReactNode }) => <View style={[styles.marco, { borderColor: CLASES[clase].color }]}>{children}</View>;

const styles = StyleSheet.create({
  franja: { flexDirection: 'row', alignItems: 'center', gap: espacio.m, paddingVertical: espacio.s, paddingHorizontal: espacio.m, borderRadius: radio.s },
  titulo: { fontFamily: fuentes.titulo, fontSize: 19, color: '#FFFFFF' },
  frase: { fontSize: 14, lineHeight: 19, color: '#FFFFFF' },
  marco: { borderWidth: 4, borderRadius: radio.s, overflow: 'hidden' },
});
