import { useEffect, useId, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import type { AdornoRango } from '@/rangos';
import { radio } from '@/theme';

/**
 * Marco de la tarjeta del menú, del material de cada rango (Ivan, 24-12-2026): madera, bronce, plata, oro,
 * esmeralda, diamante y estelar. Se dibuja encima de la estampa, pegado al borde.
 */
export const GRUESO_MARCO = 10;
const R = radio.l - 2;
const ESTRELLA = 'M0 -10 C0.8 -2.4 2.4 -0.8 10 0 C2.4 0.8 0.8 2.4 0 10 C-0.8 2.4 -2.4 0.8 -10 0 C-2.4 -0.8 -0.8 -2.4 0 -10 Z';

interface Sitio {
  x: number;
  y: number;
  /** Giro para que «arriba» mire hacia fuera. */
  g: number;
}

/** Sitios repartidos por el centro del marco, sin pisar las esquinas. */
function sitios(ancho: number, alto: number, paso: number, margen = 18): Sitio[] {
  const c = GRUESO_MARCO / 2;
  const reparte = (largo: number) => {
    const n = Math.max(1, Math.round((largo - margen * 2) / paso));
    return Array.from({ length: n + 1 }, (_, i) => margen + ((largo - margen * 2) / n) * i);
  };
  return [
    ...reparte(ancho).flatMap((x) => [
      { x, y: c, g: 0 },
      { x, y: alto - c, g: 180 },
    ]),
    ...reparte(alto).flatMap((y) => [
      { x: c, y, g: 270 },
      { x: ancho - c, y, g: 90 },
    ]),
  ];
}

const en = ({ x, y, g }: Sitio) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${g})`;

export function MarcoTarjeta({ adorno, alto }: { adorno: AdornoRango; alto: number }) {
  const [ancho, setAncho] = useState(0);
  const id = `marco-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const medio = GRUESO_MARCO / 2;
  const banda = (relleno: string) => (
    <Rect x={medio} y={medio} width={ancho - GRUESO_MARCO} height={alto - GRUESO_MARCO} rx={R - medio} fill="none" stroke={relleno} strokeWidth={GRUESO_MARCO} />
  );
  const [claro, , oscuro] = adorno.metal;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(e) => setAncho(Math.round(e.nativeEvent.layout.width))}>
      {ancho > 0 ? (
        <>
          <Svg width={ancho} height={alto} style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
                {tonos(adorno.tonos)}
              </LinearGradient>
            </Defs>
            {/* Sombra del marco sobre la estampa. */}
            <Rect x={GRUESO_MARCO + 1} y={GRUESO_MARCO + 1} width={ancho - GRUESO_MARCO * 2 - 2} height={alto - GRUESO_MARCO * 2 - 2} rx={5} fill="none" stroke="#000000" strokeWidth={3} opacity={0.22} />
            {banda(`url(#${id})`)}
          </Svg>
          {adorno.material === 'estelar' ? <Irisado ancho={ancho} alto={alto} id={id} adorno={adorno} banda={banda} /> : null}
          <Svg width={ancho} height={alto} style={StyleSheet.absoluteFill}>
            <Labrado adorno={adorno} ancho={ancho} alto={alto} />
            {/* Cantos: luz por fuera y sombra por dentro. */}
            <Rect x={0.8} y={0.8} width={ancho - 1.6} height={alto - 1.6} rx={R} fill="none" stroke={oscuro} strokeWidth={1.6} />
            <Rect x={2.2} y={2.2} width={ancho - 4.4} height={alto - 4.4} rx={R - 1.5} fill="none" stroke={claro} strokeWidth={1} opacity={0.8} />
            <Rect x={GRUESO_MARCO} y={GRUESO_MARCO} width={ancho - GRUESO_MARCO * 2} height={alto - GRUESO_MARCO * 2} rx={5} fill="none" stroke={oscuro} strokeWidth={1.4} />
          </Svg>
          {adorno.destellos ? <Destellos ancho={ancho} alto={alto} adorno={adorno} /> : null}
        </>
      ) : null}
    </View>
  );
}

/** Los <Stop> van directos en el degradado: en Android no se ven si los devuelve un componente. */
export function tonos(de: readonly string[]) {
  return de.map((color, i) => <Stop key={i} offset={i / (de.length - 1)} stopColor={color} />);
}

/** Lo que distingue a cada material. */
function Labrado({ adorno, ancho, alto }: { adorno: AdornoRango; ancho: number; alto: number }) {
  const [claro, medio, oscuro] = adorno.metal;
  const g = GRUESO_MARCO;
  switch (adorno.material) {
    case 'madera': {
      // Vetas a lo largo de cada tabla, ingletes en las esquinas y un clavo a cada lado.
      const veta = (largo: number) =>
        [3.4, 5.4, 7.4].map((y, i) => `M${12 + i * 9} ${y} C${largo * 0.25} ${y - 1.6} ${largo * 0.4} ${y + 1.6} ${largo * (0.55 + i * 0.08)} ${y} M${largo * (0.62 + i * 0.08)} ${y} C${largo * 0.8} ${y + 1.2} ${largo * 0.85} ${y - 1} ${largo - 12 - i * 5} ${y}`).join(' ');
      const tablas = [
        { t: '', l: ancho },
        { t: `translate(${ancho} ${alto}) rotate(180)`, l: ancho },
        { t: `translate(${ancho} 0) rotate(90)`, l: alto },
        { t: `translate(0 ${alto}) rotate(270)`, l: alto },
      ];
      return (
        <G>
          {tablas.map(({ t, l }) => (
            <G key={t} transform={t || undefined}>
              <Path d={veta(l)} fill="none" stroke={oscuro} strokeWidth={0.9} opacity={0.65} />
              <Path d={`M3 3 L${g + 1} ${g + 1}`} stroke={oscuro} strokeWidth={1.6} />
              <Circle cx={18} cy={g / 2} r={1.7} fill={oscuro} />
              <Circle cx={l - 18} cy={g / 2} r={1.7} fill={oscuro} />
              <Path d={`M${l * 0.58 - 4} ${g / 2} a4 2 0 1 0 8 0 a4 2 0 1 0 -8 0 Z`} fill={claro} stroke={oscuro} strokeWidth={0.9} />
            </G>
          ))}
        </G>
      );
    }
    case 'bronce':
      return (
        <G>
          {sitios(ancho, alto, 34, 14).map((s) => (
            <G key={`${s.x}-${s.y}`} transform={en(s)}>
              <Circle r={2.7} fill={medio} stroke={oscuro} strokeWidth={1} />
              <Circle cx={-0.8} cy={-0.8} r={0.9} fill={claro} />
            </G>
          ))}
        </G>
      );
    case 'plata':
      // Trenza grabada.
      return (
        <G fill="none" strokeLinecap="round">
          <Path d={sitios(ancho, alto, 9).map((s) => punto(s, [-3.5, 2.2], [3.5, -2.2])).join(' ')} stroke={oscuro} strokeWidth={1.5} opacity={0.75} />
          <Path d={sitios(ancho, alto, 9).map((s) => punto(s, [-2.5, 2.6], [4.2, -1.6])).join(' ')} stroke={claro} strokeWidth={0.8} />
        </G>
      );
    case 'oro':
      // Perlas entre rombos.
      return (
        <G stroke={oscuro} strokeWidth={0.8} strokeLinejoin="round">
          {sitios(ancho, alto, 11).map((s, i) =>
            Math.floor(i / 2) % 3 ? (
              <Circle key={`${s.x}-${s.y}`} cx={s.x} cy={s.y} r={1.9} fill={claro} />
            ) : (
              <Path key={`${s.x}-${s.y}`} transform={en(s)} d="M-5 0 L0 -3.2 L5 0 L0 3.2 Z" fill={claro} />
            ),
          )}
        </G>
      );
    case 'esmeralda':
    case 'diamante': {
      // Talla de gema: caras claras y oscuras alternas.
      const caras = sitios(ancho, alto, 14, 6);
      const cara = (s: Sitio, p: [number, number][]) => poligono(s, p);
      return (
        <G>
          <Path d={caras.map((s) => cara(s, [[-7, -5], [7, -5], [0, 1]])).join(' ')} fill="#FFFFFF" opacity={0.34} />
          <Path d={caras.map((s) => cara(s, [[-7, 5], [7, 5], [0, 1]])).join(' ')} fill={oscuro} opacity={0.38} />
          <Path d={caras.map((s) => cara(s, [[-7, -5], [-7, 5], [0, 1]])).join(' ')} fill={claro} opacity={0.22} />
          <Path d={caras.map((s) => `${punto(s, [-7, -5], [0, 1])} ${punto(s, [7, -5], [0, 1])} ${punto(s, [-7, 5], [0, 1])} ${punto(s, [7, 5], [0, 1])}`).join(' ')} stroke={claro} strokeWidth={0.6} opacity={0.75} fill="none" />
        </G>
      );
    }
    case 'estelar':
      return (
        <G>
          {sitios(ancho, alto, 13).map((s, i) => {
            const k = (i * 7) % 5;
            return k === 0 ? (
              <Path key={`${s.x}-${s.y}`} transform={`translate(${s.x} ${s.y}) scale(0.46)`} d={ESTRELLA} fill="#FFFFFF" stroke={oscuro} strokeWidth={1} />
            ) : (
              <Circle key={`${s.x}-${s.y}`} cx={s.x + k - 2} cy={s.y + ((i * 3) % 5) - 2} r={0.6 + (k % 3) * 0.35} fill="#FFFFFF" opacity={0.95} />
            );
          })}
        </G>
      );
  }
}

/** Punto (dx, dy) girado con su sitio. */
function gira({ x, y, g }: Sitio, [dx, dy]: [number, number]): string {
  const a = (g * Math.PI) / 180;
  return `${(x + dx * Math.cos(a) - dy * Math.sin(a)).toFixed(1)} ${(y + dx * Math.sin(a) + dy * Math.cos(a)).toFixed(1)}`;
}
const punto = (s: Sitio, a: [number, number], b: [number, number]) => `M${gira(s, a)} L${gira(s, b)}`;
const poligono = (s: Sitio, p: [number, number][]) => `M${p.map((q) => gira(s, q)).join(' L')} Z`;

/** De 0 a 1 en bucle; quieto si el móvil tiene quitadas las animaciones. */
export function useVuelta(ms: number) {
  const quieto = useReducedMotion();
  const v = useSharedValue(0);
  useEffect(() => {
    if (quieto) return;
    v.set(withRepeat(withTiming(1, { duration: ms, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(v);
  }, [ms, quieto, v]);
  return v;
}

/** Los mismos colores en otro orden, que aparecen y desaparecen: el marco cambia de color como el nácar. */
function Irisado({ ancho, alto, id, adorno, banda }: { ancho: number; alto: number; id: string; adorno: AdornoRango; banda: (relleno: string) => ReactNode }) {
  const v = useVuelta(6000);
  const estilo = useAnimatedStyle(() => ({ opacity: 0.5 - 0.5 * Math.cos(v.get() * 2 * Math.PI) }));
  // Dos colores más allá, no los contrarios: al mezclarse no se vuelven grises.
  const corte = 2;
  const girados = [...adorno.tonos.slice(corte), ...adorno.tonos.slice(1, corte + 1)];
  return (
    <Animated.View style={[StyleSheet.absoluteFill, estilo]}>
      <Svg width={ancho} height={alto}>
        <Defs>
          <LinearGradient id={`${id}-b`} x1="0" y1="0" x2="1" y2="1">
            {tonos(girados)}
          </LinearGradient>
        </Defs>
        {banda(`url(#${id}-b)`)}
      </Svg>
    </Animated.View>
  );
}

/** Destellos que se encienden por turnos en el marco. */
function Destellos({ ancho, alto, adorno }: { ancho: number; alto: number; adorno: AdornoRango }) {
  const v = useVuelta(5200);
  const m = GRUESO_MARCO / 2;
  const lugares = [
    [ancho * 0.3, m],
    [ancho - m, alto * 0.4],
    [ancho * 0.62, alto - m],
    [m, alto * 0.3],
    [ancho * 0.78, m],
    [ancho * 0.22, alto - m],
  ].slice(0, adorno.destellos);
  return (
    <>
      {lugares.map(([x, y], i) => (
        <Destello key={i} v={v} x={x} y={y} fase={i / lugares.length} color={adorno.metal[0]} />
      ))}
    </>
  );
}

const LADO = 24;
function Destello({ v, x, y, fase, color }: { v: SharedValue<number>; x: number; y: number; fase: number; color: string }) {
  const estilo = useAnimatedStyle(() => {
    const t = Math.max(0, Math.sin((v.get() + fase) * 2 * Math.PI));
    return { opacity: t, transform: [{ scale: 0.4 + 0.6 * t }, { rotate: `${t * 30}deg` }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: x - LADO / 2, top: y - LADO / 2 }, estilo]}>
      <Svg width={LADO} height={LADO} viewBox="-12 -12 24 24">
        <Circle r={5} fill={color} opacity={0.45} />
        <Path d={ESTRELLA} fill="#FFFFFF" />
      </Svg>
    </Animated.View>
  );
}
