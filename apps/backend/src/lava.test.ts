import { fileURLToPath } from 'node:url';
import { anotarDeclaracion, empezarCombate, finDeTurno, prepararEscena, prepararEscenario, registrarTecnica, resolverAtaque, usoDeTecnica, type Participante } from '@shinobi/motor';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { lanzada } from './herramientas/sesion.js';
import { tecnicaParaUso } from './uso-tecnica.js';

// La lava que dejan las técnicas Kazan, tal como están en los documentos (Ivan, 24-12-2026).
const azar = vi.spyOn(Math, 'random');
beforeEach(() => void azar.mockReturnValue(0)); // sin críticos
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
const atr = { FUE: 20, DES: 40, CCK: 60, INT: 60 }; // MCCK 3
const cuerpo = { salud: 60, velocidad: 20, tenketsu: 20, sigilo: 20 };

function preparar() {
  const c = empezarCombate({ nombre: 'Roshi', atributos: atr, cuerpo }, [{ nombre: 'Ren', atributos: atr, cuerpo }]);
  for (const p of c.participantes) {
    p.vida = p.vidaMax = 5000;
    p.chakra = p.chakraMax = 5000;
  }
  const [k, r] = c.participantes as [Participante, Participante];
  prepararEscena(k, [{ id: 'KAZA101B', efectos: [] }]);
  prepararEscenario(c, { posiciones: [{ nombre: 'Roshi', x: 0, y: 0 }, { nombre: 'Ren', x: 0, y: 8 }], elementos: [] });
  const lanza = async (id: string, p = k) => {
    const t = await tecnicaParaUso(rutaDocs, id, true);
    if ('motivo' in t) throw new Error(t.motivo);
    const uso = usoDeTecnica(t, [], 'activar', atr);
    if ('motivo' in uso) throw new Error(uso.motivo);
    const l = lanzada(t, uso, atr);
    const notas = registrarTecnica(p, l, { combate: c, porTurno: t.datos.coste.porTurno });
    anotarDeclaracion(c, p);
    return { l, notas: notas.join(' ') };
  };
  return { c, k, r, lanza };
}

describe('La lava de los Kazan', () => {
  it.each([
    ['KAZA301E', 3, 3],
    ['KAZA302E', 2, 3],
    ['KAZA203E', 1, 1],
  ])('%s deja lava de %i m de radio, %i turno(s)', async (id, radio, turnos) => {
    const { c, lanza } = preparar();
    await lanza(id);
    expect(resolverAtaque(c, 'Roshi', 'Ren', 'ninguna')).toHaveProperty('resumen', expect.stringMatching(/Queda lava/));
    expect(c.zonas).toMatchObject([{ lava: true, turnos, sitios: [{ radio }] }]);
  });

  it('el Shakuryūhōgan funde también el suelo hasta donde estalla', async () => {
    const { c, lanza } = preparar();
    await lanza('KAZA003R');
    resolverAtaque(c, 'Roshi', 'Ren', 'ninguna');
    expect(c.zonas![0]!.sitios!.length).toBeGreaterThan(4);
    expect(c.zonas![0]!.sitios!.filter((s) => s.radio === 1)).toHaveLength(1);
  });

  it('las que solo llevan lava en el proyectil no la dejan en el suelo', async () => {
    const { c, lanza } = preparar();
    await lanza('KAZA002R');
    resolverAtaque(c, 'Roshi', 'Ren', 'ninguna');
    expect(c.zonas ?? []).toEqual([]);
  });

  it('con la armadura del Shakugaikōken se está dentro sin quemarse', async () => {
    const { c, k, lanza } = preparar();
    c.mapa!.elementos.push({ nombre: 'Charca', tipo: 'lava', x: 0, y: 0, radio: 2 });
    await lanza('KAZA303E');
    c.pendientes = [];
    finDeTurno(c);
    expect(k.vida).toBe(5000);
    k.mantenidas = [];
    finDeTurno(c);
    expect(k.vida).toBe(4500);
  });

  it('Gomudama es una cúpula de goma de 1 m', async () => {
    const { c, lanza } = preparar();
    await lanza('KAZA103E');
    expect(c.mapa!.elementos).toContainEqual(expect.objectContaining({ tipo: 'cupula', aspecto: 'goma', radio: 1 }));
  });

  it.each(['YUKI003R', 'YUKI001R', 'YUKI302E'])('el hielo de %s en la lava levanta un turno de niebla', async (id) => {
    const { c, r, lanza } = preparar();
    c.mapa!.elementos.push({ nombre: 'Lago de lava', tipo: 'lava', x: 0, y: 4, radio: 5 });
    r.pos = { x: 0, y: 1.5 };
    await lanza(id, r);
    if (c.pendientes?.length) resolverAtaque(c, 'Ren', 'Roshi', 'ninguna');
    expect(finDeTurno(c).join(' ')).toMatch(/hielo y la lava levantan niebla/);
    expect(c.nubes).toContainEqual(expect.objectContaining({ tipo: 'niebla', turnos: 1, radio: 5 }));
  });
});
