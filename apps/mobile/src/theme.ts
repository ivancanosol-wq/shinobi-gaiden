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
  /** El acento cuando va como texto o icono sobre papel (en Kumo el dorado no se leería). */
  acentoTinta: string;
  /** Cabecera de navegación (banda de tela con el símbolo). */
  cabecera: string;
  cabeceraTexto: string;
  /** Color de la aldea para dibujos pequeños (el paisaje tiene los suyos: `escenas`). */
  decor: string;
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
    textoSuave: '#314463',
    acento: '#C2500F',
    acentoTinta: '#98390A',
    acentoTexto: '#FFF8EF',
    cabecera: '#143567',
    cabeceraTexto: '#FFE9D2',
    decor: '#1D4E94',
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
    textoSuave: '#3E4734',
    acento: '#3B7636',
    acentoTinta: '#2A5C27',
    acentoTexto: '#F8F6E7',
    cabecera: '#2E5A2B',
    cabeceraTexto: '#F1F0DA',
    decor: '#4F7F3A',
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
    textoSuave: '#35464F',
    acento: '#2C6A8A',
    acentoTinta: '#1F546F',
    acentoTexto: '#F2F7F9',
    cabecera: '#1D4558',
    cabeceraTexto: '#E6EFF2',
    decor: '#3F6B80',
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
    textoSuave: '#594228',
    acento: '#A0541A',
    acentoTinta: '#83400F',
    acentoTexto: '#FFF5E4',
    cabecera: '#7E431B',
    cabeceraTexto: '#FBEBD0',
    decor: '#B87A36',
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
    textoSuave: '#473F35',
    acento: '#74503A',
    acentoTinta: '#5F3F2C',
    acentoTexto: '#F7F1E8',
    cabecera: '#463A2F',
    cabeceraTexto: '#EEE7DC',
    decor: '#6B5D4C',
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
    textoSuave: '#3B3E4B',
    acento: '#D6A11E',
    acentoTinta: '#6E4D05',
    acentoTexto: '#191B24',
    cabecera: '#2B2F47',
    cabeceraTexto: '#F2E3B3',
    decor: '#4A5070',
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
  textoSuave: '#3A3834',
  acento: '#7E1F1F',
  acentoTinta: '#7E1F1F',
  acentoTexto: '#F4EEE6',
  cabecera: '#1C1B1A',
  cabeceraTexto: '#DCD5C8',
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

/** Colores de un paisaje (aldeas/escenas.tsx): el cielo de arriba abajo, el sol o la luna y los planos, del más lejano al primero. */
export interface ColoresEscena {
  cielo: readonly [string, string, string];
  astro: string;
  nube: string;
  plano1: string;
  plano2: string;
  plano3: string;
  plano4: string;
  frente: string;
  /** Tejados, torii y demás toques de color. */
  detalle: string;
  /** Muros claros, nieve y luces. */
  luz: string;
}

export const escenas: Record<IdTema, ColoresEscena> = {
  COMUN: {
    cielo: ['#4E93DC', '#A9D2F2', '#FFD39A'],
    astro: '#FF9440', nube: '#FFF6EA',
    plano1: '#8FB0DB', plano2: '#5F8CC9', plano3: '#3D6DB0', plano4: '#285390', frente: '#173766',
    detalle: '#E2591B', luz: '#FFF8EE',
  },
  KONOHA: {
    cielo: ['#7CC3D8', '#CDE8C8', '#FCE7A6'],
    astro: '#FFB648', nube: '#FFFBE9',
    plano1: '#A9CDA0', plano2: '#D3AE7C', plano3: '#6FA553', plano4: '#417F3D', frente: '#234F2B',
    detalle: '#CF4B2C', luz: '#FBEBC8',
  },
  KIRI: {
    cielo: ['#6FA3BF', '#B5D5DE', '#EAF0E6'],
    astro: '#FFFDF0', nube: '#F6FBFB',
    plano1: '#A3C3CE', plano2: '#74A0B1', plano3: '#4A7E95', plano4: '#2C6480', frente: '#16394C',
    detalle: '#C9463F', luz: '#FFE9B0',
  },
  SUNA: {
    cielo: ['#F29A4B', '#FBC878', '#FFE9B8'],
    astro: '#FFF3CB', nube: '#FFF1D2',
    plano1: '#E5A262', plano2: '#CB7B42', plano3: '#EDB566', plano4: '#C97F39', frente: '#8A4A20',
    detalle: '#D99A5B', luz: '#FBE0B0',
  },
  IWA: {
    cielo: ['#8FA9B8', '#E3CFBB', '#F8DDB4'],
    astro: '#F3835A', nube: '#FFF5E8',
    plano1: '#C3A894', plano2: '#A07A5F', plano3: '#8A6147', plano4: '#6A4836', frente: '#432C22',
    detalle: '#B2432E', luz: '#FBE6C8',
  },
  KUMO: {
    cielo: ['#5A62A8', '#A9A8DC', '#FBD9B4'],
    astro: '#FFE59A', nube: '#FAF8FF',
    plano1: '#9C9CCB', plano2: '#7274AD', plano3: '#54588F', plano4: '#3B4078', frente: '#23274F',
    detalle: '#D9A028', luz: '#FFD257',
  },
};

/** El mismo paisaje para un renegado: cielo de ceniza, sol de sangre y rocas quemadas con un rastro de la aldea. */
const quemada = (plano1: string, plano2: string, plano3: string, plano4: string, frente: string): ColoresEscena => ({
  cielo: ['#8C837D', '#C0B1A5', '#E8C2AB'],
  astro: '#B3261E', nube: '#E6DDD3',
  plano1, plano2, plano3, plano4, frente,
  detalle: '#7E1F1F', luz: '#D9CBB9',
});

export const escenasRenegado: Record<Aldea, ColoresEscena> = {
  KONOHA: quemada('#A3A694', '#8E8270', '#64705A', '#424D3B', '#1F261C'),
  KIRI: quemada('#9DA8AB', '#788A92', '#54686F', '#374B54', '#18242A'),
  SUNA: quemada('#B39A80', '#94745A', '#A98864', '#755336', '#33211A'),
  IWA: quemada('#A89C92', '#83736A', '#665650', '#483C37', '#231C1A'),
  KUMO: quemada('#A19FAC', '#7B7A8D', '#5C5B70', '#403F53', '#201F2C'),
};

/** Colores del título del juego (components/titulo-juego.tsx): los mismos en cualquier tema. */
export const colorTitulo = {
  azul: ['#7CCBFB', '#46AEF5', '#1F85E0'],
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

/** Sombra suave de tarjetas y botones. */
export const sombra = { boxShadow: '0px 2px 6px rgba(20, 16, 10, 0.2)' } as const;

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
