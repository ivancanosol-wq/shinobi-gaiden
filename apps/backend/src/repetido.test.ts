import { describe, expect, it } from 'vitest';
import { esRepetido } from './chat.js';

const ahora = () => new Date().toISOString();
const m = (autor: 'JUGADOR' | 'CLAUDE' | 'SISTEMA', contenido: string, creadoEn = ahora()) => ({ id: contenido + autor, autor, contenido, creadoEn });

describe('mensaje repetido sin querer (petición de Ivan, 12-12-2026)', () => {
  it('el mismo texto ya contestado no se manda otra vez', () => {
    expect(esRepetido([m('JUGADOR', 'Lanzo un kunai'), m('CLAUDE', 'El kunai vuela…')], '  lanzo un  kunai ')).toBe(true);
  });
  it('si no se contestó (falló), sí se manda', () => {
    expect(esRepetido([m('CLAUDE', 'Hola'), m('JUGADOR', 'Lanzo un kunai')], 'Lanzo un kunai')).toBe(false);
  });
  it('otro texto o hace más de 10 minutos, sí se manda', () => {
    expect(esRepetido([m('JUGADOR', 'Lanzo un kunai'), m('CLAUDE', 'x')], 'Me escondo')).toBe(false);
    const viejo = new Date(Date.now() - 11 * 60 * 1000).toISOString();
    expect(esRepetido([m('JUGADOR', 'Lanzo un kunai', viejo), m('CLAUDE', 'x')], 'Lanzo un kunai')).toBe(false);
  });
});
