import { describe, expect, it } from 'vitest';
import { TurnosEnCurso } from './turnos.js';

const leer = (e: unknown) => (e instanceof Error ? { codigo: 400, motivo: e.message } : null);
const ocupado = () => new Error('ocupado');
const tras = <T>(ms: number, v: T) => new Promise<T>((r) => setTimeout(() => r(v), ms));

describe('turnos que siguen aunque se corte la conexión (petición de Ivan, 13-12-2026)', () => {
  it('si el narrador acaba a tiempo, se contesta con lo suyo', async () => {
    const t = new TurnosEnCurso(leer);
    expect(await t.lanzar('p:SESION', 'a', 'Hola', () => tras(5, ['ok']), 100, ocupado)).toEqual({ listo: true, valor: ['ok'] });
    expect(t.estado('p:SESION')).toEqual({ estado: 'terminado', id: 'a' });
  });

  it('si tarda, contesta pendiente y el turno sigue hasta acabar', async () => {
    const t = new TurnosEnCurso(leer);
    expect(await t.lanzar('p:SESION', 'a', 'Hola', () => tras(40, 1), 5, ocupado)).toEqual({ listo: false });
    expect(t.estado('p:SESION')).toEqual({ estado: 'en_curso', id: 'a', contenido: 'Hola' });
    await tras(60, 0);
    expect(t.estado('p:SESION')).toEqual({ estado: 'terminado', id: 'a' });
  });

  it('un reenvío con el mismo id no lanza otro turno; con otro id, ocupado', async () => {
    const t = new TurnosEnCurso(leer);
    let veces = 0;
    const crear = () => {
      veces++;
      return tras(40, 1);
    };
    await t.lanzar('p:SESION', 'a', 'Hola', crear, 5, ocupado);
    expect(await t.lanzar('p:SESION', 'a', 'Hola', crear, 5, ocupado)).toEqual({ listo: false });
    await expect(t.lanzar('p:SESION', 'b', 'Otra', crear, 5, ocupado)).rejects.toThrow('ocupado');
    await tras(60, 0);
    // Ya acabado: el reenvío con el mismo id tampoco repite el turno.
    expect(await t.lanzar('p:SESION', 'a', 'Hola', crear, 5, ocupado)).toEqual({ listo: false });
    expect(veces).toBe(1);
  });

  it('un error a tiempo se lanza; uno tardío queda para quien pregunte', async () => {
    const t = new TurnosEnCurso(leer);
    await expect(t.lanzar('p:SESION', 'a', 'x', () => Promise.reject(new Error('repetido')), 100, ocupado)).rejects.toThrow('repetido');
    await t.lanzar('p:SESION', 'b', 'y', () => tras(20, 0).then(() => Promise.reject(new Error('400 de Anthropic'))), 5, ocupado);
    await tras(40, 0);
    expect(t.estado('p:SESION')).toEqual({ estado: 'error', id: 'b', codigo: 400, motivo: '400 de Anthropic' });
  });
});
