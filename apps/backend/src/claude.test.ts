import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';

import { crearNarrador, ErrorHerramienta, type Herramienta } from './claude.js';

const uso = { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 };

/** Cliente falso que devuelve las respuestas en orden y apunta las peticiones. */
function clienteFalso(respuestas: object[]) {
  const peticiones: Anthropic.Beta.MessageCreateParams[] = [];
  const cliente = {
    beta: {
      messages: {
        create: async (p: Anthropic.Beta.MessageCreateParams) => {
          peticiones.push(structuredClone(p));
          return respuestas.shift();
        },
      },
    },
  } as unknown as Anthropic;
  return { cliente, peticiones };
}

const sumar: Herramienta = {
  definicion: { name: 'sumar', description: 'suma', input_schema: { type: 'object', properties: {} } },
  async ejecutar(e) {
    const { a, b } = e as { a: number; b: number };
    if (a < 0) throw new ErrorHerramienta('a no puede ser negativo');
    return { total: a + b };
  },
};

describe('narrador con herramientas', () => {
  it('ejecuta las herramientas, devuelve resultados y errores, y junta el texto', async () => {
    const { cliente, peticiones } = clienteFalso([
      {
        stop_reason: 'tool_use',
        usage: uso,
        content: [
          { type: 'tool_use', id: 't1', name: 'sumar', input: { a: 2, b: 3 } },
          { type: 'tool_use', id: 't2', name: 'sumar', input: { a: -1, b: 3 } },
        ],
      },
      { stop_reason: 'end_turn', usage: uso, content: [{ type: 'text', text: 'Son 5.' }] },
    ]);
    const r = await crearNarrador(cliente)({
      sistema: [{ type: 'text', text: 's' }],
      mensajes: [{ role: 'user', content: 'hola' }],
      herramientas: [sumar],
    });
    expect(r.texto).toBe('Son 5.');
    expect(r.uso.entrada).toBe(20);
    expect(r.llamadas!.map((l) => l.error)).toEqual([false, true]);

    // Segunda petición: assistant con los tool_use y un único user con los dos resultados.
    const segunda = peticiones[1]!.messages;
    expect(segunda.map((m) => m.role)).toEqual(['user', 'assistant', 'user']);
    expect(segunda[2]!.content).toEqual([
      { type: 'tool_result', tool_use_id: 't1', content: '{"total":5}' },
      { type: 'tool_result', tool_use_id: 't2', content: 'a no puede ser negativo', is_error: true },
    ]);
  });

  it('un rechazo de seguridad llega como error con motivo', async () => {
    const { cliente } = clienteFalso([{ stop_reason: 'refusal', usage: uso, content: [] }]);
    await expect(
      crearNarrador(cliente)({ sistema: [], mensajes: [{ role: 'user', content: 'x' }] }),
    ).rejects.toMatchObject({ estado: 422 });
  });

  it('cambia las herramientas dentro del mismo turno (fases: empezar_combate)', async () => {
    const restar: Herramienta = { ...sumar, definicion: { ...sumar.definicion, name: 'restar' } };
    let fase = 'fuera';
    const empezar: Herramienta = {
      definicion: { name: 'empezar', description: 'e', input_schema: { type: 'object', properties: {} } },
      async ejecutar() {
        fase = 'combate';
        return { ok: true };
      },
    };
    const { cliente, peticiones } = clienteFalso([
      { stop_reason: 'tool_use', usage: uso, content: [{ type: 'tool_use', id: 't1', name: 'empezar', input: {} }] },
      { stop_reason: 'tool_use', usage: uso, content: [{ type: 'tool_use', id: 't2', name: 'restar', input: { a: 3, b: 1 } }] },
      { stop_reason: 'end_turn', usage: uso, content: [{ type: 'text', text: 'Hecho.' }] },
    ]);
    const r = await crearNarrador(cliente)({
      sistema: [{ type: 'text', text: 's' }],
      mensajes: [{ role: 'user', content: 'ataco' }],
      herramientas: [empezar],
      herramientasTras: () => (fase === 'combate' ? [restar] : [empezar]),
    });
    expect(r.llamadas!.map((l) => l.error)).toEqual([false, false]);
    expect(peticiones[1]!.tools!.map((t) => (t as { name: string }).name)).toEqual(['restar']);
  });

  it('turnos de combate: «Empiezas tú» corta sin otra ronda; antes de terminar, el motor puede pedir que arregle algo', async () => {
    const corte = clienteFalso([
      { stop_reason: 'tool_use', usage: uso, content: [{ type: 'text', text: 'Los bandidos saltan.' }, { type: 'tool_use', id: 't1', name: 'sumar', input: { a: 1, b: 1 } }] },
    ]);
    const r = await crearNarrador(corte.cliente)({
      sistema: [{ type: 'text', text: 's' }],
      mensajes: [{ role: 'user', content: 'hola' }],
      herramientas: [sumar],
      cortarTras: () => '**Empiezas tú.**',
    });
    expect(r.texto).toBe('Los bandidos saltan.\n\n**Empiezas tú.**');
    expect(corte.peticiones).toHaveLength(1);

    let veces = 0;
    const arregla = clienteFalso([
      { stop_reason: 'end_turn', usage: uso, content: [{ type: 'text', text: 'Ren ataca.' }] },
      { stop_reason: 'end_turn', usage: uso, content: [{ type: 'text', text: 'Tu Ráfaga le da.' }] },
    ]);
    const r2 = await crearNarrador(arregla.cliente)({
      sistema: [{ type: 'text', text: 's' }],
      mensajes: [{ role: 'user', content: 'hola' }],
      antesDeTerminar: async () => (veces++ === 0 ? 'Falta resolver la Ráfaga.' : null),
    });
    expect(r2.texto).toBe('Ren ataca.\n\nTu Ráfaga le da.');
    expect(arregla.peticiones[1]!.messages.at(-1)).toEqual({ role: 'user', content: '(Motor: Falta resolver la Ráfaga.)' });
  });
});

describe('caché del narrador', () => {
  it('el contexto va al final como mensaje de sistema y el último mensaje del jugador lleva punto de caché', async () => {
    const { cliente, peticiones } = clienteFalso([
      { stop_reason: 'tool_use', usage: uso, content: [{ type: 'tool_use', id: 't1', name: 'sumar', input: { a: 1, b: 1 } }] },
      { stop_reason: 'end_turn', usage: uso, content: [{ type: 'text', text: 'Listo.' }] },
    ]);
    await crearNarrador(cliente)({
      sistema: [{ type: 'text', text: 'fijo' }],
      mensajes: [
        { role: 'user', content: 'a' },
        { role: 'assistant', content: 'b' },
        { role: 'user', content: 'c' },
      ],
      contexto: '<ficha_del_pj>Vida 10</ficha_del_pj>',
      herramientas: [sumar],
    });
    const primera = peticiones[0]!;
    expect(primera.system).toEqual([{ type: 'text', text: 'fijo' }]);
    expect(primera.messages.map((m) => m.role)).toEqual(['user', 'assistant', 'user', 'system']);
    expect(primera.messages[0]!.content).toBe('a');
    expect(primera.messages[2]!.content).toEqual([{ type: 'text', text: 'c', cache_control: { type: 'ephemeral' } }]);
    expect(primera.messages[3]!.content).toBe('<ficha_del_pj>Vida 10</ficha_del_pj>');
    // En las rondas de herramientas el contexto se queda donde estaba.
    expect(peticiones[1]!.messages.map((m) => m.role)).toEqual(['user', 'assistant', 'user', 'system', 'assistant', 'user']);
  });

  it('mantenerCache repite la primera petición hasta el mensaje del jugador, sin respuesta', async () => {
    const { cliente, peticiones } = clienteFalso([
      { stop_reason: 'tool_use', usage: uso, content: [{ type: 'tool_use', id: 't1', name: 'sumar', input: { a: 1, b: 1 } }] },
      { stop_reason: 'end_turn', usage: uso, content: [{ type: 'text', text: 'Listo.' }] },
      { stop_reason: 'max_tokens', usage: { ...uso, cache_read_input_tokens: 40000 }, content: [] },
    ]);
    const r = await crearNarrador(cliente)({
      sistema: [{ type: 'text', text: 'fijo' }],
      mensajes: [{ role: 'user', content: 'c' }],
      contexto: '<ficha_del_pj>Vida 10</ficha_del_pj>',
      herramientas: [sumar],
    });
    const leido = await r.mantenerCache!();
    const aviso = peticiones[2]!;
    expect(aviso.max_tokens).toBe(0);
    expect(aviso.messages).toEqual([{ role: 'user', content: [{ type: 'text', text: 'c', cache_control: { type: 'ephemeral' } }] }]);
    expect(aviso.system).toEqual(peticiones[0]!.system);
    expect(aviso.tools).toEqual(peticiones[0]!.tools);
    expect(leido.cacheLeida).toBe(40000);
  });

  it('sin contexto, los mensajes van tal cual', async () => {
    const { cliente, peticiones } = clienteFalso([{ stop_reason: 'end_turn', usage: uso, content: [{ type: 'text', text: 'ok' }] }]);
    await crearNarrador(cliente)({ sistema: [{ type: 'text', text: 's' }], mensajes: [{ role: 'user', content: 'hola' }] });
    expect(peticiones[0]!.messages).toEqual([{ role: 'user', content: 'hola' }]);
  });
});
