import { router } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';

import { FormularioClave } from '@/components/formulario-clave';
import { Pergamino } from '@/components/pergamino';
import { TituloSeccion } from '@/components/panel';
import { espacio } from '@/theme';

/**
 * Primera pantalla tras entrar: sin clave de Anthropic propia no se puede jugar
 * (la app es gratis y cada jugador paga su uso de Claude).
 */
export default function Clave() {
  return (
    <ScrollView contentContainerStyle={styles.contenedor} keyboardShouldPersistTaps="handled">
      <Pergamino>
        <TituloSeccion texto="Antes de empezar" />
        <FormularioClave alGuardar={() => router.replace('/menu')} />
      </Pergamino>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: { padding: espacio.l, gap: espacio.l },
});
