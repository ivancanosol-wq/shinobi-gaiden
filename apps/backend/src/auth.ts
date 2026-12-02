import { createRemoteJWKSet, jwtVerify } from 'jose';

/**
 * Verificación del JWT de Neon Auth (CLAUDE.md, Arquitectura). La app manda
 * `Authorization: Bearer <jwt>` y el backend comprueba la firma con el JWKS
 * público del proyecto y la caducidad. El `sub` del token es el id del jugador.
 */
export type VerificarToken = (token: string) => Promise<string>;

export function crearVerificador(jwksUrl: string): VerificarToken {
  // jose guarda las claves en caché y las vuelve a pedir si rotan.
  const jwks = createRemoteJWKSet(new URL(jwksUrl));
  return async (token) => {
    const { payload } = await jwtVerify(token, jwks);
    if (!payload.sub) throw new Error('El token no trae sub');
    return payload.sub;
  };
}
