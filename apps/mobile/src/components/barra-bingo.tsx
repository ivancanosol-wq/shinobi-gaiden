import { StyleSheet, Text, View } from 'react-native';

import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/**
 * Barra de Bingo (app.md, sección 4; normas 9): roja, con el 0 en el centro.
 * El Bingo positivo llena hacia la derecha y el negativo hacia la izquierda.
 * Va de −100 a +100 (normas 9.3). No muestra el número (normas 9.1).
 */
export function BarraBingo({ valor }: { valor: number }) {
  const { paleta, texto } = useTema();
  const v = Math.max(-100, Math.min(100, valor));
  const mitad = (Math.abs(v) / 100) * 50; // % del ancho total
  return (
    <View style={styles.contenedor} accessibilityLabel="Bingo">
      <View style={[styles.pista, { backgroundColor: paleta.barraFondo, borderColor: paleta.borde }]}>
        <View
          style={[
            styles.relleno,
            { backgroundColor: paleta.bingo },
            v >= 0 ? { left: '50%', width: `${mitad}%` } : { right: '50%', width: `${mitad}%` },
          ]}
        />
        <View style={[styles.cero, { backgroundColor: paleta.texto }]} />
      </View>
      <View style={styles.leyenda}>
        <Text style={texto.suave}>Infamia</Text>
        <Text style={texto.suave}>Bingo</Text>
        <Text style={texto.suave}>Fama</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: espacio.xs },
  pista: {
    height: 10,
    borderRadius: radio.redondo,
    borderWidth: 1,
    overflow: 'hidden',
  },
  relleno: { position: 'absolute', top: 0, bottom: 0 },
  cero: {
    position: 'absolute',
    left: '50%',
    top: 0,
    bottom: 0,
    width: 2,
    marginLeft: -1,
  },
  leyenda: { flexDirection: 'row', justifyContent: 'space-between' },
});
