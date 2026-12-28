import {
  afinidadDeClan,
  elementosPrincipales,
  elementosSinTirada,
  aplicarAprendizaje,
  comprobarPedido,
  nivelPorExp,
  opcionesAprendizaje,
  puedeHacerAprendizaje,
  puedeTirarElemento,
  textoObjetivo,
  tirarElemento,
  type ArbolDoc,
  type ArbolGuardado,
  type CatalogoAprendizaje,
  type FichaAprendizaje,
  type ObjetivoAprendizaje,
  type OpcionAprendizaje,
  type SituacionAprendizaje,
  type TecnicaSuelta,
  type TipoArbolAprendizaje,
} from '@shinobi/motor';

import { opcionesCreacion } from './creacion.js';
import type { NpcSesion } from './datos-sesion.js';
import { normalizar, seccionesDe } from './documentos.js';
import { ARBOLES_ACADEMIA } from './herramientas/ficha.js';
import { arbolesLeidos, detalleRama } from './reparto.js';
import { conVasija } from './vasija.js';
import { leerRasgos } from './estado.js';
import { tecnicasSueltas } from './tecnicas-sueltas.js';

/**
 * Misión de aprendizaje (app.md 5; normas 10, 11 y 12): el backend lee de los
 * documentos qué árboles, ramas y técnicas existen, y de la ficha qué tiene el
 * PJ; el motor (`packages/motor/src/aprendizaje.ts`) decide qué puede aprender,
 * con qué rango y con qué maestro, y cómo queda la ficha al aprobar.
 */

type Objeto = Record<string, unknown>;

const ELEMENTOS = ['Katon', 'Suiton', 'Doton', 'Fuuton', 'Raiton'];

function obj(v: unknown): Objeto {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Objeto) : {};
}
function lista(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}
function cadena(v: unknown): string {
  if (typeof v === 'string') return v.trim();
  const o = obj(v);
  return typeof o.nombre === 'string' ? o.nombre.trim() : '';
}
function entero(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

export function tipoDeArbol(documento: string): TipoArbolAprendizaje {
  if (documento === 'tecnicas-academia') return 'ACADEMIA';
  if (documento.startsWith('clan-')) return 'CLAN';
  if (documento === 'elemento-yin' || documento === 'elemento-yang') return 'YIN_YANG';
  if (documento.startsWith('elemento-')) return 'ELEMENTO';
  if (documento === 'tecnicas-invocaciones') return 'INVOCACION';
  if (documento === 'tecnicas-senjutsu') return 'SENJUTSU';
  return 'OTRO';
}

const cacheArboles = new Map<string, ArbolDoc>();

async function arbolDoc(rutaDocs: string, documento: string, nombre: string): Promise<ArbolDoc> {
  const clave = `${documento}|${nombre}`;
  const enCache = cacheArboles.get(clave);
  if (enCache) return enCache;
  const ramas = [];
  for (const rama of [1, 2, 3]) {
    const d = await detalleRama(rutaDocs, documento, nombre, rama);
    ramas.push({ rama, nombre: d.nombre, mejoras: d.mejoras.map((m) => m.nombre), especialidades: d.especialidades.map((e) => e.nombre), ...(d.camino ? { camino: d.camino } : {}) });
  }
  const arbol: ArbolDoc = { nombre, documento, tipo: tipoDeArbol(documento), ramas };
  cacheArboles.set(clave, arbol);
  return arbol;
}

/** Normas 10.2: técnicas de la aldea del PJ («### Katon: Gōryūka» bajo «## Konoha»). */
export async function tecnicasDeAldea(rutaDocs: string, aldea: string): Promise<TecnicaSuelta[]> {
  const secciones = await seccionesDe(rutaDocs, 'tecnicas-aldeas.md');
  const a = normalizar(aldea);
  const suya = secciones.find((s) => s.nivel === 2 && a && (a.startsWith(normalizar(s.titulo)) || normalizar(s.titulo).startsWith(a)));
  if (!suya) return [];
  const sueltas = [...(await tecnicasSueltas(rutaDocs)).values()];
  return secciones
    .filter((s) => s.nivel === 3 && suya.texto.includes(s.texto))
    .map((s) => {
      const [tipo, ...resto] = s.titulo.split(':');
      const elemento = ELEMENTOS.find((e) => normalizar(e) === normalizar(tipo ?? '')) ?? null;
      const nombre = resto.join(':').trim() || s.titulo;
      const variantes = sueltas.find((t) => t.texto === s.texto)?.variantes.map((v) => ({ nombre: v.nombre, desde: v.desde })) ?? [];
      return { nombre, elemento, variantes };
    });
}

/** Normas 10.3: técnicas generales (cada «###» del documento). */
export async function tecnicasGenerales(rutaDocs: string): Promise<TecnicaSuelta[]> {
  const secciones = await seccionesDe(rutaDocs, 'tecnicas-generales.md');
  const sueltas = [...(await tecnicasSueltas(rutaDocs)).values()];
  return secciones
    .filter((s) => s.nivel === 3)
    .map((s) => ({
      nombre: s.titulo.trim(),
      elemento: null,
      variantes: sueltas.find((t) => t.texto === s.texto)?.variantes.map((v) => ({ nombre: v.nombre, desde: v.desde })) ?? [],
    }));
}

/** Normas 11: las 12 familias de invocación («## Gama (sapos del Monte Myōboku)» → «Gama»). */
export async function familiasDeInvocacion(rutaDocs: string): Promise<string[]> {
  const secciones = await seccionesDe(rutaDocs, 'tecnicas-invocaciones.md');
  return secciones
    .filter((s) => s.nivel === 2 && !/^reglas/i.test(normalizar(s.titulo)))
    .map((s) => s.titulo.split(' (')[0]!.trim())
    .filter(Boolean);
}

/** Afinidad elemental del clan, tal cual en resumen-clanes.md: «Katon, Doton», «Ninguno»… */
async function afinidadDelClan(rutaDocs: string, clan: string): Promise<string> {
  const op = await opcionesCreacion(rutaDocs);
  const c = op.aldeas.flatMap((a) => a.clanes).find((x) => normalizar(x.nombre) === normalizar(clan));
  return c?.afinidad ?? 'Ninguno';
}

export interface FichaParaAprendizaje {
  exp: number;
  clan: string;
  aldea: string;
  datos: unknown;
}

export interface EntradaAprendizaje {
  situacion: SituacionAprendizaje;
  catalogo: CatalogoAprendizaje;
}

/** Junta lo que el motor necesita: lo que tiene el PJ y lo que dicen los documentos. */
export async function entradaAprendizaje(ficha: FichaParaAprendizaje, npcs: NpcSesion[], rutaDocs: string): Promise<EntradaAprendizaje> {
  const datos = obj(ficha.datos);
  const leidos = await arbolesLeidos(datos, rutaDocs);
  const guardados = lista(datos.arboles).map(obj);
  const arboles = leidos.map((a) => ({
    nombre: a.nombre,
    documento: a.documento,
    tipo: tipoDeArbol(a.documento),
    estado: a.estado,
    compras: entero(guardados[a.posicion]?.compras),
  }));

  const docs: ArbolDoc[] = [];
  for (const nombre of ARBOLES_ACADEMIA) docs.push(await arbolDoc(rutaDocs, 'tecnicas-academia', nombre));
  for (const a of arboles.filter((x) => ['CLAN', 'ELEMENTO', 'YIN_YANG', 'INVOCACION', 'SENJUTSU'].includes(x.tipo))) {
    docs.push(await arbolDoc(rutaDocs, a.documento, a.nombre));
  }
  // Normas 11 y 10.1: sin pacto, los 12 pactos (cada uno con su titular); con pacto, su Senjutsu.
  const pacto = arboles.find((a) => a.tipo === 'INVOCACION')?.nombre ?? null;
  if (!pacto) {
    for (const f of await familiasDeInvocacion(rutaDocs)) docs.push(await arbolDoc(rutaDocs, 'tecnicas-invocaciones', f));
  } else if (!arboles.some((a) => a.tipo === 'SENJUTSU')) {
    docs.push(await arbolDoc(rutaDocs, 'tecnicas-senjutsu', `Senjutsu (${pacto})`));
  }
  for (const e of ['Yin', 'Yang', ...ELEMENTOS]) {
    const documento = `elemento-${e.toLowerCase()}`;
    if (!docs.some((d) => d.documento === documento)) docs.push(await arbolDoc(rutaDocs, documento, e));
  }

  const nivelDe = (v: unknown) =>
    lista(v)
      .map((t) => ({ nombre: cadena(t), nivel: entero(obj(t).nivel) || 1, variantes: lista(obj(t).variantes).map(cadena).filter(Boolean) }))
      .filter((t) => t.nombre);
  const afinidad = await afinidadDelClan(rutaDocs, ficha.clan);
  const elementos = lista(datos.elementos).map(cadena).filter(Boolean);
  const eleccion = lista(datos.eleccionElemental).map(cadena).filter(Boolean);
  const elementoPendiente = cadena(datos.elementoPendiente) || null;
  const situacion: SituacionAprendizaje = {
    nivelPJ: nivelPorExp(ficha.exp),
    clan: ficha.clan,
    elementos,
    principales: elementosPrincipales({ afinidad, eleccion }),
    afinidad: afinidadDeClan(afinidad).elementos,
    vetados: afinidadDeClan(afinidad).vetados,
    eleccion,
    elementoPendiente,
    pacto,
    eligeElemento: elementosSinTirada({ clan: ficha.clan, afinidad, elementos, eleccion, pendiente: elementoPendiente }),
    arboles,
    defectos: leerRasgos(ficha.datos).filter((r) => r.valor < 0).map((r) => r.nombre),
    tecnicasAldea: nivelDe(datos.tecnicasAldea),
    tecnicasGenerales: nivelDe(datos.tecnicasGenerales),
    npcs: npcs.map((n) => ({
      nombre: n.nombre,
      papel: n.papel,
      vinculo: n.vinculo,
      vivo: n.estado !== 'MUERTO',
      pacto: typeof n.ficha.pacto === 'string' ? n.ficha.pacto : null,
    })),
  };
  const catalogo: CatalogoAprendizaje = {
    arboles: docs,
    tecnicasAldea: await tecnicasDeAldea(rutaDocs, ficha.aldea),
    tecnicasGenerales: await tecnicasGenerales(rutaDocs),
  };
  return { situacion, catalogo };
}

/** GET /aprendizaje/opciones */
export interface OpcionesAprendizajeApp {
  /** Normas 11 (punto 4): puede hacer una ahora (contador cumplido, sin misión a medias). */
  disponible: boolean;
  motivo: string | null;
  /** Normas 12: puede tirar por un elemento nuevo (y aún no lo ha hecho). */
  puedeTirarElemento: boolean;
  elementoPendiente: string | null;
  opciones: OpcionAprendizaje[];
}

export function motivoNoDisponible(p: { contadorAprendizaje: number; misionActiva: boolean; puntosSinRepartir: boolean }): string | null {
  if (p.misionActiva) return 'Tienes una misión a medias: termínala antes (normas 4.2).';
  if (p.puntosSinRepartir) return 'Reparte antes en la Ficha lo que ganaste al subir de nivel.';
  if (!puedeHacerAprendizaje(p.contadorAprendizaje)) return 'Necesitas 3 misiones normales terminadas desde la última de aprendizaje (normas 11).';
  return null;
}

export function opcionesApp(e: EntradaAprendizaje, motivo: string | null): OpcionesAprendizajeApp {
  return {
    disponible: motivo === null,
    motivo,
    puedeTirarElemento: puedeTirarElemento(e.situacion),
    elementoPendiente: e.situacion.elementoPendiente,
    opciones: opcionesAprendizaje(e.situacion, e.catalogo),
  };
}

/** Normas 12: tirada del elemento nuevo; se guarda en la ficha hasta aprenderlo. */
export function tirarElementoNuevo(e: EntradaAprendizaje, datos: unknown): { elemento: string; datos: Objeto } | { motivo: string } {
  if (!puedeTirarElemento(e.situacion)) return { motivo: 'Ahora no puedes tirar por un elemento nuevo (normas 12).' };
  const elemento = tirarElemento(e.situacion.elementos, e.situacion.afinidad, undefined, e.situacion.vetados);
  if (!elemento) return { motivo: 'Ya tienes todos los elementos que puedes aprender (normas 12).' };
  return { elemento, datos: { ...obj(datos), elementoPendiente: elemento } };
}

/** Comprueba lo pedido con el motor; devuelve la opción (con las mejoras) o el motivo. */
export function comprobarObjetivo(e: EntradaAprendizaje, pedido: unknown): OpcionAprendizaje | { motivo: string } {
  const p = obj(pedido);
  if (typeof p.tipo !== 'string') return { motivo: 'Elige qué quieres aprender.' };
  return comprobarPedido(opcionesAprendizaje(e.situacion, e.catalogo), p as unknown as ObjetivoAprendizaje);
}

/** Técnica suelta guardada: nombre, nivel y variantes aprendidas. */
function conVariantes(t: unknown): { nombre: string; nivel: number; variantes?: string[] } {
  const v = lista(obj(t).variantes).filter((x): x is string => typeof x === 'string');
  return { nombre: cadena(t), nivel: entero(obj(t).nivel) || 1, ...(v.length ? { variantes: v } : {}) };
}

/** Al aprobar: lo aprendido entra en la ficha (normas 11) y suma la compra del árbol. */
export async function datosTrasAprender(datos: unknown, objetivo: ObjetivoAprendizaje, rutaDocs: string): Promise<Objeto> {
  const d = obj(datos);
  let nombres: string[] = [];
  if (objetivo.tipo === 'nivel') {
    nombres = (await detalleRama(rutaDocs, objetivo.documento, objetivo.arbol, objetivo.rama)).mejoras.map((m) => m.nombre);
  }
  const ficha: FichaAprendizaje = {
    arboles: lista(d.arboles) as ArbolGuardado[],
    elementos: lista(d.elementos).map(cadena).filter(Boolean),
    tecnicasAldea: lista(d.tecnicasAldea).map(conVariantes),
    tecnicasGenerales: lista(d.tecnicasGenerales).map(conVariantes),
    elementoPendiente: cadena(d.elementoPendiente) || null,
  };
  // El árbol guardado lleva «arbol» (los de academia) o «nombre»: el motor busca por «arbol».
  ficha.arboles = ficha.arboles.map((a) => ({ ...a, arbol: cadena(a.arbol) || cadena((a as Objeto).nombre) }));
  const r = aplicarAprendizaje(ficha, objetivo, nombres);
  return conVasija({
    ...d,
    arboles: r.arboles,
    elementos: r.elementos,
    tecnicasAldea: r.tecnicasAldea,
    tecnicasGenerales: r.tecnicasGenerales,
    elementoPendiente: r.elementoPendiente ?? null,
  });
}

export { textoObjetivo };
