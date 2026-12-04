import { describe, expect, it } from 'vitest';
import { cambiarVidaChakra, partidaInicial, tirar } from './partida';

describe('conector local', () => {
  it('tira con dados del código y compara con la dificultad', () => {
    const r = tirar(20, 1, 3, 15, 'Ataque', () => 0.5); // 0.5*20+1 = 11
    expect(r.dados).toEqual([11]);
    expect(r.total).toBe(14);
    expect(r.exito).toBe(false);
  });
  it('no deja Vida ni Chakra por debajo de 0 ni por encima del máximo', () => {
    const p = cambiarVidaChakra(partidaInicial(), -100, 5);
    expect(p.pj.vida.actual).toBe(0);
    expect(p.pj.chakra.actual).toBe(30);
  });
});
