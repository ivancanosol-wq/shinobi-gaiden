import { StyleSheet, Text, View } from 'react-native';

import { ALDEAS, Estampa } from '@/aldeas';
import { AvatarConRango, BrilloTarjeta, CintaRango, Esquinas } from '@/components/adorno-rango';
import { FilaInsignias } from '@/components/insignias-rango';
import { MarcoTarjeta } from '@/components/marco-tarjeta';
import { useTema } from '@/components/tema';
import { adornoDe } from '@/rangos';
import { espacio, fuentes, radio, sombra } from '@/theme';

const ALTO = 200;

/** Tarjeta del PJ arriba del menú: la estampa de su tierra y, sobre ella, medallón, rango, nombre y aldea. Con cada rango gana adornos. */
export function EncabezadoPJ({ nombre, avatarUrl }: { nombre: string | null; avatarUrl: string | null }) {
  // La aldea del PJ, no la del tema elegido (el tema solo cambia los colores y el paisaje).
  const { tema, simbolo, paleta, renegado, rango } = useTema();
  const aldea = simbolo ? ALDEAS[simbolo] : null;
  const adorno = adornoDe(rango);
  return (
    <View style={[styles.marco, sombra, { backgroundColor: paleta.cabecera, borderColor: paleta.cabecera }, adorno && styles.sinBorde]}>
      <View style={styles.tarjeta}>
        <Estampa tema={tema} paleta={paleta} renegado={renegado} alto={ALTO} />
        {adorno ? null : <View style={[styles.filete, { borderColor: paleta.cabeceraTexto }]} pointerEvents="none" />}
        {adorno?.brillo ? <BrilloTarjeta color={adorno.metal[0]} fuerza={adorno.brillo} /> : null}
        {adorno ? <MarcoTarjeta adorno={adorno} alto={ALTO} /> : null}
        {adorno ? <Esquinas adorno={adorno} tamano={adorno.esquinas === 'labradas' ? 54 : 44} /> : null}
        <View style={[styles.fila, adorno && styles.filaConMarco]}>
          <AvatarConRango url={avatarUrl} tamano={adorno ? 68 : 76} />
          <View style={styles.textos}>
            <FilaInsignias />
            <CintaRango />
            <Text style={[styles.nombre, { color: paleta.cabeceraTexto }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
              {nombre ?? 'Tu shinobi'}
            </Text>
            <Text style={[styles.aldea, { color: paleta.cabeceraTexto }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
              {aldea
                ? renegado
                  ? `Renegado de ${aldea.nombreCompleto}`
                  : `${aldea.nombreCompleto} · ${aldea.pais}`
                : 'Sin aldea todavía'}
            </Text>
            {aldea ? (
              <Text style={[styles.lema, { color: paleta.cabeceraTexto }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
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
  // El marco del rango hace de borde.
  sinBorde: { borderWidth: 0 },
  tarjeta: { height: ALTO, borderRadius: radio.l - 2, overflow: 'hidden', justifyContent: 'flex-end' },
  filete: { position: 'absolute', top: 5, left: 5, right: 5, bottom: 5, borderWidth: 1, borderRadius: radio.l - 6, opacity: 0.45 },
  fila: { flexDirection: 'row', alignItems: 'flex-end', gap: espacio.l, padding: espacio.l },
  // El marco del rango ya deja aire alrededor del medallón.
  filaConMarco: { gap: espacio.s, paddingLeft: espacio.m, paddingBottom: espacio.l, alignItems: 'center' },
  textos: { flex: 1, gap: 2 },
  nombre: { fontFamily: fuentes.titulo, fontSize: 21 },
  aldea: { fontSize: 14 },
  lema: { fontSize: 13, fontStyle: 'italic', opacity: 0.9 },
});
