import {
  caminoDeRama,
  calcularChakra,
  calcularVida,
  CUERPO_MAX_BASE,
  especialidadesAlSubirRama,
  especialidadesLibres,
  mejorasAlSubirRama,
  mejorasQueCaben,
  motivoNoSubirRama,
  NIVEL_MAX_RAMA,
  nivelPorExp,
  repartir,
  type ArbolEstado,
  type Atributos,
  type Cuerpo,
  type Pendientes,
} from '@shinobi/motor';

import type { CambiosFicha } from './datos-sesion.js';
import { normalizar, seccionesDe } from './documentos.js';
import { leerAtributos, leerCuerpo } from './estado.js';
import { mejorasDeTexto, type Mejora } from './mejoras.js';

/**
 * Reparto al subir de nivel desde la pantalla de Ficha (app.md 6), con un
 * formulario y sin IA (decisión del usuario, 2-12-2026): 15 puntos de
 * atributo, 1 de cuerpo, 1 nivel de rama gratis con sus mejoras y su especialidad (normas 8.1) y 1 mejora suelta
 * (Ivan, 8-12-2026) por nivel. Las
 * reglas están en el motor (`repartir`); aquí se leen las ramas de los
 * documentos de técnicas y se traduce a la ficha guardada.
 */

type Objeto = Record<string, unknown>;

export interface EspecialidadOpcion {
  nombre: string;
  descripcion: string;
  rama: number;
}

/** Lo que el formulario necesita de una rama que el PJ ya tiene. */
export interface RamaReparto {
  /** «posición del árbol en la ficha:número de rama». */
  id: string;
  arbol: string;
  rama: number;
  nombre: string;
  nivel: number;
  nivelMax: number;
  mejoras: (Mejora & { tomada: boolean })[];
  /** Al subirla de nivel: cuántas mejoras se eligen y entre qué especialidades se elige 1 (vacío si no toca). */
  mejorasAlSubir: number;
  especialidades: { nombre: string; descripcion: string }[];
  /** Mejoras que aún caben (normas 10: 4 por rama, contando las sueltas). */
  caben: number;
  motivoBloqueo: string | null;
}

/** GET /ficha/reparto */
export interface OpcionesReparto {
  nivel: number;
  pendientes: { atributos: number; cuerpo: number; nivelesRama: number; mejorasSueltas: number };
  atributos: Atributos;
  /** Cuerpo base, sin las mejoras de rango (normas 6.2: máximo 20). */
  cuerpo: Cuerpo;
  cuerpoMax: number;
  ramas: RamaReparto[];
}

/** POST /ficha/reparto */
export interface PedidoRepartoApp {
  atributos?: Partial<Atributos>;
  cuerpo?: Partial<Cuerpo>;
  rama?: { id: string; mejoras: number[]; especialidad?: string | null };
  /** Mejora suelta (Ivan, 8-12-2026): rama por su id y posición de la mejora. */
  mejoraSuelta?: { id: string; mejora: number };
}

export interface FichaParaReparto {
  exp: number;
  atributos: unknown;
  cuerpo: unknown;
  pendientes?: unknown;
  vidaActual: number;
  chakraActual: number;
  datos: unknown;
}

function obj(v: unknown): Objeto {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Objeto) : {};
}
function lista(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}
function texto(v: unknown): string {
  if (typeof v === 'string') return v.trim();
  const o = obj(v);
  return typeof o.nombre === 'string' ? o.nombre.trim() : '';
}
function entero(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

export function leerPendientes(v: unknown): Pendientes {
  const p = obj(v);
  return { atributo: entero(p.atributo), cuerpo: entero(p.cuerpo), ramaGratis: entero(p.ramaGratis), mejoraSuelta: entero(p.mejoraSuelta) };
}

/** Normas 10: las especialidades de una rama, del bloque «**Especialidades**». */
export function especialidadesDeTexto(textoRama: string, rama: number): EspecialidadOpcion[] {
  const res: EspecialidadOpcion[] = [];
  const lineas = textoRama.split(/\r?\n/);
  lineas.forEach((l, i) => {
    // «(Especialidad · …)» o, en las invocaciones, por el ID que acaba en E («· INGA101E)»).
    const m = /^-\s+\*\*(.+?)\*\*\s*\((?:Especialidad\b|[^)]*·\s*[A-Z]{2,8}\d{3}E\))/.exec(l);
    if (!m) return;
    const descripcion = (lineas[i + 1] ?? '').replace(/^\s*-\s*/, '').trim();
    res.push({ nombre: m[1]!.trim(), descripcion, rama });
  });
  return res;
}

/**
 * Texto de la rama N de un árbol. En tecnicas-academia.md cada árbol es un
 * «## Taijutsu» con sus «### Rama N»; en los demás documentos, un árbol por
 * documento.
 */
export async function textoRama(rutaDocs: string, documento: string, arbol: string, rama: number): Promise<string | null> {
  const secciones = await seccionesDe(rutaDocs, `${documento}.md`);
  // «### Rama 1», «### Rama 1: Invocación» o «### Rama 1 (camino Raiton: …)» (Hyouji).
  let candidatas = secciones.filter((s) => s.nivel === 3 && new RegExp(`^rama ${rama}(:| \\(|$)`).test(normalizar(s.titulo)));
  const dentroDe = (titulo: (t: string) => boolean) => {
    const sec = secciones.find((s) => s.nivel === 2 && titulo(normalizar(s.titulo)));
    candidatas = sec ? candidatas.filter((s) => sec.texto.includes(s.texto)) : [];
  };
  if (documento === 'tecnicas-academia') dentroDe((t) => t === normalizar(arbol));
  // Invocaciones: un árbol por familia («## Gama (sapos del Monte Myōboku)»).
  if (documento === 'tecnicas-invocaciones') dentroDe((t) => t.split(' (')[0] === normalizar(arbol));
  // Senjutsu (normas 10.1): ramas 1 y 2 comunes; la 3 es la Senpō del pacto («Senjutsu (Gama)»).
  if (documento === 'tecnicas-senjutsu') {
    const pacto = normalizar(/\((.+)\)/.exec(arbol)?.[1] ?? '');
    if (rama === 3) dentroDe((t) => !!pacto && t.startsWith(`rama 3 del pacto de ${pacto}`));
    else dentroDe((t) => t === 'senjutsu');
  }
  return candidatas[0]?.texto ?? null;
}

export interface DetalleRama {
  nombre: string;
  mejoras: Mejora[];
  especialidades: EspecialidadOpcion[];
  /** Camino elemental de la rama (Hyouji). */
  camino?: string;
}

export async function detalleRama(rutaDocs: string, documento: string, arbol: string, rama: number): Promise<DetalleRama> {
  const t = documento ? await textoRama(rutaDocs, documento, arbol, rama).catch(() => null) : null;
  if (!t) return { nombre: `Rama ${rama}`, mejoras: [], especialidades: [] };
  // La primera técnica de la rama le da nombre (normas 10).
  const nombre = /^-\s+\*\*(.+?)\*\*/m.exec(t)?.[1]?.trim() ?? `Rama ${rama}`;
  const camino = caminoDeRama(t.split(/\r?\n/)[0] ?? '');
  return { nombre, mejoras: mejorasDeTexto(t), especialidades: especialidadesDeTexto(t, rama), ...(camino ? { camino } : {}) };
}

/** Posiciones de las mejoras guardadas ({indice, nombre} o solo el nombre). */
function indicesTomados(guardadas: unknown[], tabla: Mejora[]): number[] {
  const usados: number[] = [];
  for (const g of guardadas) {
    const o = obj(g);
    if (typeof o.indice === 'number') {
      usados.push(o.indice);
      continue;
    }
    const n = normalizar(texto(g));
    const i = tabla.find((m) => normalizar(m.nombre) === n && !usados.includes(m.indice))?.indice;
    if (i !== undefined) usados.push(i);
  }
  return usados;
}

export interface ArbolLeido {
  posicion: number;
  nombre: string;
  documento: string;
  estado: ArbolEstado;
  detalles: Map<number, DetalleRama>;
}

export async function arbolesLeidos(datos: Objeto, rutaDocs: string): Promise<ArbolLeido[]> {
  const res: ArbolLeido[] = [];
  for (const [posicion, a] of lista(datos.arboles).entries()) {
    const o = obj(a);
    const nombre = texto(o.arbol) || texto(o.nombre);
    const documento = texto(o.documento);
    const detalles = new Map<number, DetalleRama>();
    const ramas = [];
    for (const r of lista(o.ramas)) {
      const x = obj(r);
      const numero = entero(x.rama);
      const detalle = await detalleRama(rutaDocs, documento, nombre, numero);
      detalles.set(numero, detalle);
      ramas.push({ rama: numero, nivel: entero(x.nivel), mejoras: indicesTomados(lista(x.mejoras), detalle.mejoras) });
    }
    res.push({
      posicion,
      nombre,
      documento,
      estado: {
        ramas,
        especialidades: lista(o.especialidades).map(texto).filter(Boolean),
      },
      detalles,
    });
  }
  return res;
}

export async function opcionesReparto(ficha: FichaParaReparto, rutaDocs: string): Promise<OpcionesReparto> {
  const nivel = nivelPorExp(ficha.exp);
  const pend = leerPendientes(ficha.pendientes);
  const arboles = await arbolesLeidos(obj(ficha.datos), rutaDocs);
  const ramas: RamaReparto[] = arboles.flatMap((a) =>
    a.estado.ramas.map((r) => {
      const d = a.detalles.get(r.rama)!;
      const deLaRama = d.especialidades.map((e) => e.nombre);
      const libres = especialidadesAlSubirRama(a.estado, deLaRama, r.nivel + 1) ? especialidadesLibres(a.estado, deLaRama) : [];
      return {
        id: `${a.posicion}:${r.rama}`,
        arbol: a.nombre.replace(/^Clan\s+/, ''),
        rama: r.rama,
        nombre: d.nombre,
        nivel: r.nivel,
        nivelMax: NIVEL_MAX_RAMA,
        mejoras: d.mejoras.map((m) => ({ ...m, tomada: r.mejoras.includes(m.indice) })),
        mejorasAlSubir: mejorasAlSubirRama(r.mejoras.length, d.mejoras.length),
        especialidades: d.especialidades.filter((e) => libres.includes(e.nombre)).map(({ nombre, descripcion }) => ({ nombre, descripcion })),
        caben: mejorasQueCaben(r.mejoras.length, d.mejoras.length),
        motivoBloqueo: d.mejoras.length ? motivoNoSubirRama(r) : 'No se encuentran las mejoras de esta rama en los documentos',
      };
    }),
  );
  return {
    nivel,
    pendientes: { atributos: pend.atributo, cuerpo: pend.cuerpo, nivelesRama: pend.ramaGratis, mejorasSueltas: pend.mejoraSuelta ?? 0 },
    atributos: leerAtributos(ficha.atributos),
    cuerpo: leerCuerpo(ficha.cuerpo),
    cuerpoMax: CUERPO_MAX_BASE,
    ramas,
  };
}

/**
 * Comprueba el reparto con el motor y devuelve los cambios de la ficha, o los
 * problemas. Vida y Chakra máximos se recalculan con la fórmula (normas 6.3);
 * los actuales suben lo mismo que el máximo, para no perder el daño que lleva.
 */
export async function aplicarReparto(
  ficha: FichaParaReparto,
  pedido: PedidoRepartoApp,
  rutaDocs: string,
): Promise<{ problemas: string[]; cambios?: CambiosFicha }> {
  const atributos = leerAtributos(ficha.atributos);
  const cuerpo = leerCuerpo(ficha.cuerpo);
  const datos = obj(ficha.datos);

  let nivelRama: Parameters<typeof repartir>[3]['nivelRama'];
  let mejoraSuelta: Parameters<typeof repartir>[3]['mejoraSuelta'];
  let arbolLeido: ArbolLeido | undefined;
  let arbolSuelta: ArbolLeido | undefined;
  const arboles = pedido.rama || pedido.mejoraSuelta ? await arbolesLeidos(datos, rutaDocs) : [];
  if (pedido.mejoraSuelta) {
    const [pos, num] = String(pedido.mejoraSuelta.id).split(':').map(Number);
    arbolSuelta = arboles.find((a) => a.posicion === pos);
    if (!arbolSuelta || !arbolSuelta.detalles.has(num!)) return { problemas: ['La mejora suelta solo sirve para una rama que ya tienes'] };
    mejoraSuelta = {
      arbol: arbolSuelta.estado,
      rama: num!,
      mejora: Number(pedido.mejoraSuelta.mejora),
      mejorasEnTabla: arbolSuelta.detalles.get(num!)!.mejoras.length,
    };
  }
  if (pedido.rama) {
    const [pos, num] = String(pedido.rama.id).split(':').map(Number);
    arbolLeido = arboles.find((a) => a.posicion === pos);
    if (!arbolLeido || !arbolLeido.detalles.has(num!)) return { problemas: ['El nivel gratis solo sirve para una rama que ya tienes (normas 8.1)'] };
    nivelRama = {
      arbol: arbolLeido.estado,
      pedido: {
        rama: num!,
        mejoras: Array.isArray(pedido.rama.mejoras) ? pedido.rama.mejoras : [],
        mejorasEnTabla: arbolLeido.detalles.get(num!)!.mejoras.length,
        especialidad: typeof pedido.rama.especialidad === 'string' ? pedido.rama.especialidad : null,
        especialidadesEnRama: arbolLeido.detalles.get(num!)!.especialidades.map((e) => e.nombre),
      },
    };
  }

  const r = repartir(atributos, cuerpo, leerPendientes(ficha.pendientes), {
    ...(pedido.atributos ? { atributos: pedido.atributos } : {}),
    ...(pedido.cuerpo ? { cuerpo: pedido.cuerpo } : {}),
    ...(nivelRama ? { nivelRama } : {}),
    ...(mejoraSuelta ? { mejoraSuelta } : {}),
  });
  if (r.problemas.length) return { problemas: r.problemas };

  // Se guarda en la ficha: +1 nivel, sus mejoras y su especialidad en la rama subida, y la mejora suelta.
  let datosNuevos: Objeto | undefined;
  const cambiosRama = (leido: ArbolLeido, num: number, mejoras: number[], subeNivel: boolean) => {
    const tabla = leido.detalles.get(num)!.mejoras;
    const guardados = lista((datosNuevos ?? datos).arboles).map((a, i) => {
      if (i !== leido.posicion) return a;
      const o = obj(a);
      return {
        ...o,
        // El motor devuelve el nombre de la especialidad tal como está en el documento.
        ...(subeNivel && r.arbol ? { especialidades: [...lista(o.especialidades), ...r.arbol.especialidades.slice(leido.estado.especialidades.length)] } : {}),
        ramas: lista(o.ramas).map((x) => {
          const rx = obj(x);
          if (entero(rx.rama) !== num) return x;
          const nuevas = mejoras.map((i) => ({ indice: i, nombre: tabla[i]!.nombre }));
          return { ...rx, nivel: entero(rx.nivel) + (subeNivel ? 1 : 0), mejoras: [...lista(rx.mejoras), ...nuevas] };
        }),
      };
    });
    datosNuevos = { ...(datosNuevos ?? datos), arboles: guardados };
  };
  if (arbolLeido && pedido.rama && nivelRama) cambiosRama(arbolLeido, nivelRama.pedido.rama, pedido.rama.mejoras, true);
  if (arbolSuelta && mejoraSuelta) cambiosRama(arbolSuelta, mejoraSuelta.rama, [mejoraSuelta.mejora], false);

  const subeVida = calcularVida(r.cuerpo, r.atributos) - calcularVida(cuerpo, atributos);
  const subeChakra = calcularChakra(r.cuerpo, r.atributos) - calcularChakra(cuerpo, atributos);
  return {
    problemas: [],
    cambios: {
      atributos: r.atributos,
      cuerpo: r.cuerpo,
      pendientes: { ...r.pendientes },
      vidaActual: ficha.vidaActual + subeVida,
      chakraActual: ficha.chakraActual + subeChakra,
      ...(datosNuevos ? { datos: datosNuevos } : {}),
    },
  };
}
