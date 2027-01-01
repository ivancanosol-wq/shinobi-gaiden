import { pasivasDeTabla } from './tablas/lector.js';

/**
 * Especialidades que funcionan como pasivas (petición del usuario, 13-12-2026:
 * «mira qué técnicas actuarían como pasivas para añadirlas a la ficha»).
 *
 * Criterio: especialidad sin coste propio que, una vez aprendida, se aplica sola,
 * sin que el jugador la declare ni gaste una acción (cambia para siempre cómo
 * funcionan sus técnicas o su cuerpo). No entran las que se usan como acción
 * propia o como opción que el jugador elige en cada uso (variantes, maniobras,
 * «puede…»): esas siguen en «Mis técnicas». El texto que manda está en los docs.
 */
export const ESPECIALIDADES_PASIVAS: ReadonlySet<string> = new Set([
  // Academia
  ...pasivasDeTabla(), 'DEFE102E', 'DEFE103E', 'DEFE201E', 'DEFE203E', 'DEFE301E', 'DEFE302E', 'DEFE303E',
  'BUKI103E', 'BUKI203E', 'BUKI301E', 'BUKI302E', 'BUKI303E', 'RESI303E',
  // Elementos
  'FUUT101E', 'FUUT103E', 'FUUT203E', 'FUUT301E', 'KATO202E', 'KATO302E', 'KATO303E',
  'RAIT101E', 'RAIT201E', 'RAIT301E', 'RAIT302E', 'RAIT303E',
  'SUIT102E', 'SUIT103E', 'SUIT201E', 'SUIT202E', 'SUIT302E',
  // Senjutsu
  'SENJ201E', 'SENJ202E', 'SENJ203E',
  // Kiri
  'AKIZ102E', 'AKIZ202E', 'AKIZ203E', 'AKIZ301E', 'AKIZ302E', 'AKIZ303E',
  'FUNA102E', 'FUNA201E', 'FUNA203E', 'FUNA301E',
  'HEIZ101E', 'HEIZ102E', 'HEIZ201E', 'HEIZ301E',
  'HOSH101E', 'HOSH103E', 'HOSH201E', 'HOSH202E',
  'HOZU101E', 'HOZU102E', 'HOZU103E', 'HOZU203E', 'HOZU303E',
  'KAGU101E', 'KAGU103E', 'KAGU201E', 'KAGU203E', 'KAGU301E',
  'KODO102E', 'KODO301E', 'KODO302E',
  'TERU102E', 'TERU201E', 'TERU202E',
  'YUKI101E', 'YUKI102E', 'YUKI201E', 'YUKI202E', 'YUKI203E', 'YUKI303E',
  // Konoha
  'ABUR101E', 'ABUR102E', 'ABUR202E', 'ABUR203E', 'ABUR301E', 'ABUR302E', 'ABUR303E',
  'AKIM202E', 'AKIM203E', 'AKIM302E', 'AKIM303E',
  'HYUG301E', 'HYUG302E',
  'INUZ101E', 'INUZ201E', 'INUZ202E', 'INUZ203E', 'INUZ301E', 'INUZ302E', 'INUZ303E',
  'NARA102E', 'NARA202E', 'NARA301E', 'NARA302E',
  'SARU101E', 'SARU103E', 'SARU201E', 'SARU202E',
  'SNJU101E', 'SNJU102E', 'SNJU103E', 'SNJU201E', 'SNJU202E', 'SNJU203E', 'SNJU301E', 'SNJU302E', 'SNJU303E',
  'UCHI201E', 'UCHI202E', 'UCHI203E', 'UCHI301E', 'UCHI302E', 'UCHI303E',
  // Suna
  'JIKI103E',
]);

export const esEspecialidadPasiva = (id: string): boolean => ESPECIALIDADES_PASIVAS.has(id);
