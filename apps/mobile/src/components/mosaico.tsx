import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icono, type NombreIcono } from '@/components/iconos';
import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

/**
 * Losa de menú: icono grande y nombre, en papel con borde. Bloqueada, sale
 * apagada con un candado y el motivo en pequeño. Van de dos en dos.
 */
export function Losa({
  titulo,
  icono,
  onPress,
  bloqueado = false,
  motivoBloqueo,
}: {
  titulo: string;
  icono: NombreIcono;
  onPress?: () => void;
  bloqueado?: boolean;
  motivoBloqueo?: string;
}) {
  const { paleta } = useTema();
  return (
    <Pressable
      onPress={onPress}
      disabled={bloqueado}
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: bloqueado }}
      accessibilityHint={bloqueado ? motivoBloqueo : undefined}
      style={({ pressed }) => [
        styles.losa,
        {
          backgroundColor: bloqueado ? paleta.superficieAlta : paleta.superficie,
          borderColor: paleta.borde,
          borderBottomColor: bloqueado ? paleta.borde : paleta.acento,
        },
        pressed && styles.pulsada,
      ]}
    >
      <View style={[styles.circulo, { backgroundColor: bloqueado ? paleta.bloqueado : paleta.fondo, borderColor: paleta.borde }]}>
        <Icono nombre={bloqueado ? 'candado' : icono} tamano={26} color={bloqueado ? paleta.textoSuave : paleta.simbolo} />
      </View>
      <Text style={[styles.titulo, { color: bloqueado ? paleta.textoSuave : paleta.texto }]} numberOfLines={2}>
        {titulo}
      </Text>
      {bloqueado && motivoBloqueo ? (
        <Text style={[styles.motivo, { color: paleta.textoSuave }]} numberOfLines={3}>
          {motivoBloqueo}
        </Text>
      ) : null}
    </Pressable>
  );
}

/** Rejilla de dos columnas para las losas. */
export function Mosaico({ children }: { children: React.ReactNode }) {
  return <View style={styles.mosaico}>{children}</View>;
}

const styles = StyleSheet.create({
  mosaico: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.m },
  losa: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: 124,
    padding: espacio.m,
    gap: espacio.s,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderBottomWidth: 3,
    borderRadius: radio.m,
  },
  pulsada: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  circulo: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontFamily: fuentes.titulo, fontSize: 14, textAlign: 'center' },
  motivo: { fontSize: 12, textAlign: 'center' },
});
