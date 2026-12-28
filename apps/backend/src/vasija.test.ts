import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { datosTrasAprender } from './aprendizaje.js';
import { inventarioDe } from './ficha-datos.js';
import { detalleRama } from './reparto.js';
import { catalogoTienda } from './tienda.js';
import { VASIJA, conVasija, motivoSinVasija } from './vasija.js';

const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
const ABURAME = { arbol: 'Aburame', documento: 'clan-konoha-aburame', especialidades: ['Fukumimizu No Tsubo'], ramas: [] };

/** La vasija de los Aburame como objeto (Ivan, 27-12-2026). */
describe('Vasija Aburame', () => {
  it('se recibe con la especialidad, una vez, y ocupa como una herramienta mediana', async () => {
    const d = conVasija({ arboles: [ABURAME], inventario: ['Bandana Ninja'] });
    expect((await inventarioDe(d.inventario, rutaDocs)).inventario.herramientas).toEqual([{ nombre: VASIJA, tamano: 2 }]);
    expect(conVasija(d)).toBe(d);
    expect(conVasija({ arboles: [{ ...ABURAME, especialidades: [] }], inventario: [] }).inventario).toEqual([]);
    expect(await motivoSinVasija(d, rutaDocs)).toBeNull();
    // Perdida: ni se repone sola ni se puede usar.
    const sin = { ...d, inventario: [] };
    expect(conVasija(sin).inventario).toEqual([]);
    expect(await motivoSinVasija(sin, rutaDocs)).toMatch(/no lleva su vasija/);
  });

  it('entra también en un inventario separado por categorías', () => {
    expect(conVasija({ arboles: [ABURAME], inventario: { arrojadizas: [], empunadas: [], herramientas: [] } }).inventario).toMatchObject({ herramientas: [{ nombre: VASIJA, tamano: 2 }] });
  });

  it('no se vende', async () => {
    expect((await catalogoTienda(rutaDocs)).some((o) => o.nombre === VASIJA)).toBe(false);
  });

  it('al aprender el nivel de rama en una misión', async () => {
    const mejoras = (await detalleRama(rutaDocs, 'clan-konoha-aburame', 'Aburame', 3)).mejoras.map((_, i) => i).slice(0, 2);
    const datos = { arboles: [{ ...ABURAME, especialidades: [], ramas: [{ rama: 3, nivel: 1, mejoras: [] }] }], inventario: [] };
    const d = await datosTrasAprender(datos, { tipo: 'nivel', arbol: 'Aburame', documento: 'clan-konoha-aburame', rama: 3, mejoras, especialidad: 'Fukumimizu No Tsubo' } as unknown as Parameters<typeof datosTrasAprender>[1], rutaDocs);
    expect(d.inventario).toEqual([VASIJA]);
  });
});
