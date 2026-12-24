import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Polygon, Text as SvgText } from 'react-native-svg';

import type { MapaPanel } from '@/api/tipos';
import { MapaCombate } from '@/components/mapa-combate';
import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/**
 * Dibujos de «Normas del juego». El documento los pide con una línea
 * `<!-- dibujo: nombre -->`; un nombre desconocido no pinta nada.
 */
export function DibujoNormas({ nombre }: { nombre: string }) {
  switch (nombre) {
    case 'elementos':
      return <CicloElemental />;
    case 'taijutsu':
      return <CicloTaijutsu />;
    case 'rangos':
      return <EscaleraRangos />;
    case 'bingo':
      return <TramosBingo />;
    case 'mapa':
      return <MapaCombate mapa={MAPA_DE_EJEMPLO} atacantes={['Rival']} />;
    default:
      return null;
  }
}

// ---------------------------------------------------------------- Mapa

/** El de la sección «El mapa del combate»: es el mapa de verdad, con un poco de cada cosa. */
const MAPA_DE_EJEMPLO: MapaPanel = {
  sol: 'este',
  elementos: [
    { nombre: 'Árbol', tipo: 'obstaculo', x: -9, y: 8, radio: 1.6, altura: 6 },
    { nombre: 'Árbol', tipo: 'obstaculo', x: -6, y: 10, radio: 1.3, altura: 6 },
    { nombre: 'Roca', tipo: 'obstaculo', x: 9, y: -1, radio: 1.8, altura: 3 },
    { nombre: 'Estanque', tipo: 'agua', x: -8, y: -7, radio: 3.5 },
    { nombre: 'Llamas', tipo: 'suelo', x: 8, y: -8, radio: 2.5, aspecto: 'fuego', rival: true },
    { nombre: 'Muro de tierra', tipo: 'obstaculo', x: 0, y: 3, ancho: 5, largo: 1, altura: 3, aspecto: 'roca', resistencia: 40, rival: false },
  ],
  sombras: [
    { desde: { x: -9, y: 8 }, hasta: { x: -12.5, y: 8 }, ancho: 1.5 },
    { desde: { x: -6, y: 10 }, hasta: { x: -10, y: 10 }, ancho: 1.2 },
    { desde: { x: 9, y: -1 }, hasta: { x: 6.5, y: -1 }, ancho: 1.5 },
  ],
  posiciones: [
    { nombre: 'Tú', bando: 'pj', x: 0, y: -2 },
    { nombre: 'Aliado', bando: 'aliado', x: -5, y: 1 },
    { nombre: 'Rival', bando: 'rival', x: 6, y: 7, chapas: ['sangrado', 'lesion'] },
  ],
  trampas: [{ nombre: 'Trampa de Sello explosivo', objeto: 'Sello explosivo', x: 1, y: 10, radio: 1.5, tuya: true }],
  clavadas: [{ id: 1, nombre: 'Kunai', x: 3, y: -7 }],
  areas: [],
  tu: { x: 0, y: -2, salto: 2.25, porSegundo: 1.5, segundos: 3 },
};

// ---------------------------------------------------------------- Ciclos

interface Nodo {
  nombre: string;
  sub?: string;
  color: string;
}

/**
 * Nodos en círculo; cada uno apunta al siguiente con una flecha («gana a»).
 */
function Ciclo({ nodos, centro, pie }: { nodos: Nodo[]; centro: string; pie: string }) {
  const { paleta, texto } = useTema();
  const T = 300;
  const c = T / 2;
  const R = nodos.length === 3 ? 92 : 104;
  const r = nodos.length === 3 ? 44 : 36;
  const pos = nodos.map((_, k) => {
    const a = -Math.PI / 2 + (2 * Math.PI * k) / nodos.length;
    return { x: c + R * Math.cos(a), y: c + R * Math.sin(a) };
  });
  return (
    <View style={[styles.marco, { borderColor: paleta.borde, backgroundColor: paleta.fondo }]}>
      <Svg width="100%" height={T} viewBox={`0 0 ${T} ${T}`} accessibilityLabel={pie}>
        {pos.map((p, k) => {
          const q = pos[(k + 1) % pos.length];
          const dx = q.x - p.x;
          const dy = q.y - p.y;
          const d = Math.hypot(dx, dy);
          const ux = dx / d;
          const uy = dy / d;
          const x1 = p.x + ux * (r + 4);
          const y1 = p.y + uy * (r + 4);
          const x2 = q.x - ux * (r + 6);
          const y2 = q.y - uy * (r + 6);
          // Punta de flecha.
          const s = 10;
          const px = -uy;
          const py = ux;
          const punta = `${x2},${y2} ${x2 - ux * s + px * s * 0.55},${y2 - uy * s + py * s * 0.55} ${x2 - ux * s - px * s * 0.55},${y2 - uy * s - py * s * 0.55}`;
          return (
            <G key={`f${k}`}>
              <Line x1={x1} y1={y1} x2={x2 - ux * 6} y2={y2 - uy * 6} stroke={paleta.texto} strokeWidth={2.5} strokeLinecap="round" />
              <Polygon points={punta} fill={paleta.texto} />
            </G>
          );
        })}
        {pos.map((p, k) => (
          <G key={`n${k}`}>
            <Circle cx={p.x} cy={p.y} r={r} fill={nodos[k].color} stroke={paleta.texto} strokeWidth={2} />
            <SvgText
              x={p.x}
              y={nodos[k].sub ? p.y - 2 : p.y + 5}
              fill="#FFFFFF"
              fontSize={nodos[k].nombre.length > 7 ? 13 : 15}
              fontWeight="bold"
              textAnchor="middle"
              fontFamily="Inter, Roboto, Helvetica, Arial, sans-serif"
            >
              {nodos[k].nombre}
            </SvgText>
            {nodos[k].sub ? (
              <SvgText x={p.x} y={p.y + 14} fill="#FFFFFF" fontSize={11} textAnchor="middle"
              fontFamily="Inter, Roboto, Helvetica, Arial, sans-serif">
                {nodos[k].sub}
              </SvgText>
            ) : null}
          </G>
        ))}
        <SvgText x={c} y={c + 5} fill={paleta.textoSuave} fontSize={14} fontWeight="bold" textAnchor="middle"
              fontFamily="Inter, Roboto, Helvetica, Arial, sans-serif">
          {centro}
        </SvgText>
      </Svg>
      <Text style={[texto.suave, styles.pie]}>{pie}</Text>
    </View>
  );
}

function CicloElemental() {
  return (
    <Ciclo
      centro="gana a →"
      pie="Cada elemento gana al que señala su flecha. Un Kekkei Genkai gana a los elementos que lo forman, y un Kekkei Tōta a todos los básicos y a los Kekkei Genkai."
      nodos={[
        { nombre: 'Katon', sub: 'fuego', color: '#B83A2B' },
        { nombre: 'Fuuton', sub: 'viento', color: '#4E8F7A' },
        { nombre: 'Raiton', sub: 'rayo', color: '#C08A12' },
        { nombre: 'Doton', sub: 'tierra', color: '#7A5A32' },
        { nombre: 'Suiton', sub: 'agua', color: '#2D6297' },
      ]}
    />
  );
}

function CicloTaijutsu() {
  const { paleta } = useTema();
  return (
    <Ciclo
      centro="vence a →"
      pie="Como piedra, papel o tijera: cada golpe vence al que señala su flecha. Cómo se resuelve, en la lista de abajo."
      nodos={[
        { nombre: 'Golpe', sub: 'Rápido', color: paleta.acentoTinta },
        { nombre: 'Agarre', color: paleta.sello },
        { nombre: 'Golpe', sub: 'Fuerte', color: '#3E3A36' },
      ]}
    />
  );
}

// ---------------------------------------------------------------- Rangos

function Peldano({ nombre, nota, final, color }: { nombre: string; nota: string; final?: boolean; color: string }) {
  const { paleta } = useTema();
  return (
    <View style={[styles.peldano, { borderColor: color, backgroundColor: paleta.superficie }]}>
      <Text style={[styles.peldanoNombre, { color: paleta.texto }]}>{nombre}</Text>
      <Text style={[styles.peldanoNota, { color: final ? paleta.sello : paleta.textoSuave }]}>{nota}</Text>
    </View>
  );
}

function Flecha() {
  const { paleta } = useTema();
  return <Text style={[styles.flecha, { color: paleta.textoSuave }]}>↓</Text>;
}

function EscaleraRangos() {
  const { paleta, texto } = useTema();
  const a = paleta.acento;
  return (
    <View style={[styles.marco, { borderColor: paleta.borde, backgroundColor: paleta.fondo }]}>
      <View style={styles.escalera}>
        <Peldano nombre="Academia" nota="rango inicial" color={paleta.borde} />
        <Flecha />
        <Peldano nombre="Genin" nota="misión de academia" color={a} />
        <Flecha />
        <Peldano nombre="Chūnin" nota="examen · nivel 10+" color={a} />
        <View style={styles.bifurcacion}>
          <Text style={[styles.flecha, { color: paleta.textoSuave }]}>↙</Text>
          <Text style={[styles.flecha, { color: paleta.textoSuave }]}>↘</Text>
        </View>
        <View style={styles.columnas}>
          <View style={styles.columna}>
            <Peldano nombre="Tokubetsu Jōnin" nota="examen · nivel 15+ · rango final" final color={paleta.sello} />
          </View>
          <View style={styles.columna}>
            <Peldano nombre="Jōnin" nota="examen · nivel 15+" color={a} />
            <Flecha />
            <Peldano nombre="ANBU" nota="examen · nivel 15+" color={a} />
            <Flecha />
            <Peldano nombre="Sannin" nota="sin examen · nivel 17+ · puesto libre" color={a} />
          </View>
        </View>
        <Flecha />
        <Peldano nombre="Kage" nota="sin examen · desde Jōnin, ANBU o Sannin · nivel 17+" color={paleta.texto} />
      </View>
      <Text style={[texto.suave, styles.pie]}>Cada rango suma su mejora de cuerpo a las de los anteriores (tabla de abajo).</Text>
    </View>
  );
}

// ---------------------------------------------------------------- Bingo

const VERDE = '#2F7A3B';
const TRAMOS = [
  { desde: -100, hasta: -61, nombre: 'Amenaza mundial', nivel: 4 },
  { desde: -60, hasta: -31, nombre: 'Peligroso', nivel: 3 },
  { desde: -30, hasta: -11, nombre: 'Buscado', nivel: 2 },
  { desde: -10, hasta: -1, nombre: 'Sospechoso', nivel: 1 },
  { desde: 1, hasta: 10, nombre: 'Conocido', nivel: 1 },
  { desde: 11, hasta: 30, nombre: 'Reconocido', nivel: 2 },
  { desde: 31, hasta: 60, nombre: 'Famoso', nivel: 3 },
  { desde: 61, hasta: 100, nombre: 'Leyenda', nivel: 4 },
];
const ALCANCE = ['', 'tu aldea', 'tu país', 'varios países', 'todo el mundo'];

function TramosBingo() {
  const { paleta, texto } = useTema();
  const color = (t: (typeof TRAMOS)[number]) => (t.desde < 0 ? paleta.sello : VERDE);
  const opacidad = (n: number) => 0.3 + n * 0.175;
  const negativos = TRAMOS.filter((t) => t.desde < 0).reverse();
  const positivos = TRAMOS.filter((t) => t.desde > 0);
  return (
    <View style={[styles.marco, { borderColor: paleta.borde, backgroundColor: paleta.fondo }]}>
      <View style={[styles.barra, { borderColor: paleta.texto }]}>
        {TRAMOS.map((t) => (
          <View
            key={t.nombre}
            style={{ flex: t.hasta - t.desde + 1, backgroundColor: color(t), opacity: opacidad(t.nivel) }}
          />
        ))}
        <View style={[styles.cero, { backgroundColor: paleta.texto }]} />
      </View>
      <View style={styles.marcas}>
        {[-100, -60, -30, 0, 30, 60, 100].map((v) => (
          <Text
            key={v}
            style={[
              styles.marca,
              { color: paleta.textoSuave, left: `${(v + 100) / 2}%`, transform: [{ translateX: v === -100 ? 0 : v === 100 ? -30 : -15 }] },
            ]}
          >
            {v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0'}
          </Text>
        ))}
      </View>
      <Text style={[styles.centro, { color: paleta.texto }]}>0 = Desconocido</Text>
      <View style={styles.columnas}>
        {[negativos, positivos].map((lado, k) => (
          <View key={k} style={styles.columna}>
            <Text style={[styles.ladoTitulo, { color: k ? VERDE : paleta.sello }]}>{k ? 'Fama' : 'Infamia'}</Text>
            {lado.map((t) => (
              <View key={t.nombre} style={styles.leyenda}>
                <View style={[styles.muestra, { backgroundColor: color(t), opacity: opacidad(t.nivel) }]} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.leyendaNombre, { color: paleta.texto }]}>{t.nombre}</Text>
                  <Text style={[styles.leyendaNota, { color: paleta.textoSuave }]}>
                    {t.desde < 0 ? `−${-t.hasta} a −${-t.desde}` : `+${t.desde} a +${t.hasta}`} · {ALCANCE[t.nivel]}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ))}
      </View>
      <Text style={[texto.suave, styles.pie]}>Tu rango limita hasta dónde llega tu Bingo positivo (9.3).</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  marco: { borderWidth: 1, borderRadius: radio.m, padding: espacio.m, gap: espacio.s },
  pie: { textAlign: 'center', fontSize: 13, lineHeight: 18 },
  escalera: { alignItems: 'stretch', gap: 2 },
  peldano: { borderWidth: 2, borderRadius: radio.s, paddingVertical: 6, paddingHorizontal: 10, alignItems: 'center' },
  peldanoNombre: { fontSize: 15, fontWeight: '800', textAlign: 'center' },
  peldanoNota: { fontSize: 12, textAlign: 'center' },
  flecha: { textAlign: 'center', fontSize: 18, lineHeight: 20, fontWeight: '700' },
  bifurcacion: { flexDirection: 'row', justifyContent: 'space-around' },
  columnas: { flexDirection: 'row', gap: espacio.s, alignItems: 'flex-start' },
  columna: { flex: 1, gap: 2 },
  barra: { height: 18, flexDirection: 'row', borderRadius: radio.redondo, borderWidth: 1.5, overflow: 'hidden' },
  cero: { position: 'absolute', left: '50%', top: 0, bottom: 0, width: 3, marginLeft: -1.5 },
  marcas: { height: 14 },
  marca: { position: 'absolute', width: 30, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  centro: { textAlign: 'center', fontSize: 13, fontWeight: '700' },
  ladoTitulo: { fontSize: 13, fontWeight: '800', letterSpacing: 1, marginBottom: 2 },
  leyenda: { flexDirection: 'row', gap: 6, alignItems: 'center', marginBottom: 4 },
  muestra: { width: 14, height: 14, borderRadius: 3 },
  leyendaNombre: { fontSize: 13, fontWeight: '700' },
  leyendaNota: { fontSize: 11 },
});
