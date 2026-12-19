/**
 * Fichas de los NPC en escena sin consultar_npc (decisión de Ivan, 19-12-2026).
 *
 * En la última partida, el narrador pedía consultar_npc en 21 de 32 respuestas, y cada
 * vez era una ronda más (otra petición que relee todo el prompt). Ahora el servidor
 * detecta los NPC importantes guardados que se nombran en el mensaje del jugador o en la
 * última narración y le pasa su ficha y sus hechos en el contexto. Con el contexto por
 * cambios (contexto-narrador.ts) cada ficha va una vez y se queda; si cambia (Vínculo,
 * un hecho nuevo), solo va la línea que cambia. consultar_npc sigue para los que no
 * se detecten (un NPC que el narrador saca por sorpresa).
 *
 * Detección (Ivan pidió que fuera buena): el nombre completo, el nombre de pila, el
 * apellido si no lo comparte con otro NPC ni con el PJ, los alias que el narrador
 * guardó con guardar_npc («papá», «el viejo», «sensei»), el parentesco escrito en su
 * descripción («padre del PJ» o «padre de Kenji» → «padre», «papá») y su papel (el maestro del equipo,
 * «sensei»; los compañeros, «compañero»). Sin mayúsculas ni tildes.
 */
import type { NpcSesion } from './datos-sesion.js';
import { tratoPorVinculo } from '@shinobi/motor';

/** Parentescos y cómo se le puede llamar. */
const PARENTESCOS: Record<string, string[]> = {
  padre: ['padre', 'papa', 'papi', 'mi viejo'],
  madre: ['madre', 'mama', 'mami'],
  hermano: ['hermano', 'hermanito', 'nii-san', 'niisan', 'onii-san', 'aniki'],
  hermana: ['hermana', 'hermanita', 'nee-san', 'neesan', 'onee-san'],
  abuelo: ['abuelo', 'abuelito', 'jii-san', 'ojii-san'],
  abuela: ['abuela', 'abuelita', 'baa-san', 'obaa-san'],
  tio: ['tio'],
  tia: ['tia'],
  primo: ['primo'],
  prima: ['prima'],
  hijo: ['hijo'],
  hija: ['hija'],
};

/** Cómo se suele llamar a cada papel. */
const POR_PAPEL: Record<string, string[]> = {
  maestro_equipo: ['sensei', 'maestro del equipo', 'maestra del equipo', 'nuestro maestro', 'nuestra maestra', 'jonin del equipo'],
  maestro_clan: ['maestro del clan', 'maestra del clan'],
  companero_equipo: ['companero de equipo', 'companera de equipo', 'mis companeros', 'el equipo', 'mi equipo'],
};

/** Quita mayúsculas y tildes (Ryōko → ryoko). */
export function normalizar(t: string): string {
  return t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Formas en que se puede nombrar a un NPC. */
export interface PJ {
  nombre: string;
  clan: string;
}

export function aliasDe(npc: NpcSesion, todos: NpcSesion[], pj: PJ = { nombre: '', clan: '' }): string[] {
  const alias = new Set<string>();
  const nombre = normalizar(npc.nombre).trim();
  alias.add(nombre);
  const partes = nombre.split(/\s+/).filter((p) => p.length >= 3);
  if (partes[0]) alias.add(partes[0]);
  // El apellido solo si nadie más lo lleva (en un clan se repite).
  const apellido = partes.length > 1 ? partes.at(-1)! : null;
  if (apellido && apellido !== normalizar(pj.clan) && !todos.some((o) => o.id !== npc.id && normalizar(o.nombre).split(/\s+/).includes(apellido))) {
    alias.add(apellido);
  }
  const guardados = npc.ficha.alias;
  if (Array.isArray(guardados)) {
    for (const a of guardados) {
      if (typeof a !== 'string' || !a.trim()) continue;
      const x = normalizar(a).trim();
      alias.add(x);
      // «el viejo» también como «al viejo» y «del viejo».
      if (x.startsWith('el ')) for (const p of ['al ', 'del ']) alias.add(p + x.slice(3));
    }
  }
  // Parentesco con el PJ, si su descripción lo dice («padre del PJ», «madre de Kenji»).
  const desc = normalizar(typeof npc.ficha.descripcion === 'string' ? npc.ficha.descripcion : '');
  const pila = normalizar(pj.nombre).split(/\s+/)[0] ?? '';
  for (const [p, formas] of Object.entries(PARENTESCOS)) {
    const delPJ = `\\b${p}\\s+(del|de la)\\s+(pj|protagonista)\\b` + (pila.length >= 3 ? `|\\b${p}\\s+de\\s+${pila}\\b` : '');
    if (new RegExp(delPJ).test(desc)) {
      for (const f of formas) alias.add(f);
    }
  }
  for (const f of POR_PAPEL[npc.papel] ?? []) alias.add(f);
  return [...alias];
}

/** Los NPC guardados que se nombran en los textos, por orden de aparición (los del primer texto antes). */
export function npcsNombrados(npcs: NpcSesion[], textos: string[], pj: PJ = { nombre: '', clan: '' }, maximo = 4): NpcSesion[] {
  const encontrados: { npc: NpcSesion; orden: number }[] = [];
  textos.forEach((t, i) => {
    const texto = normalizar(t);
    for (const npc of npcs) {
      if (encontrados.some((e) => e.npc.id === npc.id)) continue;
      let pos = -1;
      for (const a of aliasDe(npc, npcs, pj)) {
        const m = new RegExp(`(^|[^\\p{L}])${a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}])`, 'u').exec(texto);
        if (m && (pos < 0 || m.index < pos)) pos = m.index;
      }
      if (pos >= 0) encontrados.push({ npc, orden: i * 1e6 + pos });
    }
  });
  return encontrados.sort((a, b) => a.orden - b.orden).slice(0, maximo).map((e) => e.npc);
}

/**
 * Ficha de un NPC en líneas que empiezan por su nombre, para que el contexto por
 * cambios mande solo la que cambie (el Vínculo, un hecho nuevo).
 */
export function lineasDeNpc(npc: NpcSesion, hechos: string[]): string {
  const n = npc.nombre;
  const lineas = [`### ${n}`, `${n} · quién: ${npc.papel}, ${npc.rango}, ${npc.estado}`, `${n} · Vínculo: ${npc.vinculo} (${tratoPorVinculo(npc.vinculo)})`];
  for (const [k, v] of Object.entries(npc.ficha)) {
    if (k === 'combate' || k === 'alias' || v === undefined || v === null || typeof v === 'object') continue;
    lineas.push(`${n} · ${k}: ${String(v).replace(/\n+/g, ' ')}`);
  }
  hechos.forEach((h, i) => lineas.push(`${n} · hecho ${i + 1}: ${h}`));
  return lineas.join('\n');
}

export const CABECERA_ESCENA = 'Fichas de los NPC importantes que salen o se nombran (ya no hace falta consultar_npc para estos; los números de combate los lleva el motor):';

/** Los NPC que ya van en la parte de escena que Claude tiene. */
export function npcsYaEnEscena(parte: string | undefined): string[] {
  return [...(parte ?? '').matchAll(/^### (.+)$/gm)].map((m) => m[1]!.trim());
}
