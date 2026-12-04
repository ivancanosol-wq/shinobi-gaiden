import { api as apiReal } from '@/api/cliente-real';
import { respuestaDemo } from '@/api/demo/demo';
import { ErrorApi } from '@/api/error-api';
import { WEB_REAL } from '@/api/modo';

export { ErrorApi };

/**
 * Web: la app de escritorio llama al backend de verdad (cliente-real.ts); la
 * demo responde con un servidor simulado en memoria (api/demo).
 */
async function apiDemo<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  await new Promise((r) => setTimeout(r, 350));
  const metodo = (opciones.method ?? 'GET').toUpperCase();
  const cuerpo = opciones.body ? JSON.parse(String(opciones.body)) : undefined;
  const r = respuestaDemo(metodo, ruta, cuerpo);
  if ('motivo' in r) throw new ErrorApi(r.codigo, r.motivo);
  return r.datos as T;
}

export const api: <T>(ruta: string, opciones?: RequestInit) => Promise<T> = WEB_REAL ? apiReal : apiDemo;
