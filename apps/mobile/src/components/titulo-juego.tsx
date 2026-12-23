import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { EmblemaComun } from '@/aldeas';
import { CAJA_TITULO, TRAZOS_TITULO } from '@/components/titulo-trazos';
import { colorTitulo } from '@/theme';

/**
 * Título del juego en azul y naranja (Ivan, 23-12-2026): aparece como un golpe de sello, un halo
 * naranja late detrás, como el chakra, y cada pocos segundos lo cruza un brillo. Solo se mueven
 * capas ya dibujadas. Quien tenga quitadas las animaciones en el móvil lo ve quieto.
 */
const VUELTA = 5200;
const { arriba, abajo } = TRAZOS_TITULO;
const CAJA = `0 0 ${CAJA_TITULO.ancho} ${CAJA_TITULO.alto}`;

/** De 0 a 1 una sola vez, al aparecer. */
function useEntrada(ms: number) {
  const quieto = useReducedMotion();
  const v = useSharedValue(quieto ? 1 : 0);
  useEffect(() => {
    v.set(quieto ? 1 : withTiming(1, { duration: ms, easing: Easing.out(Easing.cubic) }));
    return () => cancelAnimation(v);
  }, [ms, quieto, v]);
  return v;
}

export function TituloJuego({ ancho = 320 }: { ancho?: number }) {
  const alto = (ancho * CAJA_TITULO.alto) / CAJA_TITULO.ancho;
  const quieto = useReducedMotion();
  const entrada = useEntrada(520);
  const vuelta = useSharedValue(0);
  useEffect(() => {
    if (quieto) return;
    vuelta.set(withDelay(600, withRepeat(withTiming(1, { duration: VUELTA, easing: Easing.linear }), -1, false)));
    return () => cancelAnimation(vuelta);
  }, [quieto, vuelta]);

  const golpe = useAnimatedStyle(() => ({
    opacity: entrada.get(),
    transform: [{ scale: interpolate(entrada.get(), [0, 1], [1.25, 1]) }],
  }));
  const late = useAnimatedStyle(() => ({ opacity: 0.7 + 0.3 * Math.sin(vuelta.get() * 4 * Math.PI) }));

  return (
    <Animated.View
      style={[{ width: ancho, height: alto }, golpe]}
      accessible
      accessibilityRole="header"
      accessibilityLabel="Las Crónicas Shinobi"
    >
      <Animated.View style={[StyleSheet.absoluteFill, late]}>
        <Svg width={ancho} height={alto} viewBox={CAJA}>
          <G fill="none" stroke={colorTitulo.halo} strokeLinejoin="round" opacity={0.16}>
            {[26, 20, 14].map((g) => (
              <Path key={g} d={abajo} strokeWidth={g} />
            ))}
          </G>
        </Svg>
      </Animated.View>
      {/* Con sitio absoluto como el halo: en la web, si no, el halo se pinta encima. */}
      <Svg width={ancho} height={alto} viewBox={CAJA} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="titulo-azul" x1="0" y1="0" x2="0" y2="1">
            {tonos(colorTitulo.azul)}
          </LinearGradient>
          <LinearGradient id="titulo-naranja" x1="0" y1="0" x2="0" y2="1">
            {tonos(colorTitulo.naranja)}
          </LinearGradient>
        </Defs>
        {/* Azul claro con filo blanco (Ivan, 23-12-2026); la sombra lo despega del cielo. */}
        <G transform="translate(1.5 2.5)">
          <Path d={arriba} fill={colorTitulo.tinta} stroke={colorTitulo.tinta} strokeWidth={5} strokeLinejoin="round" opacity={0.3} />
        </G>
        <Path d={arriba} fill="none" stroke={colorTitulo.filo} strokeWidth={5} strokeLinejoin="round" />
        <Path d={arriba} fill="url(#titulo-azul)" />
        {/* Sombra, contorno de tinta y filo claro. */}
        <G transform="translate(2.5 4)">
          <Path d={abajo} fill={colorTitulo.tinta} stroke={colorTitulo.tinta} strokeWidth={9} strokeLinejoin="round" opacity={0.3} />
        </G>
        <Path d={abajo} fill="none" stroke={colorTitulo.tinta} strokeWidth={9} strokeLinejoin="round" />
        <Path d={abajo} fill="none" stroke={colorTitulo.filo} strokeWidth={2.5} strokeLinejoin="round" />
        <Path d={abajo} fill="url(#titulo-naranja)" />
      </Svg>
      {quieto ? null : (
        <>
          <Brillo v={vuelta} ancho={ancho} alto={alto} grueso={0.13} />
          <Brillo v={vuelta} ancho={ancho} alto={alto} grueso={0.05} />
        </>
      )}
    </Animated.View>
  );
}

/** Los <Stop> van directos en el degradado: en Android no se ven si los devuelve un componente. */
function tonos(de: readonly string[]) {
  return de.map((color, i) => <Stop key={color} offset={i / (de.length - 1)} stopColor={color} />);
}

/**
 * Banda inclinada que cruza el título y solo se ve sobre las letras: es una ventana que se mueve y,
 * dentro, las letras en blanco que deshacen ese movimiento para quedarse en su sitio.
 */
function Brillo({ v, ancho, alto, grueso }: { v: SharedValue<number>; ancho: number; alto: number; grueso: number }) {
  const banda = ancho * grueso;
  const largo = alto * 1.6;
  // Cruza en el primer cuarto de la vuelta; el resto espera fuera.
  const fuera = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(v.get(), [0, 0.25, 1], [-0.7, 0.7, 0.7]) * ancho }, { rotate: '20deg' }],
  }));
  const dentro = useAnimatedStyle(() => ({
    transform: [{ rotate: '-20deg' }, { translateX: -interpolate(v.get(), [0, 0.25, 1], [-0.7, 0.7, 0.7]) * ancho }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.banda, { width: banda, height: largo, left: (ancho - banda) / 2, top: (alto - largo) / 2 }, fuera]}
    >
      <Animated.View
        style={[{ position: 'absolute', width: ancho, height: alto, left: (banda - ancho) / 2, top: (largo - alto) / 2 }, dentro]}
      >
        <Svg width={ancho} height={alto} viewBox={CAJA}>
          <Path d={`${arriba} ${abajo}`} fill="#FFFFFF" opacity={0.45} />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

/** Emblema del juego: el shuriken llega girando y se clava en el centro del círculo. */
export function EmblemaAnimado({ tamano, tinta, sello, papel }: { tamano: number; tinta: string; sello: string; papel: string }) {
  const entrada = useEntrada(1100);
  const giro = useAnimatedStyle(() => ({
    opacity: interpolate(entrada.get(), [0, 0.2], [0, 1], 'clamp'),
    transform: [{ rotate: `${(entrada.get() - 1) * 900}deg` }, { scale: interpolate(entrada.get(), [0, 1], [1.8, 1]) }],
  }));
  const colores = { tamano, tinta, sello, papel };
  return (
    <View style={{ width: tamano, height: tamano }}>
      <EmblemaComun {...colores} parte="circulo" />
      <Animated.View style={[StyleSheet.absoluteFill, giro]}>
        <EmblemaComun {...colores} parte="shuriken" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  banda: { position: 'absolute', overflow: 'hidden' },
});
