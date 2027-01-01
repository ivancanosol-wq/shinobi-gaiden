import type { RangoMision, RangoShinobi, TipoMision } from '@prisma/client';
import {
  arbolQueCuenta,
  costeFormaNPC,
  motivoTerreno,
  leerCosteTecnica,
  ajustarEscena as ajustarEscenaMotor,
  mover as moverMotor,
  palabraIchigi,
  avanzarFecha,
  cumpleanosPasados,
  DIAS_APRENDIZAJE,
  type EstacionMundo,
  actualizarContador,
  contadorTrasAprendizaje,
  recompensaAprendizaje,
  textoObjetivo,
  type ObjetivoAprendizaje,
  aplicarCambioBingo,
  aplicarCambioVinculo,
  nivelPorExp,
  premioDeNivel,
  recompensaAcademia,
  recompensaMision,
  buscarParticipante,
  gastarRecurso,
  conChoBubun,
  costeRedistribuido,
  enChoModo,
  esPalma,
  formasDeBubun,
  PARA_MOVERSE,
  UNA_EXTREMIDAD,
  vecesBubun,
  gorduraDeMas,
  invertirGordura,
  motivoCooldown,
  motivoReaccion,
  motivoRefuerzo,
  refuerzaCon,
  ID_CHOQUE,
  motivoDesarmado,
  parDe,
  paresQuePide,
  romper,
  rotasAlUsar,
  motivoArmas,
  motivoCantidadCreada,
  motivoEnjambres,
  enjambresListos,
  KIKAICHU,
  motivoKageShuriken,
  moldear,
  segundoLanzamiento,
  separarVentajas,
  KIT_DE_TRAMPAS,
  motivoMecanismo,
  sigiloDelMecanismo,
  usarArmas,
  ventajaDeChakuraTo,
  volverAEmpunar,
  apuntar,
  apuntarLanzamiento,
  armaCreada,
  buscarArma,
  clanDe,
  COSTE_CHAKURA_TO,
  cuantasLleva,
  enInventario,
  esChakuraTo,
  KAGE_SHURIKEN,
  RYUHA_NO_CHUKEI,
  type ArmaCreada,
  type ArmaDeUso,
  type ArmaEnMano,
  CENTRO_USUARIO,
  colocarEnMontaña,
  fijarCentro,
  guardarHastaSuSegundo,
  blancoDelCentro,
  sacaClones,
  textoBlanco,
  originalDe,
  golpesFijos,
  proyectilesFijos,
  puntoDelPlan,
  motivoFueraDelPlan,
  selloDelPlan,
  ventajaDelPlan,
  colocarSellos,
  humoAlLanzar,
  costeDeAtar,
  motivoAtar,
  pagarAtado,
  repartirAtado,
  sinCono,
  formaDe,
  motivoTaiAtari,
  cargarTaiAtari,
  TAI_ATARI,
  registrarTecnica,
  gratisPorEspecialidad,
  motivoDeclaradas,
  costeDeDeclaradas,
  motivoManiobra,
  sigueEnLoSuyo,
  sinAccion,
  motivoIdo,
  motivoPiton,
  motivoReparar,
  costeDeComer,
  especialidadesPrestadas,
  tomarPildora,
  unidadDe,
  costePorUnidad,
  nombreDeUnidad,
  MAXIMO_DE_LA_TECNICA,
  maximoDeLaTecnica,
  extraPorUso,
  motivoAbura,
  motivoInsectos,
  motivoExplorador,
  accionesDeInsectos,
  formasDeVasija,
  motivoVasija,
  motivoRinkaichu,
  HOI,
  DENTRO,
  formasDeExplorador,
  motivoReina,
  puntoPedido,
  dondeLoCree,
  sitioDeReina,
  type Punto,
  motivoNieve,
  COSTE_TENSEI,
  BONO_BUBUN,
  motivoGigante,
  motivoTensei,
  motivoSatetsu,
  costeDeReparar,
  esReparar,
  esTaiso,
  puedeTaiso,
  conDominio,
  fuentesQueGasta,
  motivoAgua,
  motivoVirus,
  motivoSumar,
  vidaTrasTensei,
  calcularVida,
  calcularChakra,
  KIOKU,
  creaSeres,
  motivoNiji,
  motivoSer,
  motivoClima,
  costeEnCombate,
  DOKU_HEIKI,
  ES_FORJABLE,
  armasForjadas,
  pagarConInvocacion,
  porUnidades,
  maximoDeUnidades,
  maximoPorNivel,
  nivelesDeArbol,
  turnoPorUnidad,
  VARIAS_A_LA_VEZ,
  esRepartido,
  repartirDaño,
  motivoTecnicaDeInvocacion,
  quienPaga,
  quienGasta,
  declaradaIgnoraCooldown,
  dañoDe,
  efectosDe,
  usoDeArmas,
  chocaComoNinjutsu,
  cosasDeMas,
  seSueltan,
  TOMEI_SOBI,
  sumarEfectos,
  NIVEL_MAXIMO_JUTSU,
  type Inventario,
  variantesDe,
  FUJIN,
  HONO,
  efectoDeCeniza,
  formasDeCeniza,
  CHORRO,
  KAIHO,
  formasDeExtremidad,
  formasDeShikyaku,
  POSTURA_HUMANA,
  formasDeHueco,
  formasDeOla,
  motivoOla,
  SUIRYUDAN,
  leerDragones,
  motivoDragones,
  motivoHono,
  costeDeVariante,
  porTurnoDeVariante,
  motivoSelloDeSangre,
  efectoDeVariante,
  atributosEnCombate,
  motivoSoloDefensa,
  esOfensiva,
  motivoNoAtaca,
  textoEfecto,
  usoDeTecnica,
  usoTecnicaSuelta,
  formaDeSuelta,
  esDañoTotal,
  type UsoSuelta,
  nivelMaxTecnica,
  type ModoArma,
  type TecnicaLanzada,
  tirarDado,
  pruebaAtributo,
  puntosBingo,
  puntosVinculo,
  type ActoVinculo,
  type AlcanceActo,
  type GravedadActo,
  gastarAccion,
  motivoTecnicaDeClon,
  luchaConLoDeSuDueno,
  motivoNinken,
  motivoTsuga,
  mismoNikudan,
  seExpandeAntes,
  sigueGirando,
  pagaAMedias,
  parteDelGatsuga,
  participantesDe,
  gatsugaDe,
  vaFundido,
  motivoSellos,
  motivoCopias,
  motivoSanpo,
  costeDeSanpo,
  castigoRestriccion,
  motivoCargando,
  SEGUNDOS,
  delBandoPJ,
  declararMovimiento,
  esperarHasta,
  apuntarACortar,
  avisarDesvio,
  sitioDelCorte,
  leerCorte,
  avisoDeCopia,
  gestoQueImita,
  ponerEnSuSitio,
  segundoDe,
  porSegundos,
  segundoDelPlan,
  yaHabiaDeclarado,
  motivoNoActua,
  ID_ESQUIVA,
  ID_BLOQUEO,
  type Participante,
  type Combate,
  pagarChakra,
  tieneCuracion,
  type EfectoCalculado,
  type Atr,
  modificador,
  cambiarRecursos,
  nocheParaNPC,
  textoSecuelas,
  tratarSecuelas,
  type HeridasNPC,
  type Secuelas,
  type Tratamiento,
  tratoPorVinculo,
  vinculoInicial,
  buscarObjeto,
  gastarUnidades,
  perderObjetos,
  recibirObjetos,
  unidadesDe,
  type PapelNPC,
  type RangoMision as RangoMisionMotor,
  type RangoShinobi as RangoShinobiMotor,
  ID_KAWARIMI,
  activaInstinto,
  RESISTE_CON,
  motivoKawarimi,
  motivoRequisito,
} from '@shinobi/motor';

import { ErrorHerramienta, type Herramienta } from '../claude.js';
import type { PartidaCargada } from '../datos.js';
import type { CambiosFicha, DatosSesion, NpcSesion } from '../datos-sesion.js';
import { datosTrasAprender, familiasDeInvocacion } from '../aprendizaje.js';
import { normalizar } from '../documentos.js';
import { calcularEstado, leerAtributos } from '../estado.js';
import { hechosParaNarrador } from '../memoria.js';
import { nivelDelArbolNPC, pasivasDelPJ } from '../pasivas.js';
import { arbolesParaPasivas, comprobarEnFicha, elementoPropio, mejorasPedidas, segunSexo, sexoDe, tecnicaParaUso, type TecnicaParaUso } from '../uso-tecnica.js';
import { especialidadesDeNPC, especialidadesDelPJ, prestamoDeMejoras } from '../especialidades.js';
import { fichaDeJefe } from '../jefes.js';
import { sueltaEnFicha, tecnicaSuelta, type TecnicaSueltaLeida } from '../tecnicas-sueltas.js';
import { catalogoDeUso, compradorDe } from '../tienda.js';
import { inventarioDe } from '../ficha-datos.js';
import { motivoSinVasija } from '../vasija.js';
import { academiaDe, devolverKunais } from '../leccion.js';
import { esPildora, leerPildora, SIN_MEJORAS } from '../pildoras.js';
import { antesDeDeclarar, combateDe, despuesDeDeclarar, ESQUEMA_NUMEROS, guardarCombate, herramientasCombate, numerosDe, vaPorSegundos } from './combate.js';

/**
 * Herramientas del narrador en la Sesión (CLAUDE.md, Reparto entre código y
 * Claude). Claude cuenta la historia; los números y los cambios de estado los
 * hace el motor, que rechaza lo que incumpla una norma y devuelve el motivo.
 */

export const RANGO_MOTOR: Record<RangoShinobi, RangoShinobiMotor> = {
  ACADEMIA: 'Academia',
  GENIN: 'Genin',
  CHUNIN: 'Chunin',
  TOKUBETSU_JONIN: 'Tokubetsu Jonin',
  JONIN: 'Jonin',
  ANBU: 'ANBU',
  SANNIN: 'Sannin',
  KAGE: 'Kage',
};
const MISION_MOTOR: Record<RangoMision, RangoMisionMotor> = { E: 'E', D: 'D', C: 'C', B: 'B', A: 'A', A_PLUS: 'A+', S: 'S' };
export const MISION_PRISMA: Record<string, RangoMision> = { E: 'E', D: 'D', C: 'C', B: 'B', A: 'A', 'A+': 'A_PLUS', S: 'S' };
const RANGOS_NPC = Object.keys(RANGO_MOTOR) as RangoShinobi[];
const PAPELES: PapelNPC[] = ['maestro_clan', 'titular_pacto', 'companero_equipo', 'maestro_equipo', 'villano', 'otro'];

export interface ContextoHerramientas {
  sesion: DatosSesion;
  partida: PartidaCargada;
  /** Se va actualizando dentro del turno para que cada herramienta vea lo último. */
  estado: Awaited<ReturnType<DatosSesion['contexto']>>;
  /** Carpeta docs/, para leer el coste de las técnicas (usar_tecnica). */
  rutaDocs?: string;
  /**
   * Respuesta del narrador en curso (turnos por el motor, Ivan 18-12-2026). Solo la pone el chat:
   * sin ella (pruebas sueltas) no se exige esperar a la reacción del PJ ni se cierra el turno solo.
   */
  respuesta?: RespuestaEnCurso;
}

export interface RespuestaEnCurso {
  id: string;
  /** Había combate al empezar la respuesta: el motor cierra un turno en ella. */
  cerrar: boolean;
  cerrado: boolean;
  /** Texto fijo con el que se corta la respuesta («Empiezas tú»). */
  corte?: string;
  /** El corte espera a que Claude ponga el escenario (posiciones.ts, 19-12-2026). */
  corteTrasEscenario?: string;
  /** Mensaje fijo de Claude sensei que sale detrás del narrador (leccion.ts; Ivan, 26-12-2026). */
  sensei?: string;
}

/** Técnica de aldea o general lanzada (normas 10.2 y 10.3). */
export function lanzadaSuelta(t: TecnicaSueltaLeida, uso: UsoSuelta): TecnicaLanzada {
  const elemento = elementoPropio(t.naturaleza, t.nombre);
  return { ...formaDe(t.id, formaDeSuelta(uso.variante, uso.nivel)), id: t.id, nombre: uso.variante ? `${t.nombre} (${uso.variante})` : t.nombre, naturaleza: t.naturaleza, ...(uso.variante ? { variante: uso.variante } : {}), ...(typeof (uso as { chakra?: unknown }).chakra === 'number' ? { coste: (uso as { chakra: number }).chakra } : {}), nivel: uso.nivel, efectos: uso.efectos, ...(elemento ? { elemento } : {}), ...(uso.arrojadiza ? { proyectil: true } : {}), ...(uso.golpes ? { golpes: uso.golpes } : {}) };
}

/** Su elemento, si lo tiene (en la cabecera va detrás de Yin o Yang: «Yang · Suiton»). */
const naturalezaDeSuelta = (t: TecnicaSueltaLeida): string => (/katon|suiton|fuu?ton|doton|raiton/i.test(t.tipo) ? t.tipo : t.naturaleza);

/** «Daño total» de una técnica suelta (Shinkūgyoku): con varios blancos, el motor lo divide. */
function repartirSuelta(t: TecnicaSueltaLeida, uso: UsoSuelta, vBlancos: unknown): string | null {
  const blancos = vBlancos === undefined || vBlancos === null ? 1 : entero(vBlancos, 'blancos');
  if (blancos <= 1 || !esDañoTotal(t, uso.nivel, uso.variante)) return null;
  uso.efectos = repartirDaño(uso.efectos, blancos);
  return `daño repartido entre ${blancos} blancos: resolver_ataque con cada uno`;
}

/** Lo que queda apuntado en el combate de una técnica lanzada. */
/** Cuántas manda una técnica de «N a M a la vez»: las que diga o, si no lo dice, el mínimo. */
const variasDe = (id: string, v: unknown): number | null => (VARIAS_A_LA_VEZ[id] ? (typeof v === 'number' ? v : VARIAS_A_LA_VEZ[id]!.minimo) : null);
/** Chakra por turno de mantenerla; «por Turno por Sol», por cada una que manda (Kajosatsu). */
function turnoDe(t: TecnicaParaUso, cantidad: unknown): number | null {
  const uno = t.datos.coste.porTurno === null ? null : t.datos.coste.porTurno * vecesBubun(t.tecnica.id, t.variante);
  cantidad = variasDe(t.tecnica.id, cantidad) ?? cantidad;
  return uno !== null && turnoPorUnidad(t.datos.coste.texto) && typeof cantidad === 'number' ? uno * cantidad : uno;
}

/** La Gordura invertida suma a la Resistencia si la técnica defiende (Baika) y, si no, al Daño. */
const tipoDeGordura = (efectos: EfectoCalculado[]) =>
  // Bubun Baika: al bono que da a sus otros golpes y defensas.
  efectos.find((e) => e.tipo === BONO_BUBUN)?.tipo ?? (valorEfecto(efectos, /^de resistencia$/) && !valorEfecto(efectos, /^de dano$/) ? 'de Resistencia' : 'de Daño');

/** Con Chō Mōdo sus jutsus llevan Gordura aunque no lo diga; la palma del Chō Harite no la lleva. */
const pideGordura = (p: Combate['participantes'][number] | undefined, t: TecnicaParaUso, efectos: EfectoCalculado[]): boolean =>
  !!p && enChoModo(p) && !esPalma(p, t.tecnica) && valorEfecto(efectos, /^de gordura maxima/) > 0;

/** La píldora Akimichi que declara, comprobada (pildoras.ts). */
async function pildoraDe(ctx: ContextoHerramientas, p: Participante | undefined, variante: unknown, con: string[], mejoras: number): Promise<{ color: string; especialidad?: string }> {
  if (!p) throw new ErrorHerramienta('Las píldoras Akimichi solo se toman en combate.');
  if (mejoras) throw new ErrorHerramienta(SIN_MEJORAS);
  const r = await leerPildora(p, variante, con, ctx.rutaDocs!);
  if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
  return r;
}

/** El Chō Bubun de la segunda extremidad (Bubun Sōsa: «pagando ambos costes»); el de la primera va con las declaradas. */
const costeChoBubun = (con: string[], t: TecnicaParaUso): number => costeDeDeclaradas(con.filter((x) => x === 'AKIM102E')) * (vecesBubun(t.tecnica.id, t.variante) - 1);

/** Aparta la Gordura que invierte en un jutsu Akimichi y suma 1 de Daño o Resistencia por punto (Karorī Kontorōru). */
function ponerGordura(p: Combate['participantes'][number], id: string, uso: { efectos: EfectoCalculado[]; gordura?: number; gorduraLibre?: number; gorduraDeMas?: number }, pide: number, variante?: string): { nota: string; deMas: number } {
  const base = valorEfecto(uso.efectos, /^de gordura maxima/) ?? 0;
  const tope = base + gorduraDeMas(p, id, base, variante);
  // Con Chō Mōdo, siempre la máxima y sin gastarla.
  const libre = enChoModo(p) && base > 0;
  const n = libre ? Math.max(base, pide) : pide;
  if (n < 1) throw new ErrorHerramienta('«cantidad» (Gordura invertida) tiene que ser 1 o más.');
  if (base && n > tope) throw new ErrorHerramienta(`Esa técnica admite como mucho ${tope} de Gordura.`);
  const mal = libre ? null : invertirGordura(p, id, n);
  if (mal) throw new ErrorHerramienta(mal);
  const tipo = variante === PARA_MOVERSE ? 'de Velocidad' : tipoDeGordura(uso.efectos);
  uso.efectos = [...uso.efectos, { valor: n, tipo }];
  if (libre) uso.gorduraLibre = n;
  else uso.gordura = n;
  const deMas = base ? Math.max(0, n - base) : 0;
  if (deMas) uso.gorduraDeMas = deMas;
  return { nota: `${n} de Gordura ${libre ? 'con Chō Mōdo' : 'invertida'}: +${n} ${tipo} (${libre ? 'no gasta la suya' : `le quedan ${p.recursos!.Gordura!.valor}`})${deMas ? `; ${deMas} con Chō Bubun Baika` : ''}`, deMas };
}

/** Daño que suman las mejoras elegidas (sin armas ni Gordura): con varios golpes, solo va en uno. */
function dañoDeMejoras(t: TecnicaParaUso, uso: { nivel: number; efectos: TecnicaLanzada['efectos'] }, atr: Atr, mejoras: number): number {
  if (!mejoras) return 0;
  const base = dañoDe({ id: '', nombre: '', naturaleza: '', nivel: uso.nivel, efectos: efectosDe(t.efecto, atr, uso.nivel) });
  return Math.max(0, dañoDe({ id: '', nombre: '', naturaleza: '', nivel: uso.nivel, efectos: uso.efectos }) - base);
}

/** Lo que lleva atado lo que lanza: la explosión de su sello, hilo metálico o bomba de humo (Ivan, 22-12-2026). */
type LoAtado = Pick<TecnicaLanzada, 'explosion' | 'hilo' | 'humo' | 'sellos'>;
const loAtado = (x: { explosion?: LoAtado['explosion']; hilo?: boolean; humo?: boolean; sellos?: number } | null): LoAtado => ({ ...(x?.explosion ? { explosion: x.explosion } : {}), ...(x?.hilo ? { hilo: true } : {}), ...(x?.humo ? { humo: true } : {}), ...(x?.sellos ? { sellos: x.sellos } : {}) });

/** Lo que sabe el motor de las armas con las que va. */
type DeArmas = Partial<Pick<TecnicaLanzada, 'armas' | 'armasDe' | 'alcanceArma' | 'tamanos' | 'dañoSello' | 'contraNinjutsu' | 'centroUsuario' | 'canalizada' | 'sigilosa' | 'sigiloDeMas' | 'limpio'>>;

export function lanzada(t: TecnicaParaUso, uso: { nivel: number; efectos: TecnicaLanzada['efectos']; chakra?: number; mejoraDaño?: number; gordura?: number; gorduraLibre?: number; gorduraDeMas?: number; golpes?: number; enjambres?: number; unidades?: number; arma?: ModoArma; deArmas?: DeArmas; arrojadas?: string[]; clava?: boolean; explosivo?: boolean; forjadas?: number; proyectiles?: number; mejoras?: { nombre: string }[] } & LoAtado, atr?: Atr): TecnicaLanzada {
  const golpes = uso.golpes ?? golpesFijos(t.tecnica.id, t.variante);
  const proyectiles = uso.proyectiles ?? proyectilesFijos(t.tecnica.id, uso.efectos);
  const base = atr ? dañoDe({ id: '', nombre: '', naturaleza: '', nivel: uso.nivel, efectos: efectosDe(t.efecto, atr, uso.nivel) }) : 0;
  // Ōgata No Kiryū (BUKI103E): sale por el arma, sin su Rango, su Radio ni su forma.
  const porElArma = !!uso.deArmas?.canalizada;
  if (porElArma) uso = { ...uso, efectos: uso.efectos.filter((e) => !/^de (rango|radio)$/i.test(e.tipo.trim())) };
  return { ...(porElArma ? {} : { ...(CENTRO_USUARIO.test(t.tecnica.texto) && t.tecnica.id !== KAIHO ? { centroUsuario: true } : {}), ...formaDe(t.tecnica.id, t.variante) }), id: t.tecnica.id, nombre: t.tecnica.nombre, naturaleza: t.datos.naturaleza, ...(t.variante ? { variante: t.variante } : {}), ...(typeof uso.chakra === 'number' ? { coste: uso.chakra } : {}), nivel: uso.nivel, efectos: uso.efectos, ...(base ? { dañoBase: base } : {}), ...(t.elemento ? { elemento: t.elemento } : {}), ...(golpes ? { golpes } : {}), ...(uso.mejoraDaño ? { mejoraDaño: uso.mejoraDaño } : {}), ...(uso.gordura ? { gordura: uso.gordura } : {}), ...(uso.gorduraLibre ? { gorduraLibre: uso.gorduraLibre } : {}), ...(uso.gorduraDeMas ? { gorduraDeMas: uso.gorduraDeMas } : {}), ...(t.proyectil && !porElArma ? { proyectil: true } : {}), ...(uso.arma ? { arma: uso.arma } : {}), ...uso.deArmas, ...(uso.arrojadas?.length ? { arrojadas: uso.arrojadas } : {}), ...(uso.clava ? { clava: true } : {}), ...(uso.explosivo ? { explosivo: true } : {}), ...loAtado(uso), ...(uso.forjadas ? { forjadas: uso.forjadas } : {}), ...(uso.enjambres ? { enjambres: uso.enjambres } : {}), ...(uso.unidades ? { unidades: uso.unidades } : {}), ...(uso.mejoras?.some((m) => m.nombre === 'Pasajero') ? { pasajero: true } : {}), ...(proyectiles > 1 && !porElArma ? { proyectiles } : {}) };
}

const DESCRIPCION_ALIADOS =
  'Solo técnicas que dan Daño o mejoras a otros («de Daño de Aliados», «Velocidad y Destreza de Aliados», «en las próximas 3 Ofensivas», la jalea «Daño Cuerpo a Cuerpo»): a quién llega (nombres del combate, él incluido si le toca). Si no lo pasas, a todo su bando, con sus invocaciones (la jalea, solo a él). Hyaku-Biki No Doku Kumo: quienes llevan lo que toca (armas, garras, su invocación; si no, las suyas), con `cantidad` = armas cubiertas. Tenrou Tensei (TENR102E): a quién resucita, también justo después del combate. Técnicas de vuelo que llevan a otros (halcón gigante, Sabaku Fuyū, Pasajero, Keijūgan): a quién. Kyōyū Kankaku: el Nara y el Akimichi. Mizukagami desde nivel 3: a quién refleja (si no, el rival más cercano). Sanpō Fūin: con quiénes lo hace, clones sólidos suyos o aliados que conozcan el pacto de los monos (si no, el motor los elige).';

/** «cantidad» de una técnica (1 si no la dice). */
const cantidadDe = (v: unknown) => (typeof v === 'number' && v >= 1 ? Math.floor(v) : 1);

/** Nombres de `aliados` → luchadores del combate (patrón 12 del motor). */
function aliadosDe(combate: Combate | null, v: unknown): Participante[] | undefined {
  if (v === undefined || v === null) return undefined;
  if (!Array.isArray(v)) throw new ErrorHerramienta('«aliados» es una lista de nombres.');
  if (!combate) return undefined;
  return v.map((n) => {
    const p = buscarParticipante(combate, String(n));
    if (!p) throw new ErrorHerramienta(`«${String(n)}» no está en el combate.`);
    return p;
  });
}

const DESCRIPCION_CANTIDAD =
  'Técnicas «por Enjambre», «por Clon» o «por Senbon»: cuántos manda (el motor multiplica el daño y el Chakra, sin pasar del máximo de su ficha). Técnicas que cobran por abeja, esfera, globo, sol, red, haz, flecha, columna o serie: cuántas manda (el motor cobra cada una). Si el daño es «repartido», es el total; si no, cada una es un golpe aparte con todo el efecto: resolver_ataque una vez por cada una, y el objetivo se defiende de cada una. Otras de «Daño repartido entre…»: entre cuántos blancos lo reparte. Gordura (jutsu Akimichi) o Hidratación («por Punto de Hidratación») que invierte: el motor la gasta. Kujaku Youkai (KUJA303E): el Chakra que sella. Sabaku Kyū: las Unidades de Satetsu que dedica; reparar el Sabaku No Yoroi: los puntos (sin decirlo, todos). Si no lo pasas, 1.';

const DESCRIPCION_BLANCOS =
  'Solo si reparte lo que manda entre varios blancos: cuántos blancos (el motor divide el daño; llama a resolver_ataque con cada uno). Si no lo pasas, todo va a uno.';

/**
 * Unidades y daño repartido (Ivan, 14-12-2026; motor unidades.ts): multiplica
 * por las unidades que manda (y cobra cada una) o divide el daño repartido.
 */
function aplicarCantidad(
  t: TecnicaParaUso,
  uso: { nivel: number; efectos: TecnicaLanzada['efectos']; chakra: number; golpes?: number; proyectiles?: number; unidades?: number },
  v: unknown,
  maximo: number | null,
  vBlancos?: unknown,
  /** Niveles del árbol de la técnica; sin ellos (NPC), solo vale el tope de su texto. */
  niveles = Infinity,
  /** Con mapa, varios proyectiles van en cono y el motor reparte según a quién llegan (Ivan, 22-12-2026). */
  enMapa = false,
): string | null {
  // Youkai (KUJA303E): cuesta lo que se selle.
  if (t.tecnica.id === 'KUJA303E') {
    if (v === undefined || v === null || entero(v, 'cantidad') < 1) throw new ErrorHerramienta('Di en «cantidad» cuánto Chakra sella en el suelo: es el Chakra y la Vida que tendrá el ente.');
    uso.chakra = entero(v, 'cantidad');
    return `${uso.chakra} de Chakra sellado`;
  }
  // Sabaku Kyū: Unidades de Satetsu dedicadas; al reparar el Yoroi, los puntos (satetsu.ts del motor).
  if (t.tecnica.id === 'JIKI301E' || t.tecnica.id === 'JIKI002R') {
    if (v === undefined || v === null) return null;
    uso.unidades = entero(v, 'cantidad');
    if (uso.unidades < 1) throw new ErrorHerramienta('«cantidad» tiene que ser 1 o más.');
    return t.tecnica.id === 'JIKI301E' ? `${uso.unidades} Unidades de Satetsu` : null;
  }
  const cono = enMapa && !sinCono(t.tecnica.id);
  const cantidad = v === undefined || v === null ? 1 : entero(v, 'cantidad');
  if (cantidad < 1) throw new ErrorHerramienta('«cantidad» tiene que ser 1 o más.');
  const blancos = vBlancos === undefined || vBlancos === null ? 1 : entero(vBlancos, 'blancos');
  if (blancos < 1) throw new ErrorHerramienta('«blancos» tiene que ser 1 o más.');
  const aVarios = cono ? ': van en cono (centro); el motor da a cada uno la parte de los que le llegan, resolver_ataque con cada uno' : blancos > 1 ? `, entre ${blancos} blancos: resolver_ataque con cada uno` : '';
  // «Gana una más con cada nivel que adquiera en el árbol» (Kamizuru; Ivan, 17-12-2026).
  const porNivel = maximoPorNivel(t.tecnica.texto, niveles);
  if (porNivel && cantidad > porNivel.maximo) {
    throw new ErrorHerramienta(`Como mucho ${porNivel.maximo} a la vez: gana una unidad más con cada nivel del árbol, hasta ${porNivel.tope}.`);
  }
  const unidad = unidadDe(t.datos.coste.texto, uso.efectos, t.tecnica.id);
  // Lo que manda no puede ir a más blancos que unidades.
  const repartir = () => {
    if (blancos > cantidad) throw new ErrorHerramienta(`Manda ${cantidad}: no pueden ir a ${blancos} blancos.`);
    if (cono) uso.proyectiles = cantidad;
    else if (blancos > 1) uso.efectos = repartirDaño(uso.efectos, blancos);
  };
  if (unidad) {
    if (maximo !== null && cantidad > maximo) throw new ErrorHerramienta(`Como mucho ${maximo} a la vez (su ficha).`);
    // Iryo Kage Bushin: cada clon es un golpe (Ivan, 22-12-2026).
    const topeClones = unidad === 'clon' ? MAXIMO_DE_LA_TECNICA[t.tecnica.id] : undefined;
    if (topeClones) {
      if (cantidad > topeClones) throw new ErrorHerramienta(`Como mucho ${topeClones} a la vez (texto de la técnica).`);
      uso.chakra += costePorUnidad(t.datos.coste.texto) * cantidad;
      uso.golpes = cantidad;
      return `${cantidad} × clon: resolver_ataque una vez por cada uno que ataque`;
    }
    uso.efectos = porUnidades(uso.efectos, unidad, cantidad);
    uso.chakra += costePorUnidad(t.datos.coste.texto) * cantidad;
    if (unidad === 'senbon') repartir();
    else if (blancos > 1) {
      if (blancos > cantidad) throw new ErrorHerramienta(`Manda ${cantidad}: no pueden ir a ${blancos} blancos.`);
      uso.efectos = repartirDaño(uso.efectos, blancos);
    }
    return cantidad > 1 ? `${cantidad} × ${unidad}${unidad === 'senbon' || !cono ? aVarios : blancos > 1 ? `, entre ${blancos} blancos: resolver_ataque con cada uno` : ''}` : null;
  }
  // Cobran cada una: abejas explosivas, esferas, globos, soles, columnas, series… (Ivan, 14-12-2026).
  const cada = costePorUnidad(t.datos.coste.texto);
  if (cada) {
    const nombre = nombreDeUnidad(t.datos.coste.texto)!;
    const suyo = maximoDeLaTecnica(t.tecnica.id, uso.nivel);
    const tope = suyo ? suyo + extraPorUso(uso.efectos) : undefined;
    if (tope && cantidad > tope) throw new ErrorHerramienta(`Como mucho ${tope} a la vez (texto de la técnica).`);
    uso.chakra += cada * cantidad;
    if (esRepartido(t.efecto)) {
      repartir();
      return cantidad > 1 ? `${cantidad} × ${nombre}; el daño de la ficha es el total${aVarios}` : null;
    }
    // Redes, haces, soles, flechas, series…: cada una es un golpe aparte (Ivan, 17-12-2026).
    if (uso.efectos.some((x) => x.valor !== null && /^de da(ñ|n)o\b/i.test(x.tipo))) {
      if (blancos > cantidad) throw new ErrorHerramienta(`Manda ${cantidad}: no pueden ir a ${blancos} blancos.`);
      uso.golpes = cantidad;
      if (creaSeres(t.tecnica.id)) return `${cantidad} a la vez`;
      if (t.tecnica.id === DOKU_HEIKI) return `${cantidad} arma${cantidad > 1 ? 's' : ''} de veneno: se usan después con «objetos»`;
      return cantidad > 1
        ? `${cantidad} × ${nombre}: el efecto es el de cada una; ${cono ? 'si son proyectiles van en cono (centro) y solo cuentan las que le llegan a cada uno; ' : ''}resolver_ataque ${cantidad} veces, una por cada una, ${blancos > 1 ? `repartidas entre ${blancos} blancos` : 'al mismo objetivo o a varios'}, con su propia defensa. Las mejoras de Daño van solo en el primer golpe que resuelvas: si el jugador dice cuál las lleva, resuelve ese primero; si no, eliges tú`
        : null;
    }
    if (blancos > 1) throw new ErrorHerramienta(`La ficha de «${t.tecnica.nombre}» no dice que su efecto se reparta: no lleva «blancos».`);
    return cantidad > 1 ? `${cantidad} × ${nombre}: cobradas; la ficha no dice que el efecto se multiplique` : null;
  }
  // Sen'Eijashu: el coste es fijo y manda de 3 a 5 serpientes, cada una un golpe (Ivan, 22-12-2026).
  const varias = VARIAS_A_LA_VEZ[t.tecnica.id];
  if (varias) {
    const n = variasDe(t.tecnica.id, v)!;
    if (n < varias.minimo || n > varias.maximo) throw new ErrorHerramienta(`«cantidad»: de ${varias.minimo} a ${varias.maximo} (texto de la técnica).`);
    uso.golpes = n;
    return `${n} × ${varias.nombre}: el efecto es el de cada una; resolver_ataque ${n} veces, una por cada una, al mismo objetivo o a varios, con su propia defensa`;
  }
  const entre = Math.max(cantidad, blancos);
  if (entre === 1) return null;
  if (esRepartido(t.efecto)) {
    if (cono && proyectilesFijos(t.tecnica.id, uso.efectos) > 1) return 'van en cono (centro); el motor da a cada uno la parte de los que le llegan: resolver_ataque con cada uno';
    uso.efectos = repartirDaño(uso.efectos, entre);
    return `daño repartido entre ${entre} blancos: resolver_ataque con cada uno`;
  }
  throw new ErrorHerramienta(`«${t.tecnica.nombre}» no se manda por unidades ni reparte su daño: no lleva «cantidad».`);
}

/**
 * Técnica con varias formas en su línea de Efecto (patrón 6 de pasivas.ts):
 * el narrador dice cuál usa en «variante» y el motor toma solo esa. Lo mismo con
 * el rasgo «Arrojadiza (Hachi Senbon)»: solo cuenta en esa forma.
 */
export function conVariante(t0: TecnicaParaUso, v: unknown, especialidades: string[] = [], fundido = false): TecnicaParaUso {
  // Fundidos en Sōtōrō, el Tsūga es siempre un Gatsūga con el coste del Tsūga (ninken.ts del motor).
  if (fundido && t0.tecnica.id === 'INUZ003R') {
    const g = conVariante(t0, 'Gatsūga', especialidades);
    return { ...g, datos: { ...g.datos, coste: t0.datos.coste } };
  }
  // Garōga Kaidō y Sōretsu: un Gatsūga con más participantes; cada uno paga lo suyo.
  const son = t0.tecnica.id === 'INUZ003R' && typeof v === 'string' ? participantesDe(v) : 0;
  if (son > 2) {
    const g = conVariante(t0, 'Gatsūga', especialidades);
    const { activacion, porTurno } = t0.datos.coste;
    return { ...g, datos: { ...g.datos, coste: { ...g.datos.coste, activacion: activacion === null ? null : activacion * son, porTurno: porTurno === null ? null : porTurno * son } }, variante: gatsugaDe(son) };
  }
  // Kōsatsu No Hime: el Insecto Explorador, dentro del cuerpo (explorador.ts del motor).
  if (typeof v === 'string' && normalizar(v) === normalizar(DENTRO)) {
    if (formasDeExplorador(t0.tecnica.id, especialidades).length) return { ...t0, efecto: '', mejorasRama: [], variante: DENTRO };
    if (t0.tecnica.id === 'ABUR003R') throw new ErrorHerramienta('Llevar el Insecto Explorador dentro del cuerpo es de Kōsatsu No Hime (ABUR301E), y no la tiene.');
  }
  // La vasija de los Aburame: qué raza sale (vasija.ts del motor).
  if (t0.tecnica.id === 'ABUR302E') {
    const posibles = [...formasDeVasija(t0.tecnica.id, [t0.tecnica.id]), 'Normales'];
    const cual = posibles.find((x) => typeof v === 'string' && normalizar(x) === normalizar(v));
    if (!cual) throw new ErrorHerramienta(`Di en «variante» qué insectos salen de la vasija: ${posibles.join(', ')}.`);
    return { ...t0, variante: cual };
  }
  // El Haisekishō de los Sarutobi, con las formas que le dan sus especialidades (ceniza.ts del motor).
  const formas = formasDeCeniza(t0.tecnica.id, especialidades);
  const forma = formas.length && typeof v === 'string' && v.trim() ? formas.find((x) => normalizar(x) === normalizar(v)) : formas[0];
  if (formas.length && !forma) throw new ErrorHerramienta(`«${t0.tecnica.nombre}» puede ir como: ${formas.join(', ')}.`);
  if (forma && forma !== formas[0]) {
    const viento = forma === FUJIN ? { datos: { ...t0.datos, naturaleza: 'Fuuton' }, elemento: 'Fuuton' } : {};
    return { ...t0, ...viento, tecnica: { ...t0.tecnica, nombre: forma }, efecto: efectoDeCeniza(t0.efecto, forma), variante: forma };
  }
  // El Kaihō Suishō, como chorro o como gran ola (ola.ts del motor).
  const olas = formasDeOla(t0.tecnica.id);
  if (olas.length && typeof v === 'string' && v.trim()) {
    const cual = olas.find((x) => normalizar(x) === normalizar(v));
    if (!cual) throw new ErrorHerramienta(`«${t0.tecnica.nombre}» puede ir como: ${olas.join(', ')}.`);
    return cual === CHORRO ? t0 : { ...t0, tecnica: { ...t0.tecnica, nombre: `${t0.tecnica.nombre} (${cual.toLowerCase()})` }, variante: cual };
  }
  // El Doryūheki con Kōzō Sōzō, también hacia abajo (huecos.ts del motor).
  const huecos = formasDeHueco(t0.tecnica.id, especialidades);
  if (huecos.length && typeof v === 'string' && v.trim()) {
    const cual = huecos.find((x) => normalizar(x) === normalizar(v));
    if (!cual) throw new ErrorHerramienta(`«${t0.tecnica.nombre}» puede ir como: ${huecos.join(', ')}.`);
    return cual === huecos[0] ? t0 : { ...t0, tecnica: { ...t0.tecnica, nombre: `${t0.tecnica.nombre} (${cual.toLowerCase()})` }, variante: cual };
  }
  // El Shikyaku con Kirisaku No Inuzuka: activo como siempre, o solo cambiar de postura, sin Chakra (ninken.ts del motor).
  const posturas = formasDeShikyaku(t0.tecnica.id, especialidades);
  if (posturas.length && typeof v === 'string' && v.trim()) {
    const cual = posturas.find((x) => normalizar(x) === normalizar(v));
    if (!cual) throw new ErrorHerramienta(`«${t0.tecnica.nombre}» puede ir como: ${posturas.join(', ')}.`);
    if (cual === posturas[0]) return t0;
    const humana = cual === POSTURA_HUMANA;
    return { ...t0, tecnica: { ...t0.tecnica, nombre: cual }, datos: { ...t0.datos, coste: { ...t0.datos.coste, activacion: 0, porTurno: humana ? null : 0 } }, ...(humana ? { mejorasRama: [] } : {}), variante: cual };
  }
  // El Bubun Baika con Bubun Sōsa: una extremidad, dos o para moverse (bubun.ts del motor).
  const extremidades = formasDeBubun(t0.tecnica.id, especialidades);
  if (extremidades.length && typeof v === 'string' && v.trim()) {
    const cual = extremidades.find((x) => normalizar(x) === normalizar(v));
    if (!cual) throw new ErrorHerramienta(`«${t0.tecnica.nombre}» puede ir como: ${extremidades.join(', ')}.`);
    return cual === UNA_EXTREMIDAD ? t0 : { ...t0, variante: cual };
  }
  // Kansetsu Dageki y Kouseitani Soeki: a qué extremidad (manos.ts del motor).
  const partes = formasDeExtremidad(t0.tecnica.id);
  if (partes.length && typeof v === 'string' && v.trim()) {
    const cual = partes.find((x) => normalizar(x) === normalizar(v));
    if (!cual) throw new ErrorHerramienta(`«${t0.tecnica.nombre}» puede ir a: ${partes.join(', ')}.`);
    return { ...t0, variante: cual };
  }
  // Suiryū No Haha: en cuántos dragones divide el Suiryūdan (dragones.ts del motor).
  if (t0.tecnica.id === SUIRYUDAN && typeof v === 'string' && v.trim()) {
    const cuantos = leerDragones(v);
    if (!cuantos) throw new ErrorHerramienta('Di cuántos dragones: «1 mediano y 2 pequeños», «3 pequeños»…');
    return cuantos.medianos + cuantos.pequeños ? { ...t0, variante: v.trim() } : t0;
  }
  const rasgo = t0.datos.arrojadiza;
  const proyectil = rasgo === true || (!!rasgo && typeof v === 'string' && normalizar(v) === normalizar(rasgo));
  const t = proyectil ? { ...t0, proyectil } : t0;
  // Kioku (SHII103E): la variante es la técnica que hace olvidar.
  if (t.tecnica.id === KIOKU) {
    if (typeof v !== 'string' || !/^[a-z]{4}\d{3}[a-z]$/i.test(v.trim())) throw new ErrorHerramienta(`«${t.tecnica.nombre}» hace olvidar una técnica: pasa su ID en «variante».`);
    return { ...t, variante: v.trim().toUpperCase() };
  }
  const variantes = variantesDe(t.efecto);
  if (!variantes.length) return t;
  if (typeof v !== 'string' || !v.trim()) throw new ErrorHerramienta(`«${t.tecnica.nombre}» tiene variantes: ${variantes.join(', ')}. Pasa la que usa en «variante».`);
  const efecto = efectoDeVariante(t.efecto, v);
  if (typeof efecto !== 'string') throw new ErrorHerramienta(efecto.motivo);
  // Las mejoras que dan a elegir lo mismo («Reducción de Fuerza o Destreza») siguen la misma elección.
  const mejorasRama = t.mejorasRama.map((m) => {
    const e = efectoDeVariante(m.efecto, v);
    return typeof e === 'string' ? { ...m, efecto: e } : m;
  });
  // Chouju Giga: unos animales cobran cada uno y otros, por turno (lecturas-npc.ts del motor).
  const costeForma = costeFormaNPC(t.tecnica.id, v);
  if (costeForma) return { ...t, datos: { ...t.datos, coste: leerCosteTecnica(costeForma) }, efecto, mejorasRama, variante: v };
  // Cada variante con su coste («60 / 75 / 95 / 115 de Chakra (Jigokuzuki) · 120 de Chakra (Busō Kaijo)»).
  const coste = costeDeVariante(t.datos.coste.texto, variantes, v);
  // Una variante con coste propio no hereda el mantenimiento de otra (Kuroyuketsu, SPMU302E).
  const porTurno = porTurnoDeVariante(t.datos.coste.texto, v, t.datos.coste.porTurno);
  const datos = coste === null && porTurno === t.datos.coste.porTurno ? t.datos : { ...t.datos, coste: { ...t.datos.coste, ...(coste === null ? {} : { activacion: coste }), porTurno } };
  // Mecanismo Elemental: el cañón es del elemento con el que se carga.
  const elemento = t.tecnica.id === 'HIGA102E' ? { elemento: ['Katon', 'Suiton', 'Fuuton', 'Doton'].find((x) => normalizar(x) === normalizar(v)) ?? t.elemento } : {};
  return { ...t, ...elemento, datos, efecto, mejorasRama, variante: v };
}

/** Nombres de objetos que usa la técnica («objetos»). */
function nombresDeObjetos(v: unknown): string[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v) || v.some((x) => typeof x !== 'string')) throw new ErrorHerramienta('«objetos» debe ser una lista de nombres de objetos.md');
  return (v as string[]).map((x) => x.trim()).filter(Boolean);
}

/**
 * Armas y herramientas de una ofensiva (decisión de Ivan, 14-12-2026): las busca
 * en objetos.md, el motor (armas.ts) comprueba los límites por Valor de Tamaño y
 * calcula sus efectos. Con `inventario` comprueba que el PJ las lleva y devuelve
 * el inventario con la munición gastada.
 */
/** Los kits de trampas del PJ que aún no han gastado su golpe desde el cuerpo (Ivan, 1-1-2027). */
export async function kitsPorUsar(ctx: ContextoHerramientas): Promise<number> {
  const datos = (ficha(ctx).datos as Record<string, unknown> | null) ?? {};
  const { inventario } = await inventarioDe(datos.inventario, ctx.rutaDocs!);
  const lleva = inventario.herramientas.filter((o) => o.nombre === KIT_DE_TRAMPAS).length;
  return Math.max(0, lleva - Number(datos.kitsUsados ?? 0));
}
/** Ya lanzado desde el cuerpo: ese kit no vuelve a sumar Sigilo. */
async function gastarKit(ctx: ContextoHerramientas, p: Participante): Promise<void> {
  if (p.esPJ) {
    const f = ficha(ctx);
    const datos = { ...((f.datos as Record<string, unknown>) ?? {}) };
    datos.kitsUsados = Number(datos.kitsUsados ?? 0) + 1;
    await ctx.sesion.actualizarFicha(ctx.partida.id, { datos });
    f.datos = datos as typeof f.datos;
    if (await kitsPorUsar(ctx)) return;
  }
  p.kitSinSigilo = true;
}

async function armasDeUso(
  rutaDocs: string,
  nombres: string[],
  tecnica: string,
  atr: Atr,
  nivel: number,
  conMejoras: boolean,
  inventario: Inventario | null,
  especialidades: readonly string[],
  /** Armas de veneno de Doku Heiki No Sakusei: se usan antes que las suyas y no gastan inventario. */
  forja = 0,
  /** El sello explosivo no estalla al llegar: el arma se queda clavada con él (Ivan, 22-12-2026). */
  selloClavado = false,
  /** Quién las usa: sus armas creadas, su clan y la ventaja de su Chakura Tō (Ivan, 25-12-2026). */
  de: { nombre: string; p?: Participante | null; turno?: number; ventaja?: string; ryuha?: string; /** Desde el Kit de Trampas que lleva en el cuerpo. */ mecanismo?: true; /** Ōgata No Kiryū. */ canalizable?: boolean; /** Mejoras de Uso De Herramientas. */ extra?: number },
): Promise<LoAtado & { /** Lo que se rompe al usarlo así (el arco con el que golpea). */ rompe?: { nombre: string; que: string }[]; /** Gasta el golpe de su Kit de Trampas. */ mecanismo?: true; objetos: ArmaEnMano[]; deArmas: DeArmas; /** Lo que cuesta la ventaja de la Chakura Tō. */ chakra: number; creadas: ArmaCreada[]; lleva?: (nombre: string) => number; /** Cada arma con lo que lleva atado: atarlo cuesta acciones. */ conAtado: string[]; efectos: EfectoCalculado[]; modo?: ModoArma; clava?: boolean; explosivo?: boolean; forjadas?: number; /** Armas que arroja a la vez. */ lanzadas?: string[]; nivelExtra: number; notas: string[]; inventario: Inventario | null; gasto: string[] }> {
  const catalogo = await catalogoDeUso(rutaDocs);
  const portador = { clan: clanDe(de.nombre), especialidades };
  const buscar = (n: string) => buscarArma(catalogo, n, portador);
  const creadas: ArmaCreada[] = [];
  const objetos = nombres.map((n): ArmaEnMano & ArmaDeUso => {
    const creada = de.p ? armaCreada(de.p, n, de.turno ?? 0, { buscar, ...(inventario ? { lleva: (x: string) => { const o = buscar(x); return !!o && !!enInventario(inventario, o); } } : {}) }) : null;
    if (creada && 'motivo' in creada) throw new ErrorHerramienta(creada.motivo);
    if (creada) {
      creadas.push(creada);
      return { ...creada.objeto, creada: true, ...(creada.cuerpo ? { cuerpo: true } : {}) } as ArmaEnMano & ArmaDeUso;
    }
    const o = buscar(n);
    if (!o) throw new ErrorHerramienta(`«${n}» no está en objetos.md.`);
    const suya = inventario ? enInventario(inventario, o) : null;
    // La que lleva es una Chakura Tō aunque la nombre a secas.
    return suya && esChakuraTo(suya) && !o.chakura ? { ...o, nombre: suya, chakura: true } : { ...o, ...(suya && suya !== o.nombre ? { gasta: suya } : {}) };
  });
  const demasiadas = motivoCantidadCreada(creadas) ?? (de.p ? motivoEnjambres(de.p, creadas.filter((x) => x.de === KIKAICHU).length) ?? moldear(de.p, creadas, true) : null);
  if (demasiadas) throw new ErrorHerramienta(demasiadas);
  const deInventario = (nombre: string) => { const o = objetos.find((x) => x.nombre === nombre); return o?.gasta ?? nombre; };
  // Lo que se le haya roto en este combate (Kunai Granada, el arco): usa antes las enteras.
  const rotas = rotasAlUsar(de.p, objetos.map((o) => o.nombre), inventario ? (n) => cuantasLleva(inventario, deInventario(n)) : undefined);
  for (const [i, roto] of rotas.entries()) if (roto) objetos[i] = { ...objetos[i]!, roto };
  const uso = usoDeArmas(tecnica, objetos, atr, nivel, conMejoras, especialidades, selloClavado, { sarutobi: portador.clan === 'sarutobi', ...(de.canalizable ? { canalizable: true } : {}), ...(de.extra ? { extra: de.extra } : {}), ...(de.ryuha || de.ventaja ? { efecto: de.ryuha || de.ventaja } : {}), ...(Object.keys(de.p?.ocultoDe ?? {}).length ? { oculto: true } : {}) });
  if ('motivo' in uso) throw new ErrorHerramienta(uso.motivo);
  const sinKit = de.mecanismo ? (motivoMecanismo(de.p, tecnica) ?? (!de.p ? 'El golpe desde el Kit de Trampas es para un combate.' : de.p.esPJ && inventario && !unidadesDe(inventario, KIT_DE_TRAMPAS) ? `El PJ no lleva ${KIT_DE_TRAMPAS}.` : null)) : null;
  if (sinKit) throw new ErrorHerramienta(sinKit);
  if (de.mecanismo) uso.sigilo = (uso.sigilo ?? 0) + sigiloDelMecanismo(de.p!);
  const ventaja = de.ventaja ? ventajaDeChakuraTo(de.ventaja, objetos, uso.efectos, atr, uso.modo, !!de.p?.mantenidas.some((m) => m.id === 'SNJU001R')) : null;
  if (ventaja && 'motivo' in ventaja) throw new ErrorHerramienta(ventaja.motivo);
  if (ventaja) {
    uso.efectos = sumarEfectos([uso.efectos, ventaja.efectos]);
    uso.notas.push(ventaja.nota);
  }
  // Kōri No Kyōka (YUKI203E): la escarcha también va en cada golpe con una Chakura Tō.
  if (especialidades.includes('YUKI203E') && objetos.some((o) => o.chakura)) uso.efectos = [...uso.efectos, { valor: 1, tipo: 'de Reducción de Velocidad' }];
  let inv = inventario;
  const deForja = objetos.filter((o) => ES_FORJABLE.test(o.nombre)).slice(0, forja);
  const propios = objetos.filter((o) => !deForja.includes(o) && !o.creada);
  const nombresCreadas = new Set(objetos.filter((o) => o.creada).map((o) => o.nombre));
  uso.gasto = uso.gasto.filter((g) => !nombresCreadas.has(g.nombre));
  const libres = new Map<string, number>();
  for (const o of deForja) libres.set(o.nombre, (libres.get(o.nombre) ?? 0) + 1);
  if (inv) {
    const cuenta = new Map<string, number>();
    for (const o of propios) cuenta.set(deInventario(o.nombre), (cuenta.get(deInventario(o.nombre)) ?? 0) + 1);
    // De un par salen dos espadas y unas cadenas.
    for (const o of propios.filter((x) => parDe(x.nombre))) cuenta.set(deInventario(o.nombre), paresQuePide(propios.filter((x) => deInventario(x.nombre) === deInventario(o.nombre)).map((x) => x.nombre)));
    for (const [nombre, c] of cuenta) {
      const tiene = unidadesDe(inv, nombre);
      if (tiene < c) throw new ErrorHerramienta(tiene ? `Solo le ${tiene === 1 ? 'queda 1' : `quedan ${tiene}`} de ${nombre}.` : `El PJ no lleva ${nombre}.`);
    }
    try {
      for (const g of uso.gasto) {
        const n = g.cantidad - (libres.get(g.nombre) ?? 0);
        if (n > 0) inv = gastarUnidades(inv, deInventario(g.nombre), n);
      }
    } catch (error) {
      throw new ErrorHerramienta(error instanceof Error ? error.message : 'Munición no válida');
    }
  }
  // Lo que va atado (hilo, sello, humo) se queda con su arma: una herramienta por arma, en el orden en que se dicen.
  const armas = objetos.filter((o) => o.categoria !== 'herramientas').map((o) => o.nombre);
  const conAtado = armas.length ? repartirAtado(armas, objetos.filter((o) => o.categoria === 'herramientas').map((o) => o.nombre)) : [];
  const lanzadas = uso.modo === 'arrojadiza' ? conAtado : [];
  const armasDe = [...new Set(creadas.map((x) => x.de))];
  const deArmas: DeArmas = {
    ...(armas.length ? { armas } : {}),
    ...(armasDe.length ? { armasDe } : {}),
    ...(uso.alcance ? { alcanceArma: uso.alcance } : {}),
    ...(uso.canalizada ? { canalizada: true } : {}),
    // Lo que dicen sus tablas: Tōmei Sōbi y las Senbons Diminutas van ocultas; el Boomerang y el Senbon suman Sigilo.
    ...(de.mecanismo ? { sigilosa: 'Desde el Kit de Trampas que lleva en el cuerpo' } : uso.sigilosa ? { sigilosa: uso.sigilosa } : {}),
    ...(uso.sigilo ? { sigiloDeMas: uso.sigilo } : {}),
    ...(uso.limpio ? { limpio: uso.limpio } : {}),
    ...(uso.tamanos ? { tamanos: uso.tamanos } : {}),
    ...(uso.dañoSello ? { dañoSello: uso.dañoSello } : {}),
    ...(ventaja?.contraNinjutsu ? { contraNinjutsu: true } : {}),
    ...(tecnica === RYUHA_NO_CHUKEI && armas.length ? { centroUsuario: true } : {}),
  };
  return { objetos, deArmas, creadas, ...(de.mecanismo ? { mecanismo: true as const } : {}), ...(uso.rompe ? { rompe: uso.rompe } : {}), chakra: ventaja ? COSTE_CHAKURA_TO : 0, ...(inventario ? { lleva: (n: string) => cuantasLleva(inventario, deInventario(n)) } : {}), efectos: uso.efectos, conAtado, ...loAtado(uso), ...(lanzadas.length ? { lanzadas } : {}), ...(uso.modo ? { modo: uso.modo } : {}), ...(uso.clava ? { clava: true } : {}), ...(uso.explosivo ? { explosivo: true } : {}), ...(deForja.length ? { forjadas: deForja.length } : {}), nivelExtra: uso.nivelExtra, notas: uso.notas, inventario: inv, gasto: uso.gasto.flatMap((g) => {
    const n = g.cantidad - (libres.get(g.nombre) ?? 0);
    return n > 0 ? [`${n} ${g.nombre}`] : [];
  }) };
}

/** Ōgata No Kiryū (BUKI103E): un ninjutsu que puede ir por un arma grande. El que ya habla de armas las usa a su manera. */
export const seCanaliza = (t: TecnicaParaUso): boolean =>
  chocaComoNinjutsu({ id: t.tecnica.id, naturaleza: t.datos.naturaleza, ...(t.elemento ? { elemento: t.elemento } : {}) }) && !/\b(armas?|espadas?|katanas?)\b/i.test(t.tecnica.texto);
/** Lo que cambia de sus armas la técnica con la que las usa. */
const deLaTecnica = (t: TecnicaParaUso, efectos: TecnicaLanzada['efectos']) => ({
  canalizable: seCanaliza(t),
  extra: cosasDeMas(efectos),
});

type ArmasDeUso = Awaited<ReturnType<typeof armasDeUso>>;

/** Las armas cuando las usa: las que son parte del cuerpo y la pequeña oculta de Tōmei Sōbi no se desarman. */
const modoQueSeSuelta = (p: Participante, a: ArmasDeUso) => (seSueltan(a.objetos.filter((o) => o.categoria !== 'herramientas').map((o) => ({ ...(o.cuerpo ? { cuerpo: true } : {}), peso: o.tamano })), p.especialidades) ? a.modo : undefined);
/** Desarme, una vez por arma y turno, manos y munición de los NPC (motor, armas-turno.ts). */
function comprobarArmas(c: Combate | null, p: Participante | null | undefined, gasta: Participante | null | undefined, tecnica: string, reaccion: boolean, a: ArmasDeUso): void {
  if (!c || !p) return;
  const mal =
    (a.sellos && !p.pos ? 'Para colocar un sello explosivo hace falta el escenario: ponlo antes con «escenario».' : null) ??
    motivoKageShuriken(c, p, tecnica, a.objetos.map((o) => o.nombre)) ??
    motivoDesarmado(p, modoQueSeSuelta(p, a), gasta ?? p) ??
    motivoArmas(p, { tecnica, modo: a.modo, objetos: a.objetos, reaccion, ...(a.lleva ? { lleva: a.lleva } : {}) });
  if (mal) throw new ErrorHerramienta(mal);
}
/** Kage Shuriken y la ventaja de una Chakura Tō piden armas. */
function sinArmas(tecnica: string, ventaja?: string): void {
  if (tecnica === KAGE_SHURIKEN) throw new ErrorHerramienta('Kage Shuriken repite el lanzamiento anterior: di en «objetos» las mismas armas.');
  if (ventaja) throw new ErrorHerramienta('La ventaja de la Chakura Tō va con un arma: dila en «objetos».');
}
/** Ya lanzada: lo que gasta y lo que queda apuntado. */
function usarLasArmas(c: Combate, p: Participante, gasta: Participante, tecnica: string, reaccion: boolean, a: ArmasDeUso, coste: number, segundo: ReturnType<typeof segundoLanzamiento>): string[] {
  const vuelve = volverAEmpunar(p, modoQueSeSuelta(p, a), gasta);
  moldear(p, a.creadas);
  usarArmas(p, { tecnica, modo: a.modo, objetos: a.objetos, reaccion, ...(a.lleva ? { lleva: a.lleva } : {}) });
  if (p.ultima) apuntarLanzamiento(c, p, p.ultima, a.objetos, coste);
  if (segundo?.hacia && p.ultima) apuntar(p, p.ultima, segundo.hacia);
  const roto = romper(p, a.rompe);
  return [vuelve, roto].flatMap((x) => x ?? []);
}

export async function guardarInventario(ctx: ContextoHerramientas, f: ReturnType<typeof ficha>, inv: Inventario): Promise<void> {
  const { equipo } = await inventarioDe((f.datos as Record<string, unknown> | null)?.inventario, ctx.rutaDocs!);
  const lista: unknown[] = [...equipo, ...(Object.keys(inv) as (keyof Inventario)[]).flatMap((categoria) => inv[categoria].map((o) => ({ ...o, categoria })))];
  const datos = { ...((f.datos as Record<string, unknown>) ?? {}), inventario: lista };
  await ctx.sesion.actualizarFicha(ctx.partida.id, { datos });
  f.datos = datos as typeof f.datos;
}

/** Especialidades que el narrador declara en este uso («con»: «TAIJ103E», «RAIT102E:3»). */
function declaradas(v: unknown): string[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v) || v.some((x) => typeof x !== 'string')) throw new ErrorHerramienta('«con» debe ser una lista de IDs de especialidad');
  return (v as string[]).map((x) => x.trim()).filter(Boolean);
}

const DESCRIPCION_OBJETOS =
  'Armas y herramientas de objetos.md que usa en esta ofensiva, una vez por unidad («Kunai», «Kunai», «Sello explosivo»): con Ataque Empuñado (BUKI001R), Ataque Arrojadizo (BUKI002R) o Uso De Herramientas (BUKI003R). El motor comprueba si el arma se empuña o se arroja (su «Uso» en objetos.md: un kunai, las dos; un shuriken, solo arrojado) y el Valor de Tamaño, suma el daño por tamaño y los efectos del objeto y gasta la munición (las empuñadas no se gastan; del Arco y Flechas, una flecha por cada vez que lo nombres). Hilo metálico, sello explosivo o bomba de humo van atados a las armas, uno por arma en el orden en que los dices: atar cada uno cuesta 1 acción más, salvo si ya lo dejó preparado (herramienta «atar») o tiene Kōgu No Ketsugō. El hilo da +1 nivel para esquivarla. Un sello explosivo solo se lanza unido a un arma; suelto se coloca: BUKI003R con «Sello explosivo» y, en «centro», dónde, a 2 m o menos (sin él, a sus pies); se detona desde el turno siguiente con «herramienta». Lo que se clava sin dar a nadie se usa luego con la herramienta «herramienta». Uso De Herramientas: una herramienta por uso, y una cosa más por cada mejora «Herramienta o arma extra». Ōgata No Kiryū (BUKI103E): un ninjutsu con un arma grande en «objetos» sale como un golpe con ella. Cada arma empuñada ataca una vez por turno; solo se arrojan las arrojadizas y las flechas. Las que saca de una técnica activa, por su nombre y el del arma: «Suiki Sōsei: Katana». Una Chakura Tō: «Chakura Tō: Katana» (un NPC, solo si su ficha dice que la lleva).';

const DESCRIPCION_CON =
  'Especialidades que declara en este uso y que tiene: con Golpe Rápido, Rensoku Dageki (TAIJ103E, justo después de otro Golpe Rápido, fuera del entablado: no gasta acción), Kensei No Mōi (TAIJ102E, es una finta: sin daño, y su acción siguiente es sigilosa) y Uke Nagashi (TAIJ101E, en el entablado, con el Bloqueo o la Esquiva ya activados: para la ofensiva y contraataca); con Golpe Fuerte, Zutsū Uchi (TAIJ201E, a la cabeza: Mareo) e Ichi-Ni (TAIJ202E, en el entablado, tras un Golpe Rápido que ha dado: sigiloso, sin gastar acción y se resuelve con resolver_ataque); con Agarre, Sekkō Inyō (TAIJ301E, un sello en vez de la ventaja), Kaiten (HYUG201E, una vez por combate), Raikyū con el número de esferas («RAIT102E:3»), Suijin No Mizuumi (SUIT101E, el Suikōsen hace un lago), Enkei Keisei (DOTO101E, el Doryūheki sale como cúpula alrededor del usuario), Tsuchi No Oka (DOTO202E, el Ganchūrō levanta una colina sin daño debajo del usuario; en_montana dice dónde queda él y los suyos), Aramijutsu (FUUT301E, el Empuje por Ráfaga lanza al rival hacia arriba: cae y recibe 1 de Daño por metro), Kaen Suishin (KATO203E, el Enshōka mientras cae: sus metros de alcance de más se restan de la caída), Sekai No Ishi (YIN101E, el Sōtaishiki sale como ilusión a distancia), Meisō No Toriko (YIN103E, el Sōtaishiki con Control Mental), Sasayaki No Mure (YIN201E, el Genmongan como ilusión), Yūkei No Jutsu (YIN302E, con cualquier genjutsu: su siguiente ataque a quien caiga es sigiloso), Yūgen No Kiri (KODO101E, el Dokugiri Kotaro alucinógeno), Mimesis (TERU302E, con un ninjutsu Suiton por la boca y 3 fuentes de agua dentro del cuerpo, que gasta todas al terminar: si con el empuje llega a 30 de Lesión, amputa para siempre; «TERU302E:pierna» para una pierna; si no, un brazo), Dominio De La Forma Del Agua (TERU003R, un Terumi con su rama 3 lanza por la boca un ninjutsu Suiton, o Katon y Doton si tiene Naizai Rensei: suma Lesión por 5 de Chakra; «TERU003R:3» gasta además 3 fuentes de dentro para cubrir el agua que pida; el Suikōsen, el Enshōka y el Gōka Dan ya lo llevan solos), Naizai Rensei (TERU301E, con cualquier ninjutsu elemental y cuántas de sus fuentes de dentro gasta, «TERU301E:3»: más Daño por cada una y cubren el agua que pida el jutsu), Hoshi Kai (RESI303E, con Resistencia Ilusoria: +10 a su próxima tirada; con aliados, los saca a ellos si los toca). Con una Chakura Tō en «objetos», la ventaja que elige por 20 de Chakra: «Chakura Tō:Sangrado» (o el efecto que sume), «Chakura Tō:anular» o «Chakura Tō:ninjutsu» (para chocar contra ninjutsu). Ryūha No Chūkei, qué efecto del arma aplica: «Ryūha:Lesión». Solo en combate.';

function texto(v: unknown, nombre: string): string {
  if (typeof v !== 'string' || !v.trim()) throw new ErrorHerramienta(`Falta «${nombre}»`);
  return v.trim();
}

function enteros(v: unknown, nombre: string): number[] {
  if (!Array.isArray(v) || v.some((x) => typeof x !== 'number' || !Number.isInteger(x))) {
    throw new ErrorHerramienta(`«${nombre}» debe ser una lista de números enteros`);
  }
  return v as number[];
}

function entero(v: unknown, nombre: string): number {
  if (typeof v !== 'number' || !Number.isInteger(v)) throw new ErrorHerramienta(`«${nombre}» debe ser un número entero`);
  return v;
}

export function ficha(ctx: ContextoHerramientas) {
  if (!ctx.partida.ficha) throw new ErrorHerramienta('El jugador todavía no tiene personaje');
  return ctx.partida.ficha as NonNullable<PartidaCargada['ficha']> & { rango: RangoShinobi; exp: number; ryos: number; pendientes?: unknown };
}

const esquema = (props: Record<string, object>, requeridos = Object.keys(props)) => ({
  type: 'object' as const,
  properties: props,
  required: requeridos,
  additionalProperties: false,
});

function fechaMundo(p: PartidaCargada): string {
  const estaciones: Record<string, string> = { PRIMAVERA: 'primavera', VERANO: 'verano', OTONO: 'otoño', INVIERNO: 'invierno' };
  return `día ${p.diaMundo} de ${estaciones[p.estacionMundo] ?? p.estacionMundo}, año ${p.anioMundo}`;
}

/** El punto de «centro», si lo hay: donde cree que está alguien o «x, y». */
function sitioPedido(c: Combate, p: Participante, e: unknown): Punto | undefined {
  const centro = (e as { centro?: unknown } | undefined)?.centro;
  if (typeof centro !== 'string') return undefined;
  const { persona, punto } = puntoPedido(c, centro);
  return persona ? dondeLoCree(p, persona) : punto;
}

const AVISO_SIN_COMBATE =
  'No hay combate. Si esta técnica va contra un personaje (ataque, control, ilusión, inmovilizar), no la resuelvas tú ni con tirar_dado: lo decide el motor con las estadísticas. Di que empieza el combate y llama a empezar_combate: el motor tira la iniciativa (1d20 + Velocidad) y te dice quién empieza y cómo seguir.';

export function herramientasSesion(ctx: ContextoHerramientas): Herramienta[] {
  const tirar: Herramienta = {
    definicion: {
      name: 'tirar_dado',
      description: 'Tira un dado con el motor (normas 1, punto 4: todas las tiradas las hace el código). Solo para las tiradas que piden las normas (Despistado, Traicionable…) y para azar que no depende del PJ (el tiempo, qué pasa por la calle); si el PJ intenta algo difícil, prueba_atributo. NUNCA para decidir una acción entre personajes (atacar, esquivar, controlar, inmovilizar, liberarse, ganar un forcejeo): eso es combate y lo resuelve el motor con las estadísticas (empezar_combate y luego resolver_ataque o resistir_control). Enseña siempre el resultado en la narración.',
      input_schema: esquema({ caras: { type: 'integer' }, motivo: { type: 'string' } }),
      strict: true,
    },
    async ejecutar(e) {
      const { caras, motivo } = (e ?? {}) as { caras?: unknown; motivo?: unknown };
      const c = entero(caras, 'caras');
      if (c < 2 || c > 100) throw new ErrorHerramienta('El dado tiene que tener entre 2 y 100 caras');
      return { tirada: `1d${c}`, resultado: tirarDado(c), motivo: texto(motivo, 'motivo') };
    },
  };

  // Ivan (13-12-2026): como mucho una prueba por respuesta del narrador.
  let pruebasEnEsteTurno = 0;
  const prueba: Herramienta = {
    definicion: {
      name: 'prueba_atributo',
      description:
        'Prueba de una acción que no enfrenta a nadie (saltar un barranco, escalar, nadar contra corriente, forzar una cerradura, recordar algo, convencer a alguien que no se opone con técnicas; decisión de Ivan, 13-12-2026). El motor tira 1d20 + el modificador del atributo del PJ (1-5, normas 6.1) contra la dificultad que pones tú: 10 fácil, 15 normal, 20 difícil, 25 casi imposible. Un 20 en el dado es crítico: lo logra siempre y lo narras como algo muy bien hecho. Atributo: FUE (fuerza física), DES (agilidad, precisión), CCK (control de chakra), INT (ingenio, memoria, trato). Las acciones contra personajes son combate. El Sigilo va siempre con tirada_sigilo, cada vez que toque, y no cuenta para este límite. No se tira por todo: solo de vez en cuando, cuando el resultado está en duda y da emoción a la escena; como mucho UNA por respuesta. Enseña la tirada en la narración.',
      input_schema: esquema({ atributo: { type: 'string', enum: ['FUE', 'DES', 'CCK', 'INT'] }, dificultad: { type: 'integer' }, motivo: { type: 'string' } }),
      strict: true,
    },
    async ejecutar(e) {
      const f = ficha(ctx);
      const { atributo, dificultad, motivo } = (e ?? {}) as Record<string, unknown>;
      if (atributo !== 'FUE' && atributo !== 'DES' && atributo !== 'CCK' && atributo !== 'INT') throw new ErrorHerramienta('«atributo» debe ser FUE, DES, CCK o INT');
      const dif = entero(dificultad, 'dificultad');
      if (dif < 1 || dif > 30) throw new ErrorHerramienta('La dificultad va de 1 a 30 (10 fácil, 15 normal, 20 difícil)');
      texto(motivo, 'motivo');
      if (pruebasEnEsteTurno >= 1) throw new ErrorHerramienta('Ya has hecho una prueba en esta respuesta: como mucho una (decisión de Ivan). Resuelve el resto narrando.');
      pruebasEnEsteTurno += 1;
      const yo = combateDe(ctx)?.participantes.find((p) => p.esPJ);
      const atr: Atr = yo ? atributosEnCombate(yo) : leerAtributos(f.atributos);
      const r = pruebaAtributo(modificador(atr[atributo]) + (atr.bonusM?.[atributo] ?? 0), dif);
      return { tirada: `1d20 (${r.tirada}) + M${atributo} (${r.modificador}) = ${r.total} contra ${r.dificultad}`, resultado: r.critico ? '¡Crítico! Lo logra: nárralo como algo muy bien hecho' : r.exito ? 'lo logra' : 'falla' };
    },
  };

  const recursos: Herramienta = {
    definicion: {
      name: 'cambiar_vida_chakra',
      description:
        'Vida (PV) y Chakra del PJ fuera de los golpes del combate, con el motor (normas 13.10). vida y chakra: lo que sumas o restas (daño de una trampa, curación de una técnica, chakra gastado sin técnica), negativo para restar; 0 si nada. Al terminar un combate no se recupera nada solo: una noche de descanso (pasar_dias) recupera PV y Chakra, y el final de la misión lo recupera todo. tratamiento: cura las heridas (Sangrado y Lesión) que siguen del combate: «vendaje» (vendaje o primeros auxilios) las leves; «hospital» todas; «ninguno» si no hay tratamiento. Una técnica sanadora (del PJ o de un ninja médico) se lanza con usar_tecnica o tecnica_npc y se aplica con aplicar_curacion: cierra las heridas según su nivel. Nunca pasan del máximo ni bajan de 0. Con PV o Chakra a 0 el PJ queda inconsciente; si recibe daño con 0 PV, muere (normas 13.2: el motor lo avisa y llamas a muerte_del_pj).',
      input_schema: esquema({
        vida: { type: 'integer' },
        chakra: { type: 'integer' },
        tratamiento: { type: 'string', enum: ['ninguno', 'vendaje', 'hospital'] },
        motivo: { type: 'string' },
      }),
      strict: true,
    },
    async ejecutar(e) {
      const f = ficha(ctx);
      const { vida, chakra, tratamiento, motivo } = (e ?? {}) as { vida?: unknown; chakra?: unknown; tratamiento?: unknown; motivo?: unknown };
      const dv = entero(vida, 'vida');
      const dc = entero(chakra, 'chakra');
      const trato = (tratamiento ?? 'ninguno') as Tratamiento | 'ninguno';
      if (!['ninguno', 'vendaje', 'hospital'].includes(trato)) throw new ErrorHerramienta('«tratamiento» debe ser ninguno, vendaje u hospital');
      texto(motivo, 'motivo');
      const combate = combateDe(ctx);
      const yo = combate?.participantes.find((p) => p.esPJ);
      if (combate && trato !== 'ninguno') throw new ErrorHerramienta('Las heridas se tratan fuera de combate: termínalo antes (terminar_combate). En combate, las curaciones van con aplicar_curacion.');
      const { barras } = calcularEstado({ ...ctx.partida, misionActiva: null });
      const r = cambiarRecursos({ vida: f.vidaActual, vidaMax: barras!.vidaMax, chakra: f.chakraActual, chakraMax: barras!.chakraMax }, { vida: dv, chakra: dc });
      await ctx.sesion.actualizarFicha(ctx.partida.id, { vidaActual: r.vida, chakraActual: r.chakra });
      f.vidaActual = r.vida;
      f.chakraActual = r.chakra;
      // En combate, el PJ del combate lleva los mismos PV y Chakra.
      if (combate && yo) {
        yo.vida = r.vida;
        yo.chakra = r.chakra;
        await guardarCombate(ctx, combate);
      }
      const m = ctx.estado.mision;
      let secuelas = (m?.estado.secuelasPJ as Secuelas | undefined) ?? null;
      let curado: string | null = null;
      if (m && secuelas && trato !== 'ninguno') {
        const t = tratarSecuelas(secuelas, trato);
        if (t.curadas.length) curado = t.curadas.map((x) => `${x.nombre} ${x.nivel}`).join(', ');
        secuelas = t.quedan;
        const { secuelasPJ: _quitar, ...resto } = m.estado;
        m.estado = secuelas ? { ...resto, secuelasPJ: secuelas } : resto;
        await ctx.sesion.actualizarMision(m.id, { estado: m.estado });
      }
      return {
        vida: `${r.vida} / ${barras!.vidaMax}`,
        chakra: `${r.chakra} / ${barras!.chakraMax}`,
        ...(curado ? { curado } : {}),
        ...(secuelas ? { heridas: `Sigue con ${textoSecuelas(secuelas)} hasta que lo traten (${trato === 'ninguno' ? 'vendaje, técnica sanadora u hospital' : 'hace falta una cura mayor'}) o termine la misión.` } : {}),
        ...(r.muerte
          ? { muerte: 'El PJ ya estaba a 0 PV y ha recibido daño: muere (normas 13.2). Llama a muerte_del_pj.' }
          : r.vida === 0 || r.chakra === 0
            ? { aviso: 'El PJ está inconsciente (normas 13.2). Si recibe daño con 0 PV, muere.' }
            : {}),
      };
    },
  };

  const pasarDias: Herramienta = {
    definicion: {
      name: 'pasar_dias',
      description:
        'Pasa días del mundo dentro de una misión normal o de academia (viajes, esperas, vigilancias; normas 4.3), con el motor: avanza la fecha y, si entra la estación de su cumpleaños, sube la edad del PJ. descansa: true si el PJ duerme al menos una noche sin peligro: recupera toda la Vida y el Chakra (normas 13.10), y los NPC de la misión también; las heridas siguen hasta que las traten. Fuera de combate. Las misiones de aprendizaje ya pasan sus 30 días al terminar.',
      input_schema: esquema({ dias: { type: 'integer' }, descansa: { type: 'boolean' }, motivo: { type: 'string' } }),
      strict: true,
    },
    async ejecutar(e) {
      const f = ficha(ctx);
      const { dias, descansa, motivo } = (e ?? {}) as { dias?: unknown; descansa?: unknown; motivo?: unknown };
      const n = entero(dias, 'dias');
      if (n < 1 || n > 90) throw new ErrorHerramienta('«dias» va de 1 a 90');
      if (typeof descansa !== 'boolean') throw new ErrorHerramienta('Falta «descansa» (true o false)');
      texto(motivo, 'motivo');
      const m = ctx.estado.mision;
      if (!m) throw new ErrorHerramienta('Solo pasan días dentro de una misión: empiézala antes.');
      if (m.tipo === 'APRENDIZAJE') throw new ErrorHerramienta('La misión de aprendizaje pasa sus 30 días sola al terminar (normas 11).');
      if (combateDe(ctx)) throw new ErrorHerramienta('Hay un combate en curso: termínalo antes.');
      const av = avanzarFecha({ dia: ctx.partida.diaMundo, estacion: ctx.partida.estacionMundo as EstacionMundo, anio: ctx.partida.anioMundo }, n);
      const fecha = { diaMundo: av.fecha.dia, estacionMundo: av.fecha.estacion, anioMundo: av.fecha.anio };
      await ctx.sesion.actualizarPartida(ctx.partida.id, fecha);
      Object.assign(ctx.partida, fecha);
      const datos = { ...((f.datos as Record<string, unknown>) ?? {}) };
      const basicos = { ...((datos.basicos as Record<string, unknown>) ?? {}) };
      const cumple = cumpleanosPasados(av, typeof basicos.estacionCumple === 'string' ? basicos.estacionCumple : '');
      const edad = Number(basicos.edad);
      const cambios: CambiosFicha = {};
      if (cumple && Number.isFinite(edad)) {
        cambios.datos = { ...datos, basicos: { ...basicos, edad: edad + cumple } };
      }
      const { barras } = calcularEstado({ ...ctx.partida, misionActiva: null });
      if (descansa) {
        cambios.vidaActual = barras!.vidaMax;
        cambios.chakraActual = barras!.chakraMax;
        const heridos = m.estado.heridasNPC as Record<string, HeridasNPC> | undefined;
        if (heridos) {
          const quedan = nocheParaNPC(heridos);
          const { heridasNPC: _quitar, ...resto } = m.estado;
          m.estado = Object.keys(quedan).length ? { ...resto, heridasNPC: quedan } : resto;
          await ctx.sesion.actualizarMision(m.id, { estado: m.estado });
        }
      }
      if (Object.keys(cambios).length) {
        await ctx.sesion.actualizarFicha(ctx.partida.id, cambios);
        Object.assign(f, cambios);
      }
      const secuelas = m.estado.secuelasPJ as Secuelas | undefined;
      return {
        fecha: `día ${av.fecha.dia}, ${av.fecha.estacion.toLowerCase()}, año ${av.fecha.anio}`,
        ...(cumple ? { cumpleanos: `El PJ cumple ${cumple === 1 ? 'un año' : `${cumple} años`}${Number.isFinite(edad) ? `: ahora tiene ${edad + cumple}` : ''}.` } : {}),
        vida: `${f.vidaActual} / ${barras!.vidaMax}`,
        chakra: `${f.chakraActual} / ${barras!.chakraMax}`,
        ...(secuelas ? { heridas: `Sigue con ${textoSecuelas(secuelas)} hasta que lo traten.` } : {}),
      };
    },
  };

  const usarTecnica: Herramienta = {
    definicion: {
      name: 'usar_tecnica',
      description:
        'El PJ usa o mantiene una técnica. Tú eliges la técnica (por su ID) y las mejoras de su rama que aplica esta vez (normas 13.3: a más mejoras, más nivel y más Chakra). El motor lee los números de los documentos: cobra el Chakra (técnica + mejoras, menos pasivas como Yin o Yang), calcula el nivel del jutsu y devuelve sus efectos con los números del PJ (daño, curación, resistencia…). Usa esos números tal cual: no los inventes ni los cambies. Normas 13.1: impacta siempre, salvo que el objetivo lo esquive, lo bloquee, lo choque o quede fuera de alcance. modo «activar» al usarla; «mantener» cobra un turno más. mejoras: posiciones (0-5) en la tabla de mejoras de su rama, solo las que el PJ tiene compradas; [] si ninguna. extra: Chakra que la técnica suma aparte y el motor no cobra ya (lo que va por abeja, clon, esfera… va en «cantidad»); 0 si nada. Técnicas de aldea y generales (ID como «KONNIN» o «GENBUN», o su nombre): sin mejoras; pasa «nivel» (1 hasta el que tiene) y, si usa una variante que aprendió, «variante».',
      input_schema: esquema(
        {
          id: { type: 'string', description: 'ID de la técnica, por ejemplo «YANG001R» o «KONNIN».' },
          modo: { type: 'string', enum: ['activar', 'mantener'] },
          mejoras: { type: 'array', items: { type: 'integer' } },
          extra: { type: 'integer' },
          motivo: { type: 'string' },
          nivel: { type: 'integer', description: 'Solo técnicas de aldea y generales: nivel con que la lanza.' },
          variante: { type: 'string', description: 'Técnicas de aldea y generales: variante aprendida que usa. Si su efecto es «Daño o Inmovilización» y elige inmovilizar, «Inmovilización» (o «Variante (Inmovilización)»). Técnicas con varias formas en su Efecto («(Pequeño)», «(Musoku Ryu)»…): la forma que usa; si falta, el motor dice cuáles hay. Si la ficha dice «Arrojadiza (forma)» y usa esa forma, su nombre. Sanshoku No Ganyaku (AKIM301E): el color de la píldora, y en «con» la especialidad que le da. Haisekishō (SARU002R) de quien tenga la especialidad: «Fūjin No Jutsu» (en línea recta) u «Honō No Renkei» (sus mejoras pasan al Katon que un compañero, en `aliados`, ya ha lanzado y está sin resolver). Kansetsu Dageki (TAIJ302E): la extremidad que fuerza, «Brazo» (si no se dice) o «Pierna». Kaihō Suishō (SUIT002R): «Chorro» (si no se dice), «Ola frontal» (5 m de radio de agua; `centro` es hacia dónde va) u «Ola en todas direcciones» (terreno inundado): el motor la hace avanzar cada turno. Doryūheki (DOTO001R) con Kōzō Sōzō: «Muro» (si no se dice), «Agujero» o «Grieta», que abren el suelo en `centro`. Kajūgan a nivel 5: «Elevación» (si no se dice), «Agujero» o «Grieta». Suiryūdan (TERU002R) con Suiryū No Haha: en cuántos dragones lo divide, «1 mediano y 2 pequeños».' },
          reaccion: { type: 'boolean', description: 'true si responde a un ataque (chocar, 13.7, un Golpe Rápido que cancela, una defensa) o refuerza un choque en el que está: gasta 1 acción y nada de movimiento. Un ninjutsu solo choca con otro si uno de los dos lleva Choque (DEFE003R): lánzalo antes, también con reaccion; gasta su propia acción.' },
          prestadas: {
            type: 'array',
            items: { type: 'integer' },
            description: 'Solo con una especialidad que presta mejoras de otra técnica (Gōka Fūyō, Aramijutsu, Suiatsu Renkei, Kinzoku Raijutsu): posiciones (0-5) de las mejoras compradas de esa otra técnica.',
          },
          con: { type: 'array', items: { type: 'string' }, description: DESCRIPCION_CON },
          objetos: { type: 'array', items: { type: 'string' }, description: DESCRIPCION_OBJETOS },
          cantidad: { type: 'integer', description: DESCRIPCION_CANTIDAD },
          blancos: { type: 'integer', description: DESCRIPCION_BLANCOS },
          aliados: { type: 'array', items: { type: 'string' }, description: DESCRIPCION_ALIADOS },
        },
        ['id', 'modo', 'mejoras', 'extra', 'motivo'],
      ),
      strict: true,
    },
    async ejecutar(e) {
      const f = ficha(ctx);
      const { id, modo, mejoras, extra, motivo } = (e ?? {}) as Record<string, unknown>;
      if (modo !== 'activar' && modo !== 'mantener') throw new ErrorHerramienta('«modo» debe ser «activar» o «mantener»');
      // Lo del jugador ya lo jugó el motor con lo que eligió en las ventanas (turno-pj.ts; Ivan, 29-12-2026).
      const enPlan = combateDe(ctx);
      const fueraDelPlan = enPlan && typeof id === 'string' ? motivoFueraDelPlan(enPlan, id.trim().toUpperCase()) : null;
      if (fueraDelPlan) throw new ErrorHerramienta(fueraDelPlan);
      const indices = enteros(mejoras, 'mejoras');
      const masChakra = entero(extra, 'extra');
      if (masChakra < 0) throw new ErrorHerramienta('«extra» no puede ser negativo');
      texto(motivo, 'motivo');
      if (!ctx.rutaDocs) throw new ErrorHerramienta('No se pueden leer los documentos de técnicas');
      // Normas 10.2 y 10.3: técnicas de aldea y generales, sueltas y por niveles.
      const suelta = await tecnicaSuelta(ctx.rutaDocs, texto(id, 'id'));
      if (suelta) {
        if (indices.length) throw new ErrorHerramienta('Las técnicas de aldea y generales no tienen mejoras de rama.');
        const tiene = sueltaEnFicha(f.datos, suelta);
        if (!tiene) throw new ErrorHerramienta(`El PJ no ha aprendido «${suelta.nombre}» (se aprende en una misión de aprendizaje).`);
        const d = (e ?? {}) as { nivel?: unknown; variante?: unknown };
        const nivelPedido = d.nivel === undefined || d.nivel === null ? tiene.nivel : entero(d.nivel, 'nivel');
        const combateS = combateDe(ctx);
        const yoS = combateS?.participantes.find((p) => p.esPJ);
        const conS = modo === 'activar' ? declaradas((e as { con?: unknown }).con) : [];
        if (conS.length && !yoS) throw new ErrorHerramienta('Las especialidades que se declaran («con») solo cuentan en combate.');
        if (yoS) {
          if (modo === 'mantener') throw new ErrorHerramienta('En combate las técnicas mantenidas se cobran solas al cerrar el turno.');
          const cd = motivoDeclaradas(yoS, { id: suelta.id, naturaleza: naturalezaDeSuelta(suelta) }, conS) ?? motivoCooldown(yoS, suelta.id, combateS!) ?? motivoSer(combateS!, yoS, suelta.id, String(d.variante ?? '')) ?? motivoSellos(yoS, { id: suelta.id, naturaleza: suelta.naturaleza }, [], combateS!.turno) ?? motivoCopias(yoS, suelta.id, String(d.variante ?? ''));
          if (cd) throw new ErrorHerramienta(cd);
        }
        const usoS = usoTecnicaSuelta(
          suelta,
          { nivel: nivelPedido, variante: typeof d.variante === 'string' && d.variante.trim() ? d.variante.trim() : null },
          tiene,
          yoS ? atributosEnCombate(yoS) : leerAtributos(f.atributos),
          arbolesParaPasivas(f.datos),
          nivelMaxTecnica(nivelPorExp(f.exp)),
        );
        if ('motivo' in usoS) throw new ErrorHerramienta(usoS.motivo);
        const repartoS = repartirSuelta(suelta, usoS, (d as { blancos?: unknown }).blancos);
        const soloDefS = yoS && (motivoChoque(combateS!, yoS, lanzadaSuelta(suelta, usoS), reaccionDe(d), 0) ?? motivoSoloDefensa(yoS, usoS.efectos) ?? motivoNoAtaca(yoS, modo !== 'mantener' && esOfensiva(lanzadaSuelta(suelta, usoS)), reaccionDe(d)));
        if (soloDefS) throw new ErrorHerramienta(soloDefS);
        let clonesS: string | null = null;
        const conCampoS = costeEnCombate(combateS, yoS, lanzadaSuelta(suelta, usoS), modo === 'mantener' ? 0 : usoS.chakra + costeDeDeclaradas(conS) + Math.max(0, masChakra));
        const coste = modo === 'mantener' ? (usoS.porTurno ?? 0) : conCampoS.coste;
        if (modo === 'mantener' && usoS.porTurno === null) throw new ErrorHerramienta(`«${suelta.nombre}» no tiene coste por turno.`);
        const { barras: b } = calcularEstado({ ...ctx.partida, misionActiva: null });
        let chakraS = Math.max(0, Math.min(b!.chakraMax, f.chakraActual - coste));
        let avisoS: string | null = null;
        let espS: string[] = [];
        if (combateS && yoS) {
          avisoS = accionEnCombate(yoS, suelta.id, reaccionDe(d), usoS.nivel, modo === 'mantener', yoS, suelta.naturaleza);
          pagarChakra(yoS, coste); // primero la reserva del Modo Sennin (normas 10.1)
          chakraS = yoS.chakra;
          espS = [...conCampoS.notas, ...registrarTecnica(yoS, lanzadaSuelta(suelta, usoS), { porTurno: usoS.porTurno, con: conS, combate: combateS, aliados: aliadosDe(combateS, (d as { aliados?: unknown }).aliados) })];
          despuesDeDeclarar(ctx, combateS, yoS, reaccionDe(e));
          await guardarCombate(ctx, combateS);
        } else {
          await ctx.sesion.actualizarFicha(ctx.partida.id, { chakraActual: chakraS });
          f.chakraActual = chakraS;
          await recordarCuracion(ctx, f.nombre, usoS.efectos);
          clonesS = await recordarClones(ctx, f.nombre, lanzadaSuelta(suelta, usoS));
        }
        return {
          tecnica: `${suelta.nombre} (${suelta.id})${usoS.variante ? `, variante ${usoS.variante}` : ''}`,
          nivel: usoS.nivel,
          efectos: usoS.efectos.map(textoEfecto),
          ...(repartoS ? { reparto: repartoS } : {}),
          ...(usoS.golpes ? { golpes: `${usoS.golpes}: el daño es el de cada uno; resolver_ataque con cada uno, al mismo objetivo o a varios, ${usoS.golpes} en total` } : {}),
          coste,
          ...(usoS.pasivas.length ? { pasivas: usoS.pasivas.map((p) => `${p.nombre}: −${p.descuento}`).join(', '), sinPasivas: usoS.sinPasivas } : {}),
          chakra: `${chakraS} / ${b!.chakraMax}`,
          ...(avisoS ? { restriccion: avisoS } : {}),
          ...(espS.length ? { especialidades: espS } : {}),
          ...(chakraS === 0 ? { aviso: 'El PJ está inconsciente (normas 13.2). Si recibe daño con 0 PV, muere.' } : {}),
          ...(combateS ? {} : { fueraDeCombate: clonesS ?? AVISO_SIN_COMBATE }),
        };
      }
      const t0 = await tecnicaParaUso(ctx.rutaDocs, texto(id, 'id'));
      if ('motivo' in t0) throw new ErrorHerramienta(t0.motivo);
      const t1 = segunSexo(t0, sexoDe(((f.datos as { basicos?: { sexoGenero?: unknown } } | null)?.basicos ?? {}).sexoGenero));
      if ('motivo' in t1) throw new ErrorHerramienta(t1.motivo);
      // Lo que ha aprendido y lo que le presta una píldora Akimichi.
      const prestadasAhora = especialidadesPrestadas(combateDe(ctx)?.participantes.find((x) => x.esPJ));
      const suyas = [...(await especialidadesDelPJ(f.datos, ctx.rutaDocs)), ...prestadasAhora];
      const t = conVariante(t1, (e as { variante?: unknown })?.variante, suyas, vaFundido(combateDe(ctx) ?? undefined, combateDe(ctx)?.participantes.find((x) => x.esPJ)));
      const enFicha = comprobarEnFicha(f.datos, t, modo === 'activar' ? indices : [], prestadasAhora);
      if ('motivo' in enFicha) throw new ErrorHerramienta(enFicha.motivo);
      // Chiouken (INMU001R): el grande, solo con su mejora «Quiróptero Mayor» (la cuarta).
      if (t.tecnica.id === 'INMU001R' && /mayor/i.test(t.variante ?? '')) {
        const mayor = comprobarEnFicha(f.datos, t, [3]);
        if ('motivo' in mayor) throw new ErrorHerramienta(mayor.motivo);
      }
      const elegidas = mejorasPedidas(t, modo === 'activar' ? indices : []);
      if ('motivo' in elegidas) throw new ErrorHerramienta(elegidas.motivo);
      // Mejoras prestadas por una especialidad del PJ (Gōka Fūyō, Aramijutsu…).
      const prestadas = modo === 'activar' && (e as { prestadas?: unknown })?.prestadas ? enteros((e as { prestadas?: unknown }).prestadas, 'prestadas') : [];
      let prestamo: string | null = null;
      if (prestadas.length) {
        const pres = prestamoDeMejoras(suyas, { id: t.tecnica.id, naturaleza: t.datos.naturaleza, efecto: t.efecto });
        if (!pres) throw new ErrorHerramienta(`El PJ no tiene ninguna especialidad que le preste mejoras para «${t.tecnica.nombre}».`);
        const donante = await tecnicaParaUso(ctx.rutaDocs, pres.tecnica);
        if ('motivo' in donante) throw new ErrorHerramienta(donante.motivo);
        const enFichaD = comprobarEnFicha(f.datos, donante, prestadas);
        if ('motivo' in enFichaD) throw new ErrorHerramienta(enFichaD.motivo);
        const deOtra = mejorasPedidas(donante, prestadas);
        if ('motivo' in deOtra) throw new ErrorHerramienta(deOtra.motivo);
        elegidas.push(...deOtra);
        prestamo = `${deOtra.map((m) => m.nombre).join(', ')} de ${donante.tecnica.nombre} (${pres.especialidad})`;
      }
      const combate = combateDe(ctx);
      const yo = combate?.participantes.find((p) => p.esPJ);
      const hono = t.variante === HONO ? motivoHono(combate, yo, aliadosDe(combate, (e as { aliados?: unknown })?.aliados), elegidas.length) : null;
      if (hono) throw new ErrorHerramienta(hono);
      const { con: conPJ, ...ventajas } = separarVentajas(modo === 'activar' ? declaradas((e as { con?: unknown })?.con) : []);
      let con = modo === 'activar' && !(e as { objetos?: unknown[] })?.objetos?.length ? conDominio(yo, t.tecnica.id, conPJ) : conPJ;
      // Sanshoku No Ganyaku (Ivan, 18-12-2026): el color va en «variante» y la especialidad que da, en «con».
      const pildora = modo === 'activar' && esPildora(t.tecnica.id) ? await pildoraDe(ctx, yo, (e as { variante?: unknown })?.variante, con, elegidas.length) : null;
      if (pildora) con = [];
      if (con.length && !yo) throw new ErrorHerramienta('Las especialidades que se declaran («con») solo cuentan en combate.');
      if (yo) {
        // Invocar en combate mete en él a la invocación con su tabla o su ficha.
        if (t.documento === 'tecnicas-invocaciones' && (/101B$/.test(t.tecnica.id) || /Ficha propia/.test(t.tecnica.texto))) {
          throw new ErrorHerramienta(`En combate, «${t.tecnica.nombre}» se lanza con la herramienta invocacion.`);
        }
        if (modo === 'mantener') throw new ErrorHerramienta('En combate las técnicas mantenidas se cobran solas al cerrar el turno.');
        const mal = motivoDeclaradas(yo, { id: t.tecnica.id, naturaleza: t.datos.naturaleza }, con) ?? motivoManiobra(combate!, yo, t.tecnica.id, con);
        if (mal) throw new ErrorHerramienta(mal);
        const cd = declaradaIgnoraCooldown(yo, t.tecnica.id, con) || (esTaiso(t.tecnica.id, t.variante) && puedeTaiso(combate!, yo)) ? null : motivoCooldown(yo, t.tecnica.id, combate!);
        if (cd) throw new ErrorHerramienta(cd);
        const kw = t.tecnica.id === ID_KAWARIMI ? motivoKawarimi(yo, combate!.turno) : null;
        if (kw) throw new ErrorHerramienta(kw);
        const sprint = modo === 'activar' && TAI_ATARI.test(t.efecto) ? motivoTaiAtari(yo) : null;
        if (sprint) throw new ErrorHerramienta(sprint);
        const sinVasija = t.tecnica.id === 'ABUR302E' && ctx.rutaDocs ? await motivoSinVasija(f.datos, ctx.rutaDocs) : null;
        if (sinVasija) throw new ErrorHerramienta(sinVasija);
        const req = motivoRequisito(yo, t.datos.requisito, t.tecnica.nombre) ?? (modo === 'activar' ? motivoReparar(combate!, yo, t.tecnica.id, t.variante) ?? motivoIdo(combate!, yo, t.tecnica.id) ?? motivoNinken(combate!, yo, t.tecnica.id, t.variante) ?? motivoTsuga(combate!, yo, t.tecnica.id, t.variante) ?? motivoVirus(combate!, yo, t.tecnica.id) ?? motivoSumar(combate!, yo, t.tecnica.id) ?? motivoAgua(combate!, yo, t.tecnica.id, fuentesQueGasta(con)) ?? motivoOla(combate!, yo, t.tecnica.id, t.variante, fuentesQueGasta(con)) ?? motivoDragones(combate!, yo, t.tecnica.id, t.variante) ?? motivoSatetsu(combate!, yo, t.tecnica.id, t.variante, (e as { cantidad?: number })?.cantidad ?? undefined) ?? motivoGigante(combate!, yo, { id: t.tecnica.id, nombre: t.tecnica.nombre, naturaleza: t.datos.naturaleza }, aliadosDe(combate, (e as { aliados?: unknown })?.aliados)) ?? motivoSelloDeSangre(yo, t.efecto, t.tecnica.nombre) ?? motivoInsectos(combate!, yo, t.tecnica.id) ?? motivoExplorador(yo, t.tecnica.id, t.variante) ?? motivoVasija(yo, t.tecnica.id, t.variante) ?? motivoRinkaichu(combate!, yo, t.tecnica.id) ?? motivoReina(yo, t.tecnica.id, t.variante, sitioPedido(combate!, yo, e)) ?? motivoAbura(combate!, yo, t.tecnica.id) ?? motivoNieve(combate!, yo, t.tecnica.id) ?? motivoClima(combate!, yo, t.tecnica.id) ?? motivoSer(combate!, yo, t.tecnica.id, t.variante) ?? motivoSellos(yo, { id: t.tecnica.id, naturaleza: t.datos.naturaleza, variante: t.variante }, con, combate!.turno) ?? motivoSanpo(combate!, yo, t.tecnica.id, aliadosDe(combate, (e as { aliados?: unknown })?.aliados)) ?? motivoNiji(combate!, yo, t.tecnica.id, aliadosDe(combate, (e as { aliados?: unknown })?.aliados)) : null);
        if (req) throw new ErrorHerramienta(req);
      }
      const atrPJ = yo ? atributosEnCombate(yo) : leerAtributos(f.atributos);
      const tope = nivelMaxTecnica(nivelPorExp(f.exp));
      const uso = usoDeTecnica(t, elegidas, modo, atrPJ, enFicha.arboles, masChakra, tope);
      const mejoraT = 'motivo' in uso ? 0 : dañoDeMejoras(t, uso, atrPJ, elegidas.length);
      if ('motivo' in uso) throw new ErrorHerramienta(uso.motivo);
      const piton = yo && modo === 'activar' ? motivoPiton(yo, t.tecnica.id, elegidas.map((m) => m.nombre)) : null;
      if (piton) throw new ErrorHerramienta(piton);
      // Con los Rinkaichū, el Hōi es una orden: no manda enjambres.
      const unidadesU = yo?.rinkaichu && t.tecnica.id === HOI ? null : unidadDe(t.datos.coste.texto, uso.efectos, t.tecnica.id);
      // Medidores de clan (decisión de Ivan, 16-12-2026): la Hidratación que invierte se gasta;
      // la Gordura invertida en un jutsu Akimichi suma 1 de Daño por punto (Karorī Kontorōru) y se gasta.
      const cantidadU = (e as { cantidad?: unknown })?.cantidad;
      const hidratacion = unidadesU === 'punto de hidratacion' ? yo?.recursos?.Hidratación : undefined;
      const gordura = modo === 'activar' && !mismoNikudan(yo, t.tecnica.id, t.variante) && t.tecnica.id.startsWith('AKIM') && ((cantidadU !== undefined && cantidadU !== null) || pideGordura(yo, t, uso.efectos)) ? yo?.recursos?.Gordura : undefined;
      let notaCantidad: string | null = null;
      if (gordura) {
        const g = ponerGordura(yo!, t.tecnica.id, uso, entero(cantidadU ?? 1, 'cantidad'), t.variante);
        con = conChoBubun(con, g.deMas);
        notaCantidad = g.nota;
      } else if (modo === 'activar') {
        // Kamizuru: solo manda los enjambres que le quedan vivos (Ivan, 17-12-2026).
        const vivos = unidadesU === 'enjambre' ? yo?.recursos?.Enjambres : undefined;
        if (vivos && (enjambresListos(yo) ?? vivos.valor) <= 0) throw new ErrorHerramienta(vivos.fuera || yo!.cambiaEnjambres ? motivoEnjambres(yo!, 1)! : `${yo!.nombre} no tiene enjambres vivos.`);
        if (vivos) (uso as { enjambres?: number }).enjambres = cantidadU === undefined || cantidadU === null ? 1 : entero(cantidadU, 'cantidad');
        notaCantidad = aplicarCantidad(t, uso, cantidadU, hidratacion ? hidratacion.valor : vivos ? (enjambresListos(yo) ?? vivos.valor) : unidadesU ? maximoDeUnidades(unidadesU, await pasivasDelPJ(f, ctx.rutaDocs!)) : null, (e as { blancos?: unknown })?.blancos, nivelesDeArbol(enFicha.arboles.find((a) => a.documento === t.documento)?.ramas ?? []), !!combate?.mapa);
        if (hidratacion) {
          const n = cantidadU === undefined || cantidadU === null ? 1 : entero(cantidadU, 'cantidad');
          gastarRecurso(yo!, 'Hidratación', n);
          notaCantidad = `${n} de Hidratación invertida (le quedan ${hidratacion.valor})`;
        }
      }
      // Armas y herramientas que usa (decisión de Ivan, 14-12-2026): efectos, nivel y munición por el motor.
      // La vasija no se gasta al usarla: va aparte (vasija.ts).
      const nombresObj = modo === 'activar' ? nombresDeObjetos((e as { objetos?: unknown })?.objetos).filter((n) => !/^vasija/i.test(n)) : [];
      let armasPJ: ArmasDeUso | null = null;
      let repite: ReturnType<typeof segundoLanzamiento> = null;
      let llevaPJ: ((h: string) => number) | undefined;
      if (nombresObj.length) {
        const inv = (await compradorDe(f as unknown as Parameters<typeof compradorDe>[0], ctx.rutaDocs)).inventario;
        llevaPJ = (h) => unidadesDe(inv, h);
        armasPJ = await armasDeUso(ctx.rutaDocs, nombresObj, t.tecnica.id, atrPJ, uso.nivel, elegidas.length > 0, inv, suyas, armasForjadas(yo ?? undefined), selloClavado(e) || (!!combate && selloDelPlan(combate, t.tecnica.id) === 'clavado'), { nombre: f.nombre, p: yo, ...deLaTecnica(t, uso.efectos), ...(combate ? { turno: combate.turno } : {}), ...ventajas, ...(ventajas.ventaja || !combate ? {} : { ventaja: ventajaDelPlan(combate, t.tecnica.id) }) });
        comprobarArmas(combate, yo, yo, t.tecnica.id, reaccionDe(e), armasPJ);
        const sinTiempo = combate && yo && yo.trampaDisparada === undefined ? motivoAtar(yo, armasPJ.conAtado, llevaPJ) : null;
        if (sinTiempo) throw new ErrorHerramienta(sinTiempo);
        // Shunkan Riyō (BUKI301E): unir sello e hilo en 1 acción gasta dos de cada uno.
        if (combate && yo && yo.trampaDisparada === undefined) for (const h of costeDeAtar(yo, armasPJ.conAtado, llevaPJ).dobles) armasPJ.inventario = gastarUnidades(armasPJ.inventario!, h, 1);
        uso.nivel += armasPJ.nivelExtra;
        if (uso.nivel > Math.min(NIVEL_MAXIMO_JUTSU, tope)) throw new ErrorHerramienta(`Con tantas armas el jutsu sería de nivel ${uso.nivel}; su máximo es ${Math.min(NIVEL_MAXIMO_JUTSU, tope)} (normas 10 y 13.3).`);
        uso.efectos = sumarEfectos([uso.efectos, armasPJ.efectos]);
        uso.chakra += armasPJ.chakra;
        if (combate && yo && t.tecnica.id === KAGE_SHURIKEN) repite = segundoLanzamiento(combate, yo);
        if (repite) Object.assign(uso, { nivel: repite.nivel, efectos: repite.efectos, chakra: repite.coste });
        if (armasPJ.inventario) await guardarInventario(ctx, f, armasPJ.inventario);
      } else if (modo === 'activar') sinArmas(t.tecnica.id, ventajas.ventaja);
      const soloDef = yo && (motivoChoque(combate!, yo, lanzada(t, { ...uso, arma: armasPJ?.modo }), reaccionDe(e), mejoraT) ?? motivoSoloDefensa(yo, uso.efectos) ?? motivoNoAtaca(yo, esOfensiva(lanzada(t, uso)), reaccionDe(e)));
      if (soloDef) throw new ErrorHerramienta(soloDef);
      const { barras } = calcularEstado({ ...ctx.partida, misionActiva: null });
      let nuevoChakra = Math.max(0, Math.min(barras!.chakraMax, f.chakraActual - uso.chakra));
      let avisoT: string | null = null;
      let espT: string[] = [];
      let espReparto: string | null = null;
      let gratis: string | null = null;
      let clonesT: string | null = null;
      if (combate && yo) {
        const deTrampa = yo.trampaDisparada !== undefined;
        avisoT = accionEnCombate(yo, t.tecnica.id, reaccionDe(e), uso.nivel, false, yo, t.datos.naturaleza, con, t.variante);
        uso.chakra = costeRedistribuido(yo, t.tecnica.id, costeDeComer(yo, t.tecnica.id, uso.chakra, elegidas.length) + costeChoBubun(con, t) + costeDeDeclaradas(con));
        // Especialidades del PJ que dejan la técnica sin coste (Senju: el sello pasa a ser pasivo).
        gratis = gratisPorEspecialidad(yo, t.tecnica.id);
        if (gratis || sigueGirando(yo, t.tecnica.id) || mismoNikudan(yo, t.tecnica.id, t.variante)) uso.chakra = 0;
        if (esReparar(t.tecnica.id, t.variante)) (uso as { unidades?: number }).unidades = uso.chakra = costeDeReparar(combate, yo, (uso as { unidades?: number }).unidades);
        // Clima de un Otenki y venenos que encarecen sus técnicas (Ivan, 22-12-2026).
        const conCampo = costeEnCombate(combate, yo, { naturaleza: t.datos.naturaleza, ...(t.elemento ? { elemento: t.elemento } : {}) }, costeDeSanpo(combate, yo, t.tecnica.id, uso.chakra, aliadosDe(combate, (e as { aliados?: unknown })?.aliados)));
        uso.chakra = conCampo.coste;
        // Abura Shotto con un jefe (Ivan, 21-12-2026): la parte «de la invocación» la paga el jefe.
        const repartoT = pagarConInvocacion(combate!, yo, t.datos.coste.texto, cantidadDe((e as { cantidad?: unknown })?.cantidad), uso.chakra);
        const mediasT = pagaAMedias(combate, yo, t.tecnica.id, t.variante);
        const mediasTSuyo = parteDelGatsuga(uso.chakra, mediasT.length);
        if (!repartoT) pagarChakra(yo, uso.chakra - mediasTSuyo * mediasT.length); // primero la reserva del Modo Sennin (normas 10.1)
        else espReparto = repartoT;
        nuevoChakra = yo.chakra;
        espT = registrarTecnica(yo, lanzada(t, { ...uso, mejoras: elegidas, mejoraDaño: mejoraT, arma: armasPJ?.modo, deArmas: armasPJ?.deArmas, clava: armasPJ?.clava, explosivo: armasPJ?.explosivo, ...loAtado(armasPJ), ...(armasPJ?.lanzadas ? { proyectiles: armasPJ.lanzadas.length, arrojadas: armasPJ.lanzadas } : {}), forjadas: armasPJ?.forjadas }, atributosEnCombate(yo)), { porTurno: turnoDe(t, (e as { cantidad?: unknown })?.cantidad), con, combate, aliados: aliadosDe(combate, (e as { aliados?: unknown })?.aliados) });
        // Después de declararlo: si se queda sin Chakra, ya ha salido con él.
        for (const x of mediasTSuyo ? mediasT : []) {
          pagarChakra(x, mediasTSuyo);
          espT = [...espT, `${x.nombre} paga su parte: ${mediasTSuyo} de Chakra (${x.chakra} / ${x.chakraMax})`];
        }
        if (armasPJ) espT = [...espT, ...usarLasArmas(combate, yo, yo, t.tecnica.id, reaccionDe(e), armasPJ, uso.chakra, repite)];
        if (armasPJ?.mecanismo) await gastarKit(ctx, yo);
        const atado = armasPJ && !deTrampa ? pagarAtado(yo, armasPJ.conAtado, llevaPJ) : null;
        if (atado) espT = [...espT, atado];
        if (TAI_ATARI.test(t.efecto)) espT = [...espT, cargarTaiAtari(yo, t.tecnica.id, t.tecnica.nombre)];
        if (espReparto) espT = [...espT, espReparto];
        espT = [...conCampo.notas, ...espT];
        despuesDeDeclarar(ctx, combate, yo, reaccionDe(e));
        if (gratis) for (const m of yo.mantenidas) if (m.id === t.tecnica.id) m.porTurno = 0; // tampoco cuesta mantenerla
        if (pildora) espT = [...espT, ...tomarPildora(yo, pildora.color, pildora.especialidad)];
        await guardarCombate(ctx, combate);
      } else {
        await ctx.sesion.actualizarFicha(ctx.partida.id, { chakraActual: nuevoChakra });
        f.chakraActual = nuevoChakra;
        await recordarCuracion(ctx, f.nombre, uso.efectos);
        clonesT = await recordarClones(ctx, f.nombre, lanzada(t, { ...uso, mejoras: elegidas }));
      }
      return {
        tecnica: `${t.tecnica.nombre} (${t.tecnica.id})`,
        ...(t.datos.requisito ? { requisito: t.datos.requisito } : {}),
        nivel: uso.nivel,
        efectos: uso.efectos.map(textoEfecto),
        ...(elegidas.length ? { mejoras: elegidas.map((m) => m.nombre) } : {}),
        ...(prestamo ? { prestadas: prestamo } : {}),
        coste: uso.chakra,
        ...(uso.pasivas.length
          ? { pasivas: uso.pasivas.map((p) => `${p.nombre}: −${p.descuento}`).join(', '), sinPasivas: uso.sinPasivas }
          : {}),
        chakra: `${nuevoChakra} / ${barras!.chakraMax}`,
        ...(avisoT ? { restriccion: avisoT } : {}),
        ...(gratis ? { sinCoste: `Sin Chakra ni cooldown por ${gratis}.` } : {}),
        ...(espT.length ? { especialidades: espT } : {}),
        ...(notaCantidad ? { cantidad: notaCantidad } : {}),
        ...(armasPJ ? { objetos: { gastado: armasPJ.gasto, ...(armasPJ.notas.length ? { narrar: armasPJ.notas } : {}) } } : {}),
        ...(nuevoChakra === 0 ? { aviso: 'El PJ está inconsciente (normas 13.2). Si recibe daño con 0 PV, muere.' } : {}),
        ...(combate ? {} : { fueraDeCombate: clonesT ?? AVISO_SIN_COMBATE }),
      };
    },
  };

  const tecnicaNpc: Herramienta = {
    definicion: {
      name: 'tecnica_npc',
      description:
        'Un NPC usa una técnica: el motor calcula con SU ficha (no la del PJ) el nivel, el Chakra y los efectos (daño, curación…). En combate le cobra el Chakra, le pone el cooldown y la deja lista para resolver_ataque. Úsala siempre antes de que un NPC haga daño, para no inventar los números. Los atributos salen del combate o de su ficha guardada; si no tiene, pásalos en «numeros». mejoras: posiciones (0-5) en la tabla de su rama que aplica; [] si ninguna. Las técnicas de tecnicas-npc.md no están: léelas con leer_documento. Técnicas de aldea y generales (ID como «KONNIN»): pasa «nivel» y, si quieres, «variante». Con ella actúan también los clones sólidos, con el nombre del clon en «npc»: usan lo que sabe su dueño (los del PJ, la ficha y las armas del PJ) y gastan su propia acción y su propio Chakra.',
      input_schema: esquema(
        {
          npc: { type: 'string' },
          id: { type: 'string' },
          mejoras: { type: 'array', items: { type: 'integer' } },
          numeros: ESQUEMA_NUMEROS,
          nivel: { type: 'integer', description: 'Solo técnicas de aldea y generales: nivel con que la lanza.' },
          variante: { type: 'string', description: 'Técnicas de aldea y generales, o la forma que usa si su Efecto tiene varias («(Pequeño)», «(Musoku Ryu)»…) o si la ficha dice «Arrojadiza (forma)». Haisekishō: «Fūjin No Jutsu» u «Honō No Renkei», como en usar_tecnica. Kaihō Suishō: «Ola frontal» u «Ola en todas direcciones», igual; Suiryūdan con Suiryū No Haha, sus dragones. Kioku (SHII103E): el ID de la técnica que hace olvidar.' },
          reaccion: { type: 'boolean', description: 'Como en usar_tecnica: true si responde a un ataque o refuerza un choque. Para chocar con un ninjutsu, antes Choque (DEFE003R), con su propia acción.' },
          con: { type: 'array', items: { type: 'string' }, description: DESCRIPCION_CON },
          objetos: { type: 'array', items: { type: 'string' }, description: DESCRIPCION_OBJETOS },
          cantidad: { type: 'integer', description: DESCRIPCION_CANTIDAD },
          blancos: { type: 'integer', description: DESCRIPCION_BLANCOS },
          aliados: { type: 'array', items: { type: 'string' }, description: DESCRIPCION_ALIADOS },
        },
        ['npc', 'id', 'mejoras'],
      ),
      strict: true,
    },
    async ejecutar(e) {
      const d = (e ?? {}) as Record<string, unknown>;
      const npc = texto(d.npc, 'npc');
      if (!ctx.rutaDocs) throw new ErrorHerramienta('No se pueden leer los documentos de técnicas');
      const suelta = await tecnicaSuelta(ctx.rutaDocs, texto(d.id, 'id'));
      if (suelta) {
        const combateS = combateDe(ctx);
        const pS = combateS ? buscarParticipante(combateS, npc) : undefined;
        if (pS?.esPJ) throw new ErrorHerramienta('Para el PJ usa usar_tecnica.');
        // Su primera acción nueva de esta respuesta cierra antes el turno (Ivan, 18-12-2026).
        const cierreS = combateS && pS ? await antesDeDeclarar(ctx, combateS, pS, reaccionDe(d), suelta.id) : null;
        // Un clon sólido (clones.ts): lo que sabe su dueño; si es del PJ, lo que tenga en su ficha.
        const clonS = luchaConLoDeSuDueno(pS);
        const noClon = pS ? motivoTecnicaDeClon(pS, suelta.id) : null;
        if (noClon) throw new ErrorHerramienta(noClon);
        const deClonPJ = clonS && quienPaga(combateS!, pS!).esPJ ? ctx.partida.ficha : null;
        const tieneClon = deClonPJ ? sueltaEnFicha(deClonPJ.datos, suelta) : null;
        if (deClonPJ && !tieneClon) throw new ErrorHerramienta(`El PJ no ha aprendido «${suelta.nombre}»: su clon tampoco la sabe.`);
        const guardadoS = ctx.estado.npcs.find((n) => n.nombre.toLowerCase() === npc.toLowerCase());
        const atrS = (pS && atributosEnCombate(pS)) ?? numerosDe(guardadoS?.ficha.combate)?.atributos ?? numerosDe(d.numeros)?.atributos;
        if (!atrS) throw new ErrorHerramienta(`No tengo la ficha de «${npc}»: pasa sus atributos y su cuerpo en «numeros».`);
        const conS = declaradas(d.con);
        if (conS.length && !pS) throw new ErrorHerramienta('Las especialidades que se declaran («con») solo cuentan en combate.');
        if (pS) {
          const cd = motivoDeclaradas(pS, { id: suelta.id, naturaleza: naturalezaDeSuelta(suelta) }, conS) ?? motivoCooldown(pS, suelta.id, combateS!) ?? motivoSer(combateS!, pS, suelta.id, String(d.variante ?? '')) ?? motivoSellos(pS, { id: suelta.id, naturaleza: suelta.naturaleza }, [], combateS!.turno) ?? motivoCopias(pS, suelta.id, String(d.variante ?? ''));
          if (cd) throw new ErrorHerramienta(cd);
        }
        const usoS = usoTecnicaSuelta(
          suelta,
          { nivel: d.nivel === undefined || d.nivel === null ? (tieneClon?.nivel ?? 1) : entero(d.nivel, 'nivel'), variante: typeof d.variante === 'string' && d.variante.trim() ? d.variante.trim() : null },
          tieneClon,
          atrS,
          deClonPJ ? arbolesParaPasivas(deClonPJ.datos) : undefined,
          deClonPJ ? nivelMaxTecnica(nivelPorExp(deClonPJ.exp)) : undefined,
        );
        if ('motivo' in usoS) throw new ErrorHerramienta(usoS.motivo);
        const repartoS = repartirSuelta(suelta, usoS, (d as { blancos?: unknown }).blancos);
        const soloDefN = pS && (motivoChoque(combateS!, pS, lanzadaSuelta(suelta, usoS), reaccionDe(d), 0) ?? motivoSoloDefensa(pS, usoS.efectos) ?? motivoNoAtaca(pS, esOfensiva(lanzadaSuelta(suelta, usoS)), reaccionDe(d)));
        if (soloDefN) throw new ErrorHerramienta(soloDefN);
        let avisoN: string | null = null;
        let espN: string[] = [];
        if (combateS && pS) {
          if (pS.invocacion && !clonS && !(pS.invocacion.ser && pS.invocacion.tecnicas?.includes(suelta.id))) throw new ErrorHerramienta(`${pS.nombre} es una invocación: solo lanza técnicas de su árbol o de su ficha.`);
          avisoN = accionEnCombate(pS, suelta.id, reaccionDe(d), usoS.nivel, false, pS, suelta.naturaleza);
          // Decisión de Ivan (13-12-2026): sin Chakra suficiente se lanza igual y cae inconsciente.
          const conCampoN = costeEnCombate(combateS, pS, lanzadaSuelta(suelta, usoS), usoS.chakra + costeDeDeclaradas(conS));
          usoS.chakra = conCampoN.coste;
          pagarChakra(pS, usoS.chakra);
          espN = [...conCampoN.notas, ...registrarTecnica(pS, lanzadaSuelta(suelta, usoS), { porTurno: usoS.porTurno, con: conS, combate: combateS, aliados: aliadosDe(combateS, (d as { aliados?: unknown }).aliados) })];
          despuesDeDeclarar(ctx, combateS, pS, reaccionDe(d));
          await guardarCombate(ctx, combateS);
        } else if (!combateS) await recordarCuracion(ctx, npc, usoS.efectos);
        const clonesN = combateS ? null : await recordarClones(ctx, npc, lanzadaSuelta(suelta, usoS));
        return {
          ...(clonesN ? { clones: clonesN } : {}),
          ...(cierreS ? { turnoCerrado: cierreS } : {}),
          npc,
          tecnica: `${suelta.nombre} (${suelta.id})${usoS.variante ? `, variante ${usoS.variante}` : ''}`,
          nivel: usoS.nivel,
          efectos: usoS.efectos.map(textoEfecto),
          ...(repartoS ? { reparto: repartoS } : {}),
          ...(usoS.golpes ? { golpes: `${usoS.golpes}: el daño es el de cada uno; resolver_ataque con cada uno, al mismo objetivo o a varios, ${usoS.golpes} en total` } : {}),
          coste: usoS.chakra,
          ...(pS ? { chakra: `${pS.chakra} / ${pS.chakraMax}` } : {}),
          ...(pS && pS.chakra === 0 ? { aviso: `${pS.nombre} se queda sin Chakra: inconsciente (normas 13.2).` } : {}),
          ...(avisoN ? { restriccion: avisoN } : {}),
          ...(espN.length ? { especialidades: espN } : {}),
        };
      }
      const t0 = await tecnicaParaUso(ctx.rutaDocs, texto(d.id, 'id'), true);
      if ('motivo' in t0) throw new ErrorHerramienta(t0.motivo);
      const combate = combateDe(ctx);
      const p = combate ? buscarParticipante(combate, npc) : undefined;
      // Un clon sólido (clones.ts) lucha con lo que sabe su dueño: la ficha del NPC o la del PJ.
      const dueñoClon = combate && p && luchaConLoDeSuDueno(p) ? quienPaga(combate, p) : undefined;
      const deClon = dueñoClon?.esPJ ? ctx.partida.ficha : null;
      const conFicha = (dueñoClon?.nombre ?? npc).toLowerCase();
      const fichaNPC = (ctx.estado.npcs.find((x) => x.nombre.toLowerCase() === conFicha)?.ficha ?? {}) as Record<string, unknown>;
      const t1 = segunSexo(t0, deClon ? sexoDe(((deClon.datos as { basicos?: { sexoGenero?: unknown } } | null)?.basicos ?? {}).sexoGenero) : (sexoDe(fichaNPC.sexo) ?? sexoDe(fichaNPC.descripcion)));
      if ('motivo' in t1) throw new ErrorHerramienta(t1.motivo);
      const t = conVariante(t1, d.variante, deClon ? await especialidadesDelPJ(deClon.datos, ctx.rutaDocs) : p?.especialidades ?? (await especialidadesDeNPC(fichaNPC, ctx.rutaDocs)), vaFundido(combate ?? undefined, p));
      const elegidas = mejorasPedidas(t, enteros(d.mejoras, 'mejoras'));
      if ('motivo' in elegidas) throw new ErrorHerramienta(elegidas.motivo);
      if (p?.esPJ) throw new ErrorHerramienta('Para el PJ usa usar_tecnica.');
      // Su primera acción nueva de esta respuesta cierra antes el turno (Ivan, 18-12-2026).
      // Con Honō No Renkei apoya un Katon ya lanzado: no cierra el turno.
      const hono = t.variante === HONO ? motivoHono(combate, p, aliadosDe(combate, d.aliados), elegidas.length) : null;
      if (hono) throw new ErrorHerramienta(hono);
      const cierreP = combate && p ? await antesDeDeclarar(ctx, combate, p, reaccionDe(d) || t.variante === HONO || sigueEnLoSuyo(t.tecnica.id, separarVentajas(declaradas(d.con)).con), t.tecnica.id) : null;
      const guardado = ctx.estado.npcs.find((n) => n.nombre.toLowerCase() === npc.toLowerCase());
      const atr = (p && atributosEnCombate(p)) ?? numerosDe(guardado?.ficha.combate)?.atributos ?? numerosDe(d.numeros)?.atributos;
      if (!atr) throw new ErrorHerramienta(`No tengo la ficha de «${npc}»: pasa sus atributos y su cuerpo en «numeros».`);
      const { con: conD, ...ventajasN } = separarVentajas(declaradas(d.con));
      let conN = (d.objetos as unknown[] | undefined)?.length ? conD : conDominio(p, t.tecnica.id, conD);
      const pildoraN = esPildora(t.tecnica.id) ? await pildoraDe(ctx, p ?? undefined, d.variante, conN, elegidas.length) : null;
      if (pildoraN) conN = [];
      if (conN.length && !p) throw new ErrorHerramienta('Las especialidades que se declaran («con») solo cuentan en combate.');
      // Invocaciones (Ivan, 14 y 16-12-2026): sus técnicas van ligadas a su ficha. Los jefes,
      // las ramas, especialidades y técnicas propias de ella y los Senpō de su familia; las normales, las de su árbol de invocación que tenga su invocador.
      const pagador = combate && p ? quienGasta(combate, p) : p;
      const enFichaClon = deClon ? comprobarEnFicha(deClon.datos, t, elegidas.map((m) => m.indice)) : null;
      const noEsDeClon = p ? motivoTecnicaDeClon(p, t.tecnica.id) : null;
      if (noEsDeClon) throw new ErrorHerramienta(noEsDeClon);
      if (enFichaClon && 'motivo' in enFichaClon) throw new ErrorHerramienta(enFichaClon.motivo);
      if (p?.invocacion) {
        const jefe = p.invocacion.jefe ? await fichaDeJefe(ctx.rutaDocs, p.invocacion.jefe) : undefined;
        const mal = motivoTecnicaDeInvocacion(
          p.invocacion,
          { id: t.tecnica.id, nombre: t.tecnica.nombre, documento: t.documento, arbol: t.arbolAcademia, rama: t.rama, mejoras: elegidas.map((m) => m.nombre) },
          jefe,
        );
        if (mal) throw new ErrorHerramienta(mal);
        if (!p.invocacion.jefe && !p.invocacion.ser && !luchaConLoDeSuDueno(p) && pagador?.esPJ) {
          const enFicha = comprobarEnFicha(ctx.partida.ficha?.datos, t, elegidas.map((m) => m.indice));
          if ('motivo' in enFicha) throw new ErrorHerramienta(enFicha.motivo);
        }
      }
      if (p) {
        const mal = motivoDeclaradas(p, { id: t.tecnica.id, naturaleza: t.datos.naturaleza }, conN) ?? motivoManiobra(combate!, p, t.tecnica.id, conN);
        if (mal) throw new ErrorHerramienta(mal);
        const cd = declaradaIgnoraCooldown(p, t.tecnica.id, conN) || (esTaiso(t.tecnica.id, t.variante) && puedeTaiso(combate!, p)) ? null : motivoCooldown(p, t.tecnica.id, combate!);
        if (cd) throw new ErrorHerramienta(cd);
        const kw = t.tecnica.id === ID_KAWARIMI ? motivoKawarimi(p, combate!.turno) : null;
        if (kw) throw new ErrorHerramienta(kw);
        const sprint = TAI_ATARI.test(t.efecto) ? motivoTaiAtari(p) : null;
        if (sprint) throw new ErrorHerramienta(sprint);
        const req = motivoRequisito(p, t.datos.requisito, t.tecnica.nombre) ?? motivoReparar(combate!, p, t.tecnica.id, t.variante) ?? motivoIdo(combate!, p, t.tecnica.id) ?? motivoNinken(combate!, p, t.tecnica.id, t.variante) ?? motivoTsuga(combate!, p, t.tecnica.id, t.variante) ?? motivoVirus(combate!, p, t.tecnica.id) ?? motivoSumar(combate!, p, t.tecnica.id) ?? motivoAgua(combate!, p, t.tecnica.id, fuentesQueGasta(conN)) ?? motivoOla(combate!, p, t.tecnica.id, t.variante, fuentesQueGasta(conN)) ?? motivoDragones(combate!, p, t.tecnica.id, t.variante) ?? motivoSatetsu(combate!, p, t.tecnica.id, t.variante, typeof d.cantidad === 'number' ? d.cantidad : undefined) ?? motivoGigante(combate!, p, { id: t.tecnica.id, nombre: t.tecnica.nombre, naturaleza: t.datos.naturaleza }, aliadosDe(combate, d.aliados)) ?? motivoSelloDeSangre(p, t.efecto, t.tecnica.nombre) ?? motivoInsectos(combate!, p, t.tecnica.id) ?? motivoExplorador(p, t.tecnica.id, t.variante) ?? motivoVasija(p, t.tecnica.id, t.variante) ?? motivoRinkaichu(combate!, p, t.tecnica.id) ?? motivoReina(p, t.tecnica.id, t.variante, sitioPedido(combate!, p, d)) ?? motivoAbura(combate!, p, t.tecnica.id) ?? motivoNieve(combate!, p, t.tecnica.id) ?? motivoClima(combate!, p, t.tecnica.id) ?? motivoTerreno(p, t.tecnica.id, t.variante) ?? motivoSer(combate!, p, t.tecnica.id, t.variante) ?? motivoSellos(p, { id: t.tecnica.id, naturaleza: t.datos.naturaleza, variante: t.variante }, conN, combate!.turno) ?? motivoSanpo(combate!, p, t.tecnica.id, aliadosDe(combate, d.aliados)) ?? motivoNiji(combate!, p, t.tecnica.id, aliadosDe(combate, d.aliados)) ?? motivoTensei(p, t.tecnica.id, t.variante, aliadosDe(combate, d.aliados));
        if (req) throw new ErrorHerramienta(req);
      }
      const topeClon = deClon ? nivelMaxTecnica(nivelPorExp(deClon.exp)) : undefined;
      const uso = usoDeTecnica(t, elegidas, 'activar', atr, enFichaClon?.arboles ?? [], 0, topeClon);
      const mejoraN = 'motivo' in uso ? 0 : dañoDeMejoras(t, uso, atr, elegidas.length);
      if ('motivo' in uso) throw new ErrorHerramienta(uso.motivo);
      const piton = p ? motivoPiton(p, t.tecnica.id, elegidas.map((m) => m.nombre)) : null;
      if (piton) throw new ErrorHerramienta(piton);
      // Medidores de clan del NPC (Ivan, 18-12-2026), igual que los del PJ.
      let notaCantidadN: string | null = null;
      const unidadesN = p?.rinkaichu && t.tecnica.id === HOI ? null : unidadDe(t.datos.coste.texto, uso.efectos, t.tecnica.id);
      const gordN = p && combate && !mismoNikudan(p, t.tecnica.id, t.variante) && t.tecnica.id.startsWith('AKIM') && ((d.cantidad !== undefined && d.cantidad !== null) || pideGordura(p, t, uso.efectos)) ? p.recursos?.Gordura : undefined;
      if (gordN) {
        const g = ponerGordura(p!, t.tecnica.id, uso, entero(d.cantidad ?? 1, 'cantidad'), t.variante);
        conN = conChoBubun(conN, g.deMas);
        notaCantidadN = g.nota;
      } else {
        const hidN = combate && unidadesN === 'punto de hidratacion' ? p?.recursos?.Hidratación : undefined;
        const vivosN = combate && unidadesN === 'enjambre' ? p?.recursos?.Enjambres : undefined;
        if (vivosN && (enjambresListos(p) ?? vivosN.valor) <= 0) throw new ErrorHerramienta(vivosN.fuera || p!.cambiaEnjambres ? motivoEnjambres(p!, 1)! : `${p!.nombre} no tiene enjambres vivos.`);
        if (vivosN) (uso as { enjambres?: number }).enjambres = d.cantidad === undefined || d.cantidad === null ? 1 : entero(d.cantidad, 'cantidad');
        notaCantidadN = aplicarCantidad(t, uso, d.cantidad, hidN ? hidN.valor : vivosN ? (enjambresListos(p) ?? vivosN.valor) : null, d.blancos, Infinity, !!combate?.mapa);
        if (hidN) {
          const n = d.cantidad === undefined || d.cantidad === null ? 1 : entero(d.cantidad, 'cantidad');
          gastarRecurso(p!, 'Hidratación', n);
          notaCantidadN = `${n} de Hidratación invertida (le quedan ${hidN.valor})`;
        }
      }
      const objN = nombresDeObjetos(d.objetos);
      let armasN: ArmasDeUso | null = null;
      let repiteN: ReturnType<typeof segundoLanzamiento> = null;
      if (objN.length) {
        // El clon del PJ usa las armas que lleva el PJ.
        const invClon = deClon ? (await compradorDe(ficha(ctx), ctx.rutaDocs)).inventario : null;
        armasN = await armasDeUso(ctx.rutaDocs, objN, t.tecnica.id, atr, uso.nivel, elegidas.length > 0, invClon, p?.especialidades ?? [], armasForjadas(p ?? undefined), selloClavado(d) || (!!deClon && selloDelPlan(combate!, t.tecnica.id, p!.nombre) === 'clavado'), { nombre: deClon ? deClon.nombre : (p?.nombre ?? npc), p, ...deLaTecnica(t, uso.efectos), ...(combate ? { turno: combate.turno } : {}), ...ventajasN, ...(ventajasN.ventaja || !deClon ? {} : { ventaja: ventajaDelPlan(combate!, t.tecnica.id, p!.nombre) }) });
        comprobarArmas(combate, p, pagador, t.tecnica.id, reaccionDe(d), armasN);
        // Lo que su dueño lleva ya atado también lo usa el clon.
        const conLoSuyo = p && dueñoClon ? { ...p, atadas: dueñoClon.atadas } : p;
        const sinTiempo = combate && conLoSuyo && conLoSuyo.trampaDisparada === undefined ? motivoAtar(conLoSuyo, armasN.conAtado) : null;
        if (sinTiempo) throw new ErrorHerramienta(sinTiempo);
        uso.nivel += armasN.nivelExtra;
        if (uso.nivel > NIVEL_MAXIMO_JUTSU) throw new ErrorHerramienta(`Con tantas armas el jutsu sería de nivel ${uso.nivel}; el máximo es ${NIVEL_MAXIMO_JUTSU} (normas 13.3).`);
        uso.efectos = sumarEfectos([uso.efectos, armasN.efectos]);
        uso.chakra += armasN.chakra;
        if (combate && p && t.tecnica.id === KAGE_SHURIKEN) repiteN = segundoLanzamiento(combate, p);
        if (repiteN) Object.assign(uso, { nivel: repiteN.nivel, efectos: repiteN.efectos, chakra: repiteN.coste });
        if (deClon && armasN.inventario) await guardarInventario(ctx, ficha(ctx), armasN.inventario);
      } else sinArmas(t.tecnica.id, ventajasN.ventaja);
      const soloDefP = p && (motivoChoque(combate!, p, lanzada(t, { ...uso, arma: armasN?.modo }), reaccionDe(d), mejoraN) ?? motivoSoloDefensa(p, uso.efectos) ?? motivoNoAtaca(p, esOfensiva(lanzada(t, uso)), reaccionDe(d)));
      if (soloDefP) throw new ErrorHerramienta(soloDefP);
      let avisoP: string | null = null;
      let espP: string[] = [];
      let espRepartoN: string | null = null;
      let gratisP: string | null = null;
      if (combate && p) {
        const deTrampa = p.trampaDisparada !== undefined;
        avisoP = accionEnCombate(p, t.tecnica.id, reaccionDe(d), uso.nivel, false, pagador!, t.datos.naturaleza, conN, t.variante);
        uso.chakra = costeRedistribuido(p, t.tecnica.id, costeDeComer(p, t.tecnica.id, uso.chakra, elegidas.length) + costeChoBubun(conN, t) + costeDeDeclaradas(conN));
        // Decisión de Ivan (13-12-2026): sin Chakra suficiente se lanza igual y cae inconsciente.
        gratisP = gratisPorEspecialidad(p, t.tecnica.id);
        if (gratisP || sigueGirando(p, t.tecnica.id) || mismoNikudan(p, t.tecnica.id, t.variante)) uso.chakra = 0;
        if (esReparar(t.tecnica.id, t.variante)) (uso as { unidades?: number }).unidades = uso.chakra = costeDeReparar(combate, p, (uso as { unidades?: number }).unidades);
        const conCampoP = costeEnCombate(combate, p, { naturaleza: t.datos.naturaleza, ...(t.elemento ? { elemento: t.elemento } : {}) }, costeDeSanpo(combate, p, t.tecnica.id, uso.chakra, aliadosDe(combate, d.aliados)));
        uso.chakra = conCampoP.coste;
        // Kikou, Shishi Gekko, Nagai Kugi y Tenrou miran el nivel del árbol, si la ficha del NPC lo dice.
        const arbol = arbolQueCuenta(t.tecnica.id);
        const nivelArbol = arbol ? nivelDelArbolNPC(fichaNPC, arbol) : 0;
        const repartoP = pagarConInvocacion(combate!, p, t.datos.coste.texto, cantidadDe(d.cantidad), uso.chakra);
        const mediasP = pagaAMedias(combate, p, t.tecnica.id, t.variante);
        const mediasPSuyo = parteDelGatsuga(uso.chakra, mediasP.length);
        if (!repartoP) pagarChakra(pagador!, uso.chakra - mediasPSuyo * mediasP.length); // la normal gasta el Chakra de su invocador; el jefe, el suyo
        else espRepartoN = repartoP;
        espP = registrarTecnica(p, { ...lanzada(t, { ...uso, mejoras: elegidas, mejoraDaño: mejoraN, arma: armasN?.modo, deArmas: armasN?.deArmas, clava: armasN?.clava, explosivo: armasN?.explosivo || t.tecnica.id === 'EMAK102E', ...loAtado(armasN), ...(armasN?.lanzadas ? { proyectiles: armasN.lanzadas.length, arrojadas: armasN.lanzadas } : {}), forjadas: armasN?.forjadas }, atributosEnCombate(p)), ...(nivelArbol ? { nivelArbol } : {}) }, { porTurno: turnoDe(t, d.cantidad), con: conN, combate, aliados: aliadosDe(combate, d.aliados) });
        // Después de declararlo: si se queda sin Chakra, ya ha salido con él.
        for (const x of mediasPSuyo ? mediasP : []) {
          pagarChakra(x, mediasPSuyo);
          espP = [...espP, `${x.nombre} paga su parte: ${mediasPSuyo} de Chakra (${x.chakra} / ${x.chakraMax})`];
        }
        if (dueñoClon?.atadas) p.atadas = dueñoClon.atadas;
        if (armasN) espP = [...espP, ...usarLasArmas(combate, p, pagador!, t.tecnica.id, reaccionDe(d), armasN, uso.chakra, repiteN)];
        if (armasN?.mecanismo) await gastarKit(ctx, p);
        const atado = armasN && !deTrampa ? pagarAtado(p, armasN.conAtado) : null;
        if (dueñoClon) {
          dueñoClon.atadas = p.atadas;
          delete p.atadas;
        }
        if (atado) espP = [...espP, atado];
        if (TAI_ATARI.test(t.efecto)) espP = [...espP, cargarTaiAtari(p, t.tecnica.id, t.tecnica.nombre)];
        if (espRepartoN) espP = [...espP, espRepartoN];
        espP = [...conCampoP.notas, ...espP];
        despuesDeDeclarar(ctx, combate, p, reaccionDe(d));
        if (gratisP) for (const m of p.mantenidas) if (m.id === t.tecnica.id) m.porTurno = 0; // tampoco cuesta mantenerla
        if (pildoraN) espP = [...espP, ...tomarPildora(p, pildoraN.color, pildoraN.especialidad)];
        if (p.muerto) await marcarMuerto(ctx, p.nombre);
        await guardarCombate(ctx, combate);
      } else if (!combate && t.tecnica.id === 'TENR102E' && normalizar(t.variante ?? '') === 'tensei') {
        espP = [await tenseiSinCombate(ctx, guardado?.nombre ?? npc, numerosDe(guardado?.ficha.combate) ?? numerosDe(d.numeros), d.aliados)];
      } else if (!combate) await recordarCuracion(ctx, guardado?.nombre ?? npc, uso.efectos);
      const clonesP = combate ? null : await recordarClones(ctx, guardado?.nombre ?? npc, lanzada(t, { ...uso, mejoras: elegidas }));
      return {
        ...(clonesP ? { clones: clonesP } : {}),
        ...(cierreP ? { turnoCerrado: cierreP } : {}),
        npc: p?.nombre ?? npc,
        tecnica: `${t.tecnica.nombre} (${t.tecnica.id})`,
        ...(t.datos.requisito ? { requisito: t.datos.requisito } : {}),
        nivel: uso.nivel,
        efectos: uso.efectos.map(textoEfecto),
        coste: uso.chakra,
        ...(pagador ? { chakra: `${pagador.chakra} / ${pagador.chakraMax}${pagador !== p ? ` (de ${pagador.nombre})` : ''}` } : {}),
        ...(pagador && pagador.chakra === 0 ? { aviso: `${pagador.nombre} se queda sin Chakra: inconsciente (normas 13.2).` } : {}),
        ...(avisoP ? { restriccion: avisoP } : {}),
        ...(espP.length ? { especialidades: espP } : {}),
        ...(notaCantidadN ? { cantidad: notaCantidadN } : {}),
        ...(armasN?.notas.length ? { objetos: { narrar: armasN.notas } } : {}),
      };
    },
  };

  const empezar: Herramienta = {
    definicion: {
      name: 'empezar_mision',
      description:
        'Empieza una misión (normas 4). Solo puede haber una a la vez. Un PJ de rango Academia solo puede hacer la misión de academia (tipo ACADEMIA, rango E, normas 4.1). Para el resto, tipo NORMAL y el rango que decidas antes de empezar. objetivo: de qué va la historia («pasar la prueba del sobre de Naoki»). final: cuándo termina, sea éxito o fracaso («cuando el equipo consiga el sobre o se acabe el plazo al anochecer»). Los verás en <mision> cada turno: cuando se llegue a ese final, cierra la misión en esa misma respuesta (normas 1.7).',
      input_schema: esquema({
        tipo: { type: 'string', enum: ['ACADEMIA', 'NORMAL'] },
        rango: { type: 'string', enum: ['E', 'D', 'C', 'B', 'A', 'A+', 'S'] },
        objetivo: { type: 'string' },
        final: { type: 'string' },
      }),
      strict: true,
    },
    async ejecutar(e) {
      const f = ficha(ctx);
      const { tipo, rango, objetivo, final } = (e ?? {}) as { tipo?: string; rango?: string; objetivo?: unknown; final?: unknown };
      // Objetivo y final de la historia (decisión de Ivan, 29-12-2026): para que el narrador sepa cuándo cerrarla.
      const historia = typeof objetivo === 'string' && typeof final === 'string' && objetivo.trim() && final.trim() ? { objetivo: objetivo.trim(), final: final.trim() } : undefined;
      if (ctx.estado.mision) throw new ErrorHerramienta('Ya hay una misión en curso: solo se puede hacer una a la vez (normas 4.2)');
      const r = MISION_PRISMA[rango ?? ''];
      if (!r || (tipo !== 'ACADEMIA' && tipo !== 'NORMAL')) throw new ErrorHerramienta('Tipo o rango no válidos');
      if (f.rango === 'ACADEMIA' && (tipo !== 'ACADEMIA' || r !== 'E')) {
        throw new ErrorHerramienta('Un PJ de rango Academia empieza por la misión de academia, de rango E (normas 4.1)');
      }
      if (f.rango !== 'ACADEMIA' && tipo === 'ACADEMIA') throw new ErrorHerramienta('La misión de academia solo se hace una vez (normas 4.1)');
      ctx.estado.mision = await ctx.sesion.empezarMision(ctx.partida.id, tipo as TipoMision, r);
      ctx.partida.misionActiva = { enPausaExamen: false };
      if (historia) {
        ctx.estado.mision.estado = { ...ctx.estado.mision.estado, historia };
        await ctx.sesion.actualizarMision(ctx.estado.mision.id, { estado: ctx.estado.mision.estado });
      }
      if (tipo === 'ACADEMIA') {
        // Presentación, lección de Claude sensei y examen (leccion.ts; Ivan, 26-12-2026).
        ctx.estado.mision.estado = { ...ctx.estado.mision.estado, academia: { fase: 'presentacion' } };
        await ctx.sesion.actualizarMision(ctx.estado.mision.id, { estado: ctx.estado.mision.estado });
      }
      return { empezada: true, tipo, rango, fecha: fechaMundo(ctx.partida) };
    },
  };

  const rangoMision: Herramienta = {
    definicion: {
      name: 'cambiar_rango_mision',
      description: 'Cambia el rango de la misión en curso si la historia la hace más fácil o más difícil (normas 4). Se cobra el rango final. La misión de academia es siempre de rango E.',
      input_schema: esquema({ rango: { type: 'string', enum: ['E', 'D', 'C', 'B', 'A', 'A+', 'S'] }, motivo: { type: 'string' } }),
      strict: true,
    },
    async ejecutar(e) {
      const m = ctx.estado.mision;
      if (!m) throw new ErrorHerramienta('No hay ninguna misión en curso');
      if (m.tipo === 'ACADEMIA') throw new ErrorHerramienta('La misión de academia es siempre de rango E (normas 4.1)');
      if (m.tipo === 'APRENDIZAJE') throw new ErrorHerramienta('El rango de una misión de aprendizaje lo fija la tabla de normas 11; no se cambia.');
      const r = MISION_PRISMA[String((e as { rango?: unknown })?.rango ?? '')];
      if (!r) throw new ErrorHerramienta('Rango no válido');
      await ctx.sesion.actualizarMision(m.id, { rangoFinal: r });
      m.rangoFinal = r;
      return { rango: MISION_MOTOR[r] };
    },
  };

  const terminar: Herramienta = {
    definicion: {
      name: 'terminar_mision',
      description:
        'Termina la misión en curso cuando tú decides que la historia acaba (normas 4). El motor calcula y da la recompensa del rango final: EXP y Ryos (4.2), la misión de academia da además el rango Genin y su equipo (4.1, 15.2). La de academia no se puede fracasar ni abandonar. La de aprendizaje da la mitad de la EXP y ningún Ryo; con éxito el motor apunta en la ficha lo aprendido y, con éxito o fracaso, el contador de aprendizaje vuelve a 0 (normas 11). El resumen es obligatorio y lo verá el jugador en su diario: en 3 a 6 frases, qué pasó, qué decidió el PJ, qué NPC cambiaron con él y qué queda abierto, sin revelar nada que el PJ no sepa. Lo secreto (cómo avanzan los ganchos, planes de los NPC) va en notasSecretas, que solo leerás tú al empezar la próxima sesión. Después cuenta en la narración el rango final y la recompensa.',
      input_schema: esquema({
        resultado: { type: 'string', enum: ['exito', 'fracaso', 'abandono'] },
        resumen: { type: 'string', description: 'Para el diario del jugador, sin secretos' },
        notasSecretas: { type: 'string', description: 'Solo para ti; vacío si no hay nada' },
      }),
      strict: true,
    },
    async ejecutar(e) {
      const f = ficha(ctx);
      const m = ctx.estado.mision;
      if (!m) throw new ErrorHerramienta('No hay ninguna misión en curso');
      const { resultado, resumen, notasSecretas } = (e ?? {}) as { resultado?: string; resumen?: unknown; notasSecretas?: unknown };
      const secretas = typeof notasSecretas === 'string' ? notasSecretas.trim() : '';
      if (resultado !== 'exito' && resultado !== 'fracaso' && resultado !== 'abandono') throw new ErrorHerramienta('Resultado no válido');
      const textoResumen = typeof resumen === 'string' ? resumen.trim() : '';
      if (textoResumen.length < 80) {
        throw new ErrorHerramienta('Falta el resumen de la misión (3 a 6 frases): qué pasó, qué decidió el PJ, qué NPC cambiaron y qué queda abierto. Sin él no se cierra.');
      }
      const academia = m.tipo === 'ACADEMIA';
      if (academia && resultado !== 'exito') throw new ErrorHerramienta('La misión de academia no se puede fracasar ni abandonar (normas 4.1)');
      const fase = academiaDe(m)?.fase;
      if (fase && fase !== 'examen') throw new ErrorHerramienta('Antes tiene que hacer el examen: al acabar la presentación, empezar_examen.');
      if (fase && combateDe(ctx)) throw new ErrorHerramienta('El examen sigue: cuando le quite la bandana al muñeco, termina antes el combate con terminar_combate.');
      if (fase) await devolverKunais(ctx);
      const aprendizaje = m.tipo === 'APRENDIZAJE';
      const objetivo = aprendizaje ? (m.objetivoAprendizaje as ObjetivoAprendizaje | null | undefined) : null;
      if (aprendizaje && !objetivo) throw new ErrorHerramienta('La misión de aprendizaje no tiene objetivo guardado');
      const rangoFinal = m.rangoFinal ?? m.rangoInicial;
      // Normas 4.2 y 11: la de aprendizaje da la mitad de la EXP y ningún Ryo.
      const premio = academia
        ? recompensaAcademia()
        : aprendizaje
          ? recompensaAprendizaje(MISION_MOTOR[rangoFinal], resultado)
          : recompensaMision(MISION_MOTOR[rangoFinal], resultado);

      // Normas 8.1: cada nivel que se sube da 15 puntos de atributo, 1 de cuerpo y 1 nivel de rama gratis.
      const nivelAntes = nivelPorExp(f.exp);
      const exp = f.exp + premio.exp;
      const nivelDespues = nivelPorExp(exp);
      const pend = { atributo: 0, cuerpo: 0, ramaGratis: 0, ...((f.pendientes as Record<string, number>) ?? {}) };
      for (let n = nivelAntes + 1; n <= nivelDespues; n++) {
        const p = premioDeNivel(n);
        pend.atributo += p.puntosAtributo;
        pend.cuerpo += p.puntosCuerpo;
        pend.ramaGratis += p.nivelRamaGratis;
      }
      let datos = { ...((f.datos as Record<string, unknown>) ?? {}) };
      // Normas 11: al aprobar, lo aprendido entra en la ficha (con las mejoras elegidas en el formulario).
      if (aprendizaje && objetivo && resultado === 'exito') {
        if (!ctx.rutaDocs) throw new ErrorHerramienta('No se pueden leer los documentos de técnicas');
        datos = await datosTrasAprender(datos, objetivo, ctx.rutaDocs);
      }
      // Normas 4.3 y 11: cada aprendizaje (con éxito o fracaso) consume 30 días del mundo; si entra la estación
      // de su cumpleaños, el PJ cumple un año más.
      let fecha: { diaMundo: number; estacionMundo: EstacionMundo; anioMundo: number } | undefined;
      let cumple = 0;
      let estacionesNuevas: string[] = [];
      if (aprendizaje && resultado !== 'abandono') {
        const av = avanzarFecha({ dia: ctx.partida.diaMundo, estacion: ctx.partida.estacionMundo as EstacionMundo, anio: ctx.partida.anioMundo }, DIAS_APRENDIZAJE);
        fecha = { diaMundo: av.fecha.dia, estacionMundo: av.fecha.estacion, anioMundo: av.fecha.anio };
        estacionesNuevas = av.estacionesNuevas.map((x) => x.estacion);
        const basicos = { ...((datos.basicos as Record<string, unknown>) ?? {}) };
        cumple = cumpleanosPasados(av, typeof basicos.estacionCumple === 'string' ? basicos.estacionCumple : '');
        const edad = Number(basicos.edad);
        if (cumple && Number.isFinite(edad)) datos = { ...datos, basicos: { ...basicos, edad: edad + cumple } };
      }
      let rango = f.rango;
      if (academia) {
        // Normas 4.1 y 15.2: pasa a Genin y recibe su equipamiento.
        rango = 'GENIN';
        datos.rangosRecorridos = [...new Set([...((datos.rangosRecorridos as string[]) ?? ['Academia']), 'Genin'])];
        datos.inventario = [...((datos.inventario as unknown[]) ?? []), 'Bandana Ninja', 'Porta-Kunais', 'Porta-Utilidades Ninja'];
      }
      // Normas 13.10: al terminar la misión se recuperan todos los PV y el Chakra.
      const barras = calcularEstado({ ...ctx.partida, ficha: f }).barras!;
      const recuperado = { vidaActual: barras.vidaMax, chakraActual: barras.chakraMax };
      // Normas 11: tras una de aprendizaje (con éxito o fracaso) el contador vuelve a 0.
      const contador = aprendizaje
        ? resultado === 'abandono'
          ? ctx.partida.contadorAprendizaje
          : contadorTrasAprendizaje()
        : actualizarContador(ctx.partida.contadorAprendizaje, { tipo: academia ? 'academia' : 'normal', resultado });
      await ctx.sesion.terminarMision(ctx.partida.id, m.id, {
        resultado: resultado === 'exito' ? 'EXITO' : resultado === 'fracaso' ? 'FRACASO' : 'ABANDONO',
        rangoFinal,
        ficha: { exp, ryos: f.ryos + premio.ryos, rango, pendientes: pend, datos, ...recuperado },
        contadorAprendizaje: contador,
        ...(fecha ? { fecha } : {}),
        resumen: textoResumen,
        notasSecretas: secretas,
        recompensa: { exp: premio.exp, ryos: premio.ryos, fechaMundo: fechaMundo(ctx.partida), ...(academia ? { nuevoRango: 'Genin' } : {}) },
      });
      ctx.estado.diario.push({
        tipo: m.tipo,
        rangoFinal,
        resultado: resultado === 'exito' ? 'EXITO' : resultado === 'fracaso' ? 'FRACASO' : 'ABANDONO',
        resumen: textoResumen,
        notasSecretas: secretas,
        recompensa: { exp: premio.exp, ryos: premio.ryos, fechaMundo: fechaMundo(ctx.partida) },
        terminadaEn: new Date().toISOString(),
      });
      ctx.estado.historia = [];
      Object.assign(f, { exp, ryos: f.ryos + premio.ryos, rango, pendientes: pend, datos, ...recuperado });
      ctx.partida.contadorAprendizaje = contador;
      if (fecha) Object.assign(ctx.partida, fecha);
      ctx.partida.misionActiva = null;
      ctx.estado.mision = null;
      return {
        terminada: true,
        rangoFinal: MISION_MOTOR[rangoFinal],
        recompensa: { exp: premio.exp, ryos: premio.ryos },
        ...(academia ? { nuevoRango: 'Genin', equipo: ['Bandana Ninja', 'Porta-Kunais', 'Porta-Utilidades Ninja'] } : {}),
        ...(aprendizaje && objetivo
          ? resultado === 'exito'
            ? { aprendido: textoObjetivo(objetivo) }
            : { noAprendido: `No aprende ${textoObjetivo(objetivo)}; la compra queda pendiente (normas 11).` }
          : {}),
        ...(fecha
          ? {
              fechaMundo: `Pasan 30 días: ahora es ${fechaMundo(ctx.partida)} (normas 11).`,
              ...(estacionesNuevas.length ? { estacionNueva: `Empieza una estación nueva (${estacionesNuevas.join(', ').toLowerCase()}); aplica lo que dependa de ello (normas 4.3).` } : {}),
              ...(cumple ? { cumpleanos: `El PJ cumple años: ya tiene ${(datos.basicos as Record<string, unknown>).edad}.` } : {}),
            }
          : {}),
        ...(nivelDespues > nivelAntes
          ? { subeDeNivel: nivelDespues, aviso: 'Dile al jugador que antes de la próxima sesión tiene que repartir sus puntos nuevos en «Ficha de personaje».' }
          : {}),
      };
    },
  };

  const npc: Herramienta = {
    definicion: {
      name: 'guardar_npc',
      description:
        'Guarda o actualiza un NPC importante (normas 16) para recordarlo entre sesiones: compañeros, maestros, rivales, familiares, villanos, los que piden los orígenes del PJ. Su Vínculo inicial lo pone el motor según su papel (16.1). La ficha y las notas nunca las ve el jugador.',
      input_schema: esquema({
        nombre: { type: 'string' },
        papel: { type: 'string', enum: PAPELES },
        rango: { type: 'string', enum: RANGOS_NPC },
        descripcion: { type: 'string', description: 'Quién es, personalidad, motivaciones y relación con el PJ' },
        notas: { type: 'string', description: 'Secretos, planes, nivel y técnicas: solo para ti' },
        conocido: { type: 'boolean', description: 'true si el PJ ya lo conoce; false si aún no ha aparecido ante él (por ejemplo, un villano que preparas)' },
        sexo: { type: 'string', enum: ['masculino', 'femenino'], description: 'Algunas técnicas cambian según el sexo de quien las lanza (Kamizuru)' },
        alias: { type: 'array', items: { type: 'string' }, description: 'Cómo le llama el PJ o la gente además de su nombre («papá», «el viejo», «sensei», «la Quinta»): el servidor lo usa para pasarte su ficha cuando se le nombra' },
        combate: { ...ESQUEMA_NUMEROS, description: 'Atributos (0-100) y cuerpo de su ficha (normas 16), para que el motor lo use en combate. Pásalo si puede combatir.' },
        pacto: {
          type: 'string',
          description:
            'Solo para papel titular_pacto: la familia cuyo pacto tiene y enseña (Gama, Serpientes, Babosas, Gatos, Arañas, Murciélagos, Lobos, Aves, Osos, Salamandras, Tortugas o Monos; normas 11). Sin esto no puede enseñar el pacto en una misión de aprendizaje.',
        },
      }, ['nombre', 'papel', 'rango', 'descripcion', 'notas', 'conocido']),
      strict: true,
    },
    async ejecutar(e) {
      const d = (e ?? {}) as Record<string, unknown>;
      const nombre = texto(d.nombre, 'nombre');
      const papel = d.papel as PapelNPC;
      if (!PAPELES.includes(papel)) throw new ErrorHerramienta('Papel no válido');
      const rango = d.rango as RangoShinobi;
      if (!RANGOS_NPC.includes(rango)) throw new ErrorHerramienta('Rango no válido');
      // Normas 1: el maestro del equipo es Jōnin como mínimo.
      if (papel === 'maestro_equipo' && ['ACADEMIA', 'GENIN', 'CHUNIN', 'TOKUBETSU_JONIN'].includes(rango)) {
        throw new ErrorHerramienta('El maestro del equipo es Jōnin como mínimo (normas 1)');
      }
      if (d.combate !== undefined && !numerosDe(d.combate)) {
        throw new ErrorHerramienta('«combate»: atributos de 0 a 100 y cuerpo de 1 o más (normas 6 y 16).');
      }
      const existente = ctx.estado.npcs.find((n) => n.nombre.toLowerCase() === nombre.toLowerCase());
      // Normas 11: cada pacto tiene un único titular.
      let pacto: string | null = typeof existente?.ficha.pacto === 'string' ? existente.ficha.pacto : null;
      if (typeof d.pacto === 'string' && d.pacto.trim()) {
        if (papel !== 'titular_pacto') throw new ErrorHerramienta('«pacto» solo vale para un NPC con papel titular_pacto.');
        const familias = ctx.rutaDocs ? await familiasDeInvocacion(ctx.rutaDocs) : [];
        const f = familias.find((x) => normalizar(x) === normalizar(String(d.pacto)));
        if (familias.length && !f) throw new ErrorHerramienta(`No hay ningún pacto «${d.pacto}». Son: ${familias.join(', ')}.`);
        const otro = ctx.estado.npcs.find((n) => n.nombre.toLowerCase() !== nombre.toLowerCase() && n.estado !== 'MUERTO' && typeof n.ficha.pacto === 'string' && normalizar(n.ficha.pacto) === normalizar(f ?? String(d.pacto)));
        if (otro) throw new ErrorHerramienta(`El pacto de ${f ?? d.pacto} ya tiene titular: ${otro.nombre} (normas 11).`);
        pacto = f ?? String(d.pacto).trim();
      }
      const guardado = await ctx.sesion.guardarNpc(ctx.partida.id, {
        nombre,
        papel,
        rango,
        vinculo: existente?.vinculo ?? vinculoInicial(papel),
        estado: existente?.estado ?? 'VIVO',
        ficha: {
          descripcion: texto(d.descripcion, 'descripcion'),
          notas: typeof d.notas === 'string' ? d.notas : '',
          conocido: d.conocido !== false,
          ...(existente?.ficha.amputaciones ? { amputaciones: existente.ficha.amputaciones } : {}),
          ...(numerosDe(d.combate) ? { combate: d.combate } : existente?.ficha.combate ? { combate: existente.ficha.combate } : {}),
          ...(pacto && papel === 'titular_pacto' ? { pacto } : {}),
          ...(d.sexo === 'masculino' || d.sexo === 'femenino' ? { sexo: d.sexo } : typeof existente?.ficha.sexo === 'string' ? { sexo: existente.ficha.sexo } : {}),
          ...(Array.isArray(d.alias) && d.alias.some((a) => typeof a === 'string' && a.trim())
            ? { alias: (d.alias as unknown[]).filter((a): a is string => typeof a === 'string' && Boolean(a.trim())).map((a) => a.trim()).slice(0, 6) }
            : Array.isArray(existente?.ficha.alias) ? { alias: existente.ficha.alias } : {}),
        },
      });
      ctx.estado.npcs = [guardado, ...ctx.estado.npcs.filter((n) => n.id !== guardado.id)];
      return { guardado: nombre, vinculo: guardado.vinculo, trato: tratoPorVinculo(guardado.vinculo) };
    },
  };

  const bingo: Herramienta = {
    definicion: {
      name: 'cambiar_bingo',
      description:
        'Cambia el Bingo (la fama) del PJ por un acto que la gente conoce (normas 9). Tú eliges el alcance del acto (9.5: irrelevante, aldea, pais = varias aldeas de su país, otros_paises, mundo), su gravedad (leve, media, grave) y si es bueno; el motor pone los puntos (tabla de Ivan, 13-12-2026: aldea 2/5/10, país 11/13/15, otros países 17/21/25, mundo 30/35/40). Fama e Impopularidad doblan los de alcance aldea (normas 7). Los actos muy graves solo restan y dejan marca (9.1). El motor aplica los topes por rango (9.3).',
      input_schema: esquema({
        alcance: { type: 'string', enum: ['irrelevante', 'aldea', 'pais', 'otros_paises', 'mundo'] },
        gravedad: { type: 'string', enum: ['leve', 'media', 'grave'] },
        bueno: { type: 'boolean' },
        motivo: { type: 'string' },
        muyGrave: { type: 'boolean' },
      }),
      strict: true,
    },
    async ejecutar(e) {
      const f = ficha(ctx);
      const d = (e ?? {}) as Record<string, unknown>;
      const alcance = d.alcance as AlcanceActo;
      const gravedad = d.gravedad as GravedadActo;
      if (!['irrelevante', 'aldea', 'pais', 'otros_paises', 'mundo'].includes(alcance)) throw new ErrorHerramienta('«alcance» no válido');
      if (!['leve', 'media', 'grave'].includes(gravedad)) throw new ErrorHerramienta('«gravedad» no válida');
      if (typeof d.bueno !== 'boolean') throw new ErrorHerramienta('Falta «bueno» (true o false)');
      texto(d.motivo, 'motivo');
      if (d.muyGrave === true && d.bueno) throw new ErrorHerramienta('Un acto muy grave solo resta (normas 9.1).');
      const rasgos = ((f.datos as { virtudesDefectos?: { nombre?: string }[] } | null)?.virtudesDefectos ?? []).map((x) => x?.nombre ?? '');
      const cambio = puntosBingo(alcance, gravedad, d.bueno, rasgos);
      let r;
      try {
        r = aplicarCambioBingo({ valor: f.bingo, marca: ctx.estado.marcaBingo }, cambio, RANGO_MOTOR[f.rango], { muyGrave: d.muyGrave === true });
      } catch (error) {
        throw new ErrorHerramienta(error instanceof Error ? error.message : 'Cambio de Bingo no válido');
      }
      await ctx.sesion.actualizarFicha(ctx.partida.id, { bingo: r.valor });
      if (r.marca !== ctx.estado.marcaBingo) await ctx.sesion.actualizarPartida(ctx.partida.id, { marcaBingo: r.marca });
      const recortado = r.valor !== f.bingo + cambio;
      f.bingo = r.valor;
      ctx.estado.marcaBingo = r.marca;
      return { cambio, bingo: r.valor, ...(recortado ? { nota: 'Recortado por el tope de su rango (normas 9.3)' } : {}) };
    },
  };


  const inventario: Herramienta = {
    definicion: {
      name: 'cambiar_inventario',
      description:
        'Cambia el inventario del PJ con el motor (normas 15; decisión de Ivan, 12-12-2026). gastar: usa unidades o usos (kunais lanzados, sellos explosivos, píldoras); el paquete que llega a 0 sale y libera espacio. perder: pierde objetos enteros (se rompen, se los quitan). recibir: objetos de objetos.md que el PJ encuentra o le dan; tienen que caber (15.1). El motor comprueba que lo lleva o que cabe; si falla, no cambia nada y lo cuentas así en la narración. Llámala cada vez que el PJ gaste, pierda o reciba un objeto.',
      input_schema: esquema({
        accion: { type: 'string', enum: ['gastar', 'perder', 'recibir'] },
        objeto: { type: 'string' },
        cantidad: { type: 'integer' },
        motivo: { type: 'string' },
      }),
      strict: true,
    },
    async ejecutar(e) {
      const f = ficha(ctx);
      if (!ctx.rutaDocs) throw new Error('Falta la carpeta de documentos');
      const d = (e ?? {}) as Record<string, unknown>;
      const accion = texto(d.accion, 'accion');
      const nombre = texto(d.objeto, 'objeto');
      const cantidad = entero(d.cantidad, 'cantidad');
      texto(d.motivo, 'motivo');
      const fp = f as unknown as Parameters<typeof compradorDe>[0];
      const antes = await compradorDe(fp, ctx.rutaDocs);
      const { equipo } = await inventarioDe((f.datos as Record<string, unknown> | null)?.inventario, ctx.rutaDocs);
      let inv;
      let nombreFinal = nombre;
      try {
        if (accion === 'gastar') inv = gastarUnidades(antes.inventario, nombre, cantidad);
        else if (accion === 'perder') inv = perderObjetos(antes.inventario, nombre, cantidad);
        else if (accion === 'recibir') {
          if (cantidad > 10) throw new Error('Como mucho 10 de golpe.');
          const o = buscarArma(await catalogoDeUso(ctx.rutaDocs), nombre);
          if (!o) throw new Error(`«${nombre}» no está en objetos.md: solo se reciben objetos del catálogo. Lo demás va en la narración o en una nota <anotar>.`);
          nombreFinal = o.nombre;
          inv = recibirObjetos(antes, o, cantidad).inventario;
        } else throw new Error('accion debe ser gastar, perder o recibir');
      } catch (error) {
        throw new ErrorHerramienta(error instanceof Error ? error.message : 'Cambio de inventario no válido');
      }
      const lista: unknown[] = [
        ...equipo,
        ...(Object.keys(inv) as (keyof typeof inv)[]).flatMap((categoria) => inv[categoria].map((o) => ({ ...o, categoria }))),
      ];
      const datos = { ...((f.datos as Record<string, unknown>) ?? {}), inventario: lista };
      await ctx.sesion.actualizarFicha(ctx.partida.id, { datos });
      f.datos = datos as typeof f.datos;
      return { objeto: nombreFinal, accion, cantidad, quedan: unidadesDe(inv, nombreFinal) };
    },
  };

  const muerte: Herramienta = {
    definicion: {
      name: 'muerte_del_pj',
      description:
        'Registra la muerte del PJ cuando ocurre según las reglas de 13.2 (daño con 0 PV o ejecución estando inconsciente o inmovilizado). Es definitiva y termina la partida: el jugador tendrá que crear otro personaje. Narra la muerte antes de llamarla.',
      input_schema: esquema({ causa: { type: 'string' } }),
      strict: true,
    },
    async ejecutar(e) {
      const f = ficha(ctx);
      const causa = texto((e as { causa?: unknown })?.causa, 'causa');
      if (f.vidaActual > 0 && f.chakraActual > 0) {
        throw new ErrorHerramienta('El PJ no está inconsciente: solo muere con 0 PV o ejecutado estando inconsciente o inmovilizado (normas 13.2). Si lo está por inmovilización, ponle antes los PV que corresponda.');
      }
      await ctx.sesion.anotarHistoria(ctx.partida.id, fechaMundo(ctx.partida), `Muerte de ${f.nombre}: ${causa}`);
      await ctx.sesion.actualizarFicha(ctx.partida.id, { datos: { ...((f.datos as Record<string, unknown>) ?? {}), muerto: true, causaMuerte: causa } });
      await ctx.sesion.actualizarPartida(ctx.partida.id, { terminada: true });
      return { muerto: true, aviso: 'La partida ha terminado. Despídete del personaje; el jugador creará otro.' };
    },
  };

  const consultar: Herramienta = {
    definicion: {
      name: 'consultar_npc',
      description:
        'Devuelve la ficha actualizada de un NPC importante (descripción, notas secretas, rango, estado y Vínculo con el PJ) y los hechos anotados con él en toda la partida. Los que se nombran en el mensaje del jugador o en tu última narración ya te llegan solos en <npcs_en_escena>: úsala solo para sacar a otro que aún no está ahí, antes de que salga, para que sea coherente con lo ya contado.',
      input_schema: esquema({ nombres: { type: 'array', items: { type: 'string' } } }),
      strict: true,
    },
    async ejecutar(e) {
      const nombres = (e as { nombres?: unknown })?.nombres;
      if (!Array.isArray(nombres) || nombres.length === 0) throw new ErrorHerramienta('Indica al menos un nombre');
      const encontrados = nombres.slice(0, 8).map((n) => ({
        pedido: String(n),
        npc: ctx.estado.npcs.find((npc) => npc.nombre.toLowerCase() === String(n).trim().toLowerCase()),
      }));
      const hechos = await ctx.sesion.hechosDe(
        ctx.partida.id,
        encontrados.flatMap((x) => (x.npc ? [x.npc.nombre] : [])),
      );
      return encontrados.map(({ pedido, npc: x }) =>
        x
          ? {
              nombre: x.nombre,
              papel: x.papel,
              rango: x.rango,
              estado: x.estado,
              vinculo: x.vinculo,
              trato: tratoPorVinculo(x.vinculo),
              ...x.ficha,
              // Memoria que envejece: los últimos enteros, los anteriores en una línea.
              hechos: hechosParaNarrador(hechos.filter((h) => h.personajes.includes(x.nombre))),
            }
          : { nombre: pedido, error: 'No hay ningún NPC importante con ese nombre' },
      );
    },
  };

  // Moverse a la vez que se usa la técnica (Ivan, 20-12-2026: ahorra una llamada a mover).
  const conMovimiento = (h: Herramienta, quien: (d: Record<string, unknown>) => string | null, conTodo = conMas(quien)): Herramienta => ({
    definicion: {
      ...h.definicion,
      input_schema: {
        ...h.definicion.input_schema,
        properties: {
          ...(h.definicion.input_schema as { properties: Record<string, unknown> }).properties,
          mover: {
            type: 'object',
            description:
              'Solo en combate, si se mueve en este turno a la vez que la usa (para el PJ, solo si el jugador lo ha dicho): hacia (a quién se acerca, queda a 1 m, o el obstáculo al que se sube) o alejarse_de, segundos (1 a 3) y, si no empieza ya, desde (en qué segundo). Va a la vez que sus acciones: lo mueve el motor al llegar a cada segundo, y lo comprueba como mover (no se mueve quien está inmovilizado, agarrado o quieto). A un punto, con mover, antes de lanzarla si la lanza desde allí.',
            properties: { hacia: { type: 'string' }, alejarse_de: { type: 'string' }, segundos: { type: 'integer' }, desde: { type: 'integer' } },
            required: ['segundos'],
            additionalProperties: false,
          },
          centro: {
            type: 'string',
            description: 'Solo en combate, proyectiles, técnicas de área (con Radio) que no salen del usuario, conos y líneas: dónde cae o hacia dónde apunta, un personaje (cuenta el punto donde está ahora o, si quien lanza declara después y le ve correr, donde estará en ese segundo) o un punto «x, y». Un proyectil sigue recto hasta su Rango y va contra todo el que esté en su línea; se queda en el primero que alcanza y, si lo esquiva, sigue. Varios a la vez salen en un cono de 20° hacia ahí, repartidos en líneas rectas: el motor dice a quién llega cada uno. Si el jugador lo eligió en las ventanas, lo pone el motor. El motor comprueba su Rango y luego solo deja resolverla contra quien esté dentro del Radio. Contra alguien con clones, di siempre aquí a quién cree atacar, sea cual sea la técnica: el motor tira para ver si lo distingue y dice contra quién va de verdad (`va_contra`). Varias áreas a la vez (Tsuba Haki): un punto o personaje para cada una, separados por «;»; sin separar, todas al mismo sitio. Gatsūga con Sōretsu Gatsūga: «el del usuario; el del Ninken», cada uno su trayectoria. Un arma arrojada contra un hilo o un sello explosivo que haya descubierto, para que no salten ni exploten: «hilo 3» o «sello 3» (el n.º del arma clavada o del sello colocado), «hilo de trampa 2» o «sello de trampa 2». También dónde se levanta un muro (Doryūheki, Kōri No Tate…) o hacia qué lado. Las que dicen «a su alrededor» van centradas en el usuario solas.',
          },
          sello: {
            type: 'string',
            enum: ['al_llegar', 'clavado'],
            description: 'Solo si arroja un arma con sello explosivo: «al_llegar» (por defecto), estalla en el primero que encuentra en su línea, en el obstáculo que la para o en el punto al que va, y alcanza a todos en su Radio; «clavado», el arma se queda clavada con el sello y se detona otro turno con la herramienta «herramienta».',
          },
          en_montana: {
            type: 'string',
            description: 'Solo si levanta una montaña o colina (Tsuchi No Oka, Enkatsu Jiban): sale debajo de quien la lanza (con «centro» en otro punto, ahí) y sube a quien pilla. Dónde quedan los de su bando a los que ha pillado, él incluido: «Ren: detrás; Aiko: encima» (encima, detrás o delante). Para el PJ, lo que haya dicho el jugador; a quien no nombre, se queda encima. No gasta acción ni movimientos.',
          },
          segundo: {
            type: 'integer',
            description: 'Solo en combate, si espera: el segundo del turno (1 a 3) en que la lanza. Sin esto, su siguiente acción: la primera va en el segundo 1, la segunda en el 2 y la tercera en el 3. Esperar deja pasar las acciones de antes. Lo que llega a alguien en el mismo segundo se para con una sola defensa. Si el jugador lo eligió en las ventanas, lo pone el motor.',
          },
          sobre: {
            type: 'string',
            description: 'Solo en combate. Con Tsubun / Fuyashi (ICHI301E): quién lanzó el jutsu sin resolver que cambia la palabra (Tsubun, el de un rival, como reacción; Fuyashi, el propio o el de un aliado). O «desvío», al arrojar un arma, si quien la lanza avisa de que con ella desvía la que le lancen en ese mismo segundo (para el PJ, solo si el jugador lo ha dicho): vale aunque declare antes que el rival y no gasta nada más. Si se la lanzan, chocan en el aire; si no, sigue como un ataque normal.',
          },
        },
      } as typeof h.definicion.input_schema,
    },
    async ejecutar(e, ...resto) {
      const d = (e ?? {}) as Record<string, unknown>;
      const c = combateDe(ctx);
      const nombre = c ? quien(d) : null;
      const yo = c?.participantes.find((x) => x.nombre === nombre);
      if (!c || !yo || !porSegundos(c) || d.modo === 'mantener') return conTodo(d, () => h.ejecutar(e, ...resto));
      // Segundo a segundo (Ivan, 25-12-2026; segundos.ts del motor): lo que lanza sale en su segundo y desde donde esté entonces.
      const id = typeof d.id === 'string' ? d.id.trim().toUpperCase() : '';
      const reaccion = reaccionDe(d);
      const tarde = reaccion ? motivoTarde(c, yo, id) : null;
      if (tarde) throw new ErrorHerramienta(tarde);
      // Atrapado en el Kagemane, copia lo que arroja o golpea el Nara, en su segundo y sin gastar acción (imitar.ts del motor).
      const copia = reaccion ? null : gestoQueImita(c, yo, id, typeof d.segundo === 'number' ? d.segundo : undefined);
      const cierre = await antesDeDeclarar(ctx, c, yo, reaccion || !!copia || d.variante === HONO || sigueEnLoSuyo(id, separarVentajas(declaradas(d.con)).con), id);
      const pedido = (yo.esPJ || luchaConLoDeSuDueno(yo) ? segundoDelPlan(c, id, yo.esPJ ? undefined : yo.nombre) : undefined) ?? (typeof d.segundo === 'number' ? d.segundo : 0);
      const espera = copia ? { deshacer: () => {} } : esperarHasta(c, yo, pedido);
      if ('motivo' in espera) throw new ErrorHerramienta(espera.motivo);
      const volver = ponerEnSuSitio(c, yo, copia ? (copia.segundo ?? 1) : reaccion ? (c.segundo ?? 1) : Math.max(pedido, c.segundo ?? 1, Math.min(SEGUNDOS, (quienGasta(c, yo).acciones ?? 0) + 1)));
      if (copia) {
        yo.imitando = copia.id;
        yo.enElSegundo = copia.segundo ?? 1;
      }
      // Se defiende en un segundo que había dejado pasar: usa esa acción (acciones.ts del motor).
      const hueco = reaccion ? pedido || c.segundo : undefined;
      if (hueco && quienGasta(c, yo).saltados?.includes(hueco)) {
        yo.reaccionaEn = hueco;
        yo.enElSegundo = hueco;
      }
      try {
        const habia = [...(c.mapa?.elementos ?? [])];
        const r0 = await conTodo(d, () => h.ejecutar(e, ...resto));
        const saldra = reaccion ? null : guardarHastaSuSegundo(c, yo, habia, segundoDe(c, yo));
        const r = saldra && r0 && typeof r0 === 'object' && !Array.isArray(r0) ? { ...r0, muro: saldra } : r0;
        const imitan = avisoDeCopia(c, yo);
        return (cierre || imitan) && r && typeof r === 'object' && !Array.isArray(r) ? { ...(cierre ? { turnoCerrado: cierre } : {}), ...r, ...(imitan ? { imitan } : {}) } : r;
      } catch (error) {
        espera.deshacer();
        if (cierre && error instanceof ErrorHerramienta) throw new ErrorHerramienta(`${error.message} (El motor ya ha cerrado el turno anterior: empieza el ${c.turno}.${c.ultimoCierre?.avisos.length ? ` Al cerrarlo: ${c.ultimoCierre.avisos.join(' ')}` : ''})`);
        throw error;
      } finally {
        volver();
        if (copia) {
          delete yo.imitando;
          delete yo.enElSegundo;
        }
        if (yo.reaccionaEn !== undefined) {
          delete yo.reaccionaEn;
          delete yo.enElSegundo;
        }
        if (combateDe(ctx) === c) await guardarCombate(ctx, c);
      }
    },
  });
  /** Lanza la técnica y, detrás, lo que va con ella: a dónde apunta, la montaña, el humo y el movimiento. */
  const conMas = (quien: (d: Record<string, unknown>) => string | null) => async (d: Record<string, unknown>, lanzar: () => Promise<unknown>): Promise<unknown> => {
      // Contra un hilo o un sello explosivo (cortar.ts del motor; Ivan, 26-12-2026): se comprueba antes de gastar nada.
      const corta = typeof d.centro === 'string' ? leerCorte(d.centro) : null;
      if (corta) {
        const c = combateDe(ctx);
        const yo = c?.participantes.find((x) => x.nombre === quien(d));
        if (!c || !yo) throw new ErrorHerramienta('A un hilo o a un sello solo se apunta en combate.');
        if (d.id !== 'BUKI002R' || (Array.isArray(d.objetos) && d.objetos.length > 1) || (typeof d.cantidad === 'number' && d.cantidad > 1)) throw new ErrorHerramienta('A un hilo o a un sello se le arroja una sola arma, con Ataque Arrojadizo (BUKI002R).');
        const sitio = sitioDelCorte(c, yo, corta, Math.max(c.segundo ?? 1, (quienGasta(c, yo).acciones ?? 0) + 1));
        if ('motivo' in sitio) throw new ErrorHerramienta(sitio.motivo);
      }
      let r = await lanzar();
      if (corta) {
        const c = combateDe(ctx)!;
        const s = apuntarACortar(c, c.participantes.find((x) => x.nombre === quien(d))!, corta);
        await guardarCombate(ctx, c);
        r = { ...(r && typeof r === 'object' && !Array.isArray(r) ? (r as Record<string, unknown>) : { resultado: r }), corta: 'motivo' in s ? s.motivo : s.resumen };
      }
      // Técnicas de área: dónde cae (Ivan, 20-12-2026), antes de moverse.
      if (!corta) {
        const c = combateDe(ctx);
        const yo = c ? (c.participantes.find((x) => x.nombre === quien(d)) ?? null) : null;
        // El punto que tocó el jugador en las ventanas del turno manda (Ivan, 22-12-2026).
        const elegido = c && yo && (yo.esPJ || luchaConLoDeSuDueno(yo)) && typeof d.id === 'string' ? puntoDelPlan(c, d.id.trim().toUpperCase(), yo.esPJ ? undefined : yo.nombre) : null;
        const pedido = (elegido ?? (typeof d.centro === 'string' ? d.centro.trim() : '')) || ((c && yo && sitioDeReina(c, yo)) ?? '');
        // Contra alguien con clones, el motor dice a cuál va (despiste.ts; Ivan, 24-12-2026).
        const { centro, nota } = c && yo && pedido ? blancoDelCentro(c, yo, pedido) : { centro: pedido, nota: undefined };
        const pendiente = c && yo ? (c.pendientes ?? []).find((x) => x.tecnica === yo.ultima) : undefined;
        const sorteado = nota ?? (pendiente && (textoBlanco(pendiente) || pendiente.tecnica.tiro) ? pendiente.tecnica.blanco?.nota : undefined);
        if (c && sorteado) {
          await guardarCombate(ctx, c);
          r = { ...(r && typeof r === 'object' && !Array.isArray(r) ? (r as Record<string, unknown>) : { resultado: r }), va_contra: sorteado };
        }
        const base = r && typeof r === 'object' && !Array.isArray(r) ? (r as Record<string, unknown>) : { resultado: r };
        // Un sello explosivo suelto no se lanza: se coloca (Ivan, 25-12-2026).
        const puesto = c && yo ? colocarSellos(c, yo, centro, ctx.respuesta?.id) : null;
        if (c && puesto) {
          await guardarCombate(ctx, c);
          r = { ...base, sello: puesto };
        } else if (c && yo && centro) {
          const f = fijarCentro(c, yo, centro);
          if ('motivo' in f) r = { ...base, area: `Sin centro: ${f.motivo}` };
          else {
            await guardarCombate(ctx, c);
            r = { ...base, area: f.resumen };
          }
        }
      }
      // Montaña o colina (Ivan, 23-12-2026): quien la levanta coloca a los suyos.
      if (typeof d.en_montana === 'string' && d.en_montana.trim()) {
        const c = combateDe(ctx);
        const yo = c?.participantes.find((x) => x.nombre === quien(d));
        const base = r && typeof r === 'object' && !Array.isArray(r) ? (r as Record<string, unknown>) : { resultado: r };
        if (c && yo && !('error' in base)) {
          const s = colocarEnMontaña(c, yo, d.en_montana);
          if ('motivo' in s) r = { ...base, montaña: s.motivo };
          else {
            await guardarCombate(ctx, c);
            r = { ...base, montaña: s.resumen };
          }
        }
      }
      // Bomba de humo (Ivan, 22-12-2026): estalla donde cae, ya sabiendo hacia dónde va.
      {
        const c = combateDe(ctx);
        const yo = c?.participantes.find((x) => x.nombre === quien(d));
        const humo = c && yo ? humoAlLanzar(c, yo) : null;
        if (c && humo) {
          await guardarCombate(ctx, c);
          r = { ...(r && typeof r === 'object' && !Array.isArray(r) ? (r as Record<string, unknown>) : { resultado: r }), humo };
        }
      }
      // Tsubun / Fuyashi (Ivan, 20-12-2026): cambian un jutsu ya lanzado, sin resolver.
      if (typeof d.sobre === 'string' && d.sobre.trim()) {
        const c = combateDe(ctx);
        const yo = c ? (c.participantes.find((x) => x.nombre === quien(d)) ?? null) : null;
        const base = r && typeof r === 'object' && !Array.isArray(r) ? (r as Record<string, unknown>) : { resultado: r };
        if (c && yo) {
          // Avisa de que con esa arma desvía la que le lancen (Ivan, 26-12-2026).
          const desvio = /^desv[ií]/i.test(d.sobre.trim());
          const p = desvio ? avisarDesvio(c, yo) : palabraIchigi(c, yo, d.sobre.trim());
          if ('motivo' in p) r = { ...base, [desvio ? 'desvio' : 'palabra']: `No cambia nada: ${p.motivo}` };
          else {
            await guardarCombate(ctx, c);
            r = { ...base, [desvio ? 'desvio' : 'palabra']: p.resumen };
          }
        }
      }
      const m = d.mover as { hacia?: unknown; alejarse_de?: unknown; segundos?: unknown; desde?: unknown } | undefined;
      if (!m || typeof m !== 'object') return r;
      const base = r && typeof r === 'object' && !Array.isArray(r) ? (r as Record<string, unknown>) : { resultado: r };
      const c = combateDe(ctx);
      const nombre = c ? quien(d) : null;
      if (!c?.mapa || !nombre) return { ...base, movimiento: 'No se mueve: no hay escenario de combate.' };
      // Si se ha confundido de clon, va hacia ese.
      const quienVa = c.participantes.find((x) => x.nombre === nombre);
      const blanco = quienVa && !quienVa.esPJ ? quienVa.ultima?.blanco : undefined;
      const pide = typeof m.hacia === 'string' ? m.hacia.trim() : '';
      const alli = pide ? c.participantes.find((x) => x.nombre.toLowerCase() === pide.toLowerCase()) : undefined;
      const hacia = blanco && !blanco.ve && !blanco.ilusorio && alli && originalDe(c, alli).nombre === blanco.de ? blanco.nombre : pide;
      const datosMover = {
        segundos: typeof m.segundos === 'number' ? m.segundos : 0,
        ...(hacia ? { hacia } : {}),
        ...(typeof m.alejarse_de === 'string' && m.alejarse_de.trim() ? { alejarse_de: m.alejarse_de.trim() } : {}),
      };
      if (quienVa && vaPorSegundos(c, quienVa)) {
        const ya = declararMovimiento(c, nombre, { ...datosMover, ...(typeof m.desde === 'number' ? { desde: m.desde } : {}) });
        if ('motivo' in ya) return { ...base, movimiento: `No se mueve: ${ya.motivo}` };
        await guardarCombate(ctx, c);
        return { ...base, movimiento: ya.resumen };
      }
      const mov = moverMotor(c, nombre, datosMover);
      if ('motivo' in mov) return { ...base, movimiento: `No se mueve: ${mov.motivo}` };
      const p = c.participantes.find((x) => x.nombre === nombre);
      const avisos = p ? ajustarEscenaMotor(c, p) : [];
      await guardarCombate(ctx, c);
      return { ...base, movimiento: [mov.resumen, ...avisos].join(' ') };
  };
  const usarTecnicaM = conMovimiento(usarTecnica, () => combateDe(ctx)?.participantes.find((p) => p.esPJ)?.nombre ?? null);
  const tecnicaNpcM = conMovimiento(tecnicaNpc, (d) => {
    const n = typeof d.npc === 'string' ? d.npc.trim().toLowerCase() : '';
    return combateDe(ctx)?.participantes.find((p) => p.nombre.toLowerCase() === n)?.nombre ?? null;
  });

  return [tirar, prueba, recursos, pasarDias, usarTecnicaM, tecnicaNpcM, ...herramientasCombate(ctx), empezar, rangoMision, terminar, npc, consultar, bingo, inventario, muerte];
}

/**
 * Fuera de combate, la última técnica con curación que se ha lanzado (del PJ o
 * de un NPC) queda lista para aplicar_curacion sobre el PJ (normas 13.10).
 */
async function marcarMuerto(ctx: ContextoHerramientas, nombre: string, vivo = false): Promise<void> {
  const n = ctx.estado.npcs.find((x) => x.nombre.toLowerCase() === nombre.toLowerCase());
  if (!n || (vivo && n.estado !== 'MUERTO')) return;
  n.estado = vivo ? 'VIVO' : 'MUERTO';
  await ctx.sesion.actualizarNpc(n.id, { estado: n.estado });
}

/**
 * Tenrou Tensei con el combate ya terminado (Ivan, 23-12-2026: «la resurrección no es narrada»):
 * mismos números que en combate, con la Vida y el Chakra con que quedó cada uno.
 */
async function tenseiSinCombate(ctx: ContextoHerramientas, npc: string, suyos: ReturnType<typeof numerosDe>, aliados: unknown): Promise<string> {
  const m = ctx.estado.mision;
  const f = ctx.partida.ficha;
  if (!m || !f) throw new ErrorHerramienta('Tenrou Tensei necesita una misión en curso.');
  const nombre = Array.isArray(aliados) && typeof aliados[0] === 'string' ? aliados[0].trim() : '';
  if (!nombre) throw new ErrorHerramienta('Di en «aliados» a quién resucita Tenrou Tensei.');
  const heridas = { ...((m.estado.heridasNPC as Record<string, HeridasNPC> | undefined) ?? {}) };
  if (!suyos) throw new ErrorHerramienta(`No tengo la ficha de «${npc}»: pasa sus atributos y su cuerpo en «numeros».`);
  const previo = heridas[npc.toLowerCase()];
  if (previo && (previo.vida === 0 || previo.chakra === 0)) throw new ErrorHerramienta(`${npc} está caído: no puede usarla.`);
  const chakra = (previo?.chakra ?? calcularChakra(suyos.cuerpo, suyos.atributos)) - COSTE_TENSEI;
  if (chakra <= 0) throw new ErrorHerramienta(`A ${npc} no le quedaría Chakra que dar: Tenrou Tensei cuesta ${COSTE_TENSEI}.`);
  const alPJ = nombre.toLowerCase() === 'pj' || f.nombre.toLowerCase() === nombre.toLowerCase() || f.nombre.toLowerCase().startsWith(`${nombre.toLowerCase()} `);
  let quien = f.nombre;
  let maximos: { vidaMax: number; chakraMax: number };
  if (alPJ) {
    if (f.vidaActual > 0 && f.chakraActual > 0) throw new ErrorHerramienta(`${f.nombre} no está caído.`);
    const { barras } = calcularEstado({ ...ctx.partida, misionActiva: null });
    maximos = { vidaMax: barras!.vidaMax, chakraMax: barras!.chakraMax };
  } else {
    const o = ctx.estado.npcs.find((x) => x.nombre.toLowerCase() === nombre.toLowerCase());
    const n = numerosDe(o?.ficha.combate);
    if (!o || !n) throw new ErrorHerramienta(`No tengo la ficha de «${nombre}»: guárdalo antes con guardar_npc y su «combate».`);
    if (o.nombre.toLowerCase() === npc.toLowerCase()) throw new ErrorHerramienta('Tenrou Tensei resucita a otra persona.');
    const h = heridas[o.nombre.toLowerCase()];
    if (o.estado !== 'MUERTO' && h?.vida !== 0 && h?.chakra !== 0) throw new ErrorHerramienta(`${o.nombre} no está caído ni muerto.`);
    quien = o.nombre;
    maximos = { vidaMax: calcularVida(n.cuerpo, n.atributos), chakraMax: calcularChakra(n.cuerpo, n.atributos) };
  }
  const r = vidaTrasTensei(chakra, maximos);
  const { secuelasPJ, ...resto } = m.estado;
  heridas[npc.toLowerCase()] = { vida: 0, chakra: 0, secuelas: null };
  if (!alPJ) heridas[quien.toLowerCase()] = { ...r, secuelas: null };
  m.estado = { ...resto, ...(!alPJ && secuelasPJ ? { secuelasPJ } : {}), heridasNPC: heridas };
  await ctx.sesion.actualizarMision(m.id, { estado: m.estado });
  if (alPJ) {
    await ctx.sesion.actualizarFicha(ctx.partida.id, { vidaActual: r.vida, chakraActual: r.chakra });
    f.vidaActual = r.vida;
    f.chakraActual = r.chakra;
  } else await marcarMuerto(ctx, quien, true);
  await marcarMuerto(ctx, npc);
  return `${npc} da su vida por ${quien}: ${quien} vuelve con ${r.vida} / ${maximos.vidaMax} PV y ${r.chakra} / ${maximos.chakraMax} de Chakra, sin heridas, y ${npc} muere`;
}

async function recordarCuracion(ctx: ContextoHerramientas, usuario: string, efectos: EfectoCalculado[]): Promise<void> {
  const m = ctx.estado.mision;
  if (!m || !tieneCuracion(efectos)) return;
  m.estado = { ...m.estado, curacion: { usuario, efectos } };
  await ctx.sesion.actualizarMision(m.id, { estado: m.estado });
}

/**
 * Clones sacados sin combate (Ivan, 24-12-2026): un clon sin delatar pasa por el original. Se guardan por
 * si empieza un combate con ellos fuera (empezar_combate, «clones»). Devuelve lo que ha de saber el narrador.
 */
async function recordarClones(ctx: ContextoHerramientas, usuario: string, t: TecnicaLanzada): Promise<string | null> {
  const m = ctx.estado.mision;
  if (!m || !sacaClones(t)) return null;
  m.estado = { ...m.estado, clonesFuera: { ...((m.estado.clonesFuera as object | undefined) ?? {}), [usuario]: t } };
  await ctx.sesion.actualizarMision(m.id, { estado: m.estado });
  return `Clones de ${usuario} sin combate: quien vea a uno y no haya visto salir los clones lo toma por ${usuario}, le habla y lo trata igual, hasta que lo delate una tirada_sigilo (personaje: ${usuario}; buscador: quien lo tiene delante), una por escena con cada uno. Si no lo delata, no insinúes que es un clon${usuario === ctx.partida.ficha?.nombre ? "" : " tampoco al jugador"}. Si empieza un combate con ellos fuera, dilo en «clones» de empezar_combate.`;
}

/** ¿El arma arrojada se queda clavada con su sello en vez de estallar al llegar? */
function selloClavado(e: unknown): boolean {
  return ((e ?? {}) as { sello?: unknown }).sello === 'clavado';
}

/** ¿Lanza la técnica como reacción a un ataque (13.7)? */
function reaccionDe(e: unknown): boolean {
  return ((e ?? {}) as { reaccion?: unknown }).reaccion === true;
}

/** Quien declaró antes que todo lo que viene no reacciona con técnicas (segundos.ts del motor; Ivan, 25-12-2026). */
function motivoTarde(c: Combate, p: Participante, id: string): string | null {
  if (p.choque || refuerzaCon(p, id)) return null;
  const vienen = (c.pendientes ?? []).filter((x) => !x.pasado && !x.forcejeo && c.participantes.some((a) => a.nombre === x.atacante && delBandoPJ(c, a) !== delBandoPJ(c, p)));
  return vienen.length && vienen.every((x) => yaHabiaDeclarado(c, x, p)) ? `${p.nombre} declaró antes que sus rivales: no puede reaccionar a lo que viene este turno (normas 13.1). Solo le defiende la Postura Defensiva, si la activó.` : null;
}

/** Choques (motor choque.ts; Ivan, 25-12-2026), antes de pagar: reforzar pide mejoras, y dos ninjutsus no chocan sin Choque. */
function motivoChoque(c: Combate, p: Participante, t: TecnicaLanzada, reaccion: boolean, mejora: number): string | null {
  if (refuerzaCon(p, t.id)) return motivoRefuerzo(p, t.id, mejora);
  const no = reaccion ? motivoReaccion(c, p, t) : null;
  return no && `${no} No se ha pagado nada: ${/Choque/.test(no) && !/hace falta/.test(no) ? `lanza antes Choque (${ID_CHOQUE}), que gasta su acción, o ` : ''}usa otra defensa, o lánzala sin «reaccion» como un ataque.`;
}

/**
 * En combate: gasta una de las acciones del turno (13.1; 13.9 en grupos), salvo
 * Esquiva y Bloqueo (que cobran al defenderse, plan.ts) y mantener, y aplica la Restricción
 * (14). Devuelve el aviso de la Restricción, si lo hay.
 */
function accionEnCombate(p: Participante, id: string, reaccion: boolean, nivel: number, mantener: boolean, quienActua: Participante = p, naturaleza = '', con: string[] = [], variante?: string): string | null {
  // Jihi y Ranhansha se usan estando atrapado.
  const inm = activaInstinto(id) || id in RESISTE_CON ? null : (motivoNoActua(p, naturaleza) ?? motivoCargando(p, id, naturaleza));
  if (inm && !mantener) throw new ErrorHerramienta(inm);
  // Lo que lanza una trampa al saltar no gasta acción (trampas.ts, 19-12-2026).
  if (!mantener && !reaccion && quienActua.trampaDisparada !== undefined) {
    delete quienActua.trampaDisparada;
    return castigoRestriccion(p, nivel);
  }
  // Ni lo que copia del Nara que lo tiene en su sombra (imitar.ts).
  if (p.imitando !== undefined) return castigoRestriccion(p, nivel);
  if (!mantener && id !== ID_ESQUIVA && id !== ID_BLOQUEO) {
    // Las cadenas de golpes, el jutsu de Sekkō Inyō… (maniobras.ts del motor).
    const gratis = sinAccion(p, { id, naturaleza }, con);
    if (gratis) return [gratis, castigoRestriccion(p, nivel)].filter(Boolean).join(' ');
    // Una invocación actúa con las acciones de su invocador (tecnicas-invocaciones.md).
    // Rodar sin estar en el Baika: una para expandirse y otra para girar (nikudan.ts del motor).
    for (let i = accionesDeInsectos(id, variante) ?? (seExpandeAntes(p, { id, variante }) ? 2 : 1); i > 0; i--) {
      const m = gastarAccion(quienActua, p.reaccionaEn);
      if (m) throw new ErrorHerramienta(m);
    }
  }
  return castigoRestriccion(p, nivel);
}

/** Suma de los efectos de un tipo (normalizado, sin tildes). */
function valorEfecto(efectos: { valor: number | null; tipo: string }[], re: RegExp): number {
  const n = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  return efectos.filter((x) => x.valor !== null && re.test(n(x.tipo))).reduce((acc, x) => acc + x.valor!, 0);
}

/**
 * Cambio de Vínculo (normas 16.1). Antes era la herramienta cambiar_vinculo; ahora el narrador
 * lo escribe en su texto con <vinculo> (Ivan, 20-12-2026: una ronda menos), y esto hace lo mismo:
 * Claude elige el acto y si es bueno; los puntos y los límites los pone el motor.
 */
export async function cambiarVinculo(ctx: ContextoHerramientas, e: unknown) {
  const d = (e ?? {}) as Record<string, unknown>;
  const nombre = texto(d.nombre, 'nombre');
  const llano = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
  const n: NpcSesion | undefined = ctx.estado.npcs.find((x) => llano(x.nombre) === llano(nombre));
  if (!n) throw new ErrorHerramienta(`No hay ningún NPC importante llamado «${nombre}». Guárdalo antes con guardar_npc.`);
  const m = ctx.estado.mision;
  const acumulados = ((m?.estado.vinculos as Record<string, number>) ?? {}) as Record<string, number>;
  const marcas = ((m?.estado.marcasVinculo as string[]) ?? []) as string[];
  const acto = d.acto as ActoVinculo;
  if (!['trato_leve', 'trato', 'trato_notable', 'importante', 'marca'].includes(acto)) throw new ErrorHerramienta('«acto» no válido');
  if (typeof d.bueno !== 'boolean') throw new ErrorHerramienta('Falta «bueno» (true o false)');
  texto(d.motivo, 'motivo');
  const puntos = puntosVinculo(acto, d.bueno, marcas.includes(n.id));
  if (typeof puntos !== 'number') throw new ErrorHerramienta(puntos.motivo);
  const r = aplicarCambioVinculo(n.vinculo, puntos, acumulados[n.id] ?? 0);
  await ctx.sesion.actualizarNpc(n.id, { vinculo: r.nuevo });
  n.vinculo = r.nuevo;
  if (m) {
    m.estado = { ...m.estado, vinculos: { ...acumulados, [n.id]: r.acumuladoMision }, ...(acto === 'marca' ? { marcasVinculo: [...marcas, n.id] } : {}) };
    await ctx.sesion.actualizarMision(m.id, { estado: m.estado });
  }
  return { nombre: n.nombre, cambio: r.aplicado, vinculo: r.nuevo, trato: tratoPorVinculo(r.nuevo), ...(r.recorte ? { recorte: r.recorte } : {}) };
}

/**
 * Lo que el narrador anota para no perder el hilo (normas 1.5 y 19), escrito en su
 * propio texto con la marca `<anotar personajes="A, B">hecho</anotar>` en vez de con
 * una herramienta: así no gasta una ronda más (decisión de Ivan, 19-12-2026; antes,
 * anotar_historia, en 29 de cada 32 respuestas). El servidor guarda cada nota y la
 * quita del texto que ve el jugador. Si un hecho toca a NPC importantes guardados, se
 * liga a ellos (sale con consultar_npc cuando vuelven); si no, es un hecho general.
 */
export async function guardarNotas(ctx: ContextoHerramientas, textoNarrador: string): Promise<string> {
  const MARCA = /<anotar(?:\s+personajes\s*=\s*"([^"]*)")?\s*>([\s\S]*?)<\/anotar>/g;
  for (const [, lista, contenido] of textoNarrador.matchAll(MARCA)) {
    const resumen = (contenido ?? '').trim();
    if (!resumen) continue;
    const personajes: string[] = [];
    for (const n of (lista ?? '').split(',').map((x) => x.trim()).filter(Boolean)) {
      const x = ctx.estado.npcs.find((npc) => npc.nombre.toLowerCase() === n.toLowerCase());
      if (x && !personajes.includes(x.nombre)) personajes.push(x.nombre);
    }
    await ctx.sesion.anotarHistoria(ctx.partida.id, fechaMundo(ctx.partida), resumen, personajes);
    if (personajes.length === 0) ctx.estado.historia.push({ fechaMundo: fechaMundo(ctx.partida), resumen });
  }
  // Vínculo (normas 16.1), también en el texto: <vinculo npc="Ren" acto="trato" bueno="si">motivo</vinculo>.
  // Lo que el motor rechace se le dice al narrador en el turno siguiente (avisosMarcas).
  const VINCULO = /<vinculo\b([^>]*)>([\s\S]*?)<\/vinculo>/g;
  const avisos: string[] = [];
  for (const [, attrs, motivo] of textoNarrador.matchAll(VINCULO)) {
    const attr = (k: string) => new RegExp(`\\b${k}\\s*=\\s*"([^"]*)"`).exec(attrs ?? '')?.[1]?.trim() ?? '';
    const b = attr('bueno').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const bueno = ['si', 'true', 'bueno'].includes(b) ? true : ['no', 'false', 'malo'].includes(b) ? false : undefined;
    const npc = attr('npc') || attr('nombre');
    try {
      await cambiarVinculo(ctx, { nombre: npc, acto: attr('acto'), bueno, motivo: (motivo ?? '').trim() || 'sin motivo' });
    } catch (error) {
      avisos.push(`<vinculo npc="${npc}" acto="${attr('acto')}"> no se aplicó: ${error instanceof Error ? error.message : 'no válido'}`);
    }
  }
  const m = ctx.estado.mision;
  if (m && (avisos.length || m.estado.avisosMarcas)) {
    const { avisosMarcas: _, ...resto } = m.estado;
    m.estado = avisos.length ? { ...resto, avisosMarcas: avisos } : resto;
    await ctx.sesion.actualizarMision(m.id, { estado: m.estado });
  }
  return textoNarrador
    .replace(MARCA, '')
    .replace(VINCULO, '')
    .replace(/<\/?(anotar|vinculo)\b[^>]*>/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
