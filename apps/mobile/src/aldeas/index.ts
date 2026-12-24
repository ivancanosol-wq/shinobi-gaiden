/**
 * Identidad de cada aldea: nombres, símbolo y paisaje.
 *
 * Todo lo que toma nombres o símbolos de las aldeas está en esta carpeta
 * (datos aquí, símbolos en simbolos.tsx, paisajes en paisajes.tsx). Si algún
 * día hay que cambiarlos por otros propios, se cambia solo aquí.
 */
import type { Aldea } from '@/api/tipos';

export interface DatosAldea {
  id: Aldea;
  nombre: string;
  nombreCompleto: string;
  pais: string;
  kage: string;
  /** Lema corto que se muestra bajo el nombre. */
  lema: string;
}

export const ALDEAS: Record<Aldea, DatosAldea> = {
  KONOHA: {
    id: 'KONOHA',
    nombre: 'Konoha',
    nombreCompleto: 'Konohagakure',
    pais: 'País del Fuego',
    kage: 'Hokage',
    lema: 'La aldea oculta entre las hojas',
  },
  KIRI: {
    id: 'KIRI',
    nombre: 'Kiri',
    nombreCompleto: 'Kirigakure',
    pais: 'País del Agua',
    kage: 'Mizukage',
    lema: 'La aldea oculta en la niebla',
  },
  SUNA: {
    id: 'SUNA',
    nombre: 'Suna',
    nombreCompleto: 'Sunagakure',
    pais: 'País del Viento',
    kage: 'Kazekage',
    lema: 'La aldea oculta en la arena',
  },
  IWA: {
    id: 'IWA',
    nombre: 'Iwa',
    nombreCompleto: 'Iwagakure',
    pais: 'País de la Tierra',
    kage: 'Tsuchikage',
    lema: 'La aldea oculta entre las rocas',
  },
  KUMO: {
    id: 'KUMO',
    nombre: 'Kumo',
    nombreCompleto: 'Kumogakure',
    pais: 'País del Rayo',
    kage: 'Raikage',
    lema: 'La aldea oculta entre las nubes',
  },
};

export const LISTA_ALDEAS: Aldea[] = ['KONOHA', 'KIRI', 'SUNA', 'IWA', 'KUMO'];

export { EmblemaComun, SimboloAldea } from './simbolos';
export { Estampa, Paisaje } from './paisajes';
