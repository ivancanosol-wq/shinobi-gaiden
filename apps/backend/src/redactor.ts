import Anthropic from '@anthropic-ai/sdk';

import { ErrorNarrador, ESFUERZO, MODELO_CONSULTAS, MODELO_CREACION, type Esfuerzo, type Modelo, type Uso } from './claude.js';

/**
 * Una sola llamada a Claude, sin chat, que devuelve JSON con un esquema fijo
 * (salida estructurada). La usa el final de la creación: con los datos que el
 * jugador ha puesto en el formulario, Claude escribe el perfil y el retrato. También
 * lee el turno que declara el jugador (leer-turno.ts).
 */

export interface PeticionRedactor {
  sistema: Anthropic.TextBlockParam[];
  /** Mensaje del jugador: texto y, si la hay, su imagen. */
  contenido: Anthropic.Beta.BetaContentBlockParam[];
  esquema: Record<string, unknown>;
  modelo?: Modelo;
  /** Por defecto, ESFUERZO. */
  esfuerzo?: Esfuerzo;
  /** Lo que se espera como mucho, sin reintentos. Por defecto, lo del SDK. */
  limiteMs?: number;
}

export interface RespuestaRedactor {
  datos: unknown;
  uso: Uso;
  modelo: Modelo;
}

export type Redactor = (peticion: PeticionRedactor) => Promise<RespuestaRedactor>;

export function redactorConClave(apiKey: string): Redactor {
  return crearRedactor(new Anthropic({ apiKey }));
}

export function crearRedactor(cliente: Anthropic): Redactor {
  return async ({ sistema, contenido, esquema, modelo = MODELO_CREACION, esfuerzo = ESFUERZO, limiteMs }) => {
    let r: Anthropic.Beta.BetaMessage;
    try {
      r = await cliente.beta.messages.create(
        {
          model: modelo,
          max_tokens: 16000,
          output_config: { effort: esfuerzo, format: { type: 'json_schema', schema: esquema } },
          // Haiku no tiene la opción de repetir con otro modelo (claude.ts).
          ...(modelo !== MODELO_CONSULTAS ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
          system: sistema,
          messages: [{ role: 'user', content: contenido }],
        },
        limiteMs ? { timeout: limiteMs, maxRetries: 0 } : {},
      );
    } catch (error) {
      if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
        throw new ErrorNarrador(402, 'Tu clave de Anthropic no es válida. Cámbiala en Ajustes.');
      }
      if (error instanceof Anthropic.BadRequestError && /credit balance/i.test(error.message)) {
        throw new ErrorNarrador(402, 'Tu cuenta de Anthropic no tiene saldo. Añádelo en console.anthropic.com.');
      }
      if (error instanceof Anthropic.RateLimitError) {
        throw new ErrorNarrador(503, 'Claude está saturado. Prueba de nuevo en un momento.');
      }
      if (error instanceof Anthropic.APIConnectionError) throw new ErrorNarrador(503, 'Claude no ha contestado. Prueba de nuevo.');
      if (error instanceof Anthropic.APIError) {
        console.error('Error de la API de Anthropic:', error.status, error.message);
        throw new ErrorNarrador(502, `Claude no ha podido contestar (error ${error.status}).`);
      }
      throw error;
    }
    if (r.stop_reason === 'refusal') throw new ErrorNarrador(422, 'Claude no puede contestar a eso.');
    if (r.stop_reason === 'max_tokens') throw new ErrorNarrador(502, 'La respuesta de Claude se ha cortado. Prueba de nuevo.');
    const texto = r.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('');
    let datos: unknown;
    try {
      datos = JSON.parse(texto);
    } catch {
      throw new ErrorNarrador(502, 'Claude ha devuelto una respuesta que no se puede leer. Prueba de nuevo.');
    }
    const u = r.usage;
    return {
      datos,
      modelo,
      uso: {
        entrada: u.input_tokens,
        salida: u.output_tokens,
        cacheEscrita: u.cache_creation_input_tokens ?? 0,
        cacheLeida: u.cache_read_input_tokens ?? 0,
      },
    };
  };
}
