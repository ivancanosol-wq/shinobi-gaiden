import { normalizar, seccionesDe } from './documentos.js';

/**
 * Catálogo de virtudes y defectos sacado de las tablas de normas 7, con sus
 * incompatibilidades. Se lee de las normas, así que si cambian, cambia solo.
 */

export interface Rasgo {
  nombre: string;
  valor: number;
  tipo: 'virtud' | 'defecto';
  efecto: string;
  /** Nombres (normalizados) de los rasgos con los que no se puede combinar. */
  incompatibles: Set<string>;
  /** Clanes (normalizados) que no pueden tenerlo: «No compatible con Hoshigaki». */
  clanesIncompatibles: Set<string>;
}

const NUMERALES = ['I', 'II', 'III', 'IV', 'V'];

function numero(texto: string): number {
  return Number(texto.replace('−', '-').replace('+', '').trim());
}

/** «A, B y C» → [A, B, C]. */
function lista(texto: string): string[] {
  return texto
    .split(/,\s*|\s+y\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parsearCatalogo(seccion7: string): Map<string, Rasgo> {
  const catalogo = new Map<string, Rasgo>();
  let tipo: Rasgo['tipo'] = 'virtud';
  /** Grupos «Incompatibles entre sí» para cruzarlos al final. */
  const pendientes: { de: string[]; con: string[] }[] = [];

  for (const linea of seccion7.split(/\r?\n/)) {
    if (/^###\s+Virtudes/.test(linea)) tipo = 'virtud';
    if (/^###\s+Defectos/.test(linea)) tipo = 'defecto';
    const celdas = linea.split('|').map((c) => c.trim());
    if (celdas.length < 5 || !/^[+−-]\d/.test(celdas[2] ?? '')) continue;
    const [, nombreCelda, valorCelda, efecto] = celdas as [string, string, string, string];

    // «Alergia I / II / III» con «−2 / −3 / −4» se convierte en tres rasgos.
    const variantes = /^(.*?)\s+((?:[IV]+\s*\/\s*)+[IV]+)$/.exec(nombreCelda);
    const valores = valorCelda.split('/').map(numero);
    const nombres = variantes
      ? variantes[2]!.split('/').map((n) => `${variantes[1]} ${n.trim()}`)
      : [nombreCelda];
    const base = variantes ? variantes[1]! : nombreCelda.replace(/\s+[IV]+$/, '');

    const incompatibles = new Set<string>();
    const clanes = new Set<string>();
    const inc = /Incompatible con ([^.]+)\./.exec(efecto);
    if (inc && !/clanes que requieran/.test(inc[1]!)) {
      for (const n of lista(inc[1]!)) {
        // «Incompatible con la I» se refiere al mismo rasgo con otro numeral.
        const relativo = /^la ([IV]+)$/.exec(n);
        incompatibles.add(normalizar(relativo ? `${base} ${relativo[1]}` : n));
      }
    }
    const entreSi = /Incompatibles entre sí y con ([^.]+)\./.exec(efecto);
    if (entreSi) pendientes.push({ de: nombres, con: lista(entreSi[1]!) });
    const noClan = /No compatible con ([^.]+)\./.exec(efecto);
    if (noClan) for (const c of lista(noClan[1]!)) clanes.add(normalizar(c));

    nombres.forEach((nombre, i) => {
      const valor = valores[i] ?? valores[0]!;
      catalogo.set(normalizar(nombre), {
        nombre,
        valor,
        tipo,
        efecto,
        incompatibles: new Set(incompatibles),
        clanesIncompatibles: clanes,
      });
    });
  }

  // «Incompatibles entre sí y con Adinerado»: cada variante con las otras y con
  // todas las variantes del rasgo nombrado.
  const variantesDe = (base: string) =>
    [...catalogo.keys()].filter(
      (k) => k === normalizar(base) || NUMERALES.some((n) => k === `${normalizar(base)} ${n.toLowerCase()}`),
    );
  for (const { de, con } of pendientes) {
    const grupo = de.map(normalizar);
    const otros = con.flatMap(variantesDe);
    for (const k of grupo) {
      const r = catalogo.get(k)!;
      for (const g of grupo) if (g !== k) r.incompatibles.add(g);
      for (const o of otros) r.incompatibles.add(o);
    }
  }
  // «Incompatible con Pasado Oscuro» sin numeral: con todas sus variantes.
  for (const r of catalogo.values()) {
    for (const o of [...r.incompatibles]) {
      if (catalogo.has(o)) continue;
      r.incompatibles.delete(o);
      for (const v of variantesDe(o)) r.incompatibles.add(v);
    }
  }
  // «Igual, con…»: la variante hereda las incompatibilidades de la primera.
  for (const [k, r] of catalogo) {
    if (!/^Igual\b/.test(r.efecto)) continue;
    const primera = catalogo.get(normalizar(r.nombre.replace(/\s+[IV]+$/, ' I')));
    if (!primera || primera === r) continue;
    for (const o of primera.incompatibles) if (o !== k) r.incompatibles.add(o);
    for (const c of primera.clanesIncompatibles) r.clanesIncompatibles.add(c);
  }
  // Las incompatibilidades valen en los dos sentidos.
  for (const [k, r] of catalogo) {
    for (const o of r.incompatibles) catalogo.get(o)?.incompatibles.add(k);
  }
  return catalogo;
}

let catalogo: Map<string, Rasgo> | null = null;

export async function catalogoRasgos(rutaDocs: string): Promise<Map<string, Rasgo>> {
  if (!catalogo) {
    const secciones = await seccionesDe(rutaDocs, 'normas-juego-shinobi.md');
    const siete = secciones.find((s) => s.id === '7');
    if (!siete) throw new Error('No encuentro la sección 7 en normas-juego-shinobi.md');
    catalogo = parsearCatalogo(siete.texto);
  }
  return catalogo;
}

export interface RasgoElegido {
  nombre: string;
  valor: number;
}

/**
 * Comprueba virtudes y defectos contra el catálogo (normas 7): que existan, que
 * el valor sea el suyo, que no se repitan, que no haya incompatibles, que el
 * clan los permita y que sumen 0. Devuelve la lista de problemas.
 */
const CLANES_CON_ELEMENTOS = ['Hyouji', 'Jiki', 'Pakura', 'Sarutobi'].map(normalizar);

export function problemasDeRasgos(
  elegidos: RasgoElegido[],
  cat: Map<string, Rasgo>,
  clan?: string,
): string[] {
  const problemas: string[] = [];
  const vistos = new Set<string>();
  for (const e of elegidos) {
    const k = normalizar(e.nombre);
    const r = cat.get(k);
    if (!r) {
      problemas.push(`«${e.nombre}» no está en la lista de virtudes y defectos (normas 7)`);
      continue;
    }
    if (r.valor !== e.valor) problemas.push(`«${r.nombre}» vale ${r.valor > 0 ? '+' : ''}${r.valor}, no ${e.valor} (normas 7)`);
    if (vistos.has(k)) problemas.push(`«${r.nombre}» está repetida`);
    vistos.add(k);
    // «Incompatible con clanes que requieran elementos» (normas 7): los que eligen elemento
    // al crear y Sarutobi (decisión del usuario, 12-12-2026).
    const requiereElementos = clan && CLANES_CON_ELEMENTOS.includes(normalizar(clan));
    if (clan && (r.clanesIncompatibles.has(normalizar(clan)) || (k === normalizar('Incompatibilidad Elemental') && requiereElementos))) {
      problemas.push(`«${r.nombre}» no es compatible con el clan ${clan} (normas 7)`);
    }
  }
  const claves = [...vistos];
  for (let i = 0; i < claves.length; i++) {
    for (let j = i + 1; j < claves.length; j++) {
      const a = cat.get(claves[i]!)!;
      if (a.incompatibles.has(claves[j]!)) {
        problemas.push(`«${a.nombre}» y «${cat.get(claves[j]!)!.nombre}» son incompatibles (normas 7)`);
      }
    }
  }
  const suma = elegidos.reduce((s, e) => s + e.valor, 0);
  if (suma !== 0) problemas.push(`Las virtudes y defectos suman ${suma > 0 ? '+' : ''}${suma}; deben sumar 0 (normas 7)`);
  return problemas;
}
