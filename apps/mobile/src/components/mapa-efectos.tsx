import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import type { EstadoVisible } from '@/api/tipos';
import { dibujoDeEstado, type Movimiento } from '@/components/mapa-dibujos';
import { ESTADOS } from '@/components/mapa-skin';

/**
 * Lo que se mueve en el mapa de combate (Ivan, 23-12-2026): agua, fuego, humo y los estados de cada
 * uno. Sin destellos al golpear: el combate no se ve en tiempo real. Solo se mueven capas ya
 * dibujadas (posición y opacidad), así que no se vuelve a pintar el mapa. Quien tenga quitadas las
 * animaciones en el móvil lo ve quieto.
 */
const VAIVENES: Record<Exclude<Movimiento, 'rayos'>, { ms: number; dx: number; dy: number; de: number; a: number }> = {
  olas: { ms: 2600, dx: 4, dy: 1, de: 0.65, a: 1 },
  llamas: { ms: 420, dx: 0, dy: -1.5, de: 0.6, a: 1 },
  humo: { ms: 4200, dx: 7, dy: -3, de: 0.6, a: 1 },
};

/** De 0 a 1 sin parar; `vuelve`: ida y vuelta. */
function useCiclo(ms: number, vuelve: boolean, retraso = 0) {
  const quieto = useReducedMotion();
  const v = useSharedValue(0);
  useEffect(() => {
    if (quieto) return;
    v.set(withDelay(retraso, withRepeat(withTiming(1, { duration: ms, easing: vuelve ? Easing.inOut(Easing.sin) : Easing.linear }), -1, vuelve)));
    return () => cancelAnimation(v);
  }, [ms, quieto, retraso, v, vuelve]);
  return { v, quieto };
}

export function Vaiven({ clase, children }: { clase: Exclude<Movimiento, 'rayos'>; children: ReactNode }) {
  const { ms, dx, dy, de, a } = VAIVENES[clase];
  const { v, quieto } = useCiclo(ms, true);
  const estilo = useAnimatedStyle(() => ({
    opacity: quieto ? a : interpolate(v.get(), [0, 1], [de, a]),
    transform: [{ translateX: interpolate(v.get(), [0, 1], [-dx / 2, dx / 2]) }, { translateY: interpolate(v.get(), [0, 1], [0, dy]) }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, estilo]}>
      {children}
    </Animated.View>
  );
}

/** Cada tanda de rayos se enciende una vez por vuelta: menos de 2 fogonazos por segundo, para no molestar a la vista. */
const TANDAS = 4;
const VUELTA_RAYOS = 2600;

function Tanda({ i, v, quieto, children }: { i: number; v: SharedValue<number>; quieto: boolean; children: ReactNode }) {
  const estilo = useAnimatedStyle(() => {
    if (quieto) return { opacity: i ? 0 : 1 };
    // Salta de golpe, tiembla y se apaga despacio; la siguiente empieza antes de que esta acabe.
    const t = ((v.get() - i / TANDAS + 1) % 1) * TANDAS;
    return { opacity: interpolate(t, [0, 0.08, 0.22, 0.34, 0.6, 1.25, 4], [0, 1, 0.55, 1, 0.8, 0, 0]) };
  });
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, estilo]}>{children}</Animated.View>;
}

/** El agua electrificada (Ivan, 23-12-2026): rayos con ramas que saltan de sitio y una luz que late debajo. */
export function Rayos({ luz, tanda }: { luz: ReactNode; tanda: (i: number) => ReactNode }) {
  const { v, quieto } = useCiclo(VUELTA_RAYOS, false);
  const late = useAnimatedStyle(() => ({ opacity: quieto ? 0.6 : 0.6 + 0.4 * Math.sin(v.get() * 2 * Math.PI * 2) }));
  return (
    <>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, late]}>{luz}</Animated.View>
      {Array.from({ length: TANDAS }, (_, i) => <Tanda key={i} i={i} v={v} quieto={quieto}>{tanda(i)}</Tanda>)}
    </>
  );
}

/** Hacia dónde va lo que sale de la ficha: burbujas y llamas suben, la sangre gotea. Los demás, solo la chapa. */
const SALEN: Partial<Record<EstadoVisible, 1 | -1>> = { veneno: -1, quemadura: -1, asfixia: -1, sangrado: 1 };
const CUANTAS = 3;

function Particula({ i, x, y, radio, color, sentido }: { i: number; x: number; y: number; radio: number; color: string; sentido: 1 | -1 }) {
  const ms = 1500;
  const { v, quieto } = useCiclo(ms, false, (i * ms) / CUANTAS);
  const t = Math.max(5, radio * (0.44 + 0.12 * (i % 2)));
  const estilo = useAnimatedStyle(() => ({
    opacity: quieto ? 0 : interpolate(v.get(), [0, 0.15, 0.7, 1], [0, 1, 0.9, 0]),
    transform: [{ translateY: v.get() * radio * 1.5 * sentido }, { scale: interpolate(v.get(), [0, 0.3, 1], [0.5, 1, 0.8]) }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.particula, { left: x + (i - 1) * radio * 0.75 - t / 2, top: y + sentido * radio * 0.35 - t / 2, width: t, height: t, borderRadius: t / 2, backgroundColor: color }, estilo]}
    />
  );
}

/** Chapas de los estados, debajo de la ficha, y lo que sale de ella. En píxeles del mapa. */
export function EstadosDeFicha({ nombre, estados, x, y, radio }: { nombre: string; estados: EstadoVisible[]; x: number; y: number; radio: number }) {
  const lado = 14;
  return (
    <>
      {estados.map((e) => {
        const sentido = SALEN[e];
        return sentido ? Array.from({ length: CUANTAS }, (_, i) => <Particula key={`${e}${i}`} i={i} x={x} y={y} radio={radio} color={ESTADOS[e].fondo} sentido={sentido} />) : null;
      })}
      <View pointerEvents="none" accessible accessibilityLabel={`${nombre}: ${estados.map((e) => ESTADOS[e].nombre).join(', ')}`} style={[styles.chapas, { left: x - (estados.length * (lado + 1)) / 2, top: y + radio + 1 }]}>
        {estados.map((e) => {
          const { d, linea } = dibujoDeEstado(e);
          const color = ESTADOS[e].dibujo;
          return (
            <View key={e} style={[styles.chapa, { width: lado, height: lado, borderRadius: lado / 2, backgroundColor: ESTADOS[e].fondo, borderColor: color }]}>
              <Svg width={lado - 2} height={lado - 2} viewBox="0 0 20 20">
                <Path d={d} fill={linea ? 'none' : color} stroke={linea ? color : 'none'} strokeWidth={2} strokeLinecap="round" />
              </Svg>
            </View>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  particula: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(255, 251, 239, 0.8)' },
  chapas: { position: 'absolute', flexDirection: 'row', gap: 1 },
  chapa: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
});
