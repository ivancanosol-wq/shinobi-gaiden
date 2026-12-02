import { normalizar, seccionesDe } from './documentos.js';

/**
 * Orígenes del PJ (normas 5.4): un origen de cada uno de los cinco bloques.
 * Algunos fijan una virtud o un defecto. El gancho es secreto: solo lo ve
 * Claude, nunca se manda a la app.
 */

export const BLOQUES = ['Familia', 'Infancia', 'Academia', 'Marca del pasado', 'Vínculo'] as const;
export type Bloque = (typeof BLOQUES)[number];

export interface RasgoFijado {
  nombre: string;
  valor: number;
}

export interface Origen {
  bloque: Bloque;
  nombre: string;
  significado: string;
  /** Interno de Claude (normas 5.4, «Secreto»). */
  gancho: string;
  fija: RasgoFijado[];
}

function celdas(linea: string): string[] {
  return linea.split('|').slice(1, -1).map((c) => c.trim());
}

function numero(t: string): number {
  return Number(t.replace('−', '-').replace('+', '').trim());
}

/** Lee la sección 5.4: la tabla de rasgos fijados y las tablas de cada bloque. */
export function parsearOrigenes(texto: string): Origen[] {
  const lineas = texto.split(/\r?\n/);

  // «| Hijo de un traidor | Familia | Pasado Oscuro y Último Acto | −2 y −3 |»
  const fijados = new Map<string, RasgoFijado[]>();
  const inicioFijados = lineas.findIndex((l) => /^\|\s*Origen\s*\|\s*Bloque\s*\|\s*Fija\s*\|/.test(l));
  if (inicioFijados >= 0) {
    for (const l of lineas.slice(inicioFijados + 2)) {
      if (!l.startsWith('|')) break;
      const [origen = '', , fija = '', valor = ''] = celdas(l);
      // «Contactos (el tutor)» → «Contactos»: el paréntesis es solo una aclaración.
      const nombres = fija.split(/\s+y\s+/).map((n) => n.replace(/\s*\(.*\)\s*$/, '').trim());
      const valores = valor.split(/\s+y\s+/).map(numero);
      fijados.set(normalizar(origen), nombres.map((nombre, i) => ({ nombre, valor: valores[i] ?? valores[0]! })));
    }
  }

  // «**1. Familia: quiénes son los suyos**» seguido de su tabla.
  const origenes: Origen[] = [];
  let bloque: Bloque | null = null;
  for (const l of lineas) {
    const titulo = /^\*\*\d+\.\s*([^:*]+):/.exec(l);
    if (titulo) {
      bloque = BLOQUES.find((b) => normalizar(b) === normalizar(titulo[1]!)) ?? null;
      continue;
    }
    if (!bloque || !l.startsWith('|') || /^\|\s*(Origen|-)/.test(l)) continue;
    const [nombre = '', significado = '', gancho = ''] = celdas(l);
    if (!nombre || /^-+$/.test(nombre)) continue;
    origenes.push({ bloque, nombre, significado, gancho, fija: fijados.get(normalizar(nombre)) ?? [] });
  }
  return origenes;
}

let cache: Origen[] | null = null;

export async function origenesDe(rutaDocs: string): Promise<Origen[]> {
  if (!cache) {
    const s = (await seccionesDe(rutaDocs, 'normas-juego-shinobi.md')).find((x) => x.id === '5.4');
    if (!s) throw new Error('No encuentro la sección 5.4 (Orígenes) en normas-juego-shinobi.md');
    cache = parsearOrigenes(s.texto);
  }
  return cache;
}

/** Problemas de los orígenes elegidos y los rasgos que deben venir fijados. */
export function problemasDeOrigenes(
  elegidos: Partial<Record<Bloque, string>> | undefined,
  rasgos: RasgoFijado[],
  todos: Origen[],
): { problemas: string[]; origenes: Origen[] } {
  const problemas: string[] = [];
  const origenes: Origen[] = [];
  for (const bloque of BLOQUES) {
    const nombre = elegidos?.[bloque];
    const o = nombre ? todos.find((x) => x.bloque === bloque && normalizar(x.nombre) === normalizar(nombre)) : undefined;
    if (!o) {
      problemas.push(`Elige un origen de ${bloque} (normas 5.4)`);
      continue;
    }
    origenes.push(o);
    for (const f of o.fija) {
      const tiene = rasgos.some((r) => normalizar(r.nombre) === normalizar(f.nombre) && r.valor === f.valor);
      if (!tiene) problemas.push(`El origen «${o.nombre}» fija ${f.nombre} (${f.valor > 0 ? '+' : ''}${f.valor}) (normas 5.4)`);
    }
  }
  return { problemas, origenes };
}
