import { readdir } from 'node:fs/promises';

import { maximoDeUnidades, calcularEfecto, descuentoYinYang, resistenciasDeFicha, esEspecialidadPasiva, leerDatosTecnica, naturalezaYinYang, parentesisDe, nivelesDeArbol, resumenPasiva, unidadesDeFicha, type Atributos } from '@shinobi/motor';

import { arbolDe, opcionTecnica } from './creacion.js';
import { tecnicasDe, tecnicasPJ, tecnicasSoloNPC } from './documentos.js';
import { leerDoc } from './prompts.js';

/**
 * Pasivas del PJ (decisión del usuario, 8-12-2026: «números al motor, el resto
 * avisado»). Son los jutsu base marcados «Pasiva» de los árboles que tiene.
 * El motor calcula sus números con los atributos del PJ; el narrador decide
 * la escena (momento y medio) en el combate; el motor aplica las de escena (Ivan, 18-12-2026).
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
    const parentesis = parentesisDe(base.texto.split('\n')[0] ?? '', base.id);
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

/** «4 de Daño - 2 de Sangrado» → efectos con valor (los ya calculados de una pasiva o un jutsu base). */
export function efectosDeTexto(efecto: string): { valor: number; tipo: string }[] {
  return efecto.split(/\s+-\s+/).map((parte) => /^(\d+)\s+(.+)$/.exec(parte.trim())).filter((m): m is RegExpExecArray => !!m).map((m) => ({ valor: Number(m[1]), tipo: m[2]! }));
}

/** «Hōzuki» y «hozuki», «Fūma» y «fuuma»: el mismo clan. */
const apellido = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/uu/g, 'u').replace(/ou/g, 'o');

/**
 * Documento del clan de un NPC («clan-kumo-tajuken»): por su apellido, que es el del
 * clan (fichas-npc.md), o por un ID de las técnicas del clan en su ficha. Que las
 * notas solo nombren al clan no basta: pueden hablar de otro.
 */
export async function clanDeNPC(nombre: string, ficha: unknown, rutaDocs: string): Promise<string | null> {
  const docs = (await readdir(rutaDocs)).filter((a) => /^clan-[a-z]+-.+\.md$/.test(a)).map((a) => a.slice(0, -3));
  const palabras = nombre.trim().split(/\s+/);
  const anotado = cadena((ficha as { clan?: unknown } | null | undefined)?.clan).replace(/^clan\s+/i, '');
  const suyo = apellido(anotado || (palabras.length > 1 ? palabras[palabras.length - 1]! : ''));
  const porApellido = docs.find((d) => suyo && apellido(d.replace(/^clan-[a-z]+-/, '')) === suyo);
  if (porApellido) return porApellido;
  const ids = JSON.stringify(ficha ?? {}).match(/\b[A-Z]{3,4}\d{3}[BRE]\b/g) ?? [];
  if (!ids.length) return null;
  const indice = await tecnicasPJ(rutaDocs);
  for (const id of ids) {
    const doc = indice.get(id)?.documento;
    if (doc?.startsWith('clan-')) return doc.replace(/\.md$/, '');
  }
  return null;
}

/**
 * Resistencias de ficha de un luchador (normas 14): las de sus pasivas y las del jutsu
 * base de Tajuken y Konjiki, que no es «Pasiva» pero vale siempre (Ivan, 17-12-2026).
 */
export async function resistenciasDe(ficha: { atributos: unknown; datos: unknown }, rutaDocs: string): Promise<ReturnType<typeof resistenciasDeFicha>> {
  const pasivas = (await pasivasDelPJ(ficha, rutaDocs)).flatMap((x) => efectosDeTexto(x.efecto));
  const bases = (await basesDelPJ(ficha, rutaDocs)).flatMap((x) => efectosDeTexto(x.efecto));
  return resistenciasDeFicha([...pasivas, ...bases.filter((e) => /^de resistencia a (bukijutsu|cortes y clavadas)$/i.test(e.tipo))]);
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

/**
 * Jutsu base del clan de un NPC (petición de Ivan, 17-12-2026: lo que dé su ficha también
 * vale para los NPC). El clan sale de su apellido o de su ficha guardada (clanDeNPC).
 * Con el Efecto calculado con sus atributos; `pasiva` si el jutsu base es Pasiva.
 */
/**
 * Enjambres de un NPC (Ivan, 18-12-2026: todo NPC de clan tiene su jutsu base, así que
 * al menos el primero): los de su jutsu base con los niveles de árbol de su ficha
 * guardada (`arboles` con `ramas` y `nivel`), o 0 niveles si no los tiene.
 */
export function enjambresDeNPC(bases: { efecto: string; descripcion: string }[], ficha: unknown): number | null {
  const arboles = lista((ficha as { arboles?: unknown } | null)?.arboles);
  const niveles = arboles.reduce<number>((s, a) => s + nivelesDeArbol(lista((a as { ramas?: unknown })?.ramas).map((x) => ({ nivel: Number((x as { nivel?: unknown })?.nivel) || 0 }))), 0);
  return maximoDeUnidades('enjambre', bases.map((b) => ({ efecto: [b.efecto, unidadesDeFicha(b.descripcion, niveles)].filter(Boolean).join(' - '), descripcion: b.descripcion })));
}

/** El nivel de rama más alto que la ficha guardada de un NPC tiene en un árbol (Kikou, clima.ts del motor); 0 si no lo dice. */
export function nivelDelArbolNPC(ficha: unknown, arbol: string): number {
  const a = lista((ficha as { arboles?: unknown } | null)?.arboles).filter((x) => JSON.stringify(x).toLowerCase().includes(arbol.toLowerCase()));
  return Math.max(0, ...a.flatMap((x) => lista((x as { ramas?: unknown })?.ramas).map((r) => Number((r as { nivel?: unknown })?.nivel) || 0)));
}

/** Ninja de Yukigakure: su clan o apellido es Hyōten, o su ficha lleva una técnica del árbol. */
const esHyoten = (nombre: string, ficha: unknown) =>
  /\bhyoten\b/.test(apellido(`${nombre} ${cadena((ficha as { clan?: unknown } | null | undefined)?.clan)}`)) || /\bHYOT\d{3}[BRE]\b/.test(JSON.stringify(ficha ?? {}));

/** Tenrō de Kusagakure, igual: tienen Kaigan (TENR101B). */
export const esTenro = (nombre: string, ficha: unknown): boolean =>
  /\btenro\b/.test(apellido(`${nombre} ${cadena((ficha as { clan?: unknown } | null | undefined)?.clan)}`)) || /\bTENR\d{3}[BRE]\b/.test(JSON.stringify(ficha ?? {}));

/** La aldea de un NPC: la de su ficha o la de su clan. */
export async function aldeaDeNPC(nombre: string, ficha: unknown, rutaDocs: string): Promise<string | undefined> {
  const suya = cadena((ficha as { aldea?: unknown } | null | undefined)?.aldea).toLowerCase();
  return suya || /^clan-([a-z]+)-/.exec((await clanDeNPC(nombre, ficha, rutaDocs)) ?? '')?.[1];
}

/** Tenkkenro (SUNDOT): quien lo sabe usa jutsus de arena, sin ser Jiki (arena.ts del motor). */
export const usaTenkkenro = (ficha: unknown): { id: string; efectos: [] }[] =>
  /\bSUNDOT\b|Tenkkenro/i.test(JSON.stringify(ficha ?? {})) ? [{ id: 'SUNDOT', efectos: [] }] : [];

export async function basesDeNPC(
  nombre: string,
  ficha: unknown,
  atr: Atributos,
  rutaDocs: string,
): Promise<{ id: string; nombre: string; efecto: string; pasiva: boolean; descripcion: string }[]> {
  const documento = await clanDeNPC(nombre, ficha, rutaDocs);
  // Yukigakure (Hyōten) no tiene documento de clan: su jutsu base está en tecnicas-npc.md (Ivan, 22-12-2026).
  const base = documento
    ? tecnicasDe(`${documento}.md`, await leerDoc(rutaDocs, `${documento}.md`)).find((t) => /Jutsu base/i.test(t.lugar))
    : esHyoten(nombre, ficha)
      ? (await tecnicasSoloNPC(rutaDocs)).get('HYOT101B')
      : undefined;
  if (!base) return [];
  const op = opcionTecnica(base);
  const pasiva = /\(Pasiva\b/.test(base.texto.split(/\r?\n/)[0] ?? '');
  return op.efecto || op.descripcion ? [{ id: base.id, nombre: op.nombre, efecto: op.efecto ? calcularEfecto(op.efecto, atr) : '', pasiva, descripcion: op.descripcion }] : [];
}
