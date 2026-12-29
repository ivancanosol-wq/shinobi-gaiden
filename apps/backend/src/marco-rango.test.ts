import { panelCombate, type Combate } from '@shinobi/motor';
import { expect, it } from 'vitest';
import type { DatosSesion } from './datos-sesion.js';
import { herramientasSesion, type ContextoHerramientas } from './herramientas/sesion.js';

/** El marco de cada ficha del mapa según su rango (Ivan, 27-12-2026), entrando por empezar_combate. */
const NUM = { FUE: 20, DES: 20, CCK: 20, INT: 20 };
const CUERPO = { salud: 12, velocidad: 10, tenketsu: 10, sigilo: 10 };

it('el rango sale de la ficha del PJ, del NPC guardado o, sin guardar, de lo que diga el narrador', async () => {
  const sesion = new Proxy({}, { get: (_o, k) => async (...a: unknown[]) => (k === 'empezarMision' ? { id: 'm', tipo: a[1], rangoInicial: a[2], rangoFinal: a[2], estado: {} } : { id: 'x' }) }) as DatosSesion;
  const ficha = { nombre: 'Kon', rango: 'CHUNIN', aldea: 'KONOHA', atributos: NUM, cuerpo: CUERPO, vidaActual: 100, chakraActual: 100, datos: {} };
  const estado = { mision: null, npcs: [{ id: 'n', nombre: 'Ren', papel: 'otro', rango: 'ANBU', vinculo: 0, estado: 'VIVO', ficha: { combate: { ...NUM, ...CUERPO } } }], historia: [] };
  const ctx = { partida: { id: 'p', ficha }, estado, sesion } as unknown as ContextoHerramientas;
  const h = (nombre: string, e: object) => herramientasSesion(ctx).find((x) => x.definicion.name === nombre)!.ejecutar(e);
  await h('empezar_mision', { tipo: 'NORMAL', rango: 'D' });
  await h('empezar_combate', { rivales: [{ nombre: 'Ren', rango: 'GENIN' }, { nombre: 'Yami', rango: 'JONIN', ...NUM, ...CUERPO }, { nombre: 'Bandido', ...NUM, ...CUERPO }] });
  await h('escenario', { posiciones: ['Kon', 'Ren', 'Yami', 'Bandido'].map((nombre, i) => ({ nombre, x: i * 3, y: 0 })), elementos: [] });
  const c = (estado.mision as unknown as { estado: { combate: Combate } }).estado.combate;
  expect(panelCombate(c).mapa!.posiciones.map((p) => [p.nombre, p.rango])).toEqual([['Kon', 'CHUNIN'], ['Ren', 'ANBU'], ['Yami', 'JONIN'], ['Bandido', undefined]]);
});
