/**
 * Tienda: catálogo, precios, espacio y compras.
 * Referencia: normas-juego-shinobi.md, secciones 7, 8.2, 15.1, 15.5 y 15.6.
 *
 * Lo usan el servidor (POST /tienda/comprar) y la demo web de la app, así que
 * las reglas son las mismas en los dos sitios. La Tienda es automática, sin IA:
 * el vendedor contesta con frases ya escritas (decisión del usuario, 6-12-2026).
 */
import { CAPACIDAD_POR_CATEGORIA, DESCUENTO_ADINERADO, precioTienda, RECARGO_COMPRADOR_IMPULSIVO } from "./ryos.js";

export type CategoriaTienda = "arrojadizas" | "empunadas" | "herramientas";

/** Un objeto de objetos.md que se puede comprar. */
export interface ObjetoCatalogo {
  nombre: string;
  categoria: CategoriaTienda;
  tamano: 1 | 2 | 3;
  /** Unidades o usos por compra. */
  municion: number;
  /** Se puede comprar varias veces de golpe (decisión del usuario, 2-12-2026). */
  acumulable: boolean;
  /** Cuántos se pueden comprar ahora (lo rellena quien enseña la estantería); 1 por defecto. */
  maximo: number;
  /** Precio de objetos.md, sin dividir. */
  precioCatalogo: number;
  /** Normas 15.5: entre 4, sin Adinerado ni Comprador. */
  precio: number;
  descripcion: string;
  efectos: string[];
  /** Cómo se ataca con el arma, como lo dice objetos.md («Empuñar y arrojar»); las herramientas no lo llevan. */
  uso?: string;
}

export interface ObjetoLlevado {
  nombre: string;
  tamano: 1 | 2 | 3;
  municion?: number;
}

/** Lo que la Tienda necesita del PJ. */
export interface Comprador {
  ryos: number;
  inventario: Record<CategoriaTienda, ObjetoLlevado[]>;
  /** Nombres de sus virtudes y defectos (normas 7). */
  rasgos: string[];
  /** Normas 15.1: 5 por categoría. */
  capacidad?: number;
}

const CATEGORIAS: Record<string, CategoriaTienda> = {
  Arrojadizas: "arrojadizas",
  Empuñadas: "empunadas",
  Herramientas: "herramientas",
};

const TAMANOS: Record<string, 1 | 2 | 3> = { Chico: 1, Mediano: 2, Grande: 3 };

/** Normas 15.1: Bien Organizado no vale para espadas. */
export const ESPADAS = ["Katana", "Tantō", "Espadas Kunai", "Ōishi no ha"];

/**
 * Lee objetos.md. Solo entra lo que se puede comprar: las tres categorías del
 * inventario (15.1), con precio y sin «No comprable» ni «No se vende en
 * tienda» (15.5). «Otros» es equipo por rango o recompensas (15.2).
 */
/** `deUso`: también las armas que no se venden (Ōishi no ha, Kōketsu), para saber qué hacen en combate. */
export function leerCatalogo(md: string, { deUso = false }: { deUso?: boolean } = {}): ObjetoCatalogo[] {
  const objetos: ObjetoCatalogo[] = [];
  let categoria: CategoriaTienda | null = null;
  const lineas = md.split(/\r?\n/);
  for (let i = 0; i < lineas.length; i++) {
    const l = lineas[i]!;
    const cat = /^## (.+)$/.exec(l);
    if (cat) {
      categoria = CATEGORIAS[cat[1]!.trim()] ?? null;
      continue;
    }
    const nom = /^### (.+)$/.exec(l);
    // El Kōketsu está en «Otros», pero es un arma empuñada (clan-kiri-akizu.md).
    const suya: CategoriaTienda | null = categoria ?? (deUso && nom?.[1]?.startsWith("Chakura Tō") ? "empunadas" : null);
    if (!nom || !suya) continue;
    // Bloque del objeto: hasta el siguiente encabezado.
    let j = i + 1;
    const bloque: string[] = [];
    while (j < lineas.length && !/^#{2,3} /.test(lineas[j]!)) bloque.push(lineas[j++]!);
    const texto = bloque.filter((b) => b.trim() !== "");
    const meta = texto[0] ?? "";
    const partes = meta.split("·").map((p) => p.trim());
    const tamano = TAMANOS[partes[0] ?? ""];
    const precioTxt = partes.find((p) => p.startsWith("Precio:")) ?? "";
    const precioNum = /([\d.]+)\s*ryos/i.exec(precioTxt);
    const municionTxt = partes.find((p) => p.startsWith("Munición:"));
    const noVenta = /No comprable|No se vende/i.test(meta);
    const precioCatalogo = precioNum ? Number(precioNum[1]!.replace(/\./g, "")) : 0;
    if (!tamano || (!deUso && (noVenta || precioCatalogo <= 0))) continue;
    const efectosLinea = texto.find((t) => t.startsWith("**Efectos:**")) ?? "";
    const municion = municionTxt ? Number(municionTxt.replace(/\D/g, "")) || 1 : 1;
    const uso = partes.find((p) => p.startsWith("Uso:"))?.slice(4).trim() ?? (categoria ? undefined : "Empuñar y Taijutsu");
    objetos.push({
      nombre: nom[1]!.trim(),
      ...(uso ? { uso } : {}),
      categoria: suya,
      tamano,
      municion,
      // Acumulable: trae munición (> 1) y no es un arma empuñada.
      acumulable: suya !== "empunadas" && municion > 1,
      maximo: 1,
      precioCatalogo,
      precio: precioCatalogo ? precioTienda(precioCatalogo) : 0,
      descripcion: texto
        .slice(1)
        .filter((t) => !t.startsWith("**Efectos:**"))
        .join("\n\n"),
      efectos: efectosLinea
        .replace("**Efectos:**", "")
        .split("·")
        .map((e) => e.trim())
        .filter(Boolean),
    });
  }
  return objetos;
}

/** Normas 7: Adinerado −10 %, Comprador Impulsivo +20 % (son incompatibles). */
export function ajustePrecio(rasgos: readonly string[]): { porcentaje: number; motivo: string | null } {
  if (rasgos.includes("Adinerado")) return { porcentaje: -DESCUENTO_ADINERADO, motivo: "Adinerado" };
  if (rasgos.includes("Comprador Impulsivo")) return { porcentaje: RECARGO_COMPRADOR_IMPULSIVO, motivo: "Comprador Impulsivo" };
  return { porcentaje: 0, motivo: null };
}

/** Normas 15.5: el porcentaje va sobre el precio ya dividido entre 4 y se redondea hacia arriba. */
export function precioFinal(precio: number, porcentaje: number): number {
  return Math.ceil((precio * (100 + porcentaje)) / 100);
}

export function puntosEn(objetos: readonly ObjetoLlevado[]): number {
  return objetos.reduce((s, o) => s + o.tamano, 0);
}

/**
 * Normas 15.1: 5 puntos por categoría. Bien Organizado deja llevar un objeto
 * más en cada categoría aunque no quepa (salvo espadas).
 */
export function cabe(c: Comprador, objeto: Pick<ObjetoCatalogo, "nombre" | "categoria" | "tamano">): boolean {
  const capacidad = c.capacidad ?? CAPACIDAD_POR_CATEGORIA;
  const usado = puntosEn(c.inventario[objeto.categoria]);
  if (usado + objeto.tamano <= capacidad) return true;
  if (!c.rasgos.includes("Bien Organizado") || ESPADAS.includes(objeto.nombre)) return false;
  // El objeto extra solo puede ser uno: si ya se pasa de la capacidad, no entra otro.
  return usado <= capacidad;
}

export function formatoRyos(n: number): string {
  const signo = n < 0 ? "−" : "";
  return signo + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Por qué no se puede comprar (o null si se puede). */
export function motivoNoCompra(c: Comprador, objeto: ObjetoCatalogo, precio: number): string | null {
  // Normas 8.2: con Ryos en negativo no se compra.
  if (c.ryos < 0) return "Tienes deudas: con Ryos en negativo no se puede comprar.";
  if (c.ryos < precio) return `Te faltan ${formatoRyos(precio - c.ryos)} Ryos.`;
  if (!cabe(c, objeto)) {
    const libre = Math.max(0, (c.capacidad ?? CAPACIDAD_POR_CATEGORIA) - puntosEn(c.inventario[objeto.categoria]));
    return `No cabe: te ${libre === 1 ? "queda 1 punto libre" : `quedan ${libre} puntos libres`} y ocupa ${objeto.tamano}.`;
  }
  return null;
}

/** Normas 15.6: descuenta los Ryos y añade el objeto con su munición. */
export function comprar<C extends Comprador>(c: C, objeto: ObjetoCatalogo): { comprador: C; precio: number } {
  const precio = precioFinal(objeto.precio, ajustePrecio(c.rasgos).porcentaje);
  const motivo = motivoNoCompra(c, objeto, precio);
  if (motivo) throw new Error(motivo);
  const nuevo: ObjetoLlevado = { nombre: objeto.nombre, tamano: objeto.tamano, municion: objeto.municion };
  return {
    precio,
    comprador: {
      ...c,
      ryos: c.ryos - precio,
      inventario: { ...c.inventario, [objeto.categoria]: [...c.inventario[objeto.categoria], nuevo] },
    },
  };
}

/**
 * Compra `cantidad` veces (solo los acumulables admiten más de 1). Cada compra
 * ocupa su tamaño y se comprueba una a una: si una no cabe o no llega, no se
 * compra ninguna.
 */
export function comprarVarios<C extends Comprador>(c: C, objeto: ObjetoCatalogo, cantidad = 1): { comprador: C; precio: number } {
  if (!Number.isInteger(cantidad) || cantidad < 1) throw new Error("Cantidad no válida.");
  if (cantidad > 1 && !objeto.acumulable) throw new Error(`${objeto.nombre} se compra de uno en uno.`);
  let actual = c;
  let total = 0;
  for (let i = 0; i < cantidad; i++) {
    const r = comprar(actual, objeto);
    actual = r.comprador;
    total += r.precio;
  }
  return { comprador: actual, precio: total };
}

/** Máximo de una compra de golpe. */
export const MAXIMO_POR_COMPRA = 10;

/** Cuántas veces se puede comprar ahora mismo (Ryos y espacio), hasta 10. */
export function maximoCompra(c: Comprador, objeto: ObjetoCatalogo): number {
  if (!objeto.acumulable) return 1;
  let actual = c;
  let n = 0;
  while (n < MAXIMO_POR_COMPRA) {
    try {
      actual = comprar(actual, objeto).comprador;
      n++;
    } catch {
      break;
    }
  }
  return Math.max(1, n);
}

/** Busca un objeto por nombre, sin mirar mayúsculas ni acentos. */
export function buscarObjeto(catalogo: readonly ObjetoCatalogo[], nombre: string): ObjetoCatalogo | undefined {
  const n = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  return catalogo.find((o) => n(o.nombre) === n(nombre));
}

/* ------------------------------------------------------------------ Vendedor */
/* Frases predefinidas del vendedor (sin IA, decisión del usuario, 6-12-2026).
   El vendedor es Claude disfrazado de tendero, como su avatar (Ivan, 10-12-2026). */

/** Saludo al entrar en la tienda (normas 15.6: tienda del lugar donde está el PJ). */
export function saludoVendedor(lugar: string): string {
  return lugar === "De camino"
    ? "Una campanilla suena al abrir la puerta de un puesto junto al camino. Detrás del mostrador, un tendero joven de ojos rojos, con un sombrero cónico de paja sobre el pelo blanco y chaqueta parda de comerciante, hace girar un ryo entre los dedos. «Pasa, viajero. Mira lo que quieras y dime qué te llevas.»"
    : `Una campanilla suena al abrir la puerta de la tienda de armas de ${lugar}. Detrás del mostrador, un tendero joven de ojos rojos, con un sombrero cónico de paja sobre el pelo blanco y chaqueta parda de comerciante, levanta la vista de la piedra de afilar. «Pasa, pasa. Mira lo que quieras de las estanterías y dime qué te llevas.»`;
}

const CIERRES_VENTA = [
  "Buena elección. Cuídalo, que no hago devoluciones.",
  "Aquí tienes. Que te traiga suerte en la próxima misión.",
  "Hecho. Vuelve cuando quieras, shinobi.",
  "Trato hecho. Úsalo con cabeza.",
];

/** Lo que dice el vendedor tras una compra. `turno` elige la frase (0, 1, 2…). */
export function fraseVenta(nombre: string, cantidad: number, precio: number, ryosQuedan: number, turno = 0): string {
  const que = cantidad > 1 ? `${cantidad} de ${nombre}` : nombre;
  const cierre = CIERRES_VENTA[Math.abs(turno) % CIERRES_VENTA.length];
  return `El vendedor deja ${que} sobre el mostrador. «Son ${formatoRyos(precio)} Ryos. ${cierre}» Te quedan ${formatoRyos(ryosQuedan)} Ryos.`;
}

/** Lo que dice el vendedor cuando no puede venderte algo; `motivo` sale del motor. */
export function fraseRechazo(motivo: string): string {
  if (/deudas/i.test(motivo)) return `El vendedor cruza los brazos. «Primero paga lo que debes, shinobi.» (${motivo})`;
  if (/faltan/i.test(motivo)) return `El vendedor cuenta tus monedas y niega con la cabeza. «No te llega.» (${motivo})`;
  if (/cabe/i.test(motivo)) return `El vendedor mira tu equipo. «¿Y dónde piensas meterlo?» (${motivo})`;
  if (/cerrada/i.test(motivo)) return `La puerta está cerrada. (${motivo})`;
  return `El vendedor niega con la cabeza. «Eso no puede ser.» (${motivo})`;
}
