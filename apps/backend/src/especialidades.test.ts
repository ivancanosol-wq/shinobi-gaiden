import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { especialidadesDeNPC, especialidadesDelPJ, prestamoDeMejoras } from './especialidades.js';
import { comprobarEnFicha, tecnicaParaUso } from './uso-tecnica.js';

const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
const datos = {
  arboles: [
    { arbol: 'Taijutsu', documento: 'tecnicas-academia', ramas: [{ rama: 1, nivel: 1 }], especialidades: ['Kansetsu Uchi'] },
    { arbol: 'Raiton', documento: 'elemento-raiton', ramas: [{ rama: 3, nivel: 1 }], especialidades: ['Nisen'] },
  ],
};

describe('especialidades de cada luchador (solo las suyas)', () => {
  it('el PJ: de los nombres de su ficha a IDs', async () => {
    expect((await especialidadesDelPJ(datos, rutaDocs)).sort()).toEqual(['RAIT303E', 'TAIJ203E']);
  });

  it('un NPC: por ID o por nombre en su ficha', async () => {
    expect((await especialidadesDeNPC({ notas: 'Domina Nisen y UCHI303E' }, rutaDocs)).sort()).toEqual(['RAIT303E', 'UCHI303E']);
    expect(await especialidadesDeNPC({ notas: 'Nada especial' }, rutaDocs)).toEqual([]);
  });

  it('no deja lanzar una especialidad que el PJ no ha aprendido', async () => {
    const t = await tecnicaParaUso(rutaDocs, 'RAIT302E');
    if ('motivo' in t) throw new Error(t.motivo);
    expect(comprobarEnFicha(datos, t, [])).toHaveProperty('motivo');
  });

  it('mejoras prestadas: Gōka Fūyō en técnicas que queman, Aramijutsu en las de Ráfaga', () => {
    // Un Katon quema siempre (macro-efecto), aunque su línea de Efecto no lo diga.
    expect(prestamoDeMejoras(['KATO302E'], { id: 'KATO001R', naturaleza: 'Katon', efecto: '[MCCKx10] de Daño' })).toEqual({ especialidad: 'KATO302E', tecnica: 'KATO003R' });
    expect(prestamoDeMejoras(['KATO302E'], { id: 'SUIT001R', naturaleza: 'Suiton', efecto: '[MCCKx10] de Daño' })).toBeNull();
    expect(prestamoDeMejoras(['FUUT301E'], { id: 'FUUT001R', naturaleza: 'Fuuton', efecto: '[MCCKx10] de Daño' })).toEqual({ especialidad: 'FUUT301E', tecnica: 'FUUT003R' });
    // Sin la especialidad, nada.
    expect(prestamoDeMejoras([], { id: 'KATO001R', naturaleza: 'Katon', efecto: '' })).toBeNull();
  });
});
