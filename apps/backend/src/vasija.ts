import { inventarioDe } from './ficha-datos.js';

/**
 * La vasija de Fukumimizu No Tsubo como objeto (Ivan, 27-12-2026): el PJ la recibe al aprender la especialidad, una
 * sola vez, y ocupa lo que diga objetos.md. Entra aunque no quepa: hasta que deje algo no podrá coger nada más.
 */
export const VASIJA = 'Vasija Aburame';
const ESPECIALIDAD = 'Fukumimizu No Tsubo';

type Objeto = Record<string, unknown>;
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Quien pierde la vasija no recibe otra: `vasijaEntregada` queda en la ficha. */
export function conVasija<T extends Objeto>(datos: T): T {
  if (datos.vasijaEntregada || !lista(datos.arboles).some((a) => lista((a as Objeto | null)?.especialidades).includes(ESPECIALIDAD))) return datos;
  const inv = datos.inventario;
  // Separado por categorías (fichas de antes) o en una lista, donde el tamaño sale de objetos.md por el nombre.
  const inventario = inv && typeof inv === 'object' && !Array.isArray(inv) ? { ...inv, herramientas: [...lista((inv as Objeto).herramientas), { nombre: VASIJA, tamano: 2 }] } : [...lista(inv), VASIJA];
  return { ...datos, inventario, vasijaEntregada: true };
}

/** Sin ella encima no se usa la especialidad. */
export async function motivoSinVasija(datos: unknown, rutaDocs: string): Promise<string | null> {
  const d = (datos ?? {}) as Objeto;
  if (!d.vasijaEntregada) return null;
  const { inventario } = await inventarioDe(d.inventario, rutaDocs);
  return inventario.herramientas.some((o) => o.nombre === VASIJA) ? null : 'El PJ no lleva su vasija: la perdió y tiene que recuperarla.';
}
