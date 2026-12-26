import { fileURLToPath } from 'node:url';
import { accionesDeLanza, cambiarTamano, cerrarTurno, dañoDe, mover, panelCombate, registrarTecnica, resolverAtaque, type Combate, type LanzaPlan } from '@shinobi/motor';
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
    regenera: () => h('regenerar_chakra', { participante: yo.nombre, tecnicas: [], doble: false }),
    cura: () => h('aplicar_curacion', { usuario: yo.nombre, objetivo: yo.nombre }),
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

describe('Chō Bubun Baika', () => {
  const CHO = ['Chō Bubun Baika No Jutsu'];
  it('admite hasta [MFUEx1] de Gordura de más por 10 de Chakra; sin ella, no', async () => {
    const { yo, gordura, usa, enElMapa } = await sala(CHO);
    await usa(BUBUN, { cantidad: 4 });
    const base = 9000 - yo.chakra;
    const antes = yo.chakra;
    await usa(BUBUN, { cantidad: 8 });
    expect([gordura(), antes - yo.chakra, enElMapa().brazo]).toEqual([16, base + 10, { x: 0, y: 8 }]);
    await expect(usa(BUBUN, { cantidad: 9 })).rejects.toThrow(/como mucho 8/);
    await expect((await sala()).usa(BUBUN, { cantidad: 5 })).rejects.toThrow(/como mucho 4/);
  });

  it('si la superan solo pierde la base, y una sola vez', async () => {
    const { yo, gordura, usa, fuego, recibe, acaba, turno } = await sala(CHO);
    await usa(BUBUN, { cantidad: 7 });
    for (const pierde of [true, false]) {
      fuego(300);
      await usa('TAIJ001R', { reaccion: true });
      expect(/pierde los 4 de Gordura/.test(recibe('choque').resumen)).toBe(pierde);
      expect(yo.mantenidas[0]!.efectos!.filter((e) => /^de Daño a Taijutsu/.test(e.tipo)).map((e) => e.valor)).toEqual([8, 3]);
      turno();
      turno();
    }
    await acaba(BUBUN);
    expect(gordura()).toBe(20);
  });

  it('con más de 5 metros sus golpes son de Gigante; el cuerpo, no', async () => {
    const esquiva = async (cantidad: number) => {
      const s = await sala(CHO);
      cambiarTamano(s.yami, 'gigante');
      Object.assign(s.yami, { esquiva: { potencial: 50, nivel: 5 } });
      await s.usa(BUBUN, { cantidad });
      await s.usa('TAIJ001R');
      expect([s.yo.tamano, s.yo.escudo ?? 0]).toEqual([undefined, 0]);
      return resolverAtaque(s.c, s.yo.nombre, 'Yami', 'esquiva') as { motivo?: string };
    };
    expect((await esquiva(5)).motivo).toMatch(/es Gigante: no puede esquivar/);
    expect((await esquiva(6)).motivo ?? '').not.toMatch(/Gigante/);
  });

  it('en las ventanas se ve cuánta admite de más y lo que cuesta', async () => {
    const o = await (await sala(CHO)).opciones();
    expect(o.tecnicas.find((t) => t.id === BUBUN)!.unidad).toMatchObject({ maximo: 8, deMas: { desde: 4, chakra: 10 } });
  });
});

describe('Bubun Sōsa', () => {
  const SOSA = ['Bubun Sōsa'];
  it('dos extremidades: paga los dos costes y suman en cada golpe; el alcance es el de la más larga', async () => {
    const golpe = async (mas: object) => {
      const s = await sala(SOSA);
      await s.usa(BUBUN, mas);
      const paga = 9000 - s.yo.chakra;
      const { porTurno } = s.yo.mantenidas[0]!;
      const { brazo } = s.enElMapa();
      await s.usa('TAIJ001R');
      return { paga, porTurno, brazo, daño: s.pega().daño, gordura: s.gordura() };
    };
    const una = await golpe({ cantidad: 4 });
    const dos = await golpe({ cantidad: 8, variante: 'Dos extremidades' });
    expect(dos).toEqual({ paga: una.paga * 2, porTurno: una.porTurno * 2, brazo: una.brazo, daño: una.daño + 12, gordura: 16 });
    await expect(golpe({ cantidad: 9, variante: 'Dos extremidades' })).rejects.toThrow(/como mucho 8/);
  });

  it('para moverse, +1 de Velocidad por punto; cambiar de forma solo cobra lo de más', async () => {
    const { yo, gordura, usa, enElMapa, acaba } = await sala(SOSA);
    const v = yo.cuerpoActual.velocidad;
    await usa(BUBUN, { cantidad: 4 });
    const una = 9000 - yo.chakra;
    await usa(BUBUN, { cantidad: 3, variante: 'Para moverse' });
    expect([9000 - yo.chakra, yo.cuerpoActual.velocidad, gordura(), enElMapa().brazo]).toEqual([una, v + 3, 21, undefined]);
    await usa(BUBUN, { cantidad: 8, variante: 'Dos extremidades' });
    expect([9000 - yo.chakra, yo.cuerpoActual.velocidad]).toEqual([una * 2, v]);
    await usa(BUBUN, { cantidad: 4 });
    expect(9000 - yo.chakra).toBe(una * 2);
    await acaba(BUBUN);
    expect([gordura(), yo.acciones ?? 0]).toEqual([24, 0]);
  });

  it('es instantáneo, también con el Taijutsu entablado', async () => {
    const { yo, yami, usa, opciones } = await sala(SOSA);
    Object.assign(yo, { entablado: 'Yami' });
    Object.assign(yami, { entablado: yo.nombre });
    await usa(BUBUN, { cantidad: 4 });
    expect(yo.acciones ?? 0).toBe(0);
    expect(accionesDeLanza(lanzarDelPlan(await opciones(), { id: BUBUN, variante: 'Dos extremidades' }) as LanzaPlan)).toBe(0);
    const sin = await sala();
    await sin.usa(BUBUN);
    expect(sin.yo.acciones).toBe(1);
  });

  it('con Chō Bubun, cada extremidad paga lo suyo; en las ventanas salen las tres formas', async () => {
    const { yo, usa, opciones } = await sala([...SOSA, 'Chō Bubun Baika No Jutsu']);
    const formas = async () => (await opciones()).tecnicas.find((t) => t.id === BUBUN)!.variantes!;
    const antes = await formas();
    expect(antes.map((x) => [x.nombre, x.unidad!.maximo, x.unidad!.deMas!.chakra])).toEqual([['Una extremidad', 8, 10], ['Dos extremidades', 16, 20], ['Para moverse', 8, 10]]);
    await usa(BUBUN, { cantidad: 16, variante: 'Dos extremidades' });
    expect(9000 - yo.chakra).toBe(antes[1]!.chakra + 20);
    expect((await formas()).map((x) => x.chakra + x.unidad!.deMas!.chakra)).toEqual([0, 0, 0]);
  });
});

describe('Chō Mōdo', () => {
  const MODO = 'AKIM101E';
  it('vuela, y sus jutsus van con la Gordura máxima sin gastarla ni cambiar de tamaño', async () => {
    const { yo, gordura, usa, pega, enElMapa } = await sala(['Chō Mōdo'], 6);
    await usa(MODO);
    expect(enElMapa().vuela).toBe(true);
    await usa(BUBUN);
    expect([gordura(), enElMapa().brazo]).toEqual([24, undefined]);
    await usa('TAIJ001R');
    expect(pega().daño).toBe(49);
    yo.acciones = 0;
    await usa(NIKUDAN, { variante: 'Baika' });
    expect([gordura(), enElMapa().crece, yo.mantenidas.find((m) => m.id === NIKUDAN)!.gorduraLibre]).toEqual([24, undefined, 4]);
  });

  it('al acabar pierde 1 por turno que duró, y sus jutsus la Gordura prestada', async () => {
    const { yo, gordura, usa, turno, acaba, enElMapa } = await sala(['Chō Mōdo']);
    await usa(MODO);
    await usa(BUBUN);
    turno();
    turno();
    expect(gordura()).toBe(24);
    await acaba(MODO);
    expect([gordura(), enElMapa().vuela]).toEqual([22, undefined]);
    expect(yo.mantenidas[0]!.efectos!.filter((e) => /^de Daño a Taijutsu/.test(e.tipo)).map((e) => e.valor)).toEqual([8]);
    await acaba(BUBUN);
    expect(gordura()).toBe(22);
  });

  it('en negativo pierde Salud cada turno hasta recuperarla', async () => {
    const { yo, gordura, usa, turno, acaba } = await sala(['Chō Mōdo']);
    yo.recursos!.Gordura!.valor = 1;
    await usa(MODO);
    for (let i = 0; i < 3; i += 1) turno();
    await acaba(MODO);
    expect(gordura()).toBe(-2);
    const salud = yo.cuerpoActual.salud;
    turno();
    expect(yo.cuerpoActual.salud).toBe(salud - 1);
    await usa('AKIM003R');
    turno();
    expect([gordura() >= 0, yo.cuerpoActual.salud]).toEqual([true, salud - 1]);
  });

  it('en las ventanas, la Gordura solo se elige si puede poner de más', async () => {
    const unidad = async (esp: string[]) => {
      const s = await sala(esp);
      s.yo.recursos!.Gordura!.valor = 2;
      await s.usa(MODO);
      return (await s.opciones()).tecnicas.find((t) => t.id === BUBUN)!.unidad;
    };
    expect(await unidad(['Chō Mōdo'])).toMatchObject({ minimo: 4, maximo: 4 });
    expect(await unidad(['Chō Mōdo', 'Chō Bubun Baika No Jutsu'])).toMatchObject({ minimo: 4, maximo: 8 });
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

describe('Nikudan Sensha: rueda en línea recta y golpea a todos los de esa línea', () => {
  const RUEDA = 'Nikudan Sensha';
  /** Yami a 6 m, Ren a 12 y Aoi a 5 de la línea. */
  const linea = async (especialidades: string[] = []) => {
    const x = await sala(especialidades, 6);
    const otro = (nombre: string, pos: { x: number; y: number }) => {
      const p = Object.assign(structuredClone(x.yami), { nombre, pos });
      x.c.participantes.push(p);
      return p;
    };
    const contra = (quien: string, defensa: 'ninguna' | 'bloqueo' = 'ninguna') => resolverAtaque(x.c, x.yo.nombre, quien, defensa) as { daño: number; resumen: string; motivo?: string };
    const bloquea = (resistencia: number) => (x.yami.bloqueo = { resistencia } as never);
    const parte = () => x.yo.mantenidas.find((m) => m.id === NIKUDAN)?.forma;
    return { ...x, ren: otro('Ren', { x: 0, y: 12 }), aoi: otro('Aoi', { x: 2.5, y: 8 }), contra, bloquea, parte };
  };

  it('la Gordura le da Velocidad y ensancha la línea; acaba al final y sigue rodando', async () => {
    const { c, yo, usa, contra, turno, parte } = await linea();
    await usa(NIKUDAN, { variante: RUEDA, cantidad: 4, centro: '0, 20' });
    // Velocidad 10 + 4: 7 m por segundo; expandirse gasta otra acción.
    expect([yo.cuerpoActual.velocidad, yo.acciones, yo.ultima!.taladro]).toEqual([14, 2, expect.objectContaining({ segundos: 3, largo: 21, radio: 3 })]);
    expect([contra('Yami').daño, contra('Aoi').daño, contra('Ren').daño]).toEqual([79, 79, 79]);
    expect(contra('Yami').motivo).toMatch(/una sola vez/);
    cerrarTurno(c);
    expect([yo.pos!.y > 20, parte(), yo.cuerpoActual.velocidad]).toEqual([true, RUEDA, 14]);
    turno();
  });

  it('sin Gordura, la línea es la de un cuerpo normal', async () => {
    const { usa, contra } = await linea();
    await usa(NIKUDAN, { variante: RUEDA, centro: '0, 20' });
    expect(contra('Aoi').daño ?? 0).toBe(0);
  });

  it('mantenido, embiste otra vez con lo mismo: 1 acción, sin más Chakra ni Gordura', async () => {
    const { c, yo, usa, gordura, contra } = await linea();
    await usa(NIKUDAN, { variante: RUEDA, cantidad: 4, centro: '0, 20' });
    for (const q of ['Yami', 'Aoi', 'Ren']) contra(q);
    cerrarTurno(c);
    const chakra = yo.chakra;
    await usa(NIKUDAN, { variante: RUEDA, centro: '0, 0' });
    expect([yo.chakra, gordura(), yo.acciones, yo.cuerpoActual.velocidad]).toEqual([chakra, 20, 1, 14]);
    // El empujón sacó a Aoi de la línea.
    expect(['Ren', 'Yami'].map((q) => contra(q).daño)).toEqual([79, 79]);
  });

  it('desde el Baika, o con Shintai Kanri, 1 acción; y no se paga dos veces', async () => {
    const { yo, usa, gordura } = await linea();
    await usa(NIKUDAN, { variante: 'Baika', cantidad: 4 });
    const chakra = yo.chakra;
    await usa(NIKUDAN, { variante: RUEDA, centro: '0, 20' });
    expect([yo.chakra, yo.acciones, gordura(), dañoDe(yo.ultima!), yo.armaduras ?? []]).toEqual([chakra, 2, 20, 79, []]);
    const con = await linea(['Shintai Kanri']);
    await con.usa(NIKUDAN, { variante: RUEDA, centro: '0, 20' });
    expect(con.yo.acciones).toBe(1);
  });

  it('quien lo bloquea recibe un segundo impacto con la mitad; si aguanta, lo frena y vuelve al Baika', async () => {
    const { c, yo, yami, usa, contra, bloquea, parte, gordura } = await linea();
    bloquea(500);
    await usa(NIKUDAN, { variante: RUEDA, cantidad: 4, centro: '0, 20' });
    expect(contra('Yami', 'bloqueo')).toMatchObject({ daño: 39, resumen: expect.stringMatching(/segundo impacto/) });
    expect(yami.vida).toBe(5000 - 39);
    cerrarTurno(c);
    expect([parte(), yo.cuerpoActual.velocidad, gordura(), yo.armaduras?.[0]?.valor, yo.pos!.y < 6]).toEqual(['Baika', 10, 20, 79, true]);
  });

  it('si rompe el Bloqueo, le llega lo que sobra y la mitad, y sigue con lo que le queda', async () => {
    const { usa, contra, bloquea, parte } = await linea();
    bloquea(20);
    await usa(NIKUDAN, { variante: RUEDA, cantidad: 4, centro: '0, 20' });
    expect(contra('Yami', 'bloqueo').daño).toBe(59 + 39);
    expect([contra('Aoi').daño, contra('Ren').daño, parte()]).toEqual([59, 59, RUEDA]);
  });

  it('empuja 1 m por punto de Gordura, y 1 como poco; solo lo resiste quien lo bloquea entero y es igual de rápido', async () => {
    const con = async (cantidad: number, resistencia?: number, velocidad = 10) => {
      const { yami, usa, contra, bloquea } = await linea();
      yami.cuerpoActual.velocidad = velocidad;
      if (resistencia) bloquea(resistencia);
      await usa(NIKUDAN, { variante: RUEDA, ...(cantidad ? { cantidad } : {}), centro: '0, 20' });
      contra('Yami', resistencia ? 'bloqueo' : 'ninguna');
      return yami.pos!.y;
    };
    expect([await con(4), await con(0)]).toEqual([10, 7]);
    // Rodando va a 14 de Velocidad.
    expect([await con(4, 500, 13), await con(4, 500, 14), await con(4, 20, 14)]).toEqual([10, 6, 10]);
  });

  it('al volver al Baika tiene la Resistencia que le quedaba', async () => {
    const { yo, usa, fuego, recibe } = await linea();
    await usa(NIKUDAN, { variante: 'Baika', cantidad: 4 });
    fuego(30);
    recibe('ninguna');
    await usa(NIKUDAN, { variante: RUEDA, centro: '0, 20' });
    await usa(NIKUDAN, { variante: 'Baika' });
    expect(yo.armaduras?.[0]?.valor).toBe(49);
  });

  it('Chō Nikudan Sensha: +1 de Daño por punto de Velocidad, con la de la Gordura, también en la siguiente embestida', async () => {
    const { c, yo, yami, usa, contra } = await linea(['Chō Nikudan Sensha']);
    await usa(NIKUDAN, { variante: RUEDA, cantidad: 4, centro: '0, 20' });
    expect(dañoDe(yo.ultima!)).toBe(79 + 14);
    expect(contra('Yami').daño).toBe(93);
    expect(yami.efectos.find((e) => e.nombre === 'Lesión')).toMatchObject({ valor: 4 });
    c.pendientes = [];
    cerrarTurno(c);
    await usa(NIKUDAN, { variante: RUEDA, centro: '0, 0' });
    expect(dañoDe(yo.ultima!)).toBe(79 + 14);
  });

  it('en el Baika ni se desplaza ni usa manos ni piernas; con Shintai Kanri, solo no se desplaza', async () => {
    const { c, yo, usa } = await linea();
    await usa(NIKUDAN, { variante: 'Baika' });
    await expect(usa('TAIJ001R')).rejects.toThrow(/manos ni piernas/);
    await expect(usa('DEFE002R')).rejects.toThrow(/manos ni piernas/);
    expect(mover(c, yo.nombre, { hacia: 'Yami', segundos: 1 })).toEqual({ motivo: expect.stringMatching(/no se puede desplazar/) });
    const con = await linea(['Shintai Kanri']);
    await con.usa(NIKUDAN, { variante: 'Baika' });
    await con.usa('TAIJ001R');
    expect(mover(con.c, con.yo.nombre, { hacia: 'Yami', segundos: 1 })).toHaveProperty('motivo');
    await con.usa(NIKUDAN, { variante: RUEDA, centro: '0, 20' });
    await expect(con.usa('TAIJ001R')).rejects.toThrow(/manos ni piernas/);
  });

  it('en las ventanas: hacia dónde, hasta dónde y con qué ancho según la Gordura', async () => {
    const { yo, usa, opciones } = await linea();
    const de = async () => (await opciones()).tecnicas.find((t) => t.id === NIKUDAN)!.variantes!.find((v) => v.nombre === RUEDA);
    expect(await de()).toMatchObject({ apunta: true, recta: true, expande: true, alcance: 15, unidad: { minimo: 0, maximo: 4, porUnidad: { alcance: 1.5, ancho: 0.5 } } });
    const plan = lanzarDelPlan(await opciones(), { id: NIKUDAN, variante: RUEDA, cantidad: 4, hacia: { x: 0, y: 14 } }) as LanzaPlan;
    expect([plan.alcance, accionesDeLanza(plan)]).toEqual([21, 2]);
    await usa(NIKUDAN, { variante: 'Baika', cantidad: 4 });
    expect(await de()).toMatchObject({ chakra: 0, alcance: 21, ancho: 3 });
    yo.segundosMovidos = 3;
    expect(await de()).toBeUndefined();
  });
});

const SHOKUJI = 'AKIM003R';
const PILDORA = 'AKIM301E';

describe('Shokuji No Jutsu: comer en combate', () => {
  it('recupera la Gordura perdida; con ella al máximo, ese turno regenera el doble', async () => {
    const { yo, gordura, usa, turno, regenera } = await sala();
    yo.recursos!.Gordura!.valor = 3;
    await usa(SHOKUJI);
    expect(gordura()).toBe(24);
    yo.chakra = 1000;
    await regenera();
    expect(yo.chakra).toBe(1240);
    turno();
    turno();
    yo.chakra = 1000;
    await usa(SHOKUJI);
    await regenera();
    expect(yo.chakra).toBe(990 + 480);
    turno();
    yo.chakra = 1000;
    await regenera();
    expect(yo.chakra).toBe(1240);
  });

  it('si ya había regenerado, al comer lleno recupera la otra mitad; la metida en un jutsu no está perdida', async () => {
    const { yo, usa, regenera } = await sala();
    await usa(BUBUN, { cantidad: 4 });
    yo.chakra = 1000;
    await regenera();
    await usa(SHOKUJI);
    expect(yo.chakra).toBe(1000 + 240 - 10 + 240);
  });

  it('Kuishinbō: 10 de Chakra más y [MCCKx1] de Salud dos turnos; al volver a comer se renueva', async () => {
    const { yo, usa, turno } = await sala(['Kuishinbō', 'Sokuseki']);
    await usa(SHOKUJI);
    expect(yo.chakra).toBe(8990);
    expect(yo.cuerpoActual.salud).toBe(34);
    turno();
    expect(yo.cuerpoActual.salud).toBe(34);
    await usa(SHOKUJI);
    expect(yo.cuerpoActual.salud).toBe(34);
    turno();
    expect(yo.cuerpoActual.salud).toBe(34);
    turno();
    expect(yo.cuerpoActual.salud).toBe(30);
  });

  it('Sokuseki: más Gordura, comer sin mejoras es gratis y sin esperar el cooldown cuesta 10', async () => {
    const { yo, gordura, usa, turno } = await sala(['Sokuseki']);
    expect(gordura()).toBe(28);
    await usa(SHOKUJI);
    expect(yo.chakra).toBe(9000);
    turno();
    await usa(SHOKUJI);
    expect(yo.chakra).toBe(8990);
    turno();
    turno();
    await usa(SHOKUJI, { mejoras: [0] });
    expect(yo.chakra).toBe(8970);
  });

  it('sin Sokuseki espera el cooldown; Kuishinbō y Sokuseki no se lanzan', async () => {
    const { usa, turno, opciones } = await sala(['Kuishinbō', 'Sokuseki']);
    await expect(usa('AKIM302E')).rejects.toThrow(/actúa sola/);
    await expect(usa('AKIM303E')).rejects.toThrow(/actúa sola/);
    expect((await opciones()).tecnicas.filter((t) => /^AKIM30[23]E$/.test(t.id))).toEqual([]);
    const otra = await sala();
    await otra.usa(SHOKUJI);
    otra.turno();
    await expect(otra.usa(SHOKUJI)).rejects.toThrow(/cooldown/);
    turno();
  });

  it('con las mejoras de Resistencia, para el daño hasta que se gasta; al volver a comer se renueva', async () => {
    const { yo, usa, turno, fuego, recibe } = await sala(['Sokuseki']);
    await usa(SHOKUJI, { mejoras: [1] });
    expect(yo.escudo).toBe(8);
    turno();
    await usa(SHOKUJI, { mejoras: [1] });
    expect(yo.escudo).toBe(8);
    const vida = yo.vida;
    fuego(30);
    recibe('ninguna');
    expect(yo.vida).toBe(vida - 22);
    expect(yo.escudo).toBe(0);
  });

  it('con las mejoras de Curación, comer también cura', async () => {
    const { yo, usa, cura } = await sala();
    yo.vida = 100;
    await usa(SHOKUJI, { mejoras: [3] });
    await cura();
    expect(yo.vida).toBeGreaterThan(100);
  });

  it('en las ventanas sale lo que cuesta', async () => {
    const { usa, turno, opciones } = await sala(['Kuishinbō', 'Sokuseki']);
    const cuesta = async () => (await opciones()).tecnicas.find((t) => t.id === SHOKUJI);
    expect(await cuesta()).toMatchObject({ chakra: 10 });
    await usa(SHOKUJI);
    turno();
    expect(await cuesta()).toMatchObject({ chakra: 20 });
    expect((await cuesta())!.motivo).toBeUndefined();
  });
});

describe('Sanshoku No Ganyaku: las tres píldoras', () => {
  it('en las ventanas se elige la especialidad que da la que toca', async () => {
    const { yo, usa, opciones } = await sala(['Sanshoku No Ganyaku', 'Chō Mōdo']);
    const formas = async () => (await opciones()).tecnicas.find((t) => t.id === PILDORA)?.variantes?.map((v) => v.nombre);
    expect(await formas()).toEqual(['Verde · Chō Bubun Baika No Jutsu', 'Verde · Bubun Sōsa', 'Verde · Chō Baika No Jutsu: Chō Harite', 'Verde · Chō Nikudan Sensha', 'Verde · Shintai Kanri']);
    await usa(PILDORA, { variante: 'Verde · Bubun Sōsa' });
    expect(yo.especialidades).toContain('AKIM103E');
    expect((await formas())![0]).toBe('Amarilla · Chō Bubun Baika No Jutsu');
    expect((await opciones()).tecnicas.find((t) => t.id === BUBUN)!.variantes).toHaveLength(3);
  });

  it('la especialidad prestada se lanza, y se acaba con la píldora', async () => {
    const { yo, gordura, usa, turno, opciones } = await sala(['Sanshoku No Ganyaku']);
    await expect(usa('AKIM101E')).rejects.toThrow(/no ha aprendido/);
    await usa(PILDORA, { variante: 'verde', con: ['AKIM101E'] });
    expect((await opciones()).tecnicas.some((t) => t.id === 'AKIM101E')).toBe(true);
    await usa('AKIM101E');
    const puesta = () => yo.mantenidas.some((m) => m.id === 'AKIM101E');
    expect(puesta()).toBe(true);
    for (let i = 0; i < 4; i++) turno();
    expect(puesta()).toBe(false);
    expect(gordura()).toBeLessThanOrEqual(0);
    await expect(usa('AKIM101E')).rejects.toThrow(/no ha aprendido/);
  });

  it('no vale una de la rama del Shokuji ni de otro árbol, y hay que decir cuál', async () => {
    const { usa } = await sala(['Sanshoku No Ganyaku']);
    await expect(usa(PILDORA, { variante: 'verde' })).rejects.toThrow(/qué especialidad/);
    await expect(usa(PILDORA, { variante: 'verde', con: ['AKIM302E'] })).rejects.toThrow(/no sea de la rama/);
    await expect(usa(PILDORA, { variante: 'verde', con: ['TAIJ101E'] })).rejects.toThrow(/Akimichi/);
    await expect(usa(PILDORA, { variante: 'roja · Chō Mōdo' })).rejects.toThrow(/orden/);
    await expect(usa(PILDORA, { variante: 'verde', con: ['AKIM101E'], mejoras: [0] })).rejects.toThrow(/no llevan mejoras/);
  });
});
