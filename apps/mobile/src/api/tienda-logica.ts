/**
 * Tienda automática (app.md 9; normas 15): todo con código, sin IA.
 *
 * Este archivo no depende de React ni de la app: es el mismo que usará el
 * backend (leyendo docs/objetos.md al vuelo, como las técnicas). En la demo
 * lo usa demo.ts con una copia de objetos.md.
 */
import type { FichaPJ, ObjetoPJ, ObjetoTienda, CategoriaTienda } from './tipos';

const CATEGORIAS: Record<string, CategoriaTienda> = {
  Arrojadizas: 'arrojadizas',
  Empuñadas: 'empunadas',
  Herramientas: 'herramientas',
};

const TAMANOS: Record<string, 1 | 2 | 3> = { Chico: 1, Mediano: 2, Grande: 3 };

/** Normas 15.1: Bien Organizado no vale para espadas. */
const ESPADAS = ['Katana', 'Tantō', 'Espadas Kunai', 'Ōishi no ha'];

/**
 * Lee objetos.md. Solo entra lo que se puede comprar: las tres categorías del
 * inventario (15.1), con precio y sin «No comprable» ni «No se vende en
 * tienda» (15.5). «Otros» es equipo por rango o recompensas (15.2).
 */
export function leerCatalogo(md: string): ObjetoTienda[] {
  const objetos: ObjetoTienda[] = [];
  let categoria: CategoriaTienda | null = null;
  const lineas = md.split(/\r?\n/);
  for (let i = 0; i < lineas.length; i++) {
    const l = lineas[i];
    const cat = l.match(/^## (.+)$/);
    if (cat) {
      categoria = CATEGORIAS[cat[1].trim()] ?? null;
      continue;
    }
    const nom = l.match(/^### (.+)$/);
    if (!nom || !categoria) continue;
    // Bloque del objeto: hasta el siguiente encabezado.
    let j = i + 1;
    const bloque: string[] = [];
    while (j < lineas.length && !/^#{2,3} /.test(lineas[j])) bloque.push(lineas[j++]);
    const texto = bloque.filter((b) => b.trim() !== '');
    const meta = texto[0] ?? '';
    const partes = meta.split('·').map((p) => p.trim());
    const tamano = TAMANOS[partes[0]];
    const precioTxt = partes.find((p) => p.startsWith('Precio:')) ?? '';
    const precioNum = precioTxt.match(/([\d.]+)\s*ryos/i);
    const municionTxt = partes.find((p) => p.startsWith('Munición:'));
    const noVenta = /No comprable|No se vende/i.test(meta);
    const precioCatalogo = precioNum ? Number(precioNum[1].replace(/\./g, '')) : 0;
    if (!tamano || noVenta || precioCatalogo <= 0) continue;
    const efectosLinea = texto.find((t) => t.startsWith('**Efectos:**')) ?? '';
    const municion = municionTxt ? Number(municionTxt.replace(/\D/g, '')) || 1 : 1;
    objetos.push({
      nombre: nom[1].trim(),
      categoria,
      tamano,
      municion,
      // Decisión de Ivan (2-dic): lo acumulable se puede comprar varias veces de golpe.
      // Se toma como acumulable lo que trae munición (> 1) y no es un arma empuñada.
      acumulable: categoria !== 'empunadas' && municion > 1,
      maximo: 1,
      precioCatalogo,
      precio: precioTienda(precioCatalogo),
      descripcion: texto.slice(1).filter((t) => !t.startsWith('**Efectos:**')).join('\n\n'),
      efectos: efectosLinea
        .replace('**Efectos:**', '')
        .split('·')
        .map((e) => e.trim())
        .filter(Boolean),
    });
  }
  return objetos;
}

/** Normas 15.5: precio de objetos.md entre 4, redondeando hacia abajo. */
export function precioTienda(precioCatalogo: number): number {
  return Math.floor(precioCatalogo / 4);
}

/** Ajuste por virtudes y defectos (normas 7 sin grados): Adinerado −10 %, Comprador Impulsivo +20 %. */
export function ajustePrecio(ficha: Pick<FichaPJ, 'virtudes' | 'defectos'>): { porcentaje: number; motivo: string | null } {
  if (ficha.virtudes.some((v) => v.nombre === 'Adinerado')) return { porcentaje: -10, motivo: 'Adinerado' };
  if (ficha.defectos.some((d) => d.nombre === 'Comprador Impulsivo')) return { porcentaje: 20, motivo: 'Comprador Impulsivo' };
  return { porcentaje: 0, motivo: null };
}

/** Normas 15.5: el porcentaje va sobre el precio ya dividido entre 4 y se redondea hacia arriba. */
export function precioFinal(precio: number, porcentaje: number): number {
  return Math.ceil((precio * (100 + porcentaje)) / 100);
}

export function puntosOcupados(objetos: readonly ObjetoPJ[]): number {
  return objetos.reduce((s, o) => s + o.tamano, 0);
}

/**
 * Normas 15.1: 5 puntos por categoría. Bien Organizado deja llevar un objeto
 * más en cada categoría aunque no quepa (salvo espadas).
 */
export function cabe(ficha: FichaPJ, objeto: ObjetoTienda): boolean {
  const lista = ficha.inventario[objeto.categoria];
  const usado = puntosOcupados(lista);
  if (usado + objeto.tamano <= ficha.capacidad) return true;
  const bienOrganizado = ficha.virtudes.some((v) => v.nombre === 'Bien Organizado');
  if (!bienOrganizado || ESPADAS.includes(objeto.nombre)) return false;
  // El objeto extra solo puede ser uno: si ya se pasa de 5, no entra otro.
  return usado <= ficha.capacidad;
}

/** Por qué no se puede comprar (o null si se puede). */
export function motivoNoCompra(ficha: FichaPJ, objeto: ObjetoTienda, precio: number): string | null {
  // Normas 8.2: con Ryos en negativo no se compra.
  if (ficha.ryos < 0) return 'Tienes deudas: con Ryos en negativo no se puede comprar.';
  if (ficha.ryos < precio) return `Te faltan ${formatoRyos(precio - ficha.ryos)} Ryos.`;
  if (!cabe(ficha, objeto)) {
    const libre = Math.max(0, ficha.capacidad - puntosOcupados(ficha.inventario[objeto.categoria]));
    return `No cabe: te ${libre === 1 ? 'queda 1 punto libre' : `quedan ${libre} puntos libres`} y ocupa ${objeto.tamano}.`;
  }
  return null;
}

/**
 * Compra `cantidad` veces (solo los acumulables admiten más de 1). Cada compra
 * ocupa su tamaño y se comprueba una a una: si una no cabe o no llega, no se
 * compra ninguna.
 */
export function comprarVarios(ficha: FichaPJ, objeto: ObjetoTienda, cantidad = 1): { ficha: FichaPJ; precio: number } {
  if (!Number.isInteger(cantidad) || cantidad < 1) throw new Error('Cantidad no válida.');
  if (cantidad > 1 && !objeto.acumulable) throw new Error(`${objeto.nombre} se compra de uno en uno.`);
  let f = ficha;
  let total = 0;
  for (let i = 0; i < cantidad; i++) {
    const r = comprar(f, objeto);
    f = r.ficha;
    total += r.precio;
  }
  return { ficha: f, precio: total };
}

/** Cuántas veces se puede comprar ahora mismo (Ryos y espacio), hasta 10. */
export function maximoCompra(ficha: FichaPJ, objeto: ObjetoTienda): number {
  if (!objeto.acumulable) return 1;
  let f = ficha;
  let n = 0;
  while (n < 10) {
    try {
      f = comprar(f, objeto).ficha;
      n++;
    } catch {
      break;
    }
  }
  return Math.max(1, n);
}

/** Compra: descuenta los Ryos y añade el objeto con su munición (normas 15.6). */
export function comprar(ficha: FichaPJ, objeto: ObjetoTienda): { ficha: FichaPJ; precio: number } {
  const precio = precioFinal(objeto.precio, ajustePrecio(ficha).porcentaje);
  const motivo = motivoNoCompra(ficha, objeto, precio);
  if (motivo) throw new Error(motivo);
  const nuevo: ObjetoPJ = { nombre: objeto.nombre, tamano: objeto.tamano, municion: objeto.municion };
  return {
    precio,
    ficha: {
      ...ficha,
      ryos: ficha.ryos - precio,
      inventario: { ...ficha.inventario, [objeto.categoria]: [...ficha.inventario[objeto.categoria], nuevo] },
    },
  };
}

export function formatoRyos(n: number): string {
  const signo = n < 0 ? '−' : '';
  return signo + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
