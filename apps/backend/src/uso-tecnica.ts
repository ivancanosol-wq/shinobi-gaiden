import { datosDeTabla, efectoDeTabla, mejorasDeTabla, DAÑO_DE_MANTENIDA, EFECTO_CON_FORMAS, EFECTO_POR_SEXO, FORMAS_DEL_TEXTO, EFECTO_NPC, costeNPC, leerCosteTecnica, efectoDeLineaDeDaño, leerDatosTecnica, parentesisDe, type ArbolPasivas, type DatosTecnica, type MejoraTecnica } from '@shinobi/motor';

import { opcionTecnica } from './creacion.js';
import { DOC_NPC, normalizar, ramaDeNPC, tecnicasPJ, tecnicasSoloNPC, type Tecnica } from './documentos.js';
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
  /** Elemento de la técnica («Katon», «Yōton»…), o null si no es ninjutsu elemental. */
  elemento: string | null;
  /** Efecto según el sexo de quien la lanza (masculino / femenino). */
  efectoSexo?: Record<string, string>;
  /** Variante elegida (Rango y forma propios: alcances.ts del motor). */
  variante?: string;
  /** La forma que usa lanza proyectiles físicos (rasgo «Arrojadiza»). */
  proyectil?: boolean;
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
  // En tecnicas-npc.md la rama va en el ID: HYOT002R y HYOT201E son de la 2; el jutsu base (B), de ninguna.
  const delId = documento === 'tecnicas-npc' ? (/00(\d)R$/.exec(tecnica.id) ?? /(\d)\d{2}E$/.exec(tecnica.id)) : null;
  const rama = Number((delId ?? /Rama (\d)/.exec(tecnica.lugar))?.[1]) || null;
  return { documento, arbolAcademia, rama };
}

const ELEMENTO_DOC: Record<string, string> = { katon: 'Katon', suiton: 'Suiton', doton: 'Doton', fuuton: 'Fuuton', raiton: 'Raiton' };
/**
 * Hyouji: las ramas llevan el camino en el texto, no en el tipo ni en el nombre. El
 * Kuroi Kaminari y el Denki-Mizu no tienen la debilidad de su elemento («no tiene
 * debilidad ante el Fuuton»): cuentan como elementales, pero fuera de la ventaja.
 */
const ELEMENTO_HYOUJI: Record<number, string> = { 1: 'Kuroi Kaminari', 2: 'Denki-Mizu', 3: 'Katon' };

/** El elemento que dice la propia técnica: su tipo («Suiton») o su nombre («Yōton: Kagandan»). */
export function elementoPropio(naturaleza: string, nombre: string): string | null {
  if (/ton\b/i.test(naturaleza)) return naturaleza;
  return /^(?:kuro )?(\p{L}+ton)\s*[:,]/iu.exec(nombre.trim())?.[1] ?? null;
}

/**
 * Ninjutsu elemental (Ivan, 14-12-2026: «son todas las técnicas de elementos», «un
 * documento entero y varias técnicas más»): los documentos de los cinco elementos, las
 * de clan con elemento en el tipo o en el nombre, y las especialidades de una rama
 * cuyo jutsu lo tiene.
 */
function elementoDeTecnica(tecnica: Tecnica, naturaleza: string, documento: string, rama: number | null, todas: Map<string, Tecnica>): string | null {
  const doc = /^elemento-(\w+)$/.exec(documento)?.[1];
  if (doc) return ELEMENTO_DOC[doc] ?? null;
  const propio = elementoPropio(naturaleza, tecnica.nombre);
  if (propio) return propio;
  if (documento === 'clan-kumo-hyouji') return (rama && ELEMENTO_HYOUJI[rama]) || null;
  const arbol = naturaleza === 'Especialidad' ? /^([A-Z]+)\d{3}E$/.exec(tecnica.id)?.[1] : undefined;
  const jutsu = arbol && rama ? todas.get(`${arbol}00${rama}R`) : undefined;
  const tipo = jutsu ? leerDatosTecnica(parentesisDe(jutsu.texto.split('\n')[0] ?? '', jutsu.id) ?? '')?.naturaleza : undefined;
  return jutsu ? elementoPropio(tipo ?? '', jutsu.nombre) : null;
}

/**
 * Nikudan Sensha (AKIM002R): «[CCKx1] de Resistencia/Daño» son sus dos partes, y se dice cuál en
 * «variante»: en el Baika es Resistencia y al rodar, Daño. Las mejoras siguen a la que se use (patrón 16).
 */
const NIKUDAN = 'AKIM002R';
const dosFormas = (efecto: string): string => efecto.replace(/(\[[^\]]+\]) de Resistencia\/Daño/, '$1 de Daño en modo Nikudan Sensha - $1 de Resistencia en modo Baika');

/** `npc`: también vale una técnica de tecnicas-npc.md, que el PJ no puede usar (normas 17). */
export async function tecnicaParaUso(rutaDocs: string, id: string, npc = false): Promise<TecnicaParaUso | { motivo: string }> {
  const clave = id.trim().toUpperCase();
  const todas = await tecnicasPJ(rutaDocs);
  const tecnica = todas.get(clave) ?? (npc ? (await tecnicasSoloNPC(rutaDocs)).get(clave) : undefined);
  if (!tecnica) return { motivo: `No hay ninguna técnica con el ID «${clave}». Búscala con leer_tecnica o leer_documento.` };
  const linea = tecnica.texto.split('\n')[0] ?? '';
  const parentesis = parentesisDe(linea, clave);
  const datos = parentesis ? leerDatosTecnica(parentesis) : null;
  if (!datos) return { motivo: `No se ha podido leer el coste de «${tecnica.nombre}»; usa cambiar_vida_chakra.` };
  const { documento, arbolAcademia, rama } = lugarDeTecnica(tecnica);
  let mejorasRama: MejoraTecnica[] = [];
  if (rama) {
    const t = await (tecnica.documento === DOC_NPC ? ramaDeNPC(rutaDocs, tecnica.lugar.split('›').pop()!.trim(), rama) : textoRama(rutaDocs, documento, arbolAcademia ?? '', rama)).catch(() => null);
    mejorasRama = t ? mejorasDeTexto(t) : [];
  }
  // Lo que ya está en tablas (packages/motor/src/tablas) manda sobre su texto.
  mejorasRama = mejorasDeTabla(clave, rama) ?? mejorasRama;
  const op = opcionTecnica(tecnica);
  if (tecnica.documento === DOC_NPC) {
    op.efecto = EFECTO_NPC[clave] ?? op.efecto;
  }
  datos.coste = leerCosteTecnica(costeNPC(clave, datos.coste.texto));
  const tabla = datosDeTabla(clave);
  if (tabla) {
    datos.nivel = tabla.nivel;
    datos.coste = { activacion: tabla.activacion, porTurno: tabla.porTurno, texto: [tabla.activacion === null ? 'Sin coste' : `${tabla.activacion} de Chakra`, ...(tabla.porTurno ? [`${tabla.porTurno} de Chakra por Turno`] : [])].join(', ') };
    op.efecto = efectoDeTabla(clave)!;
  }
  op.efecto = EFECTO_CON_FORMAS[clave] ?? op.efecto;
  const elemento = elementoDeTecnica(tecnica, datos.naturaleza, documento, rama, tecnica.documento === DOC_NPC ? await tecnicasSoloNPC(rutaDocs) : todas);
  // Invocaciones con el daño en su propia línea («Daño: [CCKx1]»), sin mantenimiento.
  const suyo = op.efecto && FORMAS_DEL_TEXTO[clave] ? `${op.efecto} - ${FORMAS_DEL_TEXTO[clave]}` : op.efecto;
  const leido = suyo || (datos.coste.porTurno === null || DAÑO_DE_MANTENIDA.includes(clave) ? efectoDeLineaDeDaño(tecnica.texto) : '');
  const efecto = clave === NIKUDAN ? dosFormas(leido) : leido;
  return { tecnica, datos, efecto, elemento, documento, arbolAcademia, rama, mejorasRama, ...(op.efectoSexo ? { efectoSexo: EFECTO_POR_SEXO[clave] ?? op.efectoSexo } : {}) };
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

/** Posiciones de las mejoras apuntadas en una rama de la ficha. */
function tomadasDe(mejoras: unknown, t: TecnicaParaUso): Set<number> {
  const tomadas = new Set<number>();
  for (const g of lista(mejoras)) {
    const o = (g ?? {}) as { indice?: unknown };
    if (typeof o.indice === 'number') tomadas.add(o.indice);
    else {
      const n = normalizar(cadena(g));
      const i = t.mejorasRama.findIndex((m, k) => normalizar(m.nombre) === n && !tomadas.has(k));
      if (i >= 0) tomadas.add(i);
    }
  }
  return tomadas;
}

/** El árbol de la ficha del PJ al que pertenece la técnica. */
const arbolDe = (datos: unknown, t: TecnicaParaUso) =>
  lista((datos as { arboles?: unknown } | null)?.arboles)
    .map((a) => (a ?? {}) as Record<string, unknown>)
    .find((o) => cadena(o.documento) === t.documento && (!t.arbolAcademia || normalizar(cadena(o.arbol) || cadena(o.nombre)) === normalizar(t.arbolAcademia)));
const ramaDe = (arbol: Record<string, unknown> | undefined, t: TecnicaParaUso) =>
  lista(arbol?.ramas)
    .map((r) => (r ?? {}) as Record<string, unknown>)
    .find((r) => Number(r.rama) === t.rama);

/** Las mejoras de la rama de la técnica que el PJ tiene compradas. */
export function mejorasCompradas(datos: unknown, t: TecnicaParaUso): MejoraTecnica[] {
  if (!t.rama) return [];
  const tomadas = tomadasDe(ramaDe(arbolDe(datos, t), t)?.mejoras, t);
  return t.mejorasRama.filter((_, i) => tomadas.has(i));
}

/** Especialidades que dejan lanzar otra sin tenerla: Sōtōrō «permite» transformar antes al Ninken (Ivan, 26-12-2026). */
const LA_PERMITE: Record<string, string[]> = { INUZ102E: ['Jinjū Konbi Henge: Sōtōrō'] };

/**
 * Comprueba en la ficha del PJ que puede usar la técnica y las mejoras pedidas:
 * tiene el árbol, la rama activa (salvo academia, que conoce sus tres ramas,
 * normas 10) y ha comprado esas mejoras. Devuelve sus árboles para las pasivas.
 */
export function comprobarEnFicha(datos: unknown, t: TecnicaParaUso, indices: number[], prestadas: string[] = []): { arboles: ArbolPasivas[] } | { motivo: string } {
  const arboles = arbolesParaPasivas(datos);
  if (!DE_ARBOL.test(t.documento)) {
    // Técnicas de aldea y generales: van sueltas, sin árbol ni mejoras de rama.
    return indices.length ? { motivo: 'Esta técnica no tiene mejoras de rama.' } : { arboles };
  }
  const arbol = arbolDe(datos, t);
  if (!arbol) return { motivo: `El PJ no tiene el árbol de «${t.tecnica.nombre}» (${t.tecnica.lugar}).` };
  // La que le presta una píldora Akimichi (pildoras.ts): vale mientras dure, sin su rama ni mejoras.
  if (prestadas.includes(t.tecnica.id)) return indices.length ? { motivo: 'La especialidad de una píldora no lleva mejoras.' } : { arboles };
  // Una especialidad solo la usa quien la ha aprendido (Ivan, 13-12-2026).
  const permiten = [t.tecnica.nombre, ...(LA_PERMITE[t.tecnica.id] ?? [])].map(normalizar);
  if (/^[A-Z]{3,4}\d{3}E$/.test(t.tecnica.id) && !lista(arbol.especialidades).some((x) => permiten.includes(normalizar(cadena(x))))) {
    return { motivo: `El PJ no ha aprendido la especialidad «${t.tecnica.nombre}» (se elige al subir de nivel la rama).` };
  }
  if (!t.rama) return indices.length ? { motivo: 'El jutsu base no tiene mejoras de rama.' } : { arboles };
  const rama = ramaDe(arbol, t);
  if (!rama && t.documento !== 'tecnicas-academia') return { motivo: `El PJ no tiene activa la rama ${t.rama} de ese árbol.` };
  const tomadas = tomadasDe(rama?.mejoras, t);
  const sinComprar = indices.filter((i) => !tomadas.has(i));
  if (sinComprar.length) {
    return { motivo: `El PJ no tiene comprada${sinComprar.length > 1 ? 's las mejoras' : ' la mejora'} ${sinComprar.join(', ')} de esa rama. Tiene: ${[...tomadas].sort().join(', ') || 'ninguna'}.` };
  }
  return { arboles };
}
