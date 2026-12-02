import { StyleSheet, Text, View } from 'react-native';

import { Icono, type NombreIcono } from '@/components/iconos';
import { useTema } from '@/components/tema';
import { espacio } from '@/theme';

/**
 * Tira encima de un chat on-rol (tienda, aprendizaje, creación): qué se hace
 * en esa escena. El nombre de la pantalla ya va en la cabecera.
 */
export function BannerEscena({ icono, nota }: { icono: NombreIcono; nota: string }) {
  const { paleta } = useTema();
  return (
    <View style={[styles.banner, { backgroundColor: paleta.superficie, borderBottomColor: paleta.borde }]}>
      <View style={[styles.circulo, { backgroundColor: paleta.fondo, borderColor: paleta.acento }]}>
        <Icono nombre={icono} tamano={22} color={paleta.simbolo} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.nota, { color: paleta.textoSuave }]}>{nota}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.m,
    paddingHorizontal: espacio.l,
    paddingVertical: espacio.m,
    borderBottomWidth: 1,
  },
  circulo: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  nota: { fontSize: 14 },
});
