import { StyleSheet, Text, View } from 'react-native';

import type { LuchadorPanel } from '@/api/tipos';
import { BarraRecurso } from '@/components/barra-recurso';
import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/** Un rival y los clones que no distingues de él, en uno solo (Ivan, 24-12-2026). */
export function SinDistinguir({ l }: { l: LuchadorPanel }) {
  const { texto } = useTema();
  return l.iguales ? <Text style={texto.suave}>Hay {l.iguales} iguales: no sabes cuál es el verdadero.</Text> : null;
}

/** Vida y Chakra de un luchador, una junto a otra; de un rival, en tanto por ciento. */
export function Barras({ l }: { l: LuchadorPanel }) {
  const { paleta } = useTema();
  const porcentaje = l.bando === 'rival';
  return (
    <View style={styles.barras}>
      {l.vida ? <View style={styles.barra}><BarraRecurso etiqueta="Vida" actual={l.vida.actual} maximo={l.vida.max} color={paleta.vida} porcentaje={porcentaje} /></View> : null}
      {l.chakra ? <View style={styles.barra}><BarraRecurso etiqueta="Chakra" actual={l.chakra.actual} maximo={l.chakra.max} color={paleta.chakra} porcentaje={porcentaje} /></View> : null}
    </View>
  );
}

/** Cómo van los rivales y los aliados, debajo de las opciones del turno (Ivan, 23-12-2026). */
export function EstadoDeOtros({ luchadores }: { luchadores: LuchadorPanel[] }) {
  const { paleta, texto } = useTema();
  const de = (bando: LuchadorPanel['bando']) => luchadores.filter((l) => l.bando === bando);
  return [...de('rival'), ...de('aliado')].map((l, i) => (
    <View key={`${l.nombre}${i}`} style={[styles.caja, { borderColor: paleta.borde, backgroundColor: paleta.superficie }]}>
      <Text style={[texto.cuerpo, { fontWeight: '700' }]}>
        {l.nombre} · {l.bando === 'rival' ? 'Rival' : 'Aliado'}
      </Text>
      <SinDistinguir l={l} />
      {l.fuera ? <Text style={texto.suave}>{l.fuera}</Text> : <Barras l={l} />}
    </View>
  ));
}

const styles = StyleSheet.create({
  barras: { flexDirection: 'row', gap: espacio.m },
  barra: { flex: 1 },
  caja: { gap: espacio.xs, padding: espacio.m, borderWidth: 1, borderRadius: radio.s },
});
