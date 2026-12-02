import { StyleSheet, Text, View } from 'react-native';

import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/** Barra de Vida o de Chakra (app.md, sección 4): valor actual sobre máximo. */
export function BarraRecurso({
  etiqueta,
  actual,
  maximo,
  color,
}: {
  etiqueta: string;
  actual: number;
  maximo: number;
  color: string;
}) {
  const { paleta, texto } = useTema();
  const proporcion = maximo > 0 ? Math.max(0, Math.min(1, actual / maximo)) : 0;
  return (
    <View
      style={styles.contenedor}
      accessibilityRole="progressbar"
      accessibilityLabel={`${etiqueta}: ${actual} de ${maximo}`}
    >
      <View style={styles.cabecera}>
        <Text style={texto.suave}>{etiqueta}</Text>
        <Text style={texto.suave}>
          {actual} / {maximo}
        </Text>
      </View>
      <View style={[styles.pista, { backgroundColor: paleta.barraFondo, borderColor: paleta.borde }]}>
        <View style={[styles.relleno, { width: `${proporcion * 100}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: espacio.xs },
  cabecera: { flexDirection: 'row', justifyContent: 'space-between' },
  pista: {
    height: 10,
    borderRadius: radio.redondo,
    borderWidth: 1,
    overflow: 'hidden',
  },
  relleno: { height: '100%', borderRadius: radio.redondo },
});
