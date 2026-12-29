import { fileURLToPath } from 'node:url';
import { accionesLibres, cerrarTurno, dañoDe, dibujoDe, enTrayectoria, entablarTaijutsu, metrosPorSegundo, motivoCooldown, mover, ninkenDe, panelCombate, type Combate, type MejoraAlfa } from '@shinobi/motor';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ContextoSesion, DatosSesion } from './datos-sesion.js';
import type { PartidaCargada } from './datos.js';
import { herramientasSesion, type ContextoHerramientas } from './herramientas/sesion.js';
import { leerNinken, ninkenParaApp } from './ninken.js';
import { opcionesDeTurno } from './tecnicas-combate.js';

/** Las ramas del clan Inuzuka como las usa el narrador, entrando por empezar_combate (Ivan, 26-12-2026). */
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
const TODAS = [0, 1, 2, 3, 4, 5].map((indice) => ({ indice }));
/** Fuerza 75, modificador 4; Destreza 50, modificador 3. */
const ATR = { FUE: 75, DES: 50, CCK: 75, INT: 75 };
const CUERPO = { salud: 30, velocidad: 10, tenketsu: 60, sigilo: 20 };

async function sala(especialidades: string[] = [], alfa?: MejoraAlfa, npcs: object[] = []) {
  let n = 0;
  const sesion = new Proxy({}, { get: (_o, k) => async (...a: unknown[]) => (k === 'empezarMision' ? { id: `m${++n}`, tipo: a[1], rangoInicial: a[2], rangoFinal: a[2], estado: {} } : k === 'hechosDe' ? [] : { id: `x${++n}` }) }) as DatosSesion;
  const ramas = [1, 2, 3].map((rama) => ({ rama, nivel: 3, mejoras: TODAS }));
  const arboles = [
    { arbol: 'Inuzuka', documento: 'clan-konoha-inuzuka', ramas, especialidades },
    ...['Taijutsu', 'Defensivo', 'Bukijutsu', 'Resistencia'].map((arbol) => ({ arbol, documento: 'tecnicas-academia', ramas, especialidades: [] })),
  ];
  const ficha = { nombre: 'Kiba Inuzuka', aldea: 'KONOHA', clan: 'Inuzuka', rango: 'ACADEMIA', exp: 20000, ryos: 0, bingo: 0, vidaActual: 500, chakraActual: 500, atributos: ATR, cuerpo: CUERPO, datos: { arboles, inventario: [], ninken: [{ nombre: 'Akamaru', aspecto: '', ...(alfa ? { alfa: { mejora: alfa, nombre: 'Lobo gris', descripcion: '' } } : {}) }] } };
  const partida = { id: 'p1', contadorAprendizaje: 0, diaMundo: 1, estacionMundo: 'PRIMAVERA', anioMundo: 100, misionActiva: null, borradorCreacion: null, ficha } as unknown as PartidaCargada;
  const estado: ContextoSesion = { mision: null, npcs: npcs as ContextoSesion['npcs'], diario: [], historia: [], marcaBingo: 0, antecedentes: null };
  const ctx: ContextoHerramientas = { sesion, partida, estado, rutaDocs };
  const hs = herramientasSesion(ctx);
  const h = (nombre: string, e: object) => hs.find((x) => x.definicion.name === nombre)!.ejecutar(e) as Promise<Record<string, unknown>>;
  await h('empezar_mision', { tipo: 'ACADEMIA', rango: 'E' });
  await h('empezar_combate', { rivales: [{ nombre: 'Yami', miembros: 1, ...ATR, ...CUERPO }] });
  const c = estado.mision!.estado.combate as Combate;
  delete c.iniciativas;
  await h('escenario', { posiciones: [{ nombre: 'Kiba Inuzuka', x: 0, y: 0 }, { nombre: 'Yami', x: 0, y: 1 }], elementos: [] });
  const [yo, yami] = [c.participantes.find((p) => p.esPJ)!, c.participantes.find((p) => p.nombre === 'Yami')!];
  for (const p of [yo, yami]) Object.assign(p, { vida: 5000, vidaMax: 5000, chakra: 9000, chakraMax: 9000 });
  delete yo.accionExtra;
  delete yami.accionExtra;
  return {
    c,
    yo,
    yami,
    perro: ninkenDe(c, yo)[0]!,
    h,
    combate: () => estado.mision!.estado.combate as Combate,
    usa: (id: string, mas: object = {}) => h('usar_tecnica', { id, modo: 'activar', mejoras: [], extra: 0, motivo: 'x', ...mas }),
    turno: () => {
      c.pendientes = [];
      return cerrarTurno(c);
    },
    formas: async (id: string) => (await opcionesDeTurno(ficha as unknown as Parameters<typeof opcionesDeTurno>[0], c, rutaDocs)).tecnicas.find((t) => t.id === id)!,
  };
}
beforeEach(() => void vi.spyOn(Math, 'random').mockReturnValue(0.45));

const SHIKYAKU = 'INUZ001R';
const sangra = (r: Record<string, unknown>) => (r.efectos as string[]).filter((e) => /Sangrado$/.test(e));

describe('Kirisaku No Inuzuka', () => {
  it('cambiar de postura gasta 1 acción y solo el Chakra de las mejoras, una vez por turno, sin mantenimiento', async () => {
    const { yo, usa, turno, formas, h } = await sala(['Kirisaku No Inuzuka']);
    const chakra = yo.chakra;
    expect((await formas(SHIKYAKU)).variantes!.map((v) => [v.nombre, v.chakra])).toEqual([['Shikyaku activo', 20], ['Postura a cuatro patas', 0]]);
    await usa(SHIKYAKU, { variante: 'Postura a cuatro patas', mejoras: [3] });
    expect([chakra - yo.chakra, yo.acciones, yo.cuerpoActual.velocidad]).toEqual([15, 1, 13]);
    await expect(usa(SHIKYAKU, { variante: 'Postura humana' })).rejects.toThrow(/una vez por turno/);
    await expect(h('desactivar_tecnica', { usuario: yo.nombre, id: SHIKYAKU })).rejects.toThrow(/Postura humana/);
    const antes = yo.chakra;
    turno();
    expect(yo.chakra).toBe(antes);
    expect((await formas(SHIKYAKU)).variantes!.map((v) => v.nombre)).toEqual(['Shikyaku activo', 'Postura humana']);
    await usa(SHIKYAKU, { variante: 'Postura humana' });
    expect([yo.acciones, yo.mantenidas, yo.cuerpoActual.velocidad, yo.cooldowns[SHIKYAKU], yo.chakra]).toEqual([1, [], 10, undefined, antes]);
    expect((await formas(SHIKYAKU)).motivo).toMatch(/una vez por turno/);
    turno();
    await usa(SHIKYAKU, { variante: 'Postura a cuatro patas' });
  });

  it('sangra también en postura humana, sin mejoras; activo, [MFUEx1] más', async () => {
    const { yo, usa, turno } = await sala(['Kirisaku No Inuzuka']);
    const golpe = async () => {
      await usa('TAIJ001R', { mejoras: [0] });
      return yo.ultima!.efectos.filter((e) => e.tipo === 'de Sangrado').reduce((s, e) => s + (e.valor ?? 0), 0);
    };
    expect(await golpe()).toBe(3);
    turno();
    turno();
    await usa(SHIKYAKU, { variante: 'Postura a cuatro patas', mejoras: [3] });
    expect(await golpe()).toBe(6);
    turno();
    turno();
    const chakra = yo.chakra;
    await usa(SHIKYAKU);
    expect(chakra - yo.chakra).toBe(20);
    expect(await golpe()).toBe(7);
  });

  it('sin la especialidad no hay posturas ni Sangrado en la humana', async () => {
    const { usa, yo, formas } = await sala();
    expect((await formas(SHIKYAKU)).variantes).toBeUndefined();
    expect(sangra(await usa('TAIJ001R', { mejoras: [0] }))).toEqual([]);
    expect(yo.ultima!.efectos.some((e) => e.tipo === 'de Sangrado')).toBe(false);
  });
});

describe('Jinjū Konbi Henge: Sōtōrō', () => {
  it('no es un ataque; suma a los Taijutsu su Velocidad base más la que gana, y Sangrado; las reducciones no la frenan', async () => {
    const { c, yo, usa } = await sala(['Jinjū Konbi Henge: Sōtōrō']);
    await usa('INUZ102E');
    await usa('INUZ103E', { variante: 'Sotoro' });
    expect(c.pendientes ?? []).toEqual([]);
    // 10 de base, 6 de la forma ([MDESx2]) y 5 por ser Gigante.
    expect([yo.tamano, metrosPorSegundo(yo)]).toEqual(['gigante', 10.5]);
    yo.cuerpoActual.velocidad -= 8;
    expect(metrosPorSegundo(yo)).toBe(10.5);
    await usa('TAIJ001R');
    expect(yo.ultima!.efectos).toEqual(expect.arrayContaining([{ valor: 16, tipo: 'de Daño' }, { valor: 6, tipo: 'de Sangrado' }]));
  });

  it('solo técnicas del clan, Taijutsu y defensa, y no entabla', async () => {
    const { c, yo, usa } = await sala(['Jinjū Konbi Henge: Sōtōrō']);
    await usa('INUZ102E');
    await usa('INUZ103E', { variante: 'Sotoro' });
    for (const id of ['BUKI001R', 'KATO001R', 'TAIJ101B']) expect(motivoCooldown(yo, id), id).toMatch(/fundido en un lobo/);
    for (const id of ['INUZ003R', 'TAIJ001R', 'DEFE001R']) expect(motivoCooldown(yo, id), id).toBeNull();
    expect(entablarTaijutsu(c, yo.nombre, 'Yami')).toEqual({ motivo: expect.stringMatching(/no entabla/) });
  });

  it('antes hay que transformar al Ninken: 1 acción y 20 de Chakra más, aunque no tenga Ninken Jūjin Bunshin', async () => {
    const { yo, usa, perro, turno } = await sala(['Jinjū Konbi Henge: Sōtōrō']);
    await expect(usa('INUZ103E', { variante: 'Sotoro' })).rejects.toThrow(/transformar a su Ninken/);
    const chakra = yo.chakra;
    await usa('INUZ102E');
    await expect(usa('INUZ102E')).rejects.toThrow(/ya está transformado/);
    await usa('INUZ103E', { variante: 'Sotoro' });
    expect([yo.acciones, chakra - yo.chakra, perro.invocacion!.ninken!.copia]).toEqual([2, 50, undefined]);
    // Fundidos solo paga el lobo: 20 por turno.
    turno();
    expect(chakra - yo.chakra).toBe(70);
    await expect((await sala()).usa('INUZ102E')).rejects.toThrow(/no ha aprendido/);
  });

  it('el Gatsūga no suma otra vez la Velocidad', async () => {
    const { yo, usa, perro } = await sala(['Jinjū Konbi Henge: Sōtōrō']);
    await usa('INUZ102E');
    await usa('INUZ103E', { variante: 'Sotoro' });
    await usa('INUZ003R', { variante: 'Gatsūga' });
    const daño = yo.ultima!.efectos.filter((e) => e.tipo === 'de Daño').reduce((s, e) => s + (e.valor ?? 0), 0);
    expect(daño).toBe(yo.ultima!.dañoBase);
    expect(perro.invocacion!.ninken!.fundido).toBe(true);
  });
});

describe('Yoshi No Ko', () => {
  const unidos = async (tamano: 'pequeño' | 'mediano' | 'grande') => {
    const x = await sala();
    x.perro.invocacion!.ninken!.tamano = tamano;
    expect((await x.formas('INUZ002R')).ofensiva).toBeUndefined();
    await x.usa('INUZ002R');
    return x;
  };

  it('la Velocidad según el tamaño: la suya, con uno pequeño; +Mod. con uno mediano; +Mod. ×2 montado en uno grande', async () => {
    expect((await unidos('pequeño')).yo.cuerpoActual.velocidad).toBe(10);
    expect((await unidos('mediano')).yo.cuerpoActual.velocidad).toBe(13);
    const { yo, usa, c } = await unidos('grande');
    expect([yo.cuerpoActual.velocidad, (c.pendientes ?? []).length]).toEqual([16, 0]);
    // Los golpes de Taijutsu llevan sus [MDESx1] de Daño.
    await usa('TAIJ001R');
    const sola = await sala();
    await sola.usa('TAIJ001R');
    expect(dañoDe(yo.ultima!) - dañoDe(sola.yo.ultima!)).toBe(3);
  });

  it('sus golpes llevan el Sangrado del Ninken, que se suma al del Shikyaku', async () => {
    const x = await unidos('mediano');
    const sangrado = async () => {
      await x.usa('TAIJ001R');
      return x.yo.ultima!.efectos.filter((e) => /^de Sangrado$/.test(e.tipo)).reduce((s, e) => s + e.valor!, 0);
    };
    expect(await sangrado()).toBe(3);
    x.turno();
    x.turno();
    await x.usa(SHIKYAKU);
    expect(await sangrado()).toBe(6);
  });

  it('van juntos: el Ninken se mueve con su dueño y no por su cuenta, y si cae se acaba', async () => {
    const { c, yo, perro, turno, formas } = await unidos('grande');
    expect(accionesLibres(perro)).toBe(1); // conserva su acción
    expect(mover(c, perro.nombre, { punto: { x: 3, y: 0 }, segundos: 1 })).toMatchObject({ motivo: expect.stringMatching(/va unido/) });
    expect(mover(c, yo.nombre, { punto: { x: -7, y: 0 }, segundos: 1 })).toHaveProperty('resumen');
    expect(Math.hypot(perro.pos!.x - yo.pos!.x, perro.pos!.y - yo.pos!.y)).toBeLessThanOrEqual(2);
    perro.vida = 0;
    turno();
    expect([yo.mantenidas.some((m) => m.id === 'INUZ002R'), yo.cuerpoActual.velocidad]).toEqual([false, 10]);
    expect((await formas('INUZ002R')).motivo).toMatch(/ningún Ninken en pie/);
  });
});

describe('El rastro de Yoshi No Ko', () => {
  const oler = { accion: 'olfatear', personaje: 'Akamaru', objetivo: 'Yami' };

  it('hay que tener al rival o un arma suya a 2 m, o haberlo mordido; o llevar una muestra', async () => {
    const { h, perro, yami, turno } = await sala();
    yami.pos = { x: 0, y: 12 };
    await expect(h('herramienta', oler)).rejects.toThrow(/no tiene una muestra/);
    expect((await h('herramienta', { ...oler, herramienta: 'un trozo de su capa' })).resumen).toMatch(/un trozo de su capa de Yami/);
    delete perro.invocacion!.ninken!.rastro;
    turno();
    perro.invocacion!.ninken!.mordidos = ['Yami'];
    expect((await h('herramienta', oler)).resumen).toMatch(/tendrá su rastro/);
    expect(perro.acciones).toBe(1);
  });

  it('al morder se queda con su olor', async () => {
    const { h, perro, c, yo } = await sala();
    perro.pos = { x: 1, y: 1 };
    await h('tecnica_npc', { npc: 'Akamaru', id: 'TAIJ001R', modo: 'activar', mejoras: [], nivel: 1 });
    await h('resolver_ataque', { atacante: 'Akamaru', objetivo: 'Yami', defensa: 'ninguna' });
    expect(perro.invocacion!.ninken!.mordidos).toEqual(['Yami']);
    expect([c.participantes.includes(perro), yo.nombre]).toEqual([true, 'Kiba Inuzuka']);
  });

  it('sale en las ventanas del turno, solo para el Ninken, y deja de salir al tenerlo', async () => {
    const { formas, h } = await sala();
    expect(await formas('OLFATEAR:Yami')).toMatchObject({ clones: ['Akamaru'], chakra: 0, apunta: false });
    await h('herramienta', oler);
    expect(await formas('OLFATEAR:Yami')).toBeUndefined();
  });

  it('Shuryō Mark: marca con la acción del Ninken y sale en las ventanas mientras tenga a quién', async () => {
    const { formas, h, perro, combate } = await sala(['Shuryō Mark']);
    expect(await formas('OLFATEAR:*')).toMatchObject({ clones: ['Akamaru'], nombre: expect.stringMatching(/a 15 m/) });
    expect((await h('herramienta', { accion: 'marcar', personaje: 'Akamaru' })).resumen).toMatch(/marca a Yami/);
    expect([perro.acciones, perro.invocacion!.ninken!.marcados]).toEqual([1, ['Yami']]);
    // La marca es un rastro: ya no hace falta olerlo, y dura la misión.
    expect([await formas('OLFATEAR:*'), await formas('OLFATEAR:Yami')]).toEqual([undefined, undefined]);
    await h('terminar_combate', { motivo: 'tregua' });
    await h('empezar_combate', { rivales: [{ nombre: 'Yami', miembros: 1, ...ATR, ...CUERPO }] });
    expect(combate().participantes.find((p) => p.nombre === 'Akamaru')!.invocacion!.ninken!.marcados).toEqual(['Yami']);
    expect(await (await sala()).formas('OLFATEAR:*')).toBeUndefined();
  });

  it('Shuryō Mark: contra un marcado, más Daño en lo del Ninken y en lo que hacen juntos, no en los golpes del dueño', async () => {
    const golpea = async (marca: boolean, quien: string, id: string, antes: string[] = [], mas: object = {}) => {
      const x = await sala(['Shuryō Mark']);
      x.perro.pos = { x: 1, y: 1 };
      if (marca) x.perro.invocacion!.ninken!.marcados = ['Yami'];
      for (const a of antes) await x.usa(a);
      const vida = x.yami.vida;
      if (quien === 'Akamaru') await x.h('tecnica_npc', { npc: quien, id, modo: 'activar', mejoras: [], nivel: 1 });
      else await x.usa(id, mas);
      await x.h('resolver_ataque', { atacante: quien, objetivo: 'Yami', defensa: 'ninguna' });
      return vida - x.yami.vida;
    };
    const mas = async (...a: [string, string, string[]?, object?]) => (await golpea(true, ...a)) - (await golpea(false, ...a));
    const yo = 'Kiba Inuzuka';
    expect(await mas('Akamaru', 'TAIJ001R')).toBe(3);
    expect(await mas(yo, 'TAIJ001R')).toBe(0);
    expect(await mas(yo, 'TAIJ001R', ['INUZ002R'])).toBe(3);
    expect(await mas(yo, 'INUZ003R', [], { variante: 'Tsūga' })).toBe(0);
    expect(await mas(yo, 'INUZ003R', [], { variante: 'Gatsūga' })).toBe(3);
  });

  it('Shuryō Mark: contra quien ya conoce, el Mod. de Destreza a la tirada para descubrirlo', async () => {
    const busca = async (especialidades: string[], conocido: boolean, buscador = 'Kiba Inuzuka') => {
      const x = await sala(especialidades, undefined, [{ id: 'n1', nombre: 'Yami', vinculo: 0, ficha: { conocido } }]);
      return String((await x.h('tirada_sigilo', { personaje: 'Yami', buscador, reduccion: 0, moverse: true })).buscador);
    };
    expect(await busca(['Shuryō Mark'], true)).toMatch(/\+3 por Shuryō Mark/);
    expect(await busca(['Shuryō Mark'], true, 'Akamaru')).toMatch(/\+3 por Shuryō Mark/);
    expect(await busca(['Shuryō Mark'], false)).not.toMatch(/Shuryō/);
    expect(await busca([], true)).not.toMatch(/Shuryō/);
  });

  it('dura la misión: se guarda al terminar el combate y vuelve en el siguiente; fuera de combate no gasta nada', async () => {
    const x = await sala();
    await x.h('herramienta', oler);
    await x.h('terminar_combate', { motivo: 'tregua' });
    const otra = async () => {
      await x.h('empezar_combate', { rivales: [{ nombre: 'Yami', miembros: 1, ...ATR, ...CUERPO }] });
      return x.combate().participantes.find((p) => p.nombre === 'Akamaru')!.invocacion!.ninken!.rastro;
    };
    expect(await otra()).toEqual({ de: 'Yami', listo: 0 });
    await x.h('terminar_combate', { motivo: 'tregua' });
    expect((await x.h('herramienta', { ...oler, objetivo: 'Ren', herramienta: 'su bufanda' })).resumen).toMatch(/memoriza el olor de Ren/);
    expect(await otra()).toEqual({ de: 'Ren', listo: 0 });
  });
});

describe('Ōkami No Alfa', () => {
  const ALFA = ['Ōkami No Alfa'];
  const muerde = async (x: Awaited<ReturnType<typeof sala>>) => {
    x.perro.pos = { x: 1, y: 1 };
    await x.h('tecnica_npc', { npc: 'Akamaru', id: 'TAIJ001R', modo: 'activar', mejoras: [], nivel: 1 });
    const t = x.perro.ultima!;
    const sangrado = t.efectos.filter((e) => /^de Sangrado$/.test(e.tipo)).reduce((s, e) => s + e.valor!, 0);
    return { daño: dañoDe(t), sangrado };
  };

  it('cada mejora de la lista hace lo suyo, y nada sin la especialidad', async () => {
    const base = await sala(ALFA);
    const golpe = await muerde(base);
    expect((await sala(ALFA, 'velocidad')).perro.cuerpoActual.velocidad - base.perro.cuerpoActual.velocidad).toBe(3);
    expect((await sala([], 'velocidad')).perro.cuerpoActual.velocidad).toBe(base.perro.cuerpoActual.velocidad);
    expect(await muerde(await sala(ALFA, 'sangrado'))).toEqual({ ...golpe, sangrado: golpe.sangrado + 3 });
    expect(await muerde(await sala(ALFA, 'mandibula'))).toEqual({ ...golpe, daño: golpe.daño + 6 });
  });

  it('unidos en Yoshi No Ko, también le sirve a su dueño', async () => {
    const unido = async (alfa?: MejoraAlfa) => {
      const x = await sala(ALFA, alfa);
      await x.usa('INUZ002R');
      await x.usa('TAIJ001R');
      const t = x.yo.ultima!;
      return [x.yo.cuerpoActual.velocidad, dañoDe(t), t.efectos.filter((e) => /^de Sangrado$/.test(e.tipo)).reduce((s, e) => s + e.valor!, 0)];
    };
    const [v, d, s] = (await unido()) as [number, number, number];
    expect(await unido('velocidad')).toEqual([v + 3, d, s]);
    expect(await unido('sangrado')).toEqual([v, d, s + 3]);
    expect(await unido('mandibula')).toEqual([v, d + 6, s]);
  });

  it('Rastreo huele a 10 m, y con Aguante un golpe no lo desestabiliza', async () => {
    const lejos = async (alfa?: MejoraAlfa) => {
      const x = await sala(ALFA, alfa);
      x.perro.pos = { x: 0, y: -8 };
      return x.h('herramienta', { accion: 'olfatear', personaje: 'Akamaru', objetivo: 'Yami' });
    };
    await expect(lejos()).rejects.toThrow(/a 2 m/);
    expect(await lejos('rastreo')).toHaveProperty('resumen');
    const golpeado = async (alfa?: MejoraAlfa) => {
      const x = await sala(ALFA, alfa);
      x.perro.pos = { x: 1, y: 1 };
      await x.h('tecnica_npc', { npc: 'Yami', id: 'TAIJ001R', modo: 'activar', mejoras: [], nivel: 1 });
      await x.h('resolver_ataque', { atacante: 'Yami', objetivo: 'Akamaru', defensa: 'ninguna' });
      return x.perro.efectos.some((e) => e.nombre === 'Desestabilizado');
    };
    expect([await golpeado(), await golpeado('aguante')]).toEqual([true, false]);
  });

  it('se elige una vez, solo para uno, y luego solo cambian su nombre y su descripción', () => {
    const f = { nombre: 'Kiba Inuzuka', clan: 'Inuzuka' };
    const con = (mejora?: string, nombre = 'Lobo gris') => ({ nombre: 'Akamaru', aspecto: '', ...(mejora ? { alfa: { mejora, nombre, descripcion: '' } } : {}) });
    const pide = (l: object[], esp: string[], antes: object[] = []) => leerNinken(l, f, 3, esp, antes as Parameters<typeof leerNinken>[4]);
    expect(pide([con('sangrado')], [])).toMatchObject({ motivo: expect.stringMatching(/Ōkami No Alfa/) });
    expect(pide([con('sangrado')], ['INUZ201E'])).toMatchObject({ ninken: [{ alfa: { mejora: 'sangrado', nombre: 'Lobo gris' } }] });
    expect(pide([con('sangrado'), { ...con('aguante'), nombre: 'Kuro' }], ['INUZ201E'])).toMatchObject({ motivo: expect.stringMatching(/un Ninken Alfa/) });
    expect(pide([con('velocidad')], ['INUZ201E'], [con('sangrado')])).toMatchObject({ motivo: expect.stringMatching(/ya está elegida/) });
    expect(pide([con('sangrado', 'Otro')], ['INUZ201E'], [con('sangrado')])).toMatchObject({ ninken: [{ alfa: { nombre: 'Otro' } }] });
    // Una app sin actualizar no la borra.
    expect(pide([con()], ['INUZ201E'], [con('sangrado')])).toMatchObject({ ninken: [{ alfa: { mejora: 'sangrado' } }] });
    const ficha = { ...f, rango: 'GENIN', exp: 0, ryos: 0, bingo: 0, vidaActual: 1, chakraActual: 1, atributos: ATR, cuerpo: CUERPO, datos: { ninken: [con('velocidad')] } } as unknown as Parameters<typeof ninkenParaApp>[0];
    expect(ninkenParaApp(ficha, ['INUZ201E'])).toMatchObject({ alfas: [{ efecto: '+3 de Velocidad' }, {}, {}, {}, {}], lista: [{ cuerpo: { velocidad: 16 } }] });
    expect(ninkenParaApp(ficha, [])!.alfas).toBeUndefined();
  });
});

describe('Tsūga y Gatsūga', () => {
  const YO = 'Kiba Inuzuka';
  const ahi = (n: number) => Math.round(n * 10) / 10;
  /** Con otro rival más lejos en la misma línea. */
  const linea = async (especialidades: string[] = []) => {
    const x = await sala(especialidades);
    x.perro.pos = { x: 2, y: -2 };
    x.yami.pos = { x: 0, y: 6 };
    const otro = structuredClone(x.yami);
    Object.assign(otro, { nombre: 'Ren', pos: { x: 0, y: 12 } });
    x.c.participantes.push(otro);
    return { ...x, otro, turno: () => cerrarTurno(x.c) };
  };

  it('avanza en línea recta lo que corre en el turno, da a todos los que pilla y acaba al final', async () => {
    const { c, yo, yami, otro, usa, h, turno, formas } = await linea();
    expect(await formas('INUZ003R')).toMatchObject({ variantes: [{ apunta: true, recta: true, alcance: 27 }, { apunta: true, alcance: 27 }] });
    await usa('INUZ003R', { variante: 'Tsūga', centro: '0, 20' });
    // Velocidad 10 y 8 que da la técnica: 9 m por segundo.
    expect(metrosPorSegundo(yo, c)).toBe(9);
    expect([yo.segundosMovidos, mover(c, YO, { hacia: 'Yami', segundos: 1 })]).toEqual([3, { motivo: expect.stringMatching(/le quedan 0/) }]);
    const da = (objetivo: string) => h('resolver_ataque', { atacante: YO, objetivo, defensa: 'ninguna' });
    await da('Yami');
    await da('Ren');
    expect([yami.vida < 5000, otro.vida < 5000]).toEqual([true, true]);
    await expect(da('Yami')).rejects.toThrow();
    turno();
    expect([ahi(yo.pos!.x), yo.pos!.y > 26 && yo.pos!.y <= 27]).toEqual([0, true]);
  });

  it('para delante de un obstáculo, y a quien está detrás no le llega', async () => {
    const { c, yo, otro, usa, h, turno } = await linea();
    c.mapa!.elementos.push({ nombre: 'Roca', tipo: 'obstaculo', x: 0, y: 9, radio: 1, altura: 3 } as never);
    await usa('INUZ003R', { variante: 'Tsūga', centro: '0, 20' });
    await h('resolver_ataque', { atacante: YO, objetivo: 'Yami', defensa: 'ninguna' });
    expect(otro.vida).toBe(5000);
    turno();
    expect(yo.pos!.y).toBeLessThan(8);
    expect(yo.pos!.y).toBeGreaterThan(7);
  });

  it('sin movimiento no puede lanzarlo, y mientras gira solo usa jutsus del clan', async () => {
    const x = await linea();
    x.yo.segundosMovidos = 3;
    await expect(x.usa('INUZ003R', { variante: 'Tsūga' })).rejects.toThrow(/no le queda movimiento/);
    x.yo.segundosMovidos = 1;
    await x.usa('INUZ003R', { variante: 'Tsūga', centro: '0, 20' });
    expect(x.yo.ultima!.efectos.find((e) => e.tipo === 'de Rango')!.valor).toBe(18);
    expect([motivoCooldown(x.yo, 'TAIJ001R'), motivoCooldown(x.yo, 'INUZ002R')]).toEqual([expect.stringMatching(/solo puede usar jutsus del clan/), null]);
  });

  it('mientras sigue en el Tsūga se ve en su ficha y en el panel, y al dejarlo se quita', async () => {
    const chapas = (x: Awaited<ReturnType<typeof linea>>) => panelCombate(x.c).mapa!.posiciones.filter((p) => p.chapas?.includes('girando')).map((p) => p.nombre);
    const x = await linea();
    x.perro.pos = { x: 0, y: 2 };
    expect([chapas(x), panelCombate(x.c).giro]).toEqual([[], undefined]);
    await x.usa('INUZ003R', { variante: 'Gatsūga', centro: '0, 20' });
    x.turno();
    expect([chapas(x).sort(), panelCombate(x.c).giro]).toEqual([[x.yo.nombre, x.perro.nombre].sort(), { nombre: 'Gatsūga', chakra: 15 }]);
    await x.h('desactivar_tecnica', { usuario: YO, id: 'INUZ003R' });
    expect([chapas(x), panelCombate(x.c).giro]).toEqual([[], undefined]);
    const solo = await linea();
    await solo.usa('INUZ003R', { variante: 'Tsūga', centro: '0, 20' });
    expect([chapas(solo), panelCombate(solo.c).giro]).toEqual([[YO], { nombre: 'Tsūga', chakra: 15 }]);
  });

  it('mientras gira puede usar las técnicas de su clan, ese turno y los siguientes, sin dejar de girar', async () => {
    for (const luego of [false, true]) {
      const x = await linea();
      x.perro.pos = { x: 0, y: 2 };
      await x.usa('INUZ003R', { variante: 'Gatsūga', centro: '0, 20' });
      if (luego) x.turno();
      for (const id of ['INUZ001R', 'INUZ002R']) expect((await x.formas(id)).motivo).toBeUndefined();
      await x.usa('INUZ002R');
      expect(panelCombate(x.c).giro?.nombre).toBe('Gatsūga');
    }
  });

  it('el Gatsūga no golpea a su Ninken, que acaba a su lado', async () => {
    const { yo, perro, usa, turno, h, c } = await linea();
    perro.pos = { x: 0, y: 2 };
    await usa('INUZ003R', { variante: 'Gatsūga', centro: '0, 20' });
    for (const objetivo of ['Yami', 'Ren']) await h('resolver_ataque', { atacante: YO, objetivo, defensa: 'ninguna' });
    expect(perro.vida).toBe(perro.vidaMax);
    turno();
    expect([yo.pos!.y > 26, Math.hypot(perro.pos!.x - yo.pos!.x, perro.pos!.y - yo.pos!.y) <= 2.1, c.pendientes]).toEqual([true, true, []]);
  });

  it('el Nivel de Sangrado cuenta mejoras, colmillos y formas', async () => {
    const base = async (x: Awaited<ReturnType<typeof linea>>, variante: string, mejoras: number[] = []) => {
      await x.usa('INUZ003R', { variante, mejoras, centro: '0, 20' });
      return x.yo.ultima!.dañoBase!;
    };
    const humano = await base(await linea(), 'Tsūga');
    // Velocidad 10 más los 8 de la técnica: en postura humana no hay Sangrado.
    expect(humano).toBe(18);
    // Con Kirisaku, sus garras (3); a cuatro patas, además, los 3 de Velocidad del Shikyaku.
    expect(await base(await linea(['Kirisaku No Inuzuka']), 'Tsūga')).toBe(humano + 3);
    const x = await linea();
    await x.usa(SHIKYAKU);
    expect(await base(x, 'Tsūga')).toBe(humano + 3 + 3);
    // El Ninken: su Velocidad y sus colmillos.
    const y = await linea();
    expect(await base(y, 'Gatsūga')).toBe(humano + y.perro.cuerpoActual.velocidad + 3);
    // En Sōtōrō, también los 6 de la forma.
    const z = await linea(['Jinjū Konbi Henge: Sōtōrō']);
    z.perro.pos = { x: 1, y: 0 };
    await z.usa('INUZ102E');
    await z.usa('INUZ103E', { variante: 'Sotoro' });
    const velocidad = z.yo.cuerpoActual.velocidad + z.perro.cuerpoActual.velocidad;
    const daño = await base(z, 'Gatsūga');
    // Gigante, su Fuerza sube y con ella la Velocidad que da la técnica.
    const gana = z.yo.ultima!.efectos.find((e) => e.tipo === 'de Velocidad')!.valor!;
    expect([gana, daño]).toEqual([10, velocidad + gana + 6 + 3]);
  });

  it('los colmillos también hacen sangrar, una vez por embestida y sin acumularse de turno en turno', async () => {
    const x = await linea(['Kirisaku No Inuzuka']);
    const sangrado = () => x.yo.ultima!.efectos.filter((e) => /^de Sangrado/.test(e.tipo)).map((e) => e.valor);
    await x.usa('INUZ003R', { variante: 'Gatsūga', centro: '0, 20' });
    // Los 3 de él y los 3 de su Ninken.
    expect(sangrado()).toEqual([6]);
    for (const objetivo of ['Yami', 'Ren']) await x.h('resolver_ataque', { atacante: YO, objetivo, defensa: 'ninguna' });
    expect(x.yami.efectos.filter((e) => /^Sangrado/.test(e.nombre)).map((e) => e.valor)).toEqual([6]);
    x.turno();
    await x.usa('INUZ003R', { variante: 'Gatsūga', centro: '0, 0' });
    expect(sangrado()).toEqual([6]);
  });

  it('fundidos en Sōtōrō, siempre Gatsūga por 25 y 15; al separarse, 30 por turno', async () => {
    const x = await linea(['Jinjū Konbi Henge: Sōtōrō']);
    x.perro.pos = { x: 1, y: 0 };
    await x.usa('INUZ102E');
    await x.usa('INUZ103E', { variante: 'Sotoro' });
    expect((await x.formas('INUZ003R')).variantes!.map((v) => [v.nombre, v.chakra])).toEqual([['Gatsūga', 25]]);
    const chakra = x.yo.chakra;
    // Aunque se pida Tsūga.
    await x.usa('INUZ003R', { variante: 'Tsūga', centro: '0, 20' });
    const giro = () => x.yo.mantenidas.find((m) => m.id === 'INUZ003R')!;
    expect([chakra - x.yo.chakra, giro().forma, giro().porTurno, x.yo.ultima!.conNinken]).toEqual([25, 'Gatsūga', 15, [x.perro.nombre]]);
    await x.h('desactivar_tecnica', { usuario: YO, id: 'INUZ103E' });
    expect([x.perro.invocacion!.ninken!.fundido, giro().porTurno]).toEqual([undefined, 30]);
  });

  it('el Gatsūga lo pagan a medias: 25 y 25, y 15 y 15 por turno; sin el Ninken se acaba', async () => {
    const x = await linea();
    x.perro.chakra = x.perro.chakraMax = 500;
    expect((await x.formas('INUZ003R')).variantes!.map((v) => v.chakra)).toEqual([25, 25]);
    await x.usa('INUZ003R', { variante: 'Gatsūga', centro: '0, 20' });
    expect([9000 - x.yo.chakra, 500 - x.perro.chakra]).toEqual([25, 25]);
    x.turno();
    expect([9000 - x.yo.chakra, 500 - x.perro.chakra]).toEqual([40, 40]);
    // Al Ninken no le llega: se deja, sin cobrar a nadie.
    x.perro.chakra = 10;
    x.turno();
    expect([x.yo.mantenidas.some((m) => m.id === 'INUZ003R'), 9000 - x.yo.chakra, x.perro.chakra]).toEqual([false, 40, 10]);
  });

  it('mantenido, cada turno embiste otra vez hacia donde elija: 1 acción y solo lo que cuesta mantenerlo', async () => {
    const { c, yo, yami, usa, h, turno, formas } = await linea();
    await usa('INUZ003R', { variante: 'Tsūga', centro: '0, 20' });
    const daño = yo.ultima!.dañoBase;
    for (const objetivo of ['Yami', 'Ren']) await h('resolver_ataque', { atacante: YO, objetivo, defensa: 'ninguna' });
    turno();
    const [chakra, vida, y] = [yo.chakra, yami.vida, yo.pos!.y];
    expect(await formas('INUZ003R')).toMatchObject({ variantes: [{ nombre: 'Tsūga', chakra: 0, alcance: 27 }] });
    await expect(usa('INUZ003R', { variante: 'Gatsūga' })).rejects.toThrow(/ya gira en Tsūga/);
    await usa('INUZ003R', { variante: 'Tsūga', centro: '0, 0' });
    expect([yo.chakra, yo.acciones, yo.segundosMovidos, yo.ultima!.dañoBase]).toEqual([chakra, 1, 3, daño]);
    for (const objetivo of ['Ren', 'Yami']) await h('resolver_ataque', { atacante: YO, objetivo, defensa: 'ninguna' });
    expect(yami.vida).toBeLessThan(vida);
    turno();
    expect([yo.pos!.y < y - 25, yo.chakra, c.pendientes]).toEqual([true, chakra - 15, []]);
  });

  it('con Sōretsu, el Gatsūga lleva dos trayectorias y cada objetivo recibe un solo impacto', async () => {
    const { c, yo, perro, yami, otro, usa, h, turno, formas } = await linea(['Sōretsu Gatsūga']);
    perro.pos = { x: 4, y: 0 };
    otro.pos = { x: 4, y: 6 };
    expect(await formas('INUZ003R')).toMatchObject({ variantes: [{ nombre: 'Tsūga' }, { nombre: 'Gatsūga', ninkens: [{ nombre: perro.nombre }], juntos: true }] });
    // Cruzadas: él hacia Ren y el Ninken hacia Yami.
    await usa('INUZ003R', { variante: 'Gatsūga', centro: '4, 6; 0, 6' });
    expect(c.pendientes!.map((x) => [x.atacante, x.tecnica.dañoBase === yo.ultima!.dañoBase])).toEqual([[YO, true], [perro.nombre, true]]);
    await h('resolver_ataque', { atacante: YO, objetivo: 'Ren', defensa: 'ninguna' });
    await h('resolver_ataque', { atacante: perro.nombre, objetivo: 'Yami', defensa: 'ninguna' });
    expect([yami.vida < 5000, otro.vida < 5000]).toEqual([true, true]);
    turno();
    // Se han cruzado y se paran antes de separarse más de lo que puede alejarse el Ninken.
    expect([yo.pos!.x > 4, perro.pos!.x < 0, Math.hypot(yo.pos!.x - perro.pos!.x, yo.pos!.y - perro.pos!.y) <= perro.invocacion!.hasta!]).toEqual([true, true, true]);
  });

  it('las dos líneas contra el mismo: si la primera le da, la otra ya no; si la esquiva, sí', async () => {
    for (const esquiva of [false, true]) {
      const { c, perro, yami, usa, h } = await linea(['Sōretsu Gatsūga']);
      perro.pos = { x: 4, y: 0 };
      if (esquiva) yami.esquiva = { potencial: 500, nivel: 5 } as never;
      await usa('INUZ003R', { variante: 'Gatsūga', centro: '0, 6; 0, 6' });
      // Se aparta a la línea del Ninken.
      await h('resolver_ataque', { atacante: YO, objetivo: 'Yami', ...(esquiva ? { defensa: 'esquiva', hacia: '1, 4.5' } : { defensa: 'ninguna' }) });
      expect([yami.vida === 5000, c.pendientes![1]!.resueltoContra]).toEqual([esquiva, esquiva ? [] : ['Yami']]);
      const otra = h('resolver_ataque', { atacante: perro.nombre, objetivo: 'Yami', defensa: 'ninguna' });
      if (esquiva) {
        await otra;
        expect(yami.vida).toBeLessThan(5000);
      } else await expect(otra).rejects.toThrow(/una sola vez/);
    }
  });

  describe('Sōretsu con más de dos', () => {
    const jauria = async (cuantos: number, mas: string[] = []) => {
      const x = await linea(['Sōretsu Gatsūga', ...mas]);
      const otros = ['Kuro', 'Shiro', 'Aka'].slice(0, cuantos - 1).map((nombre, i) => Object.assign(structuredClone(x.perro), { nombre, pos: { x: -2 - i, y: 0 } }));
      for (const n of [x.perro, ...otros]) n.chakra = n.chakraMax = 500;
      x.c.participantes.push(...otros);
      return { ...x, otros };
    };
    const da = (x: Awaited<ReturnType<typeof linea>>, atacante: string) => x.h('resolver_ataque', { atacante, objetivo: 'Yami', defensa: 'ninguna' });

    it('tres, cada uno por su línea: dos impactos al mismo, cada uno como un Gatsūga de dos', async () => {
      const uno = await jauria(1);
      await uno.usa('INUZ003R', { variante: 'Gatsūga', centro: '0, 20' });
      for (const garoga of [[], ['Garōga Kaidō']]) {
        const x = await jauria(2, garoga);
        await x.usa('INUZ003R', { variante: 'Gatsūga de tres', centro: '0, 6; 0, 6; 0, 6' });
        expect(x.c.pendientes!.map((y) => y.atacante)).toEqual([YO, 'Akamaru', 'Kuro']);
        const daño = uno.yo.ultima!.dañoBase! + (garoga.length ? Math.floor(ATR.FUE / 2) : 0);
        const daños = [(await da(x, YO)).daño, (await da(x, 'Akamaru')).daño];
        expect([garoga, daños[0] === daños[1], (daños[0] as number) >= daño - 1]).toEqual([garoga, true, true]);
        await expect(da(x, 'Kuro')).rejects.toThrow(/una sola vez/);
        if (garoga.length) expect(x.c.pendientes!.map((y) => y.tecnica.taladro!.radio)).toEqual([2, 2, 2]);
      }
    });

    it('cuatro: pagan todos, tres impactos y cada uno acaba en su línea', async () => {
      const x = await jauria(3);
      await x.usa('INUZ003R', { variante: 'Gatsūga de cuatro', centro: '0, 20; 3, 20; -3, 20; -6, 20' });
      expect([9000 - x.yo.chakra, ...[x.perro, ...x.otros].map((n) => 500 - n.chakra)]).toEqual([25, 25, 25, 25]);
      x.c.pendientes!.forEach((y) => (y.resueltoContra = ['Yami', 'Ren']));
      x.turno();
      const xs = [x.yo, x.perro, ...x.otros].map((n) => Math.round(n.pos!.x));
      expect(new Set(xs).size).toBe(4);
      expect([9000 - x.yo.chakra, ...[x.perro, ...x.otros].map((n) => 500 - n.chakra)]).toEqual([40, 40, 40, 40]);
    });

    it('juntos por una sola línea, dos o, con Garōga, tres', async () => {
      const x = await jauria(2);
      await expect(x.usa('INUZ003R', { variante: 'Gatsūga de tres', centro: '0, 20' }).then((r) => { throw new Error(JSON.stringify(r)); })).rejects.toThrow(/van 2 como mucho/);
      const y = await jauria(2, ['Garōga Kaidō']);
      await y.usa('INUZ003R', { variante: 'Gatsūga de tres', centro: '0, 20' });
      expect([y.c.pendientes!.length, y.yo.ultima!.taladro!.radio]).toEqual([1, 6]);
      const z = await jauria(3, ['Garōga Kaidō']);
      expect((await z.formas('INUZ003R')).variantes!.map((v) => [v.nombre, v.ninkens?.length, v.juntos])).toEqual([['Tsūga', undefined, undefined], ['Gatsūga', 1, true], ['Gatsūga de tres', 2, true], ['Gatsūga de cuatro', 3, undefined]]);
    });
  });

  it('sin Sōretsu no se separan', async () => {
    const { c, usa } = await linea();
    const r = await usa('INUZ003R', { variante: 'Gatsūga', centro: '0, 6; 5, 5' });
    expect([JSON.stringify(r)]).toEqual([expect.stringMatching(/hace falta el Gatsūga con Sōretsu/)]);
    expect(c.pendientes).toHaveLength(1);
  });

  describe('lo que se le cruza: gana el más fuerte y sigue con lo que le sobra', () => {
    const muro = (y: number, resistencia: number, nombre = 'Doryūheki') => ({ nombre, tipo: 'obstaculo', x: 0, y, ancho: 8, largo: 1, altura: 5, jutsu: { id: 'DOTO001R', de: 'Yami', resistencia, entera: resistencia } }) as never;
    const lanza = async (x: Awaited<ReturnType<typeof linea>>) => {
      await x.usa('INUZ003R', { variante: 'Tsūga', centro: '0, 20' });
      return x.yo.ultima!.dañoBase!;
    };

    it('un muro de jutsu: si lo rompe, golpea al de detrás con lo que sobra; si no, se queda ante él', async () => {
      const x = await linea();
      x.c.mapa!.elementos.push(muro(3, 5));
      const daño = await lanza(x);
      const r = await x.h('resolver_ataque', { atacante: YO, objetivo: 'Yami', defensa: 'ninguna' });
      expect(String(r.resumen)).toMatch(/Doryūheki se rompe/);
      expect(r.daño).toBe(daño - 5);
      x.c.pendientes = x.c.pendientes!.filter((y) => y.atacante === YO);
      x.turno();
      expect(x.yo.pos!.y).toBeGreaterThan(20);

      const z = await linea();
      z.c.mapa!.elementos.push(muro(3, 900));
      await lanza(z);
      await z.h('resolver_ataque', { atacante: YO, objetivo: 'Yami', defensa: 'ninguna' });
      expect([z.yami.vida, z.c.pendientes![0]!.tecnica.parado]).toEqual([5000, 'Doryūheki']);
      z.turno();
      expect(z.yo.pos!.y).toBeLessThan(2.6);
    });

    it('sin nadie detrás, el muro también se rompe o lo para', async () => {
      for (const [resistencia, pasa] of [[5, true], [900, false]] as const) {
        const x = await linea();
        x.yami.pos = { x: 20, y: 0 };
        x.otro.pos = { x: 25, y: 0 };
        x.c.mapa!.elementos.push(muro(5, resistencia));
        await lanza(x);
        const avisos = x.turno().avisos.join(' ');
        expect(avisos).toMatch(pasa ? /Doryūheki se rompe/ : /le quedan/);
        expect(x.yo.pos!.y > 20).toBe(pasa);
      }
    });

    it('un Bloqueo que aguanta lo para; si se rompe, sigue hacia el siguiente con menos', async () => {
      for (const [resistencia, pasa] of [[5, true], [900, false]] as const) {
        const x = await linea();
        const daño = await lanza(x);
        x.yami.bloqueo = { resistencia } as never;
        await x.h('resolver_ataque', { atacante: YO, objetivo: 'Yami', defensa: 'bloqueo' });
        if (pasa) expect((await x.h('resolver_ataque', { atacante: YO, objetivo: 'Ren', defensa: 'ninguna' })).daño).toBe(daño - 5);
        else {
          x.turno();
          expect([x.otro.vida, x.yo.pos!.y > 4, x.yo.pos!.y < 5.1]).toEqual([5000, true, true]);
        }
      }
    });

    it('un jutsu que le viene de frente en su mismo segundo choca solo, sin Choque', async () => {
      for (const [fuerza, gana] of [[10, true], [900, false]] as const) {
        const x = await linea();
        x.c.iniciativas = [{ nombre: 'Yami', total: 5 }, { nombre: 'Ren', total: 6 }, { nombre: YO, total: 20 }] as never;
        const daño = await lanza(x);
        const bola = { id: 'KATO002R', nombre: 'Gōkakyū', naturaleza: 'Katon', elemento: 'Katon', nivel: 2, efectos: [{ valor: fuerza, tipo: 'de Daño' }, { valor: 30, tipo: 'de Rango' }], tiro: { desde: { ...x.yami.pos! }, hacia: { ...x.yo.pos! } } };
        x.c.pendientes!.push({ id: 90, atacante: 'Yami', tecnica: bola as never, segundo: 1, resueltoContra: [] });
        x.yami.ultima = bola as never;
        const vida = x.yo.vida;
        const h = (a: string, objetivo: string) => x.h('resolver_ataque', { atacante: a, objetivo, defensa: 'ninguna' });
        if (gana) {
          expect((await h(YO, 'Yami')).daño).toBe(daño - fuerza);
          await expect(h('Yami', YO)).rejects.toThrow(/ya ha chocado/);
        } else {
          await h('Yami', YO);
          expect([vida - x.yo.vida, x.yami.vida]).toEqual([fuerza - daño, 5000]);
          x.turno();
          expect(x.yo.pos!.y).toBeLessThan(3.1);
        }
      }
    });
  });

  it('sin rastro baja de nivel para la Esquiva, hasta el 1; con rastro o con Sōretsu, no', async () => {
    const nivel = async (especialidades: string[], marca: boolean) => {
      const x = await linea(especialidades);
      if (marca) x.perro.invocacion!.ninken!.marcados = ['Yami'];
      await x.usa('INUZ003R', { variante: 'Tsūga', centro: '0, 20' });
      x.yo.ultima!.nivel = 5;
      x.yami.esquiva = { potencial: 50, nivel: 1 } as never;
      return x.h('resolver_ataque', { atacante: YO, objetivo: 'Yami', defensa: 'esquiva', hacia: '5, 6' }).then((r) => String(r.resumen), (e) => String(e.message));
    };
    expect(await nivel([], false)).toMatch(/es de nivel 2/);
    expect(await nivel([], true)).toMatch(/es de nivel 5/);
    expect(await nivel(['Sōretsu Gatsūga'], false)).toMatch(/es de nivel 5/);
  });

  describe('Garōga Kaidō: área en línea y un tercero', () => {
    const jauria = async (mas: string[] = []) => {
      const x = await linea(['Garōga Kaidō', ...mas]);
      const kuro = structuredClone(x.perro);
      Object.assign(kuro, { nombre: 'Kuro', pos: { x: -2, y: 0 } });
      for (const n of [x.perro, kuro]) n.chakra = n.chakraMax = 500;
      x.c.participantes.push(kuro);
      return { ...x, kuro };
    };
    const pilla = (x: Awaited<ReturnType<typeof linea>>) => [x.yami, x.otro].filter((o) => enTrayectoria(x.c, x.c.pendientes![0]!, o)).map((o) => o.nombre);

    it('2 m a cada lado, 4 con un Ninken y 6 con dos', async () => {
      for (const [variante, lado] of [['Tsūga', 2], ['Gatsūga', 4], ['Gatsūga de tres', 6]] as const) {
        const x = await jauria();
        x.yami.pos = { x: lado, y: 6 };
        x.otro.pos = { x: -lado - 0.5, y: 12 };
        await x.usa('INUZ003R', { variante, centro: '0, 20' });
        expect([variante, x.yo.ultima!.taladro!.radio, pilla(x)]).toEqual([variante, lado, ['Yami']]);
        expect(JSON.stringify(dibujoDe(x.c, x.yo, x.yo.ultima!, []))).toContain('puntos');
      }
      const sin = await linea();
      sin.yami.pos = { x: 2, y: 6 };
      await sin.usa('INUZ003R', { variante: 'Tsūga', centro: '0, 20' });
      expect(pilla(sin)).toEqual(['Ren']);
    });

    it('para esquivarlo hay que salir de toda el área', async () => {
      const x = await jauria();
      await x.usa('INUZ003R', { variante: 'Gatsūga', centro: '0, 20' });
      x.yami.esquiva = { potencial: 500, nivel: 5 } as never;
      await expect(x.h('resolver_ataque', { atacante: YO, objetivo: 'Yami', defensa: 'esquiva', hacia: '3, 6' })).rejects.toThrow(/apártate al menos 4 m/);
    });

    it('el tercero no suma su Velocidad base, pero sí sus bonos y su Sangrado, y paga lo suyo', async () => {
      const dos = await jauria();
      await dos.usa('INUZ003R', { variante: 'Gatsūga', centro: '0, 20' });
      const x = await jauria();
      x.kuro.cuerpoActual.velocidad += 2;
      expect((await x.formas('INUZ003R')).variantes!.map((v) => [v.nombre, v.chakra, v.ancho])).toEqual([['Tsūga', 25, 2], ['Gatsūga', 25, 4], ['Gatsūga de tres', 25, 6]]);
      await x.usa('INUZ003R', { variante: 'Gatsūga de tres', centro: '0, 20' });
      // 2 de bono de Velocidad y 3 de sus colmillos.
      expect(x.yo.ultima!.dañoBase).toBe(dos.yo.ultima!.dañoBase! + 2 + 3);
      expect([9000 - x.yo.chakra, 500 - x.perro.chakra, 500 - x.kuro.chakra, x.perro.acciones, x.kuro.acciones]).toEqual([25, 25, 25, 1, 1]);
      x.turno();
      expect([9000 - x.yo.chakra, 500 - x.perro.chakra, 500 - x.kuro.chakra]).toEqual([40, 40, 40]);
    });

    it('sin Garōga, o sin otros dos Ninken, no hay tercero', async () => {
      const x = await jauria();
      x.kuro.acciones = 1;
      await expect(x.usa('INUZ003R', { variante: 'Gatsūga de tres', centro: '0, 20' })).rejects.toThrow(/otros 2 Ninken/);
      expect((await x.formas('INUZ003R')).variantes!.map((v) => v.nombre)).toEqual(['Tsūga', 'Gatsūga']);
      await expect((await linea()).usa('INUZ003R', { variante: 'Gatsūga de tres', centro: '0, 20' })).rejects.toThrow(/Garōga/);
    });

    it('fundidos, 3 m por integrante', async () => {
      for (const [forma, radio] of [['Sotoro', 6], ['Santoro', 9]] as const) {
        const x = await jauria(['Jinjū Konbi Henge: Sōtōrō']);
        x.perro.pos = { x: 1, y: 0 };
        x.kuro.pos = { x: -1, y: 0 };
        for (const n of [x.perro, x.kuro]) n.invocacion!.ninken!.copia = true;
        x.yo.mantenidas.push({ id: 'INUZ102E', nombre: 'Ninken Jūjin Bunshin', porTurno: 0 });
        await x.usa('INUZ103E', { variante: forma });
        await x.usa('INUZ003R', { variante: 'Gatsūga', centro: '0, 20' });
        expect([forma, x.yo.ultima!.taladro!.radio, x.yo.ultima!.conNinken!.length]).toEqual([forma, radio, radio / 3 - 1]);
      }
    });
  });

  describe('Enshō Tsūga: lo inicia un Ninken', () => {
    /** Con un segundo Ninken, los dos lejos del dueño. */
    const jauria = async (mas: string[] = []) => {
      const x = await linea(['Enshō Tsūga', ...mas]);
      x.perro.pos = { x: 0, y: 2 };
      const kuro = structuredClone(x.perro);
      for (const n of [x.perro, kuro]) n.chakra = n.chakraMax = 500;
      Object.assign(kuro, { nombre: 'Kuro', pos: { x: 4, y: 0 } });
      x.c.participantes.push(kuro);
      const deEl = (variante: string, centro = '0, 20', npc = 'Akamaru') => x.h('tecnica_npc', { npc, id: 'INUZ003R', modo: 'activar', mejoras: [], nivel: 1, variante, centro });
      return { ...x, kuro, deEl };
    };

    it('con sus números y su acción, y el dueño queda libre', async () => {
      const x = await jauria();
      x.perro.chakra = x.perro.chakraMax = 500;
      await x.deEl('Tsūga');
      const t = x.perro.ultima!;
      // Su Velocidad y sus colmillos, no los del dueño.
      expect(t.dañoBase).toBe(x.perro.cuerpoActual.velocidad + 3);
      expect([500 - x.perro.chakra, 9000 - x.yo.chakra, t.conNinken, x.yo.acciones ?? 0, x.yo.segundosMovidos ?? 0, x.kuro.acciones ?? 0]).toEqual([25, 0, undefined, 0, 0, 0]);
      // Puede moverse y usar otros jutsus; el Tsūga sigue en el Ninken.
      expect([motivoCooldown(x.yo, 'TAIJ001R'), x.perro.mantenidas.map((m) => m.id)]).toEqual([null, ['INUZ003R']]);
      await x.h('resolver_ataque', { atacante: 'Akamaru', objetivo: 'Yami', defensa: 'ninguna' });
      expect(x.yami.vida).toBeLessThan(5000);
    });

    it('otro Ninken se une y hacen Gatsūga, por el doble; sin otro, solo Tsūga', async () => {
      const x = await jauria();
      x.perro.chakra = x.perro.chakraMax = 500;
      await x.deEl('Gatsūga');
      const v = (p: typeof x.perro) => p.cuerpoActual.velocidad + 3;
      expect([x.perro.ultima!.dañoBase, x.perro.ultima!.conNinken, [500 - x.perro.chakra, 500 - x.kuro.chakra, 9000 - x.yo.chakra], x.kuro.acciones, x.yo.acciones ?? 0]).toEqual([v(x.perro) + v(x.kuro), ['Kuro'], [25, 25, 0], 1, 0]);
      for (const objetivo of ['Yami', 'Ren']) await x.h('resolver_ataque', { atacante: 'Akamaru', objetivo, defensa: 'ninguna' });
      x.turno();
      expect([x.perro.chakra, x.kuro.chakra, x.yo.chakra]).toEqual([460, 460, 9000]);
      expect([Math.hypot(x.kuro.pos!.x - x.perro.pos!.x, x.kuro.pos!.y - x.perro.pos!.y) <= 2.1, x.yo.pos]).toEqual([true, { x: 0, y: 0 }]);
      const y = await jauria();
      y.c.participantes = y.c.participantes.filter((p) => p !== y.kuro);
      await expect(y.deEl('Gatsūga')).rejects.toThrow(/No hay otro Ninken/);
    });

    it('nunca dos Tsūga a la vez', async () => {
      const x = await jauria();
      await x.deEl('Tsūga');
      await expect(x.usa('INUZ003R', { variante: 'Tsūga', centro: '0, 20' })).rejects.toThrow(/Akamaru ya está en pleno Tsūga/);
      await expect(x.deEl('Tsūga', '4, 20', 'Kuro')).rejects.toThrow(/Akamaru ya está en pleno Tsūga/);
      const y = await jauria();
      await y.usa('INUZ003R', { variante: 'Tsūga', centro: '0, 20' });
      await expect(y.deEl('Tsūga')).rejects.toThrow(/Kiba Inuzuka ya está en pleno Tsūga/);
    });

    it('su línea acaba donde se alejaría demasiado de su dueño', async () => {
      const x = await jauria();
      x.perro.invocacion!.hasta = 8;
      const r = await x.deEl('Tsūga');
      expect(JSON.stringify(r)).toMatch(/para no alejarse más de 8 m de Kiba Inuzuka/);
      // Yami está a 6 m del dueño; Ren, a 12.
      expect((await x.h('resolver_ataque', { atacante: 'Akamaru', objetivo: 'Ren', defensa: 'ninguna' })).resumen).toMatch(/no alcanza a Ren/);
      x.c.pendientes = x.c.pendientes!.filter((y) => y.atacante === 'Akamaru');
      x.turno();
      expect([x.perro.pos!.y > 6.5, x.perro.pos!.y <= 8]).toEqual([true, true]);
    });

    it('con Sōretsu, cada Ninken lleva su línea', async () => {
      const x = await jauria(['Sōretsu Gatsūga']);
      await x.deEl('Gatsūga', '0, 20; 4, 20');
      expect(x.c.pendientes!.map((y) => [y.atacante, y.tecnica.tiro!.hacia])).toEqual([['Akamaru', { x: 0, y: 20 }], ['Kuro', { x: 4, y: 20 }]]);
    });

    it('en las ventanas del turno, con lo que corre el Ninken', async () => {
      const x = await jauria();
      const t = await x.formas('INUZ003R');
      expect(t.clones).toEqual(['Akamaru', 'Kuro']);
      const suyo = t.variantes!.find((v) => v.nombre === 'Gatsūga')!.porClon!.Akamaru!;
      await x.deEl('Gatsūga');
      expect([suyo.chakra, suyo.alcance]).toEqual([25, x.perro.ultima!.taladro!.largo]);
      // Ya gira: solo él puede seguir, y ha gastado su acción.
      expect((await x.formas('INUZ003R')).clones).toBeUndefined();
    });
  });
});
