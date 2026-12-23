import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

/**
 * Configuración del backend. Las variables viven en apps/backend/.env, que no
 * se sube al repositorio. La clave de Anthropic solo existe aquí, nunca en la app.
 */
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rutaEnv = path.join(raiz, '.env');
if (existsSync(rutaEnv)) process.loadEnvFile(rutaEnv);

function obligatoria(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) throw new Error(`Falta ${nombre} en apps/backend/.env (mira .env.example)`);
  return valor;
}

export const config = {
  puerto: Number(process.env.PUERTO ?? 3000),
  /** 0.0.0.0 para que el móvil llegue por la red local. */
  host: process.env.HOST ?? '0.0.0.0',
  jwksUrl: () => obligatoria('NEON_AUTH_JWKS_URL'),
  claveMaestra: () => obligatoria('CLAVE_CIFRADO'),
  /**
   * La clave de Anthropic del servidor (ANTHROPIC_API_KEY; Ivan, 23-12-2026: paga él y cobra
   * aparte). La usa quien no tiene clave propia mientras le quede saldo, y sin tope los ids
   * de CLAVE_SERVIDOR_PARA (separados por comas). Sin ella, cada jugador pone la suya.
   */
  claveServidor: () => {
    const jugadores = (process.env.CLAVE_SERVIDOR_PARA ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    const clave = process.env.ANTHROPIC_API_KEY;
    return clave ? { clave, jugadores } : undefined;
  },
  /** Quién puede recargar el saldo de los jugadores (ids separados por comas). */
  administradores: () => (process.env.ADMINISTRADORES ?? '').split(',').map((s) => s.trim()).filter(Boolean),
  /** Carpeta docs/ del monorepo (normas-jugador.md y técnicas). */
  rutaDocs: path.resolve(raiz, '..', '..', 'docs'),
};
