import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cerrarTurno, motivoDeclaradas, type Combate, type Participante } from '@shinobi/motor';

import type { PartidaCargada } from './datos.js';
import type { ContextoSesion, DatosSesion } from './datos-sesion.js';
import { especialidadesDeNPC, especialidadesDelPJ } from './especialidades.js';
import { cerrarAlTerminar } from './herramientas/combate.js';
import { herramientasSesion } from './herramientas/sesion.js';
import type { ContextoHerramientas } from './herramientas/sesion.js';

/**
 * Las técnicas de academia tal como las usa el narrador (Ivan, 25-12-2026): por empezar_combate, con las
 * especialidades de la ficha y sin poner nada a mano en el combate.
 */
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
const TODAS = [0, 1, 2, 3, 4, 5].map((indice) => ({ indice }));
const DE: Record<string, string[]> = {
  Taijutsu: ['Uke Nagashi', 'Kensei No Mōi', 'Rensoku Dageki', 'Zutsū Uchi', 'Ichi-Ni', 'Kansetsu Uchi', 'Sekkō Inyō', 'Kansetsu Dageki', 'Kōsoku Shime'],
  Defensivo: ['Kawarimi No Jutsu', 'Mugen Hanshoku', 'Kawamawari', 'Gōtei No Tate', 'Uchi Mawashi', 'Kōgeki No Kōtai', 'Kōgeki Sakidori', 'Ippan No Chikara', 'Utsushi No Kage'],
  Bukijutsu: ['Tōmei Sōbi', 'Ryūha No Chūkei', 'Ōgata No Kiryū', 'Shuriken Kage Bunshin No Jutsu', 'Kage Shuriken No Jutsu', 'Kōshoku No Sōjutsu', 'Shunkan Riyō', 'Senryaku No Ura', 'Kōgu No Ketsugō'],
  Resistencia: ['Tekkō', 'Ugoki', 'Jihi', 'Tōsō', 'Futatsu', 'Ranhansha', 'Gōryū', 'Meikaku', 'Hoshi Kai'],
};
const ATR = { FUE: 75, DES: 75, CCK: 75, INT: 75 };
const CUERPO = { salud: 30, velocidad: 20, tenketsu: 60, sigilo: 20 };

/** Hinoka y Yami, iguales, a 1 metro; modificador 4 en todo (75). */
async function sala(esp: string[] = [], opciones: { npc?: string[]; inventario?: object[]; yami?: object; respuesta?: ContextoHerramientas['respuesta']; orden?: true } = {}) {
  let n = 0;
  const sesion = new Proxy({}, { get: (_o, k) => async (...a: unknown[]) => (k === 'empezarMision' ? { id: `m${++n}`, tipo: a[1], rangoInicial: a[2], rangoFinal: a[2], estado: {} } : k === 'hechosDe' ? [] : { id: `x${++n}` }) }) as DatosSesion;
  const arboles = [
    ...Object.entries(DE).map(([arbol, l]) => ({ arbol, documento: 'tecnicas-academia', ramas: [1, 2, 3].map((rama) => ({ rama, nivel: 3, mejoras: TODAS })), especialidades: l.filter((x) => esp.includes(x)) })),
    { arbol: 'Katon', documento: 'elemento-katon', ramas: [1, 2, 3].map((rama) => ({ rama, nivel: 3, mejoras: TODAS })), especialidades: [] },
  ];
  const ficha = { nombre: 'Hinoka', aldea: 'KONOHA', clan: 'Hyūga', rango: 'ACADEMIA', exp: 20000, ryos: 0, bingo: 0, vidaActual: 500, chakraActual: 500, atributos: ATR, cuerpo: CUERPO, datos: { arboles, inventario: opciones.inventario ?? [] } };
  const partida = { id: 'p1', contadorAprendizaje: 0, diaMundo: 1, estacionMundo: 'PRIMAVERA', anioMundo: 100, misionActiva: null, borradorCreacion: null, ficha } as unknown as PartidaCargada;
  const estado: ContextoSesion = { mision: null, npcs: [], diario: [], historia: [], marcaBingo: 0, antecedentes: null };
  const ctx: ContextoHerramientas = { sesion, partida, estado, rutaDocs, respuesta: opciones.respuesta };
  const hs = herramientasSesion(ctx);
  const h = (nombre: string, e: object) => hs.find((x) => x.definicion.name === nombre)!.ejecutar(e) as Promise<Record<string, unknown>>;
  await h('empezar_mision', { tipo: 'ACADEMIA', rango: 'E' });
  await h('empezar_combate', { rivales: [{ nombre: 'Yami', miembros: 1, ...ATR, ...CUERPO, ...opciones.yami }] });
  const c = estado.mision!.estado.combate as Combate;
  // Aquí se prueba cada técnica, no el orden al declarar: cada uno reacciona a todo (eso, al final, con `orden`).
  if (!opciones.orden) delete c.iniciativas;
  await h('escenario', { posiciones: [{ nombre: 'Hinoka', x: 0, y: 0 }, { nombre: 'Yami', x: 0, y: 1 }], elementos: [] });
  const [yo, yami] = [c.participantes.find((p) => p.esPJ)!, c.participantes.find((p) => !p.esPJ)!];
  for (const p of [yo, yami]) Object.assign(p, { vida: 5000, vidaMax: 5000, chakra: 9000, chakraMax: 9000 });
  delete yo.accionExtra;
  delete yami.accionExtra;
  yami.especialidades = opciones.npc ?? [];
  return {
    ficha,
    estado,
    ctx,
    c,
    yo,
    yami,
    h,
    usa: (id: string, mas: object = {}) => h('usar_tecnica', { id, modo: 'activar', mejoras: [], extra: 0, motivo: 'x', ...mas }),
    el: (id: string, mas: object = {}) => h('tecnica_npc', { npc: 'Yami', id, mejoras: [], ...mas }),
    ataca: (defensa = 'ninguna', de: Participante = yo, a: Participante = yami, mas: object = {}) => h('resolver_ataque', { atacante: de.nombre, objetivo: a.nombre, defensa, ...mas }),
    entabla: () => h('entablar_taijutsu', { accion: 'resolver', a: 'Hinoka', b: 'Yami', tecnicasA: [], tecnicasB: [] }),
    agarra: (de: Participante = yo, a: Participante = yami, liberandose = false) => h('resistir_control', { atacante: de.nombre, objetivo: a.nombre, tipo: 'control_fisico', liberandose }),
    turno: () => cerrarTurno(c),
  };
}
/** Sin críticos ni sorpresas: 10 en cada 1d20. */
beforeEach(() => void vi.spyOn(Math, 'random').mockReturnValue(0.45));
const de = (p: Participante, nombre: string) => p.efectos.filter((e) => e.nombre === nombre);

describe('Taijutsu de academia', () => {
  it('resistir_control resuelve el control pendiente, no lo último que se ha lanzado', async () => {
    const lanza = async () => {
      const s = await sala();
      await s.usa('TAIJ003R');
      await s.usa('TAIJ001R');
      return s;
    };
    const s = await lanza();
    expect(await s.agarra()).toMatchObject({ comparan: expect.stringMatching(/La comparativa de Agarre/) });
    expect(s.c.pendientes!.map((x) => [x.tecnica.id, x.resueltoContra])).toEqual([['TAIJ003R', ['Yami']], ['TAIJ001R', []]]);
    const p = await lanza();
    const con = (tecnica: string) => p.h('resistir_control', { atacante: 'Hinoka', objetivo: 'Yami', tipo: 'control_fisico', liberandose: false, tecnica });
    await expect(con('NARA101B')).rejects.toThrow(/no tiene ningún ataque pendiente con NARA101B/);
    expect(await con('TAIJ003R')).toMatchObject({ comparan: expect.stringMatching(/Agarre/) });
  });

  it('atrapado en el Kagemane solo copia lo que arroja o golpea quien lo atrapa, gratis, o se libera (Ivan, 25-12-2026)', async () => {
    const s = await sala([], { orden: true });
    s.c.iniciativas = { Hinoka: 20, Yami: 10 };
    s.yo.mantenidas.push({ id: 'NARA101B', nombre: 'Kagemane No Jutsu', porTurno: 15 });
    s.yami.efectos.push({ nombre: 'Control físico', valor: 1, nivel: null, turnos: null, origen: 'NARA101B', tecnica: 'Kagemane No Jutsu', lanzador: 'Hinoka', de: 'Hinoka' });
    await expect(s.el('TAIJ001R')).rejects.toThrow(/solo imita sus movimientos/);
    expect(await s.usa('TAIJ001R', { segundo: 2 })).toMatchObject({ imitan: expect.stringMatching(/Yami imita a Hinoka: si puede hacer lo mismo/) });
    await expect(s.el('TAIJ002R')).rejects.toThrow(/solo imita/);
    expect(await s.el('TAIJ001R')).not.toHaveProperty('imitan');
    expect([s.yami.acciones ?? 0, s.yami.imitando, s.c.pendientes!.map((x) => [x.atacante, x.segundo])]).toEqual([0, undefined, [['Yami', 2], ['Hinoka', 2]]]);
    await expect(s.el('TAIJ001R')).rejects.toThrow(/cooldown/);
    // Liberarse no gasta lo que le han lanzado.
    await s.agarra(s.yo, s.yami, true);
    expect([s.yami.acciones, s.c.pendientes!.map((x) => x.resueltoContra)]).toEqual([1, [[], []]]);
  });

  it('el Kagemane se acaba solo cuando se suelta el último atrapado (Ivan, 26-12-2026)', async () => {
    const con = async (...mas: string[]) => {
      const s = await sala();
      s.yo.mantenidas.push({ id: 'NARA101B', nombre: 'Kagemane No Jutsu', porTurno: 15 }, ...mas.map((id) => ({ id, nombre: id, porTurno: 5 })));
      s.yami.efectos.push({ nombre: 'Control físico', valor: 1, nivel: null, turnos: null, origen: 'NARA101B', tecnica: 'Kagemane No Jutsu', lanzador: 'Hinoka', de: 'Hinoka' });
      s.yami.atributos.FUE = 1000;
      return s;
    };
    const ids = (p: Participante) => p.mantenidas.map((m) => m.id);
    // Con las manos de sombra, que se van con él; y ya no cobra.
    const s = await con('NARA002R');
    expect(await s.agarra(s.yo, s.yami, true)).toMatchObject({ resultado: 'Yami se libera.', ademas: expect.stringMatching(/Kagemane No Jutsu se acaba/) });
    expect(ids(s.yo)).toEqual([]);
    const antes = s.yo.chakra;
    s.turno();
    expect(s.yo.chakra).toBe(antes);
    // Con otro dentro, sigue.
    const d = await con();
    d.c.participantes.push({ ...structuredClone(d.yami), nombre: 'Otro' });
    await d.agarra(d.yo, d.yami, true);
    expect(ids(d.yo)).toEqual(['NARA101B']);
    // El Kage Nui usa la misma sombra.
    const k = await con('NARA003R');
    await k.agarra(k.yo, k.yami, true);
    expect(ids(k.yo)).toEqual(['NARA101B', 'NARA003R']);
    // Kageshibari: un turno más.
    const e = await con();
    e.yo.especialidades = ['NARA202E'];
    await e.agarra(e.yo, e.yami, true);
    e.turno();
    expect(ids(e.yo)).toEqual(['NARA101B']);
    e.turno();
    expect(ids(e.yo)).toEqual([]);
    // Quien no ha atrapado a nadie sigue con la sombra extendida.
    const n = await con();
    n.yami.efectos = [];
    n.turno();
    expect(ids(n.yo)).toEqual(['NARA101B']);
  });

  it('Rensoku Dageki: tras un Golpe Rápido, 4 golpes como mucho en una sola acción, avanzando con el rival', async () => {
    const s = await sala(['Rensoku Dageki']);
    await expect(s.usa('TAIJ001R', { con: ['TAIJ103E'] })).rejects.toThrow(/dar antes uno/);
    await s.usa('TAIJ001R');
    expect(await s.ataca()).toMatchObject({ daño: 37 });
    for (let i = 0; i < 4; i++) {
      await s.usa('TAIJ001R', { con: ['TAIJ103E'], mejoras: i ? [] : [0] });
      // Sin el daño base: solo el de las mejoras; y cada uno empuja 4 m y ella va detrás.
      expect(await s.ataca(), `golpe ${i}`).toMatchObject({ daño: i ? 0 : 4, receptor: 'Yami' });
      expect(s.yo.pos!.y).toBeCloseTo(4 * (i + 1));
      expect(s.yami.pos!.y).toBeCloseTo(4 * (i + 1) + 1);
    }
    expect(s.yo.acciones).toBe(1);
    await expect(s.usa('TAIJ001R', { con: ['TAIJ103E'] })).rejects.toThrow(/ya ha encadenado 4/);
    s.turno();
    expect(s.yo.cadena).toBeUndefined();
  });

  it('Kensei No Mōi: finta sin daño ni cooldown, y el golpe siguiente es sigiloso', async () => {
    const s = await sala(['Kensei No Mōi']);
    await s.usa('TAIJ001R', { con: ['TAIJ102E'] });
    expect(s.c.pendientes ?? []).toHaveLength(0);
    expect(s.yo.cooldowns.TAIJ001R).toBeUndefined();
    await expect(s.ataca()).rejects.toThrow(/finta/);
    await s.usa('TAIJ002R');
    expect((await s.ataca()).resumen).toMatch(/Kensei No Mōi, Hinoka ataca sin que se le vea venir/);
    // En el entablado, solo si habría ganado: no hace daño y puede romperlo.
    const e = await sala(['Kensei No Mōi']);
    await e.usa('TAIJ001R');
    await e.el('TAIJ003R');
    await e.entabla();
    await e.usa('TAIJ001R', { con: ['TAIJ102E'] });
    await e.el('TAIJ003R');
    const vida = e.yami.vida;
    expect(await e.entabla()).toMatchObject({ daño: 0, resumen: expect.stringMatching(/finta/) });
    expect(e.yami.vida).toBe(vida);
    expect(e.yo.siguienteSigilosa?.como).toBe('Kensei No Mōi');
  });

  it('Zutsū Uchi: con el Golpe Fuerte, pagando los dos, y Mareo solo si entra limpio', async () => {
    const s = await sala(['Zutsū Uchi']);
    await expect(s.usa('TAIJ201E')).rejects.toThrow(/Golpe Fuerte/);
    const antes = s.yo.chakra;
    await s.usa('TAIJ002R', { con: ['TAIJ201E'] });
    expect(antes - s.yo.chakra).toBe(30);
    expect(s.yo.acciones).toBe(1);
    await s.ataca();
    expect(de(s.yami, 'Mareo')).toMatchObject([{ valor: 4 }]);
    const b = await sala(['Zutsū Uchi']);
    b.yami.bloqueo = { resistencia: 10 };
    await b.usa('TAIJ002R', { con: ['TAIJ201E'] });
    expect(await b.ataca('bloqueo')).toMatchObject({ daño: 65 });
    expect(de(b.yami, 'Mareo')).toEqual([]);
  });

  it('Ichi-Ni: tras un Golpe Rápido que da en el entablado, un Golpe Fuerte sigiloso que lo rompe', async () => {
    const s = await sala(['Ichi-Ni']);
    await s.usa('TAIJ001R');
    await s.el('TAIJ003R');
    expect(await s.entabla()).toMatchObject({ receptor: 'Yami' });
    await s.usa('TAIJ002R', { con: ['TAIJ202E'] });
    expect(s.yo.acciones).toBe(1);
    const r = await s.ataca();
    expect(r).toMatchObject({ daño: 75 });
    expect(r.resumen).toMatch(/Ichi-Ni, Hinoka ataca sin que se le vea venir.*Se rompe el entablado/s);
    expect(s.yo.entablado).toBeNull();
    // Sin ese Golpe Rápido, no.
    await expect(s.usa('TAIJ002R', { con: ['TAIJ202E'] })).rejects.toThrow(/entablado|Entablar/i);
  });

  it('Ichi-Ni de un NPC: el jugador reacciona en su mensaje siguiente', async () => {
    const respuesta = { id: 'r1', cerrar: true, cerrado: false };
    const s = await sala([], { npc: ['TAIJ202E'], respuesta: respuesta as never });
    await s.el('TAIJ001R');
    Object.assign(respuesta, { id: 'r2', cerrado: false });
    await s.usa('TAIJ003R');
    await s.entabla();
    await s.el('TAIJ002R', { con: ['TAIJ202E'] });
    expect(s.c.turno).toBe(2);
    await expect(s.ataca('ninguna', s.yami, s.yo)).rejects.toThrow(/todavía no ha reaccionado/);
    cerrarTurno(s.c, 'r2');
    Object.assign(respuesta, { id: 'r3', cerrado: false });
    expect(await s.ataca('ninguna', s.yami, s.yo)).toMatchObject({ daño: 75 });
  });

  it('Uke Nagashi: gana ventaja también contra otro Golpe Rápido y, si pierde, bloquea o esquiva', async () => {
    const entablados = async () => {
      const s = await sala(['Uke Nagashi']);
      await s.usa('TAIJ001R');
      await s.el('TAIJ001R');
      expect(await s.entabla()).toMatchObject({ receptor: null });
      return s;
    };
    const s = await entablados();
    await expect(s.usa('TAIJ001R', { con: ['TAIJ101E'] })).rejects.toThrow(/activar antes/);
    await s.usa('DEFE002R');
    await s.usa('TAIJ001R', { con: ['TAIJ101E'] });
    await s.el('TAIJ001R');
    expect(await s.entabla()).toMatchObject({ receptor: 'Yami', daño: 37, comparativas: { Hinoka: 41, Yami: 37 } });
    // Contra un Golpe Fuerte con mejoras pierde: el Bloqueo (150) para los 75 + 4, con su acción y su movimiento.
    s.turno();
    const acciones = s.yo.acciones!;
    await s.usa('TAIJ001R', { con: ['TAIJ101E'] });
    await s.el('TAIJ002R', { mejoras: [0, 3, 4, 5] });
    expect(await s.entabla()).toMatchObject({ receptor: null, daño: 0, resumen: expect.stringMatching(/bloquea con Uke Nagashi/) });
    expect(s.yo.bloqueo!.resistencia).toBe(150 - 79);
    expect(s.yo.acciones).toBe(acciones + 2);
    const e = await entablados();
    await e.usa('DEFE001R');
    await e.usa('TAIJ001R', { con: ['TAIJ101E'] });
    await e.el('TAIJ002R', { mejoras: [3, 4] });
    expect(await e.entabla()).toMatchObject({ receptor: 'Hinoka' }); // de nivel 3, y su Esquiva es de nivel 1
  });

  it('Agarre: sus mejoras de Fuerza suman, y contra otro Agarre gana quien tenga más Fuerza', async () => {
    const s = await sala([], { yami: { FUE: 80 } });
    await s.usa('TAIJ003R');
    expect(await s.agarra()).toMatchObject({ gana: 'defensor' });
    const m = await sala([], { yami: { FUE: 78 } });
    await m.usa('TAIJ003R', { mejoras: [3] });
    expect(await m.agarra()).toMatchObject({ gana: 'atacante', atacante: 79 });
    const e = await sala([], { yami: { FUE: 90, DES: 10 } });
    await e.usa('TAIJ003R');
    await e.el('TAIJ003R');
    expect(await e.entabla()).toMatchObject({ receptor: 'Hinoka', comparativas: { Hinoka: 75, Yami: 90 } });
  });

  it('Agarre fuera del entablado: golpear no cambia con qué se suelta, y el Golpe Fuerte lo rompe', async () => {
    const s = await sala([], { yami: { FUE: 60 } });
    s.yo.atributos.INT = 10;
    await s.usa('TAIJ003R');
    await s.agarra();
    s.turno();
    await s.usa('TAIJ001R');
    await s.ataca();
    expect(await s.agarra(s.yo, s.yami, true)).toMatchObject({ gana: 'atacante', atacante: 75, comparan: expect.stringMatching(/Agarre/) });
    await s.usa('TAIJ002R');
    expect((await s.ataca()).resumen).toMatch(/rompe el Agarre/);
    expect(de(s.yami, 'Control físico')).toEqual([]);
    expect(s.yo.mantenidas).toEqual([]);
  });

  it('Agarre en el entablado: impide romperlo solo hasta que acaba el turno siguiente, y no se mantiene', async () => {
    const s = await sala();
    await s.usa('TAIJ003R');
    await s.el('TAIJ002R');
    await s.entabla();
    expect(s.yo.mantenidas).toEqual([]);
    const rompe = () => s.h('entablar_taijutsu', { accion: 'romper', a: 'Yami', b: 'Hinoka', tecnicasA: [], tecnicasB: [] });
    await expect(rompe()).rejects.toThrow(/agarrado/);
    s.turno();
    await expect(rompe()).rejects.toThrow(/agarrado/);
    s.turno();
    expect((await rompe()).resumen).toMatch(/Se rompe/);
  });

  it('Kansetsu Dageki: agarra y daña, sigue cada turno, y puede lesionar hasta romper el brazo', async () => {
    const s = await sala(['Kansetsu Dageki']);
    await expect(s.usa('TAIJ302E')).rejects.toThrow(/solo se fuerza con un Agarre/);
    s.yami.atributos.FUE = 10;
    await s.usa('TAIJ003R');
    expect(await s.agarra()).toMatchObject({ gana: 'atacante', efecto: expect.stringMatching(/37 de Daño/) });
    expect(s.yami.vida).toBe(4963);
    s.turno();
    expect(s.yami.vida).toBe(4963);
    s.turno();
    expect(s.yami.vida).toBe(4926);
    for (let i = 1; i <= 9; i++) {
      await s.usa('TAIJ302E');
      expect(s.yo.acciones).toBe(0);
      s.turno();
      expect(de(s.yami, 'Lesión')).toMatchObject([{ valor: 4 * i }]);
      expect(de(s.yami, 'Brazo incapacitado')).toHaveLength(i === 9 ? 1 : 0);
    }
    expect(s.yami.vida).toBe(4926);
    // En el entablado, renuncia a la ventaja.
    const e = await sala(['Kansetsu Dageki']);
    await e.usa('TAIJ003R');
    await e.el('TAIJ002R');
    await e.entabla();
    await e.usa('TAIJ302E');
    expect(de(e.yami, 'Lesión')).toMatchObject([{ valor: 4, nivel: 'básico' }]);
    expect(e.yo.ventajaEntablado).toBe(false);
  });

  it('Kōsoku Shime: la primera vez que se iba a soltar, aguanta un turno más', async () => {
    const s = await sala(['Kōsoku Shime'], { yami: { FUE: 70 } });
    await expect(s.usa('TAIJ303E')).rejects.toThrow(/tiene agarrado/);
    await s.usa('TAIJ003R');
    await s.agarra();
    s.turno();
    expect(await s.agarra(s.yo, s.yami, true)).toMatchObject({ gana: 'atacante', efecto: expect.stringMatching(/un turno más/) });
    await expect(s.agarra(s.yo, s.yami, true)).rejects.toThrow(/turno siguiente/);
    s.turno();
    expect(await s.agarra(s.yo, s.yami, true)).toMatchObject({ gana: 'defensor' });
  });

  it('Sekkō Inyō: el Agarre da un sello en vez de la ventaja, y el jutsu de después no gasta acción', async () => {
    const s = await sala(['Sekkō Inyō']);
    // Con 75 de Destreza hacen falta 3 sellos ([7-MDES]).
    for (let i = 1; i <= 3; i++) {
      await s.usa('TAIJ003R', { con: ['TAIJ301E'] });
      await s.el('TAIJ002R');
      await s.entabla();
      expect(s.yo).toMatchObject({ sellos: i, ventajaEntablado: false });
      s.turno();
    }
    await s.h('entablar_taijutsu', { accion: 'romper', a: 'Hinoka', b: 'Yami', tecnicasA: [], tecnicasB: [] });
    await s.usa('KATO001R');
    expect(s.yo.acciones).toBe(0);
    await s.usa('KATO002R');
    expect(s.yo.acciones).toBe(1);
  });
});

const esquivar = (s: Awaited<ReturnType<typeof sala>>, hacia?: string) => s.ataca('esquiva', s.yami, s.yo, hacia ? { hacia } : {});
describe('Defensivo de academia', () => {
  it('Kawarimi: esquiva sin lanzar la Esquiva ni gastar acción, hasta nivel [MINTx1], y lo siguiente es sigiloso si no se le ve', async () => {
    const s = await sala(['Kawarimi No Jutsu']);
    await expect(s.usa('DEFE101E')).rejects.toThrow(/Postura Defensiva/);
    await s.usa('DEFE101B');
    expect(s.yo.acciones).toBe(1); // la Postura gasta 1 (Ivan, 26-12-2026)
    await s.el('TAIJ002R', { mejoras: [3, 4] }); // nivel 3
    const chakra = s.yo.chakra;
    await s.usa('DEFE101E', { reaccion: true });
    expect(s.yo.chakra).toBe(chakra);
    expect(s.yo.acciones).toBe(1);
    s.yo.pos = { x: 0, y: -12 };
    s.yami.pos = { x: 0, y: -11 };
    const r = await esquivar(s);
    expect(r.resumen).toMatch(/con el Kawarimi \(gasta 3 de potencial; le quedan 5\).*ve dónde reaparece/s);
    expect(s.yo.siguienteSigilosa).toBeUndefined();
    expect(s.yo.kawarimi).toBeUndefined();
    // De lejos, desaparece.
    const l = await sala(['Kawarimi No Jutsu']);
    await l.usa('DEFE101B');
    l.yami.pos = { x: 0, y: 14 };
    await l.el('KATO001R', { centro: 'Hinoka' });
    await l.usa('DEFE101E', { reaccion: true });
    expect((await esquivar(l)).resumen).toMatch(/no ve dónde reaparece/);
    await l.usa('KATO001R', { centro: 'Yami' });
    expect((await l.ataca()).resumen).toMatch(/Kawarimi No Jutsu, Hinoka ataca sin que se le vea venir/);
  });

  it('La Esquiva dura el turno en que se activa; con Mugen Hanshoku, dos, y después espera', async () => {
    const s = await sala();
    await s.usa('DEFE001R');
    s.turno();
    expect(s.yo.esquiva).toBeNull();
    expect(s.yo.cooldowns.DEFE001R).toBe(1);
    s.turno();
    expect(s.yo.cooldowns.DEFE001R).toBeUndefined();
    const m = await sala(['Mugen Hanshoku']);
    await m.usa('DEFE001R');
    m.turno();
    expect(m.yo.esquiva).toMatchObject({ potencial: 8 });
    m.turno();
    expect(m.yo.esquiva).toBeNull();
    expect(m.yo.cooldowns.DEFE001R).toBe(1);
  });

  it('Mugen Hanshoku: esquiva lo que no ha visto venir y pierde la diferencia el resto del combate', async () => {
    const prueba = async (esp: string[]) => {
      const s = await sala(esp);
      await s.usa('DEFE001R');
      await s.el('TAIJ001R');
      s.yo.sorpresa = { de: 'Yami', valor: 8 };
      return s;
    };
    await expect(esquivar(await prueba([]))).rejects.toThrow(/no ha visto venir/);
    const s = await prueba(['Mugen Hanshoku']);
    expect((await esquivar(s)).resumen).toMatch(/pierde 8 de potencial/);
    expect(s.yo.potencialPerdido).toBe(8);
    s.turno();
    s.turno();
    s.turno();
    await s.usa('DEFE001R');
    expect(s.yo.esquiva).toMatchObject({ potencial: 0 });
  });

  it('Esquiva: sus mejoras de Velocidad dan Velocidad y no suben nivel ni gasto', async () => {
    const s = await sala();
    await s.usa('DEFE001R', { mejoras: [4] });
    expect(s.yo.esquiva).toEqual({ nivel: 1, potencial: 8 });
    expect(s.yo.cuerpoActual.velocidad).toBe(24);
    s.turno();
    expect(s.yo.cuerpoActual.velocidad).toBe(20);
  });

  it('Bloqueo: lanzarlo otra vez no le devuelve la resistencia; con la Postura Defensiva, sí', async () => {
    const s = await sala();
    await s.usa('DEFE002R');
    await s.el('TAIJ002R');
    await s.ataca('bloqueo', s.yami, s.yo);
    expect(s.yo.bloqueo!.resistencia).toBe(75);
    await expect(s.usa('DEFE002R')).rejects.toThrow(/ya tiene el Bloqueo activo, con 75/);
    await s.usa('DEFE101B');
    await s.usa('DEFE002R');
    expect(s.yo.bloqueo).toEqual({ resistencia: 150 });
  });

  it('Gōtei No Tate: lo que pasa el Bloqueo empuja, corta y lesiona menos', async () => {
    const pasa = async (esp: string[]) => {
      const s = await sala(esp);
      s.yo.bloqueo = { resistencia: 10 };
      await s.el('TAIJ002R');
      s.yami.ultima!.efectos.push({ valor: 20, tipo: 'de Lesión' }, { valor: 10, tipo: 'de Empuje' });
      const [y0] = [s.yo.pos!.y];
      await s.ataca('bloqueo', s.yami, s.yo);
      return { lesion: de(s.yo, 'Lesión')[0]?.valor, metros: Math.round(Math.abs(s.yo.pos!.y - y0)) };
    };
    expect(await pasa([])).toEqual({ lesion: 20, metros: 10 });
    expect(await pasa(['Gōtei No Tate'])).toEqual({ lesion: 12, metros: 2 });
  });

  it('Uchi Mawashi: desvía el daño de las mejoras y lo devuelve cuerpo a cuerpo', async () => {
    const s = await sala(['Uchi Mawashi']);
    await expect(s.usa('DEFE202E')).rejects.toThrow(/Bloqueo activo/);
    await s.usa('DEFE002R');
    await s.el('TAIJ002R', { mejoras: [0, 1] }); // +4 y +8 de Daño
    await s.usa('DEFE202E', { reaccion: true });
    expect(s.yo.acciones ?? 0).toBe(0);
    const r = await s.ataca('bloqueo', s.yami, s.yo);
    expect(r.resumen).toMatch(/Uchi Mawashi desvía 12 de daño y se lo devuelve a Yami/);
    expect(s.yami.vida).toBe(4988);
    expect(s.yo.bloqueo!.resistencia).toBe(75);
  });

  it('Kōgeki No Kōtai: la mitad pasa sin gastar el Bloqueo, y el contragolpe es sigiloso', async () => {
    const s = await sala(['Kōgeki No Kōtai']);
    await s.usa('DEFE002R');
    await s.el('TAIJ002R');
    expect(await s.ataca('bloqueo', s.yami, s.yo)).toMatchObject({ daño: 37 });
    expect(s.yo.bloqueo!.resistencia).toBe(150 - 38);
    await s.usa('TAIJ001R');
    expect((await s.ataca()).resumen).toMatch(/Kōgeki No Kōtai, Hinoka ataca sin que se le vea venir/);
  });

  it('Choque para proteger a un compañero: lo que sobra sigue hacia él, o hacia el atacante', async () => {
    const dos = async (de: object, mio: number[], suyo: number[]) => {
      const s = await sala([], de);
      const ren = { ...structuredClone(s.yami), nombre: 'Ren', aliado: true, pos: { x: 3, y: 0 } } as Participante;
      s.c.participantes.push(ren);
      s.yami.pos = { x: 3, y: 4 };
      await s.el('KATO003R', { centro: 'Ren', mejoras: suyo });
      await s.usa('DEFE003R', { reaccion: true });
      await s.usa('KATO003R', { centro: 'Yami', mejoras: mio, reaccion: true });
      const r = await s.ataca('choque', s.yami, ren);
      return { ...s, ren, r };
    };
    const pierde = await dos({ yami: { CCK: 100, FUE: 100, INT: 100 } }, [], [0, 1]);
    expect(pierde.r).toMatchObject({ receptor: 'Ren', resumen: expect.stringMatching(/Hinoka se cruza para proteger a Ren/) });
    expect(pierde.yo.vida).toBe(5000);
    expect(pierde.ren.vida).toBeLessThan(5000);
    const gana = await dos({ yami: { CCK: 10, FUE: 10, INT: 10 } }, [], []);
    expect(gana.r).toMatchObject({ receptor: 'Yami' });
    expect([gana.yo.vida, gana.ren.vida]).toEqual([5000, 5000]);
    expect(gana.yo.reaccion).toBeNull();
  });
});

describe('Resistencia de academia', () => {
  const atrapada = async (esp: string[], opciones: Parameters<typeof sala>[1] = {}) => {
    const s = await sala(esp, opciones);
    const controla = async () => {
      await s.el('YIN001R');
      return s.agarra(s.yami, s.yo);
    };
    return { ...s, controla };
  };

  it('Jihi: atrapado, activa su Instinto a costa de Velocidad', async () => {
    const s = await atrapada(['Jihi'], { yami: { INT: 90 } });
    await expect(s.usa('RESI103E')).rejects.toThrow(/ningún control/);
    expect(await s.controla()).toMatchObject({ gana: 'atacante' });
    s.turno();
    await s.usa('RESI103E');
    expect(s.yo.acciones).toBe(0);
    expect(s.yo.cuerpoActual.velocidad).toBe(17); // 7 − MFUE
    await expect(s.usa('RESI103E')).rejects.toThrow(/cooldown|ya tiene activo/);
    // 90 de Inteligencia − [MINTx5] contra 75 de Fuerza.
    expect(await s.agarra(s.yami, s.yo, true)).toMatchObject({ gana: 'defensor', atacante: 70 });
  });

  it('Ranhansha: lo mismo, a costa de Sigilo', async () => {
    const s = await atrapada(['Ranhansha'], { yami: { INT: 90 } });
    await s.controla();
    await s.usa('RESI203E');
    expect(s.yo.cuerpoActual.sigilo).toBe(17);
    expect(s.yo.alerta).toBe(true);
  });

  it('Tekkō: tras liberarse, el turno siguiente solo se mueve o se defiende', async () => {
    const s = await atrapada(['Tekkō'], { yami: { INT: 90 } });
    await s.usa('RESI101E');
    await s.controla();
    s.turno();
    s.turno();
    expect(await s.agarra(s.yami, s.yo, true)).toMatchObject({ gana: 'defensor', efecto: expect.stringMatching(/agotado/) });
    await s.usa('TAIJ001R'); // este turno aún puede
    s.turno();
    await expect(s.usa('TAIJ002R')).rejects.toThrow(/agotado tras Tekkō/);
    await s.usa('DEFE001R');
    s.turno();
    await s.usa('TAIJ002R');
  });

  it('Futatsu: el control mental lo deja inmóvil, pero no le manda, y no afloja uno físico', async () => {
    const s = await atrapada(['Futatsu'], { yami: { INT: 80 } });
    await s.usa('RESI202E');
    await s.el('YAMA002R', { centro: 'Hinoka' });
    const r = await s.h('resistir_control', { atacante: 'Yami', objetivo: 'Hinoka', tipo: 'control_mental' });
    expect(r).toMatchObject({ gana: 'atacante', efecto: expect.stringMatching(/Futatsu: .* no obedece/) });
    await expect(s.usa('TAIJ001R')).rejects.toThrow(/Futatsu/);
    const f = await atrapada(['Futatsu'], { yami: { INT: 80 } });
    await f.usa('RESI202E');
    expect(await f.controla()).not.toHaveProperty('ugoki');
  });
});

describe('Bukijutsu de academia', () => {
  const lleva = (...l: [string, string, number][]) => ({ inventario: l.map(([nombre, categoria, municion]) => ({ nombre, categoria, tamano: 1, municion })) });
  const daño = (p: Participante) => p.ultima!.efectos.filter((e) => e.tipo === 'de Daño').reduce((n, e) => n + (e.valor ?? 0), 0);

  it('Tōmei Sōbi, Ryūha y Shuriken Kage Bunshin pegan lo de su rama y además lo suyo', async () => {
    const armas = lleva(['Katana', 'empunadas', 1], ['Shuriken', 'arrojadizas', 10]);
    for (const [id, arma, base] of [['BUKI101E', 'Katana', 83], ['BUKI102E', 'Katana', 83], ['BUKI201E', 'Shuriken', 45]] as const) {
      const s = await sala(['Tōmei Sōbi', 'Ryūha No Chūkei', 'Shuriken Kage Bunshin No Jutsu'], armas);
      await s.usa(id, { objetos: [arma] });
      expect([id, daño(s.yo)]).toEqual([id, base]);
    }
  });

  it('Tōmei Sōbi: ataque sigiloso con «armas x2» de más, y su Destreza cuenta en el Ataque Empuñado', async () => {
    const armas = { ...lleva(['Katana', 'empunadas', 1], ['Hoz', 'empunadas', 1]), yami: { DES: 75 } };
    const s = await sala(['Tōmei Sōbi'], armas);
    await s.usa('BUKI101E', { objetos: ['Katana', 'Hoz'] });
    expect(s.yo.ultima).toMatchObject({ sigilosa: 'Tōmei Sōbi', sigiloDeMas: 4 });
    expect(JSON.stringify(await s.ataca())).toMatch(/Tōmei Sōbi, Hinoka ataca sin que se le vea venir: Sigilo 34 contra 30/);
    // Con la Fuerza a 1 su Modificador es 1: la katana (2) solo la sostiene por Destreza.
    for (const esp of [[], ['Tōmei Sōbi']]) {
      const t = await sala(esp, armas);
      t.yo.atributos = { ...t.yo.atributos, FUE: 1 };
      const usa = t.usa('BUKI001R', { objetos: ['Katana'] });
      if (esp.length) await usa;
      else await expect(usa).rejects.toThrow(/Valor de Tamaño/);
    }
  });

  it('Tōmei Sōbi: desarmada, saca su arma pequeña oculta sin gastar otra acción', async () => {
    for (const [esp, gasta] of [[[], 2], [['Tōmei Sōbi'], 1]] as const) {
      const s = await sala([...esp], lleva(['Hoz', 'empunadas', 1]));
      s.yo.efectos.push({ nombre: 'Desarmado', valor: 0, nivel: null, turnos: null });
      await s.usa('BUKI001R', { objetos: ['Hoz'] });
      expect(s.yo.acciones).toBe(gasta);
    }
  });

  it('Ōgata No Kiryū: un jutsu por el arma grande llega lo que ella, con su daño y los efectos de los dos', async () => {
    const armas = lleva(['Kanabō no Samehada', 'empunadas', 1], ['Katana', 'empunadas', 1]);
    const s = await sala(['Ōgata No Kiryū'], armas);
    await s.usa('KATO003R', { objetos: ['Kanabō no Samehada'] });
    expect(s.yo.ultima).toMatchObject({ arma: 'empuñada', canalizada: true, alcanceArma: 4 });
    expect(daño(s.yo)).toBe(75);
    expect(s.yo.ultima!.efectos.some((e) => e.tipo === 'de Rango')).toBe(false);
    expect(await s.ataca()).toMatchObject({ daño: 75 });
    expect(de(s.yami, 'Lesión')[0]?.valor).toBe(16); // 4 de la quemadura y 12 del Kanabō
    s.yami.pos = { x: 0, y: 15 };
    s.turno();
    s.turno();
    await s.usa('KATO003R', { objetos: ['Kanabō no Samehada'] });
    expect(await s.ataca()).toMatchObject({ resumen: expect.stringMatching(/cuerpo a cuerpo/), daño: 0 });
    // Una mediana no canaliza.
    const t = await sala(['Ōgata No Kiryū'], armas);
    await t.usa('KATO003R', { objetos: ['Katana'] });
    expect(t.yo.ultima!.canalizada).toBeUndefined();
  });

  it('con un brazo inutilizado no hay manos para los jutsus de elemento', async () => {
    const s = await sala();
    s.yo.efectos.push({ nombre: 'Brazo incapacitado', valor: 1, nivel: null, turnos: null });
    await expect(s.usa('KATO003R')).rejects.toThrow(/las dos manos/);
    await s.usa('TAIJ001R');
  });

  it('Kansetsu Dageki a la pierna: inutiliza la pierna, no el brazo', async () => {
    const s = await sala(['Kansetsu Dageki']);
    s.yami.atributos.FUE = 10;
    await s.usa('TAIJ003R');
    await s.agarra();
    s.turno();
    s.turno();
    for (let i = 1; i <= 9; i++) {
      await s.usa('TAIJ302E', { variante: 'Pierna' });
      s.turno();
    }
    expect(de(s.yami, 'Pierna incapacitada')).toMatchObject([{ definitivo: true }]);
    expect(de(s.yami, 'Brazo incapacitado')).toEqual([]);
    await expect(s.usa('TAIJ302E', { variante: 'Cuello' })).rejects.toThrow(/Brazo, Pierna/);
  });

  it('Uso De Herramientas: sus mejoras dan Sigilo y dejan usar una cosa más', async () => {
    const s = await sala([], lleva(['Sello explosivo', 'herramientas', 5], ['Bomba de humo', 'herramientas', 5]));
    await expect(s.usa('BUKI003R', { objetos: ['Sello explosivo', 'Bomba de humo'] })).rejects.toThrow(/aquí caben 1/);
    await s.usa('BUKI003R', { objetos: ['Sello explosivo', 'Bomba de humo'], mejoras: [3] });
    const t = await sala([], lleva(['Sello explosivo', 'herramientas', 5]));
    await t.usa('BUKI003R', { objetos: ['Sello explosivo'], mejoras: [0, 1] });
    // De frente, [MINT-10] = −6, y +2 de las mejoras.
    expect(await t.h('tirada_sigilo', { personaje: 'Hinoka', buscador: 'Yami', reduccion: 0 })).toMatchObject({ oculto: expect.stringMatching(/\+2.*−?-6|-6.*\+2/) });
  });

  it('moverse oculto no arrastra la herramienta usada antes, y buscar no gasta nada (13.6)', async () => {
    const t = await sala([], lleva(['Sello explosivo', 'herramientas', 5]));
    await t.usa('BUKI003R', { objetos: ['Sello explosivo'], mejoras: [0, 1] });
    t.yo.cuerpoActual.sigilo = 90;
    const r = (await t.h('tirada_sigilo', { personaje: 'Hinoka', buscador: 'Yami', reduccion: 0, moverse: true })) as { oculto: string; resultado: string };
    expect(r.oculto).toMatch(/Sigilo 90( \+ 5.*)? = /);
    expect(r.resultado).toBe('Indetectable');
    expect(t.yo.ocultoDe).toHaveProperty('Yami');
    const gastadas = t.yo.acciones;
    const b = { personaje: 'Hinoka', buscador: 'Yami', reduccion: 0, buscar: true };
    expect(await t.h('tirada_sigilo', b)).toMatchObject({ oculto: expect.stringMatching(/Sigilo 90( \+ 5.*)? = /) });
    expect(t.yo.acciones).toBe(gastadas);
    await expect(t.h('tirada_sigilo', b)).rejects.toThrow(/ya ha buscado/);
    t.turno();
    t.yo.cuerpoActual.sigilo = -90;
    expect(await t.h('tirada_sigilo', b)).toMatchObject({ resultado: 'Detectada' });
    expect(t.yo.ocultoDe).toBeUndefined();
  });
});

describe('Amputación (Mimesis, TERU302E)', () => {
  it('la del PJ queda en su ficha y sigue en el combate siguiente', async () => {
    const s = await sala([], { npc: ['TERU302E', 'SUIT202E'] });
    Object.assign(s.yami.atributos, { CCK: 100, DES: 100 });
    await s.el('SUIT002R', { mejoras: [0, 2], con: ['TERU302E'] });
    expect(s.yami.ultima!.efectos.map((e) => e.tipo)).toContain('de Brazo incapacitado amputada');
    s.yo.chakra = 9000;
    await s.ataca('ninguna', s.yami, s.yo);
    await expect(s.usa('KATO003R')).rejects.toThrow(/las dos manos/);
    await s.h('terminar_combate', { motivo: 'tregua' });
    expect((s.ficha.datos as { amputaciones?: unknown }).amputaciones).toEqual({ brazos: 1 });
    delete s.estado.mision!.estado.secuelasPJ;
    await s.h('empezar_combate', { rivales: [{ nombre: 'Yami', miembros: 1, ...ATR, ...CUERPO }] });
    const otro = (s.estado.mision!.estado.combate as Combate).participantes.find((p) => p.esPJ)!;
    expect(de(otro, 'Brazo incapacitado')).toMatchObject([{ amputado: true }]);
  });
});

describe('Fuentes de dentro de los Terumi (Ivan, 26-12-2026)', () => {
  const FUENTES = 'Fuentes de agua';
  /** Yami con 100 de Control de Chakra: 5 fuentes. */
  const terumi = async () => {
    const s = await sala([], { yami: { CCK: 100, DES: 100 }, npc: ['TERU302E', 'SUIT202E'] });
    delete s.yami.recursos;
    s.yami.vida = s.yo.vida = 5000;
    return s;
  };
  const siguiente = (s: Awaited<ReturnType<typeof terumi>>) => {
    s.c.pendientes = [];
    const avisos = s.turno();
    s.yami.cooldowns = {};
    return JSON.stringify(avisos);
  };

  it('regenerar gasta 1 acción y sin acciones no se puede (normas 14.7; Ivan, 26-12-2026)', async () => {
    const s = await terumi();
    const pide = { participante: 'Yami', tecnicas: [], doble: false, fuente: false };
    const antes = s.yami.acciones ?? 0;
    s.yami.chakra -= 100;
    await s.h('regenerar_chakra', pide);
    expect(s.yami.acciones).toBe(antes + 1);
    siguiente(s);
    s.yami.acciones = 3;
    await expect(s.h('regenerar_chakra', pide)).rejects.toThrow(/acci/);
  });

  it('las gasta todas y sin 3 no se puede; recupera 1 por turno en vez del Chakra', async () => {
    const s = await terumi();
    await s.el('SUIT002R', { mejoras: [0, 2], con: ['TERU302E'] });
    const max = s.yami.recursos![FUENTES]!.max;
    expect(max).toBeGreaterThanOrEqual(3);
    for (let n = 0; n < 3; n++) {
      siguiente(s);
      await expect(s.el('SUIT002R', { mejoras: [0, 2], con: ['TERU302E'] })).rejects.toThrow(new RegExp(`necesita 3 fuentes de agua.*le quedan ${n} de ${max}`));
      const chakra = s.yami.chakra;
      expect(await s.h('regenerar_chakra', { participante: 'Yami', tecnicas: [], doble: false, fuente: true })).toMatchObject({ ganado: 0, fuentes: `${n + 1} / ${max}` });
      expect(s.yami.chakra).toBe(chakra);
      await expect(s.h('regenerar_chakra', { participante: 'Yami', tecnicas: [], doble: false, fuente: false })).rejects.toThrow(/ya ha regenerado/);
    }
    siguiente(s);
    await s.el('SUIT002R', { mejoras: [0, 2], con: ['TERU302E'] });
    expect(s.yami.recursos![FUENTES]!.valor).toBe(0);
  });

  it('Naizai Rensei: cada fuente suma [MCCKx1] de Daño y cubre el agua que pide el jutsu', async () => {
    const daño = (s: Awaited<ReturnType<typeof terumi>>) => s.yami.ultima!.efectos.filter((e) => /^de daño$/i.test(e.tipo)).reduce((t, e) => t + (e.valor ?? 0), 0);
    const s = await terumi();
    s.yami.especialidades = ['TERU301E', 'TERU302E'];
    await s.el('SUIT002R');
    const base = daño(s);
    siguiente(s);
    await expect(s.el('SUIT002R', { con: ['TERU301E'] })).rejects.toThrow(/di cuántas fuentes/);
    await expect(s.el('SUIT002R', { con: ['TERU301E:6'] })).rejects.toThrow(/necesita 6 fuentes.*le quedan 5 de 5/);
    await expect(s.el('SUIT002R', { con: ['TERU301E:3', 'TERU302E'] })).rejects.toThrow(/Mimesis y Naizai Rensei necesitan 6/);
    await expect(s.el('TAIJ001R', { con: ['TERU301E:1'] })).rejects.toThrow(/no se puede usar con esa técnica/);
    await s.el('SUIT002R', { con: ['TERU301E:2'] });
    expect([daño(s) - base, s.yami.recursos![FUENTES]!.valor]).toEqual([10, 3]);

    const o = await terumi();
    o.yami.especialidades = ['TERU301E'];
    await expect(o.el('SUIT002R', { variante: 'Ola frontal', con: ['TERU301E:4'] })).rejects.toThrow(/necesita 5 m de radio/);
    await expect(o.el('TERU002R')).rejects.toThrow(/Suiryūdan necesita agua/);
    await o.el('SUIT002R', { variante: 'Ola frontal', con: ['TERU301E:5'] });
    expect(o.yami.ultima!.ola).toMatchObject({ ancho: 10 });
    expect(o.yami.recursos![FUENTES]!.valor).toBe(0);
    const d = await terumi();
    d.yami.especialidades = ['TERU301E'];
    await d.el('TERU002R', { con: ['TERU301E:5'] });
    expect(d.yami.ultima!.fuentes).toBe(5);
  });

  it('Dominio De La Forma Del Agua: por la boca suma [MCCKx1] de Lesión por 5 de Chakra', async () => {
    const lesion = (s: Awaited<ReturnType<typeof terumi>>) => s.yami.ultima!.efectos.filter((e) => e.tipo === 'de Lesión').map((e) => e.valor);
    const gasto = async (s: Awaited<ReturnType<typeof terumi>>, id: string, con?: string[]) => {
      s.yami.chakra = s.yami.chakraMax = 5000;
      s.yami.acciones = 0;
      await s.el(id, con ? { con } : {});
      return 5000 - s.yami.chakra;
    };
    const s = await terumi();
    s.yami.especialidades = ['TERU003R'];
    const sin = await gasto(s, 'SUIT002R');
    expect(lesion(s)).toEqual([]);
    siguiente(s);
    expect(await gasto(s, 'SUIT002R', ['TERU003R'])).toBe(sin + 5);
    expect(lesion(s)).toEqual([5]);
    siguiente(s);
    await expect(s.el('DOTO002R', { con: ['TERU003R'] })).rejects.toThrow(/con Naizai Rensei/);
    await expect(s.el('TAIJ001R', { con: ['TERU003R'] })).rejects.toThrow(/solo vale con ninjutsus Suiton/);
    await expect(s.el('TERU003R')).rejects.toThrow(/TERU003R|Dominio/);
    // Las fuentes de dentro cubren el agua que pide el dragón.
    await expect(s.el('TERU002R', { con: ['TERU003R:4'] })).rejects.toThrow(/necesita agua/);
    await s.el('TERU002R', { con: ['TERU003R:5'] });
    expect([lesion(s), s.yami.recursos![FUENTES]!.valor]).toEqual([[5], 0]);

    // El Suikōsen ya sale de la boca; con Mimesis no se paga ni se suma dos veces.
    const b = await terumi();
    b.yami.especialidades = [];
    const chorro = await gasto(b, 'SUIT001R');
    const c = await terumi();
    c.yami.especialidades = ['TERU003R', 'TERU302E'];
    expect(await gasto(c, 'SUIT001R')).toBe(chorro + 5);
    expect(lesion(c)).toEqual([5]);
    const m = await terumi();
    m.yami.especialidades = ['TERU003R', 'TERU302E'];
    expect(await gasto(m, 'SUIT001R', ['TERU302E'])).toBe(chorro + 5);
    expect(lesion(m)).toEqual([5]);
  });

  it('también con los Suiton de aldea', async () => {
    const s = await terumi();
    s.yami.especialidades = ['TERU003R'];
    await s.el('KIRSUI', { nivel: 2, con: ['TERU003R'] });
    expect(s.yami.ultima!.porLaBoca).toBe(true);
    siguiente(s);
    await expect(s.el('KIRDOT', { nivel: 2, con: ['TERU003R'] })).rejects.toThrow(/con Naizai Rensei/);
  });

  it('el Dominio lo da la rama 3 de los Terumi', async () => {
    const con = (nivel: number) => especialidadesDelPJ({ arboles: [{ arbol: 'Terumi', documento: 'clan-kiri-terumi', ramas: [{ rama: 3, nivel }], especialidades: [] }] }, rutaDocs);
    expect([await con(1), await con(0)]).toEqual([['TERU003R'], []]);
    expect(await especialidadesDeNPC({ tecnicas: 'Suikōsen y Dominio De La Forma Del Agua' }, rutaDocs)).toEqual(['TERU003R']);
  });

  it('sin Mimesis no hay medidor ni se cambia el Chakra por fuentes; con ella, entra en el combate con todas', async () => {
    const s = await sala();
    await expect(s.h('regenerar_chakra', { participante: 'Hinoka', tecnicas: [], doble: false, fuente: true })).rejects.toThrow(/no tiene el Dominio/);
    expect(s.yo.recursos?.[FUENTES]).toBeUndefined();
    const lleno = (await terumi()).yami;
    expect(motivoDeclaradas(lleno, { id: 'SUIT002R', naturaleza: 'Suiton' }, ['TERU302E'])).toBeNull();
    expect(lleno.recursos![FUENTES]!.valor).toBe(lleno.recursos![FUENTES]!.max);
  });
});

describe('El turno, segundo a segundo (Ivan, 25-12-2026)', () => {
  const enRespuesta = (id: string, cerrar = true) => ({ id, cerrar, cerrado: false });

  it('quien declara después que el jugador ve lo suyo, reacciona, y todo se resuelve en esa respuesta', async () => {
    const respuesta = enRespuesta('r1', false);
    const s = await sala([], { orden: true, respuesta: respuesta as never });
    s.c.iniciativas = { Hinoka: 5, Yami: 30 };
    s.yami.pos = { x: 0, y: 12 };
    // En la respuesta que abre el combate todavía no declara.
    await expect(s.el('KATO001R', { centro: 'Hinoka' })).rejects.toThrow(/declara después que el jugador/);
    Object.assign(respuesta, enRespuesta('r2'));
    await s.usa('DEFE101B');
    await s.usa('KATO001R', { centro: 'Yami' });
    expect(s.c.pendientes).toMatchObject([{ atacante: 'Hinoka', segundo: 2 }]);
    await s.el('KATO001R', { centro: 'Hinoka' });
    expect(s.c.pendientes!.map((x) => [x.atacante, x.segundo])).toEqual([['Yami', 1], ['Hinoka', 2]]);
    await expect(s.ataca('ninguna')).rejects.toThrow(/segundo a segundo: antes va/);
    // Hinoka ya había declarado: no elige defensa, pero su Postura esquiva sola y sin gastar movimiento.
    const vida = s.yo.vida;
    expect((await s.ataca('ninguna', s.yami, s.yo)).resumen).toMatch(/en Postura Defensiva, (esquiva|bloquea) solo/);
    expect([s.yo.vida, s.yo.defendidos ?? 0]).toEqual([vida, 0]);
    await s.ataca('ninguna');
    expect(await cerrarAlTerminar(s.ctx)).toBeNull();
    expect([s.c.turno, s.yo.mantenidas.some((m) => m.id === 'DEFE101B')]).toEqual([2, false]);
  });

  it('quien declara antes que el jugador deja lo suyo pendiente; sin Postura, no reacciona a lo del jugador', async () => {
    const respuesta = enRespuesta('r1', false);
    const s = await sala([], { orden: true, respuesta: respuesta as never });
    s.c.iniciativas = { Hinoka: 30, Yami: 5 };
    s.yami.pos = { x: 0, y: 12 };
    // Espera al segundo 2 y se mueve en el 1: sale desde donde esté entonces.
    await s.el('KATO001R', { centro: 'Hinoka', segundo: 2, mover: { hacia: 'Hinoka', segundos: 1 } });
    expect([s.c.pendientes![0]!.segundo, s.yami.acciones, s.c.movimientos]).toMatchObject([2, 2, [{ quien: 'Yami', segundo: 1 }]]);
    await expect(s.ataca('ninguna', s.yami, s.yo)).rejects.toThrow(/todavía no ha reaccionado/);
    Object.assign(respuesta, enRespuesta('r2'));
    await s.usa('KATO001R', { centro: 'Yami' });
    await expect(s.ataca('bloqueo')).rejects.toThrow(/declaró antes que Hinoka/);
    await expect(s.el('DOTO001R', { reaccion: true })).rejects.toThrow(/declaró antes que sus rivales/);
    const r = await s.ataca('ninguna');
    expect(r.resumen).toMatch(/Yami se mueve/);
    await s.ataca('ninguna', s.yami, s.yo);
    const nueva = await s.el('TAIJ001R');
    expect(nueva.turnoCerrado).toMatchObject({ turno: 1 });
    expect(s.c.turno).toBe(2);
  });

  it('la Postura gasta 1 acción, la última si hace falta, y lo que falla no gasta la espera', async () => {
    const s = await sala([], { orden: true });
    s.c.iniciativas = { Hinoka: 30, Yami: 5 };
    await expect(s.usa('KATO001R', { segundo: 3, mejoras: [99] })).rejects.toThrow();
    expect(s.yo.acciones ?? 0).toBe(0);
    await s.usa('KATO001R', { segundo: 2, centro: 'Yami' });
    await s.usa('DEFE101B');
    expect(s.yo.acciones).toBe(3);
  });
});
