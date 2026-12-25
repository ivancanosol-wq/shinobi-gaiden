import { fileURLToPath } from 'node:url';
import { atacaComoGigante, atributosEnCombate, empezarCombate, esOfensiva, registrarTecnica, resolverAtaque, usoDeTecnica, type Atr, type Participante } from '@shinobi/motor';
import { describe, expect, it, vi } from 'vitest';

import { conVariante, lanzada } from './herramientas/sesion.js';
import { tecnicaParaUso } from './uso-tecnica.js';

// Sin críticos: el dado siempre saca 1.
vi.spyOn(Math, 'random').mockReturnValue(0);

const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
// CCK 80: MCCK 4, CCK/2 40. FUE 40: MFUE 2.
const atr: Atr = { FUE: 40, DES: 40, CCK: 80, INT: 60 };

function preparar() {
  const cuerpo = { salud: 20, velocidad: 20, tenketsu: 20, sigilo: 20 };
  const c = empezarCombate({ nombre: 'Sala', atributos: atr, cuerpo }, [{ nombre: 'Ren', atributos: atr, cuerpo }, { nombre: 'Kiba', atributos: atr, cuerpo }]);
  const [s, r, k] = c.participantes as [Participante, Participante, Participante];
  for (const p of c.participantes) {
    p.vida = p.vidaMax = 1000;
    p.chakra = p.chakraMax = 5000;
  }
  const lanza = async (p: Participante, id: string, variante?: string, aliados?: Participante[]) => {
    const t0 = await tecnicaParaUso(rutaDocs, id, true);
    if ('motivo' in t0) throw new Error(t0.motivo);
    const t = conVariante(t0, variante);
    const uso = usoDeTecnica(t, [], 'activar', atributosEnCombate(p));
    if ('motivo' in uso) throw new Error(`${id}: ${uso.motivo}`);
    const l = lanzada(t, uso, atributosEnCombate(p));
    return { l, notas: registrarTecnica(p, l, { combate: c, porTurno: t.datos.coste.porTurno, aliados }) };
  };
  return { c, s, r, k, lanza };
}

describe('Estado Gigante con las técnicas de los docs (23-12-2026)', () => {
  it.each([['AKIM201E', undefined], ['HOZU201E', undefined], ['INUZ103E', 'Sotoro'], ['INUZ103E', 'Santoro'], ['JIKI203E', undefined]])('%s %s lo da al lanzarla', async (id, variante) => {
    const { s, lanza } = preparar();
    await lanza(s, id, variante);
    expect(s.tamano).toBe('gigante');
    expect(s.escudo).toBeGreaterThan(0);
  });

  it('Kyōyū Kankaku: quien no es Gigante se lo pone difícil a uno que sí', async () => {
    const { c, s, r, k, lanza } = preparar();
    k.recursos = { Gordura: { valor: 20, max: 24 } };
    await lanza(s, 'YAMA303E', undefined, [r, k]);
    expect(atacaComoGigante(c, k)).toBe(true);
    expect(atacaComoGigante(c, r)).toBe(false);
  });

  it('la palma del Chō Harite hace el daño del Nikudan Sensha y es Taijutsu', async () => {
    const { c, s, r, lanza } = preparar();
    s.recursos = { Gordura: { valor: 10, max: 24 } };
    await lanza(s, 'AKIM201E');
    const { l } = await lanza(s, 'AKIM002R', 'Nikudan Sensha');
    expect(l).toMatchObject({ nombre: 'Chō Harite', naturaleza: 'Taijutsu' });
    const x = resolverAtaque(c, 'Sala', 'Ren', 'ninguna');
    expect('motivo' in x ? x.motivo : x.daño).toBeGreaterThanOrEqual(80);
    expect(s.escudo).toBe(120);
  });
});

describe('Nikudan Sensha: sus dos partes', () => {
  it('al rodar pega con su número, y el Chō Nikudan Sensha suma la Velocidad', async () => {
    const { c, s, r, lanza } = preparar();
    await lanza(s, 'AKIM002R', 'Nikudan Sensha');
    const x = resolverAtaque(c, 'Sala', 'Ren', 'ninguna');
    expect('motivo' in x ? x.motivo : x.daño).toBe(80);
    expect(r.vida).toBe(920);
    s.especialidades = ['AKIM202E'];
    const { l } = await lanza(s, 'AKIM002R', 'Nikudan Sensha');
    expect(l.efectos.filter((e) => e.tipo === 'de Daño').reduce((n, e) => n + e.valor!, 0)).toBe(100);
  });

  it('en el Baika es Resistencia: no ataca y para un golpe', async () => {
    const { c, s, r, lanza } = preparar();
    s.especialidades = ['AKIM202E'];
    registrarTecnica(r, { id: 'X001R', nombre: 'Golpe', naturaleza: 'Katon', nivel: 1, efectos: [{ valor: 100, tipo: 'de Daño' }] }, { combate: c });
    const { l } = await lanza(s, 'AKIM002R', 'Baika');
    expect(esOfensiva(l)).toBe(false);
    // Declararlo contra el golpe es ponérselo: para 80 de los 100 (armaduras.ts).
    const vida = s.vida;
    resolverAtaque(c, 'Ren', 'Sala', 'choque');
    expect(vida - s.vida).toBe(20);
  });

  it('sin decir la forma, pide cuál', async () => {
    const { s, lanza } = preparar();
    await expect(lanza(s, 'AKIM002R')).rejects.toThrow(/Nikudan Sensha, Baika/);
  });
});
