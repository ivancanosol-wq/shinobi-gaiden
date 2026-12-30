import { fileURLToPath } from 'node:url';
import {
  atributosEnCombate, desactivarTecnica, empezarCombate, finDeTurno, motivoNoSeMueve, prepararEscenario, registrarTecnica, resolverAtaque, usoDeTecnica,
  type Participante, type TecnicaLanzada,
} from '@shinobi/motor';
import { describe, expect, it, vi } from 'vitest';

import { conVariante, lanzada } from './herramientas/sesion.js';
import { tecnicaParaUso } from './uso-tecnica.js';

// Armadura, Armadura destructible y Daño aumentado como efectos generales (Ivan, 30-12-2026; normas 14.5 y 14.10).
vi.spyOn(Math, 'random').mockReturnValue(0); // sin críticos

const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
// CCK 80: MCCK 4, CCK/2 40.
const atributos = { FUE: 40, DES: 40, CCK: 80, INT: 60 };
const cuerpo = { salud: 20, velocidad: 20, tenketsu: 20, sigilo: 20 };

function preparar() {
  const c = empezarCombate({ nombre: 'Sala', atributos, cuerpo }, [{ nombre: 'Ren', atributos, cuerpo }]);
  prepararEscenario(c, { posiciones: [{ nombre: 'Sala', x: 0, y: 0 }, { nombre: 'Ren', x: 0, y: 1.5 }], elementos: [] });
  const [s, r] = c.participantes as [Participante, Participante];
  for (const p of [s, r]) p.vida = p.vidaMax = p.chakra = p.chakraMax = 1000;
  s.mira = { x: 0, y: 1 };
  const lanza = async (p: Participante, id: string, variante?: string) => {
    const t0 = await tecnicaParaUso(rutaDocs, id, true);
    if ('motivo' in t0) throw new Error(t0.motivo);
    const t = conVariante(t0, variante);
    const uso = usoDeTecnica(t, [], 'activar', atributosEnCombate(p));
    if ('motivo' in uso) throw new Error(`${id}: ${uso.motivo}`);
    registrarTecnica(p, lanzada(t, uso, atributosEnCombate(p)), { combate: c, porTurno: t.datos.coste.porTurno });
  };
  /** Un golpe de Ren a Sala: lo que le quita y lo que le deja. */
  const golpe = (valor: number, mas: Partial<TecnicaLanzada> = {}) => {
    const antes = s.vida;
    registrarTecnica(r, { id: 'XGOLPE', nombre: 'Golpe', naturaleza: 'Ninjutsu', nivel: 1, efectos: [{ valor, tipo: 'de Daño' }, { valor: 3, tipo: 'de Sangrado' }], ...mas }, { combate: c });
    const x = resolverAtaque(c, 'Ren', 'Sala', 'ninguna');
    if ('motivo' in x) throw new Error(x.motivo);
    return { quita: antes - s.vida, efectos: x.efectos.length, manta: x.manta ?? '' };
  };
  const llega = (id: string) => {
    const x = resolverAtaque(c, 'Ren', 'Sala', 'ninguna');
    if ('motivo' in x) throw new Error(`${id}: ${x.motivo}`);
  };
  return { c, s, r, lanza, golpe, llega };
}
const aumentado = (p: Participante) => p.efectos.filter((e) => e.nombre === 'Daño aumentado').map((e) => e.valor);

describe('Armaduras', () => {
  it('la que resta: si para todo el golpe no entran efectos; si pasa algo, sí', async () => {
    const { lanza, golpe, s } = preparar();
    await lanza(s, 'INTO301E'); // Kame Koukaku: [MCCKx2] de frente
    expect(golpe(8)).toMatchObject({ quita: 0, efectos: 0 });
    expect(golpe(9)).toMatchObject({ quita: 1, efectos: 1 });
  });

  it('de dos que restan solo cuenta la mayor', async () => {
    const { lanza, golpe, s } = preparar();
    await lanza(s, 'INTO301E'); // 8
    await lanza(s, 'RAKA101B', 'Armadura 5'); // 30
    expect(golpe(100).quita).toBe(70);
  });

  it('primero la destructible y después la que resta', async () => {
    const { lanza, golpe, s } = preparar();
    await lanza(s, 'INTO301E');
    await lanza(s, 'MAKI103E'); // 40 de Resistencia
    const g = golpe(45);
    expect(g).toMatchObject({ quita: 0, efectos: 0 });
    expect(g.manta).toMatch(/para 40 de daño y se rompe.*resta 5/);
    expect(golpe(25).quita).toBe(17);
  });

  it('las destructibles se suman, también con el Escudo', async () => {
    const { lanza, golpe, s } = preparar();
    await lanza(s, 'MAKI103E');
    await lanza(s, 'SPBA003R');
    const total = s.armaduras!.reduce((n, x) => n + x.valor, 0);
    expect(s.armaduras).toHaveLength(2);
    s.escudo = 10;
    expect(golpe(total + 10)).toMatchObject({ quita: 0, efectos: 0 });
    expect([s.armaduras, s.escudo]).toEqual([undefined, 0]);
    expect(golpe(5)).toMatchObject({ quita: 5, efectos: 1 });
  });

  it('Nenkin No Yoroi, Nuru Shita Yoroi y Shirukumyūto se quedan puestas de un turno a otro', async () => {
    for (const id of ['KIDO202E', 'SPBA003R', 'INAR301E']) {
      const { c, lanza, golpe, s } = preparar();
      await lanza(s, id);
      const entera = s.armaduras![0]!.valor;
      finDeTurno(c);
      finDeTurno(c);
      expect(golpe(1).quita, id).toBe(0);
      expect(s.armaduras![0]!.valor, id).toBe(entera - 1);
    }
  });

  it('con Nenkin No Yoroi no se mueve hasta quitársela', async () => {
    const { lanza, golpe, s } = preparar();
    await lanza(s, 'KIDO202E');
    expect(motivoNoSeMueve(s)).toMatch(/bloque duro/);
    expect(desactivarTecnica(s, 'KIDO202E')).toBe(true);
    expect(motivoNoSeMueve(s)).toBeNull();
    expect(golpe(10).quita).toBe(10);
  });

  it('Tela Blindada: ni armas convencionales ni, hasta romperse, Taijutsu; lo demás pasa', async () => {
    const { lanza, golpe, s } = preparar();
    await lanza(s, 'HIGA002R');
    expect(golpe(30, { naturaleza: 'Bukijutsu', arma: 'empuñada' })).toMatchObject({ quita: 0, efectos: 0 });
    expect(golpe(30).quita).toBe(30);
    expect(golpe(30, { naturaleza: 'Taijutsu' }).quita).toBe(0);
    expect(golpe(30, { naturaleza: 'Taijutsu' }).quita).toBe(20);
  });
});

describe('Daño aumentado', () => {
  it('Bakuonpa y Kami No Ame dejan un [MCCKx3] % y se suman', async () => {
    const { lanza, golpe, llega, s, r } = preparar();
    await lanza(r, 'HIGA302E');
    llega('HIGA302E');
    expect(aumentado(s)).toEqual([12]);
    expect(golpe(100)).toMatchObject({ quita: 112 });
    await lanza(r, 'SUZU101E');
    llega('SUZU101E');
    expect(aumentado(s)).toEqual([12, 12]);
  });

  it('un 12 % y un 20 % son un 32 %: 80 quitan 105', () => {
    const { golpe, s } = preparar();
    for (const valor of [12, 20]) s.efectos.push({ nombre: 'Daño aumentado', valor, nivel: null, turnos: 3 });
    expect(golpe(80)).toMatchObject({ quita: 105, manta: expect.stringContaining('32 %') });
  });

  it('Ryōshi No Rakuin: la marca no cuenta para la flecha que la deja', async () => {
    const { lanza, golpe, s, r } = preparar();
    await lanza(r, 'YOIC202E');
    expect(golpe(100, { id: 'YOIC001R' }).quita).toBe(100);
    expect(aumentado(s)).toEqual([12]);
    expect(golpe(100, { id: 'YOIC001R' }).quita).toBe(100);
    expect(golpe(100).quita).toBe(112);
  });

  it('aumenta antes de que la armadura pare', async () => {
    const { lanza, golpe, s } = preparar();
    s.efectos.push({ nombre: 'Daño aumentado', valor: 50, nivel: null, turnos: 3 });
    await lanza(s, 'MAKI103E');
    expect(golpe(40).quita).toBe(20); // 40 → 60, y para 40
  });
});
