import { usePathname } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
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
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import { escenas, type IdTema } from '@/theme';

/**
 * Lo que flota en el aire de cada aldea: hojas en Konoha, bruma en Kiri, arena en Suna, polvo en Iwa,
 * jirones de nube en Kumo, pétalos en el tema común y ascuas si el PJ es renegado. Solo en el inicio y
 * el menú, donde no estorba al leer; se para al salir y no sale si el móvil tiene quitadas las animaciones.
 */
const CON_AMBIENTE = new Set(['/', '/menu']);

type Tipo = 'hoja' | 'bruma' | 'grano' | 'ascua';
interface Aire {
  tipo: Tipo;
  colores: readonly string[];
  /** Cuántos, lo que tarda uno en cruzar (ms) y su tamaño. */
  cuantos: number;
  ms: number;
  tamano: number;
}

const AIRES: Record<IdTema | 'RENEGADO', Aire> = {
  COMUN: { tipo: 'hoja', colores: ['#FFB9A0', '#FFE3D6'], cuantos: 8, ms: 17000, tamano: 13 },
  KONOHA: { tipo: 'hoja', colores: [escenas.KONOHA.plano3, escenas.KONOHA.plano4, escenas.KONOHA.detalle], cuantos: 8, ms: 17000, tamano: 17 },
  KIRI: { tipo: 'bruma', colores: [escenas.KIRI.nube], cuantos: 4, ms: 52000, tamano: 280 },
  SUNA: { tipo: 'grano', colores: [escenas.SUNA.plano4, escenas.SUNA.luz], cuantos: 14, ms: 9000, tamano: 5 },
  IWA: { tipo: 'grano', colores: [escenas.IWA.plano2, escenas.IWA.luz], cuantos: 10, ms: 20000, tamano: 5 },
  KUMO: { tipo: 'bruma', colores: [escenas.KUMO.nube], cuantos: 4, ms: 46000, tamano: 240 },
  RENEGADO: { tipo: 'ascua', colores: ['#C4341F', '#E0672C', '#6B625C'], cuantos: 12, ms: 13000, tamano: 6 },
};

export function Ambiente({ tema, renegado }: { tema: IdTema; renegado: boolean }) {
  const quieto = useReducedMotion();
  const ruta = usePathname();
  if (quieto || !CON_AMBIENTE.has(ruta)) return null;
  const clave = renegado && tema !== 'COMUN' ? 'RENEGADO' : tema;
  return <Motas key={clave} aire={AIRES[clave]} />;
}

function Motas({ aire }: { aire: Aire }) {
  const { width, height } = useWindowDimensions();
  const v = useSharedValue(0);
  useEffect(() => {
    v.set(withRepeat(withTiming(1, { duration: aire.ms, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(v);
  }, [aire.ms, v]);
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
      {Array.from({ length: aire.cuantos }, (_, i) => (
        <Mota key={i} i={i} aire={aire} v={v} ancho={width} alto={height} />
      ))}
    </View>
  );
}

/** Una mota: todas salen del mismo reloj, cada una con su desfase, y dan vueltas enteras para que no haya salto. */
function Mota({ i, aire, v, ancho, alto }: { i: number; aire: Aire; v: SharedValue<number>; ancho: number; alto: number }) {
  const { tipo } = aire;
  const desfase = (i * 0.618) % 1;
  const carril = (i * 0.382 + 0.13) % 1;
  const t = aire.tamano * (0.7 + ((i * 0.27) % 0.6));
  const estilo = useAnimatedStyle(() => {
    const p = (v.get() + desfase) % 1;
    const vaiven = Math.sin((p * 3 + carril) * 2 * Math.PI);
    // Aparece y se va en los extremos.
    const borde = Math.min(1, p * 8, (1 - p) * 8);
    if (tipo === 'bruma') {
      return {
        opacity: 0.4 * borde,
        transform: [{ translateX: -t + p * (ancho + t) }, { translateY: alto * (0.12 + carril * 0.75) + vaiven * 6 }],
      };
    }
    if (tipo === 'grano') {
      return {
        opacity: 0.75 * borde,
        transform: [{ translateX: p * ancho * 1.05 }, { translateY: alto * (0.2 + carril * 0.75) + vaiven * 14 }],
      };
    }
    if (tipo === 'ascua') {
      return {
        opacity: 0.8 * borde,
        transform: [{ translateX: carril * ancho + vaiven * 18 }, { translateY: alto * (1 - p) }],
      };
    }
    return {
      opacity: 0.9 * borde,
      transform: [
        { translateX: carril * ancho * 1.2 - p * ancho * 0.35 + vaiven * 22 },
        { translateY: p * alto },
        { rotate: `${vaiven * 70 + i * 40}deg` },
      ],
    };
  });
  const color = aire.colores[i % aire.colores.length]!;
  const altoMota = tipo === 'bruma' ? t * 0.2 : t;
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: t, height: altoMota }, estilo]}>
      <Svg width={t} height={altoMota} viewBox={tipo === 'bruma' ? '0 0 100 20' : '0 0 20 20'}>
        {tipo === 'hoja' ? (
          <Path d="M10 0 C17 5 17 14 10 20 C3 14 3 5 10 0 Z" fill={color} />
        ) : tipo === 'bruma' ? (
          <Path d="M28 0 H70 A5 5 0 0 1 70 10 H92 A5 5 0 0 1 92 20 H36 A5 5 0 0 1 36 10 H8 A5 5 0 0 1 8 5 H28 A2.5 2.5 0 0 1 28 0 Z" fill={color} />
        ) : tipo === 'grano' ? (
          <Ellipse cx={10} cy={10} rx={10} ry={5} fill={color} />
        ) : (
          <Circle cx={10} cy={10} r={8} fill={color} />
        )}
      </Svg>
    </Animated.View>
  );
}
