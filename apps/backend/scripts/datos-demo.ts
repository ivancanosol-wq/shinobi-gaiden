/**
 * Genera los datos de la demo web de la app (apps/mobile/src/api/demo/datos-demo.json)
 * a partir de docs/, con el mismo código que usa el servidor. Así la demo
 * enseña siempre las normas, técnicas, objetos y opciones de creación actuales.
 *
 * Uso (desde apps/backend): npx tsx scripts/datos-demo.ts
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { opcionesCreacion } from '../src/creacion.js';
import { catalogoTecnicas, documentoTecnicas } from '../src/tecnicas.js';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '../../..');
const docs = path.join(raiz, 'docs');
const salida = path.join(raiz, 'apps/mobile/src/api/demo/datos-demo.json');

const categorias = await catalogoTecnicas(docs);
const documentos: Record<string, unknown> = {};
for (const c of categorias) {
  for (const g of c.grupos) {
    for (const e of g.entradas) {
      const clave = `${e.documento}|${e.parte ?? ''}`;
      if (clave in documentos) continue;
      documentos[clave] = await documentoTecnicas(docs, e.documento, e.parte);
    }
  }
}

const datos = {
  normas: await readFile(path.join(docs, 'normas-jugador.md'), 'utf8'),
  objetos: await readFile(path.join(docs, 'objetos.md'), 'utf8'),
  tecnicas: { categorias, documentos },
  opcionesCreacion: await opcionesCreacion(docs),
};
await writeFile(salida, JSON.stringify(datos));
console.log(`Escrito ${path.relative(raiz, salida)}: ${Object.keys(documentos).length} listas de técnicas.`);
