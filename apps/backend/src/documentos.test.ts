import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ErrorHerramienta } from './claude.js';
import { buscarSeccion, seccionesDe, tecnicasPJ, trocear } from './documentos.js';
import { leerDocumento, leerNorma, leerTecnica } from './herramientas/documentos.js';

const rutaDocs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'docs');

describe('trocear', () => {
  it('saca secciones numeradas con sus subsecciones y salta los bloques de código', () => {
    const s = trocear('# T\n## 1. Uno\nA\n### 1.1 Sub\nB\n```\n## no es título\n```\n## 2. Dos\nC');
    expect(s.map((x) => x.id)).toEqual(['1', '1.1', '2']);
    expect(s[0]!.texto).toContain('B');
    expect(s[0]!.texto).toContain('## no es título');
    expect(s[1]!.texto).not.toContain('Dos');
  });

  it('las normas del jugador no llevan notas internas (quién decidió, fechas, el motor)', async () => {
    const texto = await readFile(path.join(rutaDocs, 'normas-jugador.md'), 'utf8');
    expect(texto.match(/\bIvan\b|\d{1,2}-\d{1,2}-20\d\d|\bmotor\b|anotar en extras/gi) ?? []).toEqual([]);
  });

  it('busca por número, por título y sin acentos', async () => {
    const normas = await seccionesDe(rutaDocs, 'normas-jugador.md');
    expect(buscarSeccion(normas, '8.1')!.titulo).toContain('Niveles');
    expect(buscarSeccion(normas, 'normas 13')!.id).toBe('13');
    const clanes = await seccionesDe(rutaDocs, 'resumen-clanes.md');
    expect(buscarSeccion(clanes, 'hyuga')!.titulo).toBe('Hyūga');
  });
});

describe('técnicas por ID', () => {
  it('encuentra técnicas de clan, academia e invocaciones, sin las de NPC', async () => {
    const t = await tecnicasPJ(rutaDocs);
    // El Yin lleva tres letras en el ID.
    expect(t.get('YIN303E')?.nombre).toBe('Iatsu No Kao');
    expect(t.get('HYUG101B')!.nombre).toContain('Byakugan');
    expect(t.get('INGA001R')!.nombre).toBe('Gamagakure No Jutsu');
    expect(t.get('TAIJ101B')).toBeDefined();
    expect([...t.values()].some((x) => x.documento === 'tecnicas-npc.md')).toBe(false);
  });
});

describe('herramientas de documentos', () => {
  it('leer_norma devuelve la sección pedida y el índice si no existe', async () => {
    const r = (await leerNorma(rutaDocs).ejecutar({ secciones: ['8.1', '99'] })) as string;
    expect(r).toContain('### 8.1');
    expect(r).toContain('No existe la sección «99»');
  });

  it('leer_documento: sección, índice, clan entero y documentos prohibidos', async () => {
    const h = leerDocumento(rutaDocs);
    expect(await h.ejecutar({ documento: 'resumen-clanes', seccion: 'Konoha' })).toContain('Yamanaka');
    expect(await h.ejecutar({ documento: 'tecnicas-academia', seccion: '' })).toContain('Índice');
    expect(await h.ejecutar({ documento: 'clan-konoha-hyuga', seccion: '' })).toContain('HYUG001R');
    await expect(h.ejecutar({ documento: 'tecnicas-npc', seccion: '' })).rejects.toThrow(ErrorHerramienta);
    await expect(h.ejecutar({ documento: 'personajes-del-mundo', seccion: '' })).rejects.toThrow(ErrorHerramienta);
    await expect(h.ejecutar({ documento: '../backend/.env', seccion: '' })).rejects.toThrow(ErrorHerramienta);
  });

  it('reglas-motor: solo el narrador, por número de la sección 13', async () => {
    const narrador = leerDocumento(rutaDocs, { narrador: true });
    expect(await narrador.ejecutar({ documento: 'reglas-motor', seccion: '13.6' })).toContain('### 13.6 Sigilo y Hide');
    await expect(leerDocumento(rutaDocs).ejecutar({ documento: 'reglas-motor', seccion: '13.6' })).rejects.toThrow(ErrorHerramienta);
  });

  it('la sección 14: tablas en las normas y lo propio de cada técnica en reglas-motor (Ivan, 31-12-2026)', async () => {
    const r = (await leerNorma(rutaDocs, 'normas-juego-shinobi.md').ejecutar({ secciones: ['14.2', '14.4', '14.6'] })) as string;
    expect(r).toContain('### 14.2 Categorías');
    expect(r).toContain('| Asfixiado |');
    expect(r).toContain('| Mordisco |');
    const narrador = leerDocumento(rutaDocs, { narrador: true });
    for (const tema of ['Ninken', 'Clones', 'Akimichi', 'Aburame', 'Ver y no ver']) {
      expect(await narrador.ejecutar({ documento: 'reglas-motor', seccion: tema })).toMatch(/^### /);
    }
    expect(await narrador.ejecutar({ documento: 'reglas-motor', seccion: 'Ninken' })).toContain('Garōga Kaidō');
  });

  it('cada estado que da un efecto existe en la tabla de estados', async () => {
    const normas = await seccionesDe(rutaDocs, 'normas-juego-shinobi.md');
    const filas = (id: string) =>
      buscarSeccion(normas, id)!.texto.split('\n').filter((l) => l.startsWith('| ')).map((l) => l.split('|').map((c) => c.trim()));
    const estados = new Set(filas('14.4').map((f) => f[1]!.replace(/ \[X\]$/, '')));
    const faltan = filas('14.3')
      .filter((f) => f.length > 8 && f[1] !== 'Efecto' && f[5])
      .flatMap((f) => f[5]!.replace(/^(Al usuario|Inmune a eso)/, (m) => (m === 'Inmune a eso' ? 'Inmune' : '')).split(/, | o |\. A cada copia, |; si es Velocidad, /))
      .map((s) => s.replace(/ \[X\]$/, '').trim().replace(/^(Imperfecto|Perfecto)$/, 'Sennin $1'))
      .filter((s) => s !== 'X turnos' && /^[A-ZÁÉÍÓÚ]/.test(s) && !estados.has(s));
    expect(faltan).toEqual([]);
  });

  it('leer_tecnica', async () => {
    const r = (await leerTecnica(rutaDocs).ejecutar({ ids: ['hyug001r', 'XXXX000X'] })) as string;
    expect(r).toContain('Hakke No Jutsu');
    expect(r).toContain('No existe la técnica «XXXX000X»');
  });
});
