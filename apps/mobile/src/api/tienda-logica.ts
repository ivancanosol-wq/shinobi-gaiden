/**
 * Tienda (app.md 9; normas 15) con la ficha de la app. Las reglas están en el
 * motor (packages/motor/src/tienda.ts), las mismas que usa el servidor en
 * POST /tienda/comprar; aquí solo se adaptan a `FichaPJ`. Lo usan la pantalla de la
 * Tienda y la demo web.
 */
import * as motor from '@shinobi/motor';

import type { FichaPJ, ObjetoPJ, ObjetoTienda } from './tipos';

export { buscarObjeto, formatoRyos, fraseRechazo, fraseVenta, leerCatalogo, precioFinal, saludoVendedor } from '@shinobi/motor';

const rasgos = (f: Pick<FichaPJ, 'virtudes' | 'defectos'>) => [...f.virtudes, ...f.defectos].map((r) => r.nombre);
const comprador = (f: FichaPJ): motor.Comprador => ({ ryos: f.ryos, inventario: f.inventario, rasgos: rasgos(f), capacidad: f.capacidad });

export function ajustePrecio(ficha: Pick<FichaPJ, 'virtudes' | 'defectos'>) {
  return motor.ajustePrecio(rasgos(ficha));
}

export function puntosOcupados(objetos: readonly ObjetoPJ[]): number {
  return motor.puntosEn(objetos);
}

export function comprarVarios(ficha: FichaPJ, objeto: ObjetoTienda, cantidad = 1): { ficha: FichaPJ; precio: number } {
  const r = motor.comprarVarios(comprador(ficha), objeto, cantidad);
  return { precio: r.precio, ficha: { ...ficha, ryos: r.comprador.ryos, inventario: r.comprador.inventario } };
}

export function maximoCompra(ficha: FichaPJ, objeto: ObjetoTienda): number {
  return motor.maximoCompra(comprador(ficha), objeto);
}
