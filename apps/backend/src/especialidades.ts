import { REGLAS_ESPECIALIDAD } from '@shinobi/motor';

import { tecnicasPJ } from './documentos.js';

/**
 * Especialidades que tiene cada luchador, por ID, para que el motor aplique
 * solo las suyas (petición del usuario, 13-12-2026: «pero solo las que posea
 * ese PJ»). El PJ las guarda por nombre en cada árbol
 * (datos.arboles[].especialidades); un NPC, por ID o por nombre en su ficha.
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

/** En la ficha de un NPC: IDs de especialidad escritos tal cual o nombres de las que aplica el motor. */
export async function especialidadesDeNPC(ficha: unknown, rutaDocs: string): Promise<string[]> {
  const textoFicha = JSON.stringify(ficha ?? {});
  const ids = new Set((textoFicha.match(/\b[A-Z]{4}\d{3}E\b/g) ?? []).filter((id) => REGLAS_ESPECIALIDAD[id]));
  const indice = await tecnicasPJ(rutaDocs);
  const enTexto = normal(textoFicha);
  for (const id of Object.keys(REGLAS_ESPECIALIDAD)) {
    const t = indice.get(id);
    if (t && enTexto.includes(normal(t.nombre))) ids.add(id);
  }
  return [...ids];
}
