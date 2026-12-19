/**
 * Caché viva mientras la app está abierta (decisión de Ivan, 19-12-2026).
 *
 * La caché de Claude caduca a los 5 minutos del inicio de la última petición que la
 * usó. Si el jugador se para a leer normas o técnicas, el siguiente mensaje tendría
 * que escribir otra vez toda la conversación (unos 20 céntimos). Para evitarlo, a los
 * 4:30 el servidor repite la última petición del narrador con `max_tokens: 0`: solo
 * lee la caché (menos de 1 céntimo) y le da otros 5 minutos.
 *
 * Solo se avisa si la app sigue abierta (manda `POST /presencia` cada minuto) y como
 * mucho 5 veces seguidas (unos 25 minutos de pausa); después la caché caduca sola.
 * La caché de 1 hora no compensa: escribir cuesta el doble en cada respuesta.
 */
import type { Uso } from './claude.js';

/** Desde el inicio de la petición que usó la caché (la vida cuenta desde ahí). */
export const AVISO_TRAS_MS = 270_000;
export const MAX_AVISOS = 5;
/** La app avisa cada minuto; sin noticias en este tiempo se da por cerrada. */
export const PRESENCIA_VALE_MS = 90_000;

interface Vigilada {
  /** Inicio de la última petición que leyó o escribió la caché. */
  inicio: number;
  avisos: number;
  avivar: () => Promise<Uso>;
  apuntar: (uso: Uso) => Promise<void>;
  temporizador?: ReturnType<typeof setTimeout>;
}

const vigiladas = new Map<string, Vigilada>();
const presencias = new Map<string, number>();

export function apuntarPresencia(jugadorId: string, ahora = Date.now()) {
  presencias.set(jugadorId, ahora);
}

/** Hay que avisar si la app sigue abierta y no se ha llegado al tope. */
export function tocaAvisar(avisos: number, ultimaPresencia: number | undefined, ahora: number): boolean {
  return avisos < MAX_AVISOS && ultimaPresencia !== undefined && ahora - ultimaPresencia <= PRESENCIA_VALE_MS;
}

/** Tras cada respuesta del narrador: vigila su caché (sustituye a la anterior). */
export function vigilarCache(
  jugadorId: string,
  inicio: number,
  avivar: () => Promise<Uso>,
  apuntar: (uso: Uso) => Promise<void>,
) {
  olvidarCache(jugadorId);
  const v: Vigilada = { inicio, avisos: 0, avivar, apuntar };
  vigiladas.set(jugadorId, v);
  programar(jugadorId, v);
}

/** Al empezar un turno nuevo: la petición de verdad ya mantiene la caché. */
export function olvidarCache(jugadorId: string) {
  const v = vigiladas.get(jugadorId);
  if (v?.temporizador) clearTimeout(v.temporizador);
  vigiladas.delete(jugadorId);
}

function programar(jugadorId: string, v: Vigilada) {
  const espera = Math.max(0, v.inicio + AVISO_TRAS_MS - Date.now());
  v.temporizador = setTimeout(() => void avisar(jugadorId, v), espera);
  v.temporizador.unref?.();
}

async function avisar(jugadorId: string, v: Vigilada) {
  if (vigiladas.get(jugadorId) !== v) return;
  const ahora = Date.now();
  if (!tocaAvisar(v.avisos, presencias.get(jugadorId), ahora)) {
    vigiladas.delete(jugadorId);
    return;
  }
  try {
    const uso = await v.avivar();
    await v.apuntar(uso);
  } catch (error) {
    // Un aviso fallido no molesta al jugador: la caché caduca y ya está.
    console.error('No se ha podido mantener la caché:', error instanceof Error ? error.message : error);
    if (vigiladas.get(jugadorId) === v) vigiladas.delete(jugadorId);
    return;
  }
  if (vigiladas.get(jugadorId) !== v) return;
  v.inicio = ahora;
  v.avisos++;
  programar(jugadorId, v);
}
