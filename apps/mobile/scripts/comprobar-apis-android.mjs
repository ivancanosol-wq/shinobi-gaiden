// Revisa el JavaScript de la app de Android buscando funciones de navegador que
// Hermes / React Native no traen (como `crypto` o `Response.json`, que cerraban
// la APK o daban «undefined is not a function»). Si una aparece sin protección y
// src/polyfills.ts no la rellena, falla y dice cuál.
//
// Uso: node scripts/comprobar-apis-android.mjs [carpeta-del-export]
// Sin carpeta, exporta el bundle de Android a un directorio temporal.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// API → texto que la delata en el bundle. Ampliar si aparece otra.
const RIESGOS = [
  ['crypto', /(?<![\w.$])crypto\.(randomUUID|getRandomValues|subtle)\b/],
  ['Response.json', /\bResponse\.json\(/],
  ['structuredClone', /(?<![\w.$])structuredClone\(/],
  ['AbortSignal.timeout', /\bAbortSignal\.timeout\(/],
  ['AbortSignal.any', /\bAbortSignal\.any\(/],
  ['Promise.withResolvers', /\bPromise\.withResolvers\(/],
  ['Object.groupBy', /\bObject\.groupBy\(/],
  ['Array.fromAsync', /\bArray\.fromAsync\(/],
  ['URL.canParse', /\bURL\.canParse\(/],
  ['Intl.Segmenter', /\bnew Intl\.Segmenter\(/],
];

let carpeta = process.argv[2];
if (!carpeta) {
  carpeta = mkdtempSync(join(tmpdir(), 'export-android-'));
  execFileSync('npx', ['expo', 'export', '-p', 'android', '--no-bytecode', '--no-minify', '--output-dir', carpeta], {
    stdio: 'inherit',
  });
}
const dirJs = join(carpeta, '_expo/static/js/android');
const bundle = readdirSync(dirJs)
  .filter((f) => f.endsWith('.js'))
  .map((f) => readFileSync(join(dirJs, f), 'utf8'))
  .join('\n');
const polyfills = readFileSync(new URL('../src/polyfills.ts', import.meta.url), 'utf8');

const fallos = [];
const lineas = bundle.split('\n');
for (const [api, patron] of RIESGOS) {
  // Lo rellena polyfills.ts (se nombra en el archivo): vale.
  const nombre = api.split('.').pop();
  if (polyfills.includes(api) || (api === 'crypto' && polyfills.includes('ExpoCrypto'))) continue;
  for (let i = 0; i < lineas.length; i++) {
    if (!patron.test(lineas[i])) continue;
    // Protegido con una comprobación cerca (typeof X / "X" in / X ?): vale.
    const cerca = lineas.slice(Math.max(0, i - 3), i + 1).join('\n');
    if (new RegExp(`typeof [\\w.]*${nombre}|"${nombre}" in|'${nombre}' in|${nombre} \\?|${nombre}\\) \\?`).test(cerca)) continue;
    fallos.push(`${api} (línea ${i + 1}): ${lineas[i].trim().slice(0, 120)}`);
  }
}

if (fallos.length) {
  console.error('Funciones que Android no tiene y que la app usa sin polyfill (añádelas a src/polyfills.ts):');
  for (const f of fallos) console.error(`- ${f}`);
  process.exit(1);
}
console.log(`Android: ninguna función de navegador sin cubrir (${RIESGOS.length} revisadas).`);
