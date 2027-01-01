import {
  ID_USO_HERRAMIENTAS,
  motivoSinArma,
  soloColoca,
  OGATA_NO_KIRYU,
  TOMEI_SOBI,
  accionDeEmpunar,
  extraDe,
  motivoCosas,
  porElArma,
  usosDe,
  accionesLibres,
  armasCreadasAhora,
  buscarArma,
  clanDe,
  costeDeRemedio,
  DESARMADO,
  idDeRemedio,
  motivoRemedio,
  motivoSinEfecto,
  motivoSombra,
  sombraDe,
  ventajasCon,
  ventajasDeArma,
  KAGE_SHURIKEN,
  KIKAICHU,
  HOI,
  enjambresListos,
  motivoInsectos,
  motivoExplorador,
  formasDeVasija,
  motivoVasija,
  motivoRinkaichu,
  alcanceConRinkaichu,
  TOQUE_RINKAICHU,
  RINKAICHU,
  formasDeExplorador,
  motivoReina,
  llevaReinaDe,
  zonasDe,
  esReina,
  alcanceDeReina,
  objetoDeRemedio,
  seArroja,
  USOS_DE_REMEDIO,
  atributosEnCombate,
  chakraPorSegundo,
  clonesLibres,
  ninkenDe,
  ninkenLibres,
  CLONES_CONCENTRADOS,
  CONCENTRARSE,
  OCULTARSE,
  motivoCuatroPatas,
  motivoTecnicaDeClon,
  motivoSellos,
  motivoSanpo,
  TOQUE_DE_CLON,
  aLaVista,
  ID_MARCAR,
  avanceDeTsuga,
  conSuTrayectoria,
  formaDeGiro,
  sigueGirando,
  anchoAlRodar,
  esRodar,
  mismoNikudan,
  seExpandeAntes,
  pagaAMedias,
  parteDelGatsuga,
  losQueEmbisten,
  radioDeGaroga,
  gatsugaDe,
  participantesDe,
  maximoDeGatsuga,
  maximoJuntos,
  vaFundido,
  motivoTsuga,
  esPalma,
  gorduraDeMas,
  gorduraPara,
  idDeOlfatear,
  porMarcar,
  radioDeMarca,
  puedeOlfatear,
  motivoInmovilizado, motivoNoActua,
  motivoSinConcentracion,
  trasConcentrarse,
  costePorUnidad,
  efectosDe,
  extraPorUso,
  numeroDeNivel,
  leerCosteTecnica,
  cuantosProyectiles,
  enCono,
  ID_ATAQUE_ARROJADIZO,
  MAXIMO_DE_LA_TECNICA,
  maximoPorNivel,
  modificador,
  NIVEL_MAXIMO_JUTSU,
  nivelesDeArbol,
  nombreDeUnidad,
  unidadesDe,
  VAN_SOLAS,
  VARIAS_A_LA_VEZ,
  esOfensiva,
  puedeChasquear,
  ID_BLOQUEO,
  ID_ESQUIVA,
  ID_KAWARIMI,
  SE_LANZAN_GRATIS,
  motivoKawarimi,
  motivoManiobra,
  DEL_AGARRE,
  vaConOtra,
  conChoBubun,
  costeRedistribuido,
  enChoModo,
  formasDeBubun,
  vecesBubun,
  conDominio,
  costeDeDeclaradas,
  motivoCargando,
  motivoCooldown,
  necesitaChoque,
  refuerzaCon,
  esChoetsu,
  esLiberarse,
  metrosDeSalto,
  puedeTaiso,
  unidadesLibres,
  accionesDeAtar,
  manejaHasta,
  manejaConTecnica,
  motivoManejar,
  golpeaConBrazos,
  efectosAElegir,
  cuantasTrae,
  usoDeArmas,
  esHilo,
  AGARRE,
  RYUHA_NO_CHUKEI,
  SHURIKEN_KAGE_BUNSHIN,
  type ManejaPlan,
  parDe,
  pesaAlManejar,
  piezasDe,
  tamanoDe,
  ALCANCE_RECOGER,
  distanciaEntre,
  esSello,
  ID_KOGU,
  ID_SHUNKAN,
  idDeClavada,
  panelCombate,
  seCopia,
  usosDeClavada,
  nivelMaxTecnica,
  nivelPorExp,
  usoDeTecnica,
  usoTecnicaSuelta,
  rectaSiApunta,
  variantesDe,
  HONO,
  formasDeCeniza,
  OLA_FRONTAL,
  alcanceDeVortice,
  esOla,
  ELEVACION,
  formasDeExtremidad,
  formasDeShikyaku,
  motivoNinken,
  formasDeHueco,
  formasDeOla,
  medidasDeHueco,
  motivoOla,
  repartosDeDragones,
  motivoHono,
  type ArmaConVentajas,
  type Combate,
  type LanzaPlan,
  type MejoraTecnica,
  type Sombra,
  type TecnicaLanzada,
  SEGUNDOS,
  acompanantes,
  buscarParticipante,
  enPie,
  idDeLiberarse,
  motivoJuntas,
  motivoUchi,
  motivoBandana,
  BAJO_LA_MANTA,
  KIT_DE_TRAMPAS,
  MANTA,
  resistenciaDeBandana,
  loQueProtege,
  nombreALaVista,
  retenidoPor,
  sellosListos,
  torpe,
  delBandoPJ,
  UCHI_MAWASHI,
  type Acompanante,
  type ConPlan,
  costeDeComer,
  especialidadesPrestadas,
  motivoSeComeSolo,
} from '@shinobi/motor';

import { especialidadesDelPJ, prestamoDeMejoras } from './especialidades.js';
import { leerAtributos } from './estado.js';
import { inventarioDe } from './ficha-datos.js';
import { VASIJA, motivoSinVasija } from './vasija.js';
import { conVariante, lanzada, lanzadaSuelta, seCanaliza } from './herramientas/sesion.js';
import { catalogoDeUso } from './tienda.js';
import { normalizar, tecnicasPJ } from './documentos.js';
import { esPildora, formasDePildora, SIN_MEJORAS } from './pildoras.js';
import { sueltaEnFicha, tecnicasSueltas } from './tecnicas-sueltas.js';
import { arbolesParaPasivas, comprobarEnFicha, mejorasCompradas, mejorasPedidas, segunSexo, sexoDe, tecnicaParaUso, type TecnicaParaUso } from './uso-tecnica.js';

/**
 * Lo que el PJ puede lanzar en combate, para las ventanas del turno (Ivan, 22-12-2026): sus
 * técnicas con su Chakra, y si hay que preguntar en el mapa hacia dónde van. Se pregunta si es de
 * apuntado (llega a distancia y no sale a su alrededor) o si usa herramientas. Los efectos los
 * calcula el motor al lanzarla de verdad (usar_tecnica).
 */
export interface FormaDeLanzar {
  chakra: number;
  /** Hay que decir hacia dónde. */
  apunta: boolean;
  /** Metros a los que llega y Radio del área, con las mejoras elegidas. */
  alcance?: number;
  /** El Tsūga: lo que avanza lanzado en el segundo 1, en el 2 y en el 3. */
  alcances?: number[];
  radio?: number;
  /** Proyectil: va en línea recta y sigue más allá del punto. */
  recta?: true;
  /** Garōga Kaidō: metros a cada lado de su línea a los que da. */
  ancho?: number;
  /** Cuántos manda siempre, si son varios: salen en cono hacia el punto (Ivan, 22-12-2026). */
  proyectiles?: number;
  /** Gatsūga con Sōretsu: los Ninken que pueden llevar su propia trayectoria y los metros que avanzan. */
  ninkens?: { nombre: string; alcance: number }[];
  /** Lo que se pide son más zonas para un mismo viaje (Insecto Explorador), no trayectorias. */
  zonas?: true;
  /** También pueden ir todos juntos por una sola línea. */
  juntos?: true;
  /** Lo más que puede separarse un Ninken de su dueño. */
  separa?: number;
  /** Enshō Tsūga: si lo inicia un Ninken, lo que avanza él y, en su Gatsūga con Sōretsu, los otros Ninken. */
  porClon?: Record<string, { chakra: number; alcance: number; ninkens?: { nombre: string; alcance: number }[]; juntos?: true }>;
  /** Un golpe cuerpo a cuerpo: va a quien se diga, sin apuntar. */
  cuerpo?: true;
  /** Ataca (motor: esOfensiva). */
  ofensiva?: true;
  /** Un ninjutsu: para defenderse con él hay que lanzar antes Choque (normas 13.7). */
  choca?: true;
  /** Nikudan Sensha sin estar en el Baika: 1 acción más para expandirse. */
  expande?: true;
  /** El jugador dice cuántos manda, de `minimo` (Sen'Eijashu) a `maximo`; chakra 0 si el coste no va por cada uno. */
  unidad?: { nombre: string; chakra: number; minimo?: number; maximo: number; cono: boolean; /** Pasando de `desde`, cuesta ese Chakra de más (Chō Bubun Baika). */ deMas?: { desde: number; chakra: number; nombre: string }; /** Nikudan Sensha: metros de más de alcance y a cada lado, por punto. */ porUnidad?: { alcance: number; ancho?: number } };
}
/** Una mejora que el PJ tiene comprada y puede poner a la técnica (normas 13.3). */
export interface MejoraCombate {
  indice: number;
  nombre: string;
  efecto: string;
  nivel: string;
  chakra: number;
  /** Prestada de la rama de otra técnica por una especialidad. */
  de?: string;
}
/** Con qué mejoras se pregunta por una técnica: posiciones en la tabla de su rama. */
export interface ConMejoras {
  id: string;
  mejoras: number[];
  prestadas: number[];
}
/** Una especialidad de Taijutsu que puede ir con el golpe (acompanantes.ts del motor; Ivan, 29-12-2026). */
export interface AcompananteCombate extends Acompanante {
  /** Lo que cuesta de más; en Rensoku Dageki, cada golpe, sin las mejoras. */
  chakra: number;
  /** Las que puede poner a la defensa de Uke Nagashi o al Golpe Fuerte de Ichi-Ni. */
  mejoras?: MejoraCombate[];
}
/** La Esquiva o el Bloqueo, con lo que se elige al reaccionar (Ivan, 29-12-2026). */
export interface DefensaCombate {
  /** Ya la tiene puesta: ni se paga ni se le añaden mejoras. */
  activa?: true;
  chakra: number;
  /** Nivel de la Esquiva o Resistencia del Bloqueo, sin mejoras. */
  valor: number;
  /** `sube`: lo que añade a ese valor. */
  mejoras: (MejoraCombate & { sube: number })[];
  /** Kawarimi No Jutsu o Uchi Mawashi, si la tiene. `valor`: el nivel al que llega o el daño que desvía. */
  especialidad?: { id: 'DEFE101E' | 'DEFE202E'; nombre: string; detalle: string; chakra: number; valor: number; motivo?: string };
  /** La Bandana Ninja: lo que suma a un Bloqueo, una vez por combate. */
  bandana?: number;
}
export interface TecnicaCombate extends FormaDeLanzar {
  id: string;
  nombre: string;
  arbol: string;
  /** Usa armas o herramientas (Bukijutsu): se eligen cuáles. */
  herramientas?: true;
  /** Las armas que valen con ella («¿Con qué técnica va?» de cada una); sin esto, cualquiera. */
  valen?: string[];
  /** Cuánto Tamaño maneja con ella. */
  maneja?: ManejaPlan;
  /** Un golpe de Taijutsu: las armas de Taijutsu con las que puede darlo, y el hilo en el Agarre, si quiere. */
  golpeaCon?: string[];
  /** Ōgata No Kiryū: armas grandes por las que puede canalizarla, si quiere (Ivan, 25-12-2026). */
  canaliza?: string[];
  /** Cuántas armas puede arrojar a la vez, si son pequeñas. */
  maximoArmas?: number;
  /** Puede repetirlo en su sombra: tiene Kage Shuriken (Ivan, 25-12-2026). */
  sombra?: Sombra;
  /** Puede salir de su Kit de Trampas, sin que se vea venir: una vez por kit. */
  mecanismo?: true;
  /** Si tiene variantes, la forma de cada una. */
  variantes?: (FormaDeLanzar & { nombre: string })[];
  /** Las que puede ponerle: las compradas de su rama y las que le presta una especialidad. */
  mejoras?: MejoraCombate[];
  /** Los clones suyos que pueden lanzarla, con su propia acción (Ivan, 24-12-2026). */
  clones?: string[];
  /** Sus Ninken que ahora no pueden, y por qué. */
  noPueden?: { nombre: string; motivo: string }[];
  /** Lo que puede ir con el golpe. */
  con?: AcompananteCombate[];
  /** A quién puede darle, si hay más de un rival a la vista. */
  contra?: string[];
  /** Ya lleva hechos los sellos (Sekkō Inyō): no gasta acción. */
  gratis?: true;
  /** Va con otra cosa: lo que hace, en vez de lo que cuesta (Ivan, 1-1-2027). */
  nota?: string;
  /** Por qué no puede ahora (cooldown). */
  motivo?: string;
}
export interface OpcionesDeTurno {
  tecnicas: TecnicaCombate[];
  /** Cómo puede esquivar y bloquear. */
  defensas?: { esquiva?: DefensaCombate; bloqueo?: DefensaCombate };
  /** Armas y herramientas que lleva encima. */
  herramientas: { nombre: string; cantidad: number; arroja: boolean; /** Es un arma: a ella se atan el hilo, el sello o la bomba de humo. */ arma?: true; /** Sale de su cuerpo: no se la pueden quitar. */ cuerpo?: true; /** Valor de Tamaño al arrojarla. */ peso?: number; ventajas?: ArmaConVentajas['ventajas']; soloEmpunada?: true }[];
  /** Lo que ya lleva atado y si atar le sale gratis (Kōgu No Ketsugō): cuánto le cuesta lo demás. */
  ata: { atadas: string[]; especialidades: string[]; /** Atacar con un arma empuñada le cuesta 1 acción más: volver a empuñarla. */ desarmado?: true };
}
export type FichaCombate = { nombre?: string; exp: number; atributos: unknown; datos: unknown };

/** Kansetsu Dageki es pasiva: aquí solo se elige qué hace el Agarre. Kōsoku Shime va con él. */
const NOTA_DEL_AGARRE: Record<string, string> = {
  TAIJ302E: 'Pasiva: ya actúa sola. Elígela solo si quieres que tu Agarre lesione en vez de hacer daño. No gasta acción',
  TAIJ303E: 'Va con tu Agarre, sin gastar acción',
};
const DE_DISTANCIA = /^de (rango|alcance)( maximo)?$/;
const DE_RADIO = /^de radio( central| al impactar| de area|\/rango)?$/;
/** Se eligen en las ventanas aparte. */
/** Kyōyū Kankaku se hace con otros dos y Kage Shuriken es la «sombra» de un lanzamiento. */
const APARTE_GRATIS = ['YAMA303E', 'BUKI202E'];
/** La Esquiva, el Bloqueo, el Kawarimi y Uchi Mawashi se eligen al reaccionar (defensas); las Resistencias, al liberarse. */
const APARTE = [ID_ESQUIVA, ID_BLOQUEO, ID_KAWARIMI, UCHI_MAWASHI, 'RESI001R', 'RESI002R', 'RESI003R'];

function comoVa(t: TecnicaLanzada, chakra: number, herramientas: boolean, yo?: Combate['participantes'][number], conDaño = false): FormaDeLanzar {
  // Un agujero, una grieta o una montaña: dónde se abre o se levanta (huecos.ts del motor).
  const hueco = yo ? medidasDeHueco(yo, t) : null;
  if (hueco) return { chakra, apunta: true, alcance: hueco.alcance, ...(hueco.radio ? { radio: hueco.radio } : {}) };
  // El Insecto Reina se pone a mano (reina.ts).
  if (yo && esReina(t)) return { chakra, apunta: true, alcance: alcanceDeReina(yo) };
  if (t.variante === ELEVACION) return { chakra, apunta: true, alcance: 250 };
  const metros = (re: RegExp) => Math.max(0, ...t.efectos.filter((e) => re.test(normalizar(e.tipo))).map((e) => e.valor ?? 0));
  const alcance = metros(DE_DISTANCIA);
  const radio = metros(DE_RADIO);
  // Un golpe cuerpo a cuerpo va a quien se tiene delante: no se apunta.
  const cuerpo = (alcance > 0 && alcance <= 3) || (!alcance && /taijutsu/i.test(t.naturaleza));
  // Las que guía él contra cada rival (Hachi Hebi, Yamata, clones) no se apuntan a un punto.
  // Choetsu: dónde reaparece, a 10 m como mucho.
  if (esChoetsu(t)) return { chakra, apunta: true, alcance: 10 };
  if (metrosDeSalto(t)) return { chakra, apunta: true, alcance: metrosDeSalto(t) };
  const deLejos = !cuerpo && !VAN_SOLAS.includes(t.id) && (alcance > 0 || radio > 0 || !!t.forma || esOfensiva(t));
  return {
    chakra,
    // Reforzar el jutsu de un choque no va a ningún sitio nuevo.
    apunta: !(yo && refuerzaCon(yo, t.id)) && (herramientas || (!t.centroUsuario && deLejos)),
    ...(esOfensiva(t) ? { ofensiva: true as const } : {}),
    ...(cuerpo && esOfensiva(t) && !herramientas && !t.centroUsuario ? { cuerpo: true as const } : {}),
    ...(yo && necesitaChoque(yo, conDaño ? { ...t, efectos: [...t.efectos, { valor: 1, tipo: 'de Daño' }] } : t) ? { choca: true as const } : {}),
    ...(alcance ? { alcance } : {}),
    ...(radio ? { radio } : {}),
    ...(rectaSiApunta(t) && enCono(t) ? { proyectiles: cuantosProyectiles(t) } : {}),
    ...(rectaSiApunta(t) || (herramientas && !radio && !cuerpo) ? { recta: true as const } : {}),
  };
}

/** Con su efecto ya calculado («4 de Daño»); si el nombre es la fórmula («[MCCKx1] Daño»), se llama como su efecto. */
function paraElegir(m: MejoraTecnica, atr: Parameters<typeof efectosDe>[1], nivel: number, de?: string): MejoraCombate {
  const efecto = efectosDe(m.efecto.trim().replace(/^\+(?=\[)/, ''), atr, nivel).map((e) => (e.valor === null ? e.tipo : `${e.valor} ${e.tipo}`)).join(' · ') || m.efecto;
  return { indice: m.indice, nombre: m.nombre.includes('[') ? efecto : m.nombre, efecto, nivel: m.nivel, chakra: leerCosteTecnica(m.coste).activacion ?? 0, ...(de ? { de } : {}) };
}

/** Las armas grandes que lleva y puede empuñar. */
async function armasGrandes(inventarioFicha: unknown, rutaDocs: string): Promise<string[]> {
  const { inventario } = await inventarioDe(inventarioFicha, rutaDocs);
  const catalogo = await catalogoDeUso(rutaDocs);
  return [...new Set(inventario.empunadas.map((o) => o.nombre))].filter((n) => {
    const o = buscarArma(catalogo, n);
    return !!o && o.tamano === 3 && usosDe(o).canalizar;
  });
}

/** Lo que puede lanzar, sin mejoras. */
export async function opcionesDeTurno(f: FichaCombate, c: Combate, rutaDocs: string): Promise<OpcionesDeTurno> {
  return calcular(f, c, rutaDocs, null) as Promise<OpcionesDeTurno>;
}

/** La misma técnica con las mejoras que elige: su Chakra, su Rango y su Radio (Ivan, 22-12-2026). */
export async function tecnicaConMejoras(f: FichaCombate, c: Combate, rutaDocs: string, con: ConMejoras): Promise<TecnicaCombate | { motivo: string }> {
  if (esLiberarse(con.id)) {
    // Las mejoras son de su Resistencia: solo suman su Chakra.
    const o = await opcionesDeTurno(f, c, rutaDocs);
    const t = o.tecnicas.find((x) => x.id === con.id);
    const van = con.mejoras.map((i) => t?.mejoras?.find((m) => m.indice === i));
    if (!t || con.prestadas.length || van.some((m) => !m)) return { motivo: 'No tienes esa mejora para liberarte.' };
    return { ...t, chakra: van.reduce((n, m) => n + m!.chakra, 0) };
  }
  const r = await calcular(f, c, rutaDocs, con);
  if ('motivo' in r) return r;
  return r.tecnicas[0] ?? { motivo: 'No tienes esa técnica.' };
}

async function calcular(f: FichaCombate, c: Combate, rutaDocs: string, con: ConMejoras | null): Promise<OpcionesDeTurno | { motivo: string }> {
  const yo = c.participantes.find((p) => p.esPJ);
  const atr = yo ? atributosEnCombate(yo) : leerAtributos(f.atributos);
  const tope = nivelMaxTecnica(nivelPorExp(f.exp));
  const datos = (f.datos ?? {}) as { arboles?: unknown; inventario?: unknown; basicos?: { sexoGenero?: unknown } };
  const suyos = new Set((Array.isArray(datos.arboles) ? datos.arboles : []).map((a) => `${(a as { documento?: string } | null)?.documento}.md`));
  const tecnicas: TecnicaCombate[] = [];
  const cooldown = (id: string, naturaleza: string) => {
    const cargando = yo ? motivoCargando(yo, id, naturaleza) : null;
    if (cargando) return { motivo: cargando };
    const maniobra = yo ? (motivoManiobra(c, yo, id, []) ?? (torpe(yo) ? motivoNoActua(yo, naturaleza) : null)) : null;
    // Kansetsu Dageki y Kōsoku Shime, segundo a segundo: puede haberlo agarrado para entonces, y se mira en su segundo.
    if (maniobra && !(c.iniciativas && DEL_AGARRE.includes(id) && !(yo && torpe(yo)))) return { motivo: maniobra };
    const aparte = yo ? (motivoTsuga(c, yo, id) ?? motivoCuatroPatas(yo, id) ?? motivoSellos(yo, { id, naturaleza }, [], c.turno) ?? motivoSanpo(c, yo, id)) : null;
    if (aparte) return { motivo: aparte };
    const m = yo && !(id === 'JIKI302E' && puedeTaiso(c, yo)) ? motivoCooldown(yo, id, c) : null;
    // Lo que no es descanso (gira en el Tsūga, sin voz…) dice su motivo de verdad (Ivan, 27-12-2026).
    return m ? { motivo: /cooldown \(/.test(m) ? 'En cooldown: la has usado en el turno anterior.' : m } : {};
  };
  const prestadasAhora = especialidadesPrestadas(yo);
  const especialidades = [...(await especialidadesDelPJ(f.datos, rutaDocs)), ...prestadasAhora];
  const grandes = especialidades.includes(OGATA_NO_KIRYU) ? await armasGrandes(datos.inventario, rutaDocs) : [];
  /** El Chakra de esa técnica sin mejoras, sus efectos y las mejoras que ha comprado: para lo que se elige junto a otra cosa. */
  const suya = async (id: string): Promise<{ nombre: string; chakra: number; efectos: { valor: number | null; tipo: string }[]; mejoras: MejoraCombate[] } | null> => {
    const t = await tecnicaParaUso(rutaDocs, id);
    if ('motivo' in t) return null;
    const enFicha = comprobarEnFicha(f.datos, t, [], prestadasAhora);
    if ('motivo' in enFicha) return null;
    const uso = usoDeTecnica(t, [], 'activar', atr, enFicha.arboles, 0, tope);
    if ('motivo' in uso) return null;
    return { nombre: t.tecnica.nombre, chakra: uso.chakra, efectos: uso.efectos, mejoras: mejorasCompradas(f.datos, t).map((m) => paraElegir(m, atr, numeroDeNivel(t.datos.nivel))) };
  };
  const rivales = yo ? [...new Set(c.participantes.filter((x) => enPie(x) && !delBandoPJ(c, x) && aLaVista(c, yo, x)).map((x) => nombreALaVista(c, x)))] : [];
  const conGolpe = async (id: string): Promise<AcompananteCombate[]> =>
    Promise.all(
      (yo ? acompanantes(c, yo, id) : []).map(async (a) => {
        const ella = await suya(a.id);
        const otra = a.defensa ? await suya(a.defensa === 'bloqueo' ? ID_BLOQUEO : ID_ESQUIVA) : a.id === 'TAIJ202E' ? await suya('TAIJ002R') : a.maximo ? await suya(id) : null;
        const puesta = !!a.defensa && !!yo![a.defensa];
        return { ...a, chakra: (ella?.chakra ?? 0) + (puesta ? 0 : (otra?.chakra ?? 0)), ...(otra?.mejoras.length && !puesta && !a.maximo ? { mejoras: otra.mejoras } : {}) };
      }),
    );
  for (const doc of (await tecnicasPJ(rutaDocs)).values()) {
    if (con && doc.id !== con.id) continue;
    if (!suyos.has(doc.documento) || APARTE.includes(doc.id)) continue;
    const t0 = await tecnicaParaUso(rutaDocs, doc.id);
    if ('motivo' in t0) continue;
    // Sin coste indicado: es una pasiva o se declara con otra técnica (el Kawarimi, Jihi y otras sí se lanzan).
    if ((t0.datos.coste.activacion === null && (!SE_LANZAN_GRATIS.includes(doc.id) || APARTE_GRATIS.includes(doc.id))) || vaConOtra(doc.id) || motivoSeComeSolo(doc.id)) continue;
    const enFicha = comprobarEnFicha(f.datos, t0, con?.mejoras ?? [], prestadasAhora);
    if (esPildora(doc.id) && con?.mejoras.length) return { motivo: SIN_MEJORAS };
    const t = segunSexo(t0, sexoDe(datos.basicos?.sexoGenero));
    if (con && 'motivo' in enFicha) return enFicha;
    if ('motivo' in enFicha || 'motivo' in t) continue;
    const pres = prestamoDeMejoras(especialidades, { id: doc.id, naturaleza: t.datos.naturaleza, efecto: t.efecto });
    const deOtra = pres ? await tecnicaParaUso(rutaDocs, pres.tecnica) : null;
    const donante = deOtra && !('motivo' in deOtra) ? deOtra : null;
    const prestables = donante ? mejorasCompradas(f.datos, donante) : [];
    const prestadas = (con?.prestadas ?? []).map((i) => prestables.find((m) => m.indice === i));
    if (prestadas.some((m) => !m) || new Set(prestadas).size !== prestadas.length) return { motivo: `Ninguna especialidad te presta esa mejora para ${doc.nombre}.` };
    const nivel = numeroDeNivel(t.datos.nivel);
    const mejoras = [...mejorasCompradas(f.datos, t).map((m) => paraElegir(m, atr, nivel)), ...prestables.map((m) => paraElegir(m, atr, nivel, donante!.tecnica.nombre))];
    let motivo = '';
    // Ryūha No Chūkei y Shuriken Kage Bunshin no dicen «Bukijutsu» en su texto, pero van con armas.
    const herramientas = /bukijutsu/i.test(t.datos.naturaleza) || !!manejaConTecnica(t.tecnica.id, atr, especialidades);
    const forma = (x: TecnicaParaUso): FormaDeLanzar | null => {
      const suyas = mejorasPedidas(x, con?.mejoras ?? []);
      const uso = 'motivo' in suyas ? suyas : usoDeTecnica(x, [...suyas, ...(prestadas as MejoraTecnica[])], 'activar', atr, enFicha.arboles, 0, tope);
      if ('motivo' in uso) {
        motivo = uso.motivo;
        return null;
      }
      // Un Terumi: el jutsu que sale de la boca lleva su Dominio, con su coste.
      if (yo) uso.chakra = costeDeComer(yo, x.tecnica.id, uso.chakra, con?.mejoras.length ?? 0) + costeDeDeclaradas(conDominio(yo, x.tecnica.id, []));
      // Honō No Renkei no va a ningún punto: refuerza el Katon de un compañero.
      if (x.variante === HONO) return { chakra: uso.chakra, apunta: false };
      const l = lanzada(x, uso);
      // La gran ola del Kaihō Suishō: la frontal va hacia donde diga; la otra, solo con Mizukaze Uzu sale de un punto.
      if (esOla(l) && yo) {
        const vortice = alcanceDeVortice(yo);
        return { chakra: uso.chakra, ofensiva: true, apunta: l.variante === OLA_FRONTAL || vortice > 0, ...(l.variante !== OLA_FRONTAL && vortice ? { alcance: vortice } : {}) };
      }
      // El Tsūga va en línea recta hacia donde diga, tan lejos como corra lo que queda de turno (tsuga.ts del motor).
      if (yo?.pos && x.tecnica.id === 'INUZ003R') {
        const gira = sigueGirando(yo, x.tecnica.id);
        const son = participantesDe(x.variante);
        // Con Sōretsu: los Ninken que pueden ir por su propia línea.
        const sueltos = (n: Combate['participantes'][number]) => {
          const s = (n.acciones ?? 0) + 1;
          const ninkens = losQueEmbisten(c, n, x.variante).flatMap((o) => (conSuTrayectoria(c, n, s, o) ? [{ nombre: o.nombre, alcance: avanceDeTsuga(c, o, 0, s) }] : []));
          return ninkens.length ? { ninkens, ...(son <= maximoJuntos(n) ? { juntos: true as const } : {}) } : {};
        };
        // En el Gatsūga cada uno paga lo suyo.
        const suParte = (n: Combate['participantes'][number]) => {
          const otros = pagaAMedias(c, n, x.tecnica.id, x.variante).length;
          return uso.chakra - otros * parteDelGatsuga(uso.chakra, otros);
        };
        const radio = radioDeGaroga(c, yo, son - 1);
        const mas = gira ? 0 : (l.efectos.find((e) => /^de velocidad$/i.test(e.tipo))?.valor ?? 0);
        // Con Enshō Tsūga lo puede iniciar un Ninken, con sus números.
        const inician = ninkenLibres(c, yo).filter((n) => !motivoTecnicaDeClon(n, x.tecnica.id) && !motivoNinken(c, n, x.tecnica.id, x.variante) && !motivoTsuga(c, n, x.tecnica.id, x.variante));
        const porClon = Object.fromEntries(
          inician.map((n) => {
            const suGiro = sigueGirando(n, x.tecnica.id);
            return [n.nombre, { chakra: suGiro ? 0 : suParte(n), alcance: avanceDeTsuga(c, n, suGiro ? 0 : 2 * modificador(n.atributos.FUE)), ...sueltos(n) }];
          }),
        );
        return {
          chakra: gira ? 0 : suParte(yo),
          ofensiva: true,
          apunta: true,
          recta: true,
          ...(radio ? { ancho: radio } : {}),
          alcance: avanceDeTsuga(c, yo, mas),
          // Esperando a un segundo posterior corre menos.
          alcances: [1, 2, 3].map((s) => avanceDeTsuga(c, yo, mas, s)),
          ...(inician.length ? { porClon } : {}),
          ...sueltos(yo),
          ...(son > 1 && ninkenLibres(c, yo)[0]?.invocacion?.hasta ? { separa: ninkenLibres(c, yo)[0]!.invocacion!.hasta! } : {}),
        };
      }
      // Insecto Explorador con «Zona extra»: un punto por zona, o solo el primero.
      const zonas = l.variante === 'Explorador' ? zonasDe(l) : 1;
      // Con la Reina puesta, los enjambres llegan a quien la lleva.
      const conReina = yo?.reina?.sobre && [KIKAICHU, HOI].includes(l.id) && c.participantes.some((o) => llevaReinaDe(c, yo, o)) ? yo.reina.rango : 0;
      const comoSiempre = comoVa(l, uso.chakra, herramientas, yo, mejoras.some((m) => /\bde daño/i.test(m.efecto)));
      // Elegir los Rinkaichū, o la orden del Hōi con ellos, no va a ningún punto; el toque, a 2 m (rinkaichu.ts del motor).
      if (l.id === RINKAICHU || (yo?.rinkaichu && l.id === HOI)) return { chakra: uso.chakra, apunta: false };
      if (yo?.rinkaichu && l.id === KIKAICHU) return { ...comoSiempre, alcance: TOQUE_RINKAICHU };
      if (yo?.rinkaichu && l.variante === 'Explorador') comoSiempre.alcance = alcanceConRinkaichu(yo, comoSiempre.alcance ?? 0);
      const f: FormaDeLanzar = {
        ...comoSiempre,
        ...(conReina > (comoSiempre.alcance ?? 0) ? { alcance: conReina } : {}),
        ...(zonas > 1 ? { zonas: true as const, juntos: true as const, ninkens: Array.from({ length: zonas - 1 }, (_, i) => ({ nombre: `Zona ${i + 2}`, alcance: comoSiempre.alcance ?? 0 })) } : {}),
      };
      // La Gordura que invierte en un jutsu Akimichi, de 0 a lo que admite (gordura.ts del motor).
      const conSosa = (n: number) => (yo ? costeRedistribuido(yo, x.tecnica.id, n) : n);
      const base = l.efectos.find((e) => /^de gordura m[aá]xima/i.test(e.tipo))?.valor ?? 0;
      const libre = enChoModo(yo);
      const admite = yo?.recursos?.Gordura ? Math.min(base + gorduraDeMas(yo, x.tecnica.id, base, x.variante), libre ? Infinity : gorduraPara(yo, x.tecnica.id)) : 0;
      // Lo que pasa de la base va con Chō Bubun Baika, que se cobra aparte.
      const deMas = admite > base ? { deMas: { desde: base, chakra: conSosa(uso.chakra + costeDeDeclaradas(conChoBubun([], 1)) * vecesBubun(x.tecnica.id, x.variante)) - conSosa(uso.chakra), nombre: 'Chō Bubun Baika' } } : {};
      // El Nikudan Sensha rueda en línea recta; la Gordura le da Velocidad y anchura (nikudan.ts del motor).
      if (yo && x.tecnica.id === 'AKIM002R' && !esPalma(yo, x.tecnica)) {
        const sigue = mismoNikudan(yo, x.tecnica.id, x.variante);
        const rueda = yo.pos && esRodar(yo, { id: x.tecnica.id, variante: x.variante });
        const puesta = yo.mantenidas.find((m) => m.id === x.tecnica.id);
        const suya = sigue ? (puesta?.gordura ?? 0) : 0;
        const expande = seExpandeAntes(yo, { id: x.tecnica.id, variante: x.variante });
        const avance = (n: number) => avanceDeTsuga(c, yo, n, (yo.acciones ?? 0) + (expande ? 2 : 1));
        const yaCorre = sigueGirando(yo, x.tecnica.id) ? 0 : sigue ? (suya || (puesta?.gorduraLibre ?? 0)) : 0;
        const elige = !sigue && admite > 0;
        return {
          chakra: sigue ? 0 : uso.chakra,
          ...(rueda ? { ofensiva: true as const, apunta: true, recta: true as const, alcance: avance(yaCorre), ...(anchoAlRodar(suya) ? { ancho: anchoAlRodar(suya) } : {}) } : { ...f, chakra: sigue ? 0 : uso.chakra }),
          ...(expande ? { expande: true as const } : {}),
          ...(elige ? { unidad: { nombre: 'puntos de Gordura', chakra: 0, minimo: libre ? base : 0, maximo: admite, cono: false, ...(rueda ? { porUnidad: { alcance: (avance(admite) - avance(0)) / admite, ...(libre ? {} : { ancho: 0.5 }) } } : {}) } } : {}),
        };
      }
      if (admite > 0 && !esPalma(yo!, x.tecnica)) return { ...f, chakra: conSosa(uso.chakra), unidad: { nombre: 'puntos de Gordura', chakra: 0, minimo: libre ? base : 0, maximo: admite, cono: false, ...deMas } };
      const cada = costePorUnidad(x.datos.coste.texto);
      const nombre = nombreDeUnidad(x.datos.coste.texto);
      const varias = VARIAS_A_LA_VEZ[x.tecnica.id];
      if (varias) return { ...f, unidad: { nombre: varias.nombre, chakra: 0, minimo: varias.minimo, maximo: varias.maximo, cono: false } };
      // Sabaku Kyū: cada Unidad de más la hace más difícil de romper.
      const arena = yo && x.tecnica.id === 'JIKI301E' && /ky[uū]$/i.test(x.variante ?? '') ? unidadesLibres(c, yo) : null;
      if (arena && arena.total > 1) return { ...f, unidad: { nombre: 'Unidades de Satetsu', chakra: 0, maximo: arena.total, cono: false } };
      const listos = [KIKAICHU, HOI].includes(x.tecnica.id) ? enjambresListos(yo) : null;
      if (listos !== null) return listos > 1 ? { ...f, unidad: { nombre: 'enjambres', chakra: 0, maximo: listos, cono: false } } : f;
      if (!cada || !nombre || !esOfensiva(l)) return f;
      const porNivel = maximoPorNivel(x.tecnica.texto, nivelesDeArbol(enFicha.arboles.find((a) => a.documento === x.documento)?.ramas ?? []));
      const suyo = MAXIMO_DE_LA_TECNICA[x.tecnica.id];
      const maximo = porNivel?.maximo ?? (suyo ? suyo + extraPorUso(uso.efectos) : 10);
      return { ...f, unidad: { nombre, chakra: cada, maximo, cono: !!f.recta && enCono({ ...l, proyectiles: 2 }) } };
    };
    const formas = formasDeCeniza(doc.id, especialidades).filter((nombre) => nombre !== HONO || (yo && !motivoHono(c, yo)));
    formas.push(...formasDeOla(doc.id).filter((nombre) => !motivoOla(c, yo ?? c.participantes[0]!, doc.id, nombre)));
    formas.push(...formasDeHueco(doc.id, especialidades), ...formasDeExtremidad(doc.id), ...formasDeBubun(doc.id, especialidades));
    // Las píldoras Akimichi: la que toca, con la especialidad que da.
    const pildoras = yo && esPildora(doc.id) ? await formasDePildora(yo, rutaDocs) : [];
    formas.push(...pildoras);
    if (esPildora(doc.id) && !pildoras.length) continue;
    // Kirisaku No Inuzuka: solo las que puede ahora.
    const posturas = formasDeShikyaku(doc.id, especialidades);
    const posibles = posturas.filter((nombre) => !yo || !motivoNinken(c, yo, doc.id, nombre));
    formas.push(...(posibles.length ? posibles : posturas));
    // Sin Ninken a mano (o sin transformar, para Sōtōrō) no puede: que lo diga la ventana.
    const motivoDeForma = yo && !posibles.length ? motivoNinken(c, yo, doc.id, posturas[1]) : null;
    if (yo) formas.push(...repartosDeDragones(c, yo, doc.id));
    // Girando en pleno Tsūga embiste con la forma y las mejoras con que lo lanzó.
    const gira = doc.id === 'INUZ003R' && sigueGirando(yo, doc.id) ? formaDeGiro(yo) : undefined;
    if (gira) formas.splice(0, formas.length, gira);
    // Fundidos en Sōtōrō, solo Gatsūga.
    else if (doc.id === 'INUZ003R' && vaFundido(c, yo)) formas.push('Gatsūga');
    // Garōga Kaidō y Sōretsu: con más Ninken libres, de tres o más, él o uno de los suyos.
    else if (doc.id === 'INUZ003R' && yo) {
      const inician = [yo, ...ninkenLibres(c, yo)].filter((n) => !motivoTecnicaDeClon(n, doc.id));
      const mas = Array.from({ length: Math.max(0, maximoDeGatsuga(yo) - 2) }, (_, i) => gatsugaDe(i + 3)).filter((v) => inician.some((n) => !motivoNinken(c, n, doc.id, v)));
      if (mas.length) formas.push(...variantesDe(t.efecto), ...mas);
    }
    // Explorador y Reina: solo hay uno de cada (explorador.ts y reina.ts del motor).
    const insectos = !!yo && doc.id === 'ABUR003R';
    if (insectos) formas.push(...[...variantesDe(t.efecto), ...formasDeExplorador(doc.id, especialidades)].filter((v) => !motivoExplorador(yo, doc.id, v) && !motivoReina(yo, doc.id, v)));
    if (doc.id === RINKAICHU && (!yo || motivoRinkaichu(c, yo, doc.id))) continue;
    // La vasija de los Aburame, si le queda el turno entero (vasija.ts del motor).
    const vasija = yo ? formasDeVasija(doc.id, especialidades, yo).filter((v) => !motivoVasija(yo, doc.id, v)) : [];
    if (doc.id === 'ABUR302E' && (!vasija.length || (await motivoSinVasija(datos, rutaDocs)))) continue;
    formas.push(...vasija);
    // Sin acciones o sin movimiento no puede rodar, pero sí expandirse.
    const caben = (nombre: string) => !yo || doc.id !== 'AKIM002R' || !motivoTsuga(c, yo, doc.id, nombre);
    const variantes = (gira || pildoras.length || formas.length > 1 || (doc.id === 'INUZ003R' && formas.length) || posturas.length || insectos || vasija.length ? formas : variantesDe(t.efecto)).filter(caben).flatMap((nombre) => {
      const x = forma(conVariante(t, nombre, especialidades, vaFundido(c, yo)));
      return x ? [{ nombre, ...x }] : [];
    });
    const base = variantes[0] ?? (variantesDe(t.efecto).length ? null : forma(t));
    if (con && !base) return { motivo };
    if (!base) continue;
    const van = await conGolpe(doc.id);
    tecnicas.push({
      id: doc.id,
      nombre: doc.nombre,
      arbol: t.arbolAcademia ?? doc.lugar.split('›')[0]!.trim(),
      chakra: base.chakra,
      apunta: base.apunta,
      ...(base.alcance ? { alcance: base.alcance } : {}),
      ...(base.radio ? { radio: base.radio } : {}),
      ...(base.ofensiva ? { ofensiva: true as const } : {}),
      ...(base.choca ? { choca: true as const } : {}),
      ...(van.length ? { con: van } : {}),
      ...(base.cuerpo && rivales.length > 1 ? { contra: rivales } : {}),
      ...(yo && sellosListos(yo, { id: doc.id, naturaleza: t.datos.naturaleza }) ? { gratis: true as const } : {}),
      ...(base.recta ? { recta: true as const } : {}),
      ...(base.porClon ? { porClon: base.porClon } : {}),
      ...(base.proyectiles ? { proyectiles: base.proyectiles } : {}),
      ...(base.unidad ? { unidad: base.unidad } : {}),
      // Cada arma de más sube 1 el nivel del lanzamiento, y varias no llevan mejoras (BUKI002R).
      ...(doc.id === ID_ATAQUE_ARROJADIZO ? { maximoArmas: con?.mejoras.length || con?.prestadas.length ? 1 : Math.max(1, Math.min(Math.floor(manejaHasta(ID_ATAQUE_ARROJADIZO, atr, especialidades, 2).maximo / pesaAlManejar(ID_ATAQUE_ARROJADIZO, 1, especialidades)), Math.min(tope, NIVEL_MAXIMO_JUTSU) + 1)) } : {}),
      ...(doc.id === ID_ATAQUE_ARROJADIZO && yo && especialidades.includes(KAGE_SHURIKEN) ? { sombra: sombraDe(yo) } : {}),
      ...(herramientas ? { herramientas: true as const } : {}),
      ...(grandes.length && base.ofensiva && !herramientas && seCanaliza(t) ? { canaliza: grandes } : {}),
      ...(variantes.length ? { variantes } : {}),
      ...(NOTA_DEL_AGARRE[doc.id] ? { nota: NOTA_DEL_AGARRE[doc.id] } : {}),
      ...(mejoras.length && !esPildora(doc.id) && !sigueGirando(yo, doc.id) && !mismoNikudan(yo, doc.id, 'Nikudan Sensha') ? { mejoras } : {}),
      ...cooldown(doc.id, t.datos.naturaleza),
      ...(doc.id === KIKAICHU && enjambresListos(yo) === 0 ? { motivo: 'No te quedan enjambres.' } : {}),
      ...(yo && motivoInsectos(c, yo, doc.id) ? { motivo: motivoInsectos(c, yo, doc.id)! } : {}),
      ...(motivoDeForma ? { motivo: motivoDeForma } : {}),
    });
  }
  const ata = { atadas: yo?.atadas ?? [], especialidades: especialidades.filter((x) => x === ID_KOGU || x === ID_SHUNKAN || x === TOMEI_SOBI || x === RYUHA_NO_CHUKEI), ...(yo?.efectos.some((e) => e.nombre === DESARMADO) ? { desarmado: true as const } : {}) };
  if (con) return { tecnicas, herramientas: [], ata };
  // Técnicas de aldea y generales (normas 10.2 y 10.3), al nivel que tiene.
  for (const t of (await tecnicasSueltas(rutaDocs)).values()) {
    const tiene = sueltaEnFicha(f.datos, t);
    if (!tiene) continue;
    const forma = (variante: string | null) => {
      const uso = usoTecnicaSuelta(t, { nivel: tiene.nivel, variante }, tiene, atr, arbolesParaPasivas(f.datos), tope);
      return 'motivo' in uso ? null : comoVa(lanzadaSuelta(t, uso), uso.chakra, false, yo);
    };
    const variantes = [...formasDeHueco(t.id, [], tiene.nivel), ...tiene.variantes].flatMap((nombre) => {
      const x = forma(nombre);
      return x ? [{ nombre, ...x }] : [];
    });
    const base = variantes[0] ?? forma(null);
    if (!base) continue;
    tecnicas.push({ id: t.id, arbol: t.clase === 'aldea' ? (t.aldea ?? 'Aldea') : 'Generales', ...base, nombre: t.nombre, ...(base.cuerpo && rivales.length > 1 ? { contra: rivales } : {}), ...(yo && sellosListos(yo, t) ? { gratis: true as const } : {}), ...(variantes.length ? { variantes } : {}), ...cooldown(t.id, t.naturaleza) });
  }
  tecnicas.push(...deClavadas(c));
  if (yo && puedeChasquear(c, yo)) tecnicas.push({ id: idDeClavada('chasquido', 0), nombre: 'Encender la ceniza con un chasquido', arbol: 'Ceniza', chakra: 0, apunta: false });
  if (yo) {
    const clones = [...clonesLibres(c, yo), ...ninkenLibres(c, yo)].filter((x) => !motivoNoActua(x));
    const suyos = ninkenDe(c, yo);
    for (const t of tecnicas) {
      const saben = /^(CLAVADA|REMEDIO):/.test(t.id) ? [] : clones.filter((x) => !motivoTecnicaDeClon(x, t.id) && !motivoCooldown(x, t.id, c) && !motivoTsuga(c, x, t.id));
      if (saben.length) t.clones = saben.map((x) => x.nombre);
      // Por qué no puede su Ninken: si se lo manda, se le dice (leer-turno.ts; Ivan, 27-12-2026).
      const noSaben = /^(CLAVADA|REMEDIO):/.test(t.id) ? [] : suyos.flatMap((x) => (saben.includes(x) ? [] : [{ nombre: x.nombre, motivo: (clones.includes(x) ? null : `${x.nombre} no puede actuar ahora.`) ?? motivoTecnicaDeClon(x, t.id) ?? motivoCooldown(x, t.id, c) ?? motivoTsuga(c, x, t.id) ?? '' }]));
      if (noSaben.length) t.noPueden = noSaben;
    }
    const tocan = clones.filter((x) => x.invocacion?.golpe);
    if (tocan.length) tecnicas.push({ id: TOQUE_DE_CLON, nombre: 'Un clon toca a un rival y se deshace sobre él', arbol: 'Clones', chakra: 0, apunta: false, clones: tocan.map((x) => x.nombre) });
    // El rastro de Yoshi No Ko, solo con esa rama (Ivan, 26-12-2026).
    if (tecnicas.some((t) => t.id === 'INUZ002R')) {
      for (const o of c.participantes.filter((x) => aLaVista(c, yo, x))) {
        const huelen = ninkenLibres(c, yo).filter((x) => !motivoNoActua(x) && puedeOlfatear(c, x).includes(o));
        if (huelen.length) tecnicas.push({ id: idDeOlfatear(o.nombre), nombre: `Memorizar el olor de ${o.nombre} (cerca de él o de un arma suya, o tras morderlo)`, arbol: 'Rastro del Ninken', chakra: 0, apunta: false, clones: huelen.map((x) => x.nombre) });
      }
      const marcan = ninkenLibres(c, yo).filter((x) => !motivoNoActua(x) && porMarcar(c, x).length);
      if (marcan.length) tecnicas.push({ id: ID_MARCAR, nombre: `Marcar a los rivales a ${radioDeMarca(c, marcan[0]!)} m o menos de tu Ninken (Shuryō Mark)`, arbol: 'Rastro del Ninken', chakra: 0, apunta: false, clones: marcan.map((x) => x.nombre) });
    }
    tecnicas.push(...deConcentrarse(c, yo));
    // Liberarse de quien lo retiene (13.8), con las mejoras de su Resistencia.
    for (const x of retenidoPor(c, yo)) {
      const r = await suya(RESISTENCIA[x.tipo]!);
      const de = buscarParticipante(c, x.de)!;
      const van = tecnicas.length;
      tecnicas.push({ id: idDeLiberarse(x.tipo, nombreALaVista(c, de)), nombre: `Liberarte de ${nombreALaVista(c, de)} (${x.que})`, arbol: 'Resistencia', chakra: 0, apunta: false, ...(r?.mejoras.length && !(yo.cooldowns[RESISTENCIA[x.tipo]!] ?? 0) ? { mejoras: r.mejoras } : {}), ...(x.motivo ? { motivo: x.motivo } : {}) });
      // Dos rivales que se ven iguales: uno solo en la lista.
      if (tecnicas.slice(0, van).some((t) => t.id === tecnicas[van]!.id)) tecnicas.pop();
    }
    // Moverse oculto (13.6): solo tiene su segundo cuando el turno va segundo a segundo.
    if (c.iniciativas && c.mapa) {
      const no = yo.hides ? 'Ya has hecho tu Hide de este turno.' : (yo.aturdido ? 'Estás aturdido.' : motivoInmovilizado(yo));
      tecnicas.push({ id: OCULTARSE, nombre: 'Moverte oculto (Hide)', arbol: 'Sigilo', chakra: 0, apunta: false, ...(no ? { motivo: no } : {}) });
    }
  }
  const ocultarse = tecnicas.find((t) => t.id === OCULTARSE);
  const { inventario, equipo } = await inventarioDe(datos.inventario, rutaDocs);
  const forma = { chakra: 0, apunta: false };
  if (ocultarse && unidadesDe(inventario, MANTA)) Object.assign(ocultarse, { nombre: 'Ocultarte (Hide)', variantes: [{ ...forma, nombre: 'Moverte oculto' }, { ...forma, nombre: BAJO_LA_MANTA }] });
  // El golpe desde el Kit de Trampas que lleva en el cuerpo, una vez por kit.
  const arrojadizo = tecnicas.find((t) => t.id === ID_ATAQUE_ARROJADIZO);
  if (yo && arrojadizo && unidadesDe(inventario, KIT_DE_TRAMPAS) && !yo.kitSinSigilo) arrojadizo.mecanismo = true;
  if (yo) yo.protege = loQueProtege([...equipo, ...Object.values(inventario).flat().map((o) => o.nombre)]);
  const lleva = Object.entries(inventario).flatMap(([categoria, l]) => l.map((o) => ({ nombre: o.nombre, categoria }))).filter((o) => o.nombre !== VASIJA);
  const catalogo = await catalogoDeUso(rutaDocs);
  const quien = { clan: clanDe(f.nombre ?? yo?.nombre ?? ''), especialidades };
  const comoSeUsa = (nombre: string) => buscarArma(catalogo, nombre, quien);
  // Los Kodon mandan senbon que son su Chakura Tō y gastan sus shurikens (15.4).
  if (quien.clan === 'kodon' && lleva.some((o) => o.nombre === 'Shuriken')) lleva.push({ nombre: 'Chakura Tō: Senbon', categoria: 'arrojadizas' });
  const budoin = !!yo?.mantenidas.some((m) => m.id === 'SNJU001R');
  const comoArma = (nombre: string) => {
    const o = comoSeUsa(nombre);
    if (!o || o.categoria === 'herramientas') return {};
    return { peso: tamanoDe(o, true), ...(o.chakura || budoin ? { ventajas: ventajasDeArma(o) } : {}), ...(!o.chakura && budoin ? { soloEmpunada: true as const } : {}) };
  };
  if (yo) tecnicas.push(...deRemedios(c, yo, (n) => unidadesDe(inventario, n)));
  // Las que puede sacar ahora de sus técnicas (Ivan, 25-12-2026).
  const armas = (l: { nombre: string; categoria: string; tamano: number }[]) => l.filter((o) => o.categoria !== 'herramientas');
  const creadas = yo ? armasCreadasAhora(yo, c.turno, armas(lleva.flatMap((o) => comoSeUsa(o.nombre) ?? [])), armas(catalogo)) : [];
  // Las piezas sueltas de un par (Espadas Kunai, Ōishi no ha; Ivan, 1-1-2027): salen de los que lleva.
  for (const par of new Set(lleva.map((o) => o.nombre))) lleva.push(...piezasDe(par).map((x) => ({ nombre: x.nombre, categoria: 'empunadas' })));
  const herramientas: OpcionesDeTurno['herramientas'] = [...creadas.map((o) => ({ arroja: false, ...o, arma: true as const })), ...[...new Map(lleva.map((o) => [o.nombre, o])).values()].map((o) => ({ nombre: o.nombre, cantidad: Math.max(1, unidadesDe(inventario, comoSeUsa(o.nombre)?.gasta ?? o.nombre)) * (parDe(o.nombre) ? cuantasTrae(o.nombre) : 1), arroja: o.categoria !== 'herramientas' && !!comoSeUsa(o.nombre) && seArroja(comoSeUsa(o.nombre)!, quien.clan === 'sarutobi'), ...(o.categoria === 'herramientas' ? {} : { arma: true as const, ...comoArma(o.nombre) }) }))];
  // Qué armas valen con cada una, probándolas de una en una con el motor; si pesa de más, lo dice motivoManejar.
  const SOBRADO = { FUE: 200, DES: 200, CCK: 200, INT: 200 };
  const suArma = (nombre: string) => (creadas.some((x) => x.nombre === nombre) ? null : comoSeUsa(nombre));
  for (const t of tecnicas) {
    const maneja = t.herramientas ? manejaConTecnica(t.id, atr, especialidades) : null;
    if (maneja) {
      t.maneja = maneja;
      const arroja = [ID_ATAQUE_ARROJADIZO, SHURIKEN_KAGE_BUNSHIN].includes(t.id);
      t.valen = herramientas.filter((h) => h.arma).flatMap((h) => {
        const o = suArma(h.nombre);
        return (o ? !('motivo' in usoDeArmas(t.id, [o], SOBRADO, 0, false, especialidades, false, { sarutobi: quien.clan === 'sarutobi' })) : !arroja || h.arroja) ? [h.nombre] : [];
      });
    } else if (golpeaConBrazos(t.id) || t.id === AGARRE) {
      const suyas = herramientas.flatMap((h) => ((h.arma ? golpeaConBrazos(t.id) && suArma(h.nombre) && usosDe(suArma(h.nombre)!).taijutsu : t.id === AGARRE && esHilo(h.nombre)) ? [h.nombre] : []));
      if (suyas.length) t.golpeaCon = suyas;
    }
  }
  return {
    tecnicas,
    herramientas,
    ata,
    ...(yo ? { defensas: await comoSeDefiende(yo, c, suya) } : {}),
  };
}

const RESISTENCIA: Record<string, string> = { control_fisico: 'RESI001R', control_mental: 'RESI002R', ilusion: 'RESI003R' };

/** La Esquiva y el Bloqueo con sus mejoras, y la especialidad que va con cada una (Ivan, 29-12-2026). */
async function comoSeDefiende(
  yo: Combate['participantes'][number],
  c: Combate,
  suya: (id: string) => Promise<{ nombre: string; chakra: number; efectos: { valor: number | null; tipo: string }[]; mejoras: MejoraCombate[] } | null>,
): Promise<NonNullable<OpcionesDeTurno['defensas']>> {
  const de = async (id: string, puesta: number | undefined, base: (e: { valor: number | null; tipo: string }[]) => number, sube: RegExp, esp: { id: 'DEFE101E' | 'DEFE202E'; detalle: string; motivo: string | null }): Promise<DefensaCombate | undefined> => {
    const t = await suya(id);
    if (!t) return undefined;
    const e = yo.especialidades?.includes(esp.id) ? await suya(esp.id) : null;
    return {
      ...(puesta === undefined ? {} : { activa: true as const }),
      chakra: puesta === undefined ? t.chakra : 0,
      valor: puesta ?? base(t.efectos),
      mejoras: puesta === undefined ? t.mejoras.map((m) => ({ ...m, sube: Number(sube.exec(m.efecto)?.[1] ?? 0) })) : [],
      ...(e ? { especialidad: { id: esp.id, nombre: e.nombre, detalle: esp.detalle, chakra: e.chakra, valor: e.efectos.find((x) => /m[aá]ximo|desviado/i.test(x.tipo))?.valor ?? 0, ...(esp.motivo ? { motivo: esp.motivo } : {}) } } : {}),
    };
  };
  const esquiva = await de(ID_ESQUIVA, yo.esquiva?.nivel, () => 1, /^\+?(\d+) de nivel/i, { id: ID_KAWARIMI, detalle: 'Te cambias por un objeto: no pagas la Esquiva ni gasta acción, y si dejan de verte tu siguiente acción es sigilosa. Pide la Postura Defensiva este turno', motivo: motivoKawarimi(yo, c.turno) });
  const bloqueo = await de(ID_BLOQUEO, yo.bloqueo?.resistencia, (e) => e.find((x) => /resistencia/i.test(x.tipo))?.valor ?? 0, /^\+?(\d+) de resistencia/i, { id: UCHI_MAWASHI, detalle: 'Contra un ataque físico directo, desvía el daño que venga de sus mejoras y, cuerpo a cuerpo, se lo devuelve', motivo: motivoUchi({ ...yo, bloqueo: yo.bloqueo ?? { resistencia: 1 } } as typeof yo, UCHI_MAWASHI) });
  if (bloqueo && !motivoBandana(yo)) bloqueo.bandana = resistenciaDeBandana(yo);
  return { ...(esquiva ? { esquiva } : {}), ...(bloqueo ? { bloqueo } : {}) };
}

/** Lo elegido para una defensa: sus mejoras compradas y su especialidad, o el motivo. */
export function defensaDelPlan(o: OpcionesDeTurno, defensa: 'esquiva' | 'bloqueo', mejoras: number[], especialidad: string | undefined): { mejoras?: { indice: number; nombre: string }[]; especialidad?: 'DEFE101E' | 'DEFE202E' } | { motivo: string } {
  const d = o.defensas?.[defensa];
  const van = mejoras.map((i) => d?.mejoras.find((m) => m.indice === i));
  if (van.some((m) => !m) || new Set(mejoras).size !== mejoras.length) return d?.activa ? {} : { motivo: `No tienes esa mejora para ${defensa === 'esquiva' ? 'la Esquiva' : 'el Bloqueo'}.` };
  const esp = especialidad ? d?.especialidad : undefined;
  // El motivo lo comprueba el motor: la Postura puede ir en este mismo turno.
  if (especialidad && esp?.id !== especialidad) return { motivo: 'No tienes esa especialidad para defenderte así.' };
  if (esp?.id === 'DEFE101E' && van.length) return { motivo: 'El Kawarimi no lleva mejoras: se hace en vez de activar la Esquiva.' };
  return { ...(van.length ? { mejoras: van.map((m) => ({ indice: m!.indice, nombre: m!.nombre })) } : {}), ...(esp ? { especialidad: esp.id } : {}) };
}

/** Lo que pide que vaya con el golpe, comprobado. */
export interface ConPedido { id: string; veces?: number; defensa?: string; mejoras?: number[] }
function conDelPlan(t: TecnicaCombate, pide: ConPedido[]): ConPlan[] | { motivo: string } {
  const van: ConPlan[] = [];
  for (const x of pide) {
    const a = t.con?.find((y) => y.id === x.id && (!y.defensa || y.defensa === x.defensa));
    if (!a) return { motivo: `Esa especialidad no va con ${t.nombre}.` };
    if (a.motivo) return { motivo: `${a.nombre}: ${a.motivo}` };
    if (van.some((y) => y.id === x.id)) return { motivo: motivoJuntas([x, x].map((y) => ({ id: y.id }))) ?? `${a.nombre} solo va una vez.` };
    const veces = a.maximo ? (x.veces ?? 1) : undefined;
    if (veces !== undefined && (!Number.isInteger(veces) || veces < 1 || veces > a.maximo!)) return { motivo: `${a.nombre}: de 1 a ${a.maximo} golpes más.` };
    const mejoras = (x.mejoras ?? []).map((i) => a.mejoras?.find((m) => m.indice === i));
    if (mejoras.some((m) => !m) || new Set(x.mejoras).size !== (x.mejoras ?? []).length) return { motivo: `No tienes esa mejora para ${a.nombre}.` };
    van.push({ id: a.id, nombre: a.nombre, ...(veces ? { veces } : {}), ...(a.defensa ? { defensa: a.defensa } : {}), ...(mejoras.length ? { mejoras: mejoras.map((m) => ({ indice: m!.indice, nombre: m!.nombre })) } : {}) });
  }
  const no = motivoJuntas(van);
  return no ? { motivo: no } : van;
}

/** Concentrarse, él o sus clones (Ivan, 24-12-2026): en la lista como una técnica más, sin Chakra. */
function deConcentrarse(c: Combate, yo: Combate['participantes'][number]): TecnicaCombate[] {
  const base = { arbol: 'Concentración', chakra: 0, apunta: false };
  // Puede haber entrado ya concentrado en el turno: sale al recibir lo que le llega.
  const p = trasConcentrarse(yo);
  const no = motivoSinConcentracion(p) ?? (p.aturdido ? 'Estás aturdido.' : p.cayendo || p.enCaida ? 'Estás cayendo.' : motivoInmovilizado(p));
  const segundos = accionesLibres(p);
  const clones = clonesLibres(c, yo);
  const da = clones.length ? chakraPorSegundo(clones[0]!) : 0;
  return [
    { ...base, id: CONCENTRARSE, nombre: `Concentrarse (+${p.regenerado ? chakraPorSegundo(p) : 4 * p.cuerpoActual.tenketsu} de Chakra; +${chakraPorSegundo(p)} cada segundo más)`, ...(segundos > 1 ? { unidad: { nombre: 'segundos, 1 acción cada uno', chakra: 0, maximo: segundos, cono: false } } : {}), ...(no ? { motivo: no } : {}) },
    ...(clones.length ? [{ ...base, id: CLONES_CONCENTRADOS, nombre: `Mandar clones a concentrarse (+${da} de Chakra cada uno)`, ...(clones.length > 1 ? { unidad: { nombre: 'clones', chakra: 0, maximo: clones.length, cono: false } } : {}) }] : []),
  ];
}

const PARA = { chakra: 'recuperar Chakra', vida: 'recuperar Vida', salud: 'recuperar Salud', velocidad: 'recuperar Velocidad', sangrado: 'parar el Sangrado', tenketsu: 'recuperar Tenketsu', sigilo: 'recuperar Sigilo' } as Record<string, string>;
/** Curarse con el Botiquín o los analgésicos: solo lo que le serviría ahora (Ivan, 25-12-2026). */
function deRemedios(c: Combate, yo: Combate['participantes'][number], lleva: (nombre: string) => number): TecnicaCombate[] {
  return (['botiquin', 'analgesico', 'pildora'] as const).flatMap((r) => {
    const usos = lleva(objetoDeRemedio(r));
    if (!usos) return [];
    const { acciones } = costeDeRemedio(yo, usos, r);
    return USOS_DE_REMEDIO[r].flatMap((para) => {
      if (motivoSinEfecto(yo, r, para)) return [];
      const no = motivoRemedio(c, yo, yo, r, para, usos);
      return { id: idDeRemedio(r, para, acciones), nombre: `${{ botiquin: 'Botiquín', analgesico: 'Analgésicos', pildora: 'Píldora soldado' }[r]}: ${PARA[para]} (${acciones} ${acciones === 1 ? 'acción' : 'acciones'})`, arbol: 'Botiquín y analgésicos', chakra: 0, apunta: false, ...(no ? { motivo: no } : {}) };
    });
  });
}

const USOS_DE_CLAVADA = { detonar: 'Detonar', tirar_hilo: 'Tirar del hilo de', recoger: 'Recoger' } as const;
/** Lo que puede hacer este turno con las armas clavadas (Ivan, 22-12-2026): va en la lista como una técnica más, sin Chakra. */
function deClavadas(c: Combate): TecnicaCombate[] {
  const yo = c.participantes.find((p) => p.esPJ);
  const tu = panelCombate(c).mapa?.tu;
  if (!yo?.pos || !tu) return [];
  const llega = tu.motivo ? 0 : tu.porSegundo * tu.segundos;
  return (c.clavadas ?? []).flatMap((k) => {
    const usos = usosDeClavada(c, yo, k);
    // Aunque ahora esté lejos, puede acercarse antes.
    if (!usos.includes('recoger') && distanciaEntre(yo.pos!, k) <= llega + ALCANCE_RECOGER) usos.push('recoger');
    return usos.map((uso) => ({ id: idDeClavada(uso, k.id), nombre: `${USOS_DE_CLAVADA[uso]} ${k.nombre}${k.pegado ? ` pegado a ${k.pegado === yo.nombre ? 'ti' : k.pegado}` : ''} (n.º ${k.id})`, arbol: 'Armas clavadas', chakra: 0, apunta: false }));
  });
}

/** Las armas que el jugador dice que llevaba preparadas: con lo que tiene en el inventario y sin contar nada dos veces. */
export function loQueLleva(o: OpcionesDeTurno | null, pedido: unknown): { armas: { arma: string; lleva: string[] }[] } | { motivo: string } {
  if (!Array.isArray(pedido) || !o) return { motivo: 'Dime qué armas llevas preparadas.' };
  const armas: { arma: string; lleva: string[] }[] = [];
  const usadas = new Map<string, number>();
  for (const x of pedido as { arma?: unknown; lleva?: unknown }[]) {
    if (typeof x?.arma !== 'string' || !Array.isArray(x.lleva) || !x.lleva.every((h) => typeof h === 'string')) return { motivo: 'Eso no se puede preparar.' };
    const lleva = x.lleva as string[];
    for (const n of [x.arma, ...lleva]) {
      const h = o.herramientas.find((y) => y.nombre === n);
      if (!h) return { motivo: `No llevas «${n}».` };
      if (!!h.arma !== (n === x.arma)) return { motivo: 'Las herramientas se atan a un arma.' };
      const van = (usadas.get(n) ?? 0) + 1;
      if (van > h.cantidad) return { motivo: `Solo llevas ${h.cantidad} de ${n}.` };
      usadas.set(n, van);
    }
    armas.push({ arma: x.arma === 'Arco y Flechas' ? 'Flecha' : x.arma, lleva });
  }
  return { armas };
}

/** El arma grande por la que canaliza la técnica, si la ha elegido (Ōgata No Kiryū). */
export const canalDe = (t: Pick<TecnicaCombate, 'canaliza'>, objetos: string[] | undefined): string | undefined => (objetos?.length === 1 ? t.canaliza?.find((n) => n === objetos[0]) : undefined);

/** Atar cuesta acciones, y un sello atado a lo que arroja estalla al llegar o se queda clavado (Ivan, 22-12-2026). */
export function loQueAta(o: OpcionesDeTurno, t: TecnicaCombate, objetos: string[], sello?: string): Pick<LanzaPlan, 'atar' | 'sello'> {
  const de = (n: string) => o.herramientas.find((x) => x.nombre === n);
  const armas = objetos.filter((n) => de(n)?.arma);
  const { acciones: atar } = accionesDeAtar(o.ata, armas, objetos.filter((n) => !de(n)?.arma), (h) => de(h)?.cantidad ?? 0);
  const empuna = accionDeEmpunar(o.ata.desarmado, t.id, armas.map((n) => ({ cuerpo: !!de(n)?.cuerpo, peso: de(n)?.peso })), o.ata.especialidades);
  return { ...(atar + empuna ? { atar: atar + empuna } : {}), ...(t.recta && armas.some((n) => de(n)?.arroja) && objetos.some(esSello) ? { sello: sello === 'clavado' ? 'clavado' : 'al_llegar' } : {}) };
}

/** Kage Shuriken y la ventaja de la Chakura Tō, solo si puede; lo demás se deja fuera (al leer el mensaje) o se rechaza (`motivoDeMas`). */
export function loDeMas(o: OpcionesDeTurno, t: TecnicaCombate, objetos: string[], v: { sombra?: boolean; ventaja?: string; mecanismo?: boolean }): Pick<LanzaPlan, 'sombra' | 'ventaja' | 'mecanismo'> {
  const ventaja = v.ventaja ? ventajasCon(t.id, objetos, o.herramientas).find((x) => normalizar(x) === normalizar(v.ventaja!)) : undefined;
  return { ...(v.sombra && t.sombra && !motivoSombra(t.sombra, objetos, o.herramientas) ? { sombra: true as const } : {}), ...(ventaja ? { ventaja } : {}), ...(v.mecanismo && t.mecanismo ? { mecanismo: true as const } : {}) };
}
/** El efecto que elige donde solo cabe uno; sin decirlo, el motor pone el mayor. */
export function elEfecto(o: OpcionesDeTurno, t: Pick<TecnicaCombate, 'id' | 'recta'>, objetos: string[], v: { efecto?: string; sello?: string }): Pick<LanzaPlan, 'efecto'> {
  const e = v.efecto ? efectosAElegir(t.id, objetos, o.ata.especialidades, objetos.some(esSello) && v.sello !== 'clavado').find((x) => normalizar(x) === normalizar(v.efecto!)) : undefined;
  return e ? { efecto: e } : {};
}
function motivoDeMas(o: OpcionesDeTurno, t: TecnicaCombate, objetos: string[], v: { sombra?: boolean; ventaja?: string; mecanismo?: boolean; clon?: string }): string | null {
  if (v.mecanismo && (!t.mecanismo || v.clon)) return 'No te queda ningún Kit de Trampas con el que lanzarlo desde el cuerpo.';
  if (v.sombra && !t.sombra) return 'No tienes Kage Shuriken para esa técnica.';
  if (v.sombra && v.clon) return 'Tu clon solo tiene una acción: no le da para repetirlo.';
  const no = v.sombra ? motivoSombra(t.sombra!, objetos, o.herramientas) : null;
  if (no) return no;
  return v.ventaja && !loDeMas(o, t, objetos, v).ventaja ? 'Ninguna de esas armas es una Chakura Tō con esa ventaja.' : null;
}

/** Cuántas manda, si hay que decirlo: una es lo normal, salvo la Gordura, que puede ser ninguna. */
export const cantidadPara = (unidad: { minimo?: number } | undefined, n: number | undefined): { cantidad?: number } => (unidad && n && (n > 1 || unidad.minimo === 0) ? { cantidad: n } : {});

/** Lo que pide la app, comprobado con lo que tiene el PJ; el alcance y el nombre los pone el servidor. */
export function lanzarDelPlan(o: OpcionesDeTurno, v: { id: string; variante?: string; hacia?: LanzaPlan['hacia']; haciaNinken?: LanzaPlan['haciaNinken']; objetos?: string[]; cantidad?: number; mejoras?: number[]; prestadas?: number[]; sello?: string; clon?: string; sombra?: boolean; mecanismo?: boolean; ventaja?: string; efecto?: string; segundo?: number; con?: ConPedido[]; contra?: string }): LanzaPlan | { motivo: string } {
  const t = o.tecnicas.find((x) => x.id === v.id);
  if (!t) return { motivo: 'No tienes esa técnica.' };
  // Lo que a él no le deja (un cooldown), a su clon sí.
  if (t.motivo && !v.clon) return { motivo: `${t.nombre}: ${t.motivo}` };
  if (v.clon && !t.clones?.includes(v.clon)) return { motivo: `${v.clon} no puede lanzar ${t.nombre} ahora.` };
  if (t.id === TOQUE_DE_CLON && !v.clon) return { motivo: 'Elige qué clon ataca.' };
  if (/^OLFATEAR:/.test(t.id) && !v.clon) return { motivo: 'Elige qué Ninken lo huele.' };
  const variante = t.variantes?.find((x) => x.nombre === v.variante);
  if (t.variantes && !variante) return { motivo: `Elige cómo usas ${t.nombre}: ${t.variantes.map((x) => x.nombre).join(', ')}.` };
  const canal = canalDe(t, v.objetos);
  const deTodos = canal ? porElArma(variante ?? t) : (variante ?? t);
  const suya = v.clon ? deTodos.porClon?.[v.clon] : undefined;
  if (v.clon && deTodos.porClon && !suya) return { motivo: `${v.clon} no puede hacer ${variante?.nombre ?? t.nombre} ahora.` };
  const f = suya ? { ...deTodos, ninkens: undefined, juntos: undefined, ...suya } : deTodos;
  if (f.ninkens && v.hacia && (v.haciaNinken ? v.haciaNinken.length !== f.ninkens.length : !f.juntos)) return { motivo: `${f.zonas ? 'Di un punto para cada zona, o uno solo' : 'Di hacia dónde va cada Ninken'}: ${f.ninkens.map((x) => x.nombre).join(', ')}.` };
  for (const n of new Set(v.objetos ?? [])) {
    const h = o.herramientas.find((x) => x.nombre === n);
    if (!h) return { motivo: `No llevas «${n}».` };
    const pide = v.objetos!.filter((x) => x === n).length;
    if (pide > h.cantidad) return { motivo: `Solo te quedan ${h.cantidad} de ${n}.` };
  }
  const armasPedidas = (v.objetos ?? []).filter((n) => o.herramientas.find((x) => x.nombre === n)?.arma);
  const noSeArroja = t.id === ID_ATAQUE_ARROJADIZO ? armasPedidas.find((n) => !o.herramientas.find((x) => x.nombre === n)?.arroja) : undefined;
  if (noSeArroja) return { motivo: `${noSeArroja} no se arroja: solo las armas arrojadizas y las flechas.` };
  const otra = (v.objetos ?? []).find((n) => o.herramientas.find((x) => x.nombre === n)?.arma && !seCopia(t.id, n));
  if (otra) return { motivo: `${t.nombre} solo copia shurikens: ${otra} no vale.` };
  const arroja = (v.objetos ?? []).filter((n) => o.herramientas.find((x) => x.nombre === n)?.arroja).length;
  if (t.maximoArmas && arroja > t.maximoArmas) return { motivo: `Puedes arrojar ${t.maximoArmas} armas a la vez como mucho.` };
  if (v.cantidad !== undefined && f.unidad && (!Number.isInteger(v.cantidad) || v.cantidad < (f.unidad.minimo ?? 1) || v.cantidad > f.unidad.maximo)) return { motivo: `${t.nombre}: de ${f.unidad.minimo ?? 1} a ${f.unidad.maximo}.` };
  const elegidas = [
    ...(v.mejoras ?? []).map((i) => t.mejoras?.find((m) => m.indice === i && !m.de)),
    ...(v.prestadas ?? []).map((i) => t.mejoras?.find((m) => m.indice === i && m.de)),
  ];
  if (elegidas.some((m) => !m)) return { motivo: `No tienes esa mejora para ${t.nombre}.` };
  if (t.golpeaCon || !(t.herramientas || canal)) {
    const ajena = (v.objetos ?? []).find((n) => !t.golpeaCon?.includes(n));
    if (ajena && !canal) return { motivo: `${ajena} no vale para ${t.nombre}.` };
    if (t.golpeaCon && armasPedidas.length > 1) return { motivo: `${t.nombre} va con una sola arma.` };
  }
  const mucho = t.herramientas ? motivoManejar(t, v.objetos ?? [], o.herramientas) : null;
  if (mucho) return { motivo: mucho };
  const deMas = motivoDeMas(o, t, v.objetos ?? [], v);
  if (deMas) return { motivo: deMas };
  if (v.con?.length && v.clon) return { motivo: 'Tus especialidades de Taijutsu van con tus golpes, no con los de otro.' };
  const van = conDelPlan(t, v.con ?? []);
  if ('motivo' in van) return van;
  if (v.contra && !t.contra?.includes(v.contra)) return { motivo: `${v.contra} no está a la vista.` };
  const pedidos = (v.objetos ?? []).map((nombre) => ({ nombre, arma: !!o.herramientas.find((x) => x.nombre === nombre)?.arma }));
  const cosas = motivoSinArma(t.id, pedidos) ?? (t.id === ID_USO_HERRAMIENTAS ? motivoCosas(pedidos, extraDe(elegidas.map((m) => m!))) : null);
  if (cosas) return { motivo: cosas };
  // Un sello suelto se coloca al lado (Ivan, 25-12-2026).
  const alcance = soloColoca(t.id, pedidos) ? ALCANCE_RECOGER : f.alcance && f.alcance + (f.unidad?.porUnidad?.alcance ?? 0) * (v.cantidad ?? f.unidad?.minimo ?? 0);
  return {
    id: t.id,
    nombre: t.nombre,
    apunta: f.apunta,
    ...(elegidas.length ? { mejoras: elegidas.map((m) => ({ indice: m!.indice, nombre: m!.nombre, ...(m!.de ? { de: m!.de } : {}) })) } : {}),
    ...(variante ? { variante: variante.nombre } : {}),
    ...(alcance ? { alcance } : {}),
    ...(f.ofensiva ? { ofensiva: true as const } : {}),
    ...(f.choca ? { choca: true as const } : {}),
    ...(f.expande ? { expande: true as const } : {}),
    ...(v.clon ? { clon: v.clon } : {}),
    ...(van.length ? { con: van } : {}),
    ...(v.contra ? { contra: v.contra } : {}),
    ...(t.gratis && !v.clon ? { gratis: true as const } : {}),
    // «Espero al segundo 3»: las acciones que deja pasar las cuenta el motor (plan.ts).
    ...(v.segundo && Number.isInteger(v.segundo) && v.segundo > 0 && v.segundo <= SEGUNDOS ? { segundo: v.segundo } : {}),
    ...(f.apunta && v.hacia ? { hacia: v.hacia } : {}),
    ...(f.ninkens && v.hacia && v.haciaNinken ? { haciaNinken: v.haciaNinken } : {}),
    ...cantidadPara(f.unidad, v.cantidad),
    ...((t.herramientas || canal) && v.objetos?.length ? { objetos: v.objetos, ...loQueAta(o, t, v.objetos, v.sello), ...loDeMas(o, t, v.objetos, v), ...elEfecto(o, t, v.objetos, v) } : {}),
    ...(t.golpeaCon && v.objetos?.length ? { objetos: v.objetos } : {}),
  };
}
