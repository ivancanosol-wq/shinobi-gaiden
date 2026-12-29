import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { problemasNpc, proponerNpcsIniciales, sanninDe } from './npcs-iniciales.js';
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

  it('quien ya ha fallecido se guarda como muerto, y el nivel no se repite en las notas (partida de Ivan, 27-12-2026)', async () => {
    const combate = { FUE: 6, DES: 6, CCK: 5, INT: 1, salud: 10, velocidad: 9, tenketsu: 9, sigilo: 9 };
    const jonin = { FUE: 50, DES: 50, CCK: 50, INT: 50, salud: 12, velocidad: 12, tenketsu: 12, sigilo: 12 };
    const npc = (nombre: string, papel: string) => ({ nombre, papel, rango: 'ACADEMIA', nivel: 1, descripcion: '', notas: 'Nivel 1. Clan Nara.', conocido: true, muerto: false, combate });
    const npcs = [
      npc('Compañero A', 'companero_equipo'),
      npc('Compañero B', 'companero_equipo'),
      { ...npc('Maestro', 'maestro_equipo'), rango: 'JONIN', nivel: 15, combate: jonin },
      npc('Tío', 'maestro_clan'),
      ...Array.from({ length: 15 }, (_, i) => npc(`Alumno ${i}`, 'otro')),
      { ...npc('Padre', 'otro'), muerto: true },
    ];
    const listos = await proponerNpcsIniciales({
      datos: { sumarGasto: async () => {} } as never,
      redactor: (async () => ({ datos: { npcs, sannin: { nombre: 'Tetsuya Akimichi', descripcion: '', notas: '' } }, modelo: 'claude-sonnet-5-5', uso: { entrada: 0, salida: 0, cacheEscrita: 0, cacheLeida: 0 } })) as never,
      rutaDocs,
      jugadorId: 'x',
      pj: 'Kon',
      resumen: { aldea: 'Konoha', clan: 'Inuzuka', origenes: [] } as never,
    });
    expect(listos.filter((n) => n.estado === 'MUERTO').map((n) => n.nombre)).toEqual(['Padre']);
    expect(listos[0]!.ficha.notas).toBe('Nivel 1. Clan Nara.');
  });
});
