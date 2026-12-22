import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { empezarCombate, prepararEscenario, registrarTecnica } from '@shinobi/motor';
import { describe, expect, it } from 'vitest';

import { lanzarDelPlan, opcionesDeTurno } from './tecnicas-combate.js';

const rutaDocs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../docs');
const atributos = { FUE: 14, DES: 14, INT: 14, CCK: 14 };
const cuerpo = { velocidad: 10, sigilo: 10, salud: 10, tenketsu: 10 };
const ficha = {
  exp: 2250,
  atributos,
  datos: {
    arboles: [
      ...['Taijutsu', 'Defensivo', 'Bukijutsu', 'Resistencia'].map((arbol) => ({ arbol, documento: 'tecnicas-academia', ramas: [] })),
      { arbol: 'Katon', documento: 'elemento-katon', ramas: [{ rama: 1, nivel: 1, mejoras: [] }] },
    ],
    inventario: ['Kunai'],
  },
};
const combate = () => {
  const c = empezarCombate({ nombre: 'Kenta', atributos, cuerpo }, [{ nombre: 'Ren', atributos, cuerpo }]);
  prepararEscenario(c, { posiciones: [{ nombre: 'Kenta', x: 0, y: 0 }, { nombre: 'Ren', x: 0, y: 5 }], elementos: [] });
  return c;
};

describe('técnicas de las ventanas del turno (Ivan, 22-12-2026)', () => {
  it('solo las suyas; se apunta si llega a distancia o usa herramientas', async () => {
    const o = await opcionesDeTurno(ficha, combate(), rutaDocs);
    const de = (id: string) => o.tecnicas.find((t) => t.id === id);
    expect(de('TAIJ001R')).toMatchObject({ apunta: false, chakra: 5 });
    expect(de('BUKI002R')).toMatchObject({ apunta: true, herramientas: true, recta: true });
    expect(de('KATO001R')).toMatchObject({ apunta: true, arbol: expect.stringMatching(/katon/i) });
    expect(de('KATO002R')).toBeUndefined();
    for (const id of ['DEFE001R', 'DEFE002R', 'DEFE003R', 'DEFE103E']) expect(de(id)).toBeUndefined();
    expect(o.herramientas).toEqual([{ nombre: 'Kunai', cantidad: 3, arroja: true }]);
    // Hōenka manda varios: salen en cono. Las armas, las que quepan.
    expect(de('KATO001R')).toMatchObject({ recta: true, proyectiles: 2 });
    expect(de('BUKI002R')).toMatchObject({ maximoArmas: 2 });
  });
  it('en cooldown lo dice; y no deja lo que no tiene', async () => {
    const c = combate();
    registrarTecnica(c.participantes[0]!, { id: 'KATO001R', nombre: 'x', naturaleza: 'Katon', nivel: 1, efectos: [{ valor: 10, tipo: 'de Daño' }] }, { combate: c });
    const o = await opcionesDeTurno(ficha, c, rutaDocs);
    expect(lanzarDelPlan(o, { id: 'KATO001R' })).toEqual({ motivo: expect.stringContaining('cooldown') });
    expect(lanzarDelPlan(o, { id: 'RAIT001R' })).toHaveProperty('motivo');
    expect(lanzarDelPlan(o, { id: 'BUKI002R', objetos: ['Katana'] })).toHaveProperty('motivo');
    expect(lanzarDelPlan(o, { id: 'BUKI002R', objetos: ['Kunai'], hacia: { x: 0, y: 5 } })).toMatchObject({ objetos: ['Kunai'], hacia: { x: 0, y: 5 }, apunta: true });
    expect(lanzarDelPlan(o, { id: 'BUKI002R', objetos: ['Kunai', 'Kunai'], hacia: { x: 0, y: 5 } })).toMatchObject({ objetos: ['Kunai', 'Kunai'] });
    expect(lanzarDelPlan(o, { id: 'BUKI002R', objetos: ['Kunai', 'Kunai', 'Kunai'], hacia: { x: 0, y: 5 } })).toEqual({ motivo: expect.stringContaining('2 armas a la vez') });
  });
});
