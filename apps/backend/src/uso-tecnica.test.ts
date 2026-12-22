import { fileURLToPath } from 'node:url';
import { esElemental, tieneVentajaElemental } from '@shinobi/motor';
import { describe, expect, it } from 'vitest';

import { tecnicasPJ, tecnicasSoloNPC } from './documentos.js';
import { elementoPropio, tecnicaParaUso } from './uso-tecnica.js';

const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
const elemento = async (id: string) => {
  const t = await tecnicaParaUso(rutaDocs, id);
  if ('motivo' in t) throw new Error(t.motivo);
  return t.elemento;
};

describe('datos del paréntesis', () => {
  it('se leen todas las técnicas, también con requisitos tras el ID o sin nivel', async () => {
    const malas: string[] = [];
    for (const id of (await tecnicasPJ(rutaDocs)).keys()) if ('motivo' in (await tecnicaParaUso(rutaDocs, id))) malas.push(id);
    expect(malas).toEqual([]);
    expect(await tecnicaParaUso(rutaDocs, 'TAJU203E')).toMatchObject({ datos: { nivel: 'Nivel 3', coste: { activacion: 70 }, requisito: 'Requiere Bunkai activado' } });
    expect(await tecnicaParaUso(rutaDocs, 'UCHI103E')).toMatchObject({ datos: { naturaleza: 'Especialidad', nivel: '', coste: { activacion: 20 } } });
  });
  it('las de tecnicas-npc.md: todas para un NPC, con las mejoras de su rama; ninguna para el PJ (Ivan, 22-12-2026)', async () => {
    const malas: string[] = [];
    for (const id of (await tecnicasSoloNPC(rutaDocs)).keys()) {
      const t = await tecnicaParaUso(rutaDocs, id, true);
      if ('motivo' in t || (t.rama !== null && t.mejorasRama.length !== 6)) malas.push(id);
      expect(await tecnicaParaUso(rutaDocs, id)).toHaveProperty('motivo');
    }
    expect(malas).toEqual([]);
    expect(await tecnicaParaUso(rutaDocs, 'HYOT201E', true)).toMatchObject({ rama: 2, elemento: 'Hyōton' });
  });
  it('rasgo «Arrojadiza»: proyectiles físicos, entero o en una de sus formas', async () => {
    expect(await tecnicaParaUso(rutaDocs, 'KONJ301E')).toMatchObject({ datos: { arrojadiza: true } });
    expect(await tecnicaParaUso(rutaDocs, 'KAMI001R')).toMatchObject({ datos: { arrojadiza: 'Hachi Senbon' } });
    expect(await tecnicaParaUso(rutaDocs, 'KIDO303E')).toMatchObject({ datos: { arrojadiza: 'Akuma Ryoushi Kinya' } });
    expect(await tecnicaParaUso(rutaDocs, 'KATO001R')).not.toHaveProperty('datos.arrojadiza');
  });
});

describe('ninjutsu elemental: un documento entero y varias técnicas más (Ivan, 14-12-2026)', () => {
  it('los cinco documentos de elementos enteros, también sus especialidades', async () => {
    const ids = [...(await tecnicasPJ(rutaDocs)).values()].filter((t) => /^elemento-(katon|suiton|doton|fuuton|raiton)/.test(t.documento));
    expect(ids.length).toBeGreaterThan(60);
    for (const t of ids) {
      const u = await tecnicaParaUso(rutaDocs, t.id);
      if (!('motivo' in u)) expect(u.elemento, t.id).not.toBeNull();
    }
    expect(await elemento('KATO202E')).toBe('Katon');
  });
  it.each([
    ['HOZU001R', 'Suiton'], // por su tipo
    ['KAZA002R', 'Yōton'], // «Yōton: Kagandan», Ninjutsu
    ['KONJ301E', 'Kōton'],
    ['RYOT003R', 'Jinton'],
    ['YUKI301E', 'Hyōton'],
    ['ARAS301E', 'Ranton'], // Raiga Hantingu: por su rama
    ['TATS102E', 'Fuuton'],
    ['HYOU301E', 'Katon'],
    ['HYOU001R', 'Kuroi Kaminari'],
  ])('%s es de %s', async (id, el) => expect(await elemento(id)).toBe(el));
  it.each(['TAIJ001R', 'KAMI101E', 'KAMI203E', 'YANG001R', 'YIN001R', 'YOTS101B', 'MIRO003R'])('%s no es elemental', async (id) => expect(await elemento(id)).toBeNull());
  it('el elemento da la resistencia y la ventaja aunque el tipo sea «Especialidad»', () => {
    expect(esElemental({ naturaleza: 'Especialidad', elemento: 'Yōton' })).toBe(true);
    expect(esElemental({ naturaleza: 'Especialidad' })).toBe(false);
    expect(tieneVentajaElemental('Fuuton', 'Kuroi Kaminari')).toBe(false);
    expect(elementoPropio('Yin', 'Doton: Kage Bunshin')).toBe('Doton');
    expect(elementoPropio('Especialidad', 'Hachikuton No Jutsu')).toBeNull();
  });
});
