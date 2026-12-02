import { respuestaDemo } from '@/api/demo/demo';

/** Versión web = DEMO: en vez del backend responde un servidor simulado en memoria (api/demo). Android usa cliente.ts. */
export class ErrorApi extends Error {
  constructor(
    public estado: number,
    mensaje: string,
  ) {
    super(mensaje);
  }
}

export async function api<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  await new Promise((r) => setTimeout(r, 350));
  const metodo = (opciones.method ?? 'GET').toUpperCase();
  const cuerpo = opciones.body ? JSON.parse(String(opciones.body)) : undefined;
  const r = respuestaDemo(metodo, ruta, cuerpo);
  if ('motivo' in r) throw new ErrorApi(r.codigo, r.motivo);
  return r.datos as T;
}
