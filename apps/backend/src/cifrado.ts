import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

/**
 * Cifrado de las claves de Anthropic de los jugadores con AES-256-GCM.
 * La clave maestra (CLAVE_CIFRADO, 32 bytes en base64) vive solo en el .env.
 * Formato guardado: iv.etiqueta.texto, todo en base64.
 */

function claveMaestra(base64: string): Buffer {
  const clave = Buffer.from(base64, 'base64');
  if (clave.length !== 32) throw new Error('CLAVE_CIFRADO debe tener 32 bytes en base64');
  return clave;
}

export function cifrar(texto: string, maestra: string): string {
  const iv = randomBytes(12);
  const cifrador = createCipheriv('aes-256-gcm', claveMaestra(maestra), iv);
  const datos = Buffer.concat([cifrador.update(texto, 'utf8'), cifrador.final()]);
  return [iv, cifrador.getAuthTag(), datos].map((b) => b.toString('base64')).join('.');
}

export function descifrar(guardado: string, maestra: string): string {
  const [iv, etiqueta, datos] = guardado.split('.').map((p) => Buffer.from(p, 'base64'));
  if (!iv || !etiqueta || !datos) throw new Error('Clave cifrada con formato desconocido');
  const descifrador = createDecipheriv('aes-256-gcm', claveMaestra(maestra), iv);
  descifrador.setAuthTag(etiqueta);
  return Buffer.concat([descifrador.update(datos), descifrador.final()]).toString('utf8');
}
