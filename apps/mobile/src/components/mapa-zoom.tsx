import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';

import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/**
 * Zoom del mapa de combate (Ivan, 23-12-2026: «que sea fácil para el jugador poner y quitar el
 * zoom»): se pellizca (en el PC, la rueda del ratón), ampliado se arrastra con un dedo y «Ver
 * todo», siempre a la vista dentro del mapa, lo quita. Sin lupas. En el móvil, el mapa se toca para
 * abrirlo a pantalla completa y se amplía allí (Ivan, 24-12-2026): dentro de una ventana que se
 * desplaza, Android le quita el gesto.
 * Mientras se mueven los dedos solo se transforma lo ya dibujado; el mapa se vuelve a dibujar,
 * nítido, al soltar o al llegar al borde de lo que hay dibujado.
 */

/** Trozo del plano, en metros: su esquina noroeste («y» crece hacia el norte), su ancho y su alto. Todas las de un mapa tienen la misma proporción. */
export type Vista = { x: number; y: number; lado: number; alto: number };
type Pixel = { x: number; y: number };

/** Lo que se dibuja de más alrededor de lo que se ve, para arrastrar sin huecos. Poco: cada capa del mapa ocupa memoria. */
const DE_MAS = 1.25;
/** Menos de esto (píxeles) es un toque, no un arrastre. */
const TOQUE = 8;

/** Lo más cerca que se llega: 3 m de lado, sea como sea de grande el mapa (Ivan, 29-12-2026: cuerpo a cuerpo no se distinguían). */
const ladoMinimo = (plano: Vista) => Math.min(plano.lado, 3);

/** La vista, sin salirse del plano. */
export function limitar(v: Vista, plano: Vista): Vista {
  const lado = Math.min(plano.lado, Math.max(ladoMinimo(plano), v.lado));
  const alto = (lado * plano.alto) / plano.lado;
  return {
    lado,
    alto,
    x: Math.min(plano.x + plano.lado - lado, Math.max(plano.x, v.x)),
    y: Math.max(plano.y - plano.alto + alto, Math.min(plano.y, v.y)),
  };
}

/** Lo que se dibuja para esa vista: ella y un poco alrededor. */
export function zonaDibujada(vista: Vista, plano: Vista): Vista {
  const borde = (DE_MAS - 1) / 2;
  return limitar({ x: vista.x - vista.lado * borde, y: vista.y + vista.alto * borde, lado: vista.lado * DE_MAS, alto: vista.alto * DE_MAS }, plano);
}

const dentro = (v: Vista, zona: Vista) => {
  const e = 1e-6;
  return v.x >= zona.x - e && v.y <= zona.y + e && v.x + v.lado <= zona.x + zona.lado + e && v.y - v.alto >= zona.y - zona.alto - e;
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
export function VentanaMapa({ plano, vista, tamano, onVista, onToque, etiqueta, children }: { plano: Vista; vista: Vista; /** Ancho de la ventana en píxeles. */ tamano: number; onVista: (v: Vista) => void; onToque?: (p: { x: number; y: number }) => void; etiqueta?: string; children: ReactNode }) {
  /** Lo que se ve mientras los dedos se mueven. */
  const [viva, setViva] = useState<Vista | null>(null);
  /** Dónde empieza la ventana en la página: `locationX` solo es de fiar al apoyar el dedo. */
  const origen = useRef<Pixel>({ x: 0, y: 0 });
  const gesto = useRef<{ vista: Vista; actual: Vista; desde: Dedos; arrastra: boolean } | null>(null);

  // En el PC no hay pellizco: la rueda acerca y aleja lo que hay bajo el ratón.
  const ventana = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !tamano) return;
    const nodo = ventana.current as unknown as HTMLElement | null;
    // En pantallas táctiles, que el navegador no amplíe ni desplace la página a la vez.
    if (nodo) nodo.style.touchAction = 'none';
    const rueda = (e: WheelEvent) => {
      const lado = Math.min(plano.lado, Math.max(ladoMinimo(plano), vista.lado * 1.0015 ** e.deltaY));
      // Con el mapa entero, alejar desplaza la pantalla como siempre.
      if (!nodo || lado === vista.lado) return;
      e.preventDefault();
      const caja = nodo.getBoundingClientRect();
      const p = { x: e.clientX - caja.left, y: e.clientY - caja.top };
      const fijo = metrosEn(vista, p, tamano);
      onVista(limitar({ lado, alto: 0, x: fijo.x - (p.x / tamano) * lado, y: fijo.y + (p.y / tamano) * lado }, plano));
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
    const actual = limitar({ lado, alto: 0, x: fijo.x - (ahora.x / tamano) * lado, y: fijo.y + (ahora.y / tamano) * lado }, plano);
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
  const proporcion = plano.alto / plano.lado;
  const transform = [{ translateX: ((vista.x - v.x) / v.lado) * tamano + alCentro }, { translateY: ((v.y - vista.y) / v.lado) * tamano + alCentro * proporcion }, { scale: escala }];

  return (
    <View
      ref={ventana}
      style={StyleSheet.absoluteFill}
      accessibilityLabel={etiqueta}
      // Se queda con el gesto desde el primer dedo: en Android, el `Modal` se lo queda si nadie lo pide, y el segundo dedo ya no llega.
      onStartShouldSetResponderCapture={(e) => {
        const { touches, pageX, pageY, locationX, locationY } = e.nativeEvent;
        if (touches.length < 2) origen.current = { x: pageX - locationX, y: pageY - locationY };
        return true;
      }}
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
      <View style={StyleSheet.absoluteFill} />
    </View>
  );
}

/** Tablilla dentro del mapa, abajo: siempre a la vista (Ivan, 23-12-2026). */
export function BotonDelMapa({ titulo, etiqueta, onPress }: { titulo: string; etiqueta: string; onPress: () => void }) {
  const { paleta } = useTema();
  return (
    <View pointerEvents="box-none" style={styles.abajo}>
      <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} hitSlop={6} onPress={onPress} style={({ pressed }) => [styles.boton, { backgroundColor: paleta.cabecera, borderColor: paleta.cabeceraTexto, opacity: pressed ? 0.7 : 1 }]}>
        <Text style={[styles.palabra, { color: paleta.cabeceraTexto }]}>{titulo}</Text>
      </Pressable>
    </View>
  );
}

/** El mapa quieto del móvil, dentro de una ventana: un toque elige un punto (`onToque`) o hace lo que diga `onPress`. */
export function MapaQuieto({ vista, tamano, onToque, onPress, etiqueta, children }: { vista: Vista; tamano: number; onToque?: (p: { x: number; y: number }) => void; onPress: () => void; etiqueta: string; children: ReactNode }) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {children}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={etiqueta}
        style={StyleSheet.absoluteFill}
        onPress={(e) => {
          if (!onToque) return onPress();
          if (!tamano) return;
          // En Android llega locationX/Y; en la web (demo) el clic trae offsetX/Y.
          const n = e.nativeEvent as { locationX?: number; locationY?: number; offsetX?: number; offsetY?: number };
          const x = Number.isFinite(n.locationX) ? n.locationX! : (n.offsetX ?? NaN);
          const y = Number.isFinite(n.locationY) ? n.locationY! : (n.offsetY ?? NaN);
          if (Number.isFinite(x) && Number.isFinite(y)) onToque(metrosEn(vista, { x, y }, tamano));
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  abajo: { position: 'absolute', left: 0, right: 0, bottom: espacio.s, alignItems: 'center' },
  boton: { height: 36, paddingHorizontal: espacio.m, borderRadius: radio.s, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  palabra: { fontSize: 14, fontWeight: 'bold' },
});
