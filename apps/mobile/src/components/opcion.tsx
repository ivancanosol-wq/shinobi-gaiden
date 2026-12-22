import { Pressable, StyleSheet, Text } from 'react-native';

import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/** Una opción de una lista: título, detalle y, si no se puede, el motivo. */
export function Opcion({ titulo, detalle, motivo, elegida, onPress }: { titulo: string; detalle?: string; motivo?: string | null; elegida: boolean; onPress: () => void }) {
  const { paleta, texto } = useTema();
  return (
    <Pressable
      onPress={onPress}
      disabled={!!motivo}
      accessibilityRole="radio"
      accessibilityState={{ checked: elegida, disabled: !!motivo }}
      style={[styles.opcion, { borderColor: elegida ? paleta.acento : paleta.borde, backgroundColor: elegida ? paleta.superficieAlta : paleta.superficie, opacity: motivo ? 0.55 : 1 }]}
    >
      <Text style={[texto.cuerpo, elegida && { fontWeight: '700' }]}>{titulo}</Text>
      {(motivo ?? detalle) ? <Text style={texto.suave}>{motivo ?? detalle}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  opcion: { flexGrow: 1, flexBasis: '45%', padding: espacio.m, borderWidth: 2, borderRadius: radio.s },
});
