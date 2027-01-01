import { beforeEach, describe, expect, it, vi } from 'vitest';
import { describirPlan, motivoFueraDelPlan, planearPJ, type LanzaPlan, type ReaccionPlan } from '@shinobi/motor';

import { rellenarFormulario, contenidoTurno, type TurnoLeido } from './leer-turno.js';
import { DE, rutaDocs, sala } from './pruebas-academia.js';
import { declararTurno, herramientaDeclararRivales, jugarSegundo } from './segundo-a-segundo.js';
import { defensaDelPlan, lanzarDelPlan, opcionesDeTurno, tecnicaConMejoras, type ConPedido, type OpcionesDeTurno } from './tecnicas-combate.js';
import { jugarTurnoDelPJ } from './turno-pj.js';
import { panelCombate } from '@shinobi/motor';

/** Las especialidades y defensas de academia elegidas en las ventanas del turno (Ivan, 29-12-2026), jugadas por el motor. */
beforeEach(() => void vi.spyOn(Math, 'random').mockReturnValue(0.45));

type Sala = Awaited<ReturnType<typeof sala>>;
/** `antes`: Yami declara primero, así que Hinoka puede reaccionar a lo suyo. */
async function mesa(esp: string[] = Object.values(DE).flat(), mas: Parameters<typeof sala>[1] & { antes?: boolean } = {}) {
  const s = await sala(esp, { orden: true, ...mas });
  s.c.iniciativas = mas.antes === false ? { Yami: 20, Hinoka: 1 } : { Yami: 1, Hinoka: 20 };
  return s;
}
const opciones = (s: Sala): Promise<OpcionesDeTurno> => opcionesDeTurno(s.ficha as never, s.c, rutaDocs);
async function lanza(s: Sala, id: string, mas: { con?: ConPedido[]; contra?: string; mejoras?: number[]; variante?: string } = {}): Promise<LanzaPlan> {
  const t = lanzarDelPlan(await opciones(s), { id, ...mas });
  if ('motivo' in t) throw new Error(t.motivo);
  return t;
}
/** Declara y juega los tres segundos; devuelve lo que ve el jugador. */
async function juega(s: Sala, acciones: LanzaPlan[], reacciones: ReaccionPlan[] = [], rival: { acciones: object[]; defensas: object[] } = { acciones: [], defensas: [] }): Promise<string[]> {
  await declararTurno(s.ctx, { texto: 'x', reacciones, acciones }, async () => {
    let planes: never[] = [];
    await herramientaDeclararRivales(s.ctx, { declarar: (p) => (planes = p as never[]) }).ejecutar({ npcs: [{ npc: 'Yami', ...rival }] });
    return planes;
  });
  const visto: string[] = [];
  for (let k = 1; k <= 3 && s.c.enCurso && !s.c.enCurso.acabado; k++) {
    const llegan = (s.c.pendientes ?? []).filter((x) => (x.segundo ?? 1) === k && x.atacante === 'Yami').map((x) => x.id);
    const r = await jugarSegundo(s.ctx, { acciones: s.c.enCurso.acciones.filter((a) => a.cae === k).map((a) => a.lanza), reacciones: reacciones.filter((x) => llegan.includes(x.ataque)) });
    visto.push(...r.sucesos);
  }
  return visto;
}
const ataque = (s: Sala) => s.c.pendientes!.find((x) => x.atacante === 'Yami')!.id!;

describe('Defensas en las ventanas', () => {
  it('ofrecen las mejoras de la Esquiva y el Bloqueo, el Kawarimi y Uchi Mawashi, y no como técnicas sueltas', async () => {
    const s = await mesa();
    const o = await opciones(s);
    expect(o.defensas!.esquiva).toMatchObject({ chakra: 20, valor: 1, especialidad: { id: 'DEFE101E', valor: 4, motivo: expect.stringMatching(/Postura/) } });
    expect(o.defensas!.esquiva!.mejoras.map((m) => m.sube)).toEqual([1, 1, 1, 1, 0, 0]);
    expect(o.defensas!.bloqueo).toMatchObject({ chakra: 25, valor: 150, especialidad: { id: 'DEFE202E', chakra: 30, valor: 20 } });
    expect(o.defensas!.bloqueo!.mejoras.map((m) => m.sube)).toEqual([4, 8, 12, 4, 8, 12]);
    expect(o.tecnicas.map((t) => t.id)).not.toEqual(expect.arrayContaining(['DEFE101E']));
    expect(o.tecnicas.some((t) => ['DEFE202E', 'RESI001R', 'RESI002R', 'RESI003R'].includes(t.id))).toBe(false);
    const sin = await opciones(await mesa([]));
    expect(sin.defensas!.esquiva!.especialidad).toBeUndefined();
    expect(defensaDelPlan(sin, 'esquiva', [], 'DEFE101E')).toHaveProperty('motivo');
    expect(defensaDelPlan(o, 'esquiva', [0, 1], undefined)).toEqual({ mejoras: [{ indice: 0, nombre: expect.any(String) }, { indice: 1, nombre: expect.any(String) }] });
    expect(defensaDelPlan(o, 'esquiva', [9], undefined)).toHaveProperty('motivo');
  });

  it('la Esquiva con mejoras para un golpe de más nivel; sin ellas, dice por qué no', async () => {
    const jugar = async (mejoras: number[]) => {
      const s = await mesa();
      await s.el('TAIJ002R', { mejoras: [3, 4] }); // nivel 3
      expect(panelCombate(s.c).ataques![0]).toMatchObject({ nivel: 3 });
      const visto = await juega(s, [], [{ ataque: ataque(s), defensa: 'esquiva', hacia: { x: -3, y: 0 }, mejoras: mejoras.map((indice) => ({ indice, nombre: 'Nivel' })) }]);
      return { s, visto };
    };
    const bien = await jugar([0, 1]);
    expect(bien.s.yo.vida).toBe(5000);
    expect(bien.s.yo.esquiva!.nivel).toBe(3);
    const mal = await jugar([]);
    expect(mal.s.yo.vida).toBeLessThan(5000);
    expect(mal.visto.join(' ')).toMatch(/No puedes esquivarlo: .*nivel 1/);
  });

  it('el Bloqueo con mejoras, y Uchi Mawashi sin gastar otra acción', async () => {
    const s = await mesa(['Uchi Mawashi']);
    await s.el('TAIJ002R', { mejoras: [0, 1] });
    await juega(s, [], [{ ataque: ataque(s), defensa: 'bloqueo', mejoras: [{ indice: 2, nombre: 'x' }], especialidad: 'DEFE202E' }]);
    expect(s.yo.vida).toBe(5000);
    expect(s.yo.acciones).toBe(1);
    expect(s.yami.vida).toBeLessThan(5000); // cuerpo a cuerpo, se lo devuelve
    expect(s.c.enCurso!.hecho.join(' ')).toMatch(/Uchi Mawashi/);
  });

  it('el Kawarimi pide la Postura en el turno y no paga la Esquiva', async () => {
    const s = await mesa();
    await s.el('TAIJ002R', { mejoras: [3, 4] });
    const r: ReaccionPlan = { ataque: ataque(s), defensa: 'esquiva', hacia: { x: -4, y: 0 }, especialidad: 'DEFE101E' };
    expect(planearPJ(s.c, { reacciones: [r] })).toMatchObject({ motivo: expect.stringMatching(/Postura Defensiva/) });
    const visto = await juega(s, [await lanza(s, 'DEFE101B')], [r]);
    expect(s.yo.vida, visto.join(' ')).toBe(5000);
    expect(s.yo.acciones).toBe(1);
    expect(s.c.enCurso!.hecho.join(' ')).toMatch(/Kawarimi/);
  });

  it('la Postura sale en el orden escrito y protege desde su segundo (Ivan, 1-1-2027)', async () => {
    const golpe = (segundo: number) => ({ acciones: [{ segundo, herramienta: 'tecnica_npc', entrada: { npc: 'Yami', id: 'TAIJ001R', mejoras: [] }, objetivo: 'Hinoka' }], defensas: [] });
    const turno = async (ids: string[], segundo: number) => {
      const s = await mesa([], { antes: false });
      await juega(s, await Promise.all(ids.map((id) => lanza(s, id))), [], golpe(segundo));
      return s.yo.vida < 5000;
    };
    expect(await turno(['DEFE003R', 'DEFE101B'], 1)).toBe(true); // aún no está activa
    expect(await turno(['DEFE003R', 'DEFE101B'], 2)).toBe(false);
    expect(await turno(['DEFE003R', 'DEFE101B'], 3)).toBe(false);
    expect(await turno(['DEFE101B', 'DEFE003R'], 1)).toBe(false);
    // El Kawarimi no puede ir antes que su Postura.
    const k = await mesa();
    await k.el('TAIJ002R');
    await expect(juega(k, [await lanza(k, 'DEFE003R'), await lanza(k, 'DEFE101B')], [{ ataque: ataque(k), defensa: 'esquiva', hacia: { x: -4, y: 0 }, especialidad: 'DEFE101E' }])).rejects.toThrow(/segundo 2: ponla antes/);
  });

  it('lo mismo cuando el turno se juega entero de una vez', async () => {
    const s = await mesa();
    await s.el('TAIJ002R', { mejoras: [3, 4] });
    expect(planearPJ(s.c, { reacciones: [{ ataque: ataque(s), defensa: 'esquiva', hacia: { x: -3, y: 0 }, mejoras: [{ indice: 0, nombre: 'Nivel' }, { indice: 1, nombre: 'Nivel' }] }] })).toHaveProperty('resumen');
    expect(describirPlan(s.c).join(' ')).toMatch(/con mejoras 0 y 1/);
    await jugarTurnoDelPJ(s.ctx);
    expect(s.yo.vida).toBe(5000);
    const k = await mesa();
    await k.el('TAIJ002R', { mejoras: [3, 4] });
    planearPJ(k.c, { reacciones: [{ ataque: ataque(k), defensa: 'esquiva', hacia: { x: -4, y: 0 }, especialidad: 'DEFE101E' }], acciones: [await lanza(k, 'DEFE101B')] });
    await jugarTurnoDelPJ(k.ctx);
    expect(k.yo.vida).toBe(5000);
  });
});

describe('Especialidades de Taijutsu en las ventanas', () => {
  it('salen con su golpe, con lo que cuestan, y no caben de cualquier manera', async () => {
    const s = await mesa();
    const o = await opciones(s);
    const de = (id: string) => o.tecnicas.find((t) => t.id === id)!;
    expect(de('TAIJ001R').con!.map((x) => [x.id, x.defensa])).toEqual([['TAIJ103E', undefined], ['TAIJ102E', undefined], ['TAIJ101E', 'bloqueo'], ['TAIJ101E', 'esquiva'], ['TAIJ202E', undefined]]);
    expect(de('TAIJ001R').con![0]).toMatchObject({ maximo: 4, chakra: de('TAIJ001R').chakra });
    expect(de('TAIJ002R').con).toMatchObject([{ id: 'TAIJ201E', chakra: 15 }]);
    expect(de('TAIJ003R').con).toMatchObject([{ id: 'TAIJ301E' }]);
    expect(lanzarDelPlan(o, { id: 'TAIJ001R', con: [{ id: 'TAIJ102E' }, { id: 'TAIJ103E' }] })).toMatchObject({ motivo: expect.stringMatching(/renuncia al golpe/) });
    expect(lanzarDelPlan(o, { id: 'TAIJ001R', con: [{ id: 'TAIJ103E', veces: 5 }] })).toMatchObject({ motivo: expect.stringMatching(/de 1 a 4/) });
    expect(lanzarDelPlan(o, { id: 'TAIJ002R', con: [{ id: 'TAIJ103E' }] })).toHaveProperty('motivo');
    expect((await opciones(await mesa([]))).tecnicas.some((t) => t.con)).toBe(false);
  });

  it('Rensoku Dageki: los golpes que pida, en una sola acción', async () => {
    const s = await mesa();
    const visto = await juega(s, [await lanza(s, 'TAIJ001R', { con: [{ id: 'TAIJ103E', veces: 2 }], mejoras: [0] }), await lanza(s, 'TAIJ002R')]);
    expect(s.c.enCurso!.hecho.filter((x) => /contra Yami/.test(x)), visto.join(' ')).toHaveLength(4);
    expect(s.yo.acciones).toBe(2);
    expect(s.c.enCurso!.fallos).toEqual([]);
  });

  it('Kensei No Mōi: no hace daño y el golpe siguiente es sigiloso', async () => {
    const s = await mesa();
    await juega(s, [await lanza(s, 'TAIJ001R', { con: [{ id: 'TAIJ102E' }] }), await lanza(s, 'TAIJ002R')], [], { acciones: [], defensas: [{ segundo: 2, defensa: ['bloqueo'] }] });
    expect(s.c.enCurso!.hecho.join(' ')).toMatch(/Kensei No Mōi, Hinoka ataca sin que se le vea venir/);
    expect(s.yami.vida).toBe(5000 - 75);
  });

  it('Zutsū Uchi y Sekkō Inyō van en el mismo golpe', async () => {
    const s = await mesa();
    await juega(s, [await lanza(s, 'TAIJ002R', { con: [{ id: 'TAIJ201E' }] })]);
    expect(s.yami.efectos.some((e) => e.nombre === 'Mareo')).toBe(true);
    const a = await mesa(undefined, { yami: { FUE: 50 } });
    await a.el('TAIJ002R');
    const visto = await juega(a, [await lanza(a, 'TAIJ003R', { con: [{ id: 'TAIJ301E' }] })]);
    expect(a.yo.sellos, visto.join(' ')).toBe(1);
  });

  it('Ichi-Ni: si el Golpe Rápido da al entablar, detrás va el Golpe Fuerte y rompe el entablado', async () => {
    const s = await mesa();
    await s.el('TAIJ003R');
    const visto = await juega(s, [await lanza(s, 'TAIJ001R', { con: [{ id: 'TAIJ202E', mejoras: [0] }, { id: 'TAIJ103E', veces: 2 }] })]);
    expect(s.yami.vida, visto.join(' ')).toBeLessThan(5000 - 37 - 74);
    expect(s.yo.acciones).toBe(1);
    expect(s.yo.entablado ?? null).toBeNull();
    // Si no entablan, no sale: ahí son los de Rensoku Dageki.
    const n = await mesa();
    await juega(n, [await lanza(n, 'TAIJ001R', { con: [{ id: 'TAIJ202E' }] })]);
    expect(n.yami.vida).toBe(5000 - 37);
  });

  it('un rival puede declarar dos veces el mismo golpe: entablados no gasta cooldown', async () => {
    const s = await mesa([], { antes: false });
    const de = (segundo: number) => ({ segundo, herramienta: 'tecnica_npc', entrada: { npc: 'Yami', id: 'TAIJ002R', mejoras: [] }, objetivo: 'Hinoka' });
    const visto = await juega(s, [await lanza(s, 'TAIJ001R'), await lanza(s, 'TAIJ003R')], [], { acciones: [de(1), de(2)], defensas: [] });
    expect(s.c.enCurso!.hecho.filter((x) => /entablan Taijutsu/.test(x))).toHaveLength(2);
    expect(s.c.enCurso!.fallos).toEqual([]);
    expect(visto.join(' ')).toMatch(/agarras a Yami y ganas ventaja/);
  });

  it('Zutsū Uchi declarada estando entablado: se mira en su segundo', async () => {
    const s = await mesa([...Object.values(DE).flat()], { antes: false });
    const agarre = (segundo: number) => ({ segundo, herramienta: 'tecnica_npc', entrada: { npc: 'Yami', id: 'TAIJ003R', mejoras: [] }, objetivo: 'Hinoka' });
    await juega(s, [await lanza(s, 'TAIJ001R')], [], { acciones: [agarre(1)], defensas: [] });
    expect(s.yo.entablado).toBe('Yami');
    const fuerte = await lanza(s, 'TAIJ002R', { con: [{ id: 'TAIJ201E' }] });
    s.turno();
    delete s.c.enCurso;
    // El Golpe Rápido con Ichi-Ni vence al Agarre y rompe el entablado: después, a la cabeza.
    const fuera = await juega(s, [await lanza(s, 'TAIJ001R', { con: [{ id: 'TAIJ202E' }] }), fuerte], [], { acciones: [agarre(1)], defensas: [] });
    expect(s.yo.entablado, fuera.join(' ')).toBeFalsy();
    expect(fuera.join(' ')).toMatch(/Golpe Fuerte con Zutsū Uchi/);
    const n = await mesa([...Object.values(DE).flat()], { antes: false });
    await juega(n, [await lanza(n, 'TAIJ001R')], [], { acciones: [agarre(1)], defensas: [] });
    n.turno();
    delete n.c.enCurso;
    const dentro = await juega(n, [await lanza(n, 'TAIJ002R', { con: [{ id: 'TAIJ201E' }] })], [], { acciones: [], defensas: [] });
    expect(dentro.join(' ')).toMatch(/Zutsū Uchi no sale: seguís entablados/);
    expect(n.yami.vida).toBeLessThan(5000 - 37);
  });

  it('Agarre, Kōsoku Shime y Kansetsu Dageki en el mismo turno: van detrás del Agarre, sin gastar acción', async () => {
    const s = await mesa();
    s.yami.atributos.FUE = 10;
    const van = [await lanza(s, 'TAIJ003R'), await lanza(s, 'TAIJ303E'), await lanza(s, 'TAIJ302E', { variante: 'Brazo' })];
    const visto = await juega(s, van);
    expect(visto.join(' ')).toMatch(/Tu Kōsoku Shime: a Yami le causa Lesión/);
    expect(s.yo.acciones).toBe(1);
    expect(s.yo.torsion).toBeTruthy();
    expect(s.yami.vida).toBe(5000 - 37);
    // Si se resiste, no salen ni se pagan.
    const n = await mesa();
    n.yami.atributos.FUE = 200;
    const antes = n.yo.chakra;
    const no = await juega(n, [await lanza(n, 'TAIJ003R'), await lanza(n, 'TAIJ303E')]);
    expect(no.join(' ')).toMatch(/Kōsoku Shime no sale/);
    expect(antes - n.yo.chakra).toBe(35);
  });

  it('Kōsoku Shime lesiona justo tras el Agarre, antes de que otro golpe del mismo segundo lo suelte (Ivan, 1-1-2027)', async () => {
    const s = await mesa();
    s.yami.atributos.FUE = 10;
    await juega(s, [await lanza(s, 'TAIJ003R'), await lanza(s, 'TAIJ303E')]);
    const hecho = s.c.enCurso!.hecho;
    const de = (r: RegExp) => hecho.findIndex((x) => r.test(x));
    expect(de(/TAIJ303E\) de Hinoka contra Yami/)).toBe(de(/Hinoka lanza Kōsoku Shime/) + 1);
    expect(s.c.pendientes!.every((x) => x.tecnica.id !== 'TAIJ303E' || x.resueltoContra.length)).toBe(true);
  });

  it('un rival también puede poner Kōsoku Shime y Kansetsu Dageki detrás de su Agarre', async () => {
    const s = await mesa(undefined, { npc: ['TAIJ302E', 'TAIJ303E'], antes: false });
    s.yo.atributos.FUE = 10;
    const de = (id: string, mas: object = {}) => ({ segundo: 1, herramienta: 'tecnica_npc', entrada: { npc: 'Yami', id, mejoras: [], ...mas }, objetivo: 'Hinoka' });
    const visto = await juega(s, [], [], { acciones: [de('TAIJ003R'), de('TAIJ303E'), de('TAIJ302E', { variante: 'Brazo' })], defensas: [] });
    expect(visto.join(' '), s.c.enCurso!.hecho.join('\n')).toMatch(/Kōsoku Shime de Yami: te causa Lesión|Kōsoku Shime de Yami: a Hinoka le causa Lesión/);
    expect(s.yami.torsion).toBeTruthy();
    expect(s.yami.acciones).toBe(1);
    // Sin la especialidad, no.
    const n = await mesa(undefined, { antes: false });
    await expect(juega(n, [], [], { acciones: [de('TAIJ003R'), de('TAIJ303E')], defensas: [] })).rejects.toThrow(/no acepta/);
  });

  it('un rival no paga el Bloqueo ni la Esquiva si no le van a servir', async () => {
    // No lo ve venir: Kensei No Mōi.
    const s = await mesa(undefined, { antes: false });
    s.yami.cuerpoActual.sigilo = 1;
    const antes = s.yami.chakra;
    await juega(s, [await lanza(s, 'TAIJ001R', { con: [{ id: 'TAIJ102E' }] }), await lanza(s, 'TAIJ002R')], [], { acciones: [], defensas: [{ segundo: 2, defensa: ['bloqueo', 'esquiva'] }] });
    expect(s.yami.vida).toBeLessThan(5000);
    expect([s.yami.chakra, s.yami.bloqueo ?? null, s.yami.esquiva ?? null], s.c.enCurso!.hecho.join('\n')).toEqual([antes, null, null]);
    // Lo ve: lo paga y le sirve.
    const b = await mesa(undefined, { antes: false });
    await juega(b, [await lanza(b, 'TAIJ002R')], [], { acciones: [], defensas: [{ segundo: 1, defensa: ['bloqueo'] }] });
    expect(b.yami.chakra).toBeLessThan(antes);
    expect(b.yami.vida).toBe(5000);
    // La Esquiva no llega al nivel de ese golpe: prueba con el Bloqueo sin pagarla.
    const n = await mesa(undefined, { antes: false });
    await juega(n, [await lanza(n, 'TAIJ002R', { mejoras: [3, 4] })], [], { acciones: [], defensas: [{ segundo: 1, defensa: ['esquiva', 'bloqueo'] }] });
    expect(n.yami.esquiva ?? null).toBeNull();
    expect(n.yami.bloqueo).toBeTruthy();
  });

  it('el Agarre es el siguiente ataque tras un Golpe Fuerte: gasta su sigilo', async () => {
    const s = await mesa();
    s.yami.atributos.FUE = 10;
    await juega(s, [await lanza(s, 'TAIJ002R'), await lanza(s, 'TAIJ003R'), await lanza(s, 'TAIJ303E')]);
    expect(s.yo.trasGolpeFuerte).toBeUndefined();
    expect(s.c.enCurso!.hecho.join(' ')).toMatch(/su siguiente ataque contra Yami es sigiloso/);
    expect(s.c.enCurso!.hecho.join(' ')).not.toMatch(/Tras el Golpe Fuerte, Hinoka ataca/);
  });

  it('Kansetsu Dageki dice en la ventana que es pasiva y solo cambia daño por Lesión', async () => {
    const o = await opciones(await mesa());
    expect(o.tecnicas.find((t) => t.id === 'TAIJ302E')!.nota).toMatch(/Pasiva.*lesione en vez de hacer daño/);
  });

  it('la técnica en la que gasta su último Chakra sale y da, y después cae inconsciente (13.3)', async () => {
    const s = await mesa();
    s.yo.chakra = 3;
    const visto = await juega(s, [await lanza(s, 'TAIJ001R'), await lanza(s, 'TAIJ002R')]);
    expect(visto.join(' ')).toMatch(/Tu Golpe Rápido: le da a Yami/);
    expect(visto.join(' ')).not.toMatch(/Golpe Fuerte/);
    expect(s.yami.vida).toBeLessThan(5000);
    expect(s.yo.chakra).toBe(0);
    expect(s.c.enCurso?.acabado).toMatch(/inconsciente/);
  });

  it('un rival usa sus especialidades de Taijutsu: Ichi-Ni, Rensoku Dageki y Uke Nagashi', async () => {
    const de = (id: string, con: string[]) => ({ acciones: [{ segundo: 1, herramienta: 'tecnica_npc', entrada: { npc: 'Yami', id, mejoras: [], con }, objetivo: 'Hinoka' }], defensas: [] });
    const ichi = await mesa([], { antes: false, npc: ['TAIJ202E'] });
    const visto = await juega(ichi, [await lanza(ichi, 'TAIJ003R')], [], de('TAIJ001R', ['TAIJ202E']));
    expect(visto.join(' ')).toMatch(/Yami encadena un Golpe Fuerte \(Ichi-Ni\)/);
    expect(ichi.yo.vida, ichi.c.enCurso!.hecho.join(' ')).toBe(5000 - 37 - 75);
    expect(ichi.yo.entablado).toBeFalsy();
    const ren = await mesa([], { antes: false, npc: ['TAIJ103E'] });
    const golpes = await juega(ren, [], [], de('TAIJ001R', ['TAIJ103E']));
    expect(golpes.filter((x) => /encadena otro Golpe Rápido/.test(x))).toHaveLength(4);
    const uke = await mesa([], { antes: false, npc: ['TAIJ101E'] });
    const para = await juega(uke, [await lanza(uke, 'TAIJ001R')], [], de('TAIJ001R', ['TAIJ101E']));
    expect(para.join(' ')).toMatch(/Uke Nagashi para el golpe/);
    expect(uke.yami.vida).toBe(5000);
    expect(uke.yo.vida).toBe(5000 - 37);
  });

  it('Uke Nagashi: activa la defensa elegida antes del golpe, y si pierde el intercambio, para', async () => {
    const s = await mesa();
    await s.el('TAIJ002R', { mejoras: [0, 3, 4, 5] });
    const visto = await juega(s, [await lanza(s, 'TAIJ001R', { con: [{ id: 'TAIJ101E', defensa: 'bloqueo', mejoras: [2] }] })]);
    expect(s.yo.vida, visto.join(' ')).toBe(5000);
    expect(s.c.enCurso!.hecho.join(' ')).toMatch(/bloquea con Uke Nagashi/);
    expect(visto.join(' ')).toMatch(/Uke Nagashi para el golpe/);
    expect(s.yo.acciones).toBe(1); // el golpe y la defensa, en la misma acción
  });

  it('mismo golpe y empate: se anulan los dos (Ivan, 1-1-2027)', async () => {
    const s = await mesa([], { antes: false });
    s.yami.atributos = { ...s.yo.atributos };
    for (const id of ['TAIJ001R', 'TAIJ002R', 'TAIJ003R']) {
      delete s.c.enCurso;
      s.yo.acciones = s.yami.acciones = 0;
      const visto = await juega(s, [await lanza(s, id)], [], { acciones: [{ segundo: 1, herramienta: 'tecnica_npc', entrada: { npc: 'Yami', id, mejoras: [] }, objetivo: 'Hinoka' }], defensas: [] });
      expect(visto.join(' '), id).toMatch(/empatáis y se anulan/);
    }
    expect([s.yo.vida, s.yami.vida, s.yo.agarradoPor ?? null, s.yami.agarradoPor ?? null]).toEqual([5000, 5000, null, null]);
  });

  it('lo mismo cuando el turno se juega entero de una vez: el narrador puede seguir con Ichi-Ni', async () => {
    const s = await mesa();
    planearPJ(s.c, { reacciones: [], acciones: [await lanza(s, 'TAIJ001R', { con: [{ id: 'TAIJ103E', veces: 2 }, { id: 'TAIJ202E' }] })] });
    const r = await jugarTurnoDelPJ(s.ctx);
    expect(r!.fallos).toEqual([]);
    expect(motivoFueraDelPlan(s.c, 'TAIJ002R')).toBeNull();
    expect(motivoFueraDelPlan(s.c, 'TAIJ001R')).toBeNull();
    expect(motivoFueraDelPlan(s.c, 'KATO001R')).not.toBeNull();
  });

  it('elige a qué rival golpea si hay más de uno', async () => {
    const s = await mesa();
    const otro = structuredClone(s.yami);
    s.c.participantes.push({ ...otro, nombre: 'Kage', pos: { x: 1, y: 0 } });
    s.c.iniciativas!.Kage = 2;
    const o = await opciones(s);
    expect(o.tecnicas.find((t) => t.id === 'TAIJ002R')!.contra).toEqual(['Yami', 'Kage']);
    expect(o.tecnicas.find((t) => t.id === 'KATO001R')!.contra).toBeUndefined();
    expect(lanzarDelPlan(o, { id: 'TAIJ002R', contra: 'Nadie' })).toHaveProperty('motivo');
    await juega(s, [await lanza(s, 'TAIJ002R', { contra: 'Kage' })]);
    expect(s.c.participantes.find((p) => p.nombre === 'Kage')!.vida).toBe(5000 - 75);
    expect(s.yami.vida).toBe(5000);
  });
});

describe('Resistencia en las ventanas', () => {
  /** Yami tiene agarrado a Hinoka desde el turno anterior. */
  const agarrado = async (esp?: string[], FUE = 60) => {
    const s = await mesa(esp);
    s.yo.atributos.FUE = FUE;
    await s.el('TAIJ003R');
    await s.agarra(s.yami, s.yo);
    s.turno();
    return s;
  };

  it('liberarse, con las mejoras de su Resistencia, gasta 1 acción en total', async () => {
    const s = await agarrado([]);
    const o = await opciones(s);
    const suya = o.tecnicas.find((t) => t.id.startsWith('LIBERARSE:'))!;
    expect(suya).toMatchObject({ id: 'LIBERARSE:control_fisico:Yami' });
    expect(suya.mejoras!.length).toBeGreaterThan(0);
    // Lo que pide la app al marcarla.
    expect(await tecnicaConMejoras(s.ficha as never, s.c, rutaDocs, { id: suya.id, mejoras: [2], prestadas: [] })).toMatchObject({ id: suya.id, chakra: suya.mejoras!.find((m) => m.indice === 2)!.chakra });
    const visto = await juega(s, [await lanza(s, suya.id, { mejoras: [2] })]);
    expect(visto.join(' ')).toMatch(/liberas de Yami|liberarte de Yami/);
    expect(s.c.enCurso!.hecho.join(' ')).toMatch(/usa su Resistencia/);
    expect(s.c.enCurso!.fallos).toEqual([]);
    expect(s.yo.acciones).toBe(1);
    // Suelto no sale en la lista.
    expect((await opciones(await mesa())).tecnicas.some((t) => t.id.startsWith('LIBERARSE:'))).toBe(false);
  });

  it('con Ugoki se mueve con torpeza y da golpes, pero no lanza jutsus ni se defiende', async () => {
    const s = await mesa();
    s.yo.atributos.FUE = 70;
    await s.usa('RESI102E');
    s.turno();
    await s.el('TAIJ003R');
    await s.agarra(s.yami, s.yo);
    s.turno();
    expect(s.yo.efectos.some((e) => e.nombre === 'Ugoki')).toBe(true);
    const o = await opciones(s);
    expect(o.tecnicas.find((t) => t.id === 'TAIJ001R')!.motivo).toBeUndefined();
    expect(o.tecnicas.find((t) => t.id === 'KATO001R')!.motivo).toBeTruthy();
    expect(o.tecnicas.some((t) => t.id === 'LIBERARSE:control_fisico:Yami')).toBe(true);
    expect(planearPJ(s.c, { reacciones: [], pasos: [{ segundo: 1, hacia: { x: 1, y: 0 } }] })).toHaveProperty('resumen');
    const visto = await juega(s, [await lanza(s, 'TAIJ001R')]);
    expect(s.yami.vida, visto.join(' ')).toBeLessThan(5000);
  });
});

describe('Leerlo de lo que escribe', () => {
  const vacia = { orden: 1, texto: '', parecidas: [], variante: '', mejoras: [], objetos: [], cantidad: 0, hacia: '' };
  it('las especialidades del golpe, las mejoras de la defensa y el Kawarimi', async () => {
    const s = await mesa();
    await s.el('TAIJ002R', { mejoras: [3, 4] });
    const o = await opciones(s);
    const panel = panelCombate(s.c);
    const texto = contenidoTurno('x', o, panel);
    expect(texto).toMatch(/TAIJ001R.*con: TAIJ103E:n Rensoku Dageki/);
    expect(texto).toMatch(/<defensas>\nesquiva · mejoras: M0/);
    const leido = (defensa: 'esquiva' | 'bloqueo', especialidad: string, con: string[]): TurnoLeido => ({ reacciones: [{ ataque: ataque(s), orden: 1, defensa, mejoras: ['M0', 'M9'], especialidad, tecnica: [] }], acciones: [{ ...vacia, codigo: 'TAIJ001R', con }], mover: 'no', orden_mover: 0 });
    const a = rellenarFormulario(leido('bloqueo', '', ['TAIJ103E:9', 'TAIJ102E', 'XXXX']), o, panel);
    expect(a.reacciones).toMatchObject([{ defensa: 'bloqueo', mejoras: [{ indice: 0 }] }]);
    expect(a.acciones).toMatchObject([{ con: [{ id: 'TAIJ103E', veces: 4 }] }]);
    const b = rellenarFormulario(leido('esquiva', 'DEFE101E', ['TAIJ101E:bloqueo']), o, panel);
    expect(b.reacciones).toEqual([{ ataque: ataque(s), defensa: 'esquiva', especialidad: 'DEFE101E' }]);
    expect(b.acciones).toMatchObject([{ con: [{ id: 'TAIJ101E', defensa: 'bloqueo' }] }]);
  });
});
