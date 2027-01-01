import {
  ajustePrecio,
  buscarObjeto,
  CAPACIDAD_POR_CATEGORIA,
  comprarVarios,
  fraseVenta,
  leerCatalogo,
  MAXIMO_POR_COMPRA,
  maximoCompra,
  precioFinal,
  tiendaDisponible,
  piezasDe,
  PILDORA,
  cuantasTrae,
  type ArmaDeUso,
  type Comprador,
  type ObjetoCatalogo,
} from '@shinobi/motor';

import type { DatosSesion } from './datos-sesion.js';
import { leerRasgos, type FichaParaEstado } from './estado.js';
import { inventarioDe } from './ficha-datos.js';
import { leerDoc } from './prompts.js';

/**
 * Tienda (app.md 9; normas 15): las estanterías (GET /tienda) y la compra
 * (POST /tienda/comprar). Automática, sin IA: el motor comprueba los Ryos, el
 * espacio y las deudas, y el vendedor contesta con frases fijas (decisión del
 * usuario, 6-12-2026; sustituye al vendedor con Claude del 2-12-2026).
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

/** Todas las armas y herramientas con las que se lucha, también las que no se venden (Ōishi no ha, Kōketsu). */
export async function catalogoDeUso(rutaDocs: string): Promise<ArmaDeUso[]> {
  const todas: ArmaDeUso[] = leerCatalogo(await leerDoc(rutaDocs, 'objetos.md'), { deUso: true });
  // Las espadas y las cadenas de un par, sueltas: se llevan con el par (tablas/objetos.ts; Ivan, 1-1-2027).
  const sueltas = todas.flatMap((par) => piezasDe(par.nombre).map((x): ArmaDeUso => ({ ...par, ...x, gasta: par.nombre })));
  // Las píldoras de la Bolsa Ninja no tienen apartado en objetos.md, pero sí tabla.
  const pildora: ArmaDeUso = { ...buscarObjeto(todas, 'Kit de Analgésicos')!, nombre: PILDORA, descripcion: 'Píldora de la Bolsa Ninja: Chakra según tus Tenketsu o una Curación básica.', efectos: [], precio: 0, tamano: 1, municion: cuantasTrae(PILDORA) };
  return [...todas, ...sueltas, pildora];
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
    // Precio con Adinerado o Comprador ya aplicado, como se cobra.
    objetos: catalogo.map((o) => ({ ...o, precio: precioFinal(o.precio, ajuste.porcentaje), maximo: c ? maximoCompra(c, o) : 1 })),
  };
}

/**
 * POST /tienda/comprar (app.md 9; normas 15.6): compra directa, sin IA
 * (decisión del usuario, 6-12-2026). Normas 15.6: se descuentan los Ryos y el
 * objeto entra en el inventario respetando la capacidad (15.1); con deudas no
 * se compra (8.2). Si algo falla no se compra nada y se lanza el motivo.
 */
export async function comprarEnTienda(
  sesion: Pick<DatosSesion, 'actualizarFicha'>,
  partida: PartidaParaTienda & { id: string },
  pedido: { objeto?: unknown; cantidad?: unknown },
  rutaDocs: string,
): Promise<{ objeto: string; cantidad: number; precio: number; ryos: number; mensaje: string }> {
  const cerrada = motivoTiendaCerrada(partida);
  if (cerrada) throw new ErrorTienda(409, cerrada);
  const ficha = partida.ficha!;
  const catalogo = await catalogoTienda(rutaDocs);
  const o = typeof pedido.objeto === 'string' ? buscarObjeto(catalogo, pedido.objeto) : undefined;
  if (!o) throw new ErrorTienda(404, 'Ese objeto no está en el catálogo de la tienda.');
  const n = pedido.cantidad === undefined ? 1 : Number(pedido.cantidad);
  if (!Number.isInteger(n) || n < 1 || n > MAXIMO_POR_COMPRA) throw new ErrorTienda(400, 'Cantidad no válida.');
  const antes = await compradorDe(ficha, rutaDocs);
  let r;
  try {
    r = comprarVarios(antes, o, n);
  } catch (e) {
    throw new ErrorTienda(422, (e as Error).message);
  }
  const datos = { ...((ficha.datos as Record<string, unknown>) ?? {}) };
  const lista = Array.isArray(datos.inventario) ? [...(datos.inventario as unknown[])] : guardadoComoLista(antes);
  for (let i = 0; i < n; i++) lista.push({ nombre: o.nombre, categoria: o.categoria, tamano: o.tamano, municion: o.municion });
  datos.inventario = lista;
  const ryos = r.comprador.ryos;
  await sesion.actualizarFicha(partida.id, { ryos, datos });
  return { objeto: o.nombre, cantidad: n, precio: r.precio, ryos, mensaje: fraseVenta(o.nombre, n, r.precio, ryos, lista.length) };
}

export class ErrorTienda extends Error {
  constructor(
    readonly estado: number,
    mensaje: string,
  ) {
    super(mensaje);
  }
}

/** Si el inventario estaba guardado por categorías, pasa a lista para seguir añadiendo. */
function guardadoComoLista(c: Comprador): unknown[] {
  return (Object.keys(c.inventario) as (keyof Comprador['inventario'])[]).flatMap((cat) =>
    c.inventario[cat].map((o) => ({ ...o, categoria: cat })),
  );
}
