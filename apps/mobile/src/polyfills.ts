// Polyfills para Android (Hermes). Se cargan antes que ninguna ruta (index.ts).
//
// Hermes no trae `crypto` global, y Neon Auth lo usa nada más cargarse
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

// Otras APIs de la web que Hermes o React Native no traen y que usan Neon Auth
// o el motor. Cada una solo se rellena si falta.
const entorno = globalThis as unknown as Record<string, unknown>;

// Neon Auth responde de su caché con Response.json(...) (p. ej. getSession tras entrar):
// sin esto salía «undefined is not a function».
const R = entorno.Response as { json?: unknown } & (new (cuerpo?: string, init?: ResponseInit) => Response);
if (R && typeof R.json !== 'function') {
  R.json = (datos: unknown, init: ResponseInit = {}) => {
    const cabeceras = new Headers(init.headers);
    if (!cabeceras.has('content-type')) cabeceras.set('content-type', 'application/json');
    return new R(JSON.stringify(datos), { ...init, headers: cabeceras });
  };
}

// El motor copia fichas con structuredClone (aprendizaje); son datos JSON.
if (typeof entorno.structuredClone !== 'function') {
  entorno.structuredClone = <T>(valor: T): T => (valor === undefined ? valor : JSON.parse(JSON.stringify(valor)));
}

const AS = entorno.AbortSignal as { timeout?: unknown } | undefined;
if (AS && typeof AS.timeout !== 'function') {
  AS.timeout = (ms: number) => {
    const control = new AbortController();
    setTimeout(() => control.abort(), ms);
    return control.signal;
  };
}
