/**
 * Tema de la app: paletas, espaciados, radios y tipografía.
 *
 * Hay un tema común (azul y naranja, los colores del título) para el inicio, el
 * login y para quien aún no tiene aldea, y un tema por cada aldea jugable.
 * El tema activo lo da `useTema()` (components/tema.tsx). Las barras siguen
 * app.md (sección 4): Vida verde, Chakra azul, Bingo rojo, en todos los temas.
 *
 * `colores` (estático) es la paleta común: lo usan las pantallas que aún no
 * leen el tema activo. Como todos los temas son de papel claro con tinta
 * oscura, el texto se lee bien con cualquiera de ellos.
 */
import type { Aldea } from '@/api/tipos';

export interface Paleta {
  /** Papel del fondo de pantalla. */
  fondo: string;
  /** Tarjetas, campos y burbujas. */
  superficie: string;
  superficieAlta: string;
  borde: string;
  /** Tinta principal y tinta suave. */
  texto: string;
  textoSuave: string;
  /** Botón principal y detalles activos. */
  acento: string;
  acentoTexto: string;
  /** Cabecera de navegación (banda de tela con el símbolo). */
  cabecera: string;
  cabeceraTexto: string;
  /** Colores del arte de fondo (paisaje y motivos). */
  decor: string;
  decorSuave: string;
  /** Sello rojo de tinta (detalles y avisos suaves). */
  sello: string;
  /** Color del símbolo de la aldea sobre el papel. */
  simbolo: string;
  vida: string;
  chakra: string;
  bingo: string;
  barraFondo: string;
  error: string;
  bloqueado: string;
}

const barras = {
  vida: '#3C9A47',
  chakra: '#2F6FD6',
  bingo: '#C8363B',
  error: '#B3261E',
} as const;

export type IdTema = 'COMUN' | Aldea;

export const paletas: Record<IdTema, Paleta> = {
  // Los colores del título (Ivan, 23-12-2026): azul de chakra y naranja, con un amanecer de fondo.
  COMUN: {
    fondo: '#E6EFFA',
    superficie: '#F7FAFF',
    superficieAlta: '#D3E2F5',
    borde: '#93B1D8',
    texto: '#12233F',
    textoSuave: '#475C7D',
    acento: '#C2500F',
    acentoTexto: '#FFF8EF',
    cabecera: '#143567',
    cabeceraTexto: '#FFE9D2',
    decor: '#1D4E94',
    decorSuave: '#F39A4A',
    sello: '#C2500F',
    simbolo: '#1D4E94',
    barraFondo: '#CBDAEE',
    bloqueado: '#AEBACB',
    ...barras,
  },
  // Hojas y bosque: verdes con un toque de llama (Voluntad de Fuego).
  KONOHA: {
    fondo: '#ECEBD2',
    superficie: '#F7F5E5',
    superficieAlta: '#DFE4C6',
    borde: '#A8B887',
    texto: '#1C2416',
    textoSuave: '#56604A',
    acento: '#3B7636',
    acentoTexto: '#F8F6E7',
    cabecera: '#2E5A2B',
    cabeceraTexto: '#F1F0DA',
    decor: '#4F7F3A',
    decorSuave: '#C98B3A',
    sello: '#C2552B',
    simbolo: '#3B7636',
    barraFondo: '#D9DDBF',
    bloqueado: '#B5B9A2',
    ...barras,
  },
  // Niebla y mar: azules grisáceos y bruma.
  KIRI: {
    fondo: '#E2E9EC',
    superficie: '#F1F5F6',
    superficieAlta: '#D1DCE1',
    borde: '#9AAFBA',
    texto: '#132128',
    textoSuave: '#4D616B',
    acento: '#2C6A8A',
    acentoTexto: '#F2F7F9',
    cabecera: '#1D4558',
    cabeceraTexto: '#E6EFF2',
    decor: '#3F6B80',
    decorSuave: '#9DB5C1',
    sello: '#8E3B46',
    simbolo: '#2C6A8A',
    barraFondo: '#CCD7DC',
    bloqueado: '#AEB9BE',
    ...barras,
  },
  // Arena y adobe: ocres, terracota y sol del desierto.
  SUNA: {
    fondo: '#F1E0BF',
    superficie: '#F9EDD5',
    superficieAlta: '#EBD2A2',
    borde: '#C9A36A',
    texto: '#2B1D10',
    textoSuave: '#7A5C3A',
    acento: '#A0541A',
    acentoTexto: '#FFF5E4',
    cabecera: '#7E431B',
    cabeceraTexto: '#FBEBD0',
    decor: '#B87A36',
    decorSuave: '#E0B66E',
    sello: '#A63A22',
    simbolo: '#A0541A',
    barraFondo: '#E3CDA2',
    bloqueado: '#C3B08F',
    ...barras,
  },
  // Roca y montaña: piedra gris, tierra y cantera.
  IWA: {
    fondo: '#E4DFD7',
    superficie: '#F0ECE6',
    superficieAlta: '#D5CDC1',
    borde: '#A79A88',
    texto: '#231E19',
    textoSuave: '#615749',
    acento: '#74503A',
    acentoTexto: '#F7F1E8',
    cabecera: '#463A2F',
    cabeceraTexto: '#EEE7DC',
    decor: '#6B5D4C',
    decorSuave: '#A89B88',
    sello: '#9A3B2C',
    simbolo: '#74503A',
    barraFondo: '#D3CBBF',
    bloqueado: '#B3AA9D',
    ...barras,
  },
  // Nubes y tormenta: gris pizarra con el oro del rayo.
  KUMO: {
    fondo: '#E5E6EB',
    superficie: '#F3F3F7',
    superficieAlta: '#D5D7DF',
    borde: '#A1A5B5',
    texto: '#191B24',
    textoSuave: '#535767',
    acento: '#D6A11E',
    acentoTexto: '#191B24',
    cabecera: '#2B2F47',
    cabeceraTexto: '#F2E3B3',
    decor: '#4A5070',
    decorSuave: '#E0B53C',
    sello: '#B8332E',
    simbolo: '#3A4062',
    barraFondo: '#D2D4DC',
    bloqueado: '#B1B3BD',
    ...barras,
  },
};

/**
 * Temas de renegado: papel ceniza, tinta seca y rojo sangre. Cada aldea
 * conserva un rastro de su color en el paisaje y en el símbolo tachado.
 */
const ceniza = {
  fondo: '#DDDAD3',
  superficie: '#EBE8E2',
  superficieAlta: '#CDC9C0',
  borde: '#9A958A',
  texto: '#1A1917',
  textoSuave: '#595650',
  acento: '#7E1F1F',
  acentoTexto: '#F4EEE6',
  cabecera: '#1C1B1A',
  cabeceraTexto: '#DCD5C8',
  decorSuave: '#7A2A22',
  sello: '#8E1E1E',
  barraFondo: '#CAC6BD',
  bloqueado: '#AAA69C',
  ...barras,
} as const;

const rastro = (color: string, fondo: string, superficieAlta: string, cabecera: string): Paleta => ({
  ...ceniza,
  fondo,
  superficieAlta,
  barraFondo: superficieAlta,
  cabecera,
  decor: color,
  simbolo: color,
});

export const paletasRenegado: Record<Aldea, Paleta> = {
  KONOHA: rastro('#3F4D37', '#D7DACB', '#C6CBB8', '#1D2419'),
  KIRI: rastro('#34505E', '#D3DBDD', '#C0CBCF', '#16222A'),
  SUNA: rastro('#6E4A26', '#E0D5C3', '#D0C2AA', '#2A1D12'),
  IWA: rastro('#4E4438', '#D9D3CA', '#C8C0B4', '#221D18'),
  KUMO: rastro('#3A3F57', '#D6D7DE', '#C3C5CF', '#1B1D29'),
};

/** Colores del título del juego (components/titulo-juego.tsx): los mismos en cualquier tema. */
export const colorTitulo = {
  azul: ['#4FA3F2', '#1B5DB8', '#123C82'],
  naranja: ['#FFC04A', '#FA8518', '#DB4B0C'],
  tinta: '#0E2247',
  filo: '#FFFFFF',
  halo: '#FF9A3D',
} as const;

/** Paleta común. Para lo que cambia según la aldea, usa `useTema()`. */
export const colores = paletas.COMUN;

/** Fuentes: títulos con pincel (Shojumaru); el resto, la del sistema. */
export const fuentes = { titulo: 'Shojumaru_400Regular' } as const;

export const espacio = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
export const radio = { s: 4, m: 8, l: 14, redondo: 999 } as const;

/** Estilos de texto con la tinta de una paleta. */
export function estilosTexto(p: Paleta) {
  return {
    titulo: { fontSize: 28, fontFamily: fuentes.titulo, color: p.texto },
    subtitulo: { fontSize: 18, fontWeight: '700' as const, color: p.texto },
    cuerpo: { fontSize: 16, lineHeight: 23, color: p.texto },
    suave: { fontSize: 14, color: p.textoSuave },
  };
}

/** Estilos de texto del tema común (estáticos). */
export const texto = estilosTexto(colores);
