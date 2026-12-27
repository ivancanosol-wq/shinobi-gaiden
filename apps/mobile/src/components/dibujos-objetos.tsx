import type { ReactNode } from 'react';
import Svg, { Circle, G, Path } from 'react-native-svg';

import type { CategoriaTienda } from '@/api/tipos';

/**
 * La skin de cada arma y herramienta (Ivan, 23-12-2026: «que cada herramienta tenga su skin», con las
 * formas de Naruto). La misma en la Tienda (`DibujoObjeto`) y en el mapa de combate (`Herramienta`).
 * Cada una busca la suya por su nombre; si no tiene, la de su categoría. Se dibujan en un cuadro de
 * 40 × 40 con la punta hacia arriba, para que el mapa las gire hacia donde van.
 */
const C = {
  tinta: '#23272C',
  acero: '#6E7A85',
  brillo: '#B9C4CD',
  filo: '#E3EAEF',
  oscuro: '#3D464F',
  venda: '#EDE6D6',
  cuero: '#7A5230',
  madera: '#A9713C',
  vetas: '#6E4520',
  papel: '#F4E8C4',
  rojo: '#B3271E',
  verde: '#5F7B47',
  verdeOscuro: '#3E5630',
  azul: '#2F4A6D',
  piedra: '#7C8B8A',
  caja: '#C99A5B',
};

/** Los colores del hilo metálico: muy fino, con brillo. */
export const HILO = { base: '#59646E', brillo: '#F3F7FA' };

/** Un trazo con su relleno y contorno de tinta. */
const f = (d: string, relleno: string, grosor = 1.3) => <Path key={d} d={d} fill={relleno} fillRule="evenodd" stroke={C.tinta} strokeWidth={grosor} strokeLinejoin="round" strokeLinecap="round" />;
/** Una cara sin contorno: brillos y sombras. */
const cara = (d: string, relleno: string) => <Path key={d} d={d} fill={relleno} />;
/** Solo línea. */
const l = (d: string, color: string, grosor = 1.3) => <Path key={d} d={d} fill="none" stroke={color} strokeWidth={grosor} strokeLinejoin="round" strokeLinecap="round" />;
const aro = (x: number, y: number, r: number, color: string, grosor: number) => [<Circle key={`t${x}-${y}`} cx={x} cy={y} r={r} fill="none" stroke={C.tinta} strokeWidth={grosor + 1.8} />, <Circle key={`a${x}-${y}`} cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={grosor} />];
const bola = (x: number, y: number, r: number, color: string) => <Circle key={`b${x}-${y}`} cx={x} cy={y} r={r} fill={color} stroke={C.tinta} strokeWidth={1.3} />;
const redondel = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
/** Mango vendado, de arriba abajo. */
const mango = (x: number, y: number, ancho: number, largo: number, color = C.venda) => [
  f(`M${x - ancho / 2} ${y}h${ancho}v${largo}h${-ancho}z`, color, 1.1),
  l(Array.from({ length: Math.max(1, Math.floor(largo / 3)) }, (_, i) => `M${x - ancho / 2} ${y + 3 * i + 2.6}l${ancho} -1.8`).join(''), C.tinta, 0.7),
];
const kunai = [f('M20 1L26.5 15L21.8 21.5H18.2L13.5 15Z', C.acero), cara('M20 2.8L14.6 15L18.6 20.8H20Z', C.brillo), ...mango(20, 21.5, 3.6, 9.5), ...aro(20, 34.6, 2.8, C.acero, 1.6)];
const aguja = (x: number, y: number, largo: number, giro: number) => (
  <G key={`${x}-${y}`} transform={`rotate(${giro} ${x} ${y})`}>
    {f(`M${x} ${y - largo / 2}l0.9 ${largo * 0.3}v${largo * 0.4}l-0.9 ${largo * 0.3}l-0.9 ${-largo * 0.3}v${-largo * 0.4}z`, C.filo, 0.8)}
  </G>
);
/** Un abrojo: cuatro púas, una hacia ti. */
const abrojo = (x: number, y: number, r: number, giro: number) => (
  <G key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${giro}) scale(${r / 10})`}>
    {f('M0 -10L2.6 -1.8L9.4 6L0 3.2L-9.4 6L-2.6 -1.8Z', C.acero, 13 / r)}
    {cara('M0 -8L0 2L-7.4 4.8L-1.8 -1.4Z', C.brillo)}
  </G>
);
/** El papel del sello, con su marco y el carácter de explosión. */
const sello = [
  f('M12 2H28V38H12Z', C.papel),
  l('M14.6 4.6H25.4V35.4H14.6Z', C.rojo, 1),
  l('M17 9H23M17 12H23M17 9V12M23 9V12M18.4 14.6V20M21.6 14.6V20M16.4 16H23.6M16 20H24M18.6 20L16.4 23.4M21.4 20L23.6 23.4M20 22V30.4M17 25.4L19 27M23 25.4L21 27M18 30L16.8 31.6M22 30L23.2 31.6', C.tinta, 1.2),
];
const espadaKunai = (x: number, giro: number) => (
  <G key={x} transform={`rotate(${giro} 20 20)`}>
    {f(`M${x} 1L${x + 5} 14Q${x + 5.6} 21 ${x + 2} 25H${x - 2}L${x - 4} 13Z`, C.acero)}
    {cara(`M${x} 3L${x - 3} 13L${x - 1.4} 24H${x}Z`, C.brillo)}
    {mango(x, 25, 3.4, 8, C.oscuro)}
    {aro(x, 35.6, 2, C.acero, 1.3)}
  </G>
);

const FORMAS = {
  kunai,
  // El Kunai Granada: la hoja sobre un cilindro cargado, con su mecha.
  granada: [f('M20 0L25 10L22.5 14H17.5L15 10Z', C.acero), cara('M20 1.6L16 10L18 13.4H20Z', C.brillo), f('M13.5 14H26.5V29H13.5Z', C.oscuro), cara('M14.4 18.4H25.6V24.4H14.4Z', C.rojo), cara('M15.4 15H17.4V28H15.4Z', C.brillo), ...mango(20, 29, 3.4, 5), ...aro(20, 36.4, 1.9, C.acero, 1.2), l('M26.5 16Q32 15 31 9', C.vetas, 1.3), cara('M31 4.6L32.4 7.8L35 8.6L32.4 9.8L31 12.6L29.8 9.8L27.4 8.6L29.8 7.8Z', '#F29A2E')],
  shuriken: [f(`M20 1L24.4 15.6L39 20L24.4 24.4L20 39L15.6 24.4L1 20L15.6 15.6Z${redondel(20, 20, 3)}`, C.acero), cara('M20 3.4V16.4L16.4 16.4ZM36.6 20H23.6V16.4ZM20 36.6V23.6L23.6 23.6ZM3.4 20H16.4V23.6Z', C.brillo)],
  fuma: [
    ...[0, 90, 180, 270].map((a) => (
      <G key={a} transform={`rotate(${a} 20 20)`}>
        {f('M16.4 16.4Q14 7 23.6 0Q22.4 8 25.4 15.4L22 18Z', C.acero)}
        {cara('M17.4 15.6Q16 8 22 2.6Q19.8 9 21 16.6Z', C.brillo)}
      </G>
    )),
    ...aro(20, 20, 3.8, C.oscuro, 2.4),
  ],
  chakram: [f(redondel(20, 20, 18) + redondel(20, 20, 11.5), C.brillo), l(redondel(20, 20, 14.4), C.acero, 1.6), f('M14.4 29.4Q20 32.6 25.6 29.4L28.4 35.8Q20 40 11.6 35.8Z', C.venda, 1.1), l('M16.4 31L14.8 36.8M20 31.8V38M23.6 31L25.2 36.8', C.tinta, 0.8)],
  boomerang: [f('M3 31Q6 5 20 4Q34 5 37 31Q33.6 34 30.6 31Q28 14 20 13Q12 14 9.4 31Q6.4 34 3 31Z', C.madera), l('M6.4 28Q9 9 20 8.2Q31 9 33.6 28', C.vetas, 0.9), l('M4.2 24.4L10.4 26M35.8 24.4L29.6 26', C.rojo, 1.8)],
  senbon: [aguja(12, 21, 34, -9), aguja(20, 19, 36, 0), aguja(28, 21, 34, 9)],
  senbonsDiminutas: [aguja(9, 14, 13, -14), aguja(20, 10, 13, 4), aguja(31, 15, 13, 12), aguja(14, 29, 13, 8), aguja(26, 30, 13, -8)],
  flecha: [l('M20 8V34', C.vetas, 2), f('M20 0L23.6 8.6L20 7L16.4 8.6Z', C.acero, 1), f('M20 28L24 31V38L20 35L16 38V31Z', C.venda, 1)],
  arco: [l('M27 3Q3 20 27 37', C.tinta, 4.6), l('M27 3Q3 20 27 37', C.madera, 2.8), l('M27 3V37', HILO.base, 0.9), l('M10 20H36', C.vetas, 1.8), f('M4 20L11 17V23Z', C.acero, 1), f('M31 20L34 17H39L36 20L39 23H34Z', C.venda, 0.9)],
  bo: [f('M18 1H22V39H18Z', C.madera), l('M19.4 6V34', C.vetas, 0.7), f('M17.4 1H22.6V5H17.4ZM17.4 35H22.6V39H17.4Z', C.acero, 1), ...mango(20, 16, 4.4, 8, C.rojo)],
  espadasKunai: [espadaKunai(20, -24), espadaKunai(20, 24)],
  hoz: [...mango(24, 12, 3.6, 26, C.madera), f('M26.4 13.6L21.6 13.6Q10 11 3 21Q5 4 20 4Q26 4.6 26.4 13.6Z', C.acero), cara('M4.4 17.6Q8 6.4 20 5.6Q24 6 25 9Q12 7 4.4 17.6Z', C.brillo)],
  kanabo: [f('M15.6 3Q20 0 24.4 3L26 24L22 27H18L14 24Z', C.oscuro), cara('M17 4L18.4 3.4L17.6 25.4L16 24Z', C.acero), l('M17.4 7.6h0M22.6 7.6h0M20 11h0M17 14.4h0M23 14.4h0M20 17.8h0M16.8 21h0M23.2 21h0', C.filo, 2.4), l('M15.4 6L12.6 5M24.6 6L27.4 5M14.8 12L12 11.4M25.2 12L28 11.4M14.4 18L11.6 18M25.6 18L28.4 18', C.tinta, 1.6), ...mango(20, 27, 3.8, 10), bola(20, 37.6, 1.9, C.acero)],
  katana: [f('M18.4 27Q17 12 22.6 0Q23.4 14 21.8 27Z', C.brillo), l('M20 26Q19.4 13 22 4', C.filo, 1), f('M15 26.6H25V28.8H15Z', '#C9A14A', 1), ...mango(20, 28.8, 3.6, 10, C.azul)],
  tanto: [f('M17.6 24V8Q18 4 22.4 2V24Z', C.brillo), l('M20.8 6V23', C.filo, 1), f('M15.4 24H24.6V26H15.4Z', C.oscuro, 1), ...mango(20, 26, 4, 11, C.cuero)],
  nudillera: [f('M20 0L23.6 9.6H16.4Z', C.acero), cara('M20 1.8L17.4 9H20Z', C.brillo), f(`M5 12Q5 9.6 8 9.6H32Q35 9.6 35 12V20Q35 23 32 23H8Q5 23 5 20Z${redondel(10.4, 16.3, 3)}${redondel(16.8, 16.3, 3)}${redondel(23.2, 16.3, 3)}${redondel(29.6, 16.3, 3)}`, C.acero), f('M10 23H30L27 31H13Z', C.oscuro), l('M13 27H27', C.venda, 1.6)],
  oishi: [f('M20 0Q28 10 27 20L24 27H16L13 20Q12 10 20 0Z', C.piedra), l('M16 9L20 12L24 9M14.6 15L20 18.4L25.4 15M15 21L20 24L25 21', C.oscuro, 1.2), bola(20, 6.6, 1.3, '#E8D9A0'), f('M13 20L8 24L14.4 25ZM27 20L32 24L25.6 25Z', C.piedra, 1), ...mango(20, 27, 4, 8, C.cuero), ...aro(20, 37, 1.6, C.acero, 1)],
  chakuraTo: [f('M10 24Q6 10 14 1Q15 12 15.4 24Z', C.brillo), f('M30 24Q34 10 26 1Q25 12 24.6 24Z', C.brillo), l('M12.6 22Q10.6 12 13 6M27.4 22Q29.4 12 27 6', '#7FB6DE', 1.2), f('M7 24H33V29H7Z', C.oscuro), ...mango(12.6, 29, 4, 9, C.azul), ...mango(27.4, 29, 4, 9, C.azul)],
  bombaHumo: [bola(20, 23, 14, '#5B5470'), cara('M10 19Q12 12.4 19 11.4Q13.6 15 12.4 21Z', '#8E86A6'), f('M8 20.6Q20 27 32 20.6V25.6Q20 32 8 25.6Z', C.venda, 1), l('M20 9Q21 3 27 4', C.vetas, 1.8), cara('M29 0.6L30.2 3L33 4L30.2 5.2L29 8L27.6 5.2L25 4L27.6 3Z', '#F29A2E')],
  botiquin: [f('M13 11V6H27V11', 'none', 2), f('M4 11H36V35H4Z', C.venda), cara('M5 27H35V34.2H5Z', '#D5CBB4'), cara('M17 15H23V20H28V26H23V31H17V26H12V20H17Z', C.rojo)],
  hilo: [f('M10 4H30V8.4H10ZM10 31.6H30V36H10Z', C.madera), f('M12.4 8.4H27.6V31.6H12.4Z', C.brillo), l('M12.6 11.6L27.4 10M12.6 14.6L27.4 13M12.6 17.6L27.4 16M12.6 20.6L27.4 19M12.6 23.6L27.4 22M12.6 26.6L27.4 25M12.6 29.6L27.4 28', HILO.base, 0.7), l('M27.4 28Q36 29 34 38', HILO.base, 0.9)],
  analgesicos: [f('M12 12H28Q31 14 31 18V34Q31 37 28 37H12Q9 37 9 34V18Q9 14 12 12Z', C.verde), f('M13 5H27V12H13Z', C.venda), cara('M10 19H30V30H10Z', C.papel), l('M20 28V21M20 25Q15.6 25 15 21.4Q19.4 21.6 20 25M20 24Q24.4 24 25 20.6Q20.6 20.6 20 24', C.verdeOscuro, 1.3)],
  trampas: [f('M4 12H36V35H4Z', C.caja), l('M4 19H36M4 27H36', C.vetas, 1), f('M7 12Q20 0 33 12', 'none', 1.8), ...aro(20, 23, 6.6, C.acero, 1.8), l('M14 23H26M20 17V29', HILO.base, 1), abrojo(20, 23, 3.6, 0)],
  manta: [f('M4 9Q12 4 20 8Q28 12 36 7L34 31Q27 37 20 33Q12 29 6 34Z', C.verde), cara('M9 13Q14 9 17 14Q15 20 10 18ZM22 14Q28 12 31 16Q28 21 23 19ZM12 24Q17 21 20 26Q17 30 12 28ZM25 25Q30 22 32 27Q28 31 25 29Z', C.verdeOscuro)],
  sello,
  tetsubishi: [abrojo(12, 13, 9, -12), abrojo(28, 17, 8, 24), abrojo(18, 30, 8.6, 70)],
  bandana: [f('M1 14L39 11V26L1 28Z', C.azul), f('M9 12.6L31 11.2V26L9 27.2Z', C.brillo), l('M24.6 20Q24 15 19.6 16Q16 17.6 17.6 21Q20 23 21.6 20.4Q21.6 18.4 20 19M24.6 20L28 22.6M17 21L13.6 23.4', C.tinta, 1.2), l('M11 14.6h0M29 13.4h0M11 25h0M29 24h0', C.tinta, 1.8)],
  bolsa: [f('M6 15Q6 11 10 11H30Q34 11 34 15V32Q34 36 30 36H10Q6 36 6 32Z', C.cuero), f('M6 14Q6 8 11 8H29Q34 8 34 14V20Q20 28 6 20Z', '#93663D'), bola(20, 22, 2.4, C.brillo)],
  escudo: [f('M20 1L35 7V20Q34 32 20 39Q6 32 5 20V7Z', C.acero), cara('M20 3L7 8.4V20Q8 30 20 36.6Z', C.brillo), l('M20 4V36M7 18H33', C.oscuro, 1.4), bola(20, 18, 3.6, C.oscuro)],
  marioneta: [f('M12 17H28L30 32H10Z', C.madera), bola(20, 9, 7, C.madera), l('M12 19L5 28M28 19L35 28M15 32L14 39M25 32L26 39', C.tinta, 3.4), l('M12 19L5 28M28 19L35 28M15 32L14 39M25 32L26 39', C.madera, 1.8), l('M17.4 8h0M22.6 8h0', C.tinta, 2.2), l('M17 12H23M18 12V15.4M22 12V15.4', C.tinta, 1), l('M20 18V31', C.vetas, 1)],
  ninken: [f('M8 14L10 3L17 8H23L30 3L32 14Q33 25 26 30L20 35L14 30Q7 25 8 14Z', '#B98A58'), cara('M14 21Q20 17 26 21Q26 28 20 33Q14 28 14 21Z', C.venda), l('M14.6 16h0M25.4 16h0', C.tinta, 2.8), cara('M17.6 22H22.4L20 25.4Z', C.tinta), f('M12 10.6L28 10.6V14L12 14Z', C.azul, 0.9)],
  porta: [f('M9 14H31V36Q20 40 9 36Z', C.cuero), l('M9 19H31', C.vetas, 1.2), ...[14, 20, 26].flatMap((x) => [...mango(x, 7, 2.6, 7), ...aro(x, 4.6, 1.5, C.acero, 1)]), l('M12 26H28', C.venda, 1.6)],
} satisfies Record<string, ReactNode>;
type Forma = keyof typeof FORMAS;

/**
 * Lo que mide cada una en el mapa, más o menos a proporción (Ivan, 23-12-2026: «un kunai cabe en la
 * mano del usuario»): 1 es la ficha de una persona.
 */
const MEDIDAS: Record<Forma, number> = {
  kunai: 0.42, granada: 0.44, shuriken: 0.3, fuma: 0.75, chakram: 0.4, boomerang: 0.45, senbon: 0.36, senbonsDiminutas: 0.22,
  flecha: 0.5, arco: 0.9, bo: 1.1, espadasKunai: 0.55, hoz: 0.6, kanabo: 0.95, katana: 0.85, tanto: 0.45, nudillera: 0.3, oishi: 0.8, chakuraTo: 0.4,
  bombaHumo: 0.2, botiquin: 0.4, hilo: 0.22, analgesicos: 0.2, trampas: 0.45, manta: 0.7, sello: 0.28, tetsubishi: 0.2, bandana: 0.35, bolsa: 0.4,
  escudo: 0.75, marioneta: 1, ninken: 0.7, porta: 0.35,
};

/**
 * Las que van por el aire o están clavadas, más grandes y con un resplandor claro detrás: a su proporción apenas se
 * veían en el móvil (Ivan, 27-12-2026).
 */
const RESALTE = 1.6;

// Con el nombre sin tildes y en minúsculas; el primero que encaja.
const POR_NOMBRE: [RegExp, Forma][] = [
  [/granada/, 'granada'],
  [/espadas? kunai/, 'espadasKunai'],
  [/nudillera/, 'nudillera'],
  [/porta/, 'porta'],
  [/kunai/, 'kunai'],
  [/fuma/, 'fuma'],
  [/shuriken/, 'shuriken'],
  [/chakram/, 'chakram'],
  [/boomerang/, 'boomerang'],
  [/senbons? diminut/, 'senbonsDiminutas'],
  [/senbon/, 'senbon'],
  [/arco/, 'arco'],
  [/flecha/, 'flecha'],
  [/^bo$/, 'bo'],
  [/^hoz/, 'hoz'],
  [/kanabo/, 'kanabo'],
  [/chakura to|koketsu/, 'chakuraTo'],
  [/oishi/, 'oishi'],
  [/katana/, 'katana'],
  [/tanto/, 'tanto'],
  [/humo/, 'bombaHumo'],
  [/botiquin/, 'botiquin'],
  [/hilo/, 'hilo'],
  [/analgesico/, 'analgesicos'],
  [/trampa/, 'trampas'],
  [/manta/, 'manta'],
  [/sellos? explosivo/, 'sello'],
  [/tetsubishi/, 'tetsubishi'],
  [/bandana/, 'bandana'],
  [/bolsa/, 'bolsa'],
  [/tate$/, 'escudo'],
  [/marioneta/, 'marioneta'],
  [/ninken/, 'ninken'],
];

const POR_CATEGORIA: Record<CategoriaTienda, Forma> = {
  arrojadizas: 'kunai',
  empunadas: 'katana',
  herramientas: 'bolsa',
};

const formaDe = (nombre: string): Forma | undefined => {
  const t = nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  return POR_NOMBRE.find(([r]) => r.test(t))?.[1];
};

/** En la Tienda: el objeto suelto. */
export function DibujoObjeto({ nombre, categoria, tamano = 40 }: { nombre: string; categoria: CategoriaTienda; tamano?: number }) {
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 40 40">
      {FORMAS[formaDe(nombre) ?? POR_CATEGORIA[categoria]]}
    </Svg>
  );
}

/**
 * Dentro del mapa: centrada en (x, y), a proporción de `persona` (lo que ocupa una ficha, en metros) y con la punta girada `giro` grados desde
 * arriba. `vuela`: la que va por el aire (del arco sale la flecha, y de los senbon, uno por proyectil).
 * Lo que no tiene dibujo (una técnica en una trampa) sale como el Kit de Trampas.
 */
export function Herramienta({ nombre, x, y, persona, giro = 0, sello: conSello, vuela, resalta }: { nombre: string; x: number; y: number; persona: number; giro?: number; sello?: boolean; vuela?: boolean; resalta?: boolean }) {
  const forma = formaDe(nombre) ?? 'trampas';
  const medida = MEDIDAS[vuela && forma === 'arco' ? 'flecha' : forma];
  const lado = persona * (resalta ? Math.min(1, medida * RESALTE) : medida);
  return (
    <G transform={`translate(${x} ${y}) rotate(${giro}) scale(${lado / 40}) translate(-20 -20)`}>
      {resalta ? [21, 17].map((radio) => <Circle key={radio} cx={20} cy={20} r={radio} fill={C.papel} fillOpacity={0.45} />) : null}
      {vuela && forma === 'arco' ? FORMAS.flecha : vuela && forma === 'senbon' ? aguja(20, 20, 38, 0) : FORMAS[forma]}
      {conSello && forma !== 'sello' ? <G transform="translate(17 22) rotate(24) scale(0.52)">{sello}</G> : null}
    </G>
  );
}
