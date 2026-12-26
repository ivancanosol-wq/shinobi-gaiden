import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/**
 * El guía (idea de Ivan, 4-12-2026): Claude fuera de la partida, como un
 * shinobi de anime todo de negro, sin bandana y con el pelo blanco en punta, de puntas rojas. Camisa de
 * cuello alto con malla, sello de manos con chakra y una
 * aldea al atardecer de fondo. Sale en el tutorial, de narrador en Sesión y
 * Aprendizaje, de sensei en Normas y Ficha y de vendedor en la Tienda.
 * Personaje propio, no copia de ninguno del anime.
 */
export const NOMBRE_GUIA = 'Claude';

/** Colores del guía; cambiar de variante es cambiar este objeto. */
const GUIA = {
  // «Ceniza y sangre», elegido por Ivan (4-12-2026): serio, cejas cortas y rectas.
  pelo: '#E9E4DC',
  sombra: '#9C928A',
  brillo: '#FFFFFF',
  ojo: '#D2302A',
  chakra: '#FF5A4E',
  puntas: '#C4282A' as string | null,
  ceja: '#6E655E',
};

const PIEL = '#F2D4B4';
const LINEA = '#B88C6A';

function Ojo() {
  return (
    <>
      <Path d="M38.3 41.6 L47.2 40.6 Q46.7 44.8 43.1 45.2 Q39.4 45 38.3 41.6 Z" fill="#FBF7F1" />
      <Circle cx={43.3} cy={42.7} r={2.35} fill={GUIA.ojo} />
      <Circle cx={43.4} cy={42.9} r={1.1} fill="#0B0908" />
      <Circle cx={44.1} cy={41.9} r={0.6} fill="#fff" />
      <Path d="M37.6 41.5 L47.6 40.3" stroke="#0B0908" strokeWidth={1.6} strokeLinecap="round" />
      <Path d="M40.2 37.6 L46.3 38 L46.3 39.1 L40 38.7 Z" fill={GUIA.ceja} />
    </>
  );
}

function Brazo({ manga }: { manga: string }) {
  return (
    <>
      <Path d="M10 100 C16 91 30 88 41.5 88.5 L41.5 99 L14 100 Z" fill={manga} />
      <Path d="M34 88.6 L35.5 99 M37 88.4 L38.5 99" stroke="#CFC6B8" strokeWidth={1.6} />
    </>
  );
}

/**
 * Trajes del mismo personaje (idea de Ivan, 10-12-2026): Claude es siempre él.
 * - ninja: narrador de la partida (Sesión y Aprendizaje) y tutorial.
 * - sensei: chats off-rol de Normas y Ficha, con haori y un pergamino.
 * - vendedor: la Tienda, con sugegasa (sombrero de paja), chaqueta de tendero,
 *   farolillos y un ryo en la mano.
 */
export type TrajeGuia = 'ninja' | 'sensei' | 'vendedor';

const TRAJES: Record<TrajeGuia, { nombre: string; chaqueta: string | null; ribete: string; manga: string }> = {
  ninja: { nombre: 'narrador', chaqueta: null, ribete: '', manga: '#1F1B19' },
  sensei: { nombre: 'sensei', chaqueta: '#2C3550', ribete: '#EDE4D0', manga: '#2C3550' },
  vendedor: { nombre: 'vendedor', chaqueta: '#8A4A22', ribete: '#F1E3C2', manga: '#8A4A22' },
};

/** Haori o chaqueta abierta sobre la camisa (sensei y vendedor). */
function Chaqueta({ color, ribete, ancho }: { color: string; ribete: string; ancho: number }) {
  return (
    <>
      <Path d="M6 100 C9 82 25 72 40 69 L44 70 L37 100 Z" fill={color} />
      <Path d="M94 100 C91 82 75 72 60 69 L56 70 L63 100 Z" fill={color} />
      <Path d="M43 70 L36.5 100 M57 70 L63.5 100" stroke={ribete} strokeWidth={ancho} />
    </>
  );
}

/** Lo que lleva en las manos: sello de chakra, pergamino o una moneda. */
function Manos({ traje }: { traje: TrajeGuia }) {
  if (traje === 'sensei') {
    return (
      <G>
        <Rect x={37} y={86} width={26} height={9} fill="#EDE4D0" />
        <Rect x={34} y={84.5} width={4} height={12} rx={1.5} fill="#7A2A1F" />
        <Rect x={62} y={84.5} width={4} height={12} rx={1.5} fill="#7A2A1F" />
        <Path d="M43 88 L43 93 M48 88 L48 92 M53 88 L53 93" stroke="#2A2420" strokeWidth={1} strokeLinecap="round" />
        <Rect x={39} y={93} width={8} height={6} rx={2.5} fill="#EAC7A2" />
        <Rect x={53} y={93} width={8} height={6} rx={2.5} fill="#EAC7A2" />
      </G>
    );
  }
  if (traje === 'vendedor') {
    return (
      <G>
        <Ellipse cx={50} cy={86} rx={7} ry={9} fill="#E3B341" stroke="#9C7420" strokeWidth={1.2} />
        <Rect x={48} y={83.5} width={4} height={4} fill="#9C7420" />
        <Rect x={42} y={91} width={16} height={9} rx={4} fill="#EAC7A2" />
      </G>
    );
  }
  return (
    <>
      <Path
        d="M40 84 C38 89 41 94 45 96 M60 84 C62 89 59 94 55 96"
        stroke={GUIA.chakra}
        strokeWidth={1.1}
        fill="none"
        opacity={0.7}
        strokeLinecap="round"
      />
      <G transform="translate(12.5 24) scale(0.75)">
        <Rect x={41} y={85} width={18} height={13} rx={5} fill="#EAC7A2" />
        <Path
          d="M45 87 L45 74.5 Q45 72 47.3 72 Q49.6 72 49.6 74.5 L49.6 87 Z M50.4 87 L50.4 74.5 Q50.4 72 52.7 72 Q55 72 55 74.5 L55 87 Z"
          fill={PIEL}
        />
        <Path d="M47.3 74 L47.3 86 M52.7 74 L52.7 86 M50 73 L50 87 M43 90 L57 90" stroke={LINEA} strokeWidth={0.6} />
      </G>
    </>
  );
}

/** Quien da la lección de la academia (Ivan, 26-12-2026). */
export const NOMBRE_SENSEI = 'Claude sensei';
/** Con esto empiezan sus mensajes (servidor, leccion.ts). */
export const VOZ_SENSEI = `${NOMBRE_SENSEI}: `;

export function AvatarGuia({
  tamano = 56,
  traje = 'ninja',
  borde = '#141210',
}: {
  tamano?: number;
  traje?: TrajeGuia;
  /** Color del aro (el de la aldea en los chats; negro en el tutorial). */
  borde?: string;
}) {
  const t = TRAJES[traje];
  return (
    <View
      style={{
        width: tamano,
        height: tamano,
        borderRadius: tamano / 2,
        borderWidth: Math.max(2, Math.round(tamano / 20)),
        borderColor: borde,
        overflow: 'hidden',
        backgroundColor: '#2B1513',
      }}
      accessibilityLabel={`${NOMBRE_GUIA}, ${t.nombre}`}
    >
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id="guiaCielo" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#2B1513" />
            <Stop offset="0.55" stopColor="#7A2A1F" />
            <Stop offset="1" stopColor="#D9653A" />
          </LinearGradient>
          <LinearGradient id="guiaTraje" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#26211E" />
            <Stop offset="1" stopColor="#0A0908" />
          </LinearGradient>
          {/* Con sombrero no asoma el pelo de arriba */}
          <ClipPath id="guiaBajoSombrero">
            <Rect x={0} y={28} width={100} height={72} />
          </ClipPath>
          <ClipPath id="guiaCirculo">
            <Circle cx={50} cy={50} r={50} />
          </ClipPath>
        </Defs>
        <G clipPath="url(#guiaCirculo)">
          <Rect width={100} height={100} fill="url(#guiaCielo)" />
          <Circle cx={50} cy={62} r={30} fill="#F3C98B" opacity={0.55} />
          {/* Tejados de la aldea */}
          <Path
            d="M0 74 L6 70 L18 70 L24 74 L22 74 L22 100 L2 100 L2 74 Z M70 72 C76 69 84 66 88 64 C92 66 98 69 100 70 L100 100 L74 100 L74 72 Z M14 80 L20 76 L34 76 L40 80 L38 80 L38 100 L16 100 L16 80 Z M78 62 L88 57 L98 62 L96 62 L96 66 L80 66 L80 62 Z"
            fill="#1B110F"
          />
          {/* Hojas al viento */}
          <Path
            d="M14 30 q3 -3 6 0 q-3 3 -6 0 Z M84 44 q3 -3 6 0 q-3 3 -6 0 Z M24 52 q2.5 -2.5 5 0 q-2.5 2.5 -5 0 Z"
            fill="#E9B44C"
            opacity={0.85}
          />
          {traje === 'vendedor' ? (
            <>
              {/* Farolillos de la tienda */}
              <Path d="M12 6 L12 12 M88 8 L88 14" stroke="#1B110F" strokeWidth={1.2} />
              <Ellipse cx={12} cy={19} rx={5.5} ry={7.5} fill="#C4282A" />
              <Ellipse cx={88} cy={21} rx={5.5} ry={7.5} fill="#C4282A" />
              <Path d="M8 15 L16 15 M8 23 L16 23 M84 17 L92 17 M84 25 L92 25" stroke="#7A1A18" strokeWidth={0.8} />
            </>
          ) : null}
          <G clipPath={traje === 'vendedor' ? 'url(#guiaBajoSombrero)' : undefined}>
          {/* Pelo de atrás */}
          <Path
            d="M32 50 L15 44 L27 38 L9 26 L29 27 L20 8 L38 20 L45 0 L53 18 L66 3 L65 21 L85 10 L73 29 L93 29 L73 39 L85 47 L68 50 Z"
            fill={GUIA.sombra}
          />
          {GUIA.puntas ? (
            <Path
              d="M45 0 L42 8 L48 7 Z M66 3 L61 10 L66 11 Z M20 8 L24 15 L28 12 Z M85 10 L78 15 L81 18 Z M9 26 L16 29 L15 25 Z M93 29 L86 30 L88 33 Z"
              fill={GUIA.puntas}
            />
          ) : null}
          </G>
          {/* Camisa negra de cuello alto y malla */}
          <Path d="M6 100 C9 82 25 72 40 69 L60 69 C75 72 91 82 94 100 Z" fill="url(#guiaTraje)" />
          <Path d="M42 70 L50 82 L58 70 Z" fill="#45403C" />
          <Path
            d="M43 72 L52 81 M45 70 L55 79 M48 70 L57 75 M57 72 L48 81 M55 70 L45 79 M52 70 L43 75"
            stroke="#1C1917"
            strokeWidth={0.6}
          />
          <Path d="M44 57 L56 57 L57 66 L43 66 Z" fill="#D8B594" />
          <Path d="M39.5 62 C44 60 56 60 60.5 62 L62 70 C56 68 44 68 38 70 Z" fill="#141110" />
          {t.chaqueta ? <Chaqueta color={t.chaqueta} ribete={t.ribete} ancho={traje === 'vendedor' ? 4 : 2.5} /> : null}
          {/* Cara */}
          <Ellipse cx={35.6} cy={42.5} rx={2.2} ry={3.6} fill="#EBC9A6" />
          <Ellipse cx={64.4} cy={42.5} rx={2.2} ry={3.6} fill="#EBC9A6" />
          <Path d="M36 36 C36 50 42 58 50 61 C58 58 64 50 64 36 C64 26 36 26 36 36 Z" fill={PIEL} />
          <Path d="M36 36 C38 31 62 31 64 36 L64 39 C58 36.5 42 36.5 36 39 Z" fill="#000" opacity={0.13} />
          <Ojo />
          <G transform="translate(100 0) scale(-1 1)">
            <Ojo />
          </G>
          <Path d="M50.2 45.5 L51.2 48.8 L49.6 49.1" stroke={LINEA} strokeWidth={0.8} fill="none" strokeLinecap="round" />
          {traje === 'vendedor' ? (
            // El tendero sonríe un poco.
            <Path d="M46.8 53 Q50 55.6 53.2 53" stroke="#4A2C22" strokeWidth={1} fill="none" strokeLinecap="round" />
          ) : (
            <Path d="M47 53.6 L53 53.4" stroke="#4A2C22" strokeWidth={1} fill="none" strokeLinecap="round" />
          )}
          <G clipPath={traje === 'vendedor' ? 'url(#guiaBajoSombrero)' : undefined}>
          {/* Flequillo y mechones */}
          <Path
            d="M33.5 44 L31 29 C34 22 42 18 50 18 C58 18 66 22 69 29 L66.5 44 L63 34.5 L60 41.5 L56.5 31.5 L52.5 39.5 L47.5 30.5 L44 39 L40 32.5 L37 41.5 Z"
            fill={GUIA.pelo}
          />
          <Path
            d="M36.5 34 L33 58 L39.5 42 Z M63.5 34 L67 58 L60.5 42 Z M33 29 L21 33 L31 37 Z M67 29 L80 34 L68 37 Z M44 19 L36 10 L49 18 Z M56 19 L63 9 L52 18 Z"
            fill={GUIA.pelo}
          />
          <Path
            d="M38 23 L44 30 M50 19 L51 28 M60 21 L58 29 M35 38 L34.4 50"
            stroke={GUIA.brillo}
            strokeWidth={1.1}
            strokeLinecap="round"
            opacity={0.9}
          />
          </G>
          {traje === 'vendedor' ? (
            <G>
              {/* Sugegasa: sombrero cónico de paja del tendero */}
              <Path d="M8 32 L50 4 L92 32 Z" fill="#D4AE62" />
              <Path d="M50 4 L92 32 L70 32 Z" fill="#B48C40" opacity={0.55} />
              <Path
                d="M50 4 L22 32 M50 4 L36 32 M50 4 L50 33 M50 4 L64 32 M50 4 L78 32 M29 18 L71 18 M19 25 L81 25"
                stroke="#8E6A2A"
                strokeWidth={0.7}
                opacity={0.8}
              />
              <Ellipse cx={50} cy={32.5} rx={45} ry={4.5} fill="#C9A255" stroke="#8E6A2A" strokeWidth={0.8} />
              <Circle cx={50} cy={4.5} r={2} fill="#8E6A2A" />
            </G>
          ) : null}
          {/* Brazos y sello de manos con chakra */}
          <Brazo manga={t.manga} />
          <G transform="translate(100 0) scale(-1 1)">
            <Brazo manga={t.manga} />
          </G>
          <Manos traje={traje} />
        </G>
      </Svg>
    </View>
  );
}
