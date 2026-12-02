import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

/**
 * Tarjeta de papel con esquinas marcadas a tinta. Con `titulo`, lleva una
 * cabecera con una pincelada del color de la aldea.
 */
export function Panel({ children, titulo, style }: { children: ReactNode; titulo?: string; style?: ViewStyle }) {
  const { paleta } = useTema();
  return (
    <View style={[styles.panel, { backgroundColor: paleta.superficie, borderColor: paleta.borde }, style]}>
      {(['si', 'sd', 'ii', 'id'] as const).map((e) => (
        <View key={e} style={[styles.esquina, ESQUINAS[e], { borderColor: paleta.acento }]} pointerEvents="none" />
      ))}
      {titulo ? <TituloSeccion texto={titulo} /> : null}
      {children}
    </View>
  );
}

/** Título con pincelada debajo. */
export function TituloSeccion({ texto }: { texto: string }) {
  const { paleta } = useTema();
  return (
    <View style={styles.titulo}>
      <Text style={[styles.tituloTexto, { color: paleta.texto }]}>{texto}</Text>
      <View style={[styles.pincelada, { backgroundColor: paleta.acento }]} />
    </View>
  );
}

const L = 12;
const ESQUINAS = {
  si: { top: 4, left: 4, borderTopWidth: 2, borderLeftWidth: 2 },
  sd: { top: 4, right: 4, borderTopWidth: 2, borderRightWidth: 2 },
  ii: { bottom: 4, left: 4, borderBottomWidth: 2, borderLeftWidth: 2 },
  id: { bottom: 4, right: 4, borderBottomWidth: 2, borderRightWidth: 2 },
} as const;

const styles = StyleSheet.create({
  panel: { padding: espacio.l, gap: espacio.m, borderWidth: 1, borderRadius: radio.s },
  esquina: { position: 'absolute', width: L, height: L, opacity: 0.7 },
  titulo: { gap: 4, alignSelf: 'flex-start' },
  tituloTexto: { fontFamily: fuentes.titulo, fontSize: 18 },
  pincelada: { height: 3, width: '70%', borderRadius: 2, opacity: 0.85 },
});
