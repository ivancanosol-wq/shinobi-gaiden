import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTema } from '@/components/tema';
import { espacio, fuentes, radio, sombra } from '@/theme';

/**
 * Tarjeta de papel con cantoneras de greca, como las de un cofre lacado. Con `titulo`, lleva una
 * cabecera con una pincelada del color de la aldea.
 */
export function Panel({ children, titulo, style }: { children: ReactNode; titulo?: string; style?: ViewStyle }) {
  const { paleta } = useTema();
  return (
    <View style={[styles.panel, sombra, { backgroundColor: paleta.superficie, borderColor: paleta.borde }, style]}>
      {(['si', 'sd', 'ii', 'id'] as const).map((e) => (
        <View key={e} style={[styles.esquina, ESQUINAS[e]]} pointerEvents="none">
          <Svg width={L} height={L} viewBox="0 0 20 20">
            <Path d="M1 20 V1 H20 M5 14 V5 H14 M9 9 H9.1" stroke={paleta.acento} strokeWidth={1.8} strokeLinecap="round" fill="none" />
          </Svg>
        </View>
      ))}
      {titulo ? <TituloSeccion texto={titulo} /> : null}
      {children}
    </View>
  );
}

/** Título con una pincelada debajo, que se afina hasta secarse. */
export function TituloSeccion({ texto }: { texto: string }) {
  const { paleta } = useTema();
  return (
    <View style={styles.titulo}>
      <Text style={[styles.tituloTexto, { color: paleta.texto }]}>{texto}</Text>
      <Svg width="100%" height={7} viewBox="0 0 200 7" preserveAspectRatio="none">
        <Path d="M0 3 C30 0 90 1 200 3.4 C120 4.6 60 7 6 6 C1 6 -1 4 0 3 Z" fill={paleta.acento} />
      </Svg>
    </View>
  );
}

const L = 18;
const ESQUINAS = {
  si: { top: 4, left: 4 },
  sd: { top: 4, right: 4, transform: [{ rotate: '90deg' }] },
  ii: { bottom: 4, left: 4, transform: [{ rotate: '-90deg' }] },
  id: { bottom: 4, right: 4, transform: [{ rotate: '180deg' }] },
} as const;

const styles = StyleSheet.create({
  panel: { padding: espacio.l + 2, gap: espacio.m, borderWidth: 1, borderRadius: radio.m },
  esquina: { position: 'absolute', width: L, height: L, opacity: 0.6 },
  titulo: { gap: 4, alignSelf: 'flex-start' },
  tituloTexto: { fontFamily: fuentes.titulo, fontSize: 18 },
});
