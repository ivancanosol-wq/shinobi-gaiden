import { obtenerToken as obtenerTokenReal } from '@/api/auth-real';
import { WEB_REAL } from '@/api/modo';

/** Web: en la app de escritorio, Neon Auth (auth-real.ts); en la demo, sin sesión. */
export async function obtenerToken(): Promise<string | null> {
  return WEB_REAL ? obtenerTokenReal() : null;
}
