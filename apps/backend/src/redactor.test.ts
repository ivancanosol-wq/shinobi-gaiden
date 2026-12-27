import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';

import { MOTIVO_CLAVE, MOTIVO_SIN_CREDITO } from './claude.js';
import { crearRedactor } from './redactor.js';

/** Cliente que falla como contesta Anthropic, sin llamar a la API. */
function clienteQueFalla(estado: number, mensaje: string): Anthropic {
  const error = Anthropic.APIError.generate(estado, { type: 'error', error: { type: 'x', message: mensaje } }, mensaje, new Headers());
  return { beta: { messages: { create: async () => Promise.reject(error) } } } as unknown as Anthropic;
}
const pedir = (cliente: Anthropic) => crearRedactor(cliente)({ sistema: [], contenido: [], esquema: {} });

describe('redactor: fallos de la cuenta que paga el juego', () => {
  it('sin crédito en Anthropic no lo confunde con el saldo del jugador', async () => {
    const cliente = clienteQueFalla(400, 'Your credit balance is too low to access the Anthropic API.');
    await expect(pedir(cliente)).rejects.toMatchObject({ estado: 402, message: MOTIVO_SIN_CREDITO });
  });
  it('clave del servidor no válida', async () => {
    await expect(pedir(clienteQueFalla(401, 'invalid x-api-key'))).rejects.toMatchObject({ estado: 402, message: MOTIVO_CLAVE });
  });
});
