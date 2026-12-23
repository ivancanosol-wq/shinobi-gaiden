import { caminoDeRama, premioDeNivel, CUERPO_BASE, CUERPO_MAX_BASE, ELEMENTOS_BASICOS } from '@shinobi/motor';

import { eleccionAfinidadDe, type EleccionAfinidad } from './afinidad.js';
import { normalizar, seccionesDe, tecnicasDe, type Tecnica } from './documentos.js';
import { ARBOLES_ACADEMIA, type Borrador, type ResumenBorrador } from './herramientas/ficha.js';
import { mejorasAcademia, type Mejora } from './mejoras.js';
import { BLOQUES, origenesDe } from './origenes.js';
import { leerDoc } from './prompts.js';
import { catalogoRasgos } from './rasgos.js';

/**
 * Opciones de los formularios de la creación, sacadas de los documentos:
 * aldeas (normas 5.1), clanes con su afinidad (resumen de clanes) y sus
 * técnicas (archivo de cada clan), virtudes y defectos (normas 7) y ramas
 * iniciales de academia (normas 10). Sin IA: la parte mecánica no gasta tokens.
 */

/** Una técnica tal como se enseña en los formularios. */
export interface OpcionTecnica {
  nombre: string;
  /** Tipo, nivel y coste: «Taijutsu · Nivel 1 · 15 de Chakra». */
  meta: string;
  descripcion: string;
  efecto: string;
  /** Técnicas que cambian según el sexo de quien la lanza («**Efecto (Masculino):**»). */
  efectoSexo?: Record<string, string>;
}

export interface OpcionRama extends OpcionTecnica {
  rama: number;
  /** Solo en academia: las 6 mejoras de la rama; al crear se eligen 2 (normas 10). */
  mejoras?: Mejora[];
  /** Solo en academia: las 3 especialidades de la rama; al crear se regala una (normas 10, Ivan 8-12-2026). */
  especialidades?: OpcionTecnica[];
  /** Camino elemental de la rama: solo se puede elegir con ese elemento (Hyouji). */
  camino?: string;
}

export interface OpcionClan {
  nombre: string;
  afinidad: string;
  /** Elemento que se elige al crear la ficha (normas 12); los Hyouji, 2 caminos. */
  eleccionAfinidad: EleccionAfinidad;
  jutsuBase: OpcionTecnica;
  ramas: OpcionRama[];
}

export interface OpcionesCreacion {
  /** Normas 5.4. Sin el gancho: es secreto de Claude. */
  origenes: { bloque: string; opciones: { nombre: string; significado: string; fija: { nombre: string; valor: number }[] }[] }[];
  aldeas: { id: string; nombre: string; pais: string; clanes: OpcionClan[] }[];
  rasgos: { nombre: string; valor: number; tipo: 'virtud' | 'defecto'; efecto: string; incompatibles: string[]; clanesIncompatibles: string[] }[];
  arbolesAcademia: { arbol: string; ramas: OpcionRama[] }[];
  /** Árbol de cada elemento básico: el PJ empieza con el que elija (normas 10 y 12). */
  arbolesElementales: { elemento: string; jutsuBase: OpcionTecnica; ramas: OpcionRama[] }[];
  puntos: { atributo: number; cuerpo: number; cuerpoBase: number; cuerpoMax: number };
}

/** Normas 5.1: las cinco grandes aldeas y su país. */
const ALDEAS = [
  { id: 'konoha', nombre: 'Konoha', pais: 'País del Fuego' },
  { id: 'kiri', nombre: 'Kiri', pais: 'País del Agua' },
  { id: 'suna', nombre: 'Suna', pais: 'País del Viento' },
  { id: 'iwa', nombre: 'Iwa', pais: 'País de la Tierra' },
  { id: 'kumo', nombre: 'Kumo', pais: 'País del Rayo' },
];

/** Quita el Markdown de un texto corto para mostrarlo en la app. */
function limpio(texto: string): string {
  return texto.replace(/\*\*|\*|`/g, '').replace(/\s+/g, ' ').trim();
}

/**
 * «- **Hakke No Jutsu** (Taijutsu · Nivel 1 · 15 de Chakra · HYUG001R)»,
 * seguida de su descripción y de «**Efecto:** …».
 */
export function opcionTecnica(t: Tecnica): OpcionTecnica {
  const [cabecera = '', ...resto] = t.texto.split(/\r?\n/);
  const meta = /\(([^)]*)\)/.exec(cabecera.slice(cabecera.indexOf(t.nombre) + t.nombre.length))?.[1] ?? '';
  const lineas = resto.map((l) => l.replace(/^\s*-\s*/, ''));
  // «**Efecto (Masculino):**» y «**Efecto (Femenino):**»: un efecto por sexo de quien la lanza.
  const porSexo = lineas.filter((l) => /^\*\*Efecto \((Masculino|Femenino)\):\*\*/.test(l));
  const efecto =
    lineas.find((l) => /^\*\*Efecto:\*\*/.test(l)) ??
    (porSexo.length ? `**Efecto:** ${porSexo.map((l) => l.replace(/^\*\*Efecto \((\w+)\):\*\*\s*/, '$1: ')).join(' / ')}` : '');
  // Algunas técnicas llevan la descripción en la misma línea que el título.
  const enCabecera = cabecera.slice(cabecera.lastIndexOf(')') + 1).replace(/^[.\s]+/, '');
  const descripcion = lineas.filter((l) => l !== efecto && !/^\*\*/.test(l)).join(' ') || enCabecera;
  const efectoSexo = Object.fromEntries(
    porSexo.map((l) => {
      const m = /^\*\*Efecto \((\w+)\):\*\*\s*(.*)$/.exec(l)!;
      return [m[1]!.toLowerCase(), limpio(m[2]!)];
    }),
  );
  return {
    nombre: limpio(t.nombre),
    // Sin el ID: no le dice nada al jugador.
    meta: limpio(meta.replace(/\s*·\s*[A-Z]{3,4}\d{3}[A-Z]\b.*$/, '')),
    descripcion: limpio(descripcion),
    efecto: limpio(efecto.replace(/^\*\*Efecto:\*\*\s*/, '')),
    ...(porSexo.length ? { efectoSexo } : {}),
  };
}

/** Jutsu base y técnica de cada rama de un árbol (su primera técnica, normas 10). */
export function arbolDe(tecnicas: Tecnica[], prefijoLugar: string): { base: OpcionTecnica | null; ramas: OpcionRama[] } {
  const delArbol = tecnicas.filter((t) => t.lugar.includes(prefijoLugar));
  const base = delArbol.find((t) => /Jutsu base/i.test(t.lugar));
  const ramas = [1, 2, 3].flatMap((rama) => {
    const t = delArbol.find((x) => x.lugar.endsWith(`Rama ${rama}`) || x.lugar.includes(`Rama ${rama} `) || x.lugar.includes(`Rama ${rama}:`));
    const camino = t ? caminoDeRama(t.lugar) : null;
    return t ? [{ rama, ...opcionTecnica(t), ...(camino ? { camino } : {}) }] : [];
  });
  return { base: base ? opcionTecnica(base) : null, ramas };
}

let cache: OpcionesCreacion | null = null;

export async function opcionesCreacion(rutaDocs: string): Promise<OpcionesCreacion> {
  if (cache) return cache;

  const resumen = await seccionesDe(rutaDocs, 'resumen-clanes.md');
  const aldeas = await Promise.all(
    ALDEAS.map(async (a) => {
      const seccion = resumen.find((s) => s.nivel === 2 && normalizar(s.titulo) === a.id);
      const secciones = seccion ? resumen.filter((s) => s.nivel === 3 && seccion.texto.includes(s.texto)) : [];
      const clanes = await Promise.all(
        secciones.map(async (s): Promise<OpcionClan> => {
          const linea = s.texto.split(/\r?\n/).find((l) => l.includes('Afinidad elemental')) ?? '';
          const afinidad = limpio(linea.replace(/^.*Afinidad elemental:\*\*/, ''));
          // Las técnicas, con su descripción completa, salen del archivo del clan.
          const archivo = `clan-${a.id}-${normalizar(s.titulo).replace(/\s+/g, '')}.md`;
          const tecnicas = tecnicasDe(archivo, await leerDoc(rutaDocs, archivo));
          const { base, ramas } = arbolDe(tecnicas, '');
          return {
            nombre: s.titulo,
            afinidad,
            eleccionAfinidad: eleccionAfinidadDe(afinidad),
            jutsuBase: base ?? { nombre: '', meta: '', descripcion: '', efecto: '' },
            ramas,
          };
        }),
      );
      return { ...a, clanes };
    }),
  );

  const academia = tecnicasDe('tecnicas-academia.md', await leerDoc(rutaDocs, 'tecnicas-academia.md'));
  const arbolesAcademia = await Promise.all(
    ARBOLES_ACADEMIA.map(async (arbol) => ({
      arbol,
      ramas: await Promise.all(
        arbolDe(academia, `› ${arbol} ›`).ramas.map(async (r) => ({
          ...r,
          mejoras: await mejorasAcademia(rutaDocs, arbol, r.rama),
          especialidades: academia
            .filter((t) => t.lugar.endsWith(`› ${arbol} › Rama ${r.rama}`) && /\(Especialidad\b/.test(t.texto.split(/\r?\n/)[0] ?? ''))
            .map(opcionTecnica),
        })),
      ),
    })),
  );

  const arbolesElementales = await Promise.all(
    ELEMENTOS_BASICOS.map(async (elemento) => {
      const archivo = `elemento-${normalizar(elemento)}.md`;
      const { base, ramas } = arbolDe(tecnicasDe(archivo, await leerDoc(rutaDocs, archivo)), '');
      return { elemento, jutsuBase: base ?? { nombre: '', meta: '', descripcion: '', efecto: '' }, ramas };
    }),
  );

  const catalogo = await catalogoRasgos(rutaDocs);
  const rasgos = [...catalogo.values()].map((r) => ({
    nombre: r.nombre,
    valor: r.valor,
    tipo: r.tipo,
    efecto: limpio(r.efecto),
    incompatibles: [...r.incompatibles].map((k) => catalogo.get(k)?.nombre ?? k),
    clanesIncompatibles: [...r.clanesIncompatibles],
  }));

  const todos = await origenesDe(rutaDocs);
  const origenes = BLOQUES.map((bloque) => ({
    bloque,
    opciones: todos.filter((o) => o.bloque === bloque).map(({ nombre, significado, fija }) => ({ nombre, significado, fija })),
  }));

  const premio = premioDeNivel(1);
  cache = {
    origenes,
    aldeas,
    rasgos,
    arbolesAcademia,
    arbolesElementales,
    puntos: { atributo: premio.puntosAtributo, cuerpo: premio.puntosCuerpo, cuerpoBase: CUERPO_BASE, cuerpoMax: CUERPO_MAX_BASE },
  };
  return cache;
}

/** Texto del borrador para el prompt y para el primer mensaje del chat final. */
export function textoBorrador(b: Borrador, r: ResumenBorrador, opciones: OpcionesCreacion): string {
  const aldea = opciones.aldeas.find((a) => a.id === normalizar(b.aldea));
  const clan = aldea?.clanes.find((c) => normalizar(c.nombre) === normalizar(r.clan));
  const ramaClan = clan?.ramas.find((x) => x.rama === b.ramasIniciales.Clan);
  const rasgos = b.virtudesDefectos.map((x) => `${x.nombre} (${x.valor > 0 ? '+' : ''}${x.valor})`).join(', ') || 'ninguno';
  const ramasAcademia = opciones.arbolesAcademia
    .map((a) => {
      const rama = a.ramas.find((x) => x.rama === b.ramasIniciales[a.arbol as keyof Borrador['ramasIniciales']]);
      const elegidas = b.mejorasIniciales?.[a.arbol as keyof NonNullable<Borrador['mejorasIniciales']>] ?? [];
      const nombres = elegidas.map((i) => rama?.mejoras?.[i]?.nombre).filter(Boolean).join(' y ');
      const esp = b.especialidadesIniciales?.[a.arbol as keyof NonNullable<Borrador['especialidadesIniciales']>];
      return `${a.arbol}: ${rama?.nombre} a nivel 2${nombres ? ` (${nombres})` : ''}${esp ? `, con la especialidad ${esp}` : ''}`;
    })
    .join('; ');
  const [elemento, segundo] = r.eleccionElemental;
  const ramaElemento = opciones.arbolesElementales.find((x) => x.elemento === elemento)?.ramas.find((x) => x.rama === r.ramas.Elemento);
  const eleccion = elemento ? ` Elemento que ya domina: ${elemento}.${segundo ? ` Segundo camino, aún por aprender: ${segundo}.` : ''}` : ' Sin elementos.';
  return [
    `Aldea: ${aldea?.nombre ?? b.aldea} (${aldea?.pais ?? ''}). Clan: ${r.clan}${clan ? ` (afinidad: ${clan.afinidad})` : ''}.${eleccion}`,
    `Virtudes y defectos: ${rasgos}.`,
    `Atributos: FUE ${r.atributos.FUE}, DES ${r.atributos.DES}, CCK ${r.atributos.CCK}, INT ${r.atributos.INT}.`,
    `Cuerpo: Salud ${b.cuerpo.salud}, Velocidad ${b.cuerpo.velocidad}, Tenketsu ${b.cuerpo.tenketsu}, Sigilo ${b.cuerpo.sigilo}.`,
    `Vida ${r.vida}, Chakra ${r.chakra}, Ryos ${r.ryos}, Bingo ${r.bingo}.`,
    `Ramas activas: ${ramasAcademia}; clan: ${ramaClan?.nombre ?? `rama ${b.ramasIniciales.Clan}`}${elemento ? `; ${elemento}: ${ramaElemento?.nombre ?? `rama ${r.ramas.Elemento}`}` : ''}. Conoce además todas las técnicas de las ramas de academia.`,
  ].join('\n');
}
