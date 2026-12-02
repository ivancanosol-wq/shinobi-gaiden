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
   * La clave de Anthropic del servidor solo la usan los jugadores de pruebas
   * cuyo id esté en CLAVE_SERVIDOR_PARA (separados por comas). El resto pone la suya.
   */
  claveServidor: () => {
    const jugadores = (process.env.CLAVE_SERVIDOR_PARA ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    const clave = process.env.ANTHROPIC_API_KEY;
    return clave && jugadores.length ? { clave, jugadores } : undefined;
  },
  /** Carpeta docs/ del monorepo (normas-jugador.md y técnicas). */
  rutaDocs: path.resolve(raiz, '..', '..', 'docs'),
};
