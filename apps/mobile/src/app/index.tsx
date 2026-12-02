import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSesion } from '@/api/sesion';
import { EmblemaComun } from '@/aldeas';
import { Boton } from '@/components/boton';
import { useTema } from '@/components/tema';
import { espacio, fuentes } from '@/theme';

/**
 * Pantalla de inicio (app.md, sección 1): emblema, título y botón de inicio,
 * sobre papel de arroz con montañas a tinta. En desarrollo, una pulsación
 * larga en el emblema abre la prueba de temas.
 */
export default function Inicio() {
  const { usuario, cargando } = useSesion();
  const { paleta } = useTema();
  return (
    <SafeAreaView style={styles.contenedor}>
      <View style={styles.centro}>
        <Pressable
          onLongPress={__DEV__ ? () => router.push('/temas') : undefined}
          accessibilityLabel="Emblema de Shinobi Gaiden"
        >
          <EmblemaComun tamano={170} tinta={paleta.texto} sello={paleta.sello} papel={paleta.fondo} />
        </Pressable>
        <View style={styles.titulos}>
          <Text style={[styles.titulo, { color: paleta.texto }]}>Shinobi</Text>
          <View style={styles.filaGaiden}>
            <View style={[styles.raya, { backgroundColor: paleta.texto }]} />
            <Text style={[styles.gaiden, { color: paleta.sello }]}>Gaiden</Text>
            <View style={[styles.raya, { backgroundColor: paleta.texto }]} />
          </View>
        </View>
        <View style={[styles.sello, { backgroundColor: paleta.sello }]}>
          <Text style={[styles.selloTexto, { color: paleta.acentoTexto }]}>忍</Text>
        </View>
        <Text style={[styles.lema, { color: paleta.textoSuave }]}>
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
  titulos: { alignItems: 'center' },
  titulo: { fontFamily: fuentes.titulo, fontSize: 46, letterSpacing: 1 },
  filaGaiden: { flexDirection: 'row', alignItems: 'center', gap: espacio.m, marginTop: -4 },
  raya: { width: 40, height: 2, opacity: 0.7 },
  gaiden: { fontFamily: fuentes.titulo, fontSize: 24, letterSpacing: 4 },
  sello: {
    width: 44,
    height: 44,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-4deg' }],
  },
  selloTexto: { fontSize: 28, fontWeight: '700' },
  lema: { fontSize: 15, fontStyle: 'italic', textAlign: 'center' },
});
