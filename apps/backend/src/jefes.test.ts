import { fileURLToPath } from 'node:url';

import { leerFamilias } from '@shinobi/motor';
import { describe, expect, it } from 'vitest';

import { leerDoc } from './prompts.js';
import { especialidadesDeJefe, fichaDeJefe, tecnicasDeJefe } from './jefes.js';
import { tecnicaParaUso } from './uso-tecnica.js';

const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));

describe('técnicas asociadas a la ficha de cada jefe (Ivan, 16-12-2026)', () => {
  it('todo lo que nombran las 13 fichas existe en los docs y el motor lo sabe leer', async () => {
    const propias: Record<string, number> = {};
    for (const f of leerFamilias(await leerDoc(rutaDocs, 'tecnicas-invocaciones.md'))) {
      for (const j of f.jefes) {
        const ficha = (await fichaDeJefe(rutaDocs, j.nombre))!;
        const suyas = await tecnicasDeJefe(rutaDocs, { familia: f.nombre, tamano: null, jefe: ficha.nombre, arboles: ficha.arboles }, ficha);
        // Especialidades de la ficha = especialidades encontradas.
        const enFicha = ficha.detalle.flatMap((a) => a.especialidades);
        expect(await especialidadesDeJefe(rutaDocs, ficha), j.nombre).toHaveLength(enFicha.length);
        expect(suyas.filter((t) => /E$/.test(t.id) && !/^(IN|SP)/.test(t.id)), j.nombre).toHaveLength(enFicha.length);
        // Senpō: los 4 de su familia.
        expect(suyas.filter((t) => t.id.startsWith('SP')).every((t) => t.id.startsWith(`SP${f.codigo}`)), j.nombre).toBe(true);
        expect(suyas.filter((t) => t.id.startsWith('SP')), j.nombre).toHaveLength(4);
        propias[ficha.nombre] = suyas.filter((t) => t.id.startsWith('IN')).length;
        // Las mejoras sueltas de la ficha existen en su rama.
        for (const t of suyas) expect(await tecnicaParaUso(rutaDocs, t.id), t.id).not.toHaveProperty('motivo');
      }
    }
    expect(propias).toEqual({
      Fukasaku: 0, Shima: 0, 'Hebi Hime': 0, Katsuyu: 5, 'Nekomata Shiori': 4, 'Jorōgumo Kinuyo': 4, 'Yamikōmori Kurohane': 3,
      Makami: 0, Hayabusa: 5, Gozan: 7, Hanzaki: 4, Genbu: 5, Enma: 5,
    });
  });
});
