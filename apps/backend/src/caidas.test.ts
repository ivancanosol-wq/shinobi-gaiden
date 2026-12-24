import { fileURLToPath } from 'node:url';
import { anotarDeclaracion, subidaDe, empezarCombate, prepararEscena, prepararEscenario, registrarTecnica, usoDeTecnica, type Participante } from '@shinobi/motor';
import { describe, expect, it } from 'vitest';

import { lanzada } from './herramientas/sesion.js';
import { tecnicaParaUso } from './uso-tecnica.js';

// Las técnicas que protegen de las caídas, tal como están en los documentos (Ivan, 24-12-2026).
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
const atr = { FUE: 20, DES: 40, CCK: 60, INT: 60 };
const cuerpo = { salud: 60, velocidad: 20, tenketsu: 20, sigilo: 20 };

async function lanza(id: string, mejora?: string) {
  const c = empezarCombate({ nombre: 'Aki', atributos: atr, cuerpo }, [{ nombre: 'Ren', atributos: atr, cuerpo }]);
  const k = c.participantes[0] as Participante;
  k.chakra = k.chakraMax = 5000;
  prepararEscenario(c, { posiciones: [{ nombre: 'Aki', x: 0, y: 0 }, { nombre: 'Ren', x: 0, y: 8 }], elementos: [] });
  const t = await tecnicaParaUso(rutaDocs, id, true);
  if ('motivo' in t) throw new Error(t.motivo);
  const indice = mejora ? t.mejorasRama.findIndex((m) => m.nombre === mejora) : -1;
  if (mejora && indice < 0) throw new Error(`No está ${mejora}: ${t.mejorasRama.map((m) => m.nombre).join(', ')}`);
  const uso = usoDeTecnica(t, indice >= 0 ? [t.mejorasRama[indice]!] : [], 'activar', atr);
  if ('motivo' in uso) throw new Error(uso.motivo);
  registrarTecnica(k, lanzada(t, uso, atr), { combate: c, porTurno: t.datos.coste.porTurno });
  anotarDeclaracion(c, k);
  return k;
}

describe('Técnicas que protegen de las caídas', () => {
  it('Shichishou: el triple de su salto; con Aterrizaje de acero, además la mitad del resto', async () => {
    expect((await lanza('INGT003R')).aterriza).toEqual({ por: 'Shichishou', metros: 15, recoloca: { esquiva: 0 } });
    expect((await lanza('INGT003R', 'Aterrizaje de acero')).aterriza).toMatchObject({ metros: 15, mitad: true });
  });
  it('los extras del gato y Corriente ascendente se leen de los documentos', async () => {
    expect((await lanza('INGT003R', 'Pisada silenciosa')).aterriza).toMatchObject({ sigilo: 2 });
    expect((await lanza('INGT003R', 'Giro en el aire')).aterriza).toMatchObject({ recoloca: { esquiva: 2 } });
    const aves = await lanza('INAV002R', 'Corriente ascendente');
    expect(subidaDe(aves, aves.ultima!)).toEqual({ alto: 15, sinEmpuje: true });
  });
  it('los Ryotenbin flotan un poco', () => {
    const c = empezarCombate({ nombre: 'Aki', atributos: atr, cuerpo }, [{ nombre: 'Ren', atributos: atr, cuerpo }]);
    prepararEscena(c.participantes[0]!, [{ id: 'RYOT101B', efectos: [] }]);
    expect(c.participantes[0]!.flota).toBe(true);
  });
});
