import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CON_SELLOS,
  CON_SELLOS_SEGUN,
  CUBREN_LAS_MANOS,
  INVOCAR,
  amputacionesDe,
  aplicarAmputaciones,
  aplicarSecuelas,
  atributosEnCombate,
  curarSecuelas,
  desactivarTecnica,
  empezarCombate,
  finDeTurno,
  motivoDeclaradas,
  motivoSellos,
  regenerarChakra,
  registrarTecnica,
  resolverAtaque,
  secuelasDelCombate,
  textoAmputaciones,
  textoSecuelas,
  usoDeTecnica,
  type Participante,
} from '@shinobi/motor';

import { conVariante, lanzada } from './herramientas/sesion.js';
import { tecnicaParaUso } from './uso-tecnica.js';

// Los sellos piden las dos manos, y los brazos y piernas que se pierden (Ivan, 25-12-2026).
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
beforeEach(() => void vi.spyOn(Math, 'random').mockReturnValue(0.45));

function preparar() {
  const atributos = { FUE: 40, DES: 40, CCK: 80, INT: 60 };
  const cuerpo = { salud: 20, velocidad: 20, tenketsu: 20, sigilo: 20 };
  const c = empezarCombate({ nombre: 'Sala', atributos, cuerpo }, [{ nombre: 'Ren', atributos, cuerpo }]);
  const [s, r] = c.participantes as [Participante, Participante];
  for (const p of [s, r]) Object.assign(p, { vida: 5000, vidaMax: 5000, chakra: 5000, chakraMax: 5000 });
  const lanza = async (p: Participante, id: string, o: { variante?: string; con?: string[]; mejoras?: number } = {}) => {
    const t0 = await tecnicaParaUso(rutaDocs, id, true);
    if ('motivo' in t0) throw new Error(t0.motivo);
    const t = conVariante(t0, o.variante, p.especialidades);
    const uso = usoDeTecnica(t, t.mejorasRama.slice(0, o.mejoras ?? 0), 'activar', atributosEnCombate(p));
    if ('motivo' in uso) throw new Error(uso.motivo);
    p.cooldowns = {};
    return registrarTecnica(p, lanzada(t, uso, atributosEnCombate(p)), { combate: c, porTurno: t.datos.coste.porTurno, con: o.con }).join(' ');
  };
  const da = (a: Participante, o: Participante, defensa: 'ninguna' | 'bloqueo' = 'ninguna') => {
    const x = resolverAtaque(c, a.nombre, o.nombre, defensa);
    if ('motivo' in x) throw new Error(x.motivo);
    return x;
  };
  return { c, s, r, lanza, da };
}
const de = (p: Participante, nombre: string) => p.efectos.filter((e) => e.nombre === nombre);
const manco = (p: Participante, n = 1) => p.efectos.push({ nombre: 'Brazo incapacitado', valor: n, nivel: null, turnos: null });
const puede = (p: Participante, id: string, variante?: string, con?: string[], turno?: number) => motivoSellos(p, { id, naturaleza: 'Ninjutsu', variante }, con, turno);
const mantiene = (p: Participante, id: string, forma?: string) => (p.mantenidas = [{ id, nombre: id, porTurno: 0, forma }]);

describe('las dos manos', () => {
  it('las técnicas con sellos lo dicen en su texto', () => {
    const lineas = readdirSync(rutaDocs).filter((f) => /^(clan|elemento|tecnicas)-/.test(f)).flatMap((f) => readFileSync(`${rutaDocs}/${f}`, 'utf8').split('\n'));
    for (const id of [...CON_SELLOS, ...Object.keys(CON_SELLOS_SEGUN), ...Object.keys(CUBREN_LAS_MANOS)].filter((x) => x !== INVOCAR)) {
      const i = lineas.findIndex((l) => l.startsWith('- **') && new RegExp(`· ${id}\\b`).test(l));
      expect(i, id).toBeGreaterThan(-1);
      const fin = lineas.findIndex((l, k) => k > i && /^(- \*\*|#)/.test(l));
      expect(lineas.slice(i, fin).join(' '), id).toMatch(/sellos?\b|junta las manos/i);
    }
  });

  it('con un brazo inutilizado, ni los de elemento ni los que dicen que llevan sellos', () => {
    const { s } = preparar();
    for (const id of ['KATO001R', 'SHOK001R', INVOCAR]) expect(puede(s, id)).toBeNull();
    manco(s);
    for (const id of ['KATO001R', 'SHOK001R', 'GENBUN', INVOCAR]) expect(puede(s, id)).toMatch(/un brazo inutilizado/);
    for (const id of ['TAIJ001R', 'HOSH001R', 'UCHI101B', 'ARAS302E']) expect(puede(s, id)).toBeNull();
    expect(puede(s, 'SPGT301E', 'Kedama')).toMatch(/dos manos/);
    expect(puede(s, 'SPGT301E', 'Hikaku')).toBeNull();
  });

  it('las que su texto deja hacer sin sellos', () => {
    const { s } = preparar();
    manco(s);
    s.especialidades = ['RAIT301E'];
    expect(puede(s, 'RAIT003R')).toBeNull();
    expect(puede(s, 'RAIT002R')).toMatch(/dos manos/);
    expect(puede(s, 'FUUT001R', undefined, ['FUUT201E'])).toBeNull();
    mantiene(s, 'IBUR001R');
    expect(puede(s, 'IBUR002R')).toBeNull();
    mantiene(s, 'MIRO003R');
    expect(puede(s, 'MIRO001R')).toBeNull();
    // Shunshin No Kōri: «con una sola mano».
    s.especialidades = ['YUKI201E'];
    expect(puede(s, 'YUKI001R')).toBeNull();
    manco(s);
    expect(puede(s, 'YUKI001R')).toMatch(/los dos brazos/);
  });

  it('las garras, guadañas y aguijones ocupan las manos mientras duran', async () => {
    const { c, s, lanza } = preparar();
    for (const id of ['KONJ001R', 'KONJ103E', 'INTO002R', 'INLO201E']) {
      mantiene(s, id);
      expect(puede(s, 'KATO001R'), id).toMatch(/manos ocupadas/);
    }
    mantiene(s, 'SPGT301E', 'Hikaku');
    expect(puede(s, 'KATO001R')).toMatch(/manos ocupadas/);
    s.mantenidas = [];
    expect(puede(s, 'KATO001R')).toBeNull();
    await lanza(s, 'KONJ001R');
    expect(puede(s, 'KATO001R')).toMatch(/manos ocupadas/);
    s.mantenidas = [];
    s.armasCreadas = { KAMI102E: c.turno + 1 };
    expect(puede(s, 'KAMI103E', undefined, [], c.turno)).toMatch(/Yochu/);
    expect(puede(s, 'KAMI103E', undefined, [], c.turno + 2)).toBeNull();
  });
});

describe('Dōka', () => {
  it('Supotto Denki con Gomu deja los dos brazos incapaces 2 turnos', async () => {
    const { c, s, r, lanza, da } = preparar();
    await lanza(r, 'DOKA101B', { variante: 'Gomu' });
    await lanza(r, 'DOKA201E');
    da(r, s);
    expect(puede(s, 'KATO001R')).toMatch(/los dos brazos/);
    finDeTurno(c);
    finDeTurno(c);
    expect(de(s, 'Brazo incapacitado')).toHaveLength(1);
    finDeTurno(c);
    expect(de(s, 'Brazo incapacitado')).toEqual([]);
  });

  it('Kouseitani Soeki con Tetsu, en la extremidad que elija; con otro material, ninguna', async () => {
    const { s, r, lanza, da } = preparar();
    await lanza(r, 'DOKA101B', { variante: 'Tetsu' });
    await lanza(r, 'DOKA102E', { variante: 'Pierna' });
    da(r, s);
    expect([de(s, 'Pierna incapacitada').length, de(s, 'Brazo incapacitado').length]).toEqual([1, 0]);
    await lanza(r, 'DOKA102E');
    da(r, s);
    expect(de(s, 'Brazo incapacitado')).toHaveLength(1);
    const x = preparar();
    await x.lanza(x.r, 'DOKA101B', { variante: 'Kongou' });
    await x.lanza(x.r, 'DOKA102E');
    x.da(x.r, x.s);
    expect(de(x.s, 'Brazo incapacitado')).toEqual([]);
  });
});

describe('Mimesis', () => {
  const chorro = (p: Participante, empuje: number, con: string[]) => {
    const t = { id: 'SUIT002R', nombre: 'Kaihō Suishō', naturaleza: 'Suiton', nivel: 2, efectos: [{ valor: 40, tipo: 'de Daño' }, { valor: empuje, tipo: 'de Empuje' }, { valor: 10, tipo: 'de Mareo' }] };
    return registrarTecnica(p, t, { con }).join(' ');
  };

  it('con 30 de Lesión amputa para siempre; ni el hospital lo cura', () => {
    const { s, r, da } = preparar();
    s.especialidades = ['TERU302E'];
    expect(motivoDeclaradas(s, { id: 'KATO001R', naturaleza: 'Katon' }, ['TERU302E'])).toMatch(/no se puede usar/);
    // 26 de empuje + [MCCKx1] = 30.
    expect(chorro(s, 26, ['TERU302E'])).toMatch(/30 de Lesión extrema/);
    da(s, r);
    expect(de(r, 'Brazo incapacitado')).toMatchObject([{ amputado: true, definitivo: true, turnos: null }]);
    expect(de(r, 'Lesión')).toMatchObject([{ nivel: 'crítico' }]);
    expect(de(r, 'Sangrado')).toMatchObject([{ nivel: 'crítico' }]);
    expect(de(r, 'Mareo')).toEqual([]);
    expect(motivoDeclaradas(s, { id: 'SUIT002R', naturaleza: 'Suiton' }, ['TERU302E'])).toMatch(/necesita 3 fuentes de agua.*le quedan 0 de 4/);
    const quedan = curarSecuelas(secuelasDelCombate(r)!, 'crítico').quedan!;
    expect(textoSecuelas(quedan)).toBe('un brazo amputado para siempre');
    // En otra misión: de la ficha, y sin contarlo dos veces si también venía de la misión.
    const y = preparar().s;
    aplicarSecuelas(y, quedan);
    aplicarAmputaciones(y, amputacionesDe(r));
    expect(amputacionesDe(y)).toEqual({ brazos: 1 });
    expect(textoAmputaciones(amputacionesDe(y))).toBe('Le falta un brazo');
  });

  it('mantenido gasta 1 fuente más por turno, se corta al acabarse y al terminar pierde las que queden', () => {
    for (const deja of [true, false]) {
      const { c, s } = preparar();
      s.especialidades = ['TERU302E'];
      const t = { id: 'SUIT001R', nombre: 'Suikōsen', naturaleza: 'Suiton', nivel: 1, efectos: [{ valor: 40, tipo: 'de Daño' }, { valor: 40, tipo: 'de Empuje' }] };
      expect(registrarTecnica(s, t, { con: ['TERU302E'], porTurno: 35 }).join(' ')).toMatch(/le quedan 1/);
      const f = s.recursos!['Fuentes de agua']!;
      expect(() => regenerarChakra(s, { fuente: true })).toThrow(/sigue con Mimesis/);
      if (deja) {
        desactivarTecnica(s, 'SUIT001R');
        expect(finDeTurno(c).join(' ')).toMatch(/se queda sin fuentes/);
      } else {
        expect(finDeTurno(c).join(' ')).toMatch(/gasta 1 fuente de agua más/);
        expect(f.valor).toBe(0);
        expect(finDeTurno(c).join(' ')).toMatch(/no tiene más fuentes de agua: Suikōsen se corta/);
      }
      expect([f.valor, s.mantenidas.length, s.mimesis]).toEqual([0, 0, undefined]);
    }
  });

  it('si no llega a 30, sale normal y no se gasta; se puede elegir la pierna', () => {
    const { s, r, da } = preparar();
    s.especialidades = ['TERU302E'];
    expect(chorro(s, 25, ['TERU302E'])).toMatch(/solo suma 29/);
    da(s, r);
    expect(amputacionesDe(r)).toBeNull();
    expect(motivoDeclaradas(s, { id: 'SUIT002R', naturaleza: 'Suiton' }, ['TERU302E'])).toBeNull();
    chorro(s, 40, ['TERU302E:pierna']);
    da(s, r);
    expect(amputacionesDe(r)).toEqual({ piernas: 1 });
  });
});
