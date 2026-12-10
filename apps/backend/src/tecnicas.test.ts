import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { catalogoTecnicas, documentoTecnicas, esDocumentoCatalogo } from './tecnicas.js';

const rutaDocs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'docs');

describe('Lista de técnicas (app.md 8)', () => {
  it('categorías de app.md 8 con sus botones', async () => {
    const c = await catalogoTecnicas(rutaDocs);
    expect(c.map((x) => x.titulo)).toEqual(['Academia', 'Generales', 'Clan', 'Aldeas', 'Elementales', 'Invocaciones y Senjutsu']);
    const titulos = (id: string) => c.find((x) => x.id === id)!.grupos.flatMap((g) => g.entradas.map((e) => e.titulo));
    expect(titulos('academia')).toEqual(['Taijutsu', 'Defensivo', 'Bukijutsu', 'Resistencia']);
    expect(titulos('elementales')).toEqual(['Katon', 'Suiton', 'Doton', 'Fuuton', 'Raiton', 'Yin', 'Yang']);
    expect(titulos('aldeas')).toHaveLength(5);
    // Cinco aldeas con sus nueve clanes.
    const clan = c.find((x) => x.id === 'clan')!;
    expect(clan.grupos.map((g) => g.titulo)).toEqual(['Konoha', 'Kiri', 'Suna', 'Iwa', 'Kumo']);
    for (const g of clan.grupos) expect(g.entradas).toHaveLength(9);
    expect(titulos('clan')).toContain('Uchiha');
  });

  it('no enseña tecnicas-npc.md ni otros documentos', () => {
    expect(esDocumentoCatalogo('tecnicas-npc')).toBe(false);
    expect(esDocumentoCatalogo('personajes-del-mundo')).toBe(false);
    expect(esDocumentoCatalogo('../normas-juego-shinobi')).toBe(false);
    expect(esDocumentoCatalogo('clan-konoha-uchiha')).toBe(true);
  });

  it('trocea un clan en jutsu base y ramas, con datos e ID', async () => {
    const d = (await documentoTecnicas(rutaDocs, 'clan-konoha-uchiha'))!;
    expect(d.titulo).toBe('Clan Uchiha (Konoha)');
    expect(d.secciones.map((s) => s.titulo)).toEqual(['Jutsu base del árbol', 'Rama 1', 'Rama 2', 'Rama 3']);
    const sharingan = d.secciones[0]!.bloques[0]!;
    expect(sharingan).toMatchObject({ tipo: 'tecnica', nombre: '[Dōjutsu] - Sharingan', id: 'UCHI101B' });
    expect(sharingan.tipo === 'tecnica' && sharingan.datos).toContain('Nivel 1');
  });

  it('una parte de un documento: un árbol de academia y una aldea', async () => {
    const t = (await documentoTecnicas(rutaDocs, 'tecnicas-academia', 'Taijutsu'))!;
    expect(t.titulo).toBe('Taijutsu');
    expect(t.secciones[0]!.titulo).toBe('Jutsu base del árbol');
    expect(t.secciones.some((s) => s.titulo === 'Rama 3')).toBe(true);
    expect(t.secciones.some((s) => s.titulo === 'Defensivo')).toBe(false);

    const k = (await documentoTecnicas(rutaDocs, 'tecnicas-aldeas', 'Konoha'))!;
    const rasengan = k.secciones.flatMap((s) => s.bloques).find((b) => b.tipo === 'tecnica' && b.nombre === 'Rasengan');
    // Las tablas de niveles quedan pegadas al margen para que la app las pinte.
    expect(rasengan?.tipo === 'tecnica' && rasengan.cuerpo).toMatch(/^\| Nivel \| Coste \| Efecto \|$/m);
  });

  it('todas las técnicas del catálogo salen con su ID', async () => {
    let total = 0;
    for (const c of await catalogoTecnicas(rutaDocs))
      for (const g of c.grupos)
        for (const e of g.entradas) {
          const d = await documentoTecnicas(rutaDocs, e.documento, e.parte);
          expect(d, `${e.documento} ${e.parte ?? ''}`).not.toBeNull();
          for (const s of d!.secciones)
            for (const b of s.bloques) {
              if (b.tipo !== 'tecnica') continue;
              total++;
              expect(b.id, `${e.documento}: ${b.nombre}`).not.toBeNull();
            }
        }
    expect(total).toBeGreaterThan(900);
  });

  it('no enseña al jugador las notas en cursiva del documento (Kōsoku Shime)', async () => {
    const t = (await documentoTecnicas(rutaDocs, 'tecnicas-academia', 'Taijutsu'))!;
    const k = t.secciones.flatMap((s) => s.bloques).find((b) => b.tipo === 'tecnica' && b.nombre === 'Kōsoku Shime');
    expect(k?.tipo === 'tecnica' && k.cuerpo).toMatch(/^- La primera vez que un oponente/);
    expect(k?.tipo === 'tecnica' && k.cuerpo).not.toMatch(/foro|renombrada/);
  });

  it('documento o parte que no existe: null', async () => {
    expect(await documentoTecnicas(rutaDocs, 'tecnicas-npc')).toBeNull();
    expect(await documentoTecnicas(rutaDocs, 'tecnicas-aldeas', 'Atlantis')).toBeNull();
  });
});
