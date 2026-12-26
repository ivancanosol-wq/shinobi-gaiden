import { conAlfa, esMejoraAlfa, ID_ALFA, maximoDeNinken, MEJORAS_ALFA, modificador, numerosDeNinken, type MejoraAlfa } from '@shinobi/motor';

import { calcularEstado, leerAtributos, leerCuerpo, type FichaParaEstado } from './estado.js';

/**
 * El Ninken de un PJ Inuzuka (Ivan, 24-12-2026: «cuando se crea una ficha Inuzuka se crea la ficha del ninken y sube
 * de nivel el PJ»). En `datos.ninken` solo van su nombre y su aspecto; los números salen siempre de los del PJ, así
 * que suben con él. Con Ninken Ikusei (INUZ202E) puede llevar más de uno.
 */
export interface Ninken {
  nombre: string;
  aspecto: string;
  /** Ōkami No Alfa (INUZ201E): el efecto, de la lista del motor; el nombre y la descripción, del jugador (Ivan, 26-12-2026). */
  alfa?: { mejora: MejoraAlfa; nombre: string; descripcion: string };
}

export const esInuzuka = (clan: unknown): boolean => typeof clan === 'string' && /inuzuka/i.test(clan);
/** Un NPC Inuzuka: por su apellido, su clan o las técnicas de su ficha. */
export const esInuzukaNPC = (nombre: string, ficha: unknown): boolean => esInuzuka(nombre) || esInuzuka((ficha as { clan?: unknown } | null | undefined)?.clan) || /\bINUZ\d{3}[BRE]\b/.test(JSON.stringify(ficha ?? {}));

const limpio = (v: unknown, largo: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, largo) : '');
const dePila = (nombre: string) => nombre.split(' ')[0]!;

const leerAlfa = (v: unknown): Pick<Ninken, 'alfa'> => {
  const a = (v ?? {}) as { mejora?: unknown; nombre?: unknown; descripcion?: unknown };
  return esMejoraAlfa(a.mejora) ? { alfa: { mejora: a.mejora, nombre: limpio(a.nombre, 40) || MEJORAS_ALFA[a.mejora].nombre, descripcion: limpio(a.descripcion, 200) } } : {};
};
const leerUno = (n: unknown): Ninken => ({ nombre: limpio((n as Ninken | null)?.nombre, 40), aspecto: limpio((n as Ninken | null)?.aspecto, 200), ...leerAlfa((n as Ninken | null)?.alfa) });

/** Los que lleva, como mucho `maximo`. Las fichas de antes no lo tienen puesto: uno, con el nombre de su dueño. */
export function ninkenDeFicha(f: { nombre: string; clan: string; datos?: unknown }, maximo = 1): Ninken[] {
  if (!esInuzuka(f.clan)) return [];
  const guardados = (f.datos as { ninken?: unknown } | null | undefined)?.ninken;
  const lista = (Array.isArray(guardados) ? guardados : []).map(leerUno).filter((n) => n.nombre);
  return (lista.length ? lista : [{ nombre: `Ninken de ${dePila(f.nombre)}`, aspecto: '' }]).slice(0, maximo);
}

/** Lo que pide el jugador (al crear la ficha o en ella), o por qué no puede ser. */
export function leerNinken(pedido: unknown, f: { nombre: string; clan: string }, maximo = 1, especialidades: string[] = [], antes: Ninken[] = []): { motivo: string } | { ninken: Ninken[] } {
  if (!esInuzuka(f.clan)) return { motivo: 'Solo los Inuzuka tienen un Ninken.' };
  if (!Array.isArray(pedido) || !pedido.length) return { motivo: 'Dime el nombre de tu Ninken.' };
  if (pedido.length > maximo) return { motivo: maximo === 1 ? 'Solo puedes tener un Ninken: para criar más hace falta Ninken Ikusei.' : `Puedes llevar ${maximo} Ninken como mucho (tu modificador de Destreza).` };
  // Una app sin actualizar no manda la mejora de Alfa: se queda la que tenía.
  const ninken = pedido.map((n, i) => ({ ...(antes[i]?.alfa ? { alfa: antes[i].alfa } : {}), ...leerUno(n) }));
  const alfas = ninken.filter((n) => n.alfa);
  const tenia = antes.find((n) => n.alfa)?.alfa;
  if (alfas.length && !tenia && !especialidades.includes(ID_ALFA)) return { motivo: 'Para darle una mejora hace falta Ōkami No Alfa.' };
  if (alfas.length > 1) return { motivo: 'Solo puede haber un Ninken Alfa: dar una mejora a otro pide comprar otra vez la especialidad.' };
  if (tenia && ninken[antes.findIndex((n) => n.alfa)]?.alfa?.mejora !== tenia.mejora) return { motivo: `La mejora de tu Alfa ya está elegida (${MEJORAS_ALFA[tenia.mejora].nombre}): puedes cambiarle el nombre y la descripción, no el efecto.` };
  if (ninken.some((n) => !n.nombre)) return { motivo: 'Cada Ninken necesita un nombre.' };
  const nombres = [f.nombre, dePila(f.nombre), ...ninken.map((n) => n.nombre)].map((n) => n.toLowerCase());
  if (new Set(nombres).size < nombres.length - (f.nombre === dePila(f.nombre) ? 1 : 0)) return { motivo: 'Ese nombre ya lo lleva otro: ponle uno distinto.' };
  return { ninken };
}

export interface NinkenParaApp {
  /** Cuántos puede llevar. */
  maximo: number;
  /** Tiene Ōkami No Alfa: lo que daría cada mejora ahora. */
  alfas?: { mejora: MejoraAlfa; nombre: string; efecto: string }[];
  lista: (Ninken & { atributos: ReturnType<typeof leerAtributos>; cuerpo: ReturnType<typeof leerCuerpo>; vidaMax: number; chakraMax: number; tamano: string })[];
}

/** Su ficha: nombre, aspecto y los números de ahora. */
export function ninkenParaApp(f: FichaParaEstado & { nombre: string; clan: string; datos?: unknown }, especialidades: string[]): NinkenParaApp | undefined {
  if (!esInuzuka(f.clan)) return undefined;
  const { barras } = calcularEstado({ contadorAprendizaje: 0, misionActiva: null, ficha: f });
  const atributos = leerAtributos(f.atributos);
  const maximo = maximoDeNinken(atributos, especialidades);
  const n = numerosDeNinken({ atributos, cuerpo: leerCuerpo(f.cuerpo), vidaMax: barras!.vidaMax, chakraMax: barras!.chakraMax });
  const mod = modificador(atributos.DES);
  const puede = especialidades.includes(ID_ALFA);
  return {
    maximo,
    ...(puede ? { alfas: (Object.keys(MEJORAS_ALFA) as MejoraAlfa[]).map((mejora) => ({ mejora, nombre: MEJORAS_ALFA[mejora].nombre, efecto: MEJORAS_ALFA[mejora].efecto(mod) })) } : {}),
    lista: ninkenDeFicha(f, maximo).map((x) => ({ ...x, ...n, cuerpo: conAlfa(n.cuerpo, puede ? x.alfa?.mejora : undefined, mod) })),
  };
}
