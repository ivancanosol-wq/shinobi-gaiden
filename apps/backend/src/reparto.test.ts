import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { aplicarReparto, opcionesReparto, type FichaParaReparto } from './reparto.js';

const rutaDocs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'docs');

/** PJ Nara recién subido al nivel 2 (50 EXP): 15 de atributo, 1 de cuerpo, 1 nivel de rama (normas 8.1). */
function ficha(): FichaParaReparto {
  return {
    exp: 50,
    atributos: { FUE: 3, DES: 4, CCK: 4, INT: 4 },
    cuerpo: { salud: 10, velocidad: 9, tenketsu: 9, sigilo: 9 },
    pendientes: { atributo: 15, cuerpo: 1, ramaGratis: 1 },
    vidaActual: 150,
    chakraActual: 200,
    datos: {
      arboles: [
        { arbol: 'Taijutsu', documento: 'tecnicas-academia', ramas: [{ rama: 1, nivel: 2, mejoras: [{ indice: 0, nombre: '[MDESx1] Daño' }, { indice: 3, nombre: 'x' }] }], especialidades: [] },
        { arbol: 'Clan Nara', documento: 'clan-konoha-nara', ramas: [{ rama: 1, nivel: 1, mejoras: [] }], especialidades: [] },
      ],
    },
  };
}

/** La primera especialidad de la rama 1 de los Nara. */
const especialidadNara = async () => (await opcionesReparto(ficha(), rutaDocs)).ramas.find((r) => r.arbol === 'Nara')!.especialidades[0]!.nombre;

describe('reparto al subir de nivel (app.md 6, normas 8.1)', () => {
  it('ofrece las ramas con sus mejoras de los documentos', async () => {
    const o = await opcionesReparto(ficha(), rutaDocs);
    expect(o.nivel).toBe(2);
    expect(o.pendientes).toEqual({ atributos: 15, cuerpo: 1, nivelesRama: 1, mejorasSueltas: 0 });
    const tai = o.ramas.find((r) => r.arbol === 'Taijutsu')!;
    expect(tai.nombre).toBe('Golpe Rápido');
    expect(tai.mejoras.filter((m) => m.tomada).map((m) => m.indice)).toEqual([0, 3]);
    // Normas 10: el nivel del PJ no limita el de la rama (Ivan, 23-12-2026).
    expect(tai.motivoBloqueo).toBeNull();
    expect(tai.especialidades.length).toBeGreaterThan(0);
    const nara = o.ramas.find((r) => r.arbol === 'Nara')!;
    expect(nara.nombre).toBe('Kōrin');
    expect(nara.mejoras).toHaveLength(6);
    expect(nara.motivoBloqueo).toBeNull();
  });

  it('aplica el reparto y sube Vida y Chakra con la fórmula (normas 6.3)', async () => {
    const { problemas, cambios } = await aplicarReparto(
      ficha(),
      { atributos: { FUE: 10, INT: 5 }, cuerpo: { salud: 1 }, rama: { id: '1:1', mejoras: [1, 4], especialidad: await especialidadNara() } },
      rutaDocs,
    );
    expect(problemas).toEqual([]);
    expect(cambios!.atributos).toEqual({ FUE: 13, DES: 4, CCK: 4, INT: 9 });
    expect(cambios!.cuerpo!.salud).toBe(11);
    expect(cambios!.pendientes).toEqual({ atributo: 0, cuerpo: 0, ramaGratis: 0, mejoraSuelta: 0 });
    // Vida: +2×10 FUE +2×5 INT +10 Salud = +40; Chakra: +10 +5 = +15.
    expect(cambios!.vidaActual).toBe(190);
    expect(cambios!.chakraActual).toBe(215);
    const nara = (cambios!.datos!.arboles as { ramas: { nivel: number; mejoras: { indice: number }[] }[] }[])[1]!;
    expect(nara.ramas[0]!.nivel).toBe(2);
    expect(nara.ramas[0]!.mejoras.map((m) => m.indice)).toEqual([1, 4]);
  });

  it('rechaza lo que incumple las normas sin cambiar nada', async () => {
    const r = await aplicarReparto(ficha(), { atributos: { FUE: 20 }, rama: { id: '0:1', mejoras: [1, 2] } }, rutaDocs);
    expect(r.cambios).toBeUndefined();
    expect(r.problemas.join(' ')).toMatch(/solo tienes 15/);
    expect(r.problemas.join(' ')).toMatch(/Elige 1 especialidad/);
    expect((await aplicarReparto(ficha(), { rama: { id: '5:1', mejoras: [0, 1] } }, rutaDocs)).problemas[0]).toMatch(/ya tienes/);
  });

  it('subir a nivel 3 da 2 mejoras y la segunda especialidad, a cualquier nivel del PJ (normas 10; Ivan, 23-12-2026)', async () => {
    const f = ficha();
    const libres = (await opcionesReparto(f, rutaDocs)).ramas.find((r) => r.arbol === 'Nara')!.especialidades.map((e) => e.nombre);
    expect(libres).toHaveLength(3);
    const nara = (f.datos as { arboles: { ramas: unknown[]; especialidades: string[] }[] }).arboles[1]!;
    nara.ramas = [{ rama: 1, nivel: 2, mejoras: [0, 1] }];
    nara.especialidades = [libres[0]!];
    const r = await aplicarReparto(f, { rama: { id: '1:1', mejoras: [4, 5], especialidad: libres[2]! } }, rutaDocs);
    expect(r.problemas).toEqual([]);
    const arbol = (r.cambios!.datos!.arboles as { especialidades: string[]; ramas: { nivel: number; mejoras: unknown[] }[] }[])[1]!;
    expect(arbol.ramas[0]!.nivel).toBe(3);
    expect(arbol.ramas[0]!.mejoras).toHaveLength(4);
    expect(arbol.especialidades).toEqual([libres[0], libres[2]]);
  });

  it('mejora suelta en la misma rama que sube de nivel (Ivan, 8-12-2026)', async () => {
    const f = ficha();
    f.pendientes = { ...(f.pendientes as object), mejoraSuelta: 1 };
    const r = await aplicarReparto(f, { rama: { id: '1:1', mejoras: [1, 4], especialidad: await especialidadNara() }, mejoraSuelta: { id: '1:1', mejora: 2 } }, rutaDocs);
    expect(r.problemas).toEqual([]);
    const rama = (r.cambios!.datos!.arboles as { ramas: { nivel: number; mejoras: { indice: number }[] }[] }[])[1]!.ramas[0]!;
    expect(rama.nivel).toBe(2);
    expect(rama.mejoras.map((m) => m.indice)).toEqual([1, 4, 2]);
    expect(r.cambios!.pendientes).toMatchObject({ ramaGratis: 0, mejoraSuelta: 0 });
  });
});
