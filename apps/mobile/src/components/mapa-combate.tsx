import { Fragment, useState, type ReactNode } from 'react';
import { Modal, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Line, Path, Polygon, Polyline, Rect, Text as SvgText } from 'react-native-svg';

import { useEstadoPartida } from '@/api/consultas';
import type { MapaPanel } from '@/api/tipos';
import { entraEnLava, apoyoDe, conCupulas, derribable, encimaDe, esHilo, esSello, finalDeRuta, huecoEn, lineasDeCono, partesDeArma, recortarRuta, rutaEntre, type Ruta } from '@shinobi/motor';
import { MarcoDeRango, ROJO, sobresaleElMarco } from '@/components/adorno-rango';
import { Avatar } from '@/components/avatar';
import { Boton } from '@/components/boton';
import { BotonAtras } from '@/components/boton-atras';
import { Herramienta, HILO } from '@/components/dibujos-objetos';
import { Cascadas, conVida, CorrienteDeOla, DragonEnMapa, EspiralDeCupula, Letrero, LuzDe, movimientoDe, Noche, OlaGrandeEnMapa, Suelo, TandaDe, Terreno, type Movimiento } from '@/components/mapa-dibujos';
import { separarFichas } from '@/components/fichas-juntas';
import { useLadoDelMapa } from '@/components/junto-al-mapa';
import { AlasDeFicha, Efecto, EfectosDeCupula, EstadosDeFicha, Remolino } from '@/components/mapa-efectos';
import { COLOR_PUNO, DIBUJO, estiloTerreno, leyendaDeJutsus, nombreDelVelo, skinMapa } from '@/components/mapa-skin';
import { BotonDelMapa, limitar, MapaQuieto, VentanaMapa, zonaDibujada, type Vista } from '@/components/mapa-zoom';
import { useTema } from '@/components/tema';
import { adornoDe, SOMBRERO } from '@/rangos';
import { espacio, fuentes, radio } from '@/theme';

/**
 * Mapa del escenario en el panel de combate (decisión de Ivan, 20-12-2026): el plano en
 * metros que lleva el motor (posiciones.ts), con el norte arriba. Se ve el terreno con
 * números, las sombras del sol, dónde está cada uno (de los rivales, los que no se ocultan)
 * y tus trampas (y las de los rivales que ya se han visto), y lo que los jutsus dejan en el terreno. Los
 * colores están todos en `mapa-skin.ts` y los dibujos, en `mapa-dibujos.tsx`.
 */
const MARGEN = 3;
const PASO_REJILLA = 5;
/** Un jutsu enorme (100 m de aceite, una montaña) no aleja el mapa más de esto desde su centro. */
const MAX_JUTSU = 15;
/** Si alguien está a menos de esos metros de un elemento (de su borde). */
const cercaDe = (p: Punto, e: MapaPanel['elementos'][number]) => {
  const dx = Math.max(0, Math.abs(p.x - e.x) - (e.ancho ?? 2 * (e.radio ?? 0.5)) / 2);
  const dy = Math.max(0, Math.abs(p.y - e.y) - (e.largo ?? 2 * (e.radio ?? 0.5)) / 2);
  return Math.hypot(dx, dy) <= MAX_JUTSU;
};

/** Punto del plano, en metros (z: sobre el suelo). */
export type Punto = { x: number; y: number; z?: number };

/** Alcance del PJ este turno (metros) o 0 si no puede moverse. */
export const alcanceDe = (mapa: MapaPanel) => (mapa.tu && (!mapa.tu.motivo || mapa.tu.liberable) ? mapa.tu.porSegundo * mapa.tu.segundos : 0);

/**
 * La ruta hasta el punto tocado, con el mismo motor que el servidor (Ivan, 22-12-2026): los
 * obstáculos se trepan o se rodean y se puede quedar encima. Si no llega este turno, se corta
 * donde se acaban los metros (en el suelo, encima de algo o agarrado a una pared).
 */
export function rutaHasta(mapa: MapaPanel, p: Punto): { destino: Punto; ruta: Ruta; llega: boolean; apoyo: string | null } | null {
  const tu = mapa.tu;
  const r = alcanceDe(mapa);
  if (!tu || r <= 0) return null;
  // Un Gigante no trepa ni rodea árboles ni rocas: los destruye (Ivan, 23-12-2026).
  // Las cúpulas, desde fuera, se trepan o se rodean como lo demás.
  // Volando, por encima de agujeros, grietas y cráteres.
  const conTodo = conCupulas(tu.vuela ? mapa.elementos.filter((e) => !e.hondo) : mapa.elementos, tu, (e) => !!e.tuya);
  const terreno = tu.arrasa ? conTodo.filter((e) => !derribable(e)) : conTodo;
  const opciones = { salto: tu.salto ?? 0, vuela: !!tu.vuela };
  const entera = rutaEntre(terreno, tu, encimaDe(terreno, { x: p.x, y: p.y }), opciones);
  const llega = entera.metros <= r;
  const conApoyo = (destino: Punto, ruta: Ruta) => {
    const a = apoyoDe(terreno, destino);
    const hueco = (destino.z ?? 0) < -0.05 ? huecoEn(terreno, destino) : null;
    if (hueco) return { destino, ruta, llega, apoyo: `${-destino.z! >= hueco.hondo! - 0.06 ? 'En el fondo' : 'Agarrado a la pared'} de ${hueco.nombre}, a ${-destino.z!} m de profundidad` };
    return { destino, ruta, llega, apoyo: a ? `${a.encima ? 'Encima de' : 'Agarrado a'} ${a.elemento.nombre}, a ${destino.z} m de alto` : null };
  };
  // Al redondear la posición la ruta cambia unos centímetros: se busca la que cabe.
  for (let metros = Math.min(entera.metros, r), i = 0; i < 8 && metros > 0; metros -= 0.1, i++) {
    const destino = finalDeRuta(terreno, recortarRuta(entera, metros));
    const ruta = rutaEntre(terreno, tu, destino, opciones);
    if (ruta.metros <= r) return ruta.metros < 0.1 ? null : conApoyo(destino, ruta);
  }
  return null;
}

/** Si la ruta entra en lava, lo que se avisa antes de moverse (Ivan, 24-12-2026); volando no quema. */
export function avisoDeLava(mapa: MapaPanel, ruta: Ruta | undefined): string {
  const lavas = mapa.elementos.filter((e) => e.tipo === 'lava' || e.aspecto === 'lava');
  return ruta && !mapa.tu?.vuela && entraEnLava(lavas, ruta.puntos) ? ' Pasas por la lava: te quemas.' : '';
}

/** Un proyectil no acaba en el punto: sigue recto hasta su alcance. */
function finRecto(a: Punto, b: Punto, largo: number): Punto {
  const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: a.x + ((b.x - a.x) * largo) / l, y: a.y + ((b.y - a.y) * largo) / l };
}

/** El hilo metálico: muy fino, acero con su brillo (Ivan, 23-12-2026). */
function HiloMetalico({ desde, hasta, k }: { desde: Punto; hasta: Punto; k: number }) {
  const linea = { x1: desde.x, y1: -desde.y, x2: hasta.x, y2: -hasta.y, strokeLinecap: 'round' as const };
  return (
    <G>
      <Line {...linea} stroke={HILO.base} strokeWidth={k * 0.11} />
      <Line {...linea} stroke={HILO.brillo} strokeWidth={k * 0.05} />
    </G>
  );
}

/** Un arma con lo que lleve atado: «Kunai con Sello explosivo». */
function Arma({ nombre, ...sitio }: { nombre: string; x: number; y: number; persona: number; giro?: number; vuela?: boolean }) {
  const { arma, lleva } = partesDeArma(nombre);
  return <Herramienta nombre={arma} sello={lleva.some(esSello)} {...sitio} />;
}

/** A medio camino del primero que tiene delante (o de su alcance), con la punta hacia donde va: así no la tapa nadie. Quieta: solo su skin (Ivan, 23-12-2026). */
function EnElAire({ objeto, desde, hasta, k, persona, delante }: { objeto: string; desde: Punto; hasta: Punto; k: number; persona: number; delante: MapaPanel['posiciones'] }) {
  const largo = Math.hypot(hasta.x - desde.x, hasta.y - desde.y) || 1;
  const [ux, uy] = [(hasta.x - desde.x) / largo, (hasta.y - desde.y) / largo];
  const pasa = delante
    .filter((p) => Math.abs((p.x - desde.x) * uy - (p.y - desde.y) * ux) <= 1)
    .map((p) => (p.x - desde.x) * ux + (p.y - desde.y) * uy)
    .filter((d) => d > 0.5 && d <= largo);
  const va = pasa.length ? Math.min(...pasa) * 0.5 : largo * 0.45;
  const q = { x: desde.x + ux * va, y: desde.y + uy * va };
  return (
    <G>
      {partesDeArma(objeto).lleva.some(esHilo) ? <HiloMetalico desde={desde} hasta={q} k={k} /> : null}
      <Arma nombre={objeto} x={q.x} y={-q.y} persona={persona} giro={(Math.atan2(hasta.x - desde.x, hasta.y - desde.y) * 180) / Math.PI} vuela />
    </G>
  );
}

/** Tetsubishi repartidos por su zona, siempre igual: en espiral, sin salirse. */
function esparcidos(radio: number, persona: number): [number, number, number][] {
  const cuantos = Math.max(5, Math.min(24, Math.round((radio / (persona * 0.22)) ** 2)));
  return Array.from({ length: cuantos }, (_, i) => {
    const d = Math.max(0, radio - persona * 0.12) * Math.sqrt((i + 0.5) / cuantos);
    return [d * Math.cos(i * 2.4), d * Math.sin(i * 2.4), (i * 73) % 360];
  });
}

/** Un arma a los pies de alguien se dibuja a su lado, para que su ficha no la tape: primero a la derecha y luego a la izquierda. */
const A_LOS_LADOS = [-20, 15, 160, 195, 45, 135];
function aLaVista(clavadas: NonNullable<MapaPanel['clavadas']>, posiciones: MapaPanel['posiciones'], persona: number) {
  const juntas = new Map<string, number>();
  return clavadas.map((c) => {
    const quien = posiciones.find((p) => Math.hypot(p.x - c.x, p.y - c.y) < persona * 0.6);
    if (!quien) return { ...c, sitio: { x: c.x, y: c.y } };
    const i = juntas.get(quien.nombre) ?? 0;
    juntas.set(quien.nombre, i + 1);
    const a = (A_LOS_LADOS[i % A_LOS_LADOS.length]! * Math.PI) / 180;
    return { ...c, sitio: { x: quien.x + Math.cos(a) * persona * 0.75, y: quien.y + Math.sin(a) * persona * 0.75 } };
  });
}

/** De abajo arriba: cuevas, agua y suelos; después las sombras y, encima, lo que tiene altura. Las cúpulas, transparentes para ver a quien está dentro. */
/** El barro queda debajo de lo que le echen (Ivan, 24-12-2026): se dibuja antes que el agua, el hielo, la lava y lo demás. */
const BARRO = ['suelo'] as const;
const esBarro = (e: MapaPanel['elementos'][number]) => e.tipo === 'suelo' && e.aspecto === 'lodo';
const BAJO_EL_BARRO = ['cueva', 'arena'] as const;
const SOBRE_EL_BARRO = ['agua', 'hielo', 'lava', 'suelo', 'sombra'] as const;
const POR_DEBAJO = [...BAJO_EL_BARRO, ...SOBRE_EL_BARRO] as const;
/** El trozo helado de un río o de un lago: va por encima de las olas, que se mueven en su propia capa. */
const trozoHelado = (e: MapaPanel['elementos'][number]) => e.tipo === 'hielo' && !!e.contorno;
const EN_EL_SUELO = ['olas', 'cascada', 'lava', 'llamas', 'veneno', 'rayos'] as const;
const CLASES = [...EN_EL_SUELO, 'humo'] as const;
const POR_ENCIMA = ['obstaculo', 'cupula'] as const;

type Props = {
  mapa: MapaPanel;
  /** Apuntar una técnica: hasta dónde llega, el Radio de su área y si es un proyectil (sigue recto) y, si son varios, cuántos salen en cono. */
  tiro?: { alcance?: number; radio?: number; recta?: boolean; /** Metros a cada lado de su línea. */ ancho?: number; proyectiles?: number; /** Las armas que arroja. */ objetos?: string[] };
  /** Quién te ataca: una línea de cada uno hasta ti. */
  atacantes?: string[];
  destino?: Punto | null;
  ruta?: Ruta | null;
  onToque?: (p: Punto) => void;
};

/**
 * El mapa. En el ordenador se amplía ahí mismo. En el móvil (Ivan, 24-12-2026) está quieto dentro de
 * su ventana: al tocarlo se abre a pantalla completa, con zoom y un botón para volver. Si al tocarlo
 * se elige un punto (moverse, apuntar), se abre con «Ampliar», y dentro también se puede elegir.
 */
export function MapaCombate(props: Props) {
  const [abierto, setAbierto] = useState(false);
  const enElMovil = useLadoDelMapa(0) === null;
  return (
    <>
      <Plano {...props} onAmpliar={enElMovil ? () => setAbierto(true) : undefined} />
      {abierto && enElMovil ? <MapaEntero {...props} onVolver={() => setAbierto(false)} /> : null}
    </>
  );
}

function MapaEntero({ onVolver, ...props }: Props & { onVolver: () => void }) {
  const { paleta } = useTema();
  const margen = useSafeAreaInsets();
  return (
    <Modal visible animationType="fade" onRequestClose={onVolver}>
      <View style={[styles.pantalla, { backgroundColor: paleta.fondo, paddingTop: margen.top, paddingBottom: margen.bottom }]}>
        <View style={[styles.cabecera, { backgroundColor: paleta.cabecera }]}>
          <BotonAtras color={paleta.cabeceraTexto} onPress={onVolver} />
          <Text style={[styles.titulo, { color: paleta.cabeceraTexto }]}>Mapa del combate</Text>
        </View>
        <Plano {...props} entero />
        <View style={styles.volver}>
          <Boton titulo="Volver" onPress={onVolver} />
        </View>
      </View>
    </Modal>
  );
}

/** El plano dibujado. `entero`: ocupa todo el sitio que haya. `onAmpliar`: quieto, y abre el de pantalla completa. */
function Plano({ mapa, destino, ruta, atacantes, tiro, onToque, onAmpliar, entero }: Props & { onAmpliar?: () => void; entero?: boolean }) {
  /** Alto entre ancho de la ventana: cuadrada, salvo a pantalla completa. */
  const [proporcion, setProporcion] = useState(1);
  const [tamano, setTamano] = useState(0);
  /** El trozo del mapa que se ve; null, entero. */
  const [zoom, setZoom] = useState<Vista | null>(null);
  const { paleta, texto, renegado } = useTema();
  // Tu ficha en el mapa es tu avatar (Ivan, 20-12-2026).
  const avatarUrl = useEstadoPartida().data?.avatarUrl;
  // Límites: todo lo que hay en el plano, con un margen.
  const xs: number[] = [];
  const ys: number[] = [];
  for (const p of mapa.posiciones) {
    xs.push(p.x);
    ys.push(p.y);
  }
  for (const e of mapa.elementos) {
    // Un jutsu enorme que no tiene a nadie cerca (los muros del Tenrō Kekkai) no aleja el mapa.
    if (e.aspecto && !mapa.posiciones.some((p) => cercaDe(p, e))) continue;
    const tope = e.aspecto ? MAX_JUTSU : Infinity;
    const rx = Math.min(tope, e.ancho !== undefined ? e.ancho / 2 : (e.radio ?? 0.5));
    const ry = Math.min(tope, e.largo !== undefined ? e.largo / 2 : (e.radio ?? 0.5));
    xs.push(e.x - rx, e.x + rx);
    ys.push(e.y - ry, e.y + ry);
  }
  for (const t of mapa.trampas) {
    xs.push(t.x - t.radio, t.x + t.radio);
    ys.push(t.y - t.radio, t.y + t.radio);
    for (const p of t.hilo ? [t.hilo.desde, t.hilo.hasta] : []) {
      xs.push(p.x);
      ys.push(p.y);
    }
  }
  for (const c of mapa.clavadas ?? []) {
    xs.push(c.x);
    ys.push(c.y);
  }
  for (const a of mapa.areas ?? []) {
    xs.push(a.x - a.radio, a.x + a.radio);
    ys.push(a.y - a.radio, a.y + a.radio);
    for (const p of a.hasta ? [a.hasta] : (a.puntos ?? [])) {
      xs.push(p.x);
      ys.push(p.y);
    }
  }
  const alcance = tiro ? (tiro.alcance ?? 0) : alcanceDe(mapa);
  if (!tiro && onToque && mapa.tu && alcance > 0) {
    xs.push(mapa.tu.x - alcance, mapa.tu.x + alcance);
    ys.push(mapa.tu.y - alcance, mapa.tu.y + alcance);
  }
  for (const s of mapa.sombras) {
    xs.push(s.hasta.x);
    ys.push(s.hasta.y);
  }
  // Al apuntar, de cerca: hasta los que tiene a su alcance, o todo su alcance si no hay nadie; entero, a pantalla completa (Ivan, 27-12-2026).
  if (tiro?.alcance && mapa.tu && !entero) {
    const { x, y } = mapa.tu;
    const lejos = (p: Punto) => Math.hypot(p.x - x, p.y - y);
    const aTiro = mapa.posiciones.filter((p) => p.bando !== 'pj' && !p.fuera && lejos(p) <= alcance).map(lejos);
    const r = Math.max(aTiro.length ? Math.max(Math.min(5, alcance), ...aTiro) : alcance, destino ? lejos(destino) : 0);
    xs.splice(0, xs.length, x - r, x + r);
    ys.splice(0, ys.length, y - r, y + r);
  }
  if (!xs.length) xs.push(0);
  if (!ys.length) ys.push(0);
  let minX = Math.min(...xs) - MARGEN;
  let maxX = Math.max(...xs) + MARGEN;
  let minY = Math.min(...ys) - MARGEN;
  let maxY = Math.max(...ys) + MARGEN;
  // Con la proporción de la ventana, para no deformar las distancias: cabe todo y lo que sobra es más terreno.
  const cuadro = Math.max(maxX - minX, maxY - minY, 12);
  const lado = cuadro / Math.min(1, proporcion);
  const alto = lado * proporcion;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  minX = cx - lado / 2;
  maxX = cx + lado / 2;
  minY = cy - alto / 2;
  maxY = cy + alto / 2;
  // En el SVG la «y» crece hacia abajo: el norte (y del plano) va arriba.
  const Y = (y: number) => -y;
  // Lo que se ve y lo que se dibuja (con zoom, un poco más de lo que se ve).
  const plano: Vista = { x: minX, y: maxY, lado, alto };
  const vista = zoom ? limitar(zoom, plano) : plano;
  const zona = zonaDibujada(vista, plano);
  const tamanoZona = (zona.lado / vista.lado) * tamano;
  /** De metros a píxeles, dentro de lo dibujado. */
  const pxX = (x: number) => ((x - zona.x) / zona.lado) * tamanoZona;
  const pxY = (y: number) => ((zona.y - y) / zona.alto) * tamanoZona * proporcion;
  // Tamaño de trazos y letras, proporcional al plano; al ampliar crecen menos que el terreno, para separar a los que están juntos.
  const k = (lado / 40) * (vista.lado / lado) ** 0.75;
  /** Lo que ocupa la ficha de cada uno, en píxeles y en metros (la de todos, como la tuya): las herramientas van a proporción (Ivan, 23-12-2026). */
  const tamanoFicha = Math.max(26, Math.min(40, (tamano / vista.lado) * 2.6));
  const persona = (tamanoFicha / (tamano || 360)) * vista.lado;
  /** Lo que ocupa la de cada uno: un Akimichi con la Gordura metida en su cuerpo o un Gigante, más (Ivan, 26-12-2026). */
  const anchoDe = (p: MapaPanel['posiciones'][number]) => persona + (p.crece ?? 0);
  const enPx = (p: MapaPanel['posiciones'][number]) => tamanoFicha + ((p.crece ?? 0) / vista.lado) * tamano;
  /** Donde se dibuja cada uno: los pegados, uno al lado de otro para que no se tapen (Ivan, 29-12-2026). */
  const fichas = separarFichas(mapa.posiciones, persona);
  /** Tocar una ficha apartada es tocar donde está de verdad. */
  const alTocar =
    onToque &&
    ((p: Punto) => {
      const suya = fichas.find((q) => q.real && Math.hypot(q.x - p.x, q.y - p.y) <= anchoDe(q) / 2);
      onToque(suya?.real ?? p);
    });
  /** De dónde le viene o hacia dónde le va algo: su nombre se pone al otro lado, para no taparlo (Ivan, 27-12-2026). */
  const loQuePasa = (p: MapaPanel['posiciones'][number]): Punto | undefined =>
    p.bando === 'pj'
      ? (destino ?? mapa.posiciones.find((q) => atacantes?.includes(q.nombre)) ?? mapa.areas?.find((a) => a.hasta && a.rival))
      : tiro || atacantes?.includes(p.nombre) || mapa.areas?.some((a) => a.hasta)
        ? (mapa.tu ?? undefined)
        : undefined;
  /** Si tiene otra ficha pegada por arriba (1) o por abajo (-1). */
  const vecina = (p: MapaPanel['posiciones'][number], lado: 1 | -1): boolean => fichas.some((q) => q !== p && Math.abs(q.x - p.x) < persona && (q.y - p.y) * lado > 0 && (q.y - p.y) * lado < persona * 1.7);
  /** Su nombre, debajo: si otra ficha se lo taparía arriba o si por arriba le viene algo. */
  const debajo = (p: MapaPanel['posiciones'][number]): boolean => {
    const [arriba, abajo] = [vecina(p, 1), vecina(p, -1)];
    return arriba !== abajo ? arriba : (loQuePasa(p)?.y ?? -Infinity) > p.y + 0.5;
  };
  /** Fuera del marco de su rango; con otra ficha pegada en ese lado, sobre las puntas del marco, para no taparla. */
  const yDelNombre = (p: MapaPanel['posiciones'][number]): number => {
    const bajo = debajo(p);
    const r = (anchoDe(p) / 2) * (1 + (vecina(p, bajo ? -1 : 1) ? 0 : sobresaleElMarco(p.rango)));
    return bajo ? -p.y + r + k * 1.05 : -p.y - r - k * 0.15;
  };
  const rejilla: number[] = [];
  for (let v = Math.ceil(minX / PASO_REJILLA) * PASO_REJILLA; v <= maxX; v += PASO_REJILLA) rejilla.push(v);
  const rejillaY: number[] = [];
  for (let v = Math.ceil(minY / PASO_REJILLA) * PASO_REJILLA; v <= maxY; v += PASO_REJILLA) rejillaY.push(v);
  const skin = skinMapa(paleta);
  const g = k * 0.1; // grosor de línea de los dibujos
  /** Humo, niebla y auras con su sitio: se dibujan como lo demás de los jutsus. */
  const nubes = (mapa.areas ?? []).flatMap((a) => (a.aspecto && !a.burbuja && !a.hasta && !a.puntos ? [{ nombre: a.nombre, tipo: 'suelo' as const, x: a.x, y: a.y, radio: a.radio, aspecto: a.aspecto, rival: a.rival, clara: a.clara, contorno: a.contorno }] : []));
  /** Esfera y cárcel de agua (Ivan, 23-12-2026): como cúpulas, y siempre más grandes que la ficha de quien está dentro. */
  const burbujas = (mapa.areas ?? []).flatMap((a) => (a.burbuja ? [{ nombre: a.nombre, tipo: 'cupula' as const, x: a.x, y: a.y, radio: Math.max(a.radio, persona * 0.85), aspecto: a.aspecto, rival: a.rival }] : []));
  /** Niebla o humo en todo el campo (Ivan, 23-12-2026): cubre el mapa entero, por debajo de las fichas. */
  const velo = mapa.velo ? { nombre: 'Velo', tipo: 'suelo' as const, x: cx, y: cy, ancho: lado, largo: alto, aspecto: mapa.velo, clara: mapa.veloClaro } : null;
  // Tres láminas, y entre ellas lo que se mueve (Ivan, 23-12-2026): se desplaza la capa entera, sin volver a dibujar.
  const lamina = { pointerEvents: 'none' as const, style: StyleSheet.absoluteFill, viewBox: `${zona.x} ${Y(zona.y)} ${zona.lado} ${zona.alto}` };
  const capa = (clase: Movimiento, elementos: MapaPanel['elementos']) =>
    elementos.some((e) => movimientoDe(e) === clase) ? (
      <Efecto
        clase={clase}
        luz={<Svg {...lamina}><LuzDe elementos={elementos} clase={clase} /></Svg>}
        tanda={(i) => <Svg {...lamina}><TandaDe elementos={elementos} clase={clase} g={g} tanda={i} /></Svg>}
      />
    ) : null;
  const muros = conVida(mapa.elementos);
  const deJutsus = leyendaDeJutsus(mapa);
  const deTodo = nombreDelVelo(mapa);
  const queElige = tiro ? 'Toca hacia dónde lanzas' : 'Toca dónde quieres moverte';
  const ventana = (dibujo: ReactNode) =>
    onAmpliar ? (
      <MapaQuieto vista={vista} tamano={tamano} onToque={alTocar} onPress={onAmpliar} etiqueta={onToque ? queElige : 'Abrir el mapa a pantalla completa'}>
        {dibujo}
      </MapaQuieto>
    ) : (
      <VentanaMapa plano={plano} vista={vista} tamano={tamano} onVista={setZoom} onToque={alTocar} etiqueta={onToque ? queElige : undefined}>
        {dibujo}
      </VentanaMapa>
    );

  return (
    <View style={[styles.marco, entero && styles.entero, { borderColor: skin.marco, backgroundColor: skin.fondo }]}>
      <View
        style={entero ? styles.entero : styles.plano}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setTamano(width);
          if (entero && width && height) setProporcion(height / width);
        }}
      >
      {ventana(
      <View style={{ position: 'absolute', left: ((zona.x - vista.x) / vista.lado) * tamano, top: ((vista.y - zona.y) / vista.lado) * tamano, width: tamanoZona, height: tamanoZona * proporcion }}>
      <Svg {...lamina} accessibilityLabel="Mapa del combate">
        <Suelo lugar={mapa.lugar} suelo={mapa.suelo} x={minX} y={Y(maxY)} lado={lado} alto={alto} />
        <G opacity={skin.rejilla.opacidad}>
          {rejilla.map((v) => (
            <Line key={`x${v}`} x1={v} y1={Y(minY)} x2={v} y2={Y(maxY)} stroke={skin.rejilla.color} strokeWidth={k * 0.08} />
          ))}
          {rejillaY.map((v) => (
            <Line key={`y${v}`} x1={minX} y1={Y(v)} x2={maxX} y2={Y(v)} stroke={skin.rejilla.color} strokeWidth={k * 0.08} />
          ))}
        </G>
        <Terreno elementos={mapa.elementos} tipos={BAJO_EL_BARRO} g={g} />
        <Terreno elementos={mapa.elementos.filter(esBarro)} tipos={BARRO} g={g} />
        <Terreno elementos={mapa.elementos.filter((e) => !trozoHelado(e) && !esBarro(e))} tipos={SOBRE_EL_BARRO} g={g} />
        <Cascadas elementos={mapa.elementos} g={g} />
      </Svg>
      {EN_EL_SUELO.map((c) => <Fragment key={c}>{capa(c, mapa.elementos)}</Fragment>)}
      <Svg {...lamina}>
        <Terreno elementos={mapa.elementos.filter(trozoHelado)} tipos={POR_DEBAJO} g={g} />
        {mapa.sombras.map((s, i) => s.puntos ? (
          <Polygon key={`s${i}`} points={s.puntos.map((p) => `${p.x},${Y(p.y)}`).join(' ')} fill={skin.sombra.color} fillOpacity={skin.sombra.opacidad} />
        ) : (
          <Line
            key={`s${i}`}
            x1={s.desde.x}
            y1={Y(s.desde.y)}
            x2={s.hasta.x}
            y2={Y(s.hasta.y)}
            stroke={skin.sombra.color}
            strokeOpacity={skin.sombra.opacidad}
            strokeWidth={Math.max(s.ancho, 0.12) * 2} // `ancho` es a cada lado, como lo mide el motor
            strokeLinecap="round"
          />
        ))}
        <Terreno elementos={mapa.elementos} tipos={POR_ENCIMA} g={g} />
        <Terreno elementos={burbujas} tipos={POR_ENCIMA} g={g} />
      </Svg>
      {mapa.dragones ? (
        // A proporción de las fichas: el mediano, vez y media una persona.
        <Svg {...lamina}>{mapa.dragones.map((d) => <DragonEnMapa key={d.nombre} d={d} largo={persona * (d.clase === 'mediano' ? 1.5 : 0.9)} g={g} />)}</Svg>
      ) : null}
      {mapa.olas ? (
        <>
          <Svg {...lamina}>{mapa.olas.map((o, i) => <OlaGrandeEnMapa key={i} o={o} g={g} />)}</Svg>
          <Efecto clase="olas" luz={null} tanda={(i) => <Svg {...lamina}>{mapa.olas!.map((o, j) => <CorrienteDeOla key={j} o={o} g={g} tanda={i} />)}</Svg>} />
        </>
      ) : null}
      {tamano
        ? [...mapa.elementos.filter((e) => e.tipo === 'cupula'), ...burbujas].map((e) => {
            const r = e.radio ?? 0.5;
            const sitio = { x: pxX(e.x), y: pxY(e.y), radio: (r / zona.lado) * tamanoZona };
            return (
              <Fragment key={e.nombre}>
              <Remolino aspecto={e.aspecto} {...sitio}>
                <Svg width="100%" height="100%" viewBox={`${-r} ${-r} ${2 * r} ${2 * r}`}>
                  <EspiralDeCupula e={e} g={g} />
                </Svg>
              </Remolino>
              {e.aspecto && e.aspecto !== 'roca' ? <EfectosDeCupula aspecto={e.aspecto} {...sitio} /> : null}
              </Fragment>
            );
          })
        : null}
      {EN_EL_SUELO.map((c) => <Fragment key={c}>{capa(c, muros)}</Fragment>)}
      <Svg {...lamina}>
        <Terreno elementos={nubes} tipos={POR_DEBAJO} g={g} />
      </Svg>
      {capa('humo', mapa.elementos)}
      {CLASES.map((c) => <Fragment key={c}>{capa(c, nubes)}</Fragment>)}
      {velo ? (
        <>
          <Svg {...lamina}>
            <Rect x={minX} y={Y(maxY)} width={lado} height={alto} fill={estiloTerreno(velo).relleno} fillOpacity={estiloTerreno(velo).opacidad} />
          </Svg>
          {capa('humo', [velo])}
        </>
      ) : null}
      {mapa.noche ? <Svg {...lamina}><Noche {...mapa.noche} x={minX} y={Y(maxY)} lado={lado} alto={alto} /></Svg> : null}
      <Svg {...lamina}>
        {(mapa.areas ?? []).map((a, i) => a.hasta ? (
          // Un proyectil: su trayectoria (Ivan, 22-12-2026).
          <Line key={`a${i}`} x1={a.x} y1={Y(a.y)} x2={a.hasta.x} y2={Y(a.hasta.y)} stroke={skin.area(a.rival).color} strokeWidth={k * (a.objeto ? 0.12 : 0.25)} strokeOpacity={a.objeto ? 0.55 : 1} strokeLinecap="round" />
        ) : a.puntos ? (
          <Polygon
            key={`a${i}`}
            points={a.puntos.map((p) => `${p.x},${Y(p.y)}`).join(' ')}
            fill={a.sombra ? skin.kagemane.color : skin.area(a.rival).color}
            fillOpacity={a.sombra ? skin.kagemane.opacidad : skin.area(a.rival).opacidad}
            stroke={skin.area(a.rival).color}
            strokeWidth={k * 0.12}
            strokeLinejoin="round"
          />
        ) : a.aspecto ? null : (
          <Circle
            key={`a${i}`}
            cx={a.x}
            cy={Y(a.y)}
            r={a.radio}
            fill={skin.area(a.rival).color}
            fillOpacity={skin.area(a.rival).opacidad}
            stroke={skin.area(a.rival).color}
            strokeWidth={k * 0.12}
          />
        ))}
        {mapa.tu
          ? fichas
              .filter((p) => atacantes?.includes(p.nombre))
              .map((p, i) => (
                <Line
                  key={`f${p.nombre}${i}`}
                  x1={p.x}
                  y1={Y(p.y)}
                  x2={mapa.tu!.x}
                  y2={Y(mapa.tu!.y)}
                  stroke={skin.ataque}
                  strokeWidth={k * 0.2}
                  strokeDasharray={`${k * 0.7} ${k * 0.45}`}
                />
              ))
          : null}
        {/* El arma que va por el aire, con su hilo si es de los tuyos. */}
        {(mapa.areas ?? []).map((a, i) => (a.hasta && a.objeto ? <EnElAire key={`o${i}`} objeto={a.objeto} desde={a} hasta={a.hasta} k={k} persona={persona} delante={mapa.posiciones} /> : null))}
        {/* Hilo tendido de una trampa: salta al cruzarlo (Ivan, 22-12-2026). Las estacas dicen de quién es. */}
        {mapa.trampas.map((t, i) =>
          t.hilo ? (
            <G key={`h${i}`}>
              <HiloMetalico desde={t.hilo.desde} hasta={t.hilo.hasta} k={k} />
              {[t.hilo.desde, t.hilo.hasta].map((q, j) => (
                <Circle key={j} cx={q.x} cy={Y(q.y)} r={k * 0.16} fill={skin.trampa(t.tuya)} stroke={skin.bordeFicha} strokeWidth={k * 0.06} />
              ))}
            </G>
          ) : null,
        )}
        {mapa.trampas.map((t, i) => (
          <G key={`t${i}`}>
            <Circle cx={t.x} cy={Y(t.y)} r={t.radio} fill="none" stroke={skin.trampa(t.tuya)} strokeWidth={k * 0.15} strokeDasharray={`${k * 0.5} ${k * 0.35}`} />
            {/tetsubishi/i.test(t.objeto ?? t.nombre) ? (
              esparcidos(t.radio, persona).map(([dx, dy, giro], j) => <Herramienta key={j} nombre="Tetsubishi" x={t.x + dx} y={Y(t.y) + dy} persona={persona} giro={giro} />)
            ) : (
              <Herramienta nombre={partesDeArma(t.objeto ?? t.nombre).arma} x={t.x} y={Y(t.y)} persona={persona} giro={20} />
            )}
          </G>
        ))}
        {/* Armas clavadas donde acabaron, con su número (Ivan, 22-12-2026) y su skin. */}
        {aLaVista(mapa.clavadas ?? [], fichas, persona).map((c, i) => (
          <G key={`c${i}`}>
            {c.hilo ? <HiloMetalico desde={c.hilo} hasta={c.sitio} k={k} /> : null}
            {c.hilo && c.suelto ? <Circle cx={c.hilo.x} cy={Y(c.hilo.y)} r={k * 0.16} fill={HILO.base} stroke={skin.bordeFicha} strokeWidth={k * 0.06} /> : null}
            <Arma nombre={c.nombre} x={c.sitio.x} y={Y(c.sitio.y)} persona={persona} giro={205} />
            <Letrero x={c.sitio.x + persona * 0.2} y={Y(c.sitio.y) - persona * 0.1} tamano={k * 1.1} color={skin.letra}>
              {String(c.id)}
            </Letrero>
          </G>
        ))}
        {mapa.tu && alcance > 0 ? (
          <Circle
            cx={mapa.tu.x}
            cy={Y(mapa.tu.y)}
            r={alcance}
            fill={skin.alcance.color}
            fillOpacity={onToque ? skin.alcance.opacidadAlTocar : skin.alcance.opacidad}
            stroke={skin.alcance.color}
            strokeOpacity={skin.alcance.borde}
            strokeWidth={k * 0.12}
          />
        ) : null}
        {mapa.tu && destino ? (
          <G>
            {(ruta?.puntos
              ? [ruta.puntos]
              : tiro?.recta
                ? lineasDeCono(mapa.tu, destino, tiro.proyectiles ?? 1).map((q) => [mapa.tu!, finRecto(mapa.tu!, q, tiro.alcance ?? lado)])
                : [[mapa.tu, destino]]
            ).map((linea, i) => (
              <G key={`l${i}`}>
              {tiro?.ancho ? <Polyline points={linea.map((p) => `${p.x},${Y(p.y)}`).join(' ')} fill="none" stroke={skin.punteria.color} strokeOpacity={skin.punteria.opacidad} strokeWidth={tiro.ancho * 2} /> : null}
              <Polyline
                points={linea.map((p) => `${p.x},${Y(p.y)}`).join(' ')}
                fill="none"
                stroke={skin.destino}
                strokeWidth={k * 0.15}
                strokeDasharray={`${k * 0.4} ${k * 0.3}`}
              />
              </G>
            ))}
            {tiro?.recta && tiro.objetos?.length
              ? lineasDeCono(mapa.tu, destino, tiro.proyectiles ?? 1).map((q, i) => <EnElAire key={`v${i}`} objeto={tiro.objetos![i] ?? tiro.objetos![0]!} desde={mapa.tu!} hasta={finRecto(mapa.tu!, q, tiro.alcance ?? lado)} k={k} persona={persona} delante={mapa.posiciones} />)
              : null}
            {tiro?.radio ? <Circle cx={destino.x} cy={Y(destino.y)} r={tiro.radio} fill={skin.punteria.color} fillOpacity={skin.punteria.opacidad} stroke={skin.punteria.color} strokeWidth={k * 0.12} /> : null}
            <Circle cx={destino.x} cy={Y(destino.y)} r={k * 0.9} fill="none" stroke={skin.destino} strokeWidth={k * 0.2} />
          </G>
        ) : null}
        {/* Lo que aguanta aún cada muro de jutsu. */}
        {mapa.elementos.map((e, i) =>
          e.resistencia === undefined ? null : (
            <Letrero key={`r${i}`} x={e.x + (e.ancho ?? (e.radio ?? 0.5) * 2) / 2 + k * 0.3} y={Y(e.y) + k * 0.35} tamano={k} color={skin.letra}>
              {String(e.resistencia)}
            </Letrero>
          ),
        )}
        {/* Una ficha apartada, unida al punto donde está. */}
        {fichas.map((p, i) =>
          p.real ? (
            <G key={`j${i}`}>
              <Line x1={p.real.x} y1={Y(p.real.y)} x2={p.x} y2={Y(p.y)} stroke={skin.ficha[p.bando]} strokeWidth={persona * 0.07} />
              <Circle cx={p.real.x} cy={Y(p.real.y)} r={persona * 0.09} fill={skin.ficha[p.bando]} stroke={skin.bordeFicha} strokeWidth={persona * 0.03} />
            </G>
          ) : null,
        )}
        {/* El brazo agrandado del Bubun Baika, hasta donde llega (Ivan, 26-12-2026). */}
        {fichas.map((p, i) => (p.brazo ? <BrazoGigante key={`b${i}`} desde={{ x: p.x, y: Y(p.y) }} hasta={{ x: p.brazo.x, y: Y(p.brazo.y) }} ancho={persona * 0.42} manga={skin.ficha[p.bando]} borde={skin.bordeFicha} /> : null))}
        {fichas.map((p, i) => { const persona = anchoDe(p); return (
          <G key={`${p.nombre}${i}`} opacity={p.fuera ? 0.45 : p.sumergido ? 0.7 : 1}>
            {p.bando === 'pj' || p.clon ? null : (
              <G>
                <Circle cx={p.x + persona * 0.04} cy={Y(p.y) + persona * 0.08} r={persona / 2} fill={skin.sombra.color} fillOpacity={0.35} />
                <Circle cx={p.x} cy={Y(p.y)} r={persona * 0.46} fill={skin.ficha[p.bando]} stroke={skin.bordeFicha} strokeWidth={persona * 0.08} />
                {esDePaja(p.nombre) ? <CaraDePaja x={p.x} y={Y(p.y)} r={persona * 0.42} /> : <SvgText x={p.x} y={Y(p.y) + persona * (p.falso ? 0.32 : 0.19)} fontSize={persona * 0.54} fill={skin.bordeFicha} textAnchor="middle" fontWeight="bold">
                  {(p.falso ? p.nombre.replace(/^Clon( \d+)? de /, '') : p.nombre).charAt(0)}
                </SvgText>}
              </G>
            )}
          </G>
        ); })}
      </Svg>
      {tamano
        ? fichas.map((p, i) =>
            p.vuela ? <AlasDeFicha key={`${p.nombre}${i}`} nombre={p.bando === 'pj' ? 'Tú' : p.nombre} x={pxX(p.x)} y={pxY(p.y)} radio={enPx(p) / 2} fuera={p.fuera} /> : null,
          )
        : null}
      {tamano
        ? fichas
            .filter((p) => p.bando === 'pj' || p.clon || p.falso)
            .map((p) => {
              const t = enPx(p);
              return (
                <View
                  key={p.nombre}
                  pointerEvents="none"
                  style={{ position: 'absolute', left: pxX(p.x) - t / 2, top: pxY(p.y) - t / 2, opacity: p.fuera ? 0.45 : 1 }}
                >
                  {p.falso ? <View style={{ width: t, height: t }} /> : <Avatar url={avatarUrl} tamano={t} placa={false} aro={adornoDe(p.rango ?? null)?.metal[2]} />}
                  {p.clon || p.falso ? <OjosEnX tamano={t} tinta={skin.letra} borde={skin.bordeFicha} arriba={p.falso} /> : null}
                </View>
              );
            })
        : null}
      {/* El marco de su rango (Ivan, 27-12-2026); por dentro sigue el color de su bando. Un renegado no lleva el sombrero de su aldea. */}
      {tamano
        ? fichas.map((p, i) => {
            if (!p.rango) return null;
            const t = enPx(p);
            const mio = p.bando === 'pj' || p.clon;
            return (
              <View key={`${p.nombre}${i}`} pointerEvents="none" style={{ position: 'absolute', left: pxX(p.x) - t / 2, top: pxY(p.y) - t / 2, width: t, height: t, opacity: p.fuera ? 0.45 : p.sumergido ? 0.7 : 1 }}>
                <MarcoDeRango rango={p.rango} tamano={t} sombrero={mio && renegado ? null : ((p.aldea && SOMBRERO[p.aldea]) ?? ROJO)} />
              </View>
            );
          })
        : null}
      {/* Los nombres, encima de todas las fichas y de sus marcos: en un corro, los de al lado no los tapan. */}
      <Svg {...lamina}>
        {fichas.map((p, i) => (
          <G key={`n${i}`} opacity={p.fuera ? 0.45 : p.sumergido ? 0.7 : 1}>
            <Letrero x={p.x} y={yDelNombre(p)} tamano={k * 0.95} color={skin.letra} centrado>
              {`${p.bando === 'pj' ? 'Tú' : p.clon || p.falso ? p.nombre.replace(/ de .*/, '') : p.nombre.split(' ')[0]}${p.z ? ` (${p.z} m)` : ''}`}
            </Letrero>
          </G>
        ))}
      </Svg>
      {tamano
        ? fichas
            .filter((p) => (p.chapas ?? p.estados)?.length)
            .map((p, i) => {
              const pj = p.bando === 'pj';
              return <EstadosDeFicha key={`${p.nombre}${i}`} nombre={pj ? 'Tú' : p.nombre} estados={(p.chapas ?? p.estados)!} x={pxX(p.x)} y={pxY(p.y)} radio={enPx(p) / 2} />;
            })
        : null}
      </View>
      )}
      <Svg pointerEvents="none" style={styles.norte} viewBox="0 0 4 3">
        <Letrero x={2} y={1.8} tamano={1.2} color={skin.letra} centrado>
          N ↑
        </Letrero>
      </Svg>
      {onAmpliar ? <BotonDelMapa titulo="Ampliar" etiqueta="Ver el mapa a pantalla completa" onPress={onAmpliar} /> : null}
      {vista.lado < lado ? <BotonDelMapa titulo="Ver todo" etiqueta="Ver todo el mapa" onPress={() => setZoom(null)} /> : null}
      </View>
      <Text style={[texto.suave, styles.leyenda]}>
        {mapa.lugar ? `${mapa.lugar} · ` : ''}Cuadrícula de {PASO_REJILLA} m{mapa.noche ? ' · de noche' : mapa.sol ? ` · sol al ${mapa.sol}` : ''}
        {mapa.trampas.length ? ' · trampas en discontinua' : ''}
        {mapa.areas?.some((a) => !a.hasta && !a.aspecto) ? ' · áreas sombreadas' : ''}
        {onAmpliar ? '' : Platform.OS === 'web' && !entero ? ' · rueda del ratón para ampliar' : ' · pellizca para ampliar'}
        {deTodo ? ` · ${deTodo}` : ''}{deJutsus ? ` · jutsus: ${deJutsus}` : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  marco: { borderWidth: 1, borderRadius: radio.s, overflow: 'hidden' },
  plano: { aspectRatio: 1, overflow: 'hidden' },
  entero: { flex: 1, overflow: 'hidden' },
  pantalla: { flex: 1 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: espacio.m, paddingHorizontal: espacio.l, paddingVertical: espacio.m },
  titulo: { fontFamily: fuentes.titulo, fontSize: 20 },
  volver: { paddingHorizontal: espacio.l, paddingVertical: espacio.m },
  norte: { position: 'absolute', top: 0, right: 0, width: 36, height: 27 },
  leyenda: { paddingHorizontal: espacio.s, paddingVertical: 2, fontSize: 11 },
});

/** Los clones del jugador llevan su avatar con los ojos en X; los de un rival, solo si los distingue (Ivan, 24-12-2026). */
/** El muñeco de la lección y del examen de la academia (Ivan, 26-12-2026). */
const esDePaja = (nombre: string) => /mu[ñn]eco de paja/i.test(nombre);
/** Una extremidad agrandada: la manga y el puño, del cuerpo hasta donde alcanza. */
function BrazoGigante({ desde, hasta, ancho, manga, borde }: { desde: { x: number; y: number }; hasta: { x: number; y: number }; ancho: number; manga: string; borde: string }) {
  const linea = { x1: desde.x, y1: desde.y, x2: hasta.x, y2: hasta.y, strokeLinecap: 'round' as const };
  return (
    <G>
      <Line {...linea} stroke={borde} strokeWidth={ancho * 1.2} />
      <Line {...linea} stroke={manga} strokeWidth={ancho} />
      <Circle cx={hasta.x} cy={hasta.y} r={ancho * 0.75} fill={COLOR_PUNO} stroke={borde} strokeWidth={ancho * 0.12} />
    </G>
  );
}
/** Saco de paja atado con cuerda: ojos en cruz y boca cosida. */
function CaraDePaja({ x, y, r }: { x: number; y: number; r: number }) {
  const { claro, borde } = DIBUJO.paja;
  const cruz = (cx: number) => `M${cx - r * 0.16} ${y - r * 0.36}l${r * 0.32} ${r * 0.32}m0 ${-r * 0.32}l${-r * 0.32} ${r * 0.32}`;
  const puntas = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    return `M${x + r * 0.86 * Math.cos(a)} ${y + r * 0.86 * Math.sin(a)}L${x + r * 1.3 * Math.cos(a + 0.12)} ${y + r * 1.3 * Math.sin(a + 0.12)}`;
  }).join('');
  return (
    <G>
      <Path d={puntas} stroke={claro} strokeWidth={r * 0.13} strokeLinecap="round" />
      <Circle cx={x} cy={y} r={r * 0.96} fill={claro} stroke={borde} strokeWidth={r * 0.1} />
      <Path d={cruz(x - r * 0.36) + cruz(x + r * 0.36)} stroke={borde} strokeWidth={r * 0.13} strokeLinecap="round" />
      <Path d={`M${x - r * 0.42} ${y + r * 0.4}h${r * 0.84}M${x - r * 0.22} ${y + r * 0.27}v${r * 0.26}M${x} ${y + r * 0.27}v${r * 0.26}M${x + r * 0.22} ${y + r * 0.27}v${r * 0.26}`} stroke={borde} strokeWidth={r * 0.1} strokeLinecap="round" />
    </G>
  );
}

function OjosEnX({ tamano, tinta, borde, arriba }: { tamano: number; tinta: string; borde: string; arriba?: boolean }) {
  const equis = 'M29 33 L43 49 M43 33 L29 49 M57 33 L71 49 M71 33 L57 49';
  return (
    <Svg style={StyleSheet.absoluteFill} width={tamano} height={tamano} viewBox="0 0 100 100">
      {/* Sobre la inicial de un rival, más pequeños y encima de ella: se ve de quién es el clon. */}
      <G transform={arriba ? 'translate(10 -8) scale(0.8)' : undefined}>
        <Path d={equis} stroke={borde} strokeWidth={13} strokeLinecap="round" />
        <Path d={equis} stroke={tinta} strokeWidth={7} strokeLinecap="round" />
      </G>
    </Svg>
  );
}
