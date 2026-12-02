import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ErrorHerramienta } from '../claude.js';
import { calcularFicha, comprobarVirtudes } from './creacion.js';

const rutaDocs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'docs');
const base = { salud: 9, velocidad: 9, tenketsu: 9, sigilo: 9 };
const ceros = { FUE: 0, DES: 0, CCK: 0, INT: 0 };

describe('calcular_ficha', () => {
  it('cuerpo en 9 y atributos en 0: 180 de Vida y 180 de Chakra (normas 6.3)', async () => {
    const r = await calcularFicha.ejecutar({ atributos: ceros, cuerpo: base });
    expect(r).toMatchObject({ vida: 180, chakra: 180, puntosDeAtributoRepartidos: 0, puntosDeCuerpoPorEncimaDe9: 0 });
  });

  it('modificadores de normas 6.1', async () => {
    const r = (await calcularFicha.ejecutar({
      atributos: { FUE: 25, DES: 24, CCK: 100, INT: 50 },
      cuerpo: base,
    })) as { modificadores: Record<string, number> };
    expect(r.modificadores).toEqual({ MFUE: 2, MDES: 1, MCCK: 5, MINT: 3 });
  });

  it('rechaza cuerpo por encima de 20 (normas 6.2) y números negativos', async () => {
    await expect(calcularFicha.ejecutar({ atributos: ceros, cuerpo: { ...base, salud: 21 } })).rejects.toThrow(
      ErrorHerramienta,
    );
    await expect(calcularFicha.ejecutar({ atributos: { ...ceros, FUE: -1 }, cuerpo: base })).rejects.toThrow(
      ErrorHerramienta,
    );
  });
});

describe('comprobar_virtudes', () => {
  it('acepta suma 0 y rechaza lo demás (normas 7)', async () => {
    await expect(
      comprobarVirtudes.ejecutar({
        rasgos: [
          { nombre: 'Ninja Prodigio', valor: 4 },
          { nombre: 'Irritante', valor: -2 },
          { nombre: 'Sinceridad', valor: -2 },
        ],
      }),
    ).resolves.toMatchObject({ ok: true });
    await expect(comprobarVirtudes.ejecutar({ rasgos: [{ nombre: 'Ninja Prodigio', valor: 4 }] })).rejects.toThrow(
      /suman \+4/,
    );
  });
});
