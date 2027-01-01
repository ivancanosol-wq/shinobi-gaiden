import Anthropic from '@anthropic-ai/sdk';

import type { Enviado } from './contexto-narrador.js';

import { problemaDeEntrada } from './validar-entrada.js';

/**
 * Llamada a la API de Anthropic. Solo vive en el backend: la clave está en
 * apps/backend/.env y la app nunca habla con Claude (CLAUDE.md, Arquitectura).
 *
 * Claude solo cambia el estado con herramientas que el backend valida: si una
 * llamada incumple una norma, se le devuelve el motivo como error y lo corrige.
 */

/** Modelo por defecto (Creación, Sesión…). */
export const MODELO = 'claude-opus-5-5';
/** Modelo para chats de consulta como Normas (decisión de Ivan, 19-11-2026). */
export const MODELO_CONSULTAS = 'claude-haiku-5-5';
/** Modelo del chat final de la creación (decisión de Ivan, 19-11-2026). */
export const MODELO_CREACION = 'claude-sonnet-5-5';
export type Modelo = typeof MODELO | typeof MODELO_CONSULTAS | typeof MODELO_CREACION;
/** Profundidad de razonamiento. En Opus 5.5 el valor por defecto es medium. */
export const ESFUERZO = 'medium' as const;
/** Tope de rondas de herramientas en un mismo turno, por si Claude se atasca. */
const MAX_RONDAS = 12;

export interface Herramienta {
  definicion: Anthropic.Beta.BetaTool;
  /**
   * Ejecuta la herramienta con la entrada de Claude (ya parseada, sin validar).
   * Lanza ErrorHerramienta si la entrada incumple una norma.
   */
  ejecutar(entrada: unknown): Promise<unknown>;
}

/** Rechazo de una herramienta: el motivo vuelve a Claude para que corrija. */
export class ErrorHerramienta extends Error {}

export interface PeticionNarrador {
  /** Lo que el motor ya hizo por el jugador antes de llamar a Claude (turno-pj.ts): se guarda con las llamadas. */
  llamadasDelMotor?: LlamadaHerramienta[];
  /** Bloques de sistema: primero lo fijo (con caché), después lo que cambia. */
  sistema: Anthropic.TextBlockParam[];
  /** Puede llevar mensajes de sistema: el contexto que leyó Claude en turnos anteriores. */
  mensajes: Anthropic.Beta.BetaMessageParam[];
  /**
   * Lo que cambia en cada turno (estado de la partida). Va como mensaje de sistema
   * detrás del último mensaje del jugador, no en `sistema`: si fuera delante de la
   * conversación, cualquier cambio obligaría a escribir otra vez en caché toda la
   * conversación (18-12-2026).
   */
  contexto?: string;
  herramientas?: Herramienta[];
  /**
   * Tras cada ronda de herramientas, las de la ronda siguiente (fases del narrador:
   * al empezar o terminar un combate cambian dentro del mismo turno).
   */
  herramientasTras?: () => Herramienta[];
  /**
   * Tras cada ronda de herramientas: si devuelve un texto, la respuesta acaba ahí con
   * ese texto al final, sin otra ronda de Claude («Empiezas tú», Ivan 18-12-2026).
   */
  cortarTras?: () => string | null;
  /** Mensaje aparte que sale detrás de esta respuesta (Claude sensei, leccion.ts). */
  detras?: () => string | null;
  /**
   * Cuando Claude va a terminar: si devuelve un texto, se le manda como mensaje y sigue
   * (algo que tiene que arreglar antes, como un ataque sin resolver). Como mucho 2 veces.
   */
  antesDeTerminar?: () => Promise<string | null>;
  /** Por defecto, MODELO. */
  modelo?: Modelo;
  /** Antes de guardar la respuesta: lo que hay que hacer con su texto (las notas <anotar> del narrador). */
  limpiarTexto?: (texto: string) => Promise<string>;
  /** Lo que se guarda con la respuesta para volver a ponerlo en el historial (contexto-narrador.ts). */
  enviado?: Enviado;
  /** Por defecto, ESFUERZO. */
  esfuerzo?: Esfuerzo;
  /** Réplica del modo conversación (conversacion.ts): no toca la caché del narrador. */
  conversacion?: boolean;
  /** Se llama tras guardar la respuesta (solo el servidor; no va a la API). */
  alTerminar?: () => Promise<void>;
}

export type Esfuerzo = 'low' | 'medium' | 'high';

export interface Uso {
  entrada: number;
  salida: number;
  cacheEscrita: number;
  cacheLeida: number;
}

export interface LlamadaHerramienta {
  nombre: string;
  entrada: unknown;
  resultado: unknown;
  error: boolean;
}

export interface RespuestaNarrador {
  texto: string;
  /** Uso de tokens sumado de todas las rondas, para vigilar caché y gasto. */
  uso: Uso;
  /** Lo que Claude hizo con herramientas en este turno (solo backend). */
  llamadas?: LlamadaHerramienta[];
  /** Modelo que ha contestado, para calcular el gasto. */
  modelo?: Modelo;
  /**
   * Repite la primera petición del turno (hasta el mensaje del jugador) con
   * `max_tokens: 0`: solo lee la caché y le da otros 5 minutos (`cache-viva.ts`).
   * Solo el narrador con `contexto` (Sesión y aprendizaje).
   */
  mantenerCache?: () => Promise<Uso>;
}

export type Narrador = (peticion: PeticionNarrador) => Promise<RespuestaNarrador>;

/** Claude no ha podido contestar (rechazo, límite o fallo de la API). */
export class ErrorNarrador extends Error {
  constructor(
    public estado: number,
    motivo: string,
  ) {
    super(motivo);
  }
}

/** Todos juegan con la clave del servidor: estos fallos son de la cuenta de Anthropic que paga el juego, no del saldo del jugador. */
export const MOTIVO_SIN_CREDITO =
  'La cuenta de Anthropic que paga el juego se ha quedado sin crédito (no es tu saldo de la app). Quien lleva el juego tiene que recargarla en console.anthropic.com, en la misma organización de la clave del servidor.';
export const MOTIVO_CLAVE =
  'Anthropic no acepta la clave del servidor. Quien lleva el juego tiene que cambiarla en Ajustes, Administración.';

/** Narrador que usa la clave de Anthropic del jugador. */
export function narradorConClave(apiKey: string): Narrador {
  return crearNarrador(new Anthropic({ apiKey }));
}

/** Comprueba que una clave funciona sin gastar tokens (lista de modelos). */
export async function comprobarClave(apiKey: string): Promise<'ok' | 'no_valida' | 'error'> {
  try {
    await new Anthropic({ apiKey, maxRetries: 1 }).models.list({ limit: 1 });
    return 'ok';
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) return 'no_valida';
    return 'error';
  }
}

export function crearNarrador(cliente = new Anthropic()): Narrador {
  return async ({ sistema, mensajes, contexto, herramientas: iniciales = [], herramientasTras, cortarTras, antesDeTerminar, modelo = MODELO, esfuerzo = ESFUERZO, conversacion: esConversacion = false }) => {
    let avisos = 0;
    let herramientas = iniciales;
    let porNombre = new Map(herramientas.map((h) => [h.definicion.name, h]));
    const conversacion: Anthropic.Beta.BetaMessageParam[] = contexto
      ? [...conCacheAlFinal(mensajes), { role: 'system', content: contexto }]
      : [...mensajes];
    const uso: Uso = { entrada: 0, salida: 0, cacheEscrita: 0, cacheLeida: 0 };
    const llamadas: LlamadaHerramienta[] = [];
    const textos: string[] = [];

    for (let ronda = 0; ronda < MAX_RONDAS; ronda++) {
      const respuesta = await pedir(cliente, modelo, sistema, conversacion, herramientas, 16000, esfuerzo);
      sumarUso(uso, respuesta.usage);

      if (respuesta.stop_reason === 'refusal') {
        throw new ErrorNarrador(422, 'Claude no puede contestar a eso.');
      }
      for (const b of respuesta.content) if (b.type === 'text' && b.text.trim()) textos.push(b.text.trim());

      const usos = respuesta.content.filter(
        (b): b is Anthropic.Beta.BetaToolUseBlock => b.type === 'tool_use',
      );
      if (respuesta.stop_reason !== 'tool_use' || usos.length === 0) {
        const falta = antesDeTerminar && avisos < 2 ? await antesDeTerminar() : null;
        if (falta) {
          avisos++;
          conversacion.push({ role: 'assistant', content: respuesta.content });
          conversacion.push({ role: 'user', content: `(Motor: ${falta})` });
          continue;
        }
        const texto = textos.join('\n\n');
        // En una conversación, si el PJ hace algo que no es hablar, la réplica va vacía a propósito.
        if (!texto && !esConversacion) throw new ErrorNarrador(502, 'Claude ha devuelto una respuesta vacía.');
        // La caché que usará el turno siguiente acaba en el mensaje del jugador:
        // es la que se mantiene viva (sin el contexto, que habrá cambiado).
        // La de una conversación no se mantiene: se sigue vigilando la del narrador.
        const mantenerCache = contexto && !esConversacion
          ? () => mantener(cliente, modelo, sistema, conCacheAlFinal(mensajes), iniciales)
          : undefined;
        return { texto, uso, llamadas, modelo, ...(mantenerCache ? { mantenerCache } : {}) };
      }

      // Se devuelve el contenido completo (también el razonamiento) tal cual.
      conversacion.push({ role: 'assistant', content: respuesta.content });
      const resultados: Anthropic.Beta.BetaToolResultBlockParam[] = [];
      for (const u of usos) {
        const herramienta = porNombre.get(u.name);
        let resultado: unknown;
        let error = false;
        try {
          if (!herramienta) throw new ErrorHerramienta(`No existe la herramienta ${u.name}`);
          // Sin strict, la API no garantiza el esquema: se comprueba aquí.
          if (!herramienta.definicion.strict) {
            const problema = problemaDeEntrada(herramienta.definicion.input_schema, u.input);
            if (problema) throw new ErrorHerramienta(`Entrada no válida: ${problema}.`);
          }
          resultado = await herramienta.ejecutar(u.input);
        } catch (e) {
          if (!(e instanceof ErrorHerramienta)) throw e;
          resultado = e.message;
          error = true;
        }
        llamadas.push({ nombre: u.name, entrada: u.input, resultado, error });
        resultados.push({
          type: 'tool_result',
          tool_use_id: u.id,
          content: typeof resultado === 'string' ? resultado : JSON.stringify(resultado),
          ...(error ? { is_error: true } : {}),
        });
      }
      // Todos los resultados en un solo mensaje.
      conversacion.push({ role: 'user', content: resultados });
      const corte = cortarTras?.();
      // Vacío: se corta sin añadir nada.
      if (typeof corte === 'string') return { texto: [...textos, corte].filter(Boolean).join('\n\n'), uso, llamadas, modelo };
      if (herramientasTras) {
        herramientas = herramientasTras();
        porNombre = new Map(herramientas.map((h) => [h.definicion.name, h]));
      }
    }
    throw new ErrorNarrador(502, 'Claude no ha terminado el turno. Prueba de nuevo.');
  };
}

/**
 * Pone un punto de caché en el último mensaje (el del jugador). El turno siguiente
 * encuentra ahí la conversación ya guardada y solo escribe lo nuevo, aunque el
 * contexto que va detrás haya cambiado.
 */
function conCacheAlFinal(mensajes: Anthropic.Beta.BetaMessageParam[]): Anthropic.Beta.BetaMessageParam[] {
  const previos = mensajes.slice(0, -1) as Anthropic.Beta.BetaMessageParam[];
  const ultimo = mensajes.at(-1);
  if (!ultimo || ultimo.role !== 'user') return mensajes as Anthropic.Beta.BetaMessageParam[];
  const bloques = (
    typeof ultimo.content === 'string' ? [{ type: 'text', text: ultimo.content }] : ultimo.content.map((b) => ({ ...b }))
  ) as Anthropic.Beta.BetaContentBlockParam[];
  const fin = bloques.at(-1) as { cache_control?: Anthropic.Beta.BetaCacheControlEphemeral } | undefined;
  if (fin) fin.cache_control = { type: 'ephemeral' };
  return [...previos, { role: 'user', content: bloques }];
}

/** Petición sin respuesta (`max_tokens: 0`, sin stream): solo lee la caché y la renueva. */
async function mantener(
  cliente: Anthropic,
  modelo: Modelo,
  sistema: Anthropic.TextBlockParam[],
  mensajes: Anthropic.Beta.BetaMessageParam[],
  herramientas: Herramienta[],
): Promise<Uso> {
  const uso: Uso = { entrada: 0, salida: 0, cacheEscrita: 0, cacheLeida: 0 };
  sumarUso(uso, (await pedir(cliente, modelo, sistema, mensajes, herramientas, 0)).usage);
  return uso;
}

async function pedir(
  cliente: Anthropic,
  modelo: Modelo,
  sistema: Anthropic.TextBlockParam[],
  mensajes: Anthropic.Beta.BetaMessageParam[],
  herramientas: Herramienta[],
  maxTokens = 16000,
  esfuerzo: Esfuerzo = ESFUERZO,
): Promise<Anthropic.Beta.BetaMessage> {
  try {
    return await cliente.beta.messages.create({
      model: modelo,
      max_tokens: maxTokens,
      output_config: { effort: esfuerzo },
      // Si un filtro de seguridad rechaza la petición, la API la repite con
      // otro modelo en la misma llamada. Haiku no tiene esta opción.
      ...(modelo !== MODELO_CONSULTAS ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
      // Caché automática del final de la conversación; el bloque fijo del
      // sistema lleva su propio punto de caché.
      cache_control: { type: 'ephemeral' },
      system: sistema,
      messages: mensajes,
      ...(herramientas.length ? { tools: herramientas.map((h) => h.definicion) } : {}),
    });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      throw new ErrorNarrador(503, 'Claude está saturado. Prueba de nuevo en un momento.');
    }
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
      throw new ErrorNarrador(402, MOTIVO_CLAVE);
    }
    // Cuenta sin saldo: Anthropic contesta 400 con este texto.
    if (error instanceof Anthropic.BadRequestError && /credit balance/i.test(error.message)) {
      throw new ErrorNarrador(402, MOTIVO_SIN_CREDITO);
    }
    if (error instanceof Anthropic.APIError) {
      // El detalle va al registro del servidor; a la app solo llega el código.
      console.error('Error de la API de Anthropic:', error.status, error.message);
      // Un 400 es un fallo de la petición que monta el servidor (no del jugador):
      // se enseña el motivo de Anthropic para poder arreglarlo sin mirar el registro.
      const detalle =
        error instanceof Anthropic.BadRequestError
          ? `: ${String((error.error as { error?: { message?: string } } | undefined)?.error?.message ?? error.message).slice(0, 300)}`
          : '';
      throw new ErrorNarrador(502, `Claude no ha podido contestar (error ${error.status}${detalle}).`);
    }
    throw error;
  }
}

function sumarUso(total: Uso, u: Anthropic.Beta.BetaUsage) {
  total.entrada += u.input_tokens;
  total.salida += u.output_tokens;
  total.cacheEscrita += u.cache_creation_input_tokens ?? 0;
  total.cacheLeida += u.cache_read_input_tokens ?? 0;
}
