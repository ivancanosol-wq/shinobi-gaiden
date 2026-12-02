import {
  calcularChakra,
  calcularVida,
  CUERPO_MAX_BASE,
  motivoNoSubirRama,
  nivelMaxRama,
  nivelPorExp,
  repartir,
  subirDesbloqueaEspecialidad,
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
 * atributo, 1 de cuerpo y 1 nivel de rama gratis por nivel (normas 8.1). Las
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
  /** Normas 10: subirla desbloquea una especialidad, que se elige a la vez. */
  pideEspecialidad: boolean;
  especialidades: EspecialidadOpcion[];
  motivoBloqueo: string | null;
}

/** GET /ficha/reparto */
export interface OpcionesReparto {
  nivel: number;
  pendientes: { atributos: number; cuerpo: number; nivelesRama: number };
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
  rama?: { id: string; mejoras: number[]; especialidad?: string };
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
  return { atributo: entero(p.atributo), cuerpo: entero(p.cuerpo), ramaGratis: entero(p.ramaGratis) };
}

/** Normas 10: las especialidades de una rama, del bloque «**Especialidades**». */
export function especialidadesDeTexto(textoRama: string, rama: number): EspecialidadOpcion[] {
  const res: EspecialidadOpcion[] = [];
  const lineas = textoRama.split(/\r?\n/);
  lineas.forEach((l, i) => {
    const m = /^-\s+\*\*(.+?)\*\*\s*\(Especialidad\b/.exec(l);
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
  let candidatas = secciones.filter((s) => s.nivel === 3 && normalizar(s.titulo) === `rama ${rama}`);
  if (documento === 'tecnicas-academia') {
    const delArbol = secciones.find((s) => s.nivel === 2 && normalizar(s.titulo) === normalizar(arbol));
    candidatas = delArbol ? candidatas.filter((s) => delArbol.texto.includes(s.texto)) : [];
  }
  return candidatas[0]?.texto ?? null;
}

export interface DetalleRama {
  nombre: string;
  mejoras: Mejora[];
  especialidades: EspecialidadOpcion[];
}

export async function detalleRama(rutaDocs: string, documento: string, arbol: string, rama: number): Promise<DetalleRama> {
  const t = documento ? await textoRama(rutaDocs, documento, arbol, rama).catch(() => null) : null;
  if (!t) return { nombre: `Rama ${rama}`, mejoras: [], especialidades: [] };
  // La primera técnica de la rama le da nombre (normas 10).
  const nombre = /^-\s+\*\*(.+?)\*\*/m.exec(t)?.[1]?.trim() ?? `Rama ${rama}`;
  return { nombre, mejoras: mejorasDeTexto(t), especialidades: especialidadesDeTexto(t, rama) };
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

interface ArbolLeido {
  posicion: number;
  nombre: string;
  documento: string;
  estado: ArbolEstado;
  detalles: Map<number, DetalleRama>;
}

async function arbolesLeidos(datos: Objeto, rutaDocs: string): Promise<ArbolLeido[]> {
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
      estado: { ramas, especialidades: lista(o.especialidades).map(texto).filter(Boolean) },
      detalles,
    });
  }
  return res;
}

function especialidadesLibres(a: ArbolLeido): EspecialidadOpcion[] {
  // Normas 10: se elige entre las de una rama activa del árbol.
  const tomadas = new Set(a.estado.especialidades.map(normalizar));
  return [...a.detalles.values()].flatMap((d) => d.especialidades).filter((e) => !tomadas.has(normalizar(e.nombre)));
}

export async function opcionesReparto(ficha: FichaParaReparto, rutaDocs: string): Promise<OpcionesReparto> {
  const nivel = nivelPorExp(ficha.exp);
  const pend = leerPendientes(ficha.pendientes);
  const arboles = await arbolesLeidos(obj(ficha.datos), rutaDocs);
  const ramas: RamaReparto[] = arboles.flatMap((a) =>
    a.estado.ramas.map((r) => {
      const d = a.detalles.get(r.rama)!;
      const pide = subirDesbloqueaEspecialidad(a.estado);
      return {
        id: `${a.posicion}:${r.rama}`,
        arbol: a.nombre.replace(/^Clan\s+/, ''),
        rama: r.rama,
        nombre: d.nombre,
        nivel: r.nivel,
        nivelMax: nivelMaxRama(nivel),
        mejoras: d.mejoras.map((m) => ({ ...m, tomada: r.mejoras.includes(m.indice) })),
        pideEspecialidad: pide,
        especialidades: pide ? especialidadesLibres(a) : [],
        motivoBloqueo: d.mejoras.length ? motivoNoSubirRama(nivel, r, d.mejoras.length) : 'No se encuentran las mejoras de esta rama en los documentos',
      };
    }),
  );
  return {
    nivel,
    pendientes: { atributos: pend.atributo, cuerpo: pend.cuerpo, nivelesRama: pend.ramaGratis },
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
  const nivel = nivelPorExp(ficha.exp);
  const atributos = leerAtributos(ficha.atributos);
  const cuerpo = leerCuerpo(ficha.cuerpo);
  const datos = obj(ficha.datos);

  let nivelRama: Parameters<typeof repartir>[4]['nivelRama'];
  let arbolLeido: ArbolLeido | undefined;
  if (pedido.rama) {
    const [pos, num] = String(pedido.rama.id).split(':').map(Number);
    const arboles = await arbolesLeidos(datos, rutaDocs);
    arbolLeido = arboles.find((a) => a.posicion === pos);
    if (!arbolLeido || !arbolLeido.detalles.has(num!)) return { problemas: ['El nivel gratis solo sirve para una rama que ya tienes (normas 8.1)'] };
    const libres = especialidadesLibres(arbolLeido).map((e) => e.nombre);
    nivelRama = {
      arbol: arbolLeido.estado,
      pedido: {
        rama: num!,
        mejoras: Array.isArray(pedido.rama.mejoras) ? pedido.rama.mejoras : [],
        mejorasEnTabla: arbolLeido.detalles.get(num!)!.mejoras.length,
        ...(pedido.rama.especialidad ? { especialidad: pedido.rama.especialidad } : {}),
        especialidadesDisponibles: libres,
      },
    };
  }

  const r = repartir(nivel, atributos, cuerpo, leerPendientes(ficha.pendientes), {
    ...(pedido.atributos ? { atributos: pedido.atributos } : {}),
    ...(pedido.cuerpo ? { cuerpo: pedido.cuerpo } : {}),
    ...(nivelRama ? { nivelRama } : {}),
  });
  if (r.problemas.length) return { problemas: r.problemas };

  let datosNuevos: Objeto | undefined;
  if (r.arbol && arbolLeido && pedido.rama) {
    const num = Number(String(pedido.rama.id).split(':')[1]);
    const tabla = arbolLeido.detalles.get(num)!.mejoras;
    const arbolesGuardados = lista(datos.arboles).map((a, i) => {
      if (i !== arbolLeido!.posicion) return a;
      const o = obj(a);
      return {
        ...o,
        ramas: lista(o.ramas).map((x) => {
          const rx = obj(x);
          if (entero(rx.rama) !== num) return x;
          const nuevas = pedido.rama!.mejoras.map((i) => ({ indice: i, nombre: tabla[i]!.nombre }));
          return { ...rx, nivel: entero(rx.nivel) + 1, mejoras: [...lista(rx.mejoras), ...nuevas] };
        }),
        especialidades: r.arbol!.especialidades,
      };
    });
    datosNuevos = { ...datos, arboles: arbolesGuardados };
  }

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
