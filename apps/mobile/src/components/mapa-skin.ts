import type { AspectoMapa, MapaPanel } from '@/api/tipos';
import { colores, type Paleta } from '@/theme';

/**
 * La «skin» del mapa de combate (Ivan, 23-12-2026: se cambiará más adelante): todos los colores,
 * transparencias y tipos de trazo están aquí, y `mapa-combate.tsx` solo coloca las figuras. Para
 * otro aspecto basta con cambiar este archivo.
 */
export interface Estilo {
  relleno: string;
  opacidad: number;
  borde?: string;
  /** Grosor del borde, en trazos del mapa (se escala con el plano). */
  grosor?: number;
  /** Borde a rayas: largo de la raya y del hueco. */
  rayas?: [number, number];
}

type TipoTerreno = MapaPanel['elementos'][number]['tipo'];

const SOMBRA = '#1E1A16';

/** El terreno de siempre. */
const TERRENO: Record<TipoTerreno, Estilo> = {
  cueva: { relleno: '#4A4238', opacidad: 0.35 },
  agua: { relleno: colores.chakra, opacidad: 0.35 },
  sombra: { relleno: SOMBRA, opacidad: 0.3 },
  suelo: { relleno: '#8A7A5C', opacidad: 0.3 },
  obstaculo: { relleno: '#7A5A3A', opacidad: 0.85 },
  cupula: { relleno: '#7A5A3A', opacidad: 0.25 },
};

/** Lo que ponen los jutsus, según de qué está hecho, y cómo se llama en la leyenda. */
const JUTSUS: Record<AspectoMapa, Estilo & { nombre: string }> = {
  roca: { nombre: 'roca', relleno: '#8C7B62', opacidad: 0.95, borde: '#4E4232', grosor: 0.15 },
  montaña: { nombre: 'montaña', relleno: '#6F6350', opacidad: 0.9, borde: '#40382B', grosor: 0.2 },
  hielo: { nombre: 'hielo', relleno: '#BFE6F2', opacidad: 0.9, borde: '#5BA3BF', grosor: 0.15 },
  acero: { nombre: 'acero', relleno: '#9AA3AB', opacidad: 0.95, borde: '#4B535A', grosor: 0.15 },
  goma: { nombre: 'goma', relleno: '#D9A7B0', opacidad: 0.9, borde: '#96606B', grosor: 0.15 },
  cera: { nombre: 'cera', relleno: '#EFE0A8', opacidad: 0.8, borde: '#B39B4C', grosor: 0.12 },
  papel: { nombre: 'papel', relleno: '#FBF6E6', opacidad: 0.95, borde: '#8F8468', grosor: 0.12 },
  hilos: { nombre: 'hilos', relleno: '#8E8E96', opacidad: 0.22, borde: '#5E5E68', grosor: 0.12, rayas: [0.25, 0.25] },
  rayo: { nombre: 'rayos', relleno: '#F2D544', opacidad: 0.85, borde: '#A68400', grosor: 0.15, rayas: [0.5, 0.2] },
  chakra: { nombre: 'chakra', relleno: '#E58CB4', opacidad: 0.85, borde: '#B8487C', grosor: 0.15 },
  viento: { nombre: 'viento', relleno: '#CFE3D6', opacidad: 0.85, borde: '#5F8F78', grosor: 0.15, rayas: [0.7, 0.3] },
  baba: { nombre: 'baba', relleno: '#A9C24A', opacidad: 0.45, borde: '#6B7F22', grosor: 0.12 },
  serpientes: { nombre: 'serpientes', relleno: '#5F7F4E', opacidad: 0.9, borde: '#2F4526', grosor: 0.15 },
  agua: { nombre: 'agua', relleno: colores.chakra, opacidad: 0.6, borde: colores.chakra, grosor: 0.12 },
  fuego: { nombre: 'fuego', relleno: '#E2681C', opacidad: 0.45, borde: '#B8330A', grosor: 0.18, rayas: [0.5, 0.25] },
  lodo: { nombre: 'lodo', relleno: '#5C4326', opacidad: 0.5, borde: '#3B2A16', grosor: 0.12 },
  aceite: { nombre: 'aceite', relleno: '#3A3320', opacidad: 0.35, borde: '#B8952B', grosor: 0.12 },
  arena: { nombre: 'arena', relleno: '#D8B768', opacidad: 0.4, borde: '#9C7B32', grosor: 0.12 },
  telaraña: { nombre: 'telaraña', relleno: '#E9E9EC', opacidad: 0.45, borde: '#8C8C96', grosor: 0.12, rayas: [0.6, 0.2] },
  flores: { nombre: 'flores', relleno: '#D77FA8', opacidad: 0.3, borde: '#A34873', grosor: 0.12, rayas: [0.15, 0.3] },
  crater: { nombre: 'cráter', relleno: '#3F352A', opacidad: 0.35, borde: '#3F352A', grosor: 0.2, rayas: [0.8, 0.25] },
  carne: { nombre: 'carne', relleno: '#B5565A', opacidad: 0.4, borde: '#7A2E33', grosor: 0.15 },
  humo: { nombre: 'humo', relleno: '#6E6A66', opacidad: 0.45, borde: '#4A4744', grosor: 0.1 },
  niebla: { nombre: 'niebla', relleno: '#C9D2D8', opacidad: 0.5, borde: '#8A979F', grosor: 0.1 },
  aura: { nombre: 'aura', relleno: '#C9A93A', opacidad: 0.14, borde: '#C9A93A', grosor: 0.12, rayas: [0.3, 0.3] },
};

/** Cómo se pinta un trozo de terreno; el borde de lo que pone un rival va en rojo. */
export function estiloTerreno(e: { tipo?: TipoTerreno; aspecto?: AspectoMapa; rival?: boolean }): Estilo {
  const deQue: Estilo = e.aspecto ? JUTSUS[e.aspecto] : TERRENO[e.tipo ?? 'suelo'];
  // Una cúpula deja ver a quien está dentro: casi solo su borde, más grueso.
  const estilo = e.tipo === 'cupula' ? { ...deQue, opacidad: 0.28, grosor: 0.3 } : deQue;
  return e.aspecto && e.rival ? { ...estilo, borde: colores.error } : estilo;
}

/** Lo que han puesto los jutsus, para la leyenda: «hielo, fuego». */
export function leyendaDeJutsus(mapa: MapaPanel): string {
  const hay = [...mapa.elementos, ...(mapa.areas ?? [])].flatMap((e) => (e.aspecto ? [JUTSUS[e.aspecto].nombre] : []));
  return [...new Set(hay)].join(', ');
}

/** Lo que no es terreno: fichas, ataques, trampas y tu alcance, con la paleta de la aldea. */
export function skinMapa(paleta: Paleta) {
  const bando = (rival: boolean) => (rival ? colores.error : paleta.acento);
  return {
    fondo: paleta.superficie,
    marco: paleta.borde,
    rejilla: { color: paleta.borde, opacidad: 0.35 },
    sombra: { color: SOMBRA, opacidad: 0.3 },
    letra: paleta.texto,
    letraSuave: paleta.textoSuave,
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
