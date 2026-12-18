import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { ESPECIALIDADES_PASIVAS, TECNICAS_QUE_CORTAN } from '@shinobi/motor';
import { describe, expect, it } from 'vitest';

import { esDocumentoDeTecnicasPJ, tecnicasDe } from './documentos.js';
import { basesDeNPC, enjambresDeNPC, pasivasDelPJ, textoPasivas } from './pasivas.js';

const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));

describe('pasivas del PJ (jutsu base «Pasiva» de sus árboles)', () => {
  it('calcula los números con sus atributos y el descuento de Yang', async () => {
    const ficha = {
      // FUE 30 → M2, CCK 80 → M4
      atributos: { FUE: 30, DES: 10, CCK: 80, INT: 10 },
      datos: {
        arboles: [
          { arbol: 'Bukijutsu', documento: 'tecnicas-academia', ramas: [{ rama: 1, nivel: 0 }] },
          { arbol: 'Taijutsu', documento: 'tecnicas-academia', ramas: [{ rama: 1, nivel: 0 }] },
          { arbol: 'Clan Hoshigaki', documento: 'clan-kiri-hoshigaki', ramas: [{ rama: 1, nivel: 0 }] },
          { arbol: 'Yang', documento: 'elemento-yang', ramas: [{ rama: 1, nivel: 2 }, { rama: 2, nivel: 0 }] },
        ],
      },
    };
    const p = await pasivasDelPJ(ficha, rutaDocs);
    // Taijutsu no tiene jutsu base pasivo: no sale.
    expect(p.map((x) => x.id)).toEqual(['BUKI101B', 'HOSH101B', 'YANG101B']);
    expect(p[1]).toMatchObject({ arbol: 'Hoshigaki', efecto: '2 de Velocidad - 2 de Daño' });
    expect(p[2]!.efecto).toMatch(/−3 de Chakra/);
    expect(textoPasivas(p)).toContain('Same No Ketsumyaku (Hoshigaki, HOSH101B)');
  });

  it('añade las especialidades aprendidas que actúan como pasivas, no las demás', async () => {
    const ficha = {
      atributos: { FUE: 10, DES: 10, CCK: 10, INT: 10 },
      datos: {
        arboles: [
          // Kansetsu Uchi es pasiva; Uke Nagashi es una maniobra que se declara.
          { arbol: 'Taijutsu', documento: 'tecnicas-academia', ramas: [{ rama: 1, nivel: 1 }], especialidades: ['Kansetsu Uchi', 'Uke Nagashi'] },
          { arbol: 'Fuuton', documento: 'elemento-fuuton', ramas: [{ rama: 1, nivel: 1 }], especialidades: ['Aramijutsu'] },
        ],
      },
    };
    const p = await pasivasDelPJ(ficha, rutaDocs);
    expect(p.map((x) => x.id)).toEqual(['TAIJ203E', 'FUUT101B', 'FUUT301E']);
    expect(p[0]!.resumen).toMatch(/Golpes Fuertes/);
    expect(textoPasivas(p)).toContain('Kansetsu Uchi (Taijutsu, TAIJ203E): 1 de Lesión. En Entablar');
  });

  it('la lista de especialidades pasivas solo tiene especialidades que existen', () => {
    const dir = `${rutaDocs}/`;
    const todas = new Map<string, string>();
    for (const f of readdirSync(dir).filter(esDocumentoDeTecnicasPJ)) {
      for (const t of tecnicasDe(f, readFileSync(dir + f, 'utf8'))) todas.set(t.id, t.texto.split('\n')[0]!);
    }
    for (const id of ESPECIALIDADES_PASIVAS) {
      expect(todas.get(id), id).toMatch(/\(Especialidad · /);
    }
  });

  it('Kamizuru: la Ficha enseña cuántos enjambres tiene con los niveles de su árbol (Ivan, 17-12-2026)', async () => {
    const con = async (nivel: number) =>
      (
        await pasivasDelPJ(
          { atributos: { FUE: 10, DES: 10, CCK: 50, INT: 10 }, datos: { arboles: [{ arbol: 'Clan Kamizuru', documento: 'clan-iwa-kamizuru', ramas: [{ rama: 1, nivel, mejoras: [] }] }] } },
          rutaDocs,
        )
      )[0]!.efecto;
    expect(await con(0)).toContain('1 de Enjambres Simultáneos');
    expect(await con(1)).toContain('2 de Enjambres Simultáneos');
  });
});

describe('jutsu base de los NPC (Ivan, 17-12-2026)', () => {
  it('el clan sale del apellido: Tajuken y Konjiki traen su resistencia', async () => {
    const atr = { FUE: 50, DES: 50, CCK: 50, INT: 50 };
    const [taju] = await basesDeNPC('Jin Tajuken', undefined, atr, rutaDocs);
    expect(taju).toMatchObject({ id: 'TAJU101B', pasiva: false });
    expect(taju!.efecto).toMatch(/3 de Resistencia a Bukijutsu/);
    const [konj] = await basesDeNPC('Tetsu', { clan: 'Konjiki' }, atr, rutaDocs);
    expect(konj!.efecto).toMatch(/3 de Resistencia a Cortes y Clavadas/);
    expect(await basesDeNPC('Ren', { aldea: 'Konoha' }, atr, rutaDocs)).toEqual([]);
  });
  it('NPC Kamizuru: 1 enjambre como mínimo y +1 por nivel de árbol de su ficha (Ivan, 18-12-2026)', async () => {
    const atr = { FUE: 20, DES: 20, CCK: 20, INT: 20 };
    const bases = await basesDeNPC('Hana Kamizuru', undefined, atr, rutaDocs);
    expect(bases.length).toBe(1);
    expect(enjambresDeNPC(bases, undefined)).toBe(1);
    expect(enjambresDeNPC(bases, { arboles: [{ ramas: [{ nivel: 1 }, { nivel: 1 }] }] })).toBe(3);
  });
});

describe('cortes y clavadas (Ivan, 17-12-2026)', () => {
  it('todas las técnicas de la lista existen en los docs', () => {
    const texto = readdirSync(rutaDocs).filter((a) => /^(clan|elemento|tecnicas)-.*\.md$/.test(a)).map((a) => readFileSync(`${rutaDocs}/${a}`, 'utf8')).join('\n');
    expect([...TECNICAS_QUE_CORTAN].filter((id) => !texto.includes(`· ${id}`))).toEqual([]);
  });
});
