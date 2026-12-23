import { readdir } from 'node:fs/promises';

import {
  calcularChakra,
  calcularVida,
  ATRIBUTO_BASE,
  CUERPO_BASE,
  CUERPO_MAX_BASE,
  especialidadesIniciales,
  MEJORAS_POR_NIVEL_DE_RAMA,
  NIVEL_RAMA_ACADEMIA,
  NIVEL_RAMA_NUEVA,
  premioDeNivel,
  ryosIniciales,
  type Atributos,
  type Cuerpo,
} from '@shinobi/motor';

import { ErrorHerramienta, type Herramienta } from '../claude.js';
import type { Datos, FichaNueva } from '../datos.js';
import { buscarSeccion, normalizar, seccionesDe } from '../documentos.js';
import { especialidadesAcademia, mejorasAcademia } from '../mejoras.js';
import { eleccionAfinidadDe, eleccionCompleta, problemasDeEleccion, type EleccionAfinidad } from '../afinidad.js';
import { origenesDe, problemasDeOrigenes, type Bloque, type Origen } from '../origenes.js';
import { catalogoRasgos, problemasDeRasgos, type RasgoElegido } from '../rasgos.js';
import { detalleRama } from '../reparto.js';

/**
 * Ficha del PJ al terminar la creación (app.md 3; normas 5).
 *
 * La creación tiene dos partes:
 * - La parte mecánica (aldea, clan, virtudes y defectos, puntos y ramas) la
 *   elige el jugador en formularios, sin IA, y el backend la comprueba con el
 *   motor (comprobarBorrador).
 * - La parte personal (datos básicos, perfil, retrato) la completa Claude en el
 *   chat y la guarda con guardar_ficha, que junta las dos y lo vuelve a
 *   comprobar todo. Si algo no cuadra, Claude corrige él solo, sin preguntar al
 *   jugador, y vuelve a llamar (decisión de Ivan, 19-11-2026).
 */

export const ALDEAS = { konoha: 'KONOHA', kiri: 'KIRI', suna: 'SUNA', iwa: 'IWA', kumo: 'KUMO' } as const;
const ESTACIONES = ['primavera', 'verano', 'otono', 'invierno'];
/** Normas 10: árboles de academia con los que empiezan todos (una rama a nivel 2 con 2 mejoras en cada uno). */
export const ARBOLES_ACADEMIA = ['Taijutsu', 'Defensivo', 'Bukijutsu', 'Resistencia'] as const;
const TAMANO_MAX_SVG = 20_000;

export interface RamasIniciales {
  Taijutsu: number;
  Defensivo: number;
  Bukijutsu: number;
  Resistencia: number;
  Clan: number;
  /** Árbol del primer elemento (normas 10 y 12); falta con Incompatibilidad Elemental. */
  Elemento?: number;
}

/** Parte mecánica, elegida en formularios. */
export interface Borrador {
  aldea: string;
  clan: string;
  virtudesDefectos: RasgoElegido[];
  atributos: Atributos;
  cuerpo: Cuerpo;
  /** Rama inicial (1 a 3) de cada árbol de academia, del árbol del clan y del primer elemento. */
  ramasIniciales: RamasIniciales;
  /** Normas 10: en academia, las 2 mejoras (posición 0 a 5) del nivel 2 de la rama elegida. */
  mejorasIniciales?: Partial<Record<(typeof ARBOLES_ACADEMIA)[number], number[]>>;
  /**
   * Normas 10 (Ivan, 8-12-2026): especialidad gratis de la rama inicial de un
   * árbol de academia (dos, en árboles distintos, con Ninja Prodigio).
   */
  especialidadesIniciales?: Partial<Record<(typeof ARBOLES_ACADEMIA)[number], string>>;
  /** Normas 5.4: un origen de cada bloque (Familia, Infancia, Academia, Marca del pasado, Vínculo). */
  origenes?: Partial<Record<Bloque, string>>;
  /** Elemento con el que empieza, entre los de la afinidad del clan (normas 12); los Hyouji, sus 2 caminos (empiezan con el primero). */
  eleccionElemental?: string[];
}

/** Parte personal, que completa Claude en el chat. */
export interface DatosPersonales {
  nombre: string;
  apodo: string;
  edad: number;
  estacionCumple: string;
  sexoGenero: string;
  estatura: string;
  peso: string;
  inventario: string[];
  perfil: { psicologia: string; apariencia: string; historia: string };
  extras: string;
  /** Retrato sencillo en SVG, si el jugador no ha dado otra imagen. */
  avatarSvg: string;
}

export type EntradaFicha = Borrador & DatosPersonales;

/** Lo que el motor calcula del borrador: lo que verá el jugador antes del chat. */
export interface ResumenBorrador {
  /** Normas 12: elemento elegido (2 en los Hyouji); vacío con Incompatibilidad Elemental. */
  eleccionElemental: string[];
  /** Normas 5.4: los cinco orígenes elegidos, con su gancho (solo para Claude). */
  origenes: Origen[];
  /** Ramas activas definitivas (en academia, la de la especialidad elegida). */
  ramas: RamasIniciales;
  mejoras: { arbol: string; mejoras: { indice: number; nombre: string }[] }[];
  /** Normas 10: especialidades de academia regaladas al crear, por árbol. */
  especialidades: { arbol: string; nombre: string }[];
  aldea: (typeof ALDEAS)[keyof typeof ALDEAS];
  /** Nombre bien escrito, como en el resumen de clanes («Hyūga»). */
  clan: string;
  documentoClan: string;
  ryos: number;
  bingo: number;
  vida: number;
  chakra: number;
  /** Normas 6.1: atributos con la base de 1 ya puesta (los borradores viejos llegan con 0). */
  atributos: Atributos;
  /** Normas 8.1: puntos del nivel 1 que quedan para la Ficha (Ivan, 4-12-2026: se reparten al final, fuera de la creación). */
  pendientes: { atributo: number; cuerpo: number; ramaGratis: number; mejoraSuelta?: number };
}

const str = { type: 'string' };
const int = { type: 'integer' };
const objeto = (props: Record<string, object>) => ({
  type: 'object',
  properties: props,
  required: Object.keys(props),
  additionalProperties: false,
});

const ESQUEMA_PERSONAL = objeto({
  nombre: str,
  apodo: { type: 'string', description: 'Vacío si no tiene' },
  edad: int,
  estacionCumple: { type: 'string', enum: ['Primavera', 'Verano', 'Otoño', 'Invierno'] },
  sexoGenero: str,
  estatura: str,
  peso: str,
  inventario: { type: 'array', items: str, description: 'Objetos iniciales, por ejemplo el de Herencia Familiar' },
  perfil: objeto({ psicologia: str, apariencia: str, historia: str }),
  extras: { type: 'string', description: 'Relaciones, frases y los datos que piden algunas virtudes y defectos' },
  avatarSvg: {
    type: 'string',
    description: 'Retrato sencillo del personaje en SVG (viewBox cuadrado, sin scripts ni enlaces externos, menos de 20.000 caracteres)',
  },
});

/** Limpieza mínima del SVG: nada que pueda ejecutar código o cargar cosas de fuera. */
export function problemaDeSvg(svg: string): string | null {
  if (!svg.trim()) return null;
  if (svg.length > TAMANO_MAX_SVG) return `El retrato SVG pasa de ${TAMANO_MAX_SVG} caracteres`;
  if (!/^\s*<svg[\s>]/i.test(svg) || !/<\/svg>\s*$/i.test(svg)) return 'El retrato debe ser un único elemento <svg>';
  if (/<script|<foreignObject|\son\w+\s*=|javascript:|(?:href|src)\s*=\s*["']?(?:https?:|\/\/|data:)/i.test(svg)) {
    return 'El retrato SVG no puede llevar scripts, eventos ni enlaces externos';
  }
  return null;
}

const tieneTexto = (v: unknown) => typeof v === 'string' && v.trim().length > 0;

/** Normas 5.1 a 10, parte mecánica. Devuelve los problemas y, si no hay, lo calculado. */
export async function comprobarBorrador(
  b: Partial<Borrador>,
  rutaDocs: string,
): Promise<{ problemas: string[]; resumen?: ResumenBorrador }> {
  const p: string[] = [];

  // Normas 5.1 y 5.2: aldea y clan de esa aldea.
  const aldea = normalizar(String(b.aldea ?? '')) as keyof typeof ALDEAS;
  let clan = String(b.clan ?? '').trim();
  let elegidos: string[] = [];
  const documentoClan = `clan-${aldea}-${normalizar(clan).replace(/\s+/g, '')}`;
  if (!(aldea in ALDEAS)) {
    p.push('La aldea debe ser Konoha, Kiri, Suna, Iwa o Kumo (normas 5.1)');
  } else if (!(await readdir(rutaDocs)).includes(`${documentoClan}.md`)) {
    p.push(`El clan «${clan}» no es de ${b.aldea} (normas 5.2)`);
  } else {
    const s = buscarSeccion(await seccionesDe(rutaDocs, 'resumen-clanes.md'), clan);
    if (s) {
      clan = s.titulo;
      // Normas 12 (Ivan, 22-12-2026): el PJ empieza con el elemento que elige al crear, salvo con Incompatibilidad Elemental.
      const linea = s.texto.split(/\r?\n/).find((l) => l.includes('Afinidad elemental')) ?? '';
      const eleccion: EleccionAfinidad = eleccionAfinidadDe(linea.replace(/^.*Afinidad elemental:\*\*\s*/, ''));
      const sinElementos = (Array.isArray(b.virtudesDefectos) ? b.virtudesDefectos : []).some((x) => normalizar(x.nombre) === 'incompatibilidad elemental');
      if (!sinElementos) {
        p.push(...problemasDeEleccion(eleccion, b.eleccionElemental, clan));
        elegidos = eleccionCompleta(eleccion, b.eleccionElemental);
        const camino = (await detalleRama(rutaDocs, documentoClan, clan, Number(b.ramasIniciales?.Clan))).camino;
        if (camino && !elegidos.includes(camino)) p.push(`La rama de clan elegida es el camino ${camino}, y has elegido ${elegidos.join(' y ')} (normas 12)`);
      }
    }
  }

  // Normas 6.1 y 8.1: los atributos empiezan en 1 y en el nivel 1 se reparten 14 puntos y 1 de cuerpo.
  const premio = premioDeNivel(1);
  // Los borradores anteriores al 18-12-2026 guardan los atributos en 0: suben a la base.
  const atr = Object.fromEntries(
    Object.entries(b.atributos ?? {}).map(([k, v]) => [k, Number.isInteger(v) && v >= 0 ? Math.max(ATRIBUTO_BASE, v) : v]),
  ) as unknown as Atributos;
  const cuerpo = b.cuerpo ?? ({} as Cuerpo);
  const valoresAtr = [atr.FUE, atr.DES, atr.CCK, atr.INT];
  const valoresCuerpo = [cuerpo.salud, cuerpo.velocidad, cuerpo.tenketsu, cuerpo.sigilo];
  const atrOk = valoresAtr.every((v) => Number.isInteger(v) && v >= ATRIBUTO_BASE);
  const cuerpoOk = valoresCuerpo.every((v) => Number.isInteger(v) && v >= CUERPO_BASE && v <= CUERPO_MAX_BASE);
  if (!atrOk) {
    p.push(`Los atributos deben ser enteros de ${ATRIBUTO_BASE} o más (normas 6.1)`);
  } else {
    // Decisión de Ivan (4-12-2026): los puntos del nivel 1 se pueden dejar para la Ficha; lo que falte queda pendiente.
    const suma = valoresAtr.reduce((a, c) => a + c, 0) - 4 * ATRIBUTO_BASE;
    if (suma > premio.puntosAtributo) p.push(`Hay ${suma} puntos de atributo repartidos; en el nivel 1 se reparten ${premio.puntosAtributo} (normas 8.1)`);
  }
  if (!cuerpoOk) {
    p.push(`Cada estadística de cuerpo va de ${CUERPO_BASE} a ${CUERPO_MAX_BASE} (normas 6.2)`);
  } else {
    const extra = valoresCuerpo.reduce((a, c) => a + c, 0) - 4 * CUERPO_BASE;
    if (extra > premio.puntosCuerpo) p.push(`Hay ${extra} puntos de cuerpo repartidos; en el nivel 1 se reparte ${premio.puntosCuerpo} (normas 8.1)`);
  }

  // Normas 7: virtudes y defectos.
  const rasgos = Array.isArray(b.virtudesDefectos) ? b.virtudesDefectos : [];
  const catalogo = await catalogoRasgos(rutaDocs);
  p.push(...problemasDeRasgos(rasgos, catalogo, clan));
  // Normas 5.4: un origen por bloque; los que fijan una virtud o un defecto la traen.
  const { problemas: deOrigenes, origenes } = problemasDeOrigenes(b.origenes, rasgos, await origenesDe(rutaDocs));
  p.push(...deOrigenes);
  // Normas 7: al crear, al menos una virtud y un defecto.
  const tipos = rasgos.map((r) => catalogo.get(normalizar(r.nombre))?.tipo);
  if (!tipos.includes('virtud') || !tipos.includes('defecto')) p.push('Elige al menos una virtud y un defecto');
  const tiene = (n: string) => rasgos.some((x) => normalizar(x.nombre) === n);

  // Normas 10: en cada árbol de academia, una rama a nivel 2 con 2 de sus 6 mejoras.
  const ramas = { ...(b.ramasIniciales ?? ({} as RamasIniciales)) };
  const mejorasElegidas: { arbol: string; mejoras: { indice: number; nombre: string }[] }[] = [];
  for (const arbol of ARBOLES_ACADEMIA) {
    if (![1, 2, 3].includes(ramas[arbol])) continue; // ya avisa la comprobación de ramas
    const disponibles = await mejorasAcademia(rutaDocs, arbol, ramas[arbol]);
    const elegidas = [...new Set(b.mejorasIniciales?.[arbol] ?? [])];
    if (elegidas.length !== MEJORAS_POR_NIVEL_DE_RAMA || elegidas.some((i) => !disponibles[i])) {
      p.push(`Elige ${MEJORAS_POR_NIVEL_DE_RAMA} mejoras de la rama de ${arbol} (normas 10)`);
      continue;
    }
    mejorasElegidas.push({ arbol, mejoras: elegidas.map((i) => ({ indice: i, nombre: disponibles[i]!.nombre })) });
  }
  // Normas 10 y 7 (Ivan, 8-12-2026): 1 especialidad de academia gratis, 2 con Ninja Prodigio, en árboles distintos.
  const cuantas = especialidadesIniciales(tiene('ninja prodigio'));
  const pedidas = Object.entries(b.especialidadesIniciales ?? {}).filter(([, n]) => typeof n === 'string' && n.trim());
  const especialidadesElegidas: { arbol: string; nombre: string }[] = [];
  if (pedidas.length !== cuantas) {
    p.push(
      cuantas === 2
        ? 'Con Ninja Prodigio elige 2 especialidades de academia, en árboles distintos (normas 10)'
        : 'Elige 1 especialidad de academia (normas 10)',
    );
  }
  for (const [arbol, nombre] of pedidas) {
    const a = ARBOLES_ACADEMIA.find((x) => x === arbol);
    if (!a) {
      p.push(`«${arbol}» no es un árbol de academia (normas 10)`);
      continue;
    }
    if (![1, 2, 3].includes(ramas[a])) continue; // ya avisa la comprobación de ramas
    const disponibles = await especialidadesAcademia(rutaDocs, a, ramas[a]);
    const real = disponibles.find((x) => normalizar(x) === normalizar(String(nombre)));
    if (!real) {
      p.push(`La especialidad «${nombre}» no es de la rama elegida de ${a} (normas 10)`);
      continue;
    }
    especialidadesElegidas.push({ arbol: a, nombre: real });
  }
  for (const arbol of [...ARBOLES_ACADEMIA, 'Clan'] as const) {
    if (![1, 2, 3].includes(ramas[arbol])) {
      p.push(`Elige la rama inicial (1, 2 o 3) del árbol ${arbol === 'Clan' ? 'del clan' : arbol} (normas 10)`);
    }
  }

  // Normas 10 y 12: el árbol del primer elemento empieza con una rama a nivel 1, como el del clan.
  if (!elegidos.length) delete ramas.Elemento;
  else if (![1, 2, 3].includes(Number(ramas.Elemento))) p.push(`Elige la rama inicial (1, 2 o 3) del árbol de ${elegidos[0]} (normas 10)`);

  if (p.length) return { problemas: p };
  return {
    problemas: [],
    resumen: {
      origenes,
      eleccionElemental: elegidos,
      ramas,
      mejoras: mejorasElegidas,
      especialidades: especialidadesElegidas,
      aldea: ALDEAS[aldea],
      clan,
      documentoClan,
      // Normas 8.2 y 7: Ryos iniciales con Adinerado o Comprador Impulsivo.
      ryos: ryosIniciales({ adinerado: tiene('adinerado'), compradorImpulsivo: tiene('comprador impulsivo') }),
      // Normas 9.4: Primer Acto +10, Último Acto −10.
      bingo: tiene('primer acto') ? 10 : tiene('ultimo acto') ? -10 : 0,
      // Normas 6.3.
      vida: calcularVida(cuerpo, atr),
      chakra: calcularChakra(cuerpo, atr),
      atributos: { FUE: atr.FUE, DES: atr.DES, CCK: atr.CCK, INT: atr.INT },
      pendientes: {
        atributo: premio.puntosAtributo - (valoresAtr.reduce((a, c) => a + c, 0) - 4 * ATRIBUTO_BASE),
        cuerpo: premio.puntosCuerpo - (valoresCuerpo.reduce((a, c) => a + c, 0) - 4 * CUERPO_BASE),
        ramaGratis: 0,
      },
    },
  };
}

/** Normas 5.1: datos básicos y perfil. */
export function problemasPersonales(e: Partial<DatosPersonales>): string[] {
  const p: string[] = [];
  if (!tieneTexto(e.nombre)) p.push('Falta el nombre (normas 5.1)');
  if (!Number.isInteger(e.edad) || (e.edad ?? 0) < 14) p.push('La edad mínima es 14 (normas 5.1)');
  if (!ESTACIONES.includes(normalizar(String(e.estacionCumple ?? '')))) p.push('Falta la estación de cumpleaños (normas 5.1)');
  for (const [campo, nombre] of [['sexoGenero', 'el sexo o la identidad de género'], ['estatura', 'la estatura'], ['peso', 'el peso']] as const) {
    if (!tieneTexto(e[campo])) p.push(`Falta ${nombre} (normas 5.1)`);
  }
  if (!tieneTexto(e.perfil?.psicologia) || !tieneTexto(e.perfil?.historia)) p.push('El perfil necesita psicología e historia (normas 5.1)');
  if (!tieneTexto(e.perfil?.apariencia)) p.push('El perfil necesita la apariencia, con su referencia visual (normas 5.1)');
  const svg = problemaDeSvg(typeof e.avatarSvg === 'string' ? e.avatarSvg : '');
  if (svg) p.push(svg);
  return p;
}

export async function comprobarFicha(
  e: EntradaFicha,
  rutaDocs: string,
): Promise<{ problemas: string[]; ficha?: FichaNueva }> {
  const { problemas: mecanicos, resumen } = await comprobarBorrador(e, rutaDocs);
  const problemas = [...problemasPersonales(e), ...mecanicos];
  if (problemas.length || !resumen) return { problemas };

  const catalogo = await catalogoRasgos(rutaDocs);
  const svg = e.avatarSvg?.trim() ?? '';
  const ramas = resumen.ramas;
  const elemento = resumen.eleccionElemental[0];
  return {
    problemas: [],
    ficha: {
      nombre: e.nombre.trim(),
      aldea: resumen.aldea,
      clan: resumen.clan,
      ryos: resumen.ryos,
      bingo: resumen.bingo,
      vidaActual: resumen.vida,
      chakraActual: resumen.chakra,
      atributos: resumen.atributos,
      cuerpo: e.cuerpo,
      pendientes: resumen.pendientes,
      datos: {
        basicos: {
          apodo: e.apodo?.trim() ?? '',
          edad: e.edad,
          estacionCumple: e.estacionCumple,
          sexoGenero: e.sexoGenero.trim(),
          estaturaPeso: `${e.estatura.trim()} / ${e.peso.trim()}`,
        },
        virtudesDefectos: e.virtudesDefectos.map((r) => {
          const porOrigen = resumen.origenes.find((o) => o.fija.some((x) => normalizar(x.nombre) === normalizar(r.nombre)));
          return { nombre: catalogo.get(normalizar(r.nombre))!.nombre, valor: r.valor, ...(porOrigen ? { porOrigen: porOrigen.nombre } : {}) };
        }),
        // Normas 5.4: el gancho va en la ficha para Claude; la app solo ve nombre y significado.
        origenes: resumen.origenes.map((o) => ({ bloque: o.bloque, nombre: o.nombre, significado: o.significado, gancho: o.gancho })),
        rangosRecorridos: ['Academia'],
        ...(resumen.eleccionElemental.length ? { eleccionElemental: resumen.eleccionElemental } : {}),
        // Ramas de 3 niveles desde el jutsu (nivel 1): la migración «niveles_de_rama» no la toca.
        normaRamas: 2,
        arboles: [
          ...ARBOLES_ACADEMIA.map((a) => ({
            arbol: a,
            documento: 'tecnicas-academia',
            // Normas 10: la rama elegida empieza a nivel 2 con sus 2 mejoras.
            ramas: [{ rama: ramas[a], nivel: NIVEL_RAMA_ACADEMIA, mejoras: resumen.mejoras.find((x) => x.arbol === a)?.mejoras ?? [] }],
            // Normas 10 y 13.4: en academia se conocen las técnicas de las tres ramas.
            tecnicasConocidas: [1, 2, 3],
            // Normas 10 (Ivan, 8-12-2026): la especialidad de la rama, solo en el árbol elegido.
            especialidades: resumen.especialidades.filter((x) => x.arbol === a).map((x) => x.nombre),
          })),
          {
            arbol: `Clan ${resumen.clan}`,
            documento: resumen.documentoClan,
            ramas: [{ rama: ramas.Clan, nivel: NIVEL_RAMA_NUEVA, mejoras: [] }],
            especialidades: [],
          },
          // Normas 10 y 12 (Ivan, 22-12-2026): empieza con el árbol del elemento elegido.
          ...(elemento
            ? [{ arbol: elemento, documento: `elemento-${normalizar(elemento)}`, ramas: [{ rama: ramas.Elemento!, nivel: NIVEL_RAMA_NUEVA, mejoras: [] }], especialidades: [] }]
            : []),
        ],
        elementos: elemento ? [elemento] : [],
        tecnicasAldea: [],
        tecnicasGenerales: [],
        inventario: Array.isArray(e.inventario) ? e.inventario.filter(tieneTexto) : [],
        perfil: { ...e.perfil, ...(svg ? { avatarSvg: svg } : {}) },
        extras: e.extras?.trim() ?? '',
      },
    },
  };
}

/**
 * guardar_ficha del chat final de la creación: Claude manda la parte personal
 * y el backend la junta con el borrador que el jugador eligió en los formularios.
 */
export function guardarFicha(ctx: {
  datos: Datos;
  rutaDocs: string;
  partidaId: string;
  borrador: () => Borrador | null;
  yaTieneFicha: () => boolean;
}): Herramienta {
  return {
    definicion: {
      name: 'guardar_ficha',
      description:
        'Guarda la ficha cuando el jugador confirma sus datos y su perfil. La parte mecánica (aldea, clan, virtudes y defectos, puntos y ramas) ya está elegida y no la mandas. El backend lo comprueba todo; si devuelve problemas, corrige tú los datos sin preguntar al jugador y vuelve a llamar, y después cuéntale qué has ajustado.',
      input_schema: ESQUEMA_PERSONAL as never,
    },
    async ejecutar(entrada) {
      if (ctx.yaTieneFicha()) throw new ErrorHerramienta('Este personaje ya tiene la ficha guardada');
      const borrador = ctx.borrador();
      if (!borrador) throw new ErrorHerramienta('Falta la parte mecánica de la ficha: el jugador tiene que terminar antes los formularios');
      const { problemas, ficha } = await comprobarFicha({ ...(entrada as DatosPersonales), ...borrador }, ctx.rutaDocs);
      if (!ficha) throw new ErrorHerramienta(`La ficha no cumple las normas:\n- ${problemas.join('\n- ')}`);
      await ctx.datos.guardarFicha(ctx.partidaId, ficha);
      return {
        guardada: true,
        siguiente: 'La creación ha terminado. Despídete y dile al jugador que ya puede entrar a la sesión para jugar la misión de academia.',
      };
    },
  };
}
