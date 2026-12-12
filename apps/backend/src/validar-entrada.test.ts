import { describe, expect, it } from 'vitest';

import { problemaDeEntrada } from './validar-entrada.js';

const esquema = {
  type: 'object',
  properties: {
    nombre: { type: 'string' },
    nivel: { type: 'integer' },
    tipo: { type: 'string', enum: ['PJ', 'NPC'] },
    lista: { type: 'array', items: { type: 'number' } },
  },
  required: ['nombre'],
  additionalProperties: false,
};

describe('problemaDeEntrada', () => {
  it('acepta una entrada correcta', () => {
    expect(problemaDeEntrada(esquema, { nombre: 'Kai', nivel: 3, tipo: 'NPC', lista: [1, 2.5] })).toBeNull();
  });
  it('detecta lo que falta, sobra o no encaja', () => {
    expect(problemaDeEntrada(esquema, {})).toBe('falta entrada.nombre');
    expect(problemaDeEntrada(esquema, { nombre: 'a', otro: 1 })).toContain('no existe');
    expect(problemaDeEntrada(esquema, { nombre: 'a', nivel: 1.5 })).toContain('integer');
    expect(problemaDeEntrada(esquema, { nombre: 'a', tipo: 'X' })).toContain('uno de');
    expect(problemaDeEntrada(esquema, { nombre: 'a', lista: [1, 'b'] })).toContain('lista[1]');
  });
});
