import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSesion } from '@/api/sesion';
import { Boton } from '@/components/boton';
import { useTema } from '@/components/tema';
import { EmblemaAnimado, TituloJuego } from '@/components/titulo-juego';
import { colorTitulo, espacio, radio } from '@/theme';

/**
 * Pantalla de inicio (app.md, sección 1): emblema, título y botón de inicio,
 * sobre un amanecer azul y naranja. En desarrollo, una pulsación
 * larga en el emblema abre la prueba de temas.
 */
export default function Inicio() {
  const { usuario, cargando } = useSesion();
  const { paleta } = useTema();
  const { width } = useWindowDimensions();
  return (
    <SafeAreaView style={styles.contenedor}>
      <View style={styles.centro}>
        <Pressable
          onLongPress={__DEV__ ? () => router.push('/temas') : undefined}
          accessibilityLabel="Emblema de Las Crónicas Shinobi"
        >
          <EmblemaAnimado tamano={170} tinta={colorTitulo.azul[2]} sello={paleta.sello} papel={paleta.fondo} />
        </Pressable>
        <TituloJuego ancho={Math.min(width - 2 * espacio.xl, 380)} />
        <Text style={[styles.lema, { color: paleta.texto, backgroundColor: paleta.superficie }]}>
          Una historia shinobi narrada a tu medida
        </Text>
      </View>
      <Boton
        titulo="Empezar"
        cargando={cargando}
        onPress={() => router.replace(usuario ? '/menu' : '/entrar')}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, padding: espacio.xl },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: espacio.l },
  lema: { fontSize: 15, fontStyle: 'italic', textAlign: 'center', paddingHorizontal: espacio.l, paddingVertical: 6, borderRadius: radio.redondo, overflow: 'hidden', opacity: 0.92 },
});
