/**
 * Genera los datos de la demo web de la app (apps/mobile/src/api/demo/datos-demo.json)
 * a partir de docs/, con el mismo código que usa el servidor. Así la demo
 * enseña siempre las normas, técnicas, objetos y opciones de creación actuales.
 *
 * Uso (desde apps/backend): npx tsx scripts/datos-demo.ts
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { familiasDeInvocacion, tecnicasDeAldea, tecnicasGenerales } from '../src/aprendizaje.js';
import { opcionesCreacion } from '../src/creacion.js';
import { detalleRama } from '../src/reparto.js';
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

// Reparto al subir de nivel: mejoras y especialidades de cada rama de academia y de clan, por «árbol|rama».
const ramas: Record<string, unknown> = {};
for (const arbol of ['Taijutsu', 'Defensivo', 'Bukijutsu', 'Resistencia']) {
  for (const r of [1, 2, 3]) ramas[`${arbol}|${r}`] = await detalleRama(docs, 'tecnicas-academia', arbol, r);
}
for (const archivo of (await readdir(docs)).filter((f) => /^clan-.*\.md$/.test(f))) {
  const titulo = /^#\s+(.+?)\s*(\(|$)/m.exec(await readFile(path.join(docs, archivo), 'utf8'))?.[1]?.trim();
  if (!titulo) continue;
  for (const r of [1, 2, 3]) ramas[`${titulo}|${r}`] = await detalleRama(docs, archivo.replace(/\.md$/, ''), titulo, r);
}

// Misión de aprendizaje: ramas de Yin, Yang y los 5 elementos, y técnicas de aldea y generales.
for (const e of ['Yin', 'Yang', 'Katon', 'Suiton', 'Doton', 'Fuuton', 'Raiton']) {
  for (const r of [1, 2, 3]) ramas[`${e}|${r}`] = await detalleRama(docs, `elemento-${e.toLowerCase()}`, e, r);
}
// Pactos de invocación (normas 11): en la demo salen bloqueados porque no hay titulares guardados.
const pactos = await familiasDeInvocacion(docs);
for (const f of pactos) {
  for (const r of [1, 2, 3]) ramas[`${f}|${r}`] = await detalleRama(docs, 'tecnicas-invocaciones', f, r);
}
const aprendizaje = {
  pactos,
  aldeas: Object.fromEntries(
    await Promise.all(['KONOHA', 'SUNA', 'KIRI', 'IWA', 'KUMO'].map(async (a) => [a, await tecnicasDeAldea(docs, a)])),
  ),
  generales: await tecnicasGenerales(docs),
};

const datos = {
  normas: await readFile(path.join(docs, 'normas-jugador.md'), 'utf8'),
  objetos: await readFile(path.join(docs, 'objetos.md'), 'utf8'),
  tecnicas: { categorias, documentos },
  opcionesCreacion: await opcionesCreacion(docs),
  ramas,
  aprendizaje,
};
await writeFile(salida, JSON.stringify(datos));
console.log(`Escrito ${path.relative(raiz, salida)}: ${Object.keys(documentos).length} listas de técnicas.`);
