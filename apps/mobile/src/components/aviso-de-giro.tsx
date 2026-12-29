import { StyleSheet, Text, View } from 'react-native';

import type { PanelCombate } from '@/api/tipos';
import { Boton } from '@/components/boton';
import { ChapaDeEstado } from '@/components/iconos-normas';
import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/** Sigues en el Tsūga hasta que lo deshagas, aunque tu ficha no se mueva (Ivan, 29-12-2026). `onDeshacer`: donde se pueda dejar. */
export function AvisoDeGiro({ giro, onDeshacer }: { giro: PanelCombate['giro']; onDeshacer?: () => void }) {
  const { paleta, texto } = useTema();
  if (!giro) return null;
  return (
    <View style={[styles.aviso, { borderColor: paleta.borde, backgroundColor: paleta.superficie }]}>
      <ChapaDeEstado estado="girando" tamano={30} />
      <View style={styles.texto}>
        <Text style={[texto.cuerpo, styles.fuerte]}>Sigues girando en el {giro.nombre}</Text>
        <Text style={texto.suave}>Hasta que lo deshagas, solo puedes usar jutsus de tu clan. Te cuesta {giro.chakra} de Chakra por turno.</Text>
      </View>
      {onDeshacer ? <Boton titulo="Deshacer" variante="secundario" onPress={onDeshacer} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  aviso: { flexDirection: 'row', alignItems: 'center', gap: espacio.m, padding: espacio.m, borderWidth: 1, borderRadius: radio.s },
  texto: { flex: 1 },
  fuerte: { fontWeight: '700' },
});
