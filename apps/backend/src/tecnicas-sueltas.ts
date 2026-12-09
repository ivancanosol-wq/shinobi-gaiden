import { leerTecnicaSuelta, type TecnicaSueltaDoc } from '@shinobi/motor';

import { normalizar, seccionesDe } from './documentos.js';

/**
 * Técnicas de aldea y generales leídas de los docs, por su ID (KONNIN, GENBUN…).
 * Su ID no tiene el formato de las de árbol (YANG001R), así que van aparte.
 */
export interface TecnicaSueltaLeida extends TecnicaSueltaDoc {
  clase: 'aldea' | 'general';
  /** Aldea («Konoha»…) en las de aldea. */
  aldea: string | null;
  texto: string;
}

let indice: Map<string, TecnicaSueltaLeida> | null = null;

export async function tecnicasSueltas(rutaDocs: string): Promise<Map<string, TecnicaSueltaLeida>> {
  if (indice) return indice;
  const mapa = new Map<string, TecnicaSueltaLeida>();
  for (const [doc, clase] of [['tecnicas-aldeas.md', 'aldea'], ['tecnicas-generales.md', 'general']] as const) {
    const secciones = await seccionesDe(rutaDocs, doc);
    for (const s of secciones.filter((x) => x.nivel === 3)) {
      const t = leerTecnicaSuelta(s.texto);
      if (!t) continue;
      const aldea = clase === 'aldea' ? (secciones.find((x) => x.nivel === 2 && x.texto.includes(s.texto))?.titulo ?? null) : null;
      mapa.set(t.id, { ...t, clase, aldea, texto: s.texto });
    }
  }
  indice = mapa;
  return mapa;
}

/** Busca por ID o por nombre. */
export async function tecnicaSuelta(rutaDocs: string, idONombre: string): Promise<TecnicaSueltaLeida | null> {
  const mapa = await tecnicasSueltas(rutaDocs);
  const clave = idONombre.trim().toUpperCase();
  return mapa.get(clave) ?? [...mapa.values()].find((t) => normalizar(t.nombre) === normalizar(idONombre)) ?? null;
}

/** Lo que el PJ tiene de esa técnica en la ficha (datos.tecnicasAldea / tecnicasGenerales), o null. */
export function sueltaEnFicha(datos: unknown, t: { nombre: string; clase: 'aldea' | 'general' }): { nivel: number; variantes: string[] } | null {
  const d = (datos ?? {}) as Record<string, unknown>;
  const lista = (Array.isArray(t.clase === 'aldea' ? d.tecnicasAldea : d.tecnicasGenerales) ? (t.clase === 'aldea' ? d.tecnicasAldea : d.tecnicasGenerales) : []) as unknown[];
  for (const x of lista) {
    const o = (typeof x === 'string' ? { nombre: x } : (x ?? {})) as { nombre?: unknown; nivel?: unknown; variantes?: unknown };
    if (typeof o.nombre === 'string' && normalizar(o.nombre) === normalizar(t.nombre)) {
      return { nivel: Number(o.nivel) || 1, variantes: Array.isArray(o.variantes) ? o.variantes.filter((v): v is string => typeof v === 'string') : [] };
    }
  }
  return null;
}
