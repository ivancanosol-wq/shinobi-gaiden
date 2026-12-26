import { fileURLToPath } from 'node:url';
import { cerrarTurno, dañoDe, panelCombate, registrarTecnica, resolverAtaque, type Combate } from '@shinobi/motor';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ContextoSesion, DatosSesion } from './datos-sesion.js';
import type { PartidaCargada } from './datos.js';
import { herramientasSesion, type ContextoHerramientas } from './herramientas/sesion.js';
import { lanzarDelPlan, opcionesDeTurno } from './tecnicas-combate.js';

/** Las ramas del clan Akimichi como las usa el narrador, entrando por empezar_combate (Ivan, 26-12-2026). */
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
const TODAS = [0, 1, 2, 3, 4, 5].map((indice) => ({ indice }));
/** Fuerza y Control de Chakra 75, modificador 4: 24 de Gordura. */
const ATR = { FUE: 75, DES: 50, CCK: 75, INT: 75 };
const CUERPO = { salud: 30, velocidad: 10, tenketsu: 60, sigilo: 20 };

async function sala(especialidades: string[] = [], lejos = 1) {
  let n = 0;
  const sesion = new Proxy({}, { get: (_o, k) => async (...a: unknown[]) => (k === 'empezarMision' ? { id: `m${++n}`, tipo: a[1], rangoInicial: a[2], rangoFinal: a[2], estado: {} } : k === 'hechosDe' ? [] : { id: `x${++n}` }) }) as DatosSesion;
  const ramas = [1, 2, 3].map((rama) => ({ rama, nivel: 3, mejoras: TODAS }));
  const arboles = [
    { arbol: 'Akimichi', documento: 'clan-konoha-akimichi', ramas, especialidades },
    ...['Taijutsu', 'Defensivo', 'Bukijutsu', 'Resistencia'].map((arbol) => ({ arbol, documento: 'tecnicas-academia', ramas, especialidades: [] })),
  ];
  const ficha = { nombre: 'Cho Akimichi', aldea: 'KONOHA', clan: 'Akimichi', rango: 'ACADEMIA', exp: 20000, ryos: 0, bingo: 0, vidaActual: 500, chakraActual: 500, atributos: ATR, cuerpo: CUERPO, datos: { arboles, inventario: [] } };
  const partida = { id: 'p1', contadorAprendizaje: 0, diaMundo: 1, estacionMundo: 'PRIMAVERA', anioMundo: 100, misionActiva: null, borradorCreacion: null, ficha } as unknown as PartidaCargada;
  const estado: ContextoSesion = { mision: null, npcs: [], diario: [], historia: [], marcaBingo: 0, antecedentes: null };
  const ctx: ContextoHerramientas = { sesion, partida, estado, rutaDocs };
  const hs = herramientasSesion(ctx);
  const h = (nombre: string, e: object) => hs.find((x) => x.definicion.name === nombre)!.ejecutar(e) as Promise<Record<string, unknown>>;
  await h('empezar_mision', { tipo: 'ACADEMIA', rango: 'E' });
  await h('empezar_combate', { rivales: [{ nombre: 'Yami', miembros: 1, ...ATR, ...CUERPO }] });
  const c = estado.mision!.estado.combate as Combate;
  delete c.iniciativas;
  await h('escenario', { posiciones: [{ nombre: ficha.nombre, x: 0, y: 0 }, { nombre: 'Yami', x: 0, y: lejos }], elementos: [] });
  const [yo, yami] = [c.participantes.find((p) => p.esPJ)!, c.participantes.find((p) => p.nombre === 'Yami')!];
  for (const p of [yo, yami]) {
    Object.assign(p, { vida: 5000, vidaMax: 5000, chakra: 9000, chakraMax: 9000 });
    delete p.accionExtra;
  }
  return {
    c,
    yo,
    yami,
    gordura: () => yo.recursos!.Gordura!.valor,
    usa: (id: string, mas: object = {}) => h('usar_tecnica', { id, modo: 'activar', mejoras: [], extra: 0, motivo: 'x', ...mas }),
    acaba: (id: string) => h('desactivar_tecnica', { usuario: yo.nombre, id }),
    /** Un fuego de Yami con ese daño. */
    fuego: (valor: number, mas: object = {}) => registrarTecnica(yami, { id: 'KATO001R', nombre: 'Fuego', naturaleza: 'Katon', nivel: 1, efectos: [{ valor, tipo: 'de Daño' }], ...mas }, { combate: c }),
    pega: () => resolverAtaque(c, yo.nombre, 'Yami', 'ninguna') as { daño: number; resumen: string },
    recibe: (defensa: 'ninguna' | 'choque') => resolverAtaque(c, 'Yami', yo.nombre, defensa) as { daño: number; resumen: string },
    turno: () => {
      c.pendientes = [];
      return cerrarTurno(c);
    },
    enElMapa: () => panelCombate(c)!.mapa!.posiciones.find((p) => p.bando === 'pj')!,
    opciones: () => opcionesDeTurno(ficha as unknown as Parameters<typeof opcionesDeTurno>[0], c, rutaDocs),
  };
}
beforeEach(() => void vi.spyOn(Math, 'random').mockReturnValue(0.45));

const BUBUN = 'AKIM001R';
const NIKUDAN = 'AKIM002R';

describe('Gordura: apartada mientras dura el jutsu', () => {
  it('vuelve al acabarlo y al relanzarlo no se paga dos veces', async () => {
    const { gordura, usa, acaba } = await sala();
    await usa(BUBUN, { cantidad: 4 });
    expect(gordura()).toBe(20);
    await usa(BUBUN, { cantidad: 3 });
    expect(gordura()).toBe(21);
    await acaba(BUBUN);
    expect(gordura()).toBe(24);
  });

  it('comer no repone la que está metida en un jutsu: al acabar no pasa del máximo ni se queda corta', async () => {
    const { yo, gordura, usa, acaba } = await sala();
    await usa(BUBUN, { cantidad: 4 });
    yo.recursos!.Gordura!.valor = 5;
    await usa('AKIM003R');
    expect(gordura()).toBe(20);
    await acaba(BUBUN);
    expect(gordura()).toBe(24);
  });

  it('si pierde el choque pierde la Gordura; el Bubun sigue, sin lo que sumaba', async () => {
    const { yo, gordura, usa, fuego, recibe, acaba } = await sala();
    await usa(BUBUN, { cantidad: 4 });
    fuego(300);
    await usa('TAIJ001R', { reaccion: true });
    expect(recibe('choque').resumen).toMatch(/pierde los 4 de Gordura/);
    expect([gordura(), yo.mantenidas.map((m) => m.id)]).toEqual([20, [BUBUN]]);
    expect(yo.mantenidas[0]!.efectos!.filter((e) => /^de Daño a Taijutsu/.test(e.tipo)).map((e) => e.valor)).toEqual([8]);
    await acaba(BUBUN);
    expect(gordura()).toBe(20);
  });

  it('si gana el choque, la conserva', async () => {
    const { gordura, usa, fuego, recibe, acaba } = await sala();
    await usa(BUBUN, { cantidad: 4 });
    fuego(20);
    await usa('TAIJ001R', { reaccion: true });
    expect(recibe('choque').resumen).not.toMatch(/Gordura/);
    await acaba(BUBUN);
    expect(gordura()).toBe(24);
  });

  it('un Baika roto y un Nikudan que pierde el choque terminan y la pierden', async () => {
    const baika = await sala();
    await baika.usa(NIKUDAN, { variante: 'Baika', cantidad: 4 });
    baika.fuego(400);
    baika.recibe('ninguna');
    expect([baika.gordura(), baika.yo.mantenidas]).toEqual([20, []]);
    const rueda = await sala();
    rueda.fuego(300);
    await rueda.usa('DEFE003R', { reaccion: true });
    await rueda.usa(NIKUDAN, { variante: 'Nikudan Sensha', cantidad: 4, reaccion: true });
    expect(rueda.recibe('choque').resumen).toMatch(/termina/);
    expect([rueda.gordura(), rueda.yo.mantenidas]).toEqual([20, []]);
  });
});

describe('Gordura: 1 metro por punto', () => {
  it('el brazo del Bubun Baika llega 1 m más por punto, y sus mejoras de Rango suman', async () => {
    const { usa, pega, enElMapa } = await sala([], 6);
    await usa(BUBUN, { cantidad: 4 });
    expect(enElMapa().brazo).toEqual({ x: 0, y: 4 });
    await usa('TAIJ001R');
    expect(pega().daño).toBe(49);
    const corto = await sala([], 7);
    await corto.usa(BUBUN, { cantidad: 4 });
    await corto.usa('TAIJ001R');
    expect(corto.pega()).toMatchObject({ daño: 0, resumen: expect.stringMatching(/cuerpo a cuerpo/) });
    const conMejora = await sala([], 18);
    await conMejora.usa(BUBUN, { cantidad: 4, mejoras: [5] });
    await conMejora.usa('TAIJ001R');
    expect(conMejora.pega().daño).toBe(49);
  });

  it('en el Baika el cuerpo es más ancho en el mapa, y es más fácil darle', async () => {
    const { c, yo, usa, enElMapa, acaba, fuego, recibe } = await sala([], 6);
    const golpe = { id: 'TAIJ001R', naturaleza: 'Taijutsu' };
    fuego(50, golpe);
    expect(recibe('ninguna').daño).toBe(0);
    c.pendientes = [];
    await usa(NIKUDAN, { variante: 'Baika', cantidad: 4 });
    expect(enElMapa().crece).toBe(4);
    c.participantes.find((p) => p.nombre === 'Yami')!.pos = { x: 0, y: 4 };
    fuego(50, golpe);
    expect(recibe('ninguna').daño).toBe(50);
    await acaba(NIKUDAN);
    expect([enElMapa().crece, yo.recursos!.Gordura!.valor]).toEqual([undefined, 24]);
  });

  it('el Chō Harite y los demás Gigantes también se ven más grandes', async () => {
    const { usa, enElMapa } = await sala(['Chō Baika No Jutsu: Chō Harite']);
    await usa('AKIM201E');
    expect(enElMapa().crece).toBe(9.6);
  });
});

it('en las ventanas se elige cuánta Gordura, de ninguna a la que admite', async () => {
  const { yo, usa, opciones } = await sala();
  const de = async (id: string) => {
    const t = (await opciones()).tecnicas.find((x) => x.id === id)!;
    return (t.unidad ?? t.variantes?.[0]?.unidad)?.maximo;
  };
  expect([await de(BUBUN), await de(NIKUDAN), await de('AKIM003R')]).toEqual([4, 4, undefined]);
  const o = await opciones();
  expect(lanzarDelPlan(o, { id: BUBUN, cantidad: 1 })).toMatchObject({ cantidad: 1 });
  expect(lanzarDelPlan(o, { id: BUBUN, cantidad: 0 })).not.toHaveProperty('cantidad');
  expect(lanzarDelPlan(o, { id: BUBUN, cantidad: 5 })).toMatchObject({ motivo: expect.stringMatching(/de 0 a 4/) });
  // Relanzándolo cuenta la que ya tiene metida.
  await usa(BUBUN, { cantidad: 4 });
  yo.recursos!.Gordura!.valor = 0;
  expect(await de(BUBUN)).toBe(4);
  expect(dañoDe(yo.ultima!)).toBe(0);
});
