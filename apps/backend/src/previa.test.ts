import { fileURLToPath } from 'node:url';
import { cerrarTurno, motivoCooldown, ninkenDe, panelCombate, planearPJ, type Combate } from '@shinobi/motor';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ContextoSesion, DatosSesion } from './datos-sesion.js';
import type { PartidaCargada } from './datos.js';
import { herramientasSesion, type ContextoHerramientas } from './herramientas/sesion.js';
import { rellenarFormulario } from './leer-turno.js';
import { leerPrevia, previaDelTurno } from './previa.js';
import { opcionesDeTurno } from './tecnicas-combate.js';

/** Lo que falló en el combate de Ivan del 27-12-2026, con un PJ como el suyo. */
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
const YO = 'Kiba Inuzuka';
const TSUGA = 'INUZ003R';
const MURO = 'DOTO001R';
const AGARRE = 'TAIJ003R';

async function sala() {
  let n = 0;
  const sesion = new Proxy({}, { get: (_o, k) => async (...a: unknown[]) => (k === 'empezarMision' ? { id: `m${++n}`, tipo: a[1], rangoInicial: a[2], rangoFinal: a[2], estado: {} } : k === 'hechosDe' ? [] : { id: `x${++n}` }) }) as DatosSesion;
  const ramas = [1, 2, 3].map((rama) => ({ rama, nivel: 3, mejoras: [{ indice: 0 }, { indice: 1 }] }));
  const arboles = [
    { arbol: 'Inuzuka', documento: 'clan-konoha-inuzuka', ramas, especialidades: [] },
    { arbol: 'Doton', documento: 'elemento-doton', ramas, especialidades: [] },
    ...['Taijutsu', 'Defensivo', 'Bukijutsu', 'Resistencia'].map((arbol) => ({ arbol, documento: 'tecnicas-academia', ramas, especialidades: [] })),
  ];
  const ficha = { nombre: YO, aldea: 'KONOHA', clan: 'Inuzuka', rango: 'ACADEMIA', exp: 20000, ryos: 0, bingo: 0, vidaActual: 500, chakraActual: 500, atributos: { FUE: 30, DES: 30, CCK: 30, INT: 30 }, cuerpo: { salud: 30, velocidad: 10, tenketsu: 60, sigilo: 20 }, datos: { arboles, inventario: [], ninken: [{ nombre: 'Llac', aspecto: '' }] } };
  const partida = { id: 'p1', contadorAprendizaje: 0, diaMundo: 1, estacionMundo: 'PRIMAVERA', anioMundo: 100, misionActiva: null, borradorCreacion: null, ficha } as unknown as PartidaCargada;
  const estado: ContextoSesion = { mision: null, npcs: [], diario: [], historia: [], marcaBingo: 0, antecedentes: null };
  const ctx: ContextoHerramientas = { sesion, partida, estado, rutaDocs };
  const hs = herramientasSesion(ctx);
  const h = (nombre: string, e: object) => hs.find((x) => x.definicion.name === nombre)!.ejecutar(e) as Promise<Record<string, unknown>>;
  await h('empezar_mision', { tipo: 'ACADEMIA', rango: 'E' });
  await h('empezar_combate', { rivales: [{ nombre: 'Naoki', miembros: 1, FUE: 60, DES: 60, CCK: 60, INT: 60, salud: 30, velocidad: 10, tenketsu: 60, sigilo: 20 }] });
  const c = estado.mision!.estado.combate as Combate;
  // Declara el último: ve lo que hacen los demás.
  c.iniciativas = { [YO]: 30, Naoki: 1 };
  await h('escenario', { posiciones: [{ nombre: YO, x: 0, y: 0 }, { nombre: 'Naoki', x: 0, y: 40 }], elementos: [] });
  const [yo, naoki] = [c.participantes.find((p) => p.esPJ)!, c.participantes.find((p) => p.nombre === 'Naoki')!];
  for (const p of [yo, naoki]) Object.assign(p, { vida: 5000, vidaMax: 5000, chakra: 9000, chakraMax: 9000, accionExtra: undefined });
  const perro = ninkenDe(c, yo)[0]!;
  perro.pos = { x: 1, y: 0 };
  const fichaC = ficha as unknown as Parameters<typeof opcionesDeTurno>[0];
  return {
    c, yo, naoki, perro, h,
    usa: (id: string, mas: object = {}) => h('usar_tecnica', { id, modo: 'activar', mejoras: [], extra: 0, motivo: 'x', ...mas }),
    previa: (d: object) => previaDelTurno(fichaC, c, rutaDocs, leerPrevia(d)),
    opcion: async (id: string) => (await opcionesDeTurno(fichaC, c, rutaDocs)).tecnicas.find((t) => t.id === id)!,
    turno: () => {
      c.pendientes = [];
      return cerrarTurno(c);
    },
  };
}
beforeEach(() => void vi.spyOn(Math, 'random').mockReturnValue(0.45));

describe('el mapa de cada segundo, con lo ya decidido', () => {
  it('el muro del segundo 1 está al elegir lo del 2 y el 3, delante de donde estaba, y no toca el combate', async () => {
    const { c, previa } = await sala();
    const antes = JSON.stringify(c);
    const { segundos } = await previa({ acciones: [{ id: MURO, segundo: 2, hacia: { x: 0, y: 10 } }], pasos: [{ segundo: 1, hacia: { x: 3, y: 0 } }] });
    expect(segundos.map((s) => s.elementos.length)).toEqual([0, 1, 1]);
    const muro = segundos[1]!.elementos[0]!;
    expect(muro).toMatchObject({ tipo: 'obstaculo', aspecto: 'roca' });
    expect(Math.hypot(muro.x - 3, muro.y)).toBeLessThan(3);
    expect(JSON.stringify(c)).toBe(antes);
  });

  it('el Tsūga lo lleva al final de su línea, y con menos segundos llega menos', async () => {
    const { previa } = await sala();
    const fin = async (segundo: number, variante = 'Tsūga') => (await previa({ acciones: [{ id: TSUGA, variante, segundo, hacia: { x: 0, y: 5 } }] })).segundos[2]!.sitios;
    const [uno, dos] = [(await fin(1))[YO]!, (await fin(2))[YO]!];
    expect(uno.y).toBeGreaterThan(14);
    expect(dos.y).toBeLessThan(uno.y - 4);
    const juntos = await fin(1, 'Gatsūga');
    expect(Object.keys(juntos).sort()).toEqual([YO, 'Llac']);
    expect(Math.hypot(juntos.Llac!.x - juntos[YO]!.x, juntos.Llac!.y - juntos[YO]!.y)).toBeLessThan(2.5);
  });

  it('el muro que levanta antes para su propio Tsūga', async () => {
    const { previa } = await sala();
    const { segundos } = await previa({ acciones: [{ id: MURO, segundo: 1, hacia: { x: 0, y: 5 } }, { id: TSUGA, variante: 'Tsūga', segundo: 2, hacia: { x: 0, y: 20 } }] });
    expect(segundos[2]!.sitios[YO]!.y).toBeLessThan(5);
  });

  it('una técnica que no tiene o un pedido raro no rompe nada', async () => {
    const { previa } = await sala();
    expect((await previa({ acciones: [{ id: 'KATO001R', segundo: 9 }, null, 3], pasos: 'x' })).segundos).toHaveLength(3);
  });
});

describe('descansos que no tocaban', () => {
  it('girando desde antes, otra técnica deja el Tsūga; en el turno en que lo lanza, dice por qué no', async () => {
    const { c, yo, usa, opcion, turno } = await sala();
    await usa(TSUGA, { variante: 'Tsūga', centro: '0, 20' });
    for (const id of [AGARRE, 'BUKI002R', 'DEFE101B']) expect((await opcion(id)).motivo, id).toMatch(/en pleno Tsūga/);
    turno();
    expect(yo.mantenidas.map((m) => m.id)).toEqual([TSUGA]);
    for (const id of [AGARRE, 'BUKI002R', 'DEFE101B']) expect((await opcion(id)).motivo, id).toBeUndefined();
    const r = await usa('DEFE101B');
    expect((r.especialidades as string[]).join()).toMatch(/deja de girar/);
    expect(yo.mantenidas.some((m) => m.id === TSUGA)).toBe(false);
    expect(motivoCooldown(yo, TSUGA, c)).toMatch(/cooldown/);
  });

  it('el Agarre resistido se acaba ahí: ni se cobra ni espera dos turnos', async () => {
    const { c, yo, naoki, usa, h, turno } = await sala();
    naoki.pos = { x: 0, y: 1 };
    await usa(AGARRE);
    const r = await h('resistir_control', { atacante: YO, objetivo: 'Naoki', tipo: 'control_fisico', liberandose: false });
    expect(r.gana).toBe('defensor');
    expect(yo.mantenidas).toEqual([]);
    const chakra = yo.chakra;
    turno();
    expect(yo.chakra).toBe(chakra);
    expect(motivoCooldown(yo, AGARRE, c)).toMatch(/1 turno/);
    turno();
    expect(motivoCooldown(yo, AGARRE, c)).toBeNull();
  });

  it('lo que no puede pagar espera un turno, no dos', async () => {
    const { c, yo, usa, turno } = await sala();
    await usa(TSUGA, { variante: 'Tsūga', centro: '0, 20' });
    yo.chakra = 1;
    turno();
    expect(yo.mantenidas).toEqual([]);
    expect(motivoCooldown(yo, TSUGA, c)).toMatch(/1 turno/);
    turno();
    expect(motivoCooldown(yo, TSUGA, c)).toBeNull();
  });
});

describe('moverse, lo último del segundo', () => {
  it('el kunai sale de donde estaba antes de andar', async () => {
    const { c, yo } = await sala();
    const plan = (y: number) => planearPJ(c, { reacciones: [], pasos: [{ segundo: 1, hacia: { x: 0, y: 5 } }], acciones: [{ id: 'BUKI002R', nombre: 'Kunai', apunta: true, alcance: 10, hacia: { x: 0, y } }] });
    expect(plan(14)).toEqual({ motivo: expect.stringMatching(/llega a 10 m/) });
    expect(plan(9)).toHaveProperty('resumen');
    expect(yo.pos).toMatchObject({ x: 0, y: 0 });
  });
});

describe('lo que se le manda al Ninken y no puede', () => {
  it('se pregunta, con el motivo y lo que sí puede, en vez de hacerlo el PJ', async () => {
    const { c, opcion } = await sala();
    c.participantes.find((p) => p.esPJ)!.atributos.DES = 25;
    const t = await opcion('TAIJ002R');
    expect(t.noPueden).toEqual([{ nombre: 'Llac', motivo: expect.stringContaining('48 de Destreza') }]);
    const tsuga = await opcion(TSUGA);
    const lee = { codigo: 'TAIJ002R', orden: 0, texto: '', parecidas: [], variante: '', mejoras: [], objetos: [], cantidad: 0, hacia: '', clon: 'Llac' };
    const r = rellenarFormulario({ reacciones: [], acciones: [lee], mover: 'no', orden_mover: 0 }, { tecnicas: [t, { ...tsuga, clones: ['Llac'] }], herramientas: [], ata: { atadas: [], especialidades: [] } }, panelCombate(c));
    expect(r.acciones[0]).toEqual({ duda: expect.stringContaining('Llac no puede usar Golpe Fuerte'), parecidas: [TSUGA], clon: 'Llac' });
  });
});
