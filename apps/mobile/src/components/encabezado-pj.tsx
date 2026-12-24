import { StyleSheet, Text, View } from 'react-native';

import { ALDEAS, Estampa } from '@/aldeas';
import { Avatar } from '@/components/avatar';
import { useTema } from '@/components/tema';
import { espacio, fuentes, radio, sombra } from '@/theme';

const ALTO = 200;

/** Tarjeta del PJ arriba del menú: la estampa de su tierra y, sobre ella, medallón, nombre y aldea. */
export function EncabezadoPJ({ nombre, avatarUrl }: { nombre: string | null; avatarUrl: string | null }) {
  // La aldea del PJ, no la del tema elegido (el tema solo cambia los colores y el paisaje).
  const { tema, simbolo, paleta, renegado } = useTema();
  const aldea = simbolo ? ALDEAS[simbolo] : null;
  return (
    <View style={[styles.marco, sombra, { backgroundColor: paleta.cabecera, borderColor: paleta.cabecera }]}>
      <View style={styles.tarjeta}>
        <Estampa tema={tema} paleta={paleta} renegado={renegado} alto={ALTO} />
        <View style={[styles.filete, { borderColor: paleta.cabeceraTexto }]} pointerEvents="none" />
        <View style={styles.fila}>
          <Avatar url={avatarUrl} tamano={76} />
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
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  marco: { borderRadius: radio.l, borderWidth: 2 },
  tarjeta: { height: ALTO, borderRadius: radio.l - 2, overflow: 'hidden', justifyContent: 'flex-end' },
  filete: { position: 'absolute', top: 5, left: 5, right: 5, bottom: 5, borderWidth: 1, borderRadius: radio.l - 6, opacity: 0.45 },
  fila: { flexDirection: 'row', alignItems: 'flex-end', gap: espacio.l, padding: espacio.l },
  textos: { flex: 1, gap: 2 },
  nombre: { fontFamily: fuentes.titulo, fontSize: 21 },
  aldea: { fontSize: 14 },
  lema: { fontSize: 13, fontStyle: 'italic', opacity: 0.9 },
});
