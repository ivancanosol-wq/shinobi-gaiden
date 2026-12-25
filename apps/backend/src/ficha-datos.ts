import { readFile } from 'node:fs/promises';
import path from 'node:path';

import {
  CAPACIDAD_POR_CATEGORIA,
  expAcumuladaParaNivel,
  expParaSiguienteNivel,
  mejoraDeRango,
  nivelPorExp,
  textoAmputaciones,
  type Cuerpo,
  type RangoShinobi,
} from '@shinobi/motor';

import { arbolDe } from './creacion.js';
import { normalizar, tecnicasDe } from './documentos.js';
import { calcularEstado, leerAtributos, leerCuerpo, leerRasgos, type FichaParaEstado } from './estado.js';
import { NOMBRE_ESTACION, NOMBRE_RANGO, type FechaMundo, type FichaParaTexto } from './ficha-texto.js';
import { ARBOLES_ACADEMIA } from './herramientas/ficha.js';
import { especialidadesDelPJ } from './especialidades.js';
import { ninkenParaApp, type NinkenParaApp } from './ninken.js';
import { pasivasDelPJ, type PasivaPJ } from './pasivas.js';
import { leerDoc } from './prompts.js';

/**
 * Ficha con datos para la pantalla de Ficha de la app (contrato `FichaPJ` de
 * apps/mobile/src/api/tipos.ts). Sale de las columnas de FichaPJ y de `datos`;
 * lo que la ficha guardada no tiene se manda vacío. Nombres de ramas y jutsu
 * base salen de los documentos de técnicas.
 */

type Objeto = Record<string, unknown>;
type TipoArbol = 'ACADEMIA' | 'CLAN' | 'ELEMENTO' | 'YIN_YANG' | 'INVOCACION' | 'SENJUTSU' | 'OTRO';
type Categoria = 'arrojadizas' | 'empunadas' | 'herramientas';
interface ObjetoInv { nombre: string; tamano: 1 | 2 | 3; municion?: number }

export interface FichaParaApp {
  nombre: string;
  apodo: string | null;
  avatarUrl: string | null;
  edad: number;
  estacionCumpleanos: string;
  sexo: string;
  estatura: string;
  peso: string;
  aldea: string;
  clan: string;
  renegado: boolean;
  rango: string;
  nivel: number;
  exp: number;
  expSiguiente: number | null;
  fechaMundo: string;
  atributos: { FUE: number; DES: number; CCK: number; INT: number };
  cuerpo: Cuerpo;
  cuerpoRango: Cuerpo;
  vida: number;
  vidaMax: number;
  chakra: number;
  chakraMax: number;
  bingo: number;
  ryos: number;
  pendientes: { atributos: number; cuerpo: number; nivelesRama: number };
  /** Solo los Inuzuka. */
  ninken?: NinkenParaApp;
  origenes: { bloque: string; nombre: string; significado: string }[];
  virtudes: { nombre: string; valor: number }[];
  defectos: { nombre: string; valor: number }[];
  /** «Le falta un brazo»: lo que le han amputado (Ivan, 25-12-2026). */
  amputaciones?: string;
  /** Pasivas de sus árboles con los números calculados (pasivas.ts). */
  pasivas: PasivaPJ[];
  arboles: { nombre: string; tipo: TipoArbol; base: string; ramas: { nombre: string; nivel: number; mejoras: string[] }[]; especialidades: string[] }[];
  elementos: string[];
  /** Elegido al crear la ficha y aún sin aprender (normas 12). */
  elementoElegido: string | null;
  tecnicasAldea: { nombre: string; nivel: number }[];
  tecnicasGenerales: { nombre: string; nivel: number }[];
  invocacion: string | null;
  inventario: Record<Categoria, ObjetoInv[]>;
  /** Normas 15.2: equipo por rango (bandana, porta-kunais…); es estético y no ocupa espacio. */
  equipo: string[];
  capacidad: number;
  perfil: { psicologia: string; apariencia: string; historia: string };
  extras: string[];
}

function obj(v: unknown): Objeto {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Objeto) : {};
}
function lista(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}
function cadena(v: unknown): string {
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number') return String(v);
  const o = obj(v);
  return typeof o.nombre === 'string' ? o.nombre.trim() : '';
}
function entero(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

/** Nombre del rango tal como lo usa el motor (normas 8.3). */
const RANGO_MOTOR: Record<string, RangoShinobi> = {
  academia: 'Academia', genin: 'Genin', chunin: 'Chunin', 'tokubetsu jonin': 'Tokubetsu Jonin',
  jonin: 'Jonin', anbu: 'ANBU', sannin: 'Sannin', kage: 'Kage',
};

/** Normas 8.3: suma de las mejoras de cuerpo de todos los rangos recorridos. */
export function cuerpoDeRangos(datos: Objeto): Cuerpo {
  const total: Cuerpo = { salud: 0, velocidad: 0, tenketsu: 0, sigilo: 0 };
  const eleccion = lista(datos.eleccionTokubetsu).filter((x): x is keyof Cuerpo => typeof x === 'string' && x in total);
  for (const r of lista(datos.rangosRecorridos)) {
    const rango = RANGO_MOTOR[normalizar(cadena(r)).replace(/_/g, ' ')];
    if (!rango) continue;
    let m: Cuerpo;
    try {
      m = mejoraDeRango(rango, eleccion.length === 2 ? [eleccion[0]!, eleccion[1]!] : undefined);
    } catch {
      continue; // Tokubetsu Jōnin sin sus dos mejoras elegidas todavía.
    }
    for (const k of Object.keys(total) as (keyof Cuerpo)[]) total[k] += m[k];
  }
  return total;
}

const ESTACION: Record<string, string> = { primavera: 'Primavera', verano: 'Verano', otono: 'Otoño', invierno: 'Invierno' };

function tipoDeArbol(nombre: string, documento: string): TipoArbol {
  if ((ARBOLES_ACADEMIA as readonly string[]).includes(nombre)) return 'ACADEMIA';
  if (nombre.startsWith('Clan ') || documento.startsWith('clan-')) return 'CLAN';
  if (/^elemento-(yin|yang)$/.test(documento)) return 'YIN_YANG';
  if (documento.startsWith('elemento-')) return 'ELEMENTO';
  if (documento === 'tecnicas-invocaciones') return 'INVOCACION';
  if (documento === 'tecnicas-senjutsu') return 'SENJUTSU';
  return 'OTRO';
}

/** Catálogo de objetos.md: categoría, tamaño y munición por nombre (normas 15.1). */
let catalogoObjetos: Map<string, { categoria: Categoria; tamano: 1 | 2 | 3; municion?: number; nombre: string }> | null = null;
async function objetos(rutaDocs: string) {
  if (catalogoObjetos) return catalogoObjetos;
  const mapa = new Map<string, { categoria: Categoria; tamano: 1 | 2 | 3; municion?: number; nombre: string }>();
  const texto = await readFile(path.join(rutaDocs, 'objetos.md'), 'utf8');
  let categoria: Categoria | null = null;
  let nombre = '';
  for (const linea of texto.split(/\r?\n/)) {
    const h2 = /^##\s+(.+)$/.exec(linea);
    if (h2) {
      const c = normalizar(h2[1]!);
      categoria = c === 'arrojadizas' ? 'arrojadizas' : c === 'empunadas' ? 'empunadas' : c === 'herramientas' ? 'herramientas' : null;
      continue;
    }
    const h3 = /^###\s+(.+)$/.exec(linea);
    if (h3) { nombre = h3[1]!.trim(); continue; }
    const t = /^(Chico|Mediano|Grande)\b/.exec(linea);
    if (t && categoria && nombre) {
      const municion = /Munición:\s*(\d+)/.exec(linea);
      mapa.set(normalizar(nombre), {
        categoria,
        nombre,
        tamano: t[1] === 'Chico' ? 1 : t[1] === 'Mediano' ? 2 : 3,
        ...(municion ? { municion: Number(municion[1]) } : {}),
      });
      nombre = '';
    }
  }
  catalogoObjetos = mapa;
  return mapa;
}

/** Normas 15.2: equipo gratis por rango. Solo estético: no ocupa espacio en el inventario (15.1). */
const EQUIPO_POR_RANGO = [
  'Bandana Ninja',
  'Porta-Kunais',
  'Porta-Utilidades Ninja',
  'Chaleco Ninja Estándar',
  'Chaleco Ninja Avanzado',
  'Máscara Protectora',
  'Chaleco ANBU',
].map((n) => normalizar(n).replace(/[\s-]+/g, ' '));

export function esEquipoDeRango(nombre: string): boolean {
  return EQUIPO_POR_RANGO.includes(normalizar(nombre).replace(/[\s-]+/g, ' '));
}

/**
 * Inventario guardado en la ficha: una lista de nombres (la de la creación y
 * el equipo por rango) y de objetos comprados ({ nombre, categoria, tamano,
 * municion }), o la forma ya separada por categorías.
 */
export async function inventarioDe(
  valor: unknown,
  rutaDocs: string,
): Promise<{ inventario: Record<Categoria, ObjetoInv[]>; equipo: string[] }> {
  const inv: Record<Categoria, ObjetoInv[]> = { arrojadizas: [], empunadas: [], herramientas: [] };
  const equipo: string[] = [];
  const v = obj(valor);
  // Forma ya separada por categorías.
  if (!Array.isArray(valor) && Object.keys(v).length) {
    for (const c of Object.keys(inv) as Categoria[]) {
      for (const o of lista(v[c])) {
        const x = obj(o);
        const nombre = cadena(o);
        if (!nombre) continue;
        const tamano = [1, 2, 3].includes(entero(x.tamano)) ? (entero(x.tamano) as 1 | 2 | 3) : 1;
        inv[c].push({ nombre, tamano, ...(x.municion ? { municion: entero(x.municion) } : {}) });
      }
    }
    return { inventario: inv, equipo };
  }
  const cat = await objetos(rutaDocs);
  for (const o of lista(valor)) {
    const texto = cadena(o);
    if (!texto) continue;
    if (esEquipoDeRango(texto)) {
      equipo.push(texto);
      continue;
    }
    // Objeto comprado: ya trae su categoría y su tamaño.
    const x = obj(o);
    if (typeof x.categoria === 'string' && x.categoria in inv && [1, 2, 3].includes(entero(x.tamano))) {
      inv[x.categoria as Categoria].push({ nombre: texto, tamano: entero(x.tamano) as 1 | 2 | 3, ...(x.municion ? { municion: entero(x.municion) } : {}) });
      continue;
    }
    // Solo el nombre (el de la creación): se busca en objetos.md.
    const n = normalizar(texto);
    const encontrado = cat.get(n) ?? [...cat.values()].find((y) => n.startsWith(normalizar(y.nombre)));
    if (encontrado) {
      inv[encontrado.categoria].push({ nombre: texto, tamano: encontrado.tamano, ...(encontrado.municion ? { municion: encontrado.municion } : {}) });
    } else {
      inv.herramientas.push({ nombre: texto, tamano: 1 });
    }
  }
  return { inventario: inv, equipo };
}

async function arbolesDe(valor: unknown, rutaDocs: string): Promise<FichaParaApp['arboles']> {
  const resultado: FichaParaApp['arboles'] = [];
  for (const a of lista(valor)) {
    const o = obj(a);
    const nombreGuardado = cadena(o.arbol) || cadena(o.nombre);
    const documento = cadena(o.documento);
    const tipo = tipoDeArbol(nombreGuardado, documento);
    let base = cadena(o.base);
    let nombresRama: Record<number, string> = {};
    if (documento) {
      try {
        const tecnicas = tecnicasDe(`${documento}.md`, await leerDoc(rutaDocs, `${documento}.md`));
        // Documentos con varios árboles: academia, una familia por pacto y el Senjutsu (rama 3 según el pacto).
        const prefijo =
          tipo === 'ACADEMIA' ? `› ${nombreGuardado} ›` : tipo === 'INVOCACION' ? `› ${nombreGuardado} (` : tipo === 'SENJUTSU' ? '› Senjutsu ›' : '';
        const arbol = arbolDe(tecnicas, prefijo);
        base ||= arbol.base?.nombre ?? '';
        nombresRama = Object.fromEntries(arbol.ramas.map((r) => [r.rama, r.nombre]));
        const pacto = tipo === 'SENJUTSU' ? /\((.+)\)/.exec(nombreGuardado)?.[1] : undefined;
        const senpo = pacto ? arbolDe(tecnicas, `pacto de ${pacto}:`).ramas.find((r) => r.rama === 3) : undefined;
        if (senpo) nombresRama[3] = senpo.nombre;
      } catch {
        // Documento que no está: se enseñan los números de rama.
      }
    }
    resultado.push({
      nombre: tipo === 'CLAN' ? nombreGuardado.replace(/^Clan\s+/, '') : nombreGuardado,
      tipo,
      base,
      ramas: lista(o.ramas).map((r) => {
        const x = obj(r);
        const numero = entero(x.rama);
        return {
          nombre: cadena(x.nombre) || nombresRama[numero] || `Rama ${numero}`,
          nivel: entero(x.nivel),
          mejoras: lista(x.mejoras).map(cadena).filter(Boolean),
        };
      }),
      especialidades: lista(o.especialidades).map(cadena).filter(Boolean),
    });
  }
  return resultado;
}

function tecnicasNivel(valor: unknown): { nombre: string; nivel: number }[] {
  return lista(valor)
    .map((t) => ({ nombre: cadena(t), nivel: entero(obj(t).nivel) || 1 }))
    .filter((t) => t.nombre);
}

export async function fichaParaApp(
  ficha: FichaParaTexto & FichaParaEstado & { pendientes?: unknown },
  fecha: FechaMundo & { contadorAprendizaje?: number },
  rutaDocs: string,
): Promise<FichaParaApp> {
  const datos = obj(ficha.datos);
  const basicos = obj(datos.basicos);
  const perfil = obj(datos.perfil);
  const estado = calcularEstado({ contadorAprendizaje: 0, misionActiva: null, ficha });
  const base = leerCuerpo(ficha.cuerpo);
  const deRango = cuerpoDeRangos(datos);
  const nivel = nivelPorExp(ficha.exp);
  const [estatura = '', peso = ''] = cadena(basicos.estaturaPeso).split('/').map((s) => s.trim());
  const rasgos = leerRasgos(datos);
  const pend = obj(ficha.pendientes);
  const arboles = await arbolesDe(datos.arboles, rutaDocs);
  const extras = cadena(datos.extras);
  const ninken = ninkenParaApp(ficha, await especialidadesDelPJ(ficha.datos, rutaDocs));

  return {
    nombre: ficha.nombre,
    apodo: cadena(basicos.apodo) || null,
    avatarUrl: estado.avatarUrl,
    edad: entero(basicos.edad),
    estacionCumpleanos: ESTACION[normalizar(cadena(basicos.estacionCumple))] ?? cadena(basicos.estacionCumple),
    sexo: cadena(basicos.sexoGenero),
    estatura,
    peso,
    aldea: ficha.aldea,
    clan: ficha.clan,
    renegado: datos.renegado === true,
    rango: NOMBRE_RANGO[ficha.rango] ?? ficha.rango,
    nivel,
    exp: ficha.exp,
    expSiguiente: expParaSiguienteNivel(ficha.exp) === null ? null : expAcumuladaParaNivel(nivel + 1),
    fechaMundo: `día ${fecha.diaMundo} de ${NOMBRE_ESTACION[fecha.estacionMundo] ?? fecha.estacionMundo}, año ${fecha.anioMundo}`,
    atributos: leerAtributos(ficha.atributos),
    cuerpo: {
      salud: base.salud + deRango.salud,
      velocidad: base.velocidad + deRango.velocidad,
      tenketsu: base.tenketsu + deRango.tenketsu,
      sigilo: base.sigilo + deRango.sigilo,
    },
    cuerpoRango: deRango,
    vida: ficha.vidaActual,
    vidaMax: estado.barras!.vidaMax,
    chakra: ficha.chakraActual,
    chakraMax: estado.barras!.chakraMax,
    bingo: ficha.bingo,
    ryos: ficha.ryos,
    pendientes: { atributos: entero(pend.atributo), cuerpo: entero(pend.cuerpo), nivelesRama: entero(pend.ramaGratis) },
    ...(ninken ? { ninken } : {}),
    origenes: lista(datos.origenes)
      .map((x) => obj(x))
      .map((x) => ({ bloque: cadena(x.bloque), nombre: cadena(x.nombre), significado: cadena(x.significado) }))
      .filter((x) => x.nombre),
    // Normas 7: virtudes en positivo, defectos en negativo.
    virtudes: rasgos.filter((r) => r.valor > 0),
    defectos: rasgos.filter((r) => r.valor < 0),
    ...(textoAmputaciones(datos.amputaciones) ? { amputaciones: textoAmputaciones(datos.amputaciones)! } : {}),
    arboles,
    pasivas: await pasivasDelPJ(ficha, rutaDocs),
    elementos: lista(datos.elementos).map(cadena).filter(Boolean),
    elementoElegido: lista(datos.elementos).length ? null : cadena(lista(datos.eleccionElemental)[0]) || null,
    tecnicasAldea: tecnicasNivel(datos.tecnicasAldea),
    tecnicasGenerales: tecnicasNivel(datos.tecnicasGenerales),
    invocacion: cadena(datos.invocacion) || arboles.find((a) => a.tipo === 'INVOCACION')?.nombre || null,
    ...(await inventarioDe(datos.inventario, rutaDocs)),
    capacidad: CAPACIDAD_POR_CATEGORIA,
    perfil: { psicologia: cadena(perfil.psicologia), apariencia: cadena(perfil.apariencia), historia: cadena(perfil.historia) },
    extras: extras ? extras.split(/\r?\n/).map((s) => s.trim()).filter(Boolean) : [],
  };
}
