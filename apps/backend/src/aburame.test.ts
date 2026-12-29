import { fileURLToPath } from 'node:url';
import { cerrarTurno, colocarTrampa, describirEscenario, distinguir, mover, ocultoPara, ponerNube, quienLoSigue, reduccionVision, registrarTecnica, resolverAtaque, type Combate } from '@shinobi/motor';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ContextoSesion, DatosSesion } from './datos-sesion.js';
import type { PartidaCargada } from './datos.js';
import { herramientasSesion, type ContextoHerramientas } from './herramientas/sesion.js';
import { lanzarDelPlan, opcionesDeTurno, tecnicaConMejoras } from './tecnicas-combate.js';

/** Las ramas del clan Aburame como las usa el narrador, entrando por empezar_combate (Ivan, 27-12-2026). */
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
const TODAS = [0, 1, 2, 3, 4, 5].map((indice) => ({ indice }));
/** Destreza y Control de Chakra 75, modificador 4; Fuerza 50, modificador 3. */
const ATR = { FUE: 50, DES: 75, CCK: 75, INT: 75 };
const CUERPO = { salud: 30, velocidad: 10, tenketsu: 60, sigilo: 20 };

async function sala(especialidades: string[] = [], lejos = 1, rival = 'Yami') {
  let n = 0;
  const sesion = new Proxy({}, { get: (_o, k) => async (...a: unknown[]) => (k === 'empezarMision' ? { id: `m${++n}`, tipo: a[1], rangoInicial: a[2], rangoFinal: a[2], estado: {} } : k === 'hechosDe' ? [] : { id: `x${++n}` }) }) as DatosSesion;
  const ramas = [1, 2, 3].map((rama) => ({ rama, nivel: 3, mejoras: TODAS }));
  const arboles = [
    { arbol: 'Aburame', documento: 'clan-konoha-aburame', ramas, especialidades },
    ...['Taijutsu', 'Defensivo', 'Bukijutsu', 'Resistencia'].map((arbol) => ({ arbol, documento: 'tecnicas-academia', ramas, especialidades: [] })),
  ];
  const ficha = { nombre: 'Shin Aburame', aldea: 'KONOHA', clan: 'Aburame', rango: 'ACADEMIA', exp: 20000, ryos: 0, bingo: 0, vidaActual: 500, chakraActual: 500, atributos: ATR, cuerpo: CUERPO, datos: { arboles, inventario: [] } };
  const partida = { id: 'p1', contadorAprendizaje: 0, diaMundo: 1, estacionMundo: 'PRIMAVERA', anioMundo: 100, misionActiva: null, borradorCreacion: null, ficha } as unknown as PartidaCargada;
  const estado: ContextoSesion = { mision: null, npcs: [], diario: [], historia: [], marcaBingo: 0, antecedentes: null };
  const ctx: ContextoHerramientas = { sesion, partida, estado, rutaDocs };
  const hs = herramientasSesion(ctx);
  const h = (nombre: string, e: object) => hs.find((x) => x.definicion.name === nombre)!.ejecutar(e) as Promise<Record<string, unknown>>;
  await h('empezar_mision', { tipo: 'ACADEMIA', rango: 'E' });
  await h('empezar_combate', { rivales: [{ nombre: rival, miembros: 1, ...ATR, ...CUERPO }] });
  const c = estado.mision!.estado.combate as Combate;
  delete c.iniciativas;
  await h('escenario', { posiciones: [{ nombre: ficha.nombre, x: 0, y: 0 }, { nombre: rival, x: 0, y: lejos }], elementos: [] });
  const [yo, yami] = [c.participantes.find((p) => p.esPJ)!, c.participantes.find((p) => p.nombre === rival)!];
  for (const p of [yo, yami]) {
    Object.assign(p, { vida: 5000, vidaMax: 5000, chakra: 5000, chakraMax: 9000 });
    delete p.accionExtra;
  }
  return {
    c,
    ficha,
    yo,
    yami,
    h,
    quedan: () => yo.recursos!.Enjambres!.valor,
    usa: (id: string, mas: object = {}) => h('usar_tecnica', { id, modo: 'activar', mejoras: [], extra: 0, motivo: 'x', ...mas }),
    regenera: (enjambre: boolean) => h('regenerar_chakra', { participante: yo.nombre, tecnicas: [], doble: false, fuente: false, enjambre, segundo: 0 }),
    fuego: (valor: number) => registrarTecnica(yami, { id: 'KATO001R', nombre: 'Fuego', naturaleza: 'Katon', nivel: 1, efectos: [{ valor, tipo: 'de Daño' }] }, { combate: c }),
    pega: () => resolverAtaque(c, yo.nombre, rival, 'ninguna') as { daño: number; resumen: string; efectos: { nombre: string; valor: number }[] },
    turno: () => {
      const r = cerrarTurno(c);
      c.pendientes = [];
      return r;
    },
    opciones: () => opcionesDeTurno(ficha as unknown as Parameters<typeof opcionesDeTurno>[0], c, rutaDocs),
  };
}
beforeEach(() => void vi.spyOn(Math, 'random').mockReturnValue(0.45));

const BASE = 'ABUR101B';
const GEKIDO = 'Kikaichū No Gekido';

describe('Kikaichu: los enjambres', () => {
  it('tiene tantos como su Tenketsu, manda [MDESx1] a la vez y no cuestan Chakra', async () => {
    const { yo, yami, quedan, usa, pega } = await sala([], 10);
    expect(quedan()).toBe(60);
    await expect(usa(BASE, { cantidad: 5 })).rejects.toThrow(/Como mucho 4/);
    await usa(BASE, { cantidad: 4 });
    expect(yo.chakra).toBe(5000);
    // Por muchos que lleguen, un solo Bloqueo; sin Gekido no quitan Vida.
    expect(pega()).toMatchObject({ daño: 0, efectos: [{ nombre: 'Bloqueo', valor: 4 }, { nombre: 'Reducción de Visión', valor: 8 }] });
    expect([yami.cuerpoActual.tenketsu, quedan()]).toEqual([56, 60]);
  });

  it('llega a 20 metros', async () => {
    const { usa, pega } = await sala([], 21);
    await usa(BASE);
    expect(pega().efectos).toEqual([]);
  });

  it('Gekido suma [MCCKx1] de Daño por cada uno, y nada a la rama 3', async () => {
    const { usa, pega, c } = await sala([GEKIDO], 5);
    await usa(BASE, { cantidad: 3 });
    expect(pega().daño).toBe(12);
    c.pendientes = [];
    expect(JSON.stringify(await usa('ABUR003R', { variante: 'Reina' }))).not.toMatch(/Daño/);
  });

  it('mueren los que pierden un choque o reciben un ataque; con el Chakra del turno crea otro', async () => {
    const { c, yo, yami, h, quedan, usa, fuego, regenera, turno } = await sala([GEKIDO], 5);
    fuego(300);
    await usa('DEFE003R', { reaccion: true });
    await usa(BASE, { cantidad: 3, reaccion: true });
    expect((resolverAtaque(c, yami.nombre, yo.nombre, 'choque') as { resumen: string }).resumen).toMatch(/Mueren 3 enjambres/);
    expect(quedan()).toBe(57);
    c.pendientes = [];
    const vida = yo.vida;
    fuego(50);
    await h('resolver_ataque', { atacante: yami.nombre, objetivo: yo.nombre, defensa: 'ninguna', contra_enjambres: 2, tecnica: '', hacia: '' });
    expect([quedan(), yo.vida]).toEqual([55, vida]);
    turno();
    const antes = yo.chakra;
    await regenera(true);
    expect([quedan(), yo.chakra]).toEqual([56, antes]);
    await expect(regenera(false)).rejects.toThrow(/ya ha regenerado/);
  });

  it('con todos vivos no crea más', async () => {
    const { regenera } = await sala();
    await expect(regenera(true)).rejects.toThrow(/ya tiene todos/);
  });

  it('no son armas: ni se arrojan ni se empuñan con Bukijutsu', async () => {
    const { usa } = await sala([], 5);
    for (const id of ['BUKI002R', 'BUKI001R']) for (const n of ['Enjambre', 'Kikaichū: Enjambre']) await expect(usa(id, { objetos: [n], centro: 'Yami' })).rejects.toThrow();
  });

  it('salen en las ventanas del combate, como técnica y no como arma', async () => {
    const { opciones } = await sala([], 5);
    const o = await opciones();
    expect(o.tecnicas.find((t) => t.id === BASE)).toMatchObject({ chakra: 0, alcance: 20, apunta: true, unidad: { nombre: 'enjambres', maximo: 4 } });
    expect(o.herramientas).toEqual([]);
    expect(lanzarDelPlan(o, { id: BASE, cantidad: 3, hacia: { x: 0, y: 5 } })).toMatchObject({ id: BASE, cantidad: 3 });
  });

  it('un NPC Aburame también los tiene', async () => {
    const { yami, h } = await sala([], 5, 'Shibi Aburame');
    expect(yami.recursos!.Enjambres).toEqual({ valor: 60, max: 60, aLaVez: 4 });
    await expect(h('tecnica_npc', { npc: yami.nombre, id: BASE, mejoras: [], cantidad: 5 })).rejects.toThrow(/Como mucho 4/);
    await h('tecnica_npc', { npc: yami.nombre, id: BASE, mejoras: [], cantidad: 2 });
  });
});

const HOI = 'ABUR001R';
const restriccion = (p: { efectos: { nombre: string }[] }) => p.efectos.find((e) => e.nombre === 'Restricción');

describe('Rama 1: Kikaichū No Hōi', () => {
  it('se quedan sobre el objetivo: Restricción y un Bloqueo, y Gekido por cada uno', async () => {
    const { yo, yami, usa, pega, quedan } = await sala([GEKIDO], 10);
    await usa(HOI, { cantidad: 3 });
    expect(pega()).toMatchObject({ daño: 12 });
    expect(restriccion(yami)).toMatchObject({ enjambres: 3, de: yo.nombre, turnos: null });
    expect([yami.cuerpoActual.tenketsu, quedan()]).toEqual([56, 60]);
    // De los 4 que maneja a la vez, 3 siguen encima de él.
    await expect(usa(BASE, { cantidad: 2 })).rejects.toThrow(/Como mucho 1 a la vez/);
  });

  it('los demás ataques con enjambres también la aplican mientras siga activa', async () => {
    const { c, yami, usa, pega } = await sala([], 5);
    await usa(HOI, { centro: '10, 0' });
    c.pendientes = [];
    expect(restriccion(yami)).toBeUndefined();
    await usa(BASE, { cantidad: 2 });
    pega();
    expect(restriccion(yami)).toMatchObject({ enjambres: 2 });
  });

  it('si sale del Rango antes de que lleguen, no le dan; ya pegados, da igual', async () => {
    const { yo, yami, usa, pega, turno, h, c } = await sala([], 10);
    await usa(HOI, { cantidad: 2 });
    yami.pos = { ...yami.pos!, y: 80 };
    expect(pega().efectos).toEqual([]);
    expect(restriccion(yami)).toBeUndefined();
    c.pendientes = [];
    yami.pos = { ...yami.pos!, y: 5 };
    await usa(BASE, { cantidad: 2 });
    pega();
    yami.pos = { ...yami.pos!, y: 80 };
    turno();
    expect(restriccion(yami)).toMatchObject({ enjambres: 2 });
    // Al dejar de mantenerla, vuelven.
    await h('desactivar_tecnica', { usuario: yo.nombre, id: yo.mantenidas.find((m) => m.id === HOI)!.nombre });
    expect(JSON.stringify(turno())).toMatch(/se libra de la Restricción/);
    expect([restriccion(yami), yo.recursos!.Enjambres]).toEqual([undefined, { valor: 60, max: 60, aLaVez: 4 }]);
  });

  it('un ataque de área que haga daño los mata; uno normal, no', async () => {
    for (const suya of [true, false]) {
      const { c, yo, yami, h, usa, pega, quedan } = await sala([], 5);
      const area = (quien: typeof yo, mas: object) => registrarTecnica(quien, { id: 'KATO001R', nombre: 'Fuego', naturaleza: 'Katon', nivel: 1, efectos: [{ valor: 30, tipo: 'de Daño' }], ...mas }, { combate: c });
      await usa(HOI, { cantidad: 3 });
      pega();
      c.pendientes = [];
      const radio = [{ valor: 30, tipo: 'de Daño' }, { valor: 3, tipo: 'de Radio' }];
      if (suya) {
        area(yami, {});
        await expect(h('resolver_ataque', { atacante: yami.nombre, objetivo: yami.nombre, defensa: 'ninguna', contra_enjambres: 1, tecnica: '', hacia: '' })).rejects.toThrow(/ataque de área/);
        c.pendientes = [];
        expect(area(yami, { efectos: radio, centroUsuario: true }).join(' ')).toMatch(/mata a los enjambres/);
        expect(yami.vida).toBe(5000);
      } else {
        area(yo, {});
        pega();
        expect(restriccion(yami)).toBeDefined();
        c.pendientes = [];
        area(yo, { efectos: radio, centro: { x: 0, y: 5 } });
        expect(pega().resumen).toMatch(/mata a los enjambres/);
      }
      expect([restriccion(yami), quedan()]).toEqual([undefined, 57]);
    }
  });

  it('o 1 acción y su Fuerza contra el Control de Chakra del Aburame: vuelven vivos', async () => {
    const { yo, yami, h, usa, pega, quedan } = await sala([], 5);
    await usa(HOI, { cantidad: 3 });
    pega();
    const intenta = () => h('resistir_control', { atacante: yo.nombre, objetivo: yami.nombre, tipo: 'control_fisico', liberandose: true });
    const antes = yami.acciones ?? 0;
    expect(await intenta()).toMatchObject({ atacante: 75, defensor: 50, gana: 'atacante' });
    expect(yami.acciones).toBe(antes + 1);
    yami.atributos.FUE = 75;
    expect(await intenta()).toMatchObject({ gana: 'defensor' });
    expect([restriccion(yami), quedan(), yo.recursos!.Enjambres!.fuera]).toEqual([undefined, 60, undefined]);
  });
});

describe('Rama 1: Kikaichū No Tate', () => {
  const golpe = async (valor: number, antes?: (s: Awaited<ReturnType<typeof sala>>) => unknown) => {
    const s = await sala(['Kikaichū No Tate'], 5);
    await antes?.(s);
    s.c.pendientes = [];
    registrarTecnica(s.yami, { id: 'KATO001R', nombre: 'Fuego', naturaleza: 'Katon', nivel: 1, efectos: [{ valor, tipo: 'de Daño' }, { valor: 4, tipo: 'de Lesión' }] }, { combate: s.c });
    const r = resolverAtaque(s.c, s.yami.nombre, s.yo.nombre, 'ninguna') as { manta?: string };
    return { ...s, r, quita: 5000 - s.yo.vida, tenketsu: s.yo.cuerpoActual.tenketsu, lesion: s.yo.efectos.some((e) => e.nombre === 'Lesión') };
  };

  it('cada golpe le cuesta un enjambre y un Tenketsu; no le llegan ni el daño ni los efectos', async () => {
    const x = await golpe(75);
    expect([x.quita, x.lesion, x.quedan(), x.tenketsu]).toEqual([0, false, 59, 59]);
    expect(x.r.manta).toMatch(/Kikaichū No Tate para 75 de daño/);
  });

  it('si pasa de [CCKx1], dos, y entra lo que sobra sin los efectos', async () => {
    const x = await golpe(100);
    expect([x.quita, x.lesion, x.quedan(), x.tenketsu]).toEqual([25, false, 58, 58]);
  });

  it('si se defiende, no actúa: ni al bloquear ni con lo que atraviesa el Bloqueo', async () => {
    const s = await sala(['Kikaichū No Tate'], 5);
    const bloquea = async (valor: number) => {
      s.c.pendientes = [];
      s.fuego(valor);
      await s.usa('DEFE002R');
      return resolverAtaque(s.c, s.yami.nombre, s.yo.nombre, 'bloqueo');
    };
    expect(await bloquea(400)).not.toHaveProperty('motivo');
    expect(s.yo.vida).toBeLessThan(5000);
    expect([s.quedan(), s.yo.cuerpoActual.tenketsu]).toEqual([60, 60]);
  });

  it('apagado, o sin enjambres dentro, el golpe le llega entero', async () => {
    const x = await golpe(75, ({ h, yo }) => h('desactivar_tecnica', { usuario: yo.nombre, id: 'ABUR102E' }));
    expect([x.quita, x.lesion, x.quedan()]).toEqual([75, true, 60]);
    await x.h('desactivar_tecnica', { usuario: x.yo.nombre, id: 'ABUR102E' });
    expect(x.yo.tateApagado).toBeUndefined();
    const y = await golpe(75, async ({ yo, usa, pega }) => {
      yo.recursos!.Enjambres!.valor = 2;
      await usa(HOI, { cantidad: 2 });
      pega();
    });
    expect([y.quita, y.quedan()]).toEqual([75, 2]);
  });
});

describe('Rama 1: Yūdō Mushi', () => {
  it('los pegados repiten el Bloqueo y el daño del Gekido cada turno, desde el siguiente', async () => {
    const { yami, usa, pega, turno } = await sala([GEKIDO, 'Yūdō Mushi'], 5);
    await usa(HOI, { cantidad: 3 });
    pega();
    turno();
    expect([yami.cuerpoActual.tenketsu, yami.vida]).toEqual([56, 4988]);
    expect(JSON.stringify(turno())).toMatch(/Yūdō Mushi: 3 enjambres/);
    expect([yami.cuerpoActual.tenketsu, yami.vida]).toEqual([52, 4976]);
  });

  it('los que iban a morir lo esquivan con la Esquiva activa, por 1 de movimiento; con el Bloqueo, si lo aguanta', async () => {
    const s = await sala(['Yūdō Mushi'], 5);
    const ataca = (nivel: number, valor: number) => {
      registrarTecnica(s.yami, { id: 'KATO001R', nombre: 'Fuego', naturaleza: 'Katon', nivel, efectos: [{ valor, tipo: 'de Daño' }] }, { combate: s.c });
      return s.h('resolver_ataque', { atacante: s.yami.nombre, objetivo: s.yo.nombre, defensa: 'ninguna', contra_enjambres: 2 });
    };
    // Sin nada activo mueren.
    await ataca(1, 30);
    expect(s.quedan()).toBe(58);
    s.turno();
    await s.usa('DEFE001R');
    const antes = s.yo.defendidos ?? 0;
    expect(await ataca(1, 30)).toMatchObject({ resumen: expect.stringMatching(/esquivan Fuego/) });
    expect([s.quedan(), s.yo.defendidos, s.yo.vida]).toEqual([58, antes + 1, 5000]);
    // De más nivel que su Esquiva, no pueden.
    await ataca(5, 30);
    expect(s.quedan()).toBe(56);
    s.turno();
    s.yo.esquiva = null;
    await s.usa('DEFE002R');
    const aguanta = s.yo.bloqueo!.resistencia;
    expect(await ataca(5, 10)).toMatchObject({ resumen: expect.stringMatching(/bloquean Fuego/) });
    expect([s.quedan(), s.yo.bloqueo!.resistencia]).toEqual([56, aguanta - 10]);
  });

  it('sin la especialidad no repiten nada', async () => {
    const { yami, usa, pega, turno } = await sala([GEKIDO], 5);
    await usa(HOI, { cantidad: 3 });
    pega();
    turno();
    turno();
    expect([yami.cuerpoActual.tenketsu, yami.vida, restriccion(yami)]).toEqual([56, 4988, expect.objectContaining({ enjambres: 3 })]);
  });
});

describe('Quitan visión', () => {
  it('2 por enjambre hasta el final del turno siguiente; pegados, mientras sigan ahí', async () => {
    const { yami, usa, pega, turno } = await sala([], 5);
    await usa(BASE, { cantidad: 3 });
    pega();
    expect(reduccionVision(yami)).toBe(6);
    turno();
    expect(reduccionVision(yami)).toBe(6);
    turno();
    expect(reduccionVision(yami)).toBe(0);
    const x = await sala([], 5);
    await x.usa(HOI, { cantidad: 2 });
    x.pega();
    for (let i = 0; i < 3; i++) x.turno();
    expect(reduccionVision(x.yami)).toBe(4);
    // Otro más que se queda suma; al quitárselos, vuelve a ver.
    await x.usa(BASE, { cantidad: 1 });
    x.pega();
    expect(reduccionVision(x.yami)).toBe(6);
    await x.h('desactivar_tecnica', { usuario: x.yo.nombre, id: HOI });
    x.turno();
    expect(reduccionVision(x.yami)).toBe(0);
  });
});

const JUMON = 'ABUR002R';
const KOGEKI = 'ABUR201E';
/** Con una trampa ya puesta en (0, 6) que solo lleva insectos, y Yami a 12 metros. */
async function conTrampa(especialidades: string[] = [], activacion: 'pisar' | 'distancia' = 'pisar') {
  const s = await sala(especialidades, 12);
  colocarTrampa(s.c, s.yo.nombre, { x: 0, y: 6, carga: 'kit', lleva: 'Insectos', activacion, preparada: true });
  /** Yami entra sin verla. */
  const entra = () => {
    s.yami.segundosMovidos = 0;
    const r = mover(s.c, s.yami.nombre, { punto: { x: 0, y: 6 }, segundos: 2 }, (() => { let i = 0; return () => [0.9, 0.05][i++ % 2]!; })());
    return JSON.stringify(r);
  };
  const ataca = (defensa: 'ninguna' | 'esquiva' | 'bloqueo' | 'choque' = 'ninguna', tecnica = JUMON) => resolverAtaque(s.c, s.yo.nombre, s.yami.nombre, defensa, { tecnica }) as { resumen: string; motivo?: string; daño: number };
  return { ...s, entra, ataca };
}

describe('Rama 2: Jumon No Kikai', () => {
  it('solo se usa en una trampa ya puesta: 45 al meterlos, 35 al saltar y no se mantiene', async () => {
    const sin = await sala([], 12);
    await expect(sin.usa(JUMON, { variante: 'Salud' })).rejects.toThrow(/solo se usan en trampas/);
    const s = await conTrampa();
    await s.usa(JUMON, { variante: 'Velocidad' });
    expect([s.yo.chakra, s.yo.mantenidas, s.c.pendientes ?? []]).toEqual([4955, [], []]);
    expect(s.entra()).toMatch(/Salta.*Jumon No Kikai \(35 de Chakra\)/);
    expect([s.yo.chakra, s.yo.trampaDisparada, s.c.trampas]).toEqual([4920, undefined, []]);
    // No los vio venir.
    await s.h('tecnica_npc', { npc: s.yami.nombre, id: 'DEFE001R', mejoras: [] }).catch(() => null);
    expect(s.ataca('esquiva').motivo).toBeDefined();
    expect(s.ataca().resumen).toMatch(/le baja 4 de Velocidad/);
    expect(s.yami.cuerpoActual.velocidad).toBe(6);
  });

  it('el veneno sube con la Infección y se va con ella', async () => {
    const s = await conTrampa();
    await s.usa(JUMON, { variante: 'Tenketsu' });
    s.entra();
    s.ataca();
    expect(s.yami.cuerpoActual.tenketsu).toBe(56);
    s.turno();
    expect(s.yami.cuerpoActual.tenketsu).toBe(55);
    s.yami.efectos = s.yami.efectos.filter((e) => e.nombre !== 'Infección');
    s.turno();
    expect(s.yami.cuerpoActual.tenketsu).toBe(60);
  });

  it('sin Chakra o lejos del Aburame, los insectos no actúan', async () => {
    const s = await conTrampa();
    await s.usa(JUMON, { variante: 'Salud' });
    s.yo.chakra = 30;
    expect(s.entra()).toMatch(/no actúan/);
    expect([s.yo.chakra, s.c.pendientes ?? []]).toEqual([30, []]);
  });

  it('las mejoras de Sigilo son para la trampa, y se cambia de sitio una vez por turno', async () => {
    const s = await conTrampa();
    const antes = s.c.trampas![0]!.sigilo;
    await s.usa(JUMON, { variante: 'Salud', mejoras: [3, 4] });
    expect(s.c.trampas![0]!.sigilo).toBe(antes + 2);
    const lleva = (y: number) => s.h('trampa', { accion: 'mover', personaje: s.yo.nombre, numero: 1, x: 2, y });
    await lleva(8);
    expect(s.c.trampas![0]).toMatchObject({ x: 2, y: 8 });
    await expect(lleva(5)).rejects.toThrow(/ya ha cambiado/);
    s.turno();
    await expect(lleva(90)).rejects.toThrow(/40 m o menos/);
  });

  it('Activadores: la disparan al pasar cerca, el mismo turno y sin pisarla, y no pican', async () => {
    const s = await conTrampa([], 'distancia');
    s.c.trampas![0]!.lleva = 'Sello explosivo';
    await s.usa(JUMON, { variante: 'Activadores' });
    s.yami.pos = { x: 3, y: 12 };
    const r = JSON.stringify(mover(s.c, s.yami.nombre, { punto: { x: 3, y: 6 }, segundos: 2 }));
    expect(r).toMatch(/lo detectan y disparan/);
    expect(s.yo.chakra).toBe(4920);
    expect(s.c.pendientes!.map((x) => x.tecnica.nombre)).toEqual(['Sello explosivo']);
  });
});

describe('Rama 2: Kogeki Mushi', () => {
  it('ataca al saltar y repite cada turno por 15 de Chakra, hasta que lo dejan de pagar', async () => {
    const s = await conTrampa(['Kogeki Mushi']);
    await s.usa(KOGEKI);
    expect(s.yo.chakra).toBe(4975);
    s.entra();
    expect(s.ataca('ninguna', KOGEKI).daño).toBe(37);
    cerrarTurno(s.c);
    expect(s.yo.chakra).toBe(4960);
    expect(s.ataca('ninguna', KOGEKI).daño).toBe(37);
    await s.h('desactivar_tecnica', { usuario: s.yo.nombre, id: KOGEKI });
    cerrarTurno(s.c);
    expect([s.yo.picadores, s.c.pendientes ?? []]).toEqual([undefined, []]);
  });

  it('un choque que los iguala los mata', async () => {
    const s = await conTrampa(['Kogeki Mushi']);
    await s.usa(KOGEKI);
    s.entra();
    s.ataca('ninguna', KOGEKI);
    cerrarTurno(s.c);
    s.yami.choque = { daño: 0 };
    registrarTecnica(s.yami, { id: 'KATO001R', nombre: 'Fuego', naturaleza: 'Katon', nivel: 1, efectos: [{ valor: 37, tipo: 'de Daño' }] }, { combate: s.c });
    s.yami.reaccion = s.yami.ultima;
    expect(s.ataca('choque', KOGEKI).resumen).toMatch(/ya no atacan más/);
    expect(s.yo.picadores).toBeUndefined();
  });
});

describe('Rama 2: Kikai Hyouji', () => {
  const pon = (s: Awaited<ReturnType<typeof sala>>, activacion: 'pisar' | 'distancia', enjambres: number) => colocarTrampa(s.c, s.yo.nombre, { x: 0, y: 6, radio: 2, carga: 'kit', lleva: 'Insectos', activacion, enjambres, preparada: true });
  it('deja enjambres al ponerla, que no puede mandar hasta que salta, y atacan a quien la dispara', async () => {
    const s = await sala(['Kikai Hyouji'], 12);
    expect(pon(s, 'distancia', 5)).toMatchObject({ motivo: expect.stringMatching(/4 enjambres a la vez/) });
    pon(s, 'distancia', 3);
    await expect(s.usa(BASE, { cantidad: 2 })).rejects.toThrow(/Como mucho 1/);
    let i = 0;
    // Aunque sea a distancia, la disparan ellos.
    expect(JSON.stringify(mover(s.c, s.yami.nombre, { punto: { x: 0, y: 6 }, segundos: 2 }, () => [0.9, 0.05][i++ % 2]!))).toMatch(/lo detectan y disparan.*3 enjambres de Shin Aburame atacan/);
    expect(s.pega()).toMatchObject({ daño: 0, efectos: [{ nombre: 'Bloqueo', valor: 4 }, { nombre: 'Reducción de Visión', valor: 6 }] });
    expect([s.quedan(), s.yo.recursos!.Enjambres!.fuera]).toEqual([60, undefined]);
  });

  it('sin la especialidad no puede', async () => {
    expect(pon(await sala([], 12), 'pisar', 1)).toMatchObject({ motivo: expect.stringMatching(/no tiene Kikai Hyouji/) });
  });
});

describe('Rama 2: Jumon No Kansatsu', () => {
  const humo = (s: Awaited<ReturnType<typeof sala>>) => ponerNube(s.c, s.yami, { tipo: 'humo', tecnica: 'Humo', origen: 'HUMO', turnos: 5, centro: { x: 0, y: 12 }, radio: 2, puesta: { turno: s.c.turno - 1, segundo: 1 } });
  /** Yami, en el humo a 12 m, con la trampa a `y`. */
  const enElHumo = async (especialidades: string[], y = 9) => {
    const s = await sala(especialidades, 12);
    colocarTrampa(s.c, s.yo.nombre, { x: 0, y, carga: 'kit', lleva: 'Insectos', activacion: 'distancia', preparada: true });
    await s.usa(JUMON, { variante: 'Salud' });
    s.yami.cuerpoActual.sigilo = 100;
    s.c.iniciativas = { [s.yo.nombre]: 10, [s.yami.nombre]: 5 };
    humo(s);
    cerrarTurno(s.c);
    return s;
  };

  it('lo sigue en el humo si está a 4 m de la trampa, y sus bonos de Sigilo no cuentan', async () => {
    const s = await enElHumo(['Jumon No Kansatsu']);
    expect([ocultoPara(s.yo, s.yami), quienLoSigue(s.c, s.yo, s.yami)]).toEqual([null, 'Los insectos de Shin Aburame siguen']);
    expect(JSON.stringify(describirEscenario(s.c))).toMatch(/a 4 m de Trampa de Insectos.*nota 1 ser vivo/);
    const r = await s.h('tirada_sigilo', { personaje: s.yami.nombre, buscador: s.yo.nombre });
    expect(r.oculto).toMatch(/Sigilo 20 \(Los insectos de Shin Aburame siguen su rastro: sin modificadores\)/);
  });

  it('sin la especialidad o fuera de esa zona, no', async () => {
    for (const s of [await enElHumo([]), await enElHumo(['Jumon No Kansatsu'], 5)]) expect(ocultoPara(s.yo, s.yami)).toMatchObject({ humo: true });
  });

  it('no distingue al verdadero entre sus clones', async () => {
    const s = await enElHumo(['Jumon No Kansatsu']);
    s.yami.clones = { cantidad: 2 } as never;
    expect(distinguir(s.c, s.yo, s.yami).ve).toBe(false);
  });

  it('avisa al instante de la trampa que salta en su zona', async () => {
    const s = await conTrampa(['Jumon No Kansatsu']);
    await s.usa(JUMON, { variante: 'Salud' });
    expect(s.entra()).toMatch(/Kansatsu: Shin Aburame sabe al instante que ha saltado Trampa de Insectos por Yami/);
  });
});

describe('Rama 3: el Insecto Explorador', () => {
  const MICHIBIKI = 'ABUR003R';
  const manda = (s: Awaited<ReturnType<typeof sala>>, centro: string) => s.usa(MICHIBIKI, { variante: 'Explorador', centro });
  const esconde = (s: Awaited<ReturnType<typeof sala>>) => (s.yami.ocultoDe = { [s.yo.nombre]: { turno: 1, desde: 0, visto: { x: 0, y: 12 } } });

  it('vuelve al turno siguiente y deja a la vista a quien se esconde y las trampas de la zona', async () => {
    const s = await sala([], 20);
    colocarTrampa(s.c, s.yami.nombre, { x: 2, y: 20, carga: 'kit', lleva: 'Kunai', activacion: 'pisar', preparada: true });
    esconde(s);
    expect(JSON.stringify(await manda(s, '0, 19'))).toMatch(/va a \(0, 19\) y mirará 4 m/);
    expect([s.yo.chakra, s.c.pendientes ?? []]).toEqual([4970, []]);
    s.turno();
    s.yo.cooldowns = {};
    await expect(manda(s, '0, 5')).rejects.toThrow(/aún no ha vuelto/);
    expect([ocultoPara(s.yo, s.yami) !== null, s.c.trampas![0]!.vista]).toEqual([true, undefined]);
    expect(s.turno().avisos.join(' ')).toMatch(/Explorador de Shin Aburame vuelve.*Yami está en \(0, 20\): ya no está oculto; hay una trampa en \(2, 20\)/);
    expect([ocultoPara(s.yo, s.yami), s.c.trampas![0]!.vista, s.yo.explorador]).toEqual([null, true, undefined]);
  });

  it('si se fue antes de que volviera, solo se sabe dónde estaba', async () => {
    const s = await sala([], 20);
    esconde(s);
    await manda(s, '0, 19');
    s.turno();
    s.yami.pos = { x: 15, y: 20 };
    expect(s.turno().avisos.join(' ')).toMatch(/Yami estaba en \(0, 20\), pero ya se ha ido/);
    expect(ocultoPara(s.yo, s.yami)).toMatchObject({ visto: { x: 0, y: 20 } });
  });

  it('por segundos, lo cuenta en el segundo 3 del turno siguiente', async () => {
    const s = await sala([], 20);
    s.c.iniciativas = { [s.yo.nombre]: 10, [s.yami.nombre]: 5 };
    esconde(s);
    await manda(s, '0, 19');
    s.turno();
    expect(ocultoPara(s.yo, s.yami)).not.toBeNull();
    s.turno();
    expect(ocultoPara(s.yo, s.yami)).toBeNull();
  });

  it('en las ventanas se apunta como un área a 40 m, y no sale mientras está fuera', async () => {
    const s = await sala([], 20);
    const formas = async () => (await s.opciones()).tecnicas.find((t) => t.id === MICHIBIKI)!.variantes!.map((v) => [v.nombre, v.apunta, v.alcance, v.radio]);
    expect((await formas())[0]).toEqual(['Explorador', true, 40, 4]);
    await manda(s, '0, 19');
    expect((await formas()).map((v) => v[0])).toEqual(['Reina']);
  });
});

describe('Rama 3: el Insecto Reina', () => {
  const MICHIBIKI = 'ABUR003R';
  const pon = (s: Awaited<ReturnType<typeof sala>>, centro?: string) => s.usa(MICHIBIKI, { variante: 'Reina', ...(centro ? { centro } : {}) });
  /** Se la pone a Yami, que está a 1 m, ganando la tirada. */
  const puesta = async () => {
    const s = await sala([], 1);
    s.yami.cuerpoActual.sigilo = 5;
    expect(JSON.stringify(await pon(s))).toMatch(/le pone el Insecto Reina a Yami sin que lo note/);
    return s;
  };

  it('a mano y con Sigilo; quien la lleva no se esconde, ni entre sus clones', async () => {
    const s = await puesta();
    expect([s.yo.chakra, s.yo.acciones]).toEqual([4970, 1]);
    s.yami.pos = { x: 0, y: 12 };
    s.yami.clones = { cantidad: 2 } as never;
    expect([quienLoSigue(s.c, s.yo, s.yami), distinguir(s.c, s.yo, s.yami).ve]).toEqual(['Los insectos de Shin Aburame siguen', true]);
    s.yami.pos = { x: 0, y: 41 };
    expect(quienLoSigue(s.c, s.yo, s.yami)).toBeUndefined();
  });

  it('si se da cuenta, no se la pone; lejos, ni lo intenta', async () => {
    const s = await sala([], 1);
    s.yami.cuerpoActual.sigilo = 60;
    expect(JSON.stringify(await pon(s, 'Yami'))).toMatch(/se da cuenta/);
    expect(s.yo.reina).toBeUndefined();
    const lejos = await sala([], 5);
    await expect(pon(lejos, 'Yami')).rejects.toThrow(/a mano, a 2 m como mucho/);
    expect(lejos.yo.chakra).toBe(5000);
  });

  it('sola en el suelo, dura 4 turnos y vuelve; solo tiene una', async () => {
    const s = await sala([], 10);
    expect(JSON.stringify(await pon(s))).toMatch(/deja el Insecto Reina en \(0, 0\), 4 turnos/);
    s.yo.cooldowns = {};
    await expect(pon(s)).rejects.toThrow(/ya está fuera/);
    for (let i = 0; i < 3; i++) s.turno();
    expect(s.yo.reina).toBeDefined();
    expect(s.turno().avisos.join(' ')).toMatch(/Reina de Shin Aburame no aguanta más fuera/);
    expect(s.yo.reina).toBeUndefined();
  });

  it('cada «Turno extra» la deja un turno más fuera', async () => {
    const s = await sala([], 10);
    expect(JSON.stringify(await s.usa(MICHIBIKI, { variante: 'Reina', mejoras: [3, 4, 5] }))).toMatch(/, 7 turnos/);
  });

  it('un área con daño que da a quien la lleva la mata, y no hay otra', async () => {
    const s = await puesta();
    registrarTecnica(s.yami, { id: 'KATO001R', nombre: 'Fuego', naturaleza: 'Katon', nivel: 1, centroUsuario: true, efectos: [{ valor: 50, tipo: 'de Daño' }, { valor: 5, tipo: 'de Radio' }] }, { combate: s.c });
    expect(s.yo).toMatchObject({ sinReina: true });
    s.yo.cooldowns = {};
    await expect(pon(s)).rejects.toThrow(/ha muerto/);
  });

  it('en las ventanas se apunta a 2 m', async () => {
    const s = await sala([], 1);
    expect((await s.opciones()).tecnicas.find((t) => t.id === MICHIBIKI)!.variantes![1]).toMatchObject({ nombre: 'Reina', apunta: true, alcance: 2 });
  });
});

describe('Rama 3: los enjambres van detrás de la Reina, y las zonas de más', () => {
  const MICHIBIKI = 'ABUR003R';
  /** Yami lleva la Reina y está a 30 m, detrás de una roca. */
  const conReina = async (especialidades: string[] = []) => {
    const s = await sala(especialidades, 1);
    s.yami.cuerpoActual.sigilo = 5;
    await s.usa(MICHIBIKI, { variante: 'Reina' });
    s.turno();
    s.yami.pos = { x: 0, y: 30 };
    s.c.mapa!.elementos.push({ nombre: 'Roca', tipo: 'obstaculo', x: 0, y: 25, radio: 3, altura: 5 });
    return s;
  };

  it.each([[[]], [[GEKIDO]]])('llegan a 30 m y por detrás de una roca, aunque se mueva (%j)', async (esp) => {
    const s = await conReina(esp);
    await s.usa(BASE, { cantidad: 2, centro: 'Yami' });
    s.yami.pos = { x: 10, y: 30 };
    expect(s.pega().efectos).toMatchObject([{ nombre: 'Bloqueo' }, { nombre: 'Reducción de Visión' }]);
  });

  it('sin la Reina no llegan, y con ella aún se pueden esquivar', async () => {
    const s = await conReina();
    await s.usa(BASE, { cantidad: 2 });
    delete s.yo.reina;
    expect(s.pega().efectos ?? []).toEqual([]);
    const d = await conReina();
    await d.usa(BASE, { cantidad: 2 });
    d.yami.esquiva = { potencial: 50, nivel: 3 } as never;
    expect(JSON.stringify(resolverAtaque(d.c, d.yo.nombre, d.yami.nombre, 'esquiva'))).toMatch(/esquiva/);
    expect(d.yami.efectos).toEqual([]);
  });

  it('en las ventanas, los enjambres se apuntan hasta 40 m', async () => {
    const s = await conReina();
    expect((await s.opciones()).tecnicas.find((t) => t.id === BASE)!.alcance).toBe(40);
  });

  it('cada «Zona extra» deja mirar otra zona en el mismo viaje', async () => {
    const s = await sala([], 20);
    const lanza = (mejoras: number[], centro: string) => s.usa(MICHIBIKI, { variante: 'Explorador', mejoras, centro });
    expect(JSON.stringify(await lanza([0], '0, 10; 0, 19'))).toMatch(/va a \(0, 10\) y a \(0, 19\)/);
    s.yami.ocultoDe = { [s.yo.nombre]: { turno: 1, desde: 0, visto: { x: 0, y: 12 } } };
    s.turno();
    s.turno();
    expect(ocultoPara(s.yo, s.yami)).toBeNull();
    s.yo.cooldowns = {};
    expect(JSON.stringify(await lanza([], '0, 10; 0, 19'))).toMatch(/2 zonas, y puede mirar 1/);
  });

  it('las ventanas piden un punto por zona, o uno solo', async () => {
    const s = await sala([], 20);
    const t = await tecnicaConMejoras(s.ficha as unknown as Parameters<typeof tecnicaConMejoras>[0], s.c, rutaDocs, { id: MICHIBIKI, mejoras: [0, 1], prestadas: [] });
    expect((t as { variantes: object[] }).variantes[0]).toMatchObject({ zonas: true, juntos: true, ninkens: [{ nombre: 'Zona 2', alcance: 40 }, { nombre: 'Zona 3' }] });
  });
});

describe('Rama 3: Kōsatsu No Hime', () => {
  const MICHIBIKI = 'ABUR003R';
  const HIME = 'Kōsatsu No Hime';
  const dentro = (s: Awaited<ReturnType<typeof sala>>) => s.usa(MICHIBIKI, { variante: 'Dentro del cuerpo' });

  it('el Explorador va, vuelve y lo cuenta al acabar el mismo turno', async () => {
    const s = await sala([HIME], 20);
    s.yami.ocultoDe = { [s.yo.nombre]: { turno: 1, desde: 0, visto: { x: 0, y: 12 } } };
    await s.usa(MICHIBIKI, { variante: 'Explorador', centro: '0, 19' });
    expect(s.turno().avisos.join(' ')).toMatch(/Yami está en \(0, 20\): ya no está oculto/);
    expect(s.yo.explorador).toBeUndefined();
  });

  it('dentro del cuerpo: 30 de Chakra una vez, ocupa un enjambre y resta 4 al Sigilo de lo que le hagan a escondidas', async () => {
    const s = await sala([HIME], 1);
    await dentro(s);
    expect([s.yo.chakra, s.yo.recursos!.Enjambres!.fuera]).toEqual([4970, 1]);
    s.turno();
    expect([s.yo.chakra >= 4970, s.yo.mantenidas]).toEqual([true, []]);
    s.yo.cooldowns = {};
    await expect(dentro(s)).rejects.toThrow(/ya está dentro/);
    await expect(s.usa(BASE, { cantidad: 4 })).rejects.toThrow(/Como mucho 3/);
    const r = await s.h('tirada_sigilo', { personaje: s.yami.nombre, buscador: s.yo.nombre });
    expect(r.oculto).toMatch(/Sigilo 16\b/);
    // Solo moverse a escondidas no va contra él.
    s.yami.acciones = 0;
    s.turno();
    const m = await s.h('tirada_sigilo', { personaje: s.yami.nombre, buscador: s.yo.nombre, moverse: true });
    expect(m.oculto).toMatch(/Sigilo 20\b/);
  });

  it('al mandarlo fuera deja de protegerle; sin la especialidad no puede', async () => {
    const s = await sala([HIME], 10);
    await dentro(s);
    s.yo.cooldowns = {};
    await s.usa(MICHIBIKI, { variante: 'Explorador', centro: '0, 9' });
    expect([s.yo.exploradorDentro, s.yo.recursos!.Enjambres!.fuera]).toEqual([undefined, undefined]);
    await expect(dentro(await sala([], 10))).rejects.toThrow(/es de Kōsatsu No Hime/);
  });

  it('en las ventanas sale como una forma más, sin apuntar', async () => {
    const formas = async (e: string[]) => (await (await sala(e, 10)).opciones()).tecnicas.find((t) => t.id === MICHIBIKI)!.variantes!.map((v) => [v.nombre, v.apunta]);
    expect(await formas([HIME])).toEqual([['Explorador', true], ['Reina', true], ['Dentro del cuerpo', false]]);
    expect(await formas([])).toHaveLength(2);
  });

  it('la Reina vuela a 20 m con un enjambre, se la puede mover y un área no la mata', async () => {
    const s = await sala([HIME], 15);
    const pon = (centro: string) => s.usa(MICHIBIKI, { variante: 'Reina', centro });
    s.yami.cuerpoActual.sigilo = 5;
    expect(JSON.stringify(await pon('Yami'))).toMatch(/a Yami sin que lo note/);
    expect([s.yo.reina!.sobre, s.yo.recursos!.Enjambres!.fuera]).toEqual(['Yami', 1]);
    registrarTecnica(s.yami, { id: 'KATO001R', nombre: 'Fuego', naturaleza: 'Katon', nivel: 1, centroUsuario: true, efectos: [{ valor: 50, tipo: 'de Daño' }, { valor: 5, tipo: 'de Radio' }] }, { combate: s.c });
    expect([s.yo.reina!.sobre, s.yo.sinReina]).toEqual(['Yami', undefined]);
    s.yo.cooldowns = {};
    await pon('0, 1');
    expect([s.yo.reina!.sitio, s.yo.recursos!.Enjambres!.fuera]).toEqual([{ x: 0, y: 1 }, undefined]);
    s.yo.cooldowns = {};
    await expect(pon('0, 25')).rejects.toThrow(/vuela a 20 m como mucho/);
    expect((await s.opciones()).tecnicas.find((t) => t.id === MICHIBIKI)!.variantes![1]).toMatchObject({ nombre: 'Reina', alcance: 20 });
  });
});

describe('Rama 3: Fukumimizu No Tsubo', () => {
  const TSUBO = 'ABUR302E';
  const VASIJA = 'Fukumimizu No Tsubo';
  const cambia = (s: Awaited<ReturnType<typeof sala>>, variante: string) => s.usa(TSUBO, { variante });

  it('es un objeto: al empezar el combate la lleva, no se gasta al usarla y sin ella no se puede', async () => {
    const s = await sala([VASIJA], 10);
    const herramientas = () => JSON.stringify(s.ficha.datos.inventario);
    expect(herramientas()).toContain('Vasija Aburame');
    expect((await s.opciones()).herramientas.some((o) => /vasija/i.test(o.nombre))).toBe(false);
    await s.usa(TSUBO, { variante: 'Misma raza', objetos: ['Vasija Aburame'] });
    expect(herramientas()).toContain('Vasija Aburame');
    const otra = await sala([VASIJA], 10);
    await otra.h('cambiar_inventario', { accion: 'perder', objeto: 'Vasija Aburame', cantidad: 1, motivo: 'se la quitan' });
    expect((await otra.opciones()).tecnicas.some((t) => t.id === TSUBO)).toBe(false);
    await expect(otra.usa(TSUBO, { variante: 'Misma raza' })).rejects.toThrow(/no lleva su vasija/);
  });

  it('cambiar la raza gasta el turno completo y hasta que acaba no atacan', async () => {
    const s = await sala([VASIJA], 5);
    expect(JSON.stringify(await cambia(s, 'Venenosos'))).toMatch(/ahora manda venenosos \(60\/60\)/);
    expect([s.yo.acciones, s.yo.chakra, s.yo.razaKikaichu]).toEqual([3, 5000, 'Venenosos']);
    s.yo.acciones = 0;
    await expect(s.usa(BASE)).rejects.toThrow(/está cambiando los insectos/);
    s.turno();
    s.yo.cooldowns = {};
    await s.usa(BASE, { cantidad: 4 });
    expect(s.pega()).toMatchObject({ daño: 0, efectos: expect.arrayContaining([expect.objectContaining({ nombre: 'Infección', valor: 4 }), expect.objectContaining({ nombre: 'Reducción de Visión', valor: 8 })]) });
    expect(s.yami.cuerpoActual.tenketsu).toBe(60);
    await expect(cambia(s, 'Normales')).rejects.toThrow(/turno completo/);
    s.turno();
    await expect(cambia(s, 'Chupadores')).rejects.toThrow(/hay ahora normales/);
    await cambia(s, 'Normales');
    expect([s.yo.razaKikaichu, s.yo.vasija]).toEqual([undefined, { valor: 60, max: 60, raza: 'Venenosos' }]);
  });

  it.each([
    ['Chupadores', (y: { chakra: number }) => y.chakra, 5000, 4980],
    ['Pegajosos', (y: { cuerpoActual: { velocidad: number } }) => y.cuerpoActual.velocidad, 10, 6],
  ] as const)('%s: su efecto por cada uno de los 4', async (raza, mira, antes, despues) => {
    const s = await sala([VASIJA], 5);
    await cambia(s, raza);
    s.turno();
    s.yami.chakra = 5000;
    expect(mira(s.yami as never)).toBe(antes);
    await s.usa(BASE, { cantidad: 4 });
    s.pega();
    expect(mira(s.yami as never)).toBe(despues);
    expect(s.yami.cuerpoActual.tenketsu).toBe(60);
  });

  it('pegados con Yūdō Mushi repiten lo de su raza; al cambiar, vuelven', async () => {
    const s = await sala([VASIJA, 'Yūdō Mushi'], 2);
    await cambia(s, 'Venenosos');
    s.turno();
    s.yo.cooldowns = {};
    await s.usa(HOI, { cantidad: 2 });
    s.pega();
    const infeccion = () => s.yami.efectos.find((e) => e.nombre === 'Infección')?.valor;
    expect([infeccion(), s.yo.recursos!.Enjambres!.fuera]).toEqual([2, 2]);
    s.turno();
    const antes = infeccion()!;
    expect(JSON.stringify(s.turno())).toMatch(/2 de Infección/);
    expect(infeccion()).toBeGreaterThanOrEqual(antes + 2);
    await cambia(s, 'Normales');
    expect(s.yo.recursos!.Enjambres!.fuera).toBeUndefined();
    expect(s.yami.efectos.some((e) => e.nombre === 'Restricción')).toBe(false);
  });

  it('con la misma raza no gasta acción y repone los muertos hasta vaciarse', async () => {
    const s = await sala([VASIJA], 5);
    await cambia(s, 'Misma raza');
    expect(s.yo.acciones ?? 0).toBe(0);
    s.yo.recursos!.Enjambres!.valor = 20;
    s.turno();
    expect([s.quedan(), s.yo.vasija!.valor]).toEqual([60, 20]);
    s.yo.recursos!.Enjambres!.valor = 10;
    s.turno();
    expect([s.quedan(), s.yo.vasija!.valor]).toEqual([30, 0]);
    await expect(cambia(s, 'Venenosos')).rejects.toThrow(/repone sola/);
  });

  it('mientras los cambia, Tate no para golpes', async () => {
    const s = await sala([VASIJA, 'Kikaichū No Tate'], 5);
    await cambia(s, 'Pegajosos');
    s.fuego(50);
    expect((resolverAtaque(s.c, s.yami.nombre, s.yo.nombre, 'ninguna') as { daño: number }).daño).toBe(50);
  });

  it('en las ventanas salen las razas y, sin acciones, solo la misma', async () => {
    const s = await sala([VASIJA], 5);
    const formas = async () => (await s.opciones()).tecnicas.find((t) => t.id === TSUBO)?.variantes?.map((v) => v.nombre);
    expect(await formas()).toEqual(['Venenosos', 'Chupadores', 'Pegajosos', 'Misma raza']);
    s.yo.acciones = 1;
    expect(await formas()).toEqual(['Misma raza']);
    s.yo.acciones = 0;
    expect(lanzarDelPlan(await s.opciones(), { id: TSUBO, variante: 'Chupadores' })).toMatchObject({ id: TSUBO, variante: 'Chupadores' });
    const sin = await sala([], 5);
    expect((await sin.opciones()).tecnicas.some((t) => t.id === TSUBO)).toBe(false);
    await expect(cambia(sin, 'Venenosos')).rejects.toThrow();
  });
});

describe('Rama 3: Rinkaichū', () => {
  const RINKA = 'ABUR303E';
  const con = async (lejos = 1, mas: string[] = [], rival = 'Yami') => {
    const s = await sala(['Rinkaichū', ...mas], lejos, rival);
    await s.usa(RINKA);
    const golpe = (de: typeof s.yo, a: typeof s.yo, efectos = [{ valor: 20, tipo: 'de Daño' }], defensa: 'ninguna' | 'esquiva' | 'bloqueo' = 'ninguna') => {
      s.c.pendientes = [];
      registrarTecnica(de, { id: 'TAIJ002R', nombre: 'Golpe Fuerte', naturaleza: 'Taijutsu', nivel: 1, efectos }, { combate: s.c });
      return (resolverAtaque(s.c, de.nombre, a.nombre, defensa) as { resumen: string }).resumen;
    };
    return { ...s, golpe, dentro: (p = s.yami) => p.efectos.some((e) => e.nombre === 'Rinkaichū'), cuerpo: () => [s.yami.cuerpoActual.salud, s.yami.cuerpoActual.velocidad] };
  };

  it('se eligen en el primer turno, sin acción ni Chakra; después ya no', async () => {
    const s = await con();
    expect([s.yo.rinkaichu, s.yo.acciones ?? 0, s.yo.chakra, (s.c.pendientes ?? []).length]).toEqual([true, 0, 5000, 0]);
    await expect(s.usa(RINKA)).rejects.toThrow();
    const tarde = await sala(['Rinkaichū']);
    tarde.turno();
    await expect(tarde.usa(RINKA)).rejects.toThrow(/primer turno/);
    await expect((await sala([])).usa(RINKA)).rejects.toThrow();
  });

  it('un golpe que llega los mete: sangra al entrar y otra vez cada turno', async () => {
    const s = await con();
    expect(s.golpe(s.yo, s.yami)).toMatch(/entra en Yami/);
    expect([s.cuerpo(), s.yo.recursos!.Enjambres!.fuera]).toEqual([[29, 10], 1]);
    // Otro golpe no mete más.
    expect(s.golpe(s.yo, s.yami)).not.toMatch(/Rinkaichū/);
    s.turno();
    expect(s.cuerpo()).toEqual([29, 10]);
    s.turno();
    expect(s.cuerpo()).toEqual([27, 10]);
    // Da igual que se aleje.
    s.yami.pos = { x: 0, y: 90, z: 0 };
    s.turno();
    expect(s.cuerpo()).toEqual([24, 10]);
    expect(s.yami.cuerpoActual.tenketsu).toBe(60);
  });

  it('si bloquea el golpe no entran', async () => {
    const s = await con();
    s.yami.bloqueo = { resistencia: 500 } as never;
    s.golpe(s.yo, s.yami, undefined, 'bloqueo');
    expect(s.dentro()).toBe(false);
  });

  it('el Kikaichu es un toque a 2 m, con 1 acción y sin quitar visión', async () => {
    const s = await con();
    await s.usa(BASE);
    expect(s.yo.acciones).toBe(1);
    expect(s.pega().resumen).toMatch(/entra en Yami/);
    expect([s.cuerpo(), s.yami.efectos.some((e) => e.nombre === 'Bloqueo' || e.nombre === 'Reducción de Visión')]).toEqual([[29, 10], false]);
    const lejos = await con(5);
    await lejos.usa(BASE);
    lejos.pega();
    expect(lejos.dentro()).toBe(false);
  });

  it('con el Hōi, además, una Lesión al activarlo y otra cada turno', async () => {
    const s = await con();
    s.golpe(s.yo, s.yami);
    s.c.pendientes = [];
    await s.usa(HOI);
    expect([s.cuerpo(), s.yo.chakra, s.c.pendientes]).toEqual([[29, 9], 4955, []]);
    s.turno();
    expect(s.cuerpo()).toEqual([29, 9]);
    s.turno();
    s.turno();
    expect(s.cuerpo()).toEqual([24, 7]);
    expect(s.yami.efectos.some((e) => e.nombre === 'Restricción')).toBe(false);
  });

  it('los mata un ataque suyo que haga sangrar, no el del Aburame', async () => {
    const s = await con();
    s.golpe(s.yo, s.yami);
    const corte = [{ valor: 5, tipo: 'de Daño' }, { valor: 4, tipo: 'de Sangrado' }];
    s.golpe(s.yo, s.yami, corte);
    expect(s.dentro()).toBe(true);
    s.golpe(s.yami, s.yami);
    expect(s.dentro()).toBe(true);
    expect(s.golpe(s.yami, s.yami, corte)).toMatch(/mata a los Rinkaichū/);
    expect([s.dentro(), s.quedan(), s.yo.recursos!.Enjambres!.fuera]).toEqual([false, 59, undefined]);
  });

  it('crear uno cuesta 1 de Salud y regenera el Chakra igual', async () => {
    const s = await con();
    s.yo.recursos!.Enjambres!.valor = 50;
    await s.regenera(true);
    expect([s.quedan(), s.yo.cuerpoActual.salud, s.yo.chakra]).toEqual([51, 29, 5240]);
  });

  it('ni Tate ni enjambres en las trampas; el Explorador llega a la mitad; la vasija solo es reserva', async () => {
    const s = await con(5, ['Kikaichū No Tate', 'Kikai Hyouji', 'Fukumimizu No Tsubo']);
    s.fuego(50);
    expect((resolverAtaque(s.c, s.yami.nombre, s.yo.nombre, 'ninguna') as { daño: number }).daño).toBe(50);
    expect(JSON.stringify(colocarTrampa(s.c, s.yo.nombre, { x: 1, y: 1, carga: 'kit', lleva: 'Kunai', activacion: 'pisar', preparada: true, enjambres: 1 }))).toMatch(/mueren fuera de un cuerpo/);
    const o = await s.opciones();
    const de = (id: string) => o.tecnicas.find((t) => t.id === id);
    expect(de('ABUR003R')!.variantes!.find((v) => v.nombre === 'Explorador')!.alcance).toBe(20);
    expect(de('ABUR302E')!.variantes!.map((v) => v.nombre)).toEqual(['Misma raza']);
    expect(de(BASE)).toMatchObject({ alcance: 2 });
    expect(de(BASE)!.unidad).toBeUndefined();
    expect(de(HOI)!.apunta).toBe(false);
    expect(de(RINKA)).toBeUndefined();
    await s.usa('ABUR003R', { variante: 'Explorador', centro: '0, 5' });
    expect(s.yo.explorador!.rango).toBe(20);
  });

  it('en las ventanas del primer turno se pueden elegir', async () => {
    const s = await sala(['Rinkaichū']);
    expect((await s.opciones()).tecnicas.find((t) => t.id === RINKA)).toMatchObject({ chakra: 0, apunta: false });
    s.turno();
    expect((await s.opciones()).tecnicas.some((t) => t.id === RINKA)).toBe(false);
  });

  it('un rival que también los domina es inmune', async () => {
    const s = await con();
    s.yami.especialidades = [RINKA];
    expect(s.golpe(s.yo, s.yami)).toMatch(/también los domina/);
    expect(s.dentro()).toBe(false);
  });
});
