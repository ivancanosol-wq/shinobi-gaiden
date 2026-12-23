import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';

import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/**
 * Zoom del mapa de combate (Ivan, 23-12-2026: «que sea fácil para el jugador poner y quitar el
 * zoom»): se pellizca (en el PC, la rueda del ratón), ampliado se arrastra con un dedo y «Ver
 * todo», siempre a la vista dentro del mapa, lo quita. Sin lupas.
 * Mientras se mueven los dedos solo se transforma lo ya dibujado; el mapa se vuelve a dibujar,
 * nítido, al soltar o al llegar al borde de lo que hay dibujado.
 */

/** Trozo cuadrado del plano, en metros: su esquina noroeste («y» crece hacia el norte) y su lado. */
export type Vista = { x: number; y: number; lado: number };
type Pixel = { x: number; y: number };

/** Lo que se dibuja de más alrededor de lo que se ve, para arrastrar sin huecos. Poco: cada capa del mapa ocupa memoria. */
const DE_MAS = 1.25;
/** Menos de esto (píxeles) es un toque, no un arrastre. */
const TOQUE = 8;

/** Lo más cerca que se llega: 8 aumentos, sin bajar de 6 m de lado. */
const ladoMinimo = (plano: Vista) => Math.min(plano.lado, Math.max(6, plano.lado / 8));

/** La vista, sin salirse del plano. */
export function limitar(v: Vista, plano: Vista): Vista {
  const lado = Math.min(plano.lado, Math.max(ladoMinimo(plano), v.lado));
  return {
    lado,
    x: Math.min(plano.x + plano.lado - lado, Math.max(plano.x, v.x)),
    y: Math.max(plano.y - plano.lado + lado, Math.min(plano.y, v.y)),
  };
}

const centrada = (cx: number, cy: number, lado: number): Vista => ({ x: cx - lado / 2, y: cy + lado / 2, lado });
const centroDe = (v: Vista) => ({ x: v.x + v.lado / 2, y: v.y - v.lado / 2 });

/** Lo que se dibuja para esa vista: ella y un poco alrededor. */
export function zonaDibujada(vista: Vista, plano: Vista): Vista {
  const c = centroDe(vista);
  return limitar(centrada(c.x, c.y, vista.lado * DE_MAS), plano);
}

const dentro = (v: Vista, zona: Vista) => {
  const e = 1e-6;
  return v.x >= zona.x - e && v.y <= zona.y + e && v.x + v.lado <= zona.x + zona.lado + e && v.y - v.lado >= zona.y - zona.lado - e;
};

const metrosEn = (v: Vista, p: Pixel, tamano: number) => ({ x: v.x + (p.x / tamano) * v.lado, y: v.y - (p.y / tamano) * v.lado });

/** Centro de los dedos y distancia entre los dos primeros (0 con uno solo). */
function leerDedos(e: GestureResponderEvent, origen: Pixel) {
  const [a, b] = e.nativeEvent.touches;
  if (!a) return null;
  const c = b ?? a;
  return { dedos: b ? 2 : 1, x: (a.pageX + c.pageX) / 2 - origen.x, y: (a.pageY + c.pageY) / 2 - origen.y, separacion: Math.hypot(a.pageX - c.pageX, a.pageY - c.pageY) };
}
type Dedos = NonNullable<ReturnType<typeof leerDedos>>;

/** La ventana por la que se ve el mapa. `children` es lo dibujado para `vista`, y no se repinta con cada movimiento. */
export function VentanaMapa({ plano, vista, tamano, onVista, onToque, etiqueta, children }: { plano: Vista; vista: Vista; /** Lado de la ventana en píxeles. */ tamano: number; onVista: (v: Vista) => void; onToque?: (p: { x: number; y: number }) => void; etiqueta?: string; children: ReactNode }) {
  /** Lo que se ve mientras los dedos se mueven. */
  const [viva, setViva] = useState<Vista | null>(null);
  /** Dónde empieza la ventana en la página: `locationX` solo es de fiar al apoyar el dedo. */
  const origen = useRef<Pixel>({ x: 0, y: 0 });
  const gesto = useRef<{ vista: Vista; actual: Vista; desde: Dedos; arrastra: boolean } | null>(null);
  const ampliado = vista.lado < plano.lado;

  // En el PC no hay pellizco: la rueda acerca y aleja lo que hay bajo el ratón.
  const ventana = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !tamano) return;
    const nodo = ventana.current as unknown as HTMLElement | null;
    // En pantallas táctiles, que el navegador no amplíe ni desplace la página a la vez.
    if (nodo) nodo.style.touchAction = ampliado ? 'none' : 'pan-x pan-y';
    const rueda = (e: WheelEvent) => {
      const lado = Math.min(plano.lado, Math.max(ladoMinimo(plano), vista.lado * 1.0015 ** e.deltaY));
      // Con el mapa entero, alejar desplaza la pantalla como siempre.
      if (!nodo || lado === vista.lado) return;
      e.preventDefault();
      const caja = nodo.getBoundingClientRect();
      const p = { x: e.clientX - caja.left, y: e.clientY - caja.top };
      const fijo = metrosEn(vista, p, tamano);
      onVista(limitar({ lado, x: fijo.x - (p.x / tamano) * lado, y: fijo.y + (p.y / tamano) * lado }, plano));
    };
    nodo?.addEventListener('wheel', rueda, { passive: false });
    return () => nodo?.removeEventListener('wheel', rueda);
  });

  const mover = (e: GestureResponderEvent) => {
    const g = gesto.current;
    const ahora = leerDedos(e, origen.current);
    if (!g || !ahora || !tamano) return;
    // Al poner o quitar un dedo se sigue desde lo que se ve, sin saltos.
    if (ahora.dedos !== g.desde.dedos) {
      gesto.current = { vista: g.actual, actual: g.actual, desde: ahora, arrastra: true };
      return;
    }
    if (!g.arrastra && Math.hypot(ahora.x - g.desde.x, ahora.y - g.desde.y) < TOQUE) return;
    const zoom = g.desde.separacion && ahora.separacion ? g.desde.separacion / ahora.separacion : 1;
    const lado = Math.min(plano.lado, Math.max(ladoMinimo(plano), g.vista.lado * zoom));
    // El punto del plano que estaba bajo los dedos sigue bajo los dedos.
    const fijo = metrosEn(g.vista, g.desde, tamano);
    const actual = limitar({ lado, x: fijo.x - (ahora.x / tamano) * lado, y: fijo.y + (ahora.y / tamano) * lado }, plano);
    gesto.current = { ...g, actual, arrastra: true };
    setViva(actual);
    if (!dentro(actual, zonaDibujada(vista, plano))) onVista(actual);
  };

  const soltar = (toca: boolean) => {
    const g = gesto.current;
    gesto.current = null;
    setViva(null);
    if (!g) return;
    if (g.arrastra) onVista(g.actual);
    else if (toca && tamano) onToque?.(metrosEn(vista, g.desde, tamano));
  };

  // De la vista dibujada a la que se ve, con el centro como origen de la escala.
  const v = viva ?? vista;
  const escala = vista.lado / v.lado;
  const alCentro = ((escala - 1) * tamano) / 2;
  const transform = [{ translateX: ((vista.x - v.x) / v.lado) * tamano + alCentro }, { translateY: ((v.y - vista.y) / v.lado) * tamano + alCentro }, { scale: escala }];

  return (
    <View
      ref={ventana}
      style={StyleSheet.absoluteFill}
      // Con el mapa entero, un dedo toca o desplaza la pantalla como siempre; ampliado, mueve el mapa.
      onStartShouldSetResponderCapture={(e) => {
        const { touches, pageX, pageY, locationX, locationY } = e.nativeEvent;
        if (touches.length < 2) origen.current = { x: pageX - locationX, y: pageY - locationY };
        return ampliado || touches.length >= 2;
      }}
      onMoveShouldSetResponderCapture={(e) => e.nativeEvent.touches.length >= 2}
      onResponderGrant={(e) => {
        const desde = leerDedos(e, origen.current);
        gesto.current = desde ? { vista, actual: vista, desde, arrastra: desde.dedos > 1 } : null;
        return true; // En Android, que la pantalla no se desplace a la vez.
      }}
      onResponderMove={mover}
      onResponderRelease={() => soltar(true)}
      onResponderTerminationRequest={() => false}
      onResponderTerminate={() => soltar(false)}
    >
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { transform }]}>
        {children}
      </View>
      {onToque ? (
        <Pressable
          accessibilityLabel={etiqueta}
          style={StyleSheet.absoluteFill}
          onPress={(e) => {
            // En Android llega locationX/Y; en la web (demo) el clic trae offsetX/Y. Ampliado, el toque ya lo atiende `soltar`.
            if (ampliado || !tamano) return;
            const n = e.nativeEvent as { locationX?: number; locationY?: number; offsetX?: number; offsetY?: number };
            const x = Number.isFinite(n.locationX) ? n.locationX! : (n.offsetX ?? NaN);
            const y = Number.isFinite(n.locationY) ? n.locationY! : (n.offsetY ?? NaN);
            if (Number.isFinite(x) && Number.isFinite(y)) onToque(metrosEn(vista, { x, y }, tamano));
          }}
        />
      ) : (
        <View style={StyleSheet.absoluteFill} />
      )}
    </View>
  );
}

/** Solo con el mapa ampliado, dentro de él y abajo: siempre a la vista (Ivan, 23-12-2026). */
export function BotonVerTodo({ onPress }: { onPress: () => void }) {
  const { paleta } = useTema();
  return (
    <View pointerEvents="box-none" style={styles.abajo}>
      <Pressable accessibilityRole="button" accessibilityLabel="Ver todo el mapa" hitSlop={6} onPress={onPress} style={({ pressed }) => [styles.boton, { backgroundColor: paleta.cabecera, borderColor: paleta.cabeceraTexto, opacity: pressed ? 0.7 : 1 }]}>
        <Text style={[styles.palabra, { color: paleta.cabeceraTexto }]}>Ver todo</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  abajo: { position: 'absolute', left: 0, right: 0, bottom: espacio.s, alignItems: 'center' },
  boton: { height: 36, paddingHorizontal: espacio.m, borderRadius: radio.s, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  palabra: { fontSize: 14, fontWeight: 'bold' },
});
