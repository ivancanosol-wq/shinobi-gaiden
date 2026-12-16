import { leerDatosTecnica, type ArbolPasivas, type DatosTecnica, type MejoraTecnica } from '@shinobi/motor';

import { opcionTecnica } from './creacion.js';
import { normalizar, tecnicasPJ, type Tecnica } from './documentos.js';
import { mejorasDeTexto } from './mejoras.js';
import { textoRama } from './reparto.js';

/**
 * Lo que hace falta para usar una técnica (usar_tecnica y calcular_tecnica_npc):
 * su coste y nivel, su efecto y las mejoras de su rama, leídos de los docs.
 */
export interface TecnicaParaUso {
  tecnica: Tecnica;
  datos: DatosTecnica;
  efecto: string;
  /** «elemento-yang», «tecnicas-academia»… */
  documento: string;
  /**
   * Árbol dentro de un documento compartido: el de academia («Taijutsu»), la
   * familia de invocación («Gama») o, en la rama 3 del Senjutsu, «Senjutsu (Gama)».
   */
  arbolAcademia: string | null;
  /** Rama de la técnica (1-3), o null si es el jutsu base u otra técnica suelta. */
  rama: number | null;
  /** Tabla de mejoras de su rama. */
  mejorasRama: MejoraTecnica[];
  /** Efecto según el sexo de quien la lanza (masculino / femenino). */
  efectoSexo?: Record<string, string>;
}

/** «Mujer», «femenino», «chica» → femenino; «Hombre», «masculino», «varón» → masculino. */
export function sexoDe(texto: unknown): 'masculino' | 'femenino' | null {
  const t = typeof texto === 'string' ? normalizar(texto) : '';
  if (/mujer|femen|chica|nina\b|kunoichi/.test(t)) return 'femenino';
  if (/hombre|mascul|chico|varon|nino\b/.test(t)) return 'masculino';
  return null;
}

/** La técnica con el efecto que toca según el sexo de quien la lanza (lo decide la ficha). */
export function segunSexo(t: TecnicaParaUso, sexo: 'masculino' | 'femenino' | null): TecnicaParaUso | { motivo: string } {
  if (!t.efectoSexo) return t;
  const e = sexo ? t.efectoSexo[sexo] : undefined;
  if (!e) return { motivo: `«${t.tecnica.nombre}» cambia según el sexo de quien la lanza y su ficha no lo dice. Guarda el NPC con guardar_npc y su «sexo».` };
  return { ...t, efecto: e };
}

/** Documento, árbol dentro de un documento compartido y rama de una técnica. */
export function lugarDeTecnica(tecnica: Tecnica): Pick<TecnicaParaUso, 'documento' | 'arbolAcademia' | 'rama'> {
  const documento = tecnica.documento.replace(/\.md$/, '');
  const partes = tecnica.lugar.split('›').map((s) => s.trim());
  const pactoSenpo = documento === 'tecnicas-senjutsu' ? /pacto de ([^:]+)/i.exec(partes[1] ?? '')?.[1]?.trim() : undefined;
  const arbolAcademia =
    documento === 'tecnicas-academia'
      ? (partes[1] ?? null)
      : documento === 'tecnicas-invocaciones'
        ? (partes[1]?.split(' (')[0]?.trim() ?? null)
        : pactoSenpo
          ? `Senjutsu (${pactoSenpo})`
          : null;
  // En el título, la rama de una Senpō es la última («Rama 3 del pacto… › Rama 3»).
  const rama = Number(/Rama (\d)/.exec(tecnica.lugar)?.[1]) || null;
  return { documento, arbolAcademia, rama };
}

export async function tecnicaParaUso(rutaDocs: string, id: string): Promise<TecnicaParaUso | { motivo: string }> {
  const clave = id.trim().toUpperCase();
  const tecnica = (await tecnicasPJ(rutaDocs)).get(clave);
  if (!tecnica) return { motivo: `No hay ninguna técnica con el ID «${clave}». Búscala con leer_tecnica o leer_documento.` };
  const linea = tecnica.texto.split('\n')[0] ?? '';
  const parentesis = new RegExp(`\\((.*·\\s*${clave})\\)`).exec(linea)?.[1];
  const datos = parentesis ? leerDatosTecnica(parentesis) : null;
  if (!datos) return { motivo: `No se ha podido leer el coste de «${tecnica.nombre}»; usa cambiar_vida_chakra.` };
  const { documento, arbolAcademia, rama } = lugarDeTecnica(tecnica);
  let mejorasRama: MejoraTecnica[] = [];
  if (rama) {
    const t = await textoRama(rutaDocs, documento, arbolAcademia ?? '', rama).catch(() => null);
    mejorasRama = t ? mejorasDeTexto(t) : [];
  }
  const op = opcionTecnica(tecnica);
  return { tecnica, datos, efecto: op.efecto, documento, arbolAcademia, rama, mejorasRama, ...(op.efectoSexo ? { efectoSexo: op.efectoSexo } : {}) };
}

/** Mejoras pedidas por su posición en la tabla de la rama (0-5). */
export function mejorasPedidas(t: TecnicaParaUso, indices: number[]): MejoraTecnica[] | { motivo: string } {
  if (!indices.length) return [];
  if (!t.rama || !t.mejorasRama.length) return { motivo: `«${t.tecnica.nombre}» no tiene mejoras de rama que aplicar.` };
  if (new Set(indices).size !== indices.length) return { motivo: 'Una mejora no se puede aplicar dos veces.' };
  const res: MejoraTecnica[] = [];
  for (const i of indices) {
    const m = t.mejorasRama[i];
    if (!m) return { motivo: `La rama ${t.rama} tiene las mejoras 0 a ${t.mejorasRama.length - 1}; no existe la ${i}.` };
    res.push(m);
  }
  return res;
}

const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const cadena = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/** Documentos de árbol: para usarlos hay que tener el árbol (normas 10). */
const DE_ARBOL = /^(clan-|elemento-|tecnicas-(academia|invocaciones|senjutsu)$)/;

/**
 * Comprueba en la ficha del PJ que puede usar la técnica y las mejoras pedidas:
 * tiene el árbol, la rama activa (salvo academia, que conoce sus tres ramas,
 * normas 10) y ha comprado esas mejoras. Devuelve sus árboles para las pasivas.
 */
/** Árboles del PJ tal como los leen las pasivas (Yin, Yang). */
export function arbolesParaPasivas(datos: unknown): ArbolPasivas[] {
  return lista((datos as { arboles?: unknown } | null)?.arboles)
    .map((a) => (a ?? {}) as Record<string, unknown>)
    .map((o) => ({
      nombre: cadena(o.arbol) || cadena(o.nombre),
      documento: cadena(o.documento) || undefined,
      ramas: lista(o.ramas).map((r) => ({ nivel: Number((r as { nivel?: unknown })?.nivel) || 0 })),
    }));
}

export function comprobarEnFicha(datos: unknown, t: TecnicaParaUso, indices: number[]): { arboles: ArbolPasivas[] } | { motivo: string } {
  const crudos = lista((datos as { arboles?: unknown } | null)?.arboles).map((a) => (a ?? {}) as Record<string, unknown>);
  const arboles = arbolesParaPasivas(datos);
  if (!DE_ARBOL.test(t.documento)) {
    // Técnicas de aldea y generales: van sueltas, sin árbol ni mejoras de rama.
    return indices.length ? { motivo: 'Esta técnica no tiene mejoras de rama.' } : { arboles };
  }
  const arbol = crudos.find(
    (o) => cadena(o.documento) === t.documento && (!t.arbolAcademia || normalizar(cadena(o.arbol) || cadena(o.nombre)) === normalizar(t.arbolAcademia)),
  );
  if (!arbol) return { motivo: `El PJ no tiene el árbol de «${t.tecnica.nombre}» (${t.tecnica.lugar}).` };
  // Una especialidad solo la usa quien la ha aprendido (Ivan, 13-12-2026).
  if (/^[A-Z]{3,4}\d{3}E$/.test(t.tecnica.id) && !lista(arbol.especialidades).some((x) => normalizar(cadena(x)) === normalizar(t.tecnica.nombre))) {
    return { motivo: `El PJ no ha aprendido la especialidad «${t.tecnica.nombre}» (se aprende en una misión de aprendizaje).` };
  }
  if (!t.rama) return indices.length ? { motivo: 'El jutsu base no tiene mejoras de rama.' } : { arboles };
  const rama = lista(arbol.ramas)
    .map((r) => (r ?? {}) as Record<string, unknown>)
    .find((r) => Number(r.rama) === t.rama);
  if (!rama && t.documento !== 'tecnicas-academia') return { motivo: `El PJ no tiene activa la rama ${t.rama} de ese árbol.` };
  const tomadas = new Set<number>();
  for (const g of lista(rama?.mejoras)) {
    const o = (g ?? {}) as { indice?: unknown };
    if (typeof o.indice === 'number') tomadas.add(o.indice);
    else {
      const n = normalizar(cadena(g));
      const i = t.mejorasRama.findIndex((m, k) => normalizar(m.nombre) === n && !tomadas.has(k));
      if (i >= 0) tomadas.add(i);
    }
  }
  const sinComprar = indices.filter((i) => !tomadas.has(i));
  if (sinComprar.length) {
    return { motivo: `El PJ no tiene comprada${sinComprar.length > 1 ? 's las mejoras' : ' la mejora'} ${sinComprar.join(', ')} de esa rama. Tiene: ${[...tomadas].sort().join(', ') || 'ninguna'}.` };
  }
  return { arboles };
}
