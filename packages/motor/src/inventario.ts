/**
 * Inventario durante la partida (normas 15.1 y 15.6): gastar munición o usos,
 * perder objetos y recibirlos. Lo pide el narrador con cambiar_inventario
 * (decisión del usuario, 12-12-2026); el espacio por categoría es el de 15.1.
 */
import { cabe, type CategoriaTienda, type Comprador, type ObjetoCatalogo, type ObjetoLlevado } from "./tienda.js";

export type Inventario = Comprador["inventario"];

const CATEGORIAS: CategoriaTienda[] = ["arrojadizas", "empunadas", "herramientas"];

function normal(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/** Dónde lleva el PJ un objeto con ese nombre (categoría y posiciones). */
export function buscarLlevado(inv: Inventario, nombre: string): { categoria: CategoriaTienda; indices: number[] } | null {
  const n = normal(nombre);
  for (const categoria of CATEGORIAS) {
    const indices = inv[categoria].flatMap((o, i) => (normal(o.nombre) === n ? [i] : []));
    if (indices.length) return { categoria, indices };
  }
  return null;
}

/** Unidades o usos que le quedan de un objeto (los que no tienen munición cuentan 1 cada uno). */
export function unidadesDe(inv: Inventario, nombre: string): number {
  const b = buscarLlevado(inv, nombre);
  if (!b) return 0;
  return b.indices.reduce((s, i) => s + (inv[b.categoria][i]!.municion ?? 1), 0);
}

/**
 * Gasta `cantidad` unidades o usos (kunais lanzados, sellos explosivos, píldoras…).
 * Se gastan primero los paquetes más gastados; un paquete a 0 sale del inventario
 * y deja libre su espacio. Si no tiene bastantes, no se gasta nada.
 */
export function gastarUnidades(inv: Inventario, nombre: string, cantidad: number): Inventario {
  if (!Number.isInteger(cantidad) || cantidad < 1) throw new Error("Cantidad no válida.");
  const b = buscarLlevado(inv, nombre);
  if (!b) throw new Error(`El PJ no lleva ${nombre}.`);
  const quedan = unidadesDe(inv, nombre);
  if (quedan < cantidad) throw new Error(`Solo le ${quedan === 1 ? "queda 1" : `quedan ${quedan}`} de ${nombre}.`);
  const lista = inv[b.categoria].map((o) => ({ ...o }));
  const orden = [...b.indices].sort((x, y) => (lista[x]!.municion ?? 1) - (lista[y]!.municion ?? 1));
  let falta = cantidad;
  const vacios = new Set<number>();
  for (const i of orden) {
    if (!falta) break;
    const tiene = lista[i]!.municion ?? 1;
    const usa = Math.min(tiene, falta);
    falta -= usa;
    // Un arma empuñada no desaparece al quedarse sin munición (el arco sin flechas).
    if (tiene - usa === 0 && b.categoria !== "empunadas") vacios.add(i);
    else lista[i]!.municion = tiene - usa;
  }
  return { ...inv, [b.categoria]: lista.filter((_, i) => !vacios.has(i)) };
}

/** Pierde `cantidad` objetos enteros (se rompe la katana, le roban la mochila…). */
export function perderObjetos(inv: Inventario, nombre: string, cantidad: number): Inventario {
  if (!Number.isInteger(cantidad) || cantidad < 1) throw new Error("Cantidad no válida.");
  const b = buscarLlevado(inv, nombre);
  if (!b) throw new Error(`El PJ no lleva ${nombre}.`);
  if (b.indices.length < cantidad) throw new Error(`Solo lleva ${b.indices.length} de ${nombre}.`);
  const fuera = new Set(b.indices.slice(0, cantidad));
  return { ...inv, [b.categoria]: inv[b.categoria].filter((_, i) => !fuera.has(i)) };
}

/**
 * Recibe `cantidad` objetos del catálogo (los encuentra, se los dan). Cada uno
 * ocupa su tamaño (normas 15.1); si alguno no cabe, no entra ninguno.
 */
export function recibirObjetos<C extends Pick<Comprador, "inventario" | "rasgos" | "capacidad">>(
  c: C,
  objeto: Pick<ObjetoCatalogo, "nombre" | "categoria" | "tamano" | "municion">,
  cantidad: number,
): C {
  if (!Number.isInteger(cantidad) || cantidad < 1) throw new Error("Cantidad no válida.");
  let actual = c;
  for (let i = 0; i < cantidad; i++) {
    if (!cabe({ ryos: 0, ...actual }, objeto)) {
      throw new Error(`${objeto.nombre} no cabe en ${objeto.categoria} (normas 15.1): tiene que dejar algo antes.`);
    }
    const nuevo: ObjetoLlevado = { nombre: objeto.nombre, tamano: objeto.tamano, ...(objeto.municion ? { municion: objeto.municion } : {}) };
    actual = { ...actual, inventario: { ...actual.inventario, [objeto.categoria]: [...actual.inventario[objeto.categoria], nuevo] } };
  }
  return actual;
}

/**
 * Recupera una unidad suelta (un kunai recogido, el hilo que llevaba atado): va a un paquete
 * empezado y, si no hay, ocupa su sitio. La flecha vuelve a su arco. Null si no le cabe.
 */
export function recuperarUnidad<C extends Pick<Comprador, "inventario" | "rasgos" | "capacidad">>(
  c: C,
  objeto: Pick<ObjetoCatalogo, "nombre" | "categoria" | "tamano" | "municion">,
): C | null {
  const lista = c.inventario[objeto.categoria];
  const i = lista.findIndex((o) => normal(o.nombre) === normal(objeto.nombre) && o.municion !== undefined && o.municion < (objeto.municion ?? 1));
  if (i < 0 && !cabe({ ryos: 0, ...c }, objeto)) return null;
  const nueva = i < 0 ? [...lista, { nombre: objeto.nombre, tamano: objeto.tamano, ...(objeto.municion ? { municion: 1 } : {}) }] : lista.map((o, j) => (j === i ? { ...o, municion: o.municion! + 1 } : o));
  return { ...c, inventario: { ...c.inventario, [objeto.categoria]: nueva } };
}
