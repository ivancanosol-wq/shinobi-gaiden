import { fileURLToPath } from 'node:url';
import { CONGELADO, dejarElTsuga, DORMIDO, OCULTARSE, panelCombate, perderPreparacion, resolverAtaque, type Combate, type LanzaPlan, type PlanDeNpc } from '@shinobi/motor';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { textoCombateParaNarrador } from './chat.js';
import type { ContextoSesion, DatosSesion } from './datos-sesion.js';
import type { PartidaCargada } from './datos.js';
import { herramientasSesion, type ContextoHerramientas } from './herramientas/sesion.js';
import { declararTurno, guardandoAlFinal, herramientaDeclararRivales, jugarSegundo, textoDeclarar } from './segundo-a-segundo.js';

/** El turno se para en cada segundo (Ivan, 29-12-2026). */
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
const ATR = { FUE: 75, DES: 50, CCK: 75, INT: 75 };
const CUERPO = { salud: 30, velocidad: 10, tenketsu: 60, sigilo: 20 };

/** `antes`: el rival declara antes que el PJ. */
async function sala({ antes = false, clan = 'Uchiha', y = 8 } = {}) {
  let n = 0;
  const sesion = new Proxy({}, { get: (_o, k) => async (...a: unknown[]) => (k === 'empezarMision' ? { id: `m${++n}`, tipo: a[1], rangoInicial: a[2], rangoFinal: a[2], estado: {} } : k === 'hechosDe' ? [] : { id: `x${++n}` }) }) as DatosSesion;
  const ramas = [1, 2, 3].map((rama) => ({ rama, nivel: 3, mejoras: [] }));
  const PJ = `Ren ${clan}`;
  const arboles = [...['Taijutsu', 'Defensivo', 'Bukijutsu', 'Resistencia'].map((arbol) => ({ arbol, documento: 'tecnicas-academia', ramas, especialidades: [] })), ...(clan === 'Inuzuka' ? [{ arbol: 'Clan Inuzuka (Konoha)', documento: 'clan-konoha-inuzuka', ramas, especialidades: [] }] : []), { arbol: 'Doton', documento: 'elemento-doton', ramas, especialidades: [] }];
  const ficha = { nombre: PJ, aldea: 'KONOHA', clan, rango: 'ACADEMIA', exp: 20000, ryos: 0, bingo: 0, vidaActual: 500, chakraActual: 500, atributos: ATR, cuerpo: CUERPO, datos: { arboles, inventario: [{ nombre: 'Kunai', categoria: 'Arrojadizas', tamano: 1, municion: 5 }], ...(clan === 'Inuzuka' ? { ninken: [{ nombre: 'Llac', aspecto: 'x' }] } : {}) } };
  const partida = { id: 'p1', contadorAprendizaje: 0, diaMundo: 1, estacionMundo: 'PRIMAVERA', anioMundo: 100, misionActiva: null, borradorCreacion: null, ficha } as unknown as PartidaCargada;
  const estado: ContextoSesion = { mision: null, npcs: [], diario: [], historia: [], marcaBingo: 0, antecedentes: null };
  const ctx: ContextoHerramientas = { sesion, partida, estado, rutaDocs };
  const h = (nombre: string, e: object) => herramientasSesion(ctx).find((x) => x.definicion.name === nombre)!.ejecutar(e) as Promise<Record<string, unknown>>;
  await h('empezar_mision', { tipo: 'ACADEMIA', rango: 'E' });
  await h('empezar_combate', { rivales: [{ nombre: 'Yami', miembros: 1, ...ATR, ...CUERPO }] });
  const c = () => estado.mision!.estado.combate as Combate;
  c().iniciativas = antes ? { Yami: 1, [PJ]: 20 } : { Yami: 20, [PJ]: 1 };
  await h('escenario', { posiciones: [{ nombre: PJ, x: 0, y: 0 }, { nombre: 'Yami', x: 0, y }], elementos: [] });
  for (const p of c().participantes) {
    Object.assign(p, { vida: 5000, vidaMax: 5000, chakra: 9000, chakraMax: 9000 });
    delete p.accionExtra;
  }
  const yo = () => c().participantes.find((p) => p.esPJ)!;
  const yami = () => c().participantes.find((p) => p.nombre === 'Yami')!;
  /** Lo que declara Claude, pasando por su herramienta. */
  const rivales = (npcs: unknown) => async () => {
    let planes: PlanDeNpc[] = [];
    await herramientaDeclararRivales(ctx, { declarar: (p) => (planes = p) }).ejecutar({ npcs });
    return planes;
  };
  return { ctx, h, c, yo, yami, PJ, rivales };
}
const KUNAI: LanzaPlan = { id: 'BUKI002R', nombre: 'Ataque Arrojadizo', apunta: true, objetos: ['Kunai'] };
const FUERTE: LanzaPlan = { id: 'TAIJ002R', nombre: 'Golpe Fuerte', apunta: false };
const nada = async () => [];
beforeEach(() => void vi.spyOn(Math, 'random').mockReturnValue(0.45));

describe('el turno se para en cada segundo', () => {
  it('lo del rival que declara después se hace en su segundo y se ve en el mapa antes de decidir el siguiente', async () => {
    const { ctx, c, yo, yami, rivales, PJ } = await sala();
    await declararTurno(ctx, { texto: 'Lanzo un kunai en el 1 y otro en el 3', reacciones: [], acciones: [KUNAI, { ...KUNAI, segundo: 3 }] }, rivales([
      { npc: 'Yami', acciones: [
        { segundo: 1, herramienta: 'mover', entrada: { personaje: 'Yami', segundos: 1, x: 4, y: 8 } },
        { segundo: 2, herramienta: 'tecnica_npc', entrada: { npc: 'Yami', id: 'BUKI002R', mejoras: [], objetos: ['Kunai'], centro: PJ } },
      ], defensas: [{ segundo: 1, defensa: ['ninguna'] }, { segundo: 3, defensa: ['esquiva'] }] },
    ]));
    expect(c().enCurso).toMatchObject({ segundo: 0, acciones: [{ cae: 1 }, { cae: 3 }] });
    // Lo que ha declarado el rival no sale en lo que ve la app.
    expect(JSON.stringify(panelCombate(c()))).not.toMatch(/tecnica_npc|"rivales"/);

    const uno = await jugarSegundo(ctx, { reacciones: [], acciones: [{ ...KUNAI, hacia: { x: 0, y: 8 } }], pasos: [{ segundo: 1, hacia: { x: 2, y: 0 } }] });
    expect(uno).toMatchObject({ segundo: 1, acabado: false });
    expect(yami().pos).toMatchObject({ x: 4, y: 8 });
    expect(yo().pos).toMatchObject({ x: 2, y: 0 });
    expect(uno.enElAire!.posiciones.find((p) => p.nombre === 'Yami')).toMatchObject({ x: 4, y: 8 });
    expect(uno.sucesos).toEqual(['Usas Ataque Arrojadizo.', 'Yami se mueve 4 m.', 'Tu Ataque Arrojadizo: le da a Yami.']);
    expect(c().segundo).toBe(1);

    const vida = yo().vida;
    const dos = await jugarSegundo(ctx, { reacciones: [] });
    expect(dos.sucesos.join(' ')).toMatch(/Yami usa/);
    expect(yo().vida).toBeLessThan(vida);

    const tres = await jugarSegundo(ctx, { reacciones: [], acciones: [{ ...KUNAI, hacia: { x: 4, y: 8 } }] });
    expect(tres).toMatchObject({ segundo: 3, acabado: true });
    expect(tres.sucesos.join(' ')).toMatch(/lo esquiva/);
    expect(c().enCurso!.fallos).toEqual([]);
    // El narrador lo recibe hecho y no lo repite.
    const texto = textoCombateParaNarrador(c());
    expect(texto).toMatch(/ya se ha jugado entero/);
    expect(texto).toMatch(/Segundo 2\. Yami/);
    await expect(jugarSegundo(ctx, { reacciones: [] })).rejects.toThrow(/ya se ha jugado/);
  });

  it('un rival que declaró antes: el jugador se defiende en el segundo en que le llega', async () => {
    const { ctx, h, c, yo, PJ } = await sala({ antes: true });
    await h('tecnica_npc', { npc: 'Yami', id: 'BUKI002R', mejoras: [], objetos: ['Kunai'], centro: PJ, segundo: 2 });
    const ataque = c().pendientes![0]!.id!;
    await declararTurno(ctx, { texto: 'Esquivo', reacciones: [{ ataque, defensa: 'esquiva' }], acciones: [] }, nada);
    await jugarSegundo(ctx, { reacciones: [] });
    expect(c().pendientes![0]!.resueltoContra).toEqual([]);
    const vida = yo().vida;
    const dos = await jugarSegundo(ctx, { reacciones: [{ ataque, defensa: 'esquiva', hacia: { x: 3, y: 0 } }] });
    expect(c().enCurso!.fallos).toEqual([]);
    expect(dos.sucesos.join(' ')).toMatch(/esquiva/);
    expect(yo().vida).toBe(vida);
    expect(yo().pos).toMatchObject({ x: 3, y: 0 });
  });

  it('Kage Shuriken da las dos veces, cada una en su segundo', async () => {
    const { ctx, c } = await sala({ antes: true });
    const buki = (ctx.partida.ficha!.datos as unknown as { arboles: { arbol: string; especialidades: string[] }[] }).arboles.find((x) => x.arbol === 'Bukijutsu')!;
    buki.especialidades = ['Kage Shuriken No Jutsu'];
    await declararTurno(ctx, { texto: 'Kunai y otro en su sombra', reacciones: [], acciones: [{ ...KUNAI, sombra: true }] }, nada);
    const hacia = { x: 0, y: 8 };
    const uno = await jugarSegundo(ctx, { reacciones: [], acciones: [{ ...KUNAI, sombra: true, hacia }] });
    expect(uno.sucesos.join(' ')).toMatch(/le da a Yami/);
    const dos = await jugarSegundo(ctx, { reacciones: [] });
    expect(dos.sucesos.join(' ')).toMatch(/Kage Shuriken: otro igual.*le da a Yami/);
    expect(c().enCurso!.fallos).toEqual([]);
    expect(c().pendientes!.map((x) => [x.segundo, x.resueltoContra])).toEqual([[1, ['Yami']], [2, ['Yami']]]);
  });

  it('golpe contra golpe en el mismo segundo se entabla una vez, y el narrador no lo repite', async () => {
    const { ctx, h, c, yo, yami, PJ } = await sala({ antes: true, y: 1 });
    await h('tecnica_npc', { npc: 'Yami', id: 'TAIJ001R', mejoras: [], objetos: [] });
    const ataque = c().pendientes![0]!.id!;
    const [mia, suya] = [yo().vida, yami().vida];
    await declararTurno(ctx, { texto: 'Golpe Fuerte', reacciones: [{ ataque, defensa: 'ninguna' }], acciones: [FUERTE] }, nada);
    const uno = await jugarSegundo(ctx, { reacciones: [{ ataque, defensa: 'ninguna' }], acciones: [FUERTE] });
    expect(uno.sucesos.join(' ')).toMatch(/Taijutsu entablado: le da a Yami/);
    expect(yo()).toMatchObject({ vida: mia, entablado: 'Yami' });
    expect(yami().vida).toBeLessThan(suya);
    await jugarSegundo(ctx, { reacciones: [] });
    await jugarSegundo(ctx, { reacciones: [] });
    const vida = yami().vida;
    await expect(h('entablar_taijutsu', { accion: 'resolver', a: PJ, b: 'Yami', tecnicasA: [], tecnicasB: [] })).rejects.toThrow(/ya se ha jugado/);
    expect(yami().vida).toBe(vida);
  });

  describe('Hide (13.6)', () => {
    const DEFIENDE = [{ npc: 'Yami', acciones: [], defensas: [{ segundo: 1, defensa: ['esquiva'] }] }];
    it.each([[60, true], [1, false]])('con Sigilo %i, el rival no lo ve venir: %s', async (sigilo, pasa) => {
      const { ctx, c, yo, yami, rivales } = await sala();
      yo().cuerpoActual.sigilo = sigilo;
      const vida = yami().vida;
      await declararTurno(ctx, { texto: '[HIDE] kunai', reacciones: [], acciones: [{ ...KUNAI, oculta: true }] }, async () => {
        // Quien declara después no sabe nada de él.
        expect(textoDeclarar(c())).not.toMatch(/Arrojadizo/);
        return rivales(DEFIENDE)();
      });
      const uno = await jugarSegundo(ctx, { reacciones: [], acciones: [{ ...KUNAI, hacia: { x: 0, y: 8 } }] });
      expect(uno.sucesos.join(' ')).toMatch(pasa ? /Yami no lo ve venir/ : /Yami lo ve venir/);
      expect(yami().vida < vida).toBe(pasa);
    });

    it('un rival que declara después también puede: no se cuenta hasta que da', async () => {
      const { ctx, yo, yami, rivales, PJ } = await sala();
      yami().cuerpoActual.sigilo = 60;
      await declararTurno(ctx, { texto: 'Espero', reacciones: [], acciones: [] }, rivales([{ npc: 'Yami', acciones: [
        { segundo: 1, herramienta: 'tecnica_npc', entrada: { npc: 'Yami', id: 'BUKI002R', mejoras: [], objetos: ['Kunai'], centro: PJ } },
        { segundo: 1, herramienta: 'tirada_sigilo', entrada: { personaje: 'Yami', buscador: PJ, reduccion: 0 } },
      ], defensas: [] }]));
      const vida = yo().vida;
      const uno = await jugarSegundo(ctx, { reacciones: [] });
      expect(uno.sucesos.join(' ')).not.toMatch(/Yami usa/);
      expect(uno.sucesos.join(' ')).toMatch(/te quita/);
      expect(yo().vida).toBeLessThan(vida);
    });

    it('moverse oculto gasta 1 acción en su segundo y deja sin saber dónde está', async () => {
      const { ctx, c, yo } = await sala({ antes: true });
      yo().cuerpoActual.sigilo = 60;
      const OCULTO: LanzaPlan = { id: OCULTARSE, nombre: 'Moverte oculto (Hide)', apunta: false };
      await declararTurno(ctx, { texto: 'En el 2 me muevo oculto', reacciones: [], acciones: [{ ...OCULTO, segundo: 2 }] }, nada);
      await jugarSegundo(ctx, { reacciones: [] });
      const dos = await jugarSegundo(ctx, { reacciones: [], acciones: [OCULTO], pasos: [{ segundo: 2, hacia: { x: 3, y: 0 } }] });
      expect(dos.sucesos.join(' ')).toMatch(/no saben dónde estás/);
      expect(c().enCurso!.fallos).toEqual([]);
      expect(yo()).toMatchObject({ acciones: 2, pos: { x: 3, y: 0 }, ocultoDe: { Yami: { visto: { x: 0, y: 0 } } } });
    });
  });

  it('solo vale lo que había escrito, en su segundo', async () => {
    const { ctx, c } = await sala({ antes: true, y: 1 });
    await declararTurno(ctx, { texto: 'Espero y golpeo', reacciones: [], acciones: [{ ...FUERTE, segundo: 2 }] }, nada);
    await expect(jugarSegundo(ctx, { reacciones: [], acciones: [FUERTE] })).rejects.toThrow(/no la has declarado para el segundo 1/);
    await jugarSegundo(ctx, { reacciones: [] });
    const dos = await jugarSegundo(ctx, { reacciones: [], acciones: [FUERTE] });
    expect(c().pendientes!.at(-1)).toMatchObject({ segundo: 2, resueltoContra: ['Yami'] });
    expect(dos.sucesos.join(' ')).toMatch(/Tu Golpe Fuerte.*Yami/);
  });

  it('Claude corrige lo que el motor no acepta, y fuera de su momento no declara', async () => {
    const { ctx, rivales } = await sala();
    const mal = [{ npc: 'Yami', acciones: [{ segundo: 1, herramienta: 'tecnica_npc', entrada: { npc: 'Yami', id: 'NOEXISTE', mejoras: [] } }], defensas: [] }];
    await expect(declararTurno(ctx, { texto: 'x', reacciones: [], acciones: [] }, rivales(mal))).rejects.toThrow(/Yami, segundo 1/);
    await expect(herramientaDeclararRivales(ctx).ejecutar({ npcs: [] })).rejects.toThrow(/Ahora no/);
  });

  it('si algo falla a medias, no se guarda nada', async () => {
    const { ctx } = await sala({ antes: true });
    const guardado = vi.fn(async () => {});
    const sesion = { actualizarMision: guardado, actualizarFicha: guardado } as unknown as DatosSesion;
    await expect(guardandoAlFinal({ ...ctx, sesion }, async (x) => { await x.sesion.actualizarMision('m', {}); throw new Error('x'); })).rejects.toThrow();
    expect(guardado).not.toHaveBeenCalled();
    await guardandoAlFinal({ ...ctx, sesion }, async (x) => { await x.sesion.actualizarMision('m', {}); await x.sesion.actualizarMision('m', {}); });
    expect(guardado).toHaveBeenCalledTimes(1);
  });

  it('deshacer el Tsūga en el segundo 1 deja el 2 libre para otra cosa (Ivan, 29-12-2026)', async () => {
    const { ctx, c, yo } = await sala({ antes: true, clan: 'Inuzuka', y: 20 });
    yo().mantenidas.push({ id: 'INUZ003R', nombre: 'Tsūga', forma: 'Tsūga', porTurno: 10, desde: 0, efectos: [] } as never);
    await declararTurno(ctx, { texto: 'Lanzo un kunai', reacciones: [], acciones: [KUNAI] }, nada);
    // Girando no puede; al deshacerlo, lo escrito pasa al segundo siguiente.
    await expect(jugarSegundo(ctx, { reacciones: [], acciones: [{ ...KUNAI, hacia: { x: 0, y: 9 } }] })).rejects.toThrow(/gira en pleno Tsūga/);
    delete c().planPJ;
    await jugarSegundo(ctx, { reacciones: [], dejaDeGirar: true });
    expect(yo().mantenidas.some((m) => m.id === 'INUZ003R')).toBe(false);
    expect(c().enCurso!.acciones).toMatchObject([{ cae: 2 }]);
    await jugarSegundo(ctx, { reacciones: [], acciones: [{ ...KUNAI, hacia: { x: 0, y: 9 } }] });
    expect(c().enCurso!.fallos).toEqual([]);
    expect(dejarElTsuga(c(), 3)).toEqual([]);
  });

  it('mientras gira puede usar las técnicas de su clan sin deshacer el Tsūga (Ivan, 29-12-2026)', async () => {
    const { ctx, c, yo } = await sala({ antes: true, clan: 'Inuzuka', y: 20 });
    yo().mantenidas.push({ id: 'INUZ003R', nombre: 'Tsūga', forma: 'Tsūga', porTurno: 10, desde: 0, efectos: [] } as never);
    const clan: LanzaPlan = { id: 'INUZ002R', nombre: 'Del clan', apunta: false };
    await declararTurno(ctx, { texto: 'Uso la del clan', reacciones: [], acciones: [{ ...clan, segundo: 2 }] }, nada);
    await jugarSegundo(ctx, { reacciones: [] });
    const dos = await jugarSegundo(ctx, { reacciones: [], acciones: [clan] });
    expect(c().enCurso!.fallos).toEqual([]);
    expect(dos.sucesos[0]).toMatch(/^Usas/);
    expect(yo().mantenidas.some((m) => m.id === 'INUZ003R')).toBe(true);
  });

  describe('un muro corta el paso desde su segundo (Ivan, 29-12-2026)', () => {
    const MURO = { npc: 'Yami', id: 'DOTO001R', mejoras: [], centro: '0, 5' };
    const muros = (c: Combate) => c.mapa!.elementos.filter((e) => e.jutsu).length;

    it('el de quien declara después no está hasta el segundo 3', async () => {
      const { ctx, c, yo, rivales } = await sala({ y: 12 });
      await declararTurno(ctx, { texto: 'Avanzo', reacciones: [], acciones: [] }, rivales([{ npc: 'Yami', acciones: [{ segundo: 3, herramienta: 'tecnica_npc', entrada: MURO }], defensas: [] }]));
      await jugarSegundo(ctx, { reacciones: [], pasos: [{ segundo: 1, hacia: { x: 0, y: 4 } }] });
      await jugarSegundo(ctx, { reacciones: [], pasos: [{ segundo: 2, hacia: { x: 0, y: 8 } }] });
      expect([yo().pos!.y, muros(c())]).toEqual([8, 0]);
      await jugarSegundo(ctx, { reacciones: [] });
      expect(c().enCurso!.fallos).toEqual([]);
      expect(muros(c())).toBe(1);
    });

    it('el de quien declaró antes tampoco, y en su segundo ya estorba', async () => {
      const { ctx, h, c, yo } = await sala({ antes: true, y: 5 });
      const r = await h('tecnica_npc', { ...MURO, segundo: 2 });
      expect(r.muro).toMatch(/segundo 2/);
      expect(muros(c())).toBe(0);
      await declararTurno(ctx, { texto: 'Avanzo', reacciones: [], acciones: [] }, nada);
      await jugarSegundo(ctx, { reacciones: [], pasos: [{ segundo: 1, hacia: { x: 0, y: 2 } }] });
      expect([yo().pos!.y, muros(c())]).toEqual([2, 0]);
      await jugarSegundo(ctx, { reacciones: [], pasos: [{ segundo: 2, hacia: { x: 0, y: 6.5 } }] });
      expect(muros(c())).toBe(1);
      expect(c().enCurso!.hecho.join(' ')).toMatch(/Segundo 2: Se levanta .* rodeando lo que hay en medio/);
      expect(c().porLevantar).toBeUndefined();
    });

    it('si quien lo iba a levantar cae antes, no sale', async () => {
      const { ctx, h, c, yami } = await sala({ antes: true, y: 12 });
      await h('tecnica_npc', { ...MURO, segundo: 3 });
      await declararTurno(ctx, { texto: 'Espero', reacciones: [], acciones: [] }, nada);
      await jugarSegundo(ctx, { reacciones: [] });
      yami().vida = 0;
      while (!c().enCurso!.acabado && c().enCurso!.segundo < 3) await jugarSegundo(ctx, { reacciones: [] });
      expect(muros(c())).toBe(0);
    });
  });

  describe('lo que corta lo de los segundos siguientes (Ivan, 29-12-2026)', () => {
    const efecto = (nombre: string) => ({ nombre, valor: 1, nivel: null, turnos: 2, origen: 'X', tecnica: 'X' }) as never;
    const TIRO = { npc: 'Yami', id: 'BUKI002R', mejoras: [], objetos: ['Kunai'] };
    for (const [estado, antes] of [['Aturdido', false], ['Aturdido', true], [CONGELADO, false], [DORMIDO, false]] as const)
      it(`${estado} en el segundo 1, no hace lo del 2 ni lo del 3 (declaró ${antes ? 'antes' : 'después'})`, async () => {
        const { ctx, h, c, yo, yami, rivales, PJ } = await sala({ antes });
        const acciones = [2, 3].flatMap((segundo) => [
          { segundo, herramienta: 'tecnica_npc', entrada: { ...TIRO, centro: PJ } },
          { segundo, herramienta: 'mover', entrada: { personaje: 'Yami', segundos: 1, x: segundo, y: 8 } },
        ]);
        if (antes) for (const a of acciones) await h(a.herramienta, { ...a.entrada, [a.herramienta === 'mover' ? 'desde' : 'segundo']: a.segundo });
        await declararTurno(ctx, { texto: 'Espero', reacciones: [], acciones: [] }, rivales([{ npc: 'Yami', acciones, defensas: [] }]));
        yami().efectos.push(efecto(estado));
        await jugarSegundo(ctx, { reacciones: [] });
        const [vida, sitio] = [yo().vida, { ...yami().pos! }];
        await jugarSegundo(ctx, { reacciones: [] });
        await jugarSegundo(ctx, { reacciones: [] });
        expect(yo().vida).toBe(vida);
        expect(yami().pos).toEqual(sitio);
      });

    it('interrumpido en el 1, pierde lo que preparaba para el 2 y lo que llevaba acumulando un turno', async () => {
      const { ctx, c, yami } = await sala();
      await declararTurno(ctx, { texto: 'Espero', reacciones: [], acciones: [] }, nada);
      c().enCurso!.rivales = [{ npc: 'Yami', acciones: [{ segundo: 2, herramienta: 'tecnica_npc', entrada: { npc: 'Yami', id: 'YOIC103E', mejoras: [] } }, { segundo: 3, herramienta: 'tecnica_npc', entrada: { ...TIRO } }], defensas: [] }];
      yami().carga = { id: 'INSE202E', nombre: 'Doku Outsu', efectos: [] } as never;
      expect(perderPreparacion(c(), yami())).toMatch(/pierde Doku Outsu y YOIC103E/);
      expect(c().enCurso!.rivales[0]!.acciones.map((a) => a.segundo)).toEqual([3]);
      expect(yami().carga).toBeUndefined();
    });

    const gira = (p: { mantenidas: unknown[] }) => p.mantenidas.push({ id: 'INUZ003R', nombre: 'Tsūga', forma: 'Tsūga', porTurno: 10, desde: 0, efectos: [] });
    const girando = (p: { mantenidas: { id: string }[] }) => p.mantenidas.some((m) => m.id === 'INUZ003R');
    it('el Tsūga dura varios segundos: aturdido o inmovilizado en el 1, deja de girar y no embiste en el 2', async () => {
      for (const estado of ['Aturdido', 'Inmovilización']) {
        const { ctx, c, yo } = await sala({ antes: true, clan: 'Inuzuka', y: 20 });
        gira(yo());
        await declararTurno(ctx, { texto: 'Embisto', reacciones: [], acciones: [{ id: 'INUZ003R', nombre: 'Tsūga', apunta: true, segundo: 2 }] }, nada);
        yo().efectos.push(efecto(estado));
        const uno = await jugarSegundo(ctx, { reacciones: [] });
        expect(girando(yo())).toBe(false);
        expect(c().enCurso!.acciones).toEqual([]);
        expect(uno.sucesos).toContain('Te interrumpen el Tsūga: dejas de girar.');
      }
    });

    it('una técnica que interrumpe para el Tsūga si le da, aunque girara de antes; un golpe normal, no', async () => {
      for (const [id, sigue] of [['MAKI202E', false], ['KATO001R', true]] as const) {
        const { c, yo, yami } = await sala({ antes: true, clan: 'Inuzuka', y: 3 });
        gira(yo());
        const t = { id, nombre: id, naturaleza: 'Ninjutsu', nivel: 1, efectos: [{ valor: 5, tipo: 'de Daño' }] } as never;
        yami().ultima = t;
        c().pendientes = [
          { id: 90, atacante: 'Yami', tecnica: t, segundo: 1, resueltoContra: [] },
          { id: 91, atacante: yo().nombre, tecnica: { id: 'INUZ003R', nombre: 'Tsūga', naturaleza: 'Taijutsu', nivel: 1, efectos: [], taladro: { segundos: 1, largo: 5 } }, segundo: 2, resueltoContra: [] },
        ] as never;
        const r = resolverAtaque(c(), 'Yami', yo().nombre, 'ninguna', { tecnica: id });
        expect(r).not.toHaveProperty('motivo');
        expect(girando(yo())).toBe(sigue);
        expect(c().pendientes!.some((x) => x.id === 91)).toBe(sigue);
      }
    });
  });
});
