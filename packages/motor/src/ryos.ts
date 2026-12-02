/**
 * Ryos, precios y capacidad del inventario.
 * Referencia: normas-juego-shinobi.md, secciones 7, 8.2, 15.1 y 15.5.
 */

/** Normas 8.2: Ryos iniciales base. */
export const RYOS_INICIALES = 1500;

/** Normas 7: Adinerado y Comprador Impulsivo (sin grados). */
export interface RasgosDeRyos {
  adinerado?: boolean;
  compradorImpulsivo?: boolean;
}

/** Normas 7: Ryos de más con Adinerado o de menos con Comprador Impulsivo. */
export const RYOS_ADINERADO = 2000;
export const RYOS_COMPRADOR_IMPULSIVO = 2000;

/** Normas 7: Adinerado −10 % en la Tienda; Comprador Impulsivo +20 %. */
export const DESCUENTO_ADINERADO = 10;
export const RECARGO_COMPRADOR_IMPULSIVO = 20;

function comprobarRasgos(opts: RasgosDeRyos): void {
  if (opts.adinerado && opts.compradorImpulsivo) {
    throw new Error("Adinerado y Comprador Impulsivo son incompatibles (normas 7)");
  }
}

/**
 * Normas 8.2 y 7: Adinerado suma 2000; Comprador Impulsivo resta 2000
 * (puede quedar en deuda). Son incompatibles entre sí.
 */
export function ryosIniciales(opts: RasgosDeRyos = {}): number {
  comprobarRasgos(opts);
  if (opts.adinerado) return RYOS_INICIALES + RYOS_ADINERADO;
  if (opts.compradorImpulsivo) return RYOS_INICIALES - RYOS_COMPRADOR_IMPULSIVO;
  return RYOS_INICIALES;
}

/**
 * Normas 15.5: cada objeto cuesta el precio de objetos.md dividido entre 4,
 * redondeando hacia abajo.
 */
export function precioTienda(precioCatalogo: number): number {
  if (precioCatalogo < 0) throw new RangeError("Precio negativo");
  return Math.floor(precioCatalogo / 4);
}

/**
 * Precio final en la Tienda con Adinerado o Comprador Impulsivo.
 * Normas 15.5: precio de catálogo / 4, redondeando hacia abajo.
 * Normas 7: Adinerado −10 %; Comprador Impulsivo +20 %. Decisión del usuario (18-11-2026): el porcentaje se aplica
 * sobre el precio ya dividido entre 4 y se redondea siempre hacia arriba.
 */
export function precioFinalTienda(
  precioCatalogo: number,
  opts: RasgosDeRyos = {},
): number {
  comprobarRasgos(opts);
  const base = precioTienda(precioCatalogo);
  const porcentaje =
    100 -
    (opts.adinerado ? DESCUENTO_ADINERADO : 0) +
    (opts.compradorImpulsivo ? RECARGO_COMPRADOR_IMPULSIVO : 0);
  // Aritmética entera para evitar errores de coma flotante.
  return Math.ceil((base * porcentaje) / 100);
}

/** Normas 8.2: con Ryos en negativo no se puede comprar. */
export function puedeComprar(ryos: number, precio: number): boolean {
  return ryos >= 0 && ryos >= precio;
}

// ---------------------------------------------------------------------------
// Inventario (15.1)
// ---------------------------------------------------------------------------

export type CategoriaInventario = "arrojadizas" | "empunadas" | "herramientas";
export type Tamano = "pequeno" | "mediano" | "grande";

/** Normas 15.1: pequeño = 1, mediano = 2, grande = 3. */
export function puntosDeTamano(t: Tamano): number {
  return t === "pequeno" ? 1 : t === "mediano" ? 2 : 3;
}

/** Normas 15.1: 5 puntos de capacidad por categoría. */
export const CAPACIDAD_POR_CATEGORIA = 5;

/** Puntos ocupados en una categoría. */
export function puntosOcupados(objetos: readonly { tamano: Tamano }[]): number {
  return objetos.reduce((s, o) => s + puntosDeTamano(o.tamano), 0);
}

/**
 * Normas 15.1: ¿cabe un objeto nuevo en su categoría?
 * Bien Organizado (un objeto más de cada tipo, salvo espadas) se valida aparte
 * cuando esté el catálogo convertido.
 */
export function cabeEnInventario(
  ocupados: readonly { tamano: Tamano }[],
  nuevo: { tamano: Tamano },
): boolean {
  return puntosOcupados(ocupados) + puntosDeTamano(nuevo.tamano) <= CAPACIDAD_POR_CATEGORIA;
}
