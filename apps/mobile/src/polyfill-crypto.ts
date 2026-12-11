// Hermes (Android) no trae `crypto` global, y Neon Auth lo usa nada más cargarse
// (`crypto.randomUUID()`, `getRandomValues` y `subtle.digest` para PKCE).
// Se rellena con expo-crypto antes de cargar ninguna ruta. En la web no hace nada.
import * as ExpoCrypto from 'expo-crypto';

type CryptoMinimo = {
  getRandomValues?: Crypto['getRandomValues'];
  randomUUID?: Crypto['randomUUID'];
  subtle?: Pick<SubtleCrypto, 'digest'>;
};
const g = globalThis as unknown as { crypto?: CryptoMinimo };

if (!g.crypto) g.crypto = {};
const c = g.crypto;
if (!c.getRandomValues) {
  c.getRandomValues = ((array: Parameters<typeof ExpoCrypto.getRandomValues>[0]) =>
    ExpoCrypto.getRandomValues(array)) as Crypto['getRandomValues'];
}
if (!c.randomUUID) c.randomUUID = ExpoCrypto.randomUUID as Crypto['randomUUID'];
if (!c.subtle) {
  c.subtle = {
    digest: (algoritmo: AlgorithmIdentifier, datos: BufferSource) => {
      const nombre = typeof algoritmo === 'string' ? algoritmo : algoritmo.name;
      return ExpoCrypto.digest(nombre.toUpperCase() as ExpoCrypto.CryptoDigestAlgorithm, datos);
    },
  };
}
