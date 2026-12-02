import { StyleSheet, Text, View } from 'react-native';

import { ALDEAS } from '@/aldeas';
import { Avatar } from '@/components/avatar';
import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

/** Tarjeta del PJ arriba del menú: medallón, nombre y aldea. */
export function EncabezadoPJ({ nombre, avatarUrl }: { nombre: string | null; avatarUrl: string | null }) {
  // La aldea del PJ, no la del tema elegido (el tema solo cambia los colores).
  const { simbolo, paleta, renegado } = useTema();
  const aldea = simbolo ? ALDEAS[simbolo] : null;
  return (
    <View style={[styles.tarjeta, { backgroundColor: paleta.cabecera }]}>
      <Avatar url={avatarUrl} tamano={72} />
      <View style={styles.textos}>
        <Text style={[styles.nombre, { color: paleta.cabeceraTexto }]} numberOfLines={1}>
          {nombre ?? 'Tu shinobi'}
        </Text>
        <Text style={[styles.aldea, { color: paleta.cabeceraTexto }]} numberOfLines={1}>
          {aldea
            ? renegado
              ? `Renegado de ${aldea.nombreCompleto}`
              : `${aldea.nombreCompleto} · ${aldea.pais}`
            : 'Sin aldea todavía'}
        </Text>
        {aldea ? (
          <Text style={[styles.lema, { color: paleta.cabeceraTexto }]} numberOfLines={1}>
            {renegado ? 'Ya no responde ante su Kage' : aldea.lema}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: { flexDirection: 'row', alignItems: 'center', gap: espacio.l, padding: espacio.l, borderRadius: radio.m },
  textos: { flex: 1, gap: 2 },
  nombre: { fontFamily: fuentes.titulo, fontSize: 20 },
  aldea: { fontSize: 14, opacity: 0.9 },
  lema: { fontSize: 13, fontStyle: 'italic', opacity: 0.7 },
});
