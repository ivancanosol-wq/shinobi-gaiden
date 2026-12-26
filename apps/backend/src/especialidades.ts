import { DOMINIO, ELEMENTOS_BASICOS, REGLAS_ESPECIALIDAD, type CondicionEsp } from '@shinobi/motor';

import { tecnicasPJ } from './documentos.js';

/**
 * Especialidades que tiene cada luchador, por ID, para que el motor aplique
 * solo las suyas (petición del usuario, 13-12-2026: «pero solo las que posea
 * ese PJ»). El PJ las guarda por nombre en cada árbol
 * (datos.arboles[].especialidades); un NPC, por ID o por nombre en su ficha.
 * Con ellas va el Dominio De La Forma Del Agua (TERU003R), un rasgo de los Terumi que da el jutsu de su rama 3.
 */
const ACADEMIA = ['Taijutsu', 'Defensivo', 'Bukijutsu', 'Resistencia'];
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const cadena = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const normal = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export async function especialidadesDelPJ(datos: unknown, rutaDocs: string): Promise<string[]> {
  const indice = await tecnicasPJ(rutaDocs);
  const ids = new Set<string>();
  for (const x of lista((datos as { arboles?: unknown } | null)?.arboles)) {
    const o = (x ?? {}) as Record<string, unknown>;
    const arbol = cadena(o.arbol) || cadena(o.nombre);
    const documento = `${cadena(o.documento)}.md`;
    if (documento === 'clan-kiri-terumi.md' && lista(o.ramas).some((r) => Number((r as { rama?: unknown })?.rama) === 3 && Number((r as { nivel?: unknown }).nivel) >= 1)) ids.add(DOMINIO);
    const suyas = new Set(lista(o.especialidades).map((e) => normal(cadena(e))).filter(Boolean));
    if (!suyas.size) continue;
    for (const t of indice.values()) {
      if (t.documento !== documento || !/E$/.test(t.id)) continue;
      if (ACADEMIA.includes(arbol) && !t.lugar.includes(`› ${arbol} ›`)) continue;
      if (suyas.has(normal(t.nombre))) ids.add(t.id);
    }
  }
  return [...ids];
}

/**
 * En la ficha de un NPC: IDs de especialidad escritos tal cual o sus nombres. El nombre va suelto, no
 * dentro del de otra técnica («Yūgō» en «Same No Yūgō»): se miran primero los más largos.
 */
export async function especialidadesDeNPC(ficha: unknown, rutaDocs: string): Promise<string[]> {
  const indice = await tecnicasPJ(rutaDocs);
  const textoFicha = JSON.stringify(ficha ?? {}).replace(/\\[nrt]/g, ' ');
  const ids = new Set((textoFicha.match(/\b(?:[A-Z]{3,4}\d{3}E|TERU003R)\b/g) ?? []).filter((id) => indice.has(id)));
  let enTexto = normal(textoFicha);
  const porNombre = new Map<string, string[]>();
  for (const t of indice.values()) porNombre.set(normal(t.nombre), [...(porNombre.get(normal(t.nombre)) ?? []), t.id]);
  for (const nombre of [...porNombre.keys()].sort((a, b) => b.length - a.length)) {
    if (!nombre || !enTexto.includes(nombre)) continue;
    const suelto = new RegExp(`(?<![a-z0-9])${nombre.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}(?![a-z0-9])`, 'g');
    if (!suelto.test(enTexto)) continue;
    for (const id of porNombre.get(nombre)!) if (/\d{3}E$/.test(id) || id === DOMINIO) ids.add(id);
    enTexto = enTexto.replace(suelto, '·');
  }
  return [...ids];
}

/**
 * Primer elemento (normas 10.2 y 12), para Ippan No Chikara: en el PJ, el primero
 * que aprendió; en un NPC, el primero que nombra su ficha (`textoFicha`).
 */
export function primerElementoDelPJ(datos: unknown): string | undefined {
  const e = lista((datos as { elementos?: unknown } | null)?.elementos)[0];
  return cadena(e) || cadena((e as { nombre?: unknown } | undefined)?.nombre) || undefined;
}
export function primerElementoDeNPC(ficha: unknown): string | undefined {
  const t = normal(JSON.stringify(ficha ?? {})).replace(/\bfuton/g, 'fuuton');
  return ELEMENTOS_BASICOS.map((e) => ({ e, i: t.indexOf(normal(e)) }))
    .filter((x) => x.i >= 0)
    .sort((a, b) => a.i - b.i)[0]?.e;
}

/** Si tiene ese elemento: el Sarutobi enciende su ceniza con un chasquido (Katon) y le suma Ráfaga (Fuuton). */
type ElementoCeniza = 'Katon' | 'Fuuton';
const nombra = (texto: string, e: ElementoCeniza) => new RegExp(e === 'Katon' ? '\\bkaton\\b' : '\\bfuu?ton\\b').test(texto);
export const tieneElementoPJ = (datos: unknown, e: ElementoCeniza): boolean => nombra(normal(JSON.stringify((datos as { elementos?: unknown } | null)?.elementos ?? [])), e);
/** En un NPC, si su ficha lo nombra (sin contar el nombre de estas dos técnicas, que no exigen el elemento). */
export const tieneElementoNPC = (ficha: unknown, e: ElementoCeniza): boolean =>
  nombra(normal(JSON.stringify(ficha ?? {})).replace(/katon: haisekisho|fuu?ton: fujin no jutsu/g, ''), e);

/** Macro-efecto que todo jutsu de cada elemento lleva (normas 14). */
const MACRO: Record<string, string> = { katon: 'quemadura', fuuton: 'rafaga', raiton: 'electro', suiton: 'presion' };

/**
 * Mejoras prestadas (Gōka Fūyō, Aramijutsu, Suiatsu Renkei, Kinzoku Raijutsu):
 * de entre las especialidades del PJ, la que deja usar en esta técnica las
 * mejoras de otra. Devuelve el ID de la especialidad y el de la técnica que presta.
 */
export function prestamoDeMejoras(
  especialidades: string[],
  t: { id: string; naturaleza: string; efecto: string },
): { especialidad: string; tecnica: string } | null {
  const nat = normal(t.naturaleza).replace(/futon/, 'fuuton');
  const texto = `${normal(t.efecto)} ${MACRO[nat] ?? ''}`;
  const cumple = (c: CondicionEsp) =>
    (!c.ids || c.ids.includes(t.id)) &&
    (!c.naturalezas || c.naturalezas.some((n) => normal(n) === nat)) &&
    (!c.efecto || new RegExp(`\\b${c.efecto}\\b`).test(texto));
  for (const id of especialidades) {
    const m = REGLAS_ESPECIALIDAD[id]?.mejorasDe;
    if (m && m.tecnica !== t.id && cumple(m.cond)) return { especialidad: id, tecnica: m.tecnica };
  }
  return null;
}
