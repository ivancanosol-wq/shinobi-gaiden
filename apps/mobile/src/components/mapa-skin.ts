import type { EstadoVisible, AspectoMapa, MapaPanel } from '@/api/tipos';
import { colores, type Paleta } from '@/theme';

/**
 * La «skin» del mapa de combate, estilo ilustrado (Ivan, 23-12-2026): todos los colores,
 * transparencias y tipos de trazo están aquí; las formas (árboles, tejados, agua…), en
 * `mapa-dibujos.tsx`, y `mapa-combate.tsx` solo las coloca.
 */
export interface Estilo {
  relleno: string;
  opacidad: number;
  borde?: string;
  /** Grosor del borde, en trazos del mapa (se escala con el plano). */
  grosor?: number;
  /** Borde a rayas: largo de la raya y del hueco. */
  rayas?: [number, number];
  /** Color de las llamas, los cristales, las ondas… que lleva encima; sin él, el del borde. */
  detalle?: string;
}

type TipoTerreno = MapaPanel['elementos'][number]['tipo'];

const SOMBRA = '#1E1A16';

/** El terreno de siempre. */
const TERRENO: Record<TipoTerreno, Estilo> = {
  cueva: { relleno: '#7C7266', opacidad: 1, borde: '#2E2924' },
  agua: { relleno: colores.chakra, opacidad: 0.35 },
  sombra: { relleno: SOMBRA, opacidad: 0.3 },
  suelo: { relleno: '#8A7A5C', opacidad: 0.3 },
  arena: { relleno: '#E6D3A0', opacidad: 1, borde: '#C2A565' },
  lava: { relleno: '#E2440C', opacidad: 1, borde: '#2E1712' },
  hielo: { relleno: '#CDEAF4', opacidad: 1, borde: '#7DB6CD' },
  obstaculo: { relleno: '#7A5A3A', opacidad: 0.85 },
  cupula: { relleno: '#7A5A3A', opacidad: 0.25 },
};

/** El suelo de cada lugar: base, manchas oscuras y claras, trazos (hierba, ondas, grietas, juntas) y puntos (flores, chinas). */
export type TipoSuelo = 'hierba' | 'arena' | 'calle' | 'roca' | 'rojo' | 'cueva' | 'hielo' | 'nieve';
export const SUELOS: Record<TipoSuelo, { base: string; oscuro: string; claro: string; trazo: string; punto: string }> = {
  hierba: { base: '#A9C27A', oscuro: '#94B067', claro: '#BDD28E', trazo: '#6F9148', punto: '#F6EDC2' },
  arena: { base: '#E6D3A0', oscuro: '#D8C088', claro: '#F1E3BB', trazo: '#C2A565', punto: '#B99C63' },
  /** Las cumbres de Kumo (Ivan, 24-12-2026). */
  nieve: { base: '#DCE5EA', oscuro: '#C5D3DC', claro: '#EFF5F8', trazo: '#A3B6C2', punto: '#FFFFFF' },
  calle: { base: '#D3C7AF', oscuro: '#C2B499', claro: '#DFD5C1', trazo: '#A3957A', punto: '#A3957A' },
  roca: { base: '#C4BCA9', oscuro: '#B0A792', claro: '#D3CCBC', trazo: '#8D8470', punto: '#8D8470' },
  /** Volcánico (Ivan, 24-12-2026): ceniza y roca quemada, con brasas. */
  rojo: { base: '#7A5A4E', oscuro: '#5F443B', claro: '#92705F', trazo: '#3F2C26', punto: '#E0662A' },
  /** Kōri No Ryōiki: todo el suelo helado (Ivan, 24-12-2026). */
  hielo: { base: '#D3EBF3', oscuro: '#A9D3E3', claro: '#EAF7FB', trazo: '#7FB3C8', punto: '#FFFFFF' },
  cueva: { base: '#3F3932', oscuro: '#342F29', claro: '#4B443B', trazo: '#221E1A', punto: '#221E1A' },
};

/** Qué suelo tiene un lugar de la biblioteca (motor, escenarios.ts) o el que ponga el narrador; si no se sabe, hierba. */
export function sueloDe(lugar?: string, suelo?: MapaPanel['suelo']): TipoSuelo {
  if (suelo) return suelo;
  const t = (lugar ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/cueva|mina|galeria|tunel|subterran/.test(t)) return 'cueva';
  if (/montana roja|volcan/.test(t)) return 'rojo';
  if (/desierto|oasis|desfiladero|especias/.test(t)) return 'arena';
  if (/helada|glaciar|cordillera|escaleras de la montana/.test(t)) return 'nieve';
  if (/puerta|calle|comercial|residencial|fortaleza|puerto|canales|mercado|plaza|aldea|ciudad/.test(t)) return 'calle';
  if (/montana|puentes de roca|canon de roca|cantera|escalera|cascada|estadio/.test(t)) return 'roca';
  return 'hierba';
}

/** Lo que se dibuja: base, cara a la luz, parte oscura y contorno. */
/** El puño del Bubun Baika. */
export const COLOR_PUNO = '#E8B98C';

export const DIBUJO = {
  sombra: '#1E1A16',
  brillo: '#FFFBEF',
  arbol: { base: '#5E8C3E', claro: '#77A650', brillo: '#93BD67', borde: '#36541F', punto: '#A9CC7C' },
  gigante: { base: '#456B38', claro: '#567F45', brillo: '#6C9556', borde: '#263F1D', punto: '#83AA68' },
  cerezo: { base: '#E39BB4', claro: '#F0B7CA', brillo: '#F9D6E1', borde: '#9A4D68', punto: '#FFF1F5' },
  pino: { base: '#3F7350', claro: '#528A63', brillo: '#6BA27A', borde: '#22452F', punto: '#8DBB97' },
  palmera: { base: '#6E9E45', claro: '#88B65A', brillo: '#A3CB76', borde: '#3F5F23', punto: '#B9DB92' },
  roca: { base: '#9A9184', claro: '#BAB2A5', oscuro: '#6A6257', borde: '#4F483F' },
  volcanica: { base: '#7C4A3A', claro: '#A0624C', oscuro: '#532C21', borde: '#3E1F17' },
  duna: { base: '#DCC083', claro: '#EFDCAB', oscuro: '#B99A5B', borde: '#B08F50' },
  /** Muros, columnas y colinas del Doton. */
  /** Los picos de Kumo. */
  nevada: { base: '#8E9CA8', claro: '#EDF4F8', oscuro: '#5E6C78', borde: '#434F5A' },
  tierra: { base: '#A07E55', claro: '#C2A077', oscuro: '#6B5033', borde: '#4A361F' },
  muralla: { base: '#B5AA96', claro: '#D0C7B5', oscuro: '#8C816D', borde: '#5D5444' },
  paja: { claro: '#E2C073', borde: '#6B4A1C' },
  madera: { base: '#8A623B', claro: '#B48A5C', oscuro: '#7A5531', borde: '#4B321B' },
  adobe: { base: '#D2A874', claro: '#DDB887', oscuro: '#B98C58', borde: '#80592F' },
  tejadoRojo: { base: '#A8483A', claro: '#C0604F', oscuro: '#95402F', borde: '#5B2219' },
  tejadoAzul: { base: '#4F6F86', claro: '#67899F', oscuro: '#466377', borde: '#263B4A' },
  tejadoPardo: { base: '#8A6A4C', claro: '#A5835F', oscuro: '#7A5C40', borde: '#463322' },
  tejadoBlanco: { base: '#D9D6CC', claro: '#EDEAE1', oscuro: '#C6C2B5', borde: '#7C776A' },
  toldo: { base: '#C2503F', claro: '#F7EBCF', borde: '#7A2E22' },
  agua: { base: '#5B9DBE', claro: '#83BAD3', oscuro: '#3D7A9A', orilla: '#E3D5A8', ola: '#D6EDF5' },
};

/** Los muros de jutsu son todos el de tierra, cada uno con su skin (Ivan, 23-12-2026). */
export type Bloque = { base: string; claro: string; oscuro: string; borde: string; opacidad?: number };
export const MURO: Partial<Record<AspectoMapa, Bloque>> = {
  roca: DIBUJO.tierra,
  montaña: DIBUJO.tierra,
  hielo: { base: '#A9DDEE', claro: '#EAF9FF', oscuro: '#4E9DBD', borde: '#3A83A3' },
  viento: { base: '#BFE0CF', claro: '#F1FBF5', oscuro: '#6FA68C', borde: '#4F8A70', opacidad: 0.7 },
  arena: { base: '#C9A45C', claro: '#EBD39A', oscuro: '#8F6E33', borde: '#6E5324' },
  agua: { base: '#4A93BC', claro: '#8CCAE4', oscuro: '#24607F', borde: '#1F5673', opacidad: 0.9 },
  fuego: { base: '#C2410C', claro: '#FF9422', oscuro: '#7A1F05', borde: '#7A1F05' },
  rayo: { base: '#3A3F92', claro: '#8FA6F0', oscuro: '#DDF4FF', borde: '#7FD8FF', opacidad: 0.9 },
  chakra: { base: '#DE7FAA', claro: '#F8C4DA', oscuro: '#A63E70', borde: '#A63E70', opacidad: 0.9 },
  acero: { base: '#8C969E', claro: '#CBD3D9', oscuro: '#4B535A', borde: '#3C4349' },
  papel: { base: '#EFE6CC', claro: '#FFFDF4', oscuro: '#B0A27C', borde: '#7F7355' },
  goma: { base: '#D497A3', claro: '#EFC6CE', oscuro: '#96606B', borde: '#7E4A55' },
  cera: { base: '#E6D48F', claro: '#FAF1C8', oscuro: '#B39B4C', borde: '#94803A' },
  baba: { base: '#A9C24A', claro: '#D9EC8C', oscuro: '#6B7F22', borde: '#5A6C1B', opacidad: 0.9 },
  serpientes: { base: '#5F7F4E', claro: '#93B57C', oscuro: '#2F4526', borde: '#2F4526' },
  hilos: { base: '#A5A5AE', claro: '#E4E4EA', oscuro: '#5E5E68', borde: '#5E5E68', opacidad: 0.6 },
  niebla: { base: '#C9D6DC', claro: '#F4F8FA', oscuro: '#8399A4', borde: '#8399A4', opacidad: 0.75 },
  humo: { base: '#8E8A84', claro: '#C4C0B9', oscuro: '#55514B', borde: '#55514B', opacidad: 0.8 },
};

/** Lo que se mueve: las lenguas de fuego, y las burbujas y el vapor del veneno. */
export const FUEGO = { punta: '#A81E08', fuera: '#E2440C', medio: '#FF8A1C', dentro: '#FFCB45', blanco: '#FFF3C0' };
/** La lava (Ivan, 24-12-2026): orilla de costra, de más frío a más caliente, y las placas que lleva encima. */
export const LAVA = { orilla: '#2E1712', costra: '#4A2018', frio: '#A8260A', medio: '#E8520F', vivo: '#FF9A22', nucleo: '#FFDD6B' };
/** El suelo de hielo (Ivan, 24-12-2026): la orilla escarchada, la placa, sus vetas y sus grietas. */
export const HIELO = { orilla: '#F4FBFD', base: '#BFE3F0', hondo: '#9CCDE1', grieta: '#FFFFFF', filo: '#6FAAC3', brillo: '#FFFFFF' };

/** Lo que baja del suelo (Ivan, 24-12-2026): el labio iluminado, la pared y el fondo. */
export const HONDURA = { labio: '#CDB38B', pared: '#8A6B47', sombra: '#4A3623', fondo: '#17110D' };
/** De noche: lo que oscurece el mapa y el calor de los fuegos. */
export const NOCHE = { cielo: '#0F1838', opacidad: 0.62, luz: '#FF9A3C' };
export const VENENO = { burbuja: '#CBE86B', vapor: '#8FC23A' };

/** Lo que ponen los jutsus, según de qué está hecho, y cómo se llama en la leyenda. */
const JUTSUS: Record<AspectoMapa, Estilo & { nombre: string }> = {
  roca: { nombre: 'roca', relleno: '#8C7B62', opacidad: 0.95, borde: '#4E4232', grosor: 0.15 },
  montaña: { nombre: 'montaña', relleno: '#6F6350', opacidad: 0.9, borde: '#40382B', grosor: 0.2 },
  hielo: { nombre: 'hielo', relleno: '#BFE6F2', opacidad: 0.95, borde: '#5BA3BF', detalle: '#F4FCFF', grosor: 0.15 },
  acero: { nombre: 'acero', relleno: '#9AA3AB', opacidad: 0.95, borde: '#4B535A', grosor: 0.15 },
  goma: { nombre: 'goma', relleno: '#D9A7B0', opacidad: 0.9, borde: '#96606B', grosor: 0.15 },
  cera: { nombre: 'cera', relleno: '#EFE0A8', opacidad: 0.8, borde: '#B39B4C', grosor: 0.12 },
  papel: { nombre: 'papel', relleno: '#FBF6E6', opacidad: 0.95, borde: '#8F8468', grosor: 0.12 },
  hilos: { nombre: 'hilos', relleno: '#8E8E96', opacidad: 0.22, borde: '#5E5E68', grosor: 0.12, rayas: [0.25, 0.25] },
  rayo: { nombre: 'rayos', relleno: '#2B2F7A', opacidad: 0.45, borde: '#7FD8FF', detalle: '#F4FBFF', grosor: 0.15 },
  chakra: { nombre: 'chakra', relleno: '#E58CB4', opacidad: 0.85, borde: '#B8487C', grosor: 0.15 },
  viento: { nombre: 'viento', relleno: '#CFE3D6', opacidad: 0.85, borde: '#5F8F78', grosor: 0.15, rayas: [0.7, 0.3] },
  baba: { nombre: 'baba', relleno: '#A9C24A', opacidad: 0.45, borde: '#6B7F22', grosor: 0.12 },
  serpientes: { nombre: 'serpientes', relleno: '#5F7F4E', opacidad: 0.9, borde: '#2F4526', grosor: 0.15 },
  agua: { nombre: 'agua', relleno: '#5B9DBE', opacidad: 0.9, borde: '#2F6B8C', grosor: 0.12, detalle: '#D6EDF5' },
  fuego: { nombre: 'fuego', relleno: '#4A1C0C', opacidad: 0.62, borde: '#7A2A0C', grosor: 0.12, detalle: '#FF9A1F' },
  lava: { nombre: 'lava', relleno: '#E2440C', opacidad: 1, borde: '#2E1712', grosor: 0.12, detalle: '#FFDD6B' },
  lodo: { nombre: 'barro', relleno: '#6B4E2C', opacidad: 0.85, borde: '#3B2A16', grosor: 0.12 },
  aceite: { nombre: 'aceite', relleno: '#3A3320', opacidad: 0.6, borde: '#8A6C1A', grosor: 0.12, detalle: '#E2C35A' },
  arena: { nombre: 'arena', relleno: '#E0C077', opacidad: 0.75, borde: '#9C7B32', grosor: 0.12 },
  telaraña: { nombre: 'telaraña', relleno: '#E9E9EC', opacidad: 0.45, borde: '#8C8C96', grosor: 0.12, rayas: [0.6, 0.2] },
  flores: { nombre: 'flores', relleno: '#D77FA8', opacidad: 0.25, borde: '#A34873', grosor: 0.12, rayas: [0.15, 0.3] },
  crater: { nombre: 'cráter', relleno: '#8A7354', opacidad: 0.8, borde: '#3F352A', grosor: 0.2 },
  agujero: { nombre: 'agujero', relleno: '#3A2C1E', opacidad: 1, borde: '#5C452C', grosor: 0.2 },
  grieta: { nombre: 'grieta', relleno: '#1B1511', opacidad: 1, borde: '#4A3826', grosor: 0.2 },
  carne: { nombre: 'carne', relleno: '#B5565A', opacidad: 0.4, borde: '#7A2E33', grosor: 0.15 },
  humo: { nombre: 'humo', relleno: '#6E6A66', opacidad: 0.3, borde: '#4A4744', grosor: 0.1, detalle: '#5F5B58' },
  niebla: { nombre: 'niebla', relleno: '#C9D2D8', opacidad: 0.62, borde: '#8A979F', grosor: 0.1, detalle: '#EEF3F6' },
  tormenta: { nombre: 'tormenta de arena', relleno: '#D3A95C', opacidad: 0.34, borde: '#9C7B32', grosor: 0.1, detalle: '#EACB86' },
  aura: { nombre: 'aura', relleno: '#C9A93A', opacidad: 0.14, borde: '#C9A93A', grosor: 0.12, rayas: [0.3, 0.3] },
};

/** Cómo se pinta un trozo de terreno; el borde de lo que pone un rival va en rojo. */
export function estiloTerreno(e: { tipo?: TipoTerreno; aspecto?: AspectoMapa; rival?: boolean; clara?: true }): Estilo {
  const deQue: Estilo = e.aspecto ? JUTSUS[e.aspecto] : TERRENO[e.tipo ?? 'suelo'];
  // Una cúpula deja ver a quien está dentro: casi solo su borde, más grueso.
  const estilo = e.tipo === 'cupula' ? { ...deQue, opacidad: 0.28, grosor: 0.3 } : e.clara ? { ...deQue, opacidad: deQue.opacidad * 0.34 } : deQue;
  return e.aspecto && e.rival ? { ...estilo, borde: colores.error } : estilo;
}

const nombreDe = (a: AspectoMapa, clara?: true) => (a === 'niebla' ? `niebla ${clara ? 'clara' : 'densa'}` : JUTSUS[a].nombre);

const DEL_LUGAR: AspectoMapa[] = ['montaña', 'hielo', 'agujero', 'grieta', 'crater'];
/** Lo que han puesto los jutsus, para la leyenda: «hielo, fuego». */
export function leyendaDeJutsus(mapa: MapaPanel): string {
  // La roca, el hielo y los huecos del lugar no son de ningún jutsu.
  const deJutsu = mapa.elementos.filter((e) => e.rival !== undefined || !e.aspecto || !DEL_LUGAR.includes(e.aspecto));
  const hay = [...deJutsu.map((e) => ({ ...e, clara: undefined })), ...(mapa.areas ?? [])].flatMap((e) => (e.aspecto ? [nombreDe(e.aspecto, e.clara)] : []));
  return [...new Set([...hay, ...(mapa.olas ? ['ola'] : []), ...(mapa.dragones ? ['dragones de agua'] : [])])].join(', ');
}

/** Lo que llena todo el campo, sea del lugar o de un jutsu. */
export const nombreDelVelo = (mapa: MapaPanel) => (mapa.velo ? nombreDe(mapa.velo, mapa.veloClaro) : '');

/** Lo que no es terreno: fichas, ataques, trampas y tu alcance, con la paleta de la aldea. */
export function skinMapa(paleta: Paleta) {
  const bando = (rival: boolean) => (rival ? colores.error : paleta.acento);
  return {
    fondo: paleta.superficie,
    marco: paleta.borde,
    rejilla: { color: SOMBRA, opacidad: 0.13 },
    sombra: { color: SOMBRA, opacidad: 0.3 },
    letra: SOMBRA,
    /** Áreas y proyectiles sin resolver. */
    area: (rival: boolean) => ({ color: bando(rival), opacidad: 0.12 }),
    /** La franja del Kagemane: oscura; el borde dice de quién es (Ivan, 22-12-2026). */
    kagemane: { color: SOMBRA, opacidad: 0.6 },
    ataque: colores.error,
    clavada: paleta.texto,
    trampa: (tuya: boolean) => (tuya ? paleta.texto : colores.error),
    alcance: { color: paleta.acento, opacidad: 0.06, opacidadAlTocar: 0.12, borde: 0.6 },
    punteria: { color: paleta.acento, opacidad: 0.15 },
    destino: paleta.texto,
    ficha: { aliado: colores.vida, rival: colores.bingo, pj: paleta.texto },
    bordeFicha: paleta.superficie,
  };
}

/** Los estados en la ficha de cada uno: color de su chapa y de lo que sale de ella. */
export const ESTADOS: Record<EstadoVisible, { nombre: string; fondo: string; dibujo: string }> = {
  veneno: { nombre: 'Veneno', fondo: '#4E8A2B', dibujo: '#D9F5A8' },
  sangrado: { nombre: 'Sangrado', fondo: '#A3201D', dibujo: '#FFD9D2' },
  quemadura: { nombre: 'Daño por Turno', fondo: '#7A1F0C', dibujo: '#FFC43D' },
  lesion: { nombre: 'Lesión', fondo: '#7A4B3A', dibujo: '#FBE7DC' },
  paralisis: { nombre: 'Parálisis', fondo: '#B38600', dibujo: '#FFF3B0' },
  inmovil: { nombre: 'Inmovilización', fondo: '#4A4F5C', dibujo: '#E3E6EE' },
  confusion: { nombre: 'Confusión', fondo: '#7A4A9C', dibujo: '#F0DCFF' },
  asfixia: { nombre: 'Asfixia', fondo: '#2F6B8C', dibujo: '#D6EDF5' },
  cayendo: { nombre: 'Cayendo', fondo: '#8C3F14', dibujo: '#FFE6CC' },
  piedra: { nombre: 'Petrificación', fondo: '#6E675C', dibujo: '#F2ECDF' },
  paro: { nombre: 'Paro cardíaco', fondo: '#6B0F2E', dibujo: '#FFD0DC' },
  miedo: { nombre: 'Miedo', fondo: '#3B2A57', dibujo: '#E6D9FF' },
  controlado: { nombre: 'Bajo control', fondo: '#8C2F6B', dibujo: '#FFDCF1' },
  ilusion: { nombre: 'Ilusión', fondo: '#5A3FA0', dibujo: '#E3DAFF' },
  infeccion: { nombre: 'Infección', fondo: '#5F6B1A', dibujo: '#EEF5B5' },
  mareo: { nombre: 'Mareo', fondo: '#1F7A72', dibujo: '#D2F7F1' },
  congelado: { nombre: 'Congelado', fondo: '#1F78B8', dibujo: '#FFFFFF' },
  dormido: { nombre: 'Dormido', fondo: '#2F3A78', dibujo: '#F4E9B8' },
  sordo: { nombre: 'Sordo', fondo: '#6A4A3A', dibujo: '#FFF3E6' },
  silencio: { nombre: 'En silencio', fondo: '#4A4A55', dibujo: '#FFFFFF' },
  aturdido: { nombre: 'Aturdido', fondo: '#C27A00', dibujo: '#FFFFFF' },
  concentrado: { nombre: 'Concentrado', fondo: '#0F7F86', dibujo: '#E6FFFB' },
  postura: { nombre: 'Postura Defensiva', fondo: '#2E6B3A', dibujo: '#E4F7DC' },
  vision: { nombre: 'Visión reducida', fondo: '#2B2B33', dibujo: '#EDEDF5' },
  restriccion: { nombre: 'Restricción', fondo: '#8A5A12', dibujo: '#FFEBC4' },
  bloqueo: { nombre: 'Tenketsu bloqueados', fondo: '#1E4E9C', dibujo: '#D6E6FF' },
  desarmado: { nombre: 'Desarmado', fondo: '#5E6670', dibujo: '#F0F3F7' },
  aceite: { nombre: 'Aceite inflamable', fondo: '#5A4310', dibujo: '#FFDF7A' },
  derribado: { nombre: 'Derribado', fondo: '#6B4A2B', dibujo: '#FFEBD2' },
  lento: { nombre: 'Velocidad reducida', fondo: '#3F6E8F', dibujo: '#DDF0FF' },
  girando: { nombre: 'Girando', fondo: '#B4530F', dibujo: '#FFF1DE' },
  vulnerable: { nombre: 'Daño aumentado', fondo: '#8C2F39', dibujo: '#FFE1D6' },
  debil: { nombre: 'Atributos reducidos', fondo: '#7D5560', dibujo: '#FFE3EA' },
};
