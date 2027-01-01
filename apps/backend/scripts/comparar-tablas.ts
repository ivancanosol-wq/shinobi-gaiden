/**
 * Compara las tablas del motor (docs/revision/motor/*.json) con lo que hoy se lee del texto de las
 * técnicas: Chakra, Chakra por turno, nivel y mejoras. Solo lista diferencias; no cambia nada.
 * Uso: cd apps/backend && npx tsx scripts/comparar-tablas.ts [taijutsu bukijutsu …]
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { leerCosteTecnica, leerDatosTecnica, leerEfecto, numeroDeNivel, parentesisDe, type SeccionTabla } from '@shinobi/motor';

import { tecnicasPJ } from '../src/documentos.js';
import { mejorasAcademia } from '../src/mejoras.js';

const docs = fileURLToPath(new URL('../../../docs', import.meta.url));
const secciones = process.argv.slice(2).length ? process.argv.slice(2) : ['taijutsu', 'bukijutsu', 'defensivo', 'resistencia'];
const todas = await tecnicasPJ(docs);
const normal = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
let mira = 0;
const dif: string[] = [];
for (const s of secciones) {
  const datos = JSON.parse(readFileSync(`${docs}/revision/motor/${s}.json`, 'utf8')) as SeccionTabla[];
  for (const parte of datos) {
    for (const t of parte.tecnicas) {
      // Las acciones y las pasivas separadas (…P) son nuevas: no están en el texto con su propio ID.
      const doc = t.id ? todas.get(t.id) : undefined;
      if (!doc) {
        if (t.id && !t.id.endsWith('P')) dif.push(`${t.id} ${t.nombre}: no está en los documentos`);
        continue;
      }
      const d = leerDatosTecnica(parentesisDe(doc.texto.split('\n')[0]!, t.id)!)!;
      const pares: [string, number, number][] = [
        ['Chakra', d.coste.activacion ?? 0, Number(t.preguntas['¿Cuánto Chakra?'])],
        ['Chakra por turno', d.coste.porTurno ?? 0, Number(t.preguntas['¿Cuánto Chakra por turno?'])],
        ['nivel', numeroDeNivel(d.nivel), numeroDeNivel(t.preguntas['¿Qué nivel?']!)],
      ];
      for (const [que, texto, tabla] of pares) {
        mira += 1;
        if (texto !== tabla) dif.push(`${t.id} ${t.nombre}: ${que} ${texto} en el texto y ${tabla} en la tabla`);
      }
    }
    const rama = Number(/Rama (\d)/.exec(parte.rama)?.[1]);
    if (!rama) continue;
    const nombre = s[0]!.toUpperCase() + s.slice(1);
    const linea = (nivel: string, chakra: number | null, formula: string | null) => `[${formula}] nivel ${numeroDeNivel(nivel)}, ${chakra} de Chakra`;
    const delTexto = (await mejorasAcademia(docs, nombre, rama)).map((m) => linea(m.nivel, leerCosteTecnica(m.coste).activacion, /\[\+?([^\]]+)\]/.exec(m.efecto)?.[1] ?? null)).sort();
    const deTabla = parte.mejoras.flatMap((m) => Array.from({ length: Number(m.cuantas) }, () => linea(m.nivel, Number(m.chakra), leerEfecto(m['¿Qué efecto?']).formula))).sort();
    mira += deTabla.length;
    if (normal(delTexto.join(' | ')) !== normal(deTabla.join(' | '))) dif.push(`${nombre}, mejoras de la rama ${rama}:\n    texto: ${delTexto.join(' | ')}\n    tabla: ${deTabla.join(' | ')}`);
  }
}
console.log(`${mira} datos comparados, ${dif.length} distintos.`);
for (const x of dif) console.log(`- ${x}`);
