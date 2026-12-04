import { obtenerToken } from '@/api/auth-real';
import { ErrorApi } from '@/api/error-api';

export { ErrorApi };

/**
 * Llamadas al backend propio. La app nunca habla con la API de Anthropic:
 * la clave vive solo en el backend (instrucciones del proyecto, ARQUITECTURA).
 */
const URL_API = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

export async function api<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  const token = await obtenerToken();
  const respuesta = await fetch(`${URL_API}${ruta}`, {
    ...opciones,
    headers: {
      ...(opciones.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opciones.headers,
    },
  });
  if (!respuesta.ok) {
    let mensaje = `Error ${respuesta.status}`;
    try {
      const cuerpo = (await respuesta.json()) as { motivo?: string };
      if (cuerpo.motivo) mensaje = cuerpo.motivo;
    } catch {
      // cuerpo vacío o no JSON
    }
    throw new ErrorApi(respuesta.status, mensaje);
  }
  return (await respuesta.json()) as T;
}
