import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { problemasNpc, sanninDe } from './npcs-iniciales.js';
import { leerDoc } from './prompts.js';

const rutaDocs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../docs');

describe('NPC importantes iniciales (normas 16 y 17)', () => {
  it('los dos Sannin de cada aldea, con los números de su ficha', async () => {
    const texto = await leerDoc(rutaDocs, 'personajes-del-mundo.md');
    for (const aldea of ['Konoha', 'Kiri', 'Suna', 'Iwa', 'Kumo']) expect(sanninDe(texto, aldea)).toHaveLength(2);
    const tetsuya = sanninDe(texto, 'Konoha').find((s) => s.nombre === 'Tetsuya Akimichi');
    expect(tetsuya?.combate).toEqual({ FUE: 93, DES: 40, CCK: 100, INT: 55, salud: 20, velocidad: 16, tenketsu: 19, sigilo: 15 });
  });

  it('comprueba las fichas con las normas 6, 8.3 y 16', () => {
    const base = { nombre: 'Ren', papel: 'otro' as const, rango: 'ACADEMIA' as const, nivel: 1, descripcion: '', notas: '', conocido: true };
    const ok = { FUE: 6, DES: 6, CCK: 5, INT: 1, salud: 10, velocidad: 9, tenketsu: 9, sigilo: 9 };
    expect(problemasNpc({ ...base, combate: ok })).toEqual([]);
    expect(problemasNpc({ ...base, combate: { ...ok, INT: 2 } })[0]).toMatch(/suman más de 18/);
    expect(problemasNpc({ ...base, combate: { ...ok, INT: 0 } })[0]).toMatch(/va de 1 a 100/);
    expect(problemasNpc({ ...base, combate: { ...ok, velocidad: 10 } })[0]).toMatch(/cuerpo suma/);
    expect(problemasNpc({ ...base, combate: { ...ok, sigilo: 8, salud: 11 } })[0]).toMatch(/empieza en 9/);
    expect(problemasNpc({ ...base, rango: 'JONIN', combate: ok })[0]).toMatch(/nivel 15/);
    expect(problemasNpc({ ...base, papel: 'maestro_equipo', combate: ok }).join()).toMatch(/Jōnin como mínimo/);
  });
});
