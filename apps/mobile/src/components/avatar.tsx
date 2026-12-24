import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, SvgXml } from 'react-native-svg';

import { SimboloAldea } from '@/aldeas';
import { useTema } from '@/components/tema';

/**
 * Avatar del PJ en un medallón: aro del color de la aldea y, abajo a la
 * derecha, una placa con el símbolo. Sin imagen, una silueta de shinobi.
 */
export function Avatar({
  url,
  tamano = 64,
  placa: conPlaca = true,
  aro,
}: {
  url: string | null | undefined;
  tamano?: number;
  /** false: sin la placa del símbolo (avatares pequeños, como en el chat). */
  placa?: boolean;
  /** Color del aro; si no, el acento del tema. */
  aro?: string;
}) {
  const { simbolo, paleta, renegado } = useTema();
  const placa = Math.round(tamano * 0.38);
  return (
    <View style={{ width: tamano, height: tamano }}>
      <View
        style={[
          styles.aro,
          {
            width: tamano,
            height: tamano,
            borderRadius: tamano / 2,
            borderColor: aro ?? paleta.acento,
            backgroundColor: paleta.superficieAlta,
          },
        ]}
      >
        {svgDeUrl(url) ? (
          <SvgXml xml={svgDeUrl(url)} width="100%" height="100%" />
        ) : url ? (
          <Image source={{ uri: url }} style={styles.imagen} contentFit="cover" />
        ) : (
          <Silueta tinta={paleta.textoSuave} fondo={paleta.superficieAlta} />
        )}
      </View>
      {simbolo && conPlaca ? (
        <View
          style={[
            styles.placa,
            {
              width: placa,
              height: placa,
              borderRadius: placa / 2,
              backgroundColor: paleta.cabecera,
              borderColor: paleta.fondo,
            },
          ]}
        >
          <SimboloAldea
            aldea={simbolo}
            tamano={placa * 0.72}
            color={paleta.cabeceraTexto}
            grosor={8}
            tachado={renegado}
            colorTachado={paleta.sello}
          />
        </View>
      ) : null}
    </View>
  );
}

/**
 * El retrato de Claude llega como `data:image/svg+xml;utf8,…`. En Android,
 * expo-image (Glide) solo lee data URI en base64 y el retrato no salía, así que
 * el SVG se pinta con react-native-svg en todas las plataformas.
 */
function svgDeUrl(url: string | null | undefined): string | null {
  if (!url?.startsWith('data:image/svg+xml')) return null;
  const coma = url.indexOf(',');
  if (coma < 0) return null;
  const cabecera = url.slice(0, coma);
  const datos = url.slice(coma + 1);
  try {
    return cabecera.endsWith(';base64') ? atob(datos) : decodeURIComponent(datos);
  } catch {
    return null;
  }
}

/** Cabeza con capucha y banda en la frente. */
function Silueta({ tinta, fondo }: { tinta: string; fondo: string }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={50} fill={fondo} />
      <Path d="M18 100 C20 78 34 70 50 70 C66 70 80 78 82 100 Z" fill={tinta} opacity={0.55} />
      <Circle cx={50} cy={44} r={20} fill={tinta} opacity={0.55} />
      <Path d="M29 40 L71 40 L71 47 L29 47 Z" fill={tinta} opacity={0.8} />
      <Path d="M71 42 C80 40 84 46 88 52 M71 45 C78 47 80 54 82 60" stroke={tinta} strokeWidth={3} fill="none" opacity={0.7} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  aro: { borderWidth: 3, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  imagen: { width: '100%', height: '100%' },
  placa: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
