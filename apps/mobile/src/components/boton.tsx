import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTema } from '@/components/tema';
import { espacio, fuentes, radio, sombra } from '@/theme';

/**
 * Botón principal (tablilla del color de la aldea con filete interior) o
 * secundario (papel con franja de color). Bloqueado muestra el motivo debajo.
 */
export function Boton({
  titulo,
  onPress,
  variante = 'principal',
  bloqueado = false,
  motivoBloqueo,
  cargando = false,
}: {
  titulo: string;
  onPress?: () => void;
  variante?: 'principal' | 'secundario';
  bloqueado?: boolean;
  motivoBloqueo?: string;
  cargando?: boolean;
}) {
  const { paleta } = useTema();
  const desactivado = bloqueado || cargando;
  const principal = variante === 'principal';
  const colorTexto = bloqueado ? paleta.textoSuave : principal ? paleta.acentoTexto : paleta.texto;
  return (
    <View style={styles.envoltorio}>
      <Pressable
        onPress={onPress}
        disabled={desactivado}
        accessibilityRole="button"
        accessibilityState={{ disabled: desactivado }}
        style={({ pressed }) => [
          styles.base,
          !bloqueado && sombra,
          principal
            ? { backgroundColor: paleta.acento, borderColor: 'rgba(0,0,0,0.28)' }
            : {
                backgroundColor: paleta.superficie,
                borderColor: paleta.borde,
                borderLeftColor: paleta.acento,
                borderLeftWidth: 5,
              },
          bloqueado && {
            backgroundColor: paleta.bloqueado,
            borderColor: paleta.bloqueado,
            borderLeftColor: paleta.textoSuave,
          },
          pressed && !desactivado && styles.pulsado,
        ]}
      >
        {principal && !bloqueado ? (
          <>
            {/* Luz arriba y sombra abajo: la tablilla parece lacada. */}
            <View style={styles.brillo} pointerEvents="none" />
            <View style={styles.canto} pointerEvents="none" />
            <View style={[styles.filete, { borderColor: paleta.acentoTexto }]} pointerEvents="none" />
          </>
        ) : null}
        {cargando ? (
          <ActivityIndicator color={principal ? paleta.acentoTexto : paleta.acento} />
        ) : (
          <Text style={[styles.texto, { color: colorTexto }]}>{titulo}</Text>
        )}
      </Pressable>
      {bloqueado && motivoBloqueo ? (
        <Text style={[styles.motivo, { color: paleta.textoSuave }]}>{motivoBloqueo}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  envoltorio: { gap: espacio.xs },
  base: {
    minHeight: 54,
    borderRadius: radio.m,
    borderWidth: 1.5,
    paddingHorizontal: espacio.l,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brillo: { position: 'absolute', top: 0, left: 0, right: 0, height: '48%', backgroundColor: 'rgba(255,255,255,0.13)', borderTopLeftRadius: radio.m - 2, borderTopRightRadius: radio.m - 2 },
  canto: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 4, backgroundColor: 'rgba(0,0,0,0.18)', borderBottomLeftRadius: radio.m - 2, borderBottomRightRadius: radio.m - 2 },
  filete: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: 4,
    bottom: 4,
    borderWidth: 1,
    borderRadius: radio.s,
    opacity: 0.4,
  },
  pulsado: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  texto: { fontSize: 16, fontFamily: fuentes.titulo, letterSpacing: 0.5 },
  motivo: { fontSize: 13, textAlign: 'center' },
});
