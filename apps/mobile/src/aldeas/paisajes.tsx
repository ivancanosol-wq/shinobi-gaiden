import { memo, useId, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import type { Aldea } from '@/api/tipos';
import { escenas, escenasRenegado, type IdTema, type Paleta } from '@/theme';
import { ESCENAS } from './escenas';
import { X0, X1 } from './trazos';

/** Zarpazos de tinta roja del renegado. */
const ZARPAZOS = 'M250 90 Q300 190 372 286 Q308 200 250 90 Z M228 112 Q276 220 346 318 Q284 232 228 112 Z M208 140 Q250 240 318 344 Q256 252 208 140 Z';

const coloresDe = (tema: IdTema, renegado: boolean) =>
  renegado && tema !== 'COMUN' ? escenasRenegado[tema as Aldea] : escenas[tema];

/**
 * Fondo de pantalla: el paisaje del tema bajo un velo de papel, para que el texto que va directo
 * encima se lea. `vivo` lo enseña sin velo (el inicio, que casi no lleva texto).
 */
export const Paisaje = memo(function Paisaje({
  tema,
  paleta,
  renegado = false,
  vivo = false,
}: {
  tema: IdTema;
  paleta: Paleta;
  renegado?: boolean;
  vivo?: boolean;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const { width, height } = useWindowDimensions();
  const c = coloresDe(tema, renegado);
  const Escena = ESCENAS[tema];
  // En una pantalla ancha se abre el encuadre: se ven los lados del paisaje en vez de ampliar el centro.
  const caja = width > height ? '-400 150 1200 650' : '0 0 400 800';
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: paleta.fondo }]} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox={caja} preserveAspectRatio="xMidYMax slice">
        <Defs>
          <LinearGradient id={`cielo${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.cielo[0]} />
            <Stop offset="0.36" stopColor={c.cielo[1]} />
            <Stop offset="0.68" stopColor={c.cielo[2]} />
          </LinearGradient>
          <LinearGradient id={`velo${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={paleta.fondo} stopOpacity={0.52} />
            <Stop offset="0.5" stopColor={paleta.fondo} stopOpacity={0.64} />
            <Stop offset="0.8" stopColor={paleta.fondo} stopOpacity={0.74} />
            <Stop offset="1" stopColor={paleta.fondo} stopOpacity={0.82} />
          </LinearGradient>
        </Defs>
        <Rect x={X0} y={-200} width={X1 - X0} height={1020} fill={`url(#cielo${id})`} />
        <Escena c={c} />
        {vivo ? null : <Rect x={X0} y={-200} width={X1 - X0} height={1020} fill={`url(#velo${id})`} />}
        {renegado && tema !== 'COMUN' && !vivo ? <Path d={ZARPAZOS} fill={paleta.sello} stroke={paleta.sello} strokeWidth={3} opacity={0.28} /> : null}
      </Svg>
    </View>
  );
});

/**
 * Estampa del menú: el pueblo de la aldea a todo color, en una tira ancha, con una sombra
 * abajo del color de la cabecera para el nombre del PJ.
 */
export const Estampa = memo(function Estampa({
  tema,
  paleta,
  renegado = false,
  alto,
  sombra = true,
}: {
  tema: IdTema;
  paleta: Paleta;
  renegado?: boolean;
  alto: number;
  /** false: sin la sombra de abajo (miniaturas del selector). */
  sombra?: boolean;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [ancho, setAncho] = useState(0);
  const c = coloresDe(tema, renegado);
  const Escena = ESCENAS[tema];
  // Una unidad del dibujo = `alto` / ALTO_ESTAMPA: en una pantalla ancha se ven más lados, no más grande.
  const w = Math.min(X1 - X0, (ancho / Math.max(1, alto)) * ALTO_ESTAMPA);
  const x = Math.max(X0, Math.min(X1 - w, 200 - w / 2));
  return (
    <View style={StyleSheet.absoluteFill} onLayout={(e) => setAncho(e.nativeEvent.layout.width)} pointerEvents="none">
      {ancho > 0 ? (
        <Svg width={ancho} height={alto} viewBox={`${x} ${Y_ESTAMPA[tema]} ${w} ${ALTO_ESTAMPA}`} preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id={`cielo${id}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={c.cielo[0]} />
              <Stop offset="0.36" stopColor={c.cielo[1]} />
              <Stop offset="0.68" stopColor={c.cielo[2]} />
            </LinearGradient>
            <LinearGradient id={`sombra${id}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={paleta.cabecera} stopOpacity={0} />
              <Stop offset="0.4" stopColor={paleta.cabecera} stopOpacity={0.06} />
              <Stop offset="0.6" stopColor={paleta.cabecera} stopOpacity={0.76} />
              <Stop offset="0.74" stopColor={paleta.cabecera} stopOpacity={0.9} />
              <Stop offset="1" stopColor={paleta.cabecera} stopOpacity={0.94} />
            </LinearGradient>
          </Defs>
          <Rect x={X0} y={-200} width={X1 - X0} height={1020} fill={`url(#cielo${id})`} />
          <Escena c={c} />
          {sombra ? <Rect x={x} y={Y_ESTAMPA[tema]} width={w} height={ALTO_ESTAMPA} fill={`url(#sombra${id})`} /> : null}
        </Svg>
      ) : null}
    </View>
  );
});

const ALTO_ESTAMPA = 230;
/** Por dónde empieza el encuadre de la estampa en cada paisaje. */
const Y_ESTAMPA: Record<IdTema, number> = { COMUN: 390, KONOHA: 424, KIRI: 375, SUNA: 500, IWA: 415, KUMO: 378 };
