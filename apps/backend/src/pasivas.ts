import { calcularEfecto, descuentoYinYang, esEspecialidadPasiva, leerDatosTecnica, naturalezaYinYang, nivelesDeArbol, resumenPasiva, unidadesDeFicha, type Atributos } from '@shinobi/motor';

import { readdir } from 'node:fs/promises';

import { arbolDe, opcionTecnica } from './creacion.js';
import { tecnicasDe } from './documentos.js';
import { leerDoc } from './prompts.js';

/**
 * Pasivas del PJ (decisión del usuario, 8-12-2026: «números al motor, el resto
 * avisado»). Son los jutsu base marcados «Pasiva» de los árboles que tiene.
 * El motor calcula sus números con los atributos del PJ; el narrador decide
 * cuándo se cumplen las condiciones de la escena (bajo el agua, de noche…).
 * El descuento de Yin y Yang lo cobra directamente usar_tecnica. Detrás de cada
 * jutsu base van las especialidades aprendidas que actúan como pasivas.
 */
export interface PasivaPJ {
  arbol: string;
  nombre: string;
  id: string;
  /** Efecto con los números ya calculados: «4 de Velocidad - 4 de Daño». */
  efecto: string;
  descripcion: string;
  /** Una frase para el jugador (motor resumen-pasivas.ts). */
  resumen: string;
}

const ACADEMIA = ['Taijutsu', 'Defensivo', 'Bukijutsu', 'Resistencia'];
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const cadena = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

export async function pasivasDelPJ(ficha: { atributos: unknown; datos: unknown }, rutaDocs: string): Promise<PasivaPJ[]> {
  const a = (ficha.atributos ?? {}) as Partial<Atributos>;
  const atr: Atributos = { FUE: Number(a.FUE) || 0, DES: Number(a.DES) || 0, CCK: Number(a.CCK) || 0, INT: Number(a.INT) || 0 };
  const res: PasivaPJ[] = [];
  for (const x of lista((ficha.datos as { arboles?: unknown } | null)?.arboles)) {
    const o = (x ?? {}) as Record<string, unknown>;
    const nombre = cadena(o.arbol) || cadena(o.nombre);
    const documento = cadena(o.documento);
    if (!documento) continue;
    let tecnicas;
    try {
      tecnicas = tecnicasDe(`${documento}.md`, await leerDoc(rutaDocs, `${documento}.md`));
    } catch {
      continue;
    }
    // Las invocaciones tienen un jutsu base por pacto en el mismo documento: el del árbol que se tiene.
    const prefijo = ACADEMIA.includes(nombre) ? `› ${nombre} ›` : documento === 'tecnicas-invocaciones' ? `› ${nombre} (` : '';
    const delArbol = tecnicas.filter((t) => t.lugar.includes(prefijo));
    // Especialidades aprendidas que funcionan solas (motor especialidades-pasivas.ts, Ivan 13-12-2026).
    const normal = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const suyas = new Set(lista(o.especialidades).map((e) => normal(cadena(e))));
    const especiales: PasivaPJ[] = [];
    for (const t of delArbol) {
      if (!esEspecialidadPasiva(t.id) || !suyas.has(normal(t.nombre))) continue;
      const op = opcionTecnica(t);
      especiales.push({ arbol: nombre.replace(/^Clan\s+/, ''), nombre: op.nombre, id: t.id, efecto: op.efecto ? calcularEfecto(op.efecto, atr) : '', descripcion: op.descripcion, resumen: op.descripcion });
    }
    const base = delArbol.find((t) => /Jutsu base/i.test(t.lugar));
    if (!base) {
      res.push(...especiales);
      continue;
    }
    const parentesis = new RegExp(`\\((.*·\\s*${base.id})\\)`).exec(base.texto.split('\n')[0] ?? '')?.[1];
    if (!parentesis || leerDatosTecnica(parentesis)?.naturaleza !== 'Pasiva') {
      res.push(...especiales);
      continue;
    }
    const op = opcionTecnica(base);
    const yy = naturalezaYinYang(op.nombre);
    const efecto = yy
      ? `Técnicas ${yy}: −${descuentoYinYang(lista(o.ramas).map((r) => ({ nivel: Number((r as { nivel?: unknown })?.nivel) || 0 })))} de Chakra (lo cobra usar_tecnica)`
      : // Kamizuru: un enjambre más con cada nivel de su árbol (Ivan, 17-12-2026).
        [calcularEfecto(op.efecto, atr), unidadesDeFicha(op.descripcion, nivelesDeArbol(lista(o.ramas).map((r) => ({ nivel: Number((r as { nivel?: unknown })?.nivel) || 0 }))))]
          .filter(Boolean)
          .join(' - ');
    res.push({ arbol: nombre.replace(/^Clan\s+/, ''), nombre: op.nombre, id: base.id, efecto, descripcion: op.descripcion, resumen: resumenPasiva(base.id) });
    res.push(...especiales);
  }
  return res;
}

/** Para los prompts: una línea por pasiva. */
export function textoPasivas(pasivas: PasivaPJ[]): string {
  if (!pasivas.length) return 'Ninguna.';
  return pasivas.map((p) => `- ${p.nombre} (${p.arbol}, ${p.id}): ${p.efecto ? `${p.efecto}. ` : ''}${p.descripcion}`).join('\n');
}

/**
 * Jutsu base de los árboles del PJ que no son pasivos, con el Efecto calculado: el
 * motor lee de ellos lo que vale todo el combate aunque no se lancen («quien le
 * golpea cuerpo a cuerpo se hiere con sus papeles», Origami).
 */
export async function basesDelPJ(ficha: { atributos: unknown; datos: unknown }, rutaDocs: string): Promise<{ id: string; nombre: string; efecto: string }[]> {
  const a = (ficha.atributos ?? {}) as Partial<Atributos>;
  const atr: Atributos = { FUE: Number(a.FUE) || 0, DES: Number(a.DES) || 0, CCK: Number(a.CCK) || 0, INT: Number(a.INT) || 0 };
  const res: { id: string; nombre: string; efecto: string }[] = [];
  for (const x of lista((ficha.datos as { arboles?: unknown } | null)?.arboles)) {
    const o = (x ?? {}) as Record<string, unknown>;
    const documento = cadena(o.documento);
    if (!documento.startsWith('clan-')) continue;
    try {
      const base = tecnicasDe(`${documento}.md`, await leerDoc(rutaDocs, `${documento}.md`)).find((t) => /Jutsu base/i.test(t.lugar));
      if (!base) continue;
      const op = opcionTecnica(base);
      if (op.efecto) res.push({ id: base.id, nombre: op.nombre, efecto: calcularEfecto(op.efecto, atr) });
    } catch {
      continue;
    }
  }
  return res;
}

const sinTildes = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * Jutsu base del clan de un NPC (petición de Ivan, 17-12-2026: lo que dé su ficha también
 * vale para los NPC). El clan sale de su apellido o de su ficha guardada («Jin Tajuken»).
 * Con el Efecto calculado con sus atributos; `pasiva` si el jutsu base es Pasiva.
 */
export async function basesDeNPC(
  nombre: string,
  ficha: unknown,
  atr: Atributos,
  rutaDocs: string,
): Promise<{ id: string; nombre: string; efecto: string; pasiva: boolean }[]> {
  const texto = sinTildes(`${nombre} ${JSON.stringify(ficha ?? {})}`);
  const res: { id: string; nombre: string; efecto: string; pasiva: boolean }[] = [];
  let archivos: string[] = [];
  try {
    archivos = (await readdir(rutaDocs)).filter((a) => /^clan-[a-z]+-[a-z]+\.md$/.test(a));
  } catch {
    return res;
  }
  for (const archivo of archivos) {
    const clan = archivo.replace(/^clan-[a-z]+-/, '').replace(/\.md$/, '');
    if (!new RegExp(`\\b${clan}\\b`).test(texto)) continue;
    try {
      const base = tecnicasDe(archivo, await leerDoc(rutaDocs, archivo)).find((t) => /Jutsu base/i.test(t.lugar));
      if (!base) continue;
      const op = opcionTecnica(base);
      const pasiva = /\(Pasiva\b/.test(base.texto.split(/\r?\n/)[0] ?? '');
      if (op.efecto) res.push({ id: base.id, nombre: op.nombre, efecto: calcularEfecto(op.efecto, atr), pasiva });
    } catch {
      continue;
    }
  }
  return res;
}
