import { createContext, use, useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';

import { espacio } from '@/theme';

/** Desde este ancho, y con la pantalla apaisada, el mapa va a un lado y lo demás al otro. */
const ANCHO_DOS_COLUMNAS = 800;
/** Lo que ocupan debajo del mapa las líneas de su leyenda. */
const LEYENDA = 44;
/** Lo que necesita de ancho la columna de las opciones. */
const OPCIONES = { minimo: 340, maximo: 480 };

const PonerMapa = createContext<((mapa: ReactNode) => void) | null>(null);
/** En el servidor de Expo no hay pantalla que medir. */
const useEfectoDeDibujo = Platform.OS === 'web' && typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Lado del mapa para que quepa entero junto a las opciones; null en pantallas estrechas (el móvil). `resta`: el alto que ya está ocupado. */
export function useLadoDelMapa(resta: number): number | null {
  const { width, height } = useWindowDimensions();
  if (width < ANCHO_DOS_COLUMNAS || width < height) return null;
  return Math.max(200, Math.min(height - resta - LEYENDA, width - OPCIONES.minimo - espacio.l * 5));
}

/**
 * Cuerpo de una ventana del combate (Ivan, 23-12-2026): en el ordenador se ven a la vez el mapa
 * entero y las opciones, sin bajar; en el móvil, uno debajo de otro como siempre. El mapa se pone
 * donde toque con `Mapa`. `cabecera`: lo que va encima de las opciones.
 */
export function JuntoAlMapa({ lado, cabecera, style, children }: { lado: number | null; cabecera?: ReactNode; /** Márgenes y huecos de lo que se desplaza. */ style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const [mapa, setMapa] = useState<ReactNode>(null);
  const alLado = lado !== null && !!mapa;
  return (
    <PonerMapa value={lado === null ? null : setMapa}>
      <View style={[styles.fila, alLado && { maxWidth: lado + OPCIONES.maximo + espacio.l }]}>
        {alLado ? <View style={[styles.mapa, { width: lado + espacio.l }]}>{mapa}</View> : null}
        <ScrollView keyboardShouldPersistTaps="handled" style={styles.opciones} contentContainerStyle={style}>
          {cabecera}
          {children}
        </ScrollView>
      </View>
    </PonerMapa>
  );
}

/** El mapa de una ventana: en su sitio en el móvil; en el ordenador, en la columna de al lado. */
export function Mapa({ children }: { children: ReactNode }) {
  const poner = use(PonerMapa);
  useEfectoDeDibujo(() => {
    poner?.(children);
  }, [poner, children]);
  useEfectoDeDibujo(() => () => poner?.(null), [poner]);
  return poner ? null : children;
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', flexShrink: 1, width: '100%', alignSelf: 'center' },
  mapa: { paddingLeft: espacio.l, paddingVertical: espacio.l },
  opciones: { flex: 1 },
});
