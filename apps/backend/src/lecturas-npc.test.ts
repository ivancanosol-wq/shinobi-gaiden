import { fileURLToPath } from 'node:url';
import { EFECTO_NPC, maximoDeLaTecnica, empezarCombate, registrarTecnica, resolverAtaque, atributosEnCombate, usoDeTecnica, variantesDe, type Atr, type Participante, type TecnicaLanzada } from '@shinobi/motor';
import { describe, expect, it, vi } from 'vitest';

import { tecnicasSoloNPC } from './documentos.js';
import { conVariante } from './herramientas/sesion.js';
import { tecnicaParaUso } from './uso-tecnica.js';

// Sin críticos: el dado siempre saca 1.
vi.spyOn(Math, 'random').mockReturnValue(0);

const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
// CCK 80: MCCK 4, CCK/2 40. FUE 40: MFUE 2. INT 60: MINT 3.
const atr: Atr = { FUE: 40, DES: 40, CCK: 80, INT: 60 };

async function usar(id: string, variante?: string, mejoras: number[] = []): Promise<TecnicaLanzada & { chakra: number; porTurno: number | null }> {
  const t0 = await tecnicaParaUso(rutaDocs, id, true);
  if ('motivo' in t0) throw new Error(t0.motivo);
  const t = conVariante(t0, variante);
  const uso = usoDeTecnica(t, mejoras.map((i) => t.mejorasRama[i]!), 'activar', atr);
  if ('motivo' in uso) throw new Error(uso.motivo);
  return { id, nombre: t.tecnica.nombre, naturaleza: t.datos.naturaleza, nivel: uso.nivel, efectos: uso.efectos, chakra: uso.chakra, porTurno: t.datos.coste.porTurno, ...(t.elemento ? { elemento: t.elemento } : {}) };
}
const de = (t: TecnicaLanzada, tipo: string) => t.efectos.find((e) => e.tipo === tipo)?.valor;

function combate() {
  const cuerpo = { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
  const c = empezarCombate({ nombre: 'Sala', atributos: atr, cuerpo }, [{ nombre: 'Ren', atributos: atr, cuerpo }]);
  const [s, r] = c.participantes as [Participante, Participante];
  for (const p of [s, r]) {
    p.vida = p.vidaMax = 1000;
    p.chakra = p.chakraMax = 5000;
  }
  const lanza = (p: Participante, t: TecnicaLanzada & { porTurno?: number | null }) => registrarTecnica(p, t, { combate: c, porTurno: t.porTurno ?? null });
  const golpe = (naturaleza: string, valor = 50): TecnicaLanzada => ({ id: 'X001R', nombre: 'X', naturaleza, nivel: 0, efectos: [{ valor, tipo: 'de Daño' }] });
  return { c, s, r, lanza, golpe };
}

describe('técnicas de NPC con los patrones del motor (22-12-2026)', () => {
  it('cada lectura es de una técnica que existe y el motor entiende todos sus números', async () => {
    const todas = await tecnicasSoloNPC(rutaDocs);
    for (const id of Object.keys(EFECTO_NPC)) {
      expect(todas.has(id), id).toBe(true);
      for (const v of variantesDe(EFECTO_NPC[id]!).length ? variantesDe(EFECTO_NPC[id]!) : [undefined])
        for (const e of (await usar(id, v ?? (id === 'SHII103E' ? 'KATO101E' : undefined))).efectos) expect(e.valor !== null || /^Inmovilización de 3 segundos$/.test(e.tipo), `${id}: ${e.tipo}`).toBe(true);
    }
  });

  it('Empuje, Rango y resistencia ignorada', async () => {
    expect(de(await usar('TENB101E'), 'de Empuje')).toBe(10);
    expect(de(await usar('TENR002R'), 'de Empuje')).toBe(20);
    expect(de(await usar('HYOT003R'), 'de Rango')).toBe(15);
    expect(de(await usar('RAKA003R'), 'de Daño a defensas')).toBe(2);
  });

  it('cada forma, con su coste y su efecto', async () => {
    const casos: [string, string, number, string, number][] = [
      ['RAKA302E', 'impacto directo', 75, 'de Daño', 120],
      ['RAKA302E', 'distancia', 60, 'de Daño', 40],
      ['RAKA302E', 'patada', 85, 'de Lesión', 160],
      ['RAKA302E', 'cuchilla de chakra', 70, 'de Rango', 30],
      ['KUJA001R', 'Normal', 25, 'de Daño', 40],
      ['KUJA001R', 'Más poder', 35, 'de Daño', 80],
      ['KUJA101E', 'Zan', 45, 'de Sangrado', 4],
      ['KUJA002R', 'Poder 2', 25, 'de Resistencia', 44],
      ['HYOT203E', 'Nivel 5', 80, 'de Resistencia', 160],
      ['SUZU102E', 'Nakigoe', 45, 'de Daño', 80],
      ['SUZU103E', 'Tori Sanjo', 80, 'de Daño', 160],
      ['HYOT301E', 'Soryuu', 70, 'de Rango', 0],
    ];
    for (const [id, v, coste, tipo, valor] of casos) {
      const t = await usar(id, v);
      expect(t.chakra, `${id} ${v}`).toBe(coste);
      if (valor) expect(de(t, tipo), `${id} ${v}`).toBe(valor);
    }
    // El Kujaku es Chakra cambiado uno por uno.
    expect(await usar('KUJA302E')).toMatchObject({ chakra: 65, porTurno: 50 });
  });

  it('transformaciones: suben el cuerpo y los atributos mientras se mantienen', async () => {
    const { s, lanza } = combate();
    lanza(s, await usar('TENB203E'));
    expect(s.cuerpoActual).toEqual({ salud: 25, velocidad: 25, tenketsu: 25, sigilo: 25 });
    const otro = combate();
    otro.lanza(otro.s, await usar('NAGA303E'));
    expect(atributosEnCombate(otro.s)).toMatchObject({ INT: 80, CCK: 90 });
    expect(otro.s.cuerpoActual.sigilo).toBe(30);
  });

  it('Senninka Completo y Shachihoko restan a cada golpe que reciben', async () => {
    for (const id of ['TENB203E', 'IZUN203E']) {
      const { c, s, r, lanza, golpe } = combate();
      lanza(r, await usar(id));
      lanza(s, golpe('Taijutsu'));
      resolverAtaque(c, 'Sala', 'Ren', 'ninguna');
      expect(r.vida, id).toBe(1000 - 46);
    }
  });

  it('los bonos van solo a las técnicas que dice el texto, con sus mejoras', async () => {
    const suma = async (id: string, naturaleza: string, mejoras: number[] = [], extra: Partial<TecnicaLanzada> = {}) => {
      const { s, lanza, golpe } = combate();
      lanza(s, await usar(id, undefined, mejoras));
      const g = { ...golpe(naturaleza), ...extra };
      lanza(s, g);
      return g.efectos.filter((e) => e.tipo === 'de Daño').reduce((n, e) => n + e.valor!, 0) - 50;
    };
    expect(await suma('IZUN001R', 'Taijutsu')).toBe(2);
    expect(await suma('IZUN001R', 'Taijutsu', [0])).toBe(4);
    expect(await suma('IZUN001R', 'Yang')).toBe(0);
    expect(await suma('IZUN202E', 'Genjutsu')).toBe(3);
    expect(await suma('IZUN202E', 'Taijutsu')).toBe(0);
    expect(await suma('IZUN203E', 'Yang')).toBe(4);
    expect(await suma('HIGA101B', 'Bukijutsu')).toBe(8);
    expect(await suma('HYOT302E', 'Ninjutsu', [], { elemento: 'Hyōton' })).toBe(8);
    expect(await suma('KUJA101B', 'Ninjutsu', [], { id: 'KUJA203E' })).toBe(5);
    expect(await suma('KUJA101B', 'Ninjutsu')).toBe(0);
  });

  it('Hebikimo: 2 serpientes, 4 desde el nivel 3', () => {
    expect(maximoDeLaTecnica('NAGA201E', 2)).toBe(2);
    expect(maximoDeLaTecnica('NAGA201E', 3)).toBe(4);
  });

  it('Bāku Auto: dos ofensivas de cada aliado', async () => {
    const { s, lanza, golpe } = combate();
    lanza(s, await usar('SUZU002R'));
    const daños = [1, 2, 3].map(() => {
      const g = golpe('Yang');
      lanza(s, g);
      return g.efectos.reduce((n, e) => n + (e.valor ?? 0), 0);
    });
    expect(daños).toEqual([54, 54, 50]);
  });
});
