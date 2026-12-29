import { useEffect, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import type { AspectoMapa, EstadoVisible } from '@/api/tipos';
import { dibujoDeEstado, LLAMA, motaDeCupula, type Movimiento } from '@/components/mapa-dibujos';
import { DIBUJO, ESTADOS, FUEGO } from '@/components/mapa-skin';

/**
 * Lo que se mueve en el mapa de combate (Ivan, 23-12-2026): agua, fuego, humo y los estados de cada
 * uno. Sin destellos al golpear: el combate no se ve en tiempo real. Solo se mueven capas ya
 * dibujadas (posición y opacidad), así que no se vuelve a pintar el mapa. Quien tenga quitadas las
 * animaciones en el móvil lo ve quieto.
 */
type Curva = 'suave' | 'burbuja' | 'rayo';
/** Cada efecto son varias tandas de dibujo que se turnan: cuánto dura la vuelta, cuántas, hacia dónde derivan (en puntos) y cómo se encienden. */
const RITMOS: Record<Movimiento, { ms: number; tandas: number; dx: number; dy: number; curva: Curva; luz?: true }> = {
  olas: { ms: 6500, tandas: 3, dx: 12, dy: 2, curva: 'suave' },
  cascada: { ms: 1500, tandas: 3, dx: 2, dy: 5, curva: 'suave' },
  llamas: { ms: 1500, tandas: 3, dx: 0, dy: -8, curva: 'suave', luz: true },
  // Espesa: se mueve despacio.
  lava: { ms: 9000, tandas: 3, dx: 9, dy: 3, curva: 'suave', luz: true },
  veneno: { ms: 4200, tandas: 3, dx: 0, dy: -5, curva: 'burbuja' },
  humo: { ms: 9000, tandas: 3, dx: 16, dy: -5, curva: 'suave' },
  // Menos de 2 fogonazos por segundo, para no molestar a la vista.
  rayos: { ms: 2600, tandas: 4, dx: 0, dy: 0, curva: 'rayo', luz: true },
};

/** De 0 a 1 sin parar. */
function useCiclo(ms: number, retraso = 0) {
  const quieto = useReducedMotion();
  const v = useSharedValue(0);
  useEffect(() => {
    if (quieto) return;
    v.set(withDelay(retraso, withRepeat(withTiming(1, { duration: ms, easing: Easing.linear }), -1, false)));
    return () => cancelAnimation(v);
  }, [ms, quieto, retraso, v]);
  return { v, quieto };
}

function Tanda({ i, clase, v, quieto, children }: { i: number; clase: Movimiento; v: SharedValue<number>; quieto: boolean; children: ReactNode }) {
  const { tandas, dx, dy, curva } = RITMOS[clase];
  const estilo = useAnimatedStyle(() => {
    // Sin animaciones: el humo y el agua, enteros; lo demás, un solo dibujo.
    if (quieto) return { opacity: curva === 'suave' ? 0.6 : i ? 0 : 1, transform: [{ translateX: 0 }, { translateY: 0 }] };
    const f = (v.get() - i / tandas + 1) % 1;
    const opacity =
      curva === 'suave'
        ? Math.sin(Math.PI * f) ** 2 // Entre todas suman siempre lo mismo: no parpadea.
        : curva === 'burbuja'
          ? interpolate(f, [0, 0.25, 0.6, 0.66, 1], [0, 0.9, 1, 0, 0])
          : interpolate(f * tandas, [0, 0.08, 0.22, 0.34, 0.6, 1.25, tandas], [0, 1, 0.55, 1, 0.8, 0, 0]);
    return { opacity, transform: [{ translateX: dx * (f - 0.5) }, { translateY: dy * (f - 0.5) }] };
  });
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, estilo]}>{children}</Animated.View>;
}

/** Un efecto del mapa (Ivan, 23-12-2026): sus tandas, que se turnan, y la luz que late debajo si la tiene. */
export function Efecto({ clase, luz, tanda }: { clase: Movimiento; luz: ReactNode; tanda: (i: number) => ReactNode }) {
  const ritmo = RITMOS[clase];
  const { v, quieto } = useCiclo(ritmo.ms);
  const late = useAnimatedStyle(() => ({ opacity: quieto ? 0.6 : 0.6 + 0.4 * Math.sin(v.get() * 2 * Math.PI) }));
  return (
    <>
      {ritmo.luz ? <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, late]}>{luz}</Animated.View> : null}
      {Array.from({ length: ritmo.tandas }, (_, i) => <Tanda key={i} i={i} clase={clase} v={v} quieto={quieto}>{tanda(i)}</Tanda>)}
    </>
  );
}

/** Lo que tarda en dar una vuelta la espiral de una cúpula: muy despacio, que si no marea (Ivan, 23-12-2026). */
const VUELTA: Partial<Record<AspectoMapa, number>> = { viento: 40000, fuego: 50000, rayo: 50000, agua: 60000, hielo: 90000, acero: 100000, roca: 100000 };
const VUELTA_NORMAL = 60000;

/** Hace girar la espiral de una cúpula sobre su centro (Ivan, 23-12-2026), en el sentido en que parece que se cierra. En píxeles del mapa. */
export function Remolino({ aspecto, x, y, radio, children }: { aspecto?: AspectoMapa; x: number; y: number; radio: number; children: ReactNode }) {
  const { v, quieto } = useCiclo(VUELTA[aspecto ?? 'roca'] ?? VUELTA_NORMAL);
  const estilo = useAnimatedStyle(() => ({ transform: [{ rotate: `${quieto ? 0 : -360 * v.get()}deg` }] }));
  return (
    <Animated.View pointerEvents="none" style={[styles.remolino, { left: x - radio, top: y - radio, width: 2 * radio, height: 2 * radio }, estilo]}>
      {children}
    </Animated.View>
  );
}

/** Cuántas motas se traga a la vez y cuánto tardan. */
const MOTAS = 9;

function Mota({ i, v, radio, dibujo }: { i: number; v: SharedValue<number>; radio: number; dibujo: ReturnType<typeof motaDeCupula> }) {
  const t = Math.max(9, Math.min(24, radio * 0.34)) * (0.8 + 0.2 * (i % 3));
  const estilo = useAnimatedStyle(() => {
    const f = (v.get() + (i * 0.382) % 1) % 1;
    // Entra por fuera del borde y gira con la espiral hasta perderse cerca del centro.
    return {
      opacity: interpolate(f, [0, 0.12, 0.75, 1], [0, 1, 0.9, 0]),
      transform: [{ rotate: `${(360 * i) / MOTAS - 300 * f}deg` }, { translateX: radio * (1.28 - 0.88 * f) }, { scale: 1 - 0.55 * f }],
    };
  });
  return (
    <Animated.View style={[styles.remolino, { left: radio - t / 2, top: radio - t / 2, width: t, height: t }, estilo]}>
      <Svg width={t} height={t} viewBox="0 0 20 20">
        <Path d={dibujo.d} fill={dibujo.color} stroke={dibujo.borde} strokeWidth={1.8} strokeLinejoin="round" />
      </Svg>
    </Animated.View>
  );
}

/** Los efectos de una cúpula (Ivan, 23-12-2026): un halo que late en su borde y motas de su elemento que se traga. La de tierra no lleva: Ivan la quiso tal cual. En píxeles del mapa. */
export function EfectosDeCupula({ aspecto, x, y, radio }: { aspecto: AspectoMapa; x: number; y: number; radio: number }) {
  const { v, quieto } = useCiclo((VUELTA[aspecto] ?? VUELTA_NORMAL) * 0.4);
  const late = useAnimatedStyle(() => {
    const s = quieto ? 0.5 : 0.5 + 0.5 * Math.sin(v.get() * 4 * Math.PI);
    return { opacity: 0.25 + 0.5 * s, transform: [{ scale: 1 + 0.05 * s }] };
  });
  const dibujo = motaDeCupula(aspecto);
  const halo = Math.max(2, radio * 0.07);
  return (
    <View pointerEvents="none" style={[styles.remolino, { left: x - radio, top: y - radio, width: 2 * radio, height: 2 * radio }]}>
      <Animated.View style={[styles.remolino, { left: -halo, top: -halo, right: -halo, bottom: -halo, borderRadius: radio + halo, borderWidth: halo, borderColor: dibujo.halo }, late]} />
      {quieto ? null : Array.from({ length: MOTAS }, (_, i) => <Mota key={i} i={i} v={v} radio={radio} dibujo={dibujo} />)}
    </View>
  );
}

/** Hacia dónde va lo que sale de la ficha: las burbujas suben, la sangre gotea. Las llamas, aparte (`Llamarada`). Los demás, solo la chapa. */
const SALEN: Partial<Record<EstadoVisible, 1 | -1>> = { veneno: -1, asfixia: -1, sangrado: 1 };
const CUANTAS = 3;

function Particula({ i, x, y, radio, color, sentido }: { i: number; x: number; y: number; radio: number; color: string; sentido: 1 | -1 }) {
  const ms = 1500;
  const { v, quieto } = useCiclo(ms, (i * ms) / CUANTAS);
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

/** Llamas que envuelven la ficha de quien se quema (Ivan, 24-12-2026): dónde nace cada una (radios desde el centro), su tamaño y su retraso. */
const LLAMAS = [
  { x: -0.95, y: 0.6, t: 1.15, r: 0 },
  { x: 0.95, y: 0.6, t: 1.15, r: 0.5 },
  { x: -0.5, y: 0.95, t: 0.95, r: 0.3 },
  { x: 0.5, y: 0.95, t: 0.95, r: 0.8 },
  { x: 0, y: 1.05, t: 0.85, r: 0.6 },
];

/** Crece, se mece y sube hasta apagarse. */
function Llamarada({ en, x, y, radio }: { en: (typeof LLAMAS)[number]; x: number; y: number; radio: number }) {
  const ms = 1300;
  const { v, quieto } = useCiclo(ms, en.r * ms);
  const t = Math.max(11, radio * en.t);
  const estilo = useAnimatedStyle(() => {
    const f = quieto ? 0.4 : v.get();
    return {
      opacity: interpolate(f, [0, 0.15, 0.65, 1], [0, 1, 0.95, 0]),
      transform: [
        { translateY: -f * radio * 0.9 },
        { rotate: `${quieto ? 0 : 9 * Math.sin(f * 4 * Math.PI)}deg` },
        { scaleX: interpolate(f, [0, 0.35, 1], [0.6, 1, 0.45]) },
        { scaleY: interpolate(f, [0, 0.35, 1], [0.5, 1, 0.9]) },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.remolino, { left: x + en.x * radio - t / 2, top: y + en.y * radio - t, width: t, height: t }, estilo]}>
      <Svg width="100%" height="100%" viewBox="0 0 20 20">
        <Path d={LLAMA.fuera} fill={FUEGO.fuera} />
        <Path d="M10.4 5.4C10.8 8.4 14.4 9.4 14.4 13C14.4 16 12.4 18 10 18C7.4 18 5.6 16 5.6 13.4C5.6 11.6 6.4 10.6 6.9 9.2C7.8 10 8.3 10.8 8.5 11.8C9.8 10 10.6 7.8 10.4 5.4z" fill={FUEGO.medio} />
        <Path d={LLAMA.dentro} fill={FUEGO.dentro} />
      </Svg>
    </Animated.View>
  );
}

/** Un ala con sus plumas, unida al cuerpo por la izquierda. */
export const ALA = {
  d: 'M0 13C2 6 8 1 19 1C18.6 3.6 17.4 5.4 15.8 6.6C16 8.6 14.4 10.4 12.4 11C12.2 13 10.2 14.6 8 14.6C6.6 16.6 3 17 0 16z',
  plumas: 'M3.5 11.5C7 8 11 6.6 15.8 6.6M3 13.6C6 11.8 9 11 12.4 11M2.6 15.2C4.4 14.6 6 14.5 8 14.6',
};
/** A quien vuela, sea quien sea, le salen alas que baten despacio (Ivan, 24-12-2026). En píxeles del mapa. */
export function AlasDeFicha({ nombre, x, y, radio, fuera }: { nombre: string; x: number; y: number; radio: number; fuera?: boolean }) {
  return (
    <View pointerEvents="none" accessible accessibilityLabel={`${nombre}: volando`} style={[styles.remolino, { left: x, top: y, opacity: fuera ? 0.45 : 1 }]}>
      <Ala lado={-1} radio={radio} />
      <Ala lado={1} radio={radio} />
    </View>
  );
}
function Ala({ lado, radio }: { lado: 1 | -1; radio: number }) {
  const { v, quieto } = useCiclo(2800);
  const t = Math.max(12, radio * 1.35);
  const estilo = useAnimatedStyle(() => {
    const f = quieto ? 0 : (1 - Math.cos(v.get() * 2 * Math.PI)) / 2;
    return { transform: [{ rotate: `${lado * 14 * f}deg` }, { scaleX: lado * (1 - 0.18 * f) }] };
  });
  return (
    // La caja va centrada en el cuerpo, para que el ala gire desde él.
    <Animated.View style={[styles.remolino, { left: -radio * 0.82 - t, top: -t * 1.05, width: (radio * 0.82 + t) * 2, height: t * 2.1 }, estilo]}>
      <Svg width={t} height={t} viewBox="-1 0 21 18" style={{ position: 'absolute', right: 0, top: t * 0.12 }}>
        <Path d={ALA.d} fill={DIBUJO.brillo} stroke={DIBUJO.sombra} strokeWidth={1.2} strokeLinejoin="round" />
        <Path d={ALA.plumas} fill="none" stroke={DIBUJO.sombra} strokeOpacity={0.55} strokeWidth={0.9} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}

/** Estelas que dan vueltas a quien sigue en el Tsūga, aunque no se mueva del sitio (Ivan, 29-12-2026). */
function Giro({ x, y, radio }: { x: number; y: number; radio: number }) {
  const { v, quieto } = useCiclo(2600);
  const t = radio * 2.9;
  const estilo = useAnimatedStyle(() => ({ transform: [{ rotate: `${quieto ? 0 : 360 * v.get()}deg` }] }));
  const estelas = 'M20 5A15 15 0 0 1 33 12.5M33 27.5A15 15 0 0 1 20 35M7 27.5A15 15 0 0 1 7 12.5M29.5 5.5A17.6 17.6 0 0 1 37.4 17M29 35.2A17.6 17.6 0 0 1 16 37.1M2.7 23A17.6 17.6 0 0 1 7 8';
  return (
    <Animated.View pointerEvents="none" style={[styles.remolino, { left: x - t / 2, top: y - t / 2, width: t, height: t }, estilo]}>
      <Svg width="100%" height="100%" viewBox="0 0 40 40">
        <Path d={estelas} fill="none" stroke={ESTADOS.girando.fondo} strokeWidth={3} strokeLinecap="round" />
        <Path d={estelas} fill="none" stroke={DIBUJO.brillo} strokeWidth={1.6} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}

/** Chapas que caben sin tapar a los de al lado; el resto se cuenta («+2») y se lee en el estado de cada uno. */
const CHAPAS = 4;
const POR_FILA = 3;

/** Chapas de los estados, pequeñas y abajo a la derecha de la ficha (Ivan, 24-12-2026), y lo que sale de ella. En píxeles del mapa. */
export function EstadosDeFicha({ nombre, estados: todos, x, y, radio }: { nombre: string; estados: EstadoVisible[]; x: number; y: number; radio: number }) {
  // Uno que esta versión de la app aún no conoce no se dibuja.
  const estados = todos.filter((e) => e in ESTADOS);
  if (!estados.length) return null;
  const lado = Math.max(11, Math.round(radio * 0.7));
  const caben = estados.length > CHAPAS + 1 ? estados.slice(0, CHAPAS) : estados;
  const mas = estados.length - caben.length;
  return (
    <>
      {estados.includes('quemadura') ? LLAMAS.map((en, i) => <Llamarada key={`llama${i}`} en={en} x={x} y={y} radio={radio} />) : null}
      {estados.includes('girando') ? <Giro x={x} y={y} radio={radio} /> : null}
      {estados.map((e) => {
        const sentido = SALEN[e];
        return sentido ? Array.from({ length: CUANTAS }, (_, i) => <Particula key={`${e}${i}`} i={i} x={x} y={y} radio={radio} color={ESTADOS[e].fondo} sentido={sentido} />) : null;
      })}
      <View
        pointerEvents="none"
        accessible
        accessibilityLabel={`${nombre}: ${estados.map((e) => ESTADOS[e].nombre).join(', ')}`}
        style={[styles.chapas, { left: x + radio * 0.71 - lado / 2, top: y + radio * 0.71 - lado / 2, width: POR_FILA * (lado + 1) }]}
      >
        {caben.map((e) => {
          const { d, linea, dentro } = dibujoDeEstado(e);
          const color = ESTADOS[e].dibujo;
          return (
            <View key={e} style={[styles.chapa, { width: lado, height: lado, borderRadius: lado / 2, backgroundColor: ESTADOS[e].fondo }]}>
              <Svg width={lado - 1} height={lado - 1} viewBox="0 0 20 20">
                <Path d={d} fill={linea ? 'none' : color} stroke={linea ? color : 'none'} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
                {dentro ? <Path d={dentro.d} fill={dentro.color} /> : null}
              </Svg>
            </View>
          );
        })}
        {mas ? (
          <View style={[styles.chapa, { minWidth: lado, height: lado, borderRadius: lado / 2, backgroundColor: DIBUJO.sombra }]}>
            <Text allowFontScaling={false} style={{ color: DIBUJO.brillo, fontSize: lado * 0.6, lineHeight: lado * 0.8, fontWeight: '700', includeFontPadding: false, textAlign: 'center' }}>
              +{mas}
            </Text>
          </View>
        ) : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  remolino: { position: 'absolute' },
  particula: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(255, 251, 239, 0.8)' },
  chapas: { position: 'absolute', flexDirection: 'row', flexWrap: 'wrap', gap: 1 },
  chapa: { alignItems: 'center', justifyContent: 'center', borderWidth: 0.5, borderColor: 'rgba(255, 251, 239, 0.8)' },
});
