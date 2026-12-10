import { readdir } from 'node:fs/promises';

import { normalizar } from './documentos.js';
import { leerDoc } from './prompts.js';

/**
 * Lista de técnicas (app.md 8): botones por categoría hasta la lista. Todo sale
 * de los documentos de técnicas de docs/, así que si cambian las técnicas no
 * hay que tocar código. No se enseñan tecnicas-npc.md ni personajes-del-mundo.md.
 *
 * - `catalogoTecnicas()` da las categorías y, en cada una, las entradas (un
 *   documento entero o una parte «##» de él, como un árbol de academia o una
 *   aldea).
 * - `documentoTecnicas()` trocea esa entrada en secciones («Jutsu base del
 *   árbol», «Rama 1»…) con las técnicas ya separadas: nombre, datos (tipo,
 *   nivel, coste, ID) y el resto en Markdown.
 */

export type IdCategoria = 'academia' | 'generales' | 'clan' | 'aldeas' | 'elementales' | 'invocaciones';

export interface EntradaCatalogo {
  documento: string;
  /** Título de la parte «##» del documento; sin parte, el documento entero. */
  parte?: string;
  titulo: string;
  subtitulo?: string;
}

export interface CategoriaCatalogo {
  id: IdCategoria;
  titulo: string;
  grupos: { titulo?: string; entradas: EntradaCatalogo[] }[];
}

export interface TecnicaCatalogo {
  tipo: 'tecnica';
  nombre: string;
  /** Lo que va entre paréntesis, troceado: «Yin», «Nivel 1», «40 de Chakra»… */
  datos: string[];
  id: string | null;
  /** Descripción, efecto, tablas de niveles y variantes, en Markdown. */
  cuerpo: string;
}

export type BloqueDocumento = TecnicaCatalogo | { tipo: 'texto'; texto: string };

export interface SeccionDocumento {
  titulo: string;
  /** 2 = encabezado de grupo («##»); 3 = sección plegable («###»). */
  nivel: 2 | 3;
  bloques: BloqueDocumento[];
}

export interface DocumentoTecnicas {
  titulo: string;
  /** Texto antes de la primera sección (formato, reglas cortas). */
  intro: string;
  secciones: SeccionDocumento[];
}

/** Documentos de técnicas que puede ver el jugador (app.md 8). */
export function esDocumentoCatalogo(nombre: string): boolean {
  return /^(clan-[a-z]+-[a-z]+|elemento-[a-z]+|tecnicas-(academia|aldeas|generales|invocaciones|senjutsu))$/.test(nombre);
}

const ALDEAS = ['konoha', 'kiri', 'suna', 'iwa', 'kumo'] as const;
const NOMBRE_ALDEA: Record<string, string> = { konoha: 'Konoha', kiri: 'Kiri', suna: 'Suna', iwa: 'Iwa', kumo: 'Kumo' };
const ORDEN_ELEMENTOS = ['katon', 'suiton', 'doton', 'fuuton', 'raiton', 'yin', 'yang'];

const primeraMayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function tituloH1(texto: string): string {
  return /^#\s+(.+)$/m.exec(texto)?.[1]?.trim() ?? '';
}

function titulosH2(texto: string): string[] {
  return [...texto.matchAll(/^##\s+(.+?)\s*$/gm)].map((m) => m[1]!);
}

/** «Gama (sapos del Monte Myōboku)» → título «Gama», subtítulo «sapos del Monte Myōboku». */
function partirParentesis(t: string): { titulo: string; subtitulo?: string } {
  const m = /^(.+?)\s*\((.+)\)$/.exec(t);
  return m ? { titulo: m[1]!, subtitulo: m[2]! } : { titulo: t };
}

let catalogo: CategoriaCatalogo[] | null = null;

export async function catalogoTecnicas(rutaDocs: string): Promise<CategoriaCatalogo[]> {
  if (catalogo) return catalogo;
  const archivos = (await readdir(rutaDocs))
    .filter((a) => a.endsWith('.md'))
    .map((a) => a.slice(0, -3))
    .filter(esDocumentoCatalogo);
  const hay = (d: string) => archivos.includes(d);
  const texto = (d: string) => leerDoc(rutaDocs, `${d}.md`);

  // Academia: los cuatro árboles iniciales, cada uno una parte del documento.
  const academia: EntradaCatalogo[] = hay('tecnicas-academia')
    ? titulosH2(await texto('tecnicas-academia')).map((t) => ({ documento: 'tecnicas-academia', parte: t, titulo: t }))
    : [];

  // Clan: las aldeas y dentro sus clanes («# Clan Uchiha (Konoha)» → «Uchiha»).
  const clanes: CategoriaCatalogo['grupos'] = [];
  for (const aldea of ALDEAS) {
    const entradas: EntradaCatalogo[] = [];
    for (const d of archivos.filter((a) => a.startsWith(`clan-${aldea}-`)).sort()) {
      const h1 = tituloH1(await texto(d));
      const titulo = h1.replace(/^Clan\s+/, '').replace(/\s*\(.+\)$/, '') || primeraMayuscula(d.split('-')[2]!);
      entradas.push({ documento: d, titulo });
    }
    if (entradas.length) clanes.push({ titulo: NOMBRE_ALDEA[aldea], entradas });
  }

  // Aldeas: una parte de tecnicas-aldeas.md por aldea.
  const aldeas: EntradaCatalogo[] = hay('tecnicas-aldeas')
    ? titulosH2(await texto('tecnicas-aldeas'))
        .filter((t) => ALDEAS.includes(normalizar(t) as (typeof ALDEAS)[number]))
        .map((t) => ({ documento: 'tecnicas-aldeas', parte: t, titulo: t }))
    : [];

  // Elementales: los siete elementos, en el orden de las normas (12).
  const elementos: EntradaCatalogo[] = archivos
    .filter((a) => a.startsWith('elemento-'))
    .sort((a, b) => ORDEN_ELEMENTOS.indexOf(a.slice(9)) - ORDEN_ELEMENTOS.indexOf(b.slice(9)))
    .map((d) => ({ documento: d, titulo: primeraMayuscula(d.slice(9)) }));

  // Invocaciones (un pacto por parte, más las reglas) y Senjutsu.
  const invocaciones: EntradaCatalogo[] = hay('tecnicas-invocaciones')
    ? titulosH2(await texto('tecnicas-invocaciones')).map((t) =>
        /^reglas/i.test(t)
          ? { documento: 'tecnicas-invocaciones', parte: t, titulo: 'Reglas de las invocaciones' }
          : { documento: 'tecnicas-invocaciones', parte: t, ...partirParentesis(t) },
      )
    : [];

  const general = (d: string, titulo: string): EntradaCatalogo[] => (hay(d) ? [{ documento: d, titulo }] : []);

  catalogo = [
    { id: 'academia', titulo: 'Academia', grupos: [{ entradas: academia }] },
    { id: 'generales', titulo: 'Generales', grupos: [{ entradas: general('tecnicas-generales', 'Técnicas generales') }] },
    { id: 'clan', titulo: 'Clan', grupos: clanes },
    { id: 'aldeas', titulo: 'Aldeas', grupos: [{ entradas: aldeas }] },
    { id: 'elementales', titulo: 'Elementales', grupos: [{ entradas: elementos }] },
    {
      id: 'invocaciones',
      titulo: 'Invocaciones y Senjutsu',
      grupos: [
        { titulo: 'Pactos de invocación', entradas: invocaciones },
        { titulo: 'Senjutsu', entradas: general('tecnicas-senjutsu', 'Senjutsu (Modo Sennin)') },
      ],
    },
  ];
  return catalogo;
}

// ---------------------------------------------------------------------------
// Un documento troceado en secciones y técnicas
// ---------------------------------------------------------------------------

/** «- **Nombre** (Yin · Nivel 1 · 40 de Chakra | 30 por Turno · UCHI101B)», a veces con texto detrás. */
const INICIO_TECNICA = /^- \*\*(.+?)\*\*\s*\(/;
const ID = /^[A-Z]{3,}(\d{3}[A-Z])?$/;
const NOTA_INTERNA = /^\*[^*]+\*$/;

/** Nombre, lo de dentro del paréntesis (respetando paréntesis anidados) y lo que va detrás. */
function leerLineaTecnica(linea: string): { nombre: string; datos: string; resto: string } | null {
  const m = INICIO_TECNICA.exec(linea);
  if (!m) return null;
  let nivel = 1;
  let k = m[0].length;
  for (; k < linea.length && nivel > 0; k++) {
    if (linea[k] === '(') nivel++;
    else if (linea[k] === ')') nivel--;
  }
  if (nivel > 0) return null;
  const datos = linea.slice(m[0].length, k - 1);
  if (!datos.includes('·')) return null;
  let resto = linea.slice(k).replace(/^[\s.:—–-]+/, '').trim();
  // Una nota entera en cursiva detrás de los datos es una aclaración del documento
  // (p. ej. de dónde sale el nombre): la lee el narrador, pero no la ve el jugador.
  if (NOTA_INTERNA.test(resto)) resto = '';
  return { nombre: m[1]!, datos, resto };
}

/** Quita la sangría de la técnica; las tablas se pegan al margen para el Markdown de la app. */
function sinSangria(lineas: string[]): string {
  return lineas
    .map((l) => (/^\s+\|/.test(l) ? l.trimStart() : l.replace(/^ {2}/, '')))
    .join('\n')
    .trim();
}

function trocearBloques(lineas: string[]): BloqueDocumento[] {
  const bloques: BloqueDocumento[] = [];
  let texto: string[] = [];
  const cerrarTexto = () => {
    const t = texto.join('\n').trim();
    if (t) bloques.push({ tipo: 'texto', texto: t });
    texto = [];
  };
  let i = 0;
  while (i < lineas.length) {
    const t = leerLineaTecnica(lineas[i]!);
    if (!t) {
      texto.push(lineas[i]!);
      i++;
      continue;
    }
    cerrarTexto();
    // El cuerpo son las líneas con sangría que siguen (con líneas en blanco entre medias).
    let fin = i + 1;
    while (fin < lineas.length && (/^\s+\S/.test(lineas[fin]!) || (!lineas[fin]!.trim() && /^\s+\S/.test(lineas[fin + 1] ?? '')))) fin++;
    const partes = t.datos.split(/\s*[·|]\s*/).filter(Boolean);
    const posId = partes.findIndex((p) => ID.test(p));
    const id = posId >= 0 ? partes.splice(posId, 1)[0]! : null;
    const cuerpo = sinSangria(lineas.slice(i + 1, fin));
    bloques.push({ tipo: 'tecnica', nombre: t.nombre, datos: partes, id, cuerpo: [t.resto, cuerpo].filter(Boolean).join('\n\n') });
    i = fin;
  }
  cerrarTexto();
  return bloques;
}

export async function documentoTecnicas(rutaDocs: string, documento: string, parte?: string): Promise<DocumentoTecnicas | null> {
  if (!esDocumentoCatalogo(documento)) return null;
  let texto: string;
  try {
    texto = await leerDoc(rutaDocs, `${documento}.md`);
  } catch {
    return null;
  }
  let lineas = texto.split(/\r?\n/);
  let titulo = tituloH1(texto);

  if (parte) {
    const buscada = normalizar(parte);
    const inicio = lineas.findIndex((l) => /^##\s/.test(l) && normalizar(l.replace(/^##\s+/, '')) === buscada);
    if (inicio < 0) return null;
    const fin = lineas.findIndex((l, k) => k > inicio && /^#{1,2}\s/.test(l));
    titulo = lineas[inicio]!.replace(/^##\s+/, '').trim();
    lineas = lineas.slice(inicio + 1, fin < 0 ? undefined : fin);
  }

  const secciones: SeccionDocumento[] = [];
  const intro: string[] = [];
  let actual: { titulo: string; nivel: 2 | 3; lineas: string[] } | null = null;
  const cerrar = () => {
    if (actual) secciones.push({ titulo: actual.titulo, nivel: actual.nivel, bloques: trocearBloques(actual.lineas) });
  };
  for (const l of lineas) {
    if (/^#\s/.test(l)) continue;
    const h = /^(#{2,3})\s+(.+?)\s*$/.exec(l);
    if (h) {
      cerrar();
      actual = { titulo: h[2]!, nivel: h[1]!.length as 2 | 3, lineas: [] };
      continue;
    }
    if (actual) actual.lineas.push(l);
    else intro.push(l);
  }
  cerrar();

  return { titulo, intro: intro.join('\n').trim(), secciones };
}
