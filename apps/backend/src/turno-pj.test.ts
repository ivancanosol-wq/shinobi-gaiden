import { fileURLToPath } from 'node:url';
import { describirPlan, planearPJ, type Combate } from '@shinobi/motor';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ContextoSesion, DatosSesion } from './datos-sesion.js';
import type { PartidaCargada } from './datos.js';
import { herramientasSesion, type ContextoHerramientas } from './herramientas/sesion.js';
import { jugarTurnoDelPJ, textoTurnoDelPJ } from './turno-pj.js';

/** El turno del jugador lo juega el motor con lo que eligió en las ventanas (Ivan, 29-12-2026). */
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
const ATR = { FUE: 75, DES: 50, CCK: 75, INT: 75 };
const CUERPO = { salud: 30, velocidad: 10, tenketsu: 60, sigilo: 20 };
const PJ = 'Ren Uchiha';

async function sala(segundos = false) {
  let n = 0;
  const sesion = new Proxy({}, { get: (_o, k) => async (...a: unknown[]) => (k === 'empezarMision' ? { id: `m${++n}`, tipo: a[1], rangoInicial: a[2], rangoFinal: a[2], estado: {} } : k === 'hechosDe' ? [] : { id: `x${++n}` }) }) as DatosSesion;
  const ramas = [1, 2, 3].map((rama) => ({ rama, nivel: 3, mejoras: [] }));
  const arboles = ['Taijutsu', 'Defensivo', 'Bukijutsu', 'Resistencia'].map((arbol) => ({ arbol, documento: 'tecnicas-academia', ramas, especialidades: [] }));
  const ficha = { nombre: PJ, aldea: 'KONOHA', clan: 'Uchiha', rango: 'ACADEMIA', exp: 20000, ryos: 0, bingo: 0, vidaActual: 500, chakraActual: 500, atributos: ATR, cuerpo: CUERPO, datos: { arboles, inventario: [{ nombre: 'Kunai', categoria: 'Arrojadizas', tamano: 1, municion: 5 }] } };
  const partida = { id: 'p1', contadorAprendizaje: 0, diaMundo: 1, estacionMundo: 'PRIMAVERA', anioMundo: 100, misionActiva: null, borradorCreacion: null, ficha } as unknown as PartidaCargada;
  const estado: ContextoSesion = { mision: null, npcs: [], diario: [], historia: [], marcaBingo: 0, antecedentes: null };
  const ctx: ContextoHerramientas = { sesion, partida, estado, rutaDocs, respuesta: { id: 'r1', cerrar: true, cerrado: false } };
  const h = (nombre: string, e: object) => herramientasSesion(ctx).find((x) => x.definicion.name === nombre)!.ejecutar(e) as Promise<Record<string, unknown>>;
  await h('empezar_mision', { tipo: 'ACADEMIA', rango: 'E' });
  await h('empezar_combate', { rivales: [{ nombre: 'Yami', miembros: 1, ...ATR, ...CUERPO }] });
  const c = () => estado.mision!.estado.combate as Combate;
  if (segundos) c().iniciativas = { Yami: 1, [PJ]: 20 };
  else delete c().iniciativas;
  await h('escenario', { posiciones: [{ nombre: PJ, x: 0, y: 0 }, { nombre: 'Yami', x: 0, y: 1 }], elementos: [] });
  for (const p of c().participantes) {
    Object.assign(p, { vida: 5000, vidaMax: 5000, chakra: 9000, chakraMax: 9000 });
    delete p.accionExtra;
  }
  // Yami declara en la respuesta anterior; el jugador contesta en la siguiente.
  await h('tecnica_npc', { npc: 'Yami', id: 'TAIJ001R', mejoras: [], centro: PJ });
  ctx.respuesta = { id: 'r2', cerrar: true, cerrado: false };
  return { ctx, h, c };
}
beforeEach(() => void vi.spyOn(Math, 'random').mockReturnValue(0.45));

describe('el motor juega el turno del jugador', () => {
  it('lanza lo elegido, resuelve el ataque contra el PJ con su defensa y el narrador no lanza nada más por él', async () => {
    const { ctx, h, c } = await sala();
    const ataque = c().pendientes!.find((x) => x.atacante === 'Yami')!;
    const r = planearPJ(c(), { reacciones: [{ ataque: ataque.id!, defensa: 'ninguna' }], acciones: [{ id: 'TAIJ002R', nombre: 'Golpe Fuerte', apunta: false }] });
    expect(r).not.toHaveProperty('motivo');
    const vida = c().participantes.find((p) => p.esPJ)!.vida;
    const t = (await jugarTurnoDelPJ(ctx))!;
    expect(t.fallos).toEqual([]);
    expect(t.llamadas.map((l) => l.nombre)).toEqual(['usar_tecnica', 'resolver_ataque']);
    const yo = c().participantes.find((p) => p.esPJ)!;
    expect(yo.vida).toBeLessThan(vida);
    expect(c().pendientes!.some((x) => x.atacante === PJ && x.tecnica.id === 'TAIJ002R')).toBe(true);
    expect(c().planPJ?.jugado?.hecho).toHaveLength(2);
    // Ya no se repite: ni otra vez el motor, ni el narrador por su cuenta.
    expect(await jugarTurnoDelPJ(ctx)).toBeNull();
    await expect(h('usar_tecnica', { id: 'TAIJ003R', modo: 'activar', mejoras: [], extra: 0, motivo: 'x' })).rejects.toThrow(/ya lo ha lanzado el motor/);
    expect(describirPlan(c()).join('\n')).not.toMatch(/Golpe Fuerte/);
    expect(textoTurnoDelPJ(c().planPJ!.jugado!)).toMatch(/no lo vuelvas a lanzar/);
  });

  it('segundo a segundo, igual', async () => {
    const { ctx, c } = await sala(true);
    const ataque = c().pendientes!.find((x) => x.atacante === 'Yami')!;
    const r = planearPJ(c(), { reacciones: [{ ataque: ataque.id!, defensa: 'ninguna' }], acciones: [{ id: 'TAIJ002R', nombre: 'Golpe Fuerte', apunta: false }] });
    expect(r).not.toHaveProperty('motivo');
    const t = (await jugarTurnoDelPJ(ctx))!;
    expect(t.fallos).toEqual([]);
    expect(t.llamadas.map((l) => l.nombre)).toEqual(['usar_tecnica', 'resolver_ataque']);
  });

  it('si un rival declara después que él, lanza lo suyo pero los ataques los resuelve el narrador', async () => {
    const { ctx, c } = await sala(true);
    c().iniciativas = { Yami: 20, [PJ]: 1 };
    const ataque = c().pendientes!.find((x) => x.atacante === 'Yami')!;
    planearPJ(c(), { reacciones: [{ ataque: ataque.id!, defensa: 'ninguna' }], acciones: [{ id: 'TAIJ002R', nombre: 'Golpe Fuerte', apunta: false }] });
    const t = (await jugarTurnoDelPJ(ctx))!;
    expect(t.llamadas.map((l) => l.nombre)).toEqual(['usar_tecnica']);
  });

  it('lo que el motor rechaza queda dicho para el narrador', async () => {
    const { ctx, c } = await sala();
    const ataque = c().pendientes!.find((x) => x.atacante === 'Yami')!;
    planearPJ(c(), { reacciones: [{ ataque: ataque.id!, defensa: 'ninguna' }], acciones: [{ id: 'TAIJ002R', nombre: 'Golpe Fuerte', apunta: false }] });
    c().participantes.find((p) => p.esPJ)!.chakra = 0;
    c().participantes.find((p) => p.esPJ)!.cooldowns.TAIJ002R = 1;
    const t = (await jugarTurnoDelPJ(ctx))!;
    expect(t.fallos[0]).toMatch(/Golpe Fuerte.*cooldown/);
  });
});
