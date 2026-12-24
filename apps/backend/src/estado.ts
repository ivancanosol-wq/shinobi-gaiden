import {
  calcularChakra,
  calcularVida,
  MISIONES_PARA_APRENDER,
  puedeHacerAprendizaje,
  quedaPorRepartir,
  tiendaDisponible,
  type Atributos,
  type Cuerpo,
  type RasgoElegido,
  panelCombate,
  type Combate,
  type PanelCombate,
} from '@shinobi/motor';

/**
 * Cálculo del estado que ve la app (contrato `EstadoPartida` de
 * apps/mobile/src/api/tipos.ts). Funciones puras: no tocan la base de datos.
 */

export interface FichaParaEstado {
  nombre: string;
  /** Enum RangoShinobi de Prisma. */
  rango?: string;
  /** Enum Aldea de Prisma: KONOHA, KIRI, SUNA, IWA o KUMO. */
  aldea?: string;
  vidaActual: number;
  chakraActual: number;
  bingo: number;
  atributos: unknown;
  cuerpo: unknown;
  datos: unknown;
  /** Puntos de atributo, de cuerpo y niveles de rama gratis sin repartir (normas 8.1). */
  pendientes?: unknown;
}

export interface PartidaParaEstado {
  contadorAprendizaje: number;
  /** Durante la creación, la aldea ya elegida en los formularios. */
  borradorCreacion?: { aldea?: string } | null;
  ficha: FichaParaEstado | null;
  /** Misión activa, si la hay (solo una a la vez, salvo exámenes: normas 8.4). */
  misionActiva: { enPausaExamen: boolean; tipo?: string } | null;
  /** Combate en curso (Mision.estado.combate), para el panel de la app. */
  combate?: unknown;
}

const RANGOS = ['ACADEMIA', 'GENIN', 'CHUNIN', 'TOKUBETSU_JONIN', 'JONIN', 'ANBU', 'SANNIN', 'KAGE'] as const;
type RangoPrisma = (typeof RANGOS)[number];

export interface EstadoPartida {
  tieneFicha: boolean;
  misionActiva: boolean;
  enPausaExamen: boolean;
  puedeAprender: boolean;
  misionesParaAprender: number;
  /** La misión en curso es de aprendizaje: se sigue en su pantalla, no en Sesión (app.md 5). */
  aprendizajeEnCurso: boolean;
  tiendaAbierta: boolean;
  barras: {
    vida: number;
    vidaMax: number;
    chakra: number;
    chakraMax: number;
    bingo: number;
  } | null;
  avatarUrl: string | null;
  nombrePJ: string | null;
  /** Aldea del PJ (o la elegida en la creación): la app cambia el tema con ella. */
  aldea: 'KONOHA' | 'KIRI' | 'SUNA' | 'IWA' | 'KUMO' | null;
  /** Rango shinobi del PJ (normas 8.3): la app cambia los adornos del menú y del medallón con él. */
  rango: RangoPrisma | null;
  /** Normas 9.3: renegado de su aldea (lo decide la aldea en la historia; la app cambia el tema). */
  renegado: boolean;
  /**
   * Subió de nivel al terminar la última misión y aún no ha repartido lo ganado:
   * no puede empezar otra sesión hasta repartirlo en la Ficha (decisión del usuario, 2-12-2026).
   */
  puntosSinRepartir: boolean;
  /** Panel de combate (Ivan, 18-12-2026): del bando del PJ, los números; de los rivales, lo que se ve. */
  combate: PanelCombate | null;
}

/** Normas 8.1: ¿le queda algo que pueda repartir (atributos, cuerpo o nivel de rama)? */
export function tienePuntosSinRepartir(ficha: Pick<FichaParaEstado, 'pendientes' | 'datos'> | null): boolean {
  if (!ficha) return false;
  const p = objeto(ficha.pendientes);
  const lista = (v: unknown) => (Array.isArray(v) ? v : []);
  const ramas = lista(objeto(ficha.datos).arboles)
    .flatMap((a) => lista(objeto(a).ramas))
    .map((r) => ({ nivel: numero(objeto(r).nivel) }));
  return quedaPorRepartir({ atributo: numero(p.atributo), cuerpo: numero(p.cuerpo), ramaGratis: numero(p.ramaGratis) }, ramas);
}

function objeto(valor: unknown): Record<string, unknown> {
  return valor && typeof valor === 'object' && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : {};
}

function numero(valor: unknown): number {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : 0;
}

export function leerAtributos(valor: unknown): Atributos {
  const a = objeto(valor);
  return { FUE: numero(a.FUE), DES: numero(a.DES), CCK: numero(a.CCK), INT: numero(a.INT) };
}

/**
 * Cuerpo tal como está guardado en la ficha. Pendiente del esquema JSON de la
 * ficha (siguiente paso 4): decidir si aquí ya van sumadas las mejoras de rango
 * (normas 8.3) o se suman al calcular.
 */
export function leerCuerpo(valor: unknown): Cuerpo {
  const c = objeto(valor);
  return {
    salud: numero(c.salud),
    velocidad: numero(c.velocidad),
    tenketsu: numero(c.tenketsu),
    sigilo: numero(c.sigilo),
  };
}

/** Virtudes y defectos de la ficha; porOrigen dice qué origen lo fija (normas 5.4). */
export function leerRasgos(datos: unknown): (RasgoElegido & { porOrigen?: string })[] {
  const lista = objeto(datos).virtudesDefectos;
  if (!Array.isArray(lista)) return [];
  return lista
    .map((r) => objeto(r))
    .filter((r) => typeof r.nombre === 'string')
    .map((r) => ({
      nombre: r.nombre as string,
      valor: numero(r.valor),
      ...(typeof r.porOrigen === 'string' ? { porOrigen: r.porOrigen } : {}),
    }));
}

export function calcularEstado(partida: PartidaParaEstado): EstadoPartida {
  const { ficha } = partida;
  const misionActiva = partida.misionActiva !== null;
  const enPausaExamen = partida.misionActiva?.enPausaExamen ?? false;

  // Normas 11 (punto 4): una misión de aprendizaje cada 3 normales.
  const necesarias = MISIONES_PARA_APRENDER;
  // Solo una misión a la vez, salvo los 30 días de un examen (normas 8.4, app.md 4).
  const libre = !misionActiva || enPausaExamen;
  const puedeAprender =
    ficha !== null && libre && puedeHacerAprendizaje(partida.contadorAprendizaje);

  let barras: EstadoPartida['barras'] = null;
  let avatarUrl: string | null = null;
  if (ficha) {
    const atributos = leerAtributos(ficha.atributos);
    const cuerpo = leerCuerpo(ficha.cuerpo);
    // Normas 6.3: los máximos salen de la fórmula; los actuales, de la ficha.
    barras = {
      vida: ficha.vidaActual,
      vidaMax: calcularVida(cuerpo, atributos),
      chakra: ficha.chakraActual,
      chakraMax: calcularChakra(cuerpo, atributos),
      bingo: ficha.bingo,
    };
    const perfil = objeto(objeto(ficha.datos).perfil);
    const url = perfil.avatarUrl;
    const svg = perfil.avatarSvg;
    const imagen = perfil.avatarImagen;
    if (typeof url === 'string' && url.startsWith('https://')) avatarUrl = url;
    // Imagen del jugador, guardada como data URI al crear la ficha.
    else if (typeof imagen === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(imagen)) avatarUrl = imagen;
    // Retrato SVG de Claude (ya limpiado al guardar la ficha).
    else if (typeof svg === 'string' && svg.trim().startsWith('<svg')) {
      avatarUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    }
  }

  return {
    tieneFicha: ficha !== null,
    misionActiva,
    aprendizajeEnCurso: partida.misionActiva?.tipo === 'APRENDIZAJE',
    enPausaExamen,
    puedeAprender,
    misionesParaAprender: Math.max(0, necesarias - partida.contadorAprendizaje),
    // Normas 15.6 y 8.4: Tienda cerrada con misión a medias, salvo la pausa de examen.
    tiendaAbierta:
      ficha !== null && tiendaDisponible({ misionActiva, enPausaDe30DiasDeExamen: enPausaExamen }),
    barras,
    avatarUrl,
    nombrePJ: ficha?.nombre ?? null,
    aldea: aldeaDe(ficha?.aldea ?? partida.borradorCreacion?.aldea),
    rango: RANGOS.find((r) => r === ficha?.rango) ?? null,
    renegado: ficha ? objeto(ficha.datos).renegado === true : false,
    puntosSinRepartir: tienePuntosSinRepartir(ficha),
    combate: partida.combate && typeof partida.combate === 'object' && Array.isArray((partida.combate as Combate).participantes) ? panelCombate(partida.combate as Combate) : null,
  };
}

const ALDEAS = ['KONOHA', 'KIRI', 'SUNA', 'IWA', 'KUMO'] as const;

function aldeaDe(valor: string | undefined): EstadoPartida['aldea'] {
  const a = (valor ?? '').toUpperCase();
  return (ALDEAS as readonly string[]).includes(a) ? (a as EstadoPartida['aldea']) : null;
}
