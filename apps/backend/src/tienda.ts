import {
  ajustePrecio,
  buscarObjeto,
  CAPACIDAD_POR_CATEGORIA,
  comprarVarios,
  formatoRyos,
  leerCatalogo,
  MAXIMO_POR_COMPRA,
  maximoCompra,
  precioFinal,
  tiendaDisponible,
  type Comprador,
  type ObjetoCatalogo,
} from '@shinobi/motor';

import { ErrorHerramienta, type Herramienta } from './claude.js';
import type { DatosSesion } from './datos-sesion.js';
import { leerRasgos, type FichaParaEstado } from './estado.js';
import { inventarioDe } from './ficha-datos.js';
import { leerDoc } from './prompts.js';

/**
 * Tienda (app.md 9; normas 15): las estanterías (GET /tienda) y la venta.
 * Claude hace de vendedor y vende solo con la herramienta `vender`, que
 * comprueba con el motor los Ryos, el espacio y las deudas (decisión del
 * usuario, 2-12-2026).
 */

const NOMBRE_ALDEA: Record<string, string> = { KONOHA: 'Konoha', KIRI: 'Kiri', SUNA: 'Suna', IWA: 'Iwa', KUMO: 'Kumo' };

/** GET /tienda (contrato `EstadoTienda` de apps/mobile/src/api/tipos.ts). */
export interface EstadoTienda {
  abierta: boolean;
  motivoCerrada: string | null;
  lugar: string;
  ryos: number;
  ajuste: { porcentaje: number; motivo: string | null };
  inventario: Comprador['inventario'];
  capacidad: number;
  bienOrganizado: boolean;
  objetos: ObjetoCatalogo[];
}

export interface PartidaParaTienda {
  misionActiva: { enPausaExamen: boolean } | null;
  ficha: (FichaParaEstado & { ryos: number }) | null;
}

export async function catalogoTienda(rutaDocs: string): Promise<ObjetoCatalogo[]> {
  return leerCatalogo(await leerDoc(rutaDocs, 'objetos.md'));
}

export async function compradorDe(ficha: FichaParaEstado & { ryos: number }, rutaDocs: string): Promise<Comprador> {
  const { inventario } = await inventarioDe((ficha.datos as Record<string, unknown> | null)?.inventario, rutaDocs);
  return { ryos: ficha.ryos, inventario, rasgos: leerRasgos(ficha.datos).map((r) => r.nombre), capacidad: CAPACIDAD_POR_CATEGORIA };
}

/** Normas 15.6: dónde está la tienda. Sin registro del último lugar, la aldea del PJ. */
function lugarDe(ficha: FichaParaEstado): string {
  const renegado = (ficha.datos as Record<string, unknown> | null)?.renegado === true;
  return renegado ? 'De camino' : (NOMBRE_ALDEA[ficha.aldea ?? ''] ?? 'De camino');
}

/** Normas 15.6 y 8.4: cerrada con una misión a medias, salvo los 30 días de un examen. */
export function motivoTiendaCerrada(partida: PartidaParaTienda): string | null {
  if (!partida.ficha) return 'Primero crea tu personaje.';
  const abierta = tiendaDisponible({
    misionActiva: partida.misionActiva !== null,
    enPausaDe30DiasDeExamen: partida.misionActiva?.enPausaExamen ?? false,
  });
  return abierta ? null : 'La tienda está cerrada mientras tengas una misión a medias.';
}

export async function estadoTienda(partida: PartidaParaTienda, rutaDocs: string): Promise<EstadoTienda> {
  const catalogo = await catalogoTienda(rutaDocs);
  const motivo = motivoTiendaCerrada(partida);
  const f = partida.ficha;
  const c = f ? await compradorDe(f, rutaDocs) : null;
  const ajuste = c ? ajustePrecio(c.rasgos) : { porcentaje: 0, motivo: null };
  return {
    abierta: motivo === null,
    motivoCerrada: motivo,
    lugar: f ? lugarDe(f) : 'De camino',
    ryos: f?.ryos ?? 0,
    ajuste,
    inventario: c?.inventario ?? { arrojadizas: [], empunadas: [], herramientas: [] },
    capacidad: CAPACIDAD_POR_CATEGORIA,
    bienOrganizado: c?.rasgos.includes('Bien Organizado') ?? false,
    // Precio con Adinerado o Comprador ya aplicado, como lo cobra el vendedor.
    objetos: catalogo.map((o) => ({ ...o, precio: precioFinal(o.precio, ajuste.porcentaje), maximo: c ? maximoCompra(c, o) : 1 })),
  };
}

/** Catálogo en texto para el vendedor: nombre, precio final, tamaño y unidades. */
export async function catalogoParaVendedor(ficha: FichaParaEstado & { ryos: number }, rutaDocs: string): Promise<string> {
  const c = await compradorDe(ficha, rutaDocs);
  const { porcentaje } = ajustePrecio(c.rasgos);
  const catalogo = await catalogoTienda(rutaDocs);
  const titulo = { arrojadizas: 'Arrojadizas', empunadas: 'Empuñadas', herramientas: 'Herramientas' } as const;
  return (Object.keys(titulo) as (keyof typeof titulo)[])
    .map(
      (cat) =>
        `${titulo[cat]}:\n` +
        catalogo
          .filter((o) => o.categoria === cat)
          .map((o) => `- ${o.nombre}: ${formatoRyos(precioFinal(o.precio, porcentaje))} Ryos, ocupa ${o.tamano}${o.municion > 1 ? `, ${o.municion} unidades` : ''}${o.acumulable ? ', se puede comprar varias veces' : ''}. ${o.efectos.join(' · ')}`)
          .join('\n'),
    )
    .join('\n\n');
}

export function textoInventario(c: Comprador): string {
  const t = { arrojadizas: 'Arrojadizas', empunadas: 'Empuñadas', herramientas: 'Herramientas' } as const;
  return (Object.keys(t) as (keyof typeof t)[])
    .map((k) => {
      const l = c.inventario[k];
      const usado = l.reduce((s, o) => s + o.tamano, 0);
      return `- ${t[k]} (${usado}/${c.capacidad ?? CAPACIDAD_POR_CATEGORIA}): ${l.map((o) => o.nombre).join(', ') || 'vacío'}`;
    })
    .join('\n');
}

export interface ContextoVenta {
  sesion: DatosSesion;
  rutaDocs: string;
  partidaId: string;
  /** La ficha en memoria: se actualiza tras cada venta para la siguiente. */
  ficha: FichaParaEstado & { ryos: number };
}

/**
 * Herramienta del vendedor. Normas 15.6: al comprar se descuentan los Ryos y
 * el objeto entra en el inventario respetando la capacidad (15.1); con deudas
 * no se compra (8.2). Si algo falla, no se vende nada y Claude recibe el motivo.
 */
export function herramientaVender(ctx: ContextoVenta): Herramienta {
  return {
    definicion: {
      name: 'vender',
      description:
        'Vende al jugador un objeto del catálogo. Úsala solo cuando el jugador diga claramente que lo compra (por ejemplo «Quiero comprar 2 de Kunai»). El backend comprueba los Ryos, el espacio del inventario y las deudas, descuenta el dinero y guarda el objeto. Si devuelve un error, no se ha vendido nada: díselo al jugador dentro de la escena.',
      input_schema: {
        type: 'object',
        properties: {
          objeto: { type: 'string', description: 'Nombre exacto del objeto, como en el catálogo' },
          cantidad: { type: 'integer', minimum: 1, maximum: MAXIMO_POR_COMPRA, description: 'Solo más de 1 en objetos que se pueden comprar varias veces' },
        },
        required: ['objeto'],
      },
    },
    async ejecutar(entrada) {
      const { objeto, cantidad = 1 } = (entrada ?? {}) as { objeto?: unknown; cantidad?: unknown };
      const catalogo = await catalogoTienda(ctx.rutaDocs);
      const o = typeof objeto === 'string' ? buscarObjeto(catalogo, objeto) : undefined;
      if (!o) throw new ErrorHerramienta('Ese objeto no está en el catálogo de la tienda');
      const n = Number(cantidad);
      const antes = await compradorDe(ctx.ficha, ctx.rutaDocs);
      let r;
      try {
        r = comprarVarios(antes, o, n);
      } catch (e) {
        throw new ErrorHerramienta((e as Error).message);
      }
      const datos = { ...((ctx.ficha.datos as Record<string, unknown>) ?? {}) };
      const lista = Array.isArray(datos.inventario) ? [...(datos.inventario as unknown[])] : guardadoComoLista(antes);
      for (let i = 0; i < n; i++) lista.push({ nombre: o.nombre, categoria: o.categoria, tamano: o.tamano, municion: o.municion });
      datos.inventario = lista;
      const ryos = r.comprador.ryos;
      await ctx.sesion.actualizarFicha(ctx.partidaId, { ryos, datos });
      Object.assign(ctx.ficha, { ryos, datos });
      return {
        vendido: `${n > 1 ? `${n} × ` : ''}${o.nombre}`,
        precio: r.precio,
        ryosQuedan: ryos,
        inventario: textoInventario(r.comprador),
      };
    },
  };
}

/** Si el inventario estaba guardado por categorías, pasa a lista para seguir añadiendo. */
function guardadoComoLista(c: Comprador): unknown[] {
  return (Object.keys(c.inventario) as (keyof Comprador['inventario'])[]).flatMap((cat) =>
    c.inventario[cat].map((o) => ({ ...o, categoria: cat })),
  );
}
