import { createAuthClient } from '@neon/neon-js/auth';

/**
 * Cliente de Neon Auth (Managed Better Auth): correo y contraseña, y Google.
 * La URL base es pública; no es un secreto.
 */
export const URL_AUTH = process.env.EXPO_PUBLIC_NEON_AUTH_URL ?? '';

export const authClient = createAuthClient(URL_AUTH);

/**
 * JWT de la sesión para llamar al backend, que lo verifica con el JWKS.
 * Neon Auth guarda el JWT en session.token (igual que su getJWTToken interno).
 */
export async function obtenerToken(): Promise<string | null> {
  const sesion = await authClient.getSession();
  return sesion.data?.session?.token ?? null;
}
