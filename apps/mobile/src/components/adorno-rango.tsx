import { memo, useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect } from 'react-native-svg';

import type { Rango } from '@/api/tipos';
import { Avatar } from '@/components/avatar';
import { tonos, useVuelta } from '@/components/marco-tarjeta';
import { useTema } from '@/components/tema';
import { adornoDe, nombreDeRango, SOMBRERO, type AdornoRango } from '@/rangos';
import { fuentes, radio } from '@/theme';

/**
 * Adornos que se ganan al subir de rango (Ivan, 24-12-2026): el marco del medallón, la cinta con el rango,
 * las esquinas de la tarjeta y las losas del menú. Qué lleva cada rango está en `src/rangos.ts`.
 */

/** El marco se dibuja en una caja de 200 y el avatar ocupa 125 en el centro. */
const PROPORCION = 1.6;
export const ROJO = '#B3261E';
const PAPEL = '#FBF6EA';

/** Medallón del PJ con el marco de su rango. Sin rango (aún sin ficha) es el medallón a secas. */
export function AvatarConRango({ url, tamano }: { url: string | null | undefined; tamano: number }) {
  const { rango, simbolo: aldea, renegado } = useTema();
  const id = `metal-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const adorno = adornoDe(rango);
  if (!rango || !adorno) return <Avatar url={url} tamano={tamano} />;
  const caja = Math.round(tamano * PROPORCION);
  const margen = (caja - tamano) / 2;
  return (
    <View style={{ width: caja, height: caja }}>
      {rango === 'SANNIN' || rango === 'KAGE' ? <Halo caja={caja} adorno={adorno} kage={rango === 'KAGE'} /> : null}
      <Svg width={caja} height={caja} viewBox="0 0 200 200" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            {tonos(adorno.tonos)}
          </LinearGradient>
        </Defs>
        <Aro rango={rango} adorno={adorno} relleno={`url(#${id})`} />
      </Svg>
      <View style={{ position: 'absolute', left: margen, top: margen }}>
        <Avatar url={url} tamano={tamano} aro={adorno.metal[2]} />
      </View>
      <Svg width={caja} height={caja} viewBox="0 0 200 200" style={StyleSheet.absoluteFill} pointerEvents="none">
        {rango === 'ANBU' ? <Mascara /> : null}
        {/* El sombrero es de la aldea: un renegado ya no lo lleva. */}
        {rango === 'KAGE' && !renegado ? <Sombrero color={aldea ? SOMBRERO[aldea] : ROJO} /> : null}
      </Svg>
    </View>
  );
}

function Aro({ rango, adorno, relleno }: { rango: Rango; adorno: AdornoRango; relleno: string }) {
  return (
    <>
      <Detras rango={rango} relleno={relleno} filo={adorno.metal[2]} />
      <Circle cx={100} cy={100} r={67} fill="none" stroke={relleno} strokeWidth={11} />
      <Circle cx={100} cy={100} r={72.5} fill="none" stroke={adorno.metal[2]} strokeWidth={1.6} />
      <Remaches rango={rango} adorno={adorno} />
    </>
  );
}

const KUNAI = 'M0 -120 L11 -88 L3 -66 L-3 -66 L-11 -88 Z';
const giros = (n: number, desde = 0) => Array.from({ length: n }, (_, i) => desde + (360 / n) * i);

/** Lo que asoma por detrás del aro: kunais, hojas de shuriken o katanas. */
function Detras({ rango, relleno, filo }: { rango: Rango; relleno: string; filo: string }) {
  if (rango === 'TOKUBETSU_JONIN') {
    return (
      <G transform="translate(100 100)">
        {[-45, 45].map((g) => (
          <G key={g} transform={`rotate(${g})`} stroke={filo} strokeWidth={1.5}>
            <Path d={KUNAI} fill={relleno} />
            <Rect x={-3.5} y={66} width={7} height={30} fill={ROJO} />
            <Circle cx={0} cy={102} r={6} fill="none" stroke={filo} strokeWidth={6} />
            <Circle cx={0} cy={102} r={6} fill="none" stroke={relleno} strokeWidth={3.5} />
          </G>
        ))}
      </G>
    );
  }
  if (rango === 'JONIN') {
    return (
      <G transform="translate(100 100)" fill={relleno} stroke={filo} strokeWidth={1.5} strokeLinejoin="round">
        {giros(4, 45).map((g) => (
          <Path key={g} transform={`rotate(${g})`} d="M-9 -69 C-6 -76 -5 -80 -5 -84 L0 -90 L5 -84 C5 -80 6 -76 9 -69 Z" />
        ))}
        {giros(4).map((g) => (
          <Path key={g} transform={`rotate(${g})`} d="M-24 -65 C-12 -72 -5 -82 0 -98 C5 -82 12 -72 24 -65 Z" />
        ))}
      </G>
    );
  }
  if (rango === 'ANBU') {
    return (
      <G transform="translate(100 100)">
        {[-45, 45].map((g) => (
          <G key={g} transform={`rotate(${g})`} strokeLinejoin="round">
            <Path d="M-4.5 -64 L-4.5 -112 L4.5 -124 L4.5 -64 Z" fill="#E4E8EE" stroke="#191B24" strokeWidth={1.5} />
            <Rect x={-10} y={70} width={20} height={5} rx={2} fill="#C9A24A" stroke="#191B24" strokeWidth={1} />
            <Rect x={-4.5} y={75} width={9} height={36} rx={2} fill={ROJO} stroke="#191B24" strokeWidth={1.5} />
            <Path d="M-4 80 L4 85 M-4 88 L4 93 M-4 96 L4 101" stroke="#191B24" strokeWidth={1.5} />
          </G>
        ))}
      </G>
    );
  }
  return null;
}

/** Los clavos y las piezas del aro. */
function Remaches({ rango, adorno }: { rango: Rango; adorno: AdornoRango }) {
  const [claro, , oscuro] = adorno.metal;
  if (rango === 'ACADEMIA') {
    // Aro de madera: vetas que siguen la curva, nudos y las juntas de sus cuatro piezas.
    const arco = (r: number, de: number, a: number) => {
      const p = (g: number) => `${(r * Math.cos((g * Math.PI) / 180)).toFixed(1)} ${(r * Math.sin((g * Math.PI) / 180)).toFixed(1)}`;
      return `M${p(de)} A${r} ${r} 0 0 1 ${p(a)}`;
    };
    return (
      <G transform="translate(100 100)" fill="none" stroke={oscuro} strokeLinecap="round">
        <Path
          d={giros(4).flatMap((g) => [arco(70, g + 8, g + 44), arco(69.5, g + 56, g + 82), arco(66.5, g + 14, g + 70), arco(63.8, g + 6, g + 34), arco(64, g + 46, g + 80)]).join(' ')}
          strokeWidth={1.3}
          opacity={0.6}
        />
        {giros(4, 45).map((g) => (
          <G key={g} transform={`rotate(${g})`}>
            <Path d="M0 -61.5 L0 -72.5" strokeWidth={2.2} />
            <Circle cx={-6} cy={-67} r={1.7} fill={oscuro} stroke="none" />
            <Circle cx={6} cy={-67} r={1.7} fill={oscuro} stroke="none" />
          </G>
        ))}
        {[20, 155, 262].map((g) => (
          <G key={g} transform={`rotate(${g})`}>
            <Ellipse cx={0} cy={-67} rx={5} ry={2.6} fill={claro} strokeWidth={1.2} />
            <Ellipse cx={0} cy={-67} rx={2} ry={1} fill={oscuro} stroke="none" />
          </G>
        ))}
      </G>
    );
  }
  if (rango === 'CHUNIN') {
    return (
      <G transform="translate(100 100)" fill={claro} stroke={oscuro} strokeWidth={2} strokeLinejoin="round">
        {giros(4).map((g) => (
          <Path key={g} transform={`rotate(${g})`} d="M0 -84 L9 -68 L0 -57 L-9 -68 Z" />
        ))}
      </G>
    );
  }
  if (adorno.material === 'esmeralda' || adorno.material === 'diamante') {
    // Talla de gema, como el marco de la tarjeta.
    return (
      <G transform="translate(100 100)">
        {giros(16).map((g) => (
          <G key={g} transform={`rotate(${g})`}>
            <Path d="M-14 -71 L14 -71 L0 -66 Z" fill="#FFFFFF" opacity={0.4} />
            <Path d="M-12 -61.5 L12 -61.5 L0 -66 Z" fill={oscuro} opacity={0.4} />
            <Path d="M-14 -71 L0 -66 L14 -71 M-12 -61.5 L0 -66 L12 -61.5" fill="none" stroke={claro} strokeWidth={0.9} opacity={0.8} />
          </G>
        ))}
      </G>
    );
  }
  const joyas = rango === 'KAGE';
  return (
    <G transform="translate(100 100)">
      {giros(8, 22.5).map((g) => (
        <Circle key={g} transform={`rotate(${g})`} cx={0} cy={-67} r={joyas ? 4 : 2.8} fill={claro} stroke={oscuro} strokeWidth={1.2} />
      ))}
    </G>
  );
}

/** Máscara de zorro de los ANBU, colgada del borde del medallón. */
function Mascara() {
  return (
    <G transform="translate(46 44) rotate(-18)" strokeLinejoin="round" strokeLinecap="round">
      <Path
        d="M-24 -28 L-10 -20 C-4 -22 4 -22 10 -20 L24 -28 C27 -10 26 6 16 17 C10 24 5 28 0 30 C-5 28 -10 24 -16 17 C-26 6 -27 -10 -24 -28 Z"
        fill={PAPEL}
        stroke="#191B24"
        strokeWidth={2.5}
      />
      <Path d="M-20 -21 L-13 -17 L-19 -10 Z M20 -21 L13 -17 L19 -10 Z" fill={ROJO} />
      <Path d="M-15 -3 C-11 -7 -7 -5 -4 0 C-8 2 -12 1 -15 -3 Z M15 -3 C11 -7 7 -5 4 0 C8 2 12 1 15 -3 Z" fill="#191B24" />
      <Path d="M0 -16 L0 -8 M-19 7 L-10 9 M19 7 L10 9 M-15 14 L-8 14 M15 14 L8 14" stroke={ROJO} strokeWidth={2.5} fill="none" />
      <Path d="M-3 17 L3 17 L0 21 Z" fill="#191B24" />
    </G>
  );
}

/** Sombrero de Kage: ala blanca y frente del color de la aldea. */
function Sombrero({ color }: { color: string }) {
  return (
    <G strokeLinejoin="round">
      <Path d="M100 4 C108 12 134 32 160 45 C140 57 60 57 40 45 C66 32 92 12 100 4 Z" fill={PAPEL} stroke="#2A1D12" strokeWidth={2.5} />
      <Path d="M100 4 C105 12 118 33 125 53 C110 55 90 55 75 53 C82 33 95 12 100 4 Z" fill={color} stroke="#2A1D12" strokeWidth={2} />
      <Ellipse cx={100} cy={38} rx={10} ry={9} fill={PAPEL} />
      <Path d="M100 32 L102.5 36 L107 38 L102.5 40 L100 44 L97.5 40 L93 38 L97.5 36 Z" fill={color} />
    </G>
  );
}

/** Sannin: magatamas en órbita. Kage: rayos de sol. Giran despacio detrás del medallón. */
function Halo({ caja, adorno, kage }: { caja: number; adorno: AdornoRango; kage: boolean }) {
  const v = useVuelta(kage ? 40000 : 24000);
  const giro = useAnimatedStyle(() => ({ transform: [{ rotate: `${v.get() * 360}deg` }] }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, giro]} pointerEvents="none">
      <Svg width={caja} height={caja} viewBox="0 0 200 200">
        <G transform="translate(100 100)" strokeLinejoin="round">
          <DibujoHalo adorno={adorno} kage={kage} />
        </G>
      </Svg>
    </Animated.View>
  );
}

function DibujoHalo({ adorno, kage }: { adorno: AdornoRango; kage: boolean }) {
  const [claro, medio, oscuro] = adorno.metal;
  if (kage) {
    return giros(16).map((g, i) => (
      <Path key={g} transform={`rotate(${g})`} d={i % 2 ? 'M-7 -70 L0 -86 L7 -70 Z' : 'M-9 -70 L0 -98 L9 -70 Z'} fill={i % 2 ? claro : adorno.tonos[(i / 2) % adorno.tonos.length]} stroke={oscuro} strokeWidth={1.2} />
    ));
  }
  return (
    <>
      <Circle r={86} fill="none" stroke={medio} strokeWidth={2} />
      {giros(6).map((g) => (
        <Path key={g} transform={`rotate(${g}) translate(0 -86)`} d="M-8 0 A8 8 0 1 1 8 0 C8 7 2 11 -7 11 C-3 9 -1 8 -1 8 C-5 8 -8 4 -8 0 Z" fill={claro} stroke={oscuro} strokeWidth={1.6} />
      ))}
    </>
  );
}

/** Lo que sobresale el marco por arriba y por abajo, en radios de la ficha: el nombre va fuera. */
const SOBRESALE: Record<Rango, number> = { ACADEMIA: 0.18, GENIN: 0.18, CHUNIN: 0.36, TOKUBETSU_JONIN: 0.4, JONIN: 0.58, ANBU: 0.42, SANNIN: 0.52, KAGE: 0.58 };
export const sobresaleElMarco = (rango: Rango | undefined): number => (rango ? (SOBRESALE[rango] ?? 0) : 0);

/** El mismo marco, sin girar, alrededor de una ficha del mapa de `tamano` píxeles (Ivan, 27-12-2026). Va encima de ella: por dentro está hueco. */
export const MarcoDeRango = memo(function MarcoDeRango({ rango, tamano, sombrero }: { rango: Rango; tamano: number; /** Color del de un Kage; null, sin él. */ sombrero: string | null }) {
  const id = `metal-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const adorno = adornoDe(rango);
  if (!adorno) return null;
  const caja = tamano * PROPORCION;
  const margen = (tamano - caja) / 2;
  return (
    <Svg width={caja} height={caja} viewBox="0 0 200 200" style={{ position: 'absolute', left: margen, top: margen }} pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          {tonos(adorno.tonos)}
        </LinearGradient>
      </Defs>
      {rango === 'SANNIN' || rango === 'KAGE' ? (
        <G transform="translate(100 100)" strokeLinejoin="round">
          <DibujoHalo adorno={adorno} kage={rango === 'KAGE'} />
        </G>
      ) : null}
      <Aro rango={rango} adorno={adorno} relleno={`url(#${id})`} />
      {rango === 'ANBU' ? <Mascara /> : null}
      {rango === 'KAGE' && sombrero ? <Sombrero color={sombrero} /> : null}
    </Svg>
  );
});

/** Cinta con el nombre del rango. Las insignias están en insignias-rango.tsx. */
export function CintaRango() {
  const { rango, simbolo: aldea, renegado, paleta } = useTema();
  if (!rango) return null;
  const adorno = adornoDe(rango);
  const nombre = nombreDeRango(rango, aldea, renegado);
  return (
    <View
      style={[styles.cinta, { backgroundColor: paleta.cabecera, borderColor: adorno?.metal[1] ?? paleta.cabeceraTexto }]}
      accessible
      accessibilityLabel={`Rango: ${nombre}`}
    >
      <Text style={[styles.cintaTexto, { color: paleta.cabeceraTexto }]} numberOfLines={1} adjustsFontSizeToFit>
        {nombre}
      </Text>
    </View>
  );
}

const LISA = 'M2 40 L2 12 Q2 2 12 2 L40 2 L34 9 L14 9 Q9 9 9 14 L9 34 Z';
const LABRADA = 'M2 58 L2 12 Q2 2 12 2 L58 2 C50 10 42 8 34 10 C40 14 38 22 31 21 C27 20 27 15 30 14 C22 11 11 11 14 30 C15 27 20 27 21 31 C22 38 14 40 10 34 C8 42 10 50 2 58 Z';

/** Cuatro esquinas de metal sobre una tarjeta o una losa. Va dentro de una caja con posición relativa. */
export function Esquinas({ adorno, tamano }: { adorno: AdornoRango; tamano: number }) {
  const id = `esquina-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (adorno.esquinas === 'ninguna') return null;
  const labrada = adorno.esquinas === 'labradas';
  const sitios = [
    { top: 0, left: 0, rotate: '0deg' },
    { top: 0, right: 0, rotate: '90deg' },
    { bottom: 0, right: 0, rotate: '180deg' },
    { bottom: 0, left: 0, rotate: '270deg' },
  ];
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {sitios.map(({ rotate, ...sitio }) => (
        <View key={rotate} style={[{ position: 'absolute', transform: [{ rotate }] }, sitio]}>
          <Svg width={tamano} height={tamano} viewBox="0 0 60 60">
            <Defs>
              <LinearGradient id={`${id}-${rotate}`} x1="0" y1="1" x2="1" y2="0">
                {tonos(adorno.tonos)}
              </LinearGradient>
            </Defs>
            <Path d={labrada ? LABRADA : LISA} fill={`url(#${id}-${rotate})`} stroke={adorno.metal[2]} strokeWidth={1.5} strokeLinejoin="round" />
            <Path d="M5 30 L5 13 Q5 5 13 5 L30 5" fill="none" stroke={adorno.metal[0]} strokeWidth={1.8} strokeLinecap="round" />
          </Svg>
        </View>
      ))}
    </View>
  );
}

/** Brillo que cruza la tarjeta cada pocos segundos; en el bronce, flojo. */
export function BrilloTarjeta({ color, fuerza }: { color: string; fuerza: number }) {
  const quieto = useReducedMotion();
  const v = useVuelta(7000);
  const cruza = useAnimatedStyle(() => ({ left: `${interpolate(v.get(), [0, 0.3, 1], [-40, 120, 120])}%` }));
  if (quieto) return null;
  return (
    <Animated.View pointerEvents="none" style={[styles.brillo, cruza]}>
      <View style={[styles.banda, { width: 26, backgroundColor: color, opacity: 0.22 * fuerza }]} />
      <View style={[styles.banda, { width: 8, backgroundColor: color, opacity: 0.3 * fuerza }]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cinta: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1.5,
    borderRadius: radio.redondo,
  },
  cintaTexto: { fontFamily: fuentes.titulo, fontSize: 13 },
  brillo: { position: 'absolute', top: -40, bottom: -40, flexDirection: 'row', gap: 8, transform: [{ rotate: '18deg' }] },
  banda: { height: '100%' },
});
