import { readdir } from 'node:fs/promises';

import { leerDoc } from './prompts.js';

/**
 * Trocea los documentos de docs/ por secciones para pasar a Claude solo lo que
 * necesita en cada momento: el prompt lleva el índice y Claude pide el resto
 * con herramientas (leer_norma, leer_documento, leer_tecnica).
 */

export interface Seccion {
  /** «5.3» en las normas; en los demás documentos, el título normalizado. */
  id: string;
  titulo: string;
  /** 2 para «##», 3 para «###». */
  nivel: number;
  /** La sección completa, con su título y sus subsecciones. */
  texto: string;
}

/** Quita acentos y macrones y pasa a minúsculas: «Hyūga» → «hyuga». */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

const TITULO = /^(#{2,3})\s+(.+?)\s*$/;
const NUMERO = /^(\d+(?:\.\d+)?)\.?\s+(.*)$/;

export function trocear(texto: string): Seccion[] {
  const lineas = texto.split(/\r?\n/);
  const inicios: { linea: number; nivel: number; titulo: string }[] = [];
  let enCodigo = false;
  lineas.forEach((l, i) => {
    if (l.startsWith('```')) enCodigo = !enCodigo;
    const m = !enCodigo && TITULO.exec(l);
    if (m) inicios.push({ linea: i, nivel: m[1]!.length, titulo: m[2]! });
  });

  return inicios.map((inicio, k) => {
    // La sección acaba en el siguiente título de su nivel o superior.
    const fin = inicios.slice(k + 1).find((s) => s.nivel <= inicio.nivel)?.linea ?? lineas.length;
    const num = NUMERO.exec(inicio.titulo);
    return {
      id: num ? num[1]! : normalizar(inicio.titulo),
      titulo: num ? num[2]! : inicio.titulo,
      nivel: inicio.nivel,
      texto: lineas.slice(inicio.linea, fin).join('\n').trimEnd(),
    };
  });
}

/** Índice legible para el prompt: una línea por sección. */
export function indice(secciones: Seccion[]): string {
  return secciones
    .map((s) => `${s.nivel === 3 ? '  ' : ''}- ${/^\d/.test(s.id) ? `${s.id} ` : ''}${s.titulo}`)
    .join('\n');
}

export function buscarSeccion(secciones: Seccion[], consulta: string): Seccion | undefined {
  const q = normalizar(consulta).replace(/^(normas|seccion|sección)\s+/, '');
  return (
    secciones.find((s) => s.id === q) ??
    secciones.find((s) => normalizar(s.titulo) === q) ??
    secciones.find((s) => normalizar(s.titulo).includes(q))
  );
}

const troceados = new Map<string, Seccion[]>();

export async function seccionesDe(rutaDocs: string, documento: string): Promise<Seccion[]> {
  let s = troceados.get(documento);
  if (!s) {
    s = trocear(await leerDoc(rutaDocs, documento));
    troceados.set(documento, s);
  }
  return s;
}

// ---------------------------------------------------------------------------
// Técnicas por ID (por ejemplo HYUG101B, INGA001R)
// ---------------------------------------------------------------------------

export interface Tecnica {
  id: string;
  nombre: string;
  documento: string;
  /** Dónde está dentro del documento: árbol y rama. */
  lugar: string;
  texto: string;
}

const ID_TECNICA = /·\s*([A-Z]{3,4}\d{3}[A-Z])\b/;

export function tecnicasDe(documento: string, texto: string): Tecnica[] {
  const lineas = texto.split(/\r?\n/);
  const tecnicas: Tecnica[] = [];
  const titulos: string[] = [];
  lineas.forEach((l, i) => {
    const t = /^(#{1,3})\s+(.+)$/.exec(l);
    if (t) titulos.splice(t[1]!.length - 1, Infinity, t[2]!.trim());
    const m = /^- \*\*(.+?)\*\*/.exec(l);
    const id = m && ID_TECNICA.exec(l);
    if (!m || !id) return;
    let fin = i + 1;
    while (fin < lineas.length && /^\s+\S/.test(lineas[fin]!)) fin++;
    tecnicas.push({
      id: id[1]!,
      nombre: m[1]!,
      documento,
      lugar: titulos.filter(Boolean).join(' › '),
      texto: lineas.slice(i, fin).join('\n'),
    });
  });
  return tecnicas;
}

let indiceTecnicas: Map<string, Tecnica> | null = null;

/** Documentos de técnicas que puede leer un PJ (no tecnicas-npc.md, normas 17). */
export function esDocumentoDeTecnicasPJ(nombre: string): boolean {
  return /^(clan-.+|elemento-.+|tecnicas-(academia|aldeas|generales|invocaciones|senjutsu))\.md$/.test(nombre);
}

export async function tecnicasPJ(rutaDocs: string): Promise<Map<string, Tecnica>> {
  if (!indiceTecnicas) {
    const archivos = (await readdir(rutaDocs)).filter(esDocumentoDeTecnicasPJ).sort();
    const mapa = new Map<string, Tecnica>();
    for (const a of archivos) {
      for (const t of tecnicasDe(a, await leerDoc(rutaDocs, a))) mapa.set(t.id, t);
    }
    indiceTecnicas = mapa;
  }
  return indiceTecnicas;
}

export const DOC_NPC = 'tecnicas-npc.md';
let indiceNPC: Map<string, Tecnica> | null = null;
/** Técnicas que solo usan los NPC (clanes errantes y aldeas menores, normas 17). El PJ no las lanza ni las lee. */
export async function tecnicasSoloNPC(rutaDocs: string): Promise<Map<string, Tecnica>> {
  indiceNPC ??= new Map(tecnicasDe(DOC_NPC, await leerDoc(rutaDocs, DOC_NPC)).map((t) => [t.id, t]));
  return indiceNPC;
}

/** Texto de una rama («#### Rama 2») del clan («### Hyōten») en tecnicas-npc.md. */
export async function ramaDeNPC(rutaDocs: string, clan: string, rama: number): Promise<string | null> {
  const bloque = (await leerDoc(rutaDocs, DOC_NPC)).split(/^### /m).find((b) => b.split(/\r?\n/)[0]!.trim() === clan);
  return bloque?.split(/^#### /m).find((b) => b.startsWith(`Rama ${rama}`)) ?? null;
}
