import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { useTema } from '@/components/tema';
import { espacio } from '@/theme';

/** Rollo de pergamino: varillas de madera arriba y abajo y papel en medio. */
export function Pergamino({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const { paleta } = useTema();
  return (
    <View style={style}>
      <Varilla />
      <View
        style={[
          styles.papel,
          { backgroundColor: paleta.superficie, borderColor: paleta.borde },
        ]}
      >
        <View style={[styles.cenefa, { borderColor: paleta.borde }]} />
        {children}
        <View style={[styles.cenefa, { borderColor: paleta.borde }]} />
      </View>
      <Varilla />
    </View>
  );
}

/** Varilla de madera con pomos más oscuros (igual en todos los temas). */
function Varilla() {
  return (
    <View style={styles.varilla}>
      <View style={styles.pomo} />
      <View style={styles.palo}>
        <View style={styles.brillo} />
      </View>
      <View style={styles.pomo} />
    </View>
  );
}

const styles = StyleSheet.create({
  varilla: { flexDirection: 'row', alignItems: 'center', height: 16 },
  palo: { flex: 1, height: 12, borderRadius: 6, backgroundColor: '#7A5433', justifyContent: 'center' },
  brillo: { height: 2, marginHorizontal: 8, marginTop: -4, borderRadius: 1, backgroundColor: '#A57A4F' },
  pomo: { width: 14, height: 18, borderRadius: 5, backgroundColor: '#3E2A1A' },
  papel: {
    marginHorizontal: 10,
    paddingHorizontal: espacio.xl,
    paddingVertical: espacio.l,
    gap: espacio.l,
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  cenefa: { borderTopWidth: 1, borderStyle: 'dashed', opacity: 0.8 },
});
