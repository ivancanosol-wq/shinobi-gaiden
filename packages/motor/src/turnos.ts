import { salirDeLaManta } from "./combate/manta.js";
import { KIKAICHU } from "./kikaichu.js";
import { reinasEnMapa } from "./combate/reina.js";
import { tateDe } from "./combate/kikaichu.js";
import { parteDelGatsuga } from "./combate/ninken.js";
import { arrancarTsuga, llegarConTsuga } from "./combate/tsuga.js";
import { clavaODrena } from "./combate/efectos-texto.js";
import type { Aspecto } from "./combate/terreno.js";
import type { Hueco } from "./combate/base.js";
import { METROS_POR_TURNO, textoCayendo } from "./combate/huecos.js";
import { textoArmaduras } from "./combate/armaduras.js";
import { aspectoDeGas } from "./combate/gases.js";
import { cegadora, soltarCuervos } from "./combate/aturdido.js";
import { estadosDe, estadosVisibles, giroDe, type Estado, type EstadoVisible } from "./combate/estados.js";
import { hayTormenta } from "./combate/arena.js";
import { bolasDe } from "./combate/cielo.js";
import { prisionesDe, unidadesLibres } from "./combate/satetsu.js";
import { declararDragones, dragonesDe, dragonesDelTurno } from "./combate/dragones.js";
import { olasAlFinal, olasDelTurno, zonaDeOla } from "./combate/ola.js";
import { burbujasDe, esferaEn } from "./combate/agua.js";
import { arrasa } from "./combate/gigante.js";
import { tamanoEnElMapa } from "./combate/gordura.js";
import { interrumpe } from "./combate/interrumpir.js";
import { esDaño } from "./combate/preparar.js";
import { llevarPegados } from "./combate/herramientas.js";
import { esFormaInuzuka } from "./combate/ninken.js";
import { ID_CHOQUE, anotarRefuerzo, choqueContra, describirForcejeo, esperaRefuerzoDelPJ, marcarForcejeos } from "./combate/choque.js";
import {
  accionesMaximas,
  delBandoPJ,
  efectosAlCuerpo,
  estaInconsciente,
  nivelContraEsquiva,
  finDeTurno,
  buscarParticipante,
  controlaJugador,
  esperaAlJugador,
  avanzar,
  loHecho,
  porSegundos,
  ponerEnSuSegundo,
  segundoDe,
  declaraDespues,
  ordenAlDeclarar,
  yaHabiaDeclarado,
  ID_BLOQUEO,
  ID_ESQUIVA,
  ID_KAWARIMI,
  ID_POSTURA,
  posturaVale,
  type Combate,
  type Participante,
  type TecnicaLanzada,
  sombrasDeHilos,
  manoDelHilo,
  opcionDelHilo,
  sinHilo,
  lucesDe,
  esHoguera,
  LUZ_FUEGO,
  type Luz,
  sombrasDelSol,
  metrosPorSegundo,
  motivoHuracan,
  motivoNoSeMueve,
  trasConcentrarse,
  puedeLiberarse,
  centroDelArea,
  dibujoDe,
  finesDeCono,
  objetivoDe,
  extiendeSombra,
  franjasDeSombra,
  sombraExtendiendose,
  unidosPorSombra,
  radioDeArea,
  cenizasPrendidas,
  estallarPrendidas,
  llamaradasDelTurno,
  dispararCargas,
  serpientesDelTurno,
  picarOtraVez,
  murcielagosDelTurno,
  esOfensivaDeBabosa,
  nombreDeBaba,
  enVuelo,
  BUNRETSU,
  ZANZO,
  fraseApoyo,
  saltoDe,
  alcanceConShunpo,
  apuntarAlDeclarar,
  cubre,
  faltanEnCamino,
  cortar,
  finDeTrayectorias,
  columnasAlFinal,
  lavaSinDar,
  fuegoSinDar,
  aguaElectrica,
  ataquesContraPJ,
  clonDescubierto,
  enganaAlPJ,
  nombreALaVista,
  igualesALaVista,
  textoALaVista,
  textoBlanco,
  esquivaEnElSitio,
  movimientosMaximos,
  esControl,
  sujeta,
  confundeAlGolpear,
  calmar,
  fueraPorSello,
  motivoControlado,
  motivoSinDefensa,
  movimientosLibres,
  movimientosSinGastar,
  seguirPlan,
  esIlusion,
  type DefensaActiva,
  type Pendiente,
  type PlanPJ,
  type ReaccionPlan,
  type AccionDelPJ,
  puedePreparar,
} from "./combate.js";

/**
 * Turnos del combate por el motor (decisión de Ivan, 18-12-2026; normas 13.1).
 *
 * Un turno son dos mensajes: lo que declara un bando y la respuesta del otro.
 * - Cada técnica ofensiva queda PENDIENTE hasta que su objetivo reacciona.
 * - Los ataques del PJ se resuelven en la misma respuesta del narrador (los NPC
 *   reaccionan sin saber más de lo que sabían); los de los NPC contra el PJ, en la
 *   siguiente, con la reacción que haya declarado el jugador.
 * - El motor cierra el turno solo, dentro de cada respuesta del narrador en combate:
 *   tras resolver lo pendiente y antes de que los NPC (enemigos y aliados) declaren
 *   lo nuevo. Ya no hay herramienta fin_de_turno.
 * - Si un bando entero cae o huye, el combate termina solo.
 */

/** Lleva Daño, aunque con los atributos de quien lo lanza salga 0: un golpe flojo sigue siendo un ataque. */
const golpea = (t: TecnicaLanzada): boolean => t.efectos.some((e) => e.valor !== null && esDaño(e.tipo));

/** Ataca a alguien: hace daño o deja algún efecto en el cuerpo. Las defensas y la Postura no. */
export function esOfensiva(t: TecnicaLanzada): boolean {
  if ([ID_ESQUIVA, ID_BLOQUEO, ID_POSTURA, ID_KAWARIMI, ID_CHOQUE].includes(t.id) || confundeAlGolpear(t)) return false;
  if (t.finta === "fuera" || esFormaInuzuka(t.id)) return false;
  // El toque con los Rinkaichū no lleva nada más: lo que hacen, al entrar (rinkaichu.ts).
  if (t.id === KIKAICHU && t.enjambres) return true;
  return golpea(t) || !!t.encadenado || !!t.finta || esIlusion(t) || cegadora(t) || interrumpe(t) || clavaODrena(t) || esOfensivaDeBabosa(t) || esControl(t) || sujeta(t) || efectosAlCuerpo(t.efectos, t.id).length > 0 || (t.golpes ?? 0) > 0;
}

/**
 * Tras lanzar una técnica en combate: un choque (13.7) queda como la reacción con la que
 * intercepta; una ofensiva, como ataque pendiente.
 */
export function anotarDeclaracion(c: Combate, p: Participante, opciones: { reaccion?: boolean; respuesta?: string } = {}): void {
  const t = p.ultima;
  if (!t || t.id === ID_CHOQUE) return;
  if (t.refuerzo) return anotarRefuerzo(c, p, opciones.respuesta);
  const ofensiva = esOfensiva(t);
  calmar(p, t);
  if (opciones.reaccion) {
    p.reaccion = t;
    return;
  }
  if (!ofensiva) return;
  salirDeLaManta(c, p, "Ataque");
  if (p.ocultoDe) p.seRevela = true;
  soltarCuervos(c, p);
  arrancarTsuga(c, p, t);
  apuntarAlDeclarar(c, p, t);
  c.ultimoAtaque = (c.ultimoAtaque ?? 0) + 1;
  c.pendientes = [...(c.pendientes ?? []), { id: c.ultimoAtaque, atacante: p.nombre, tecnica: t, ...(opciones.respuesta ? { respuesta: opciones.respuesta } : {}), ...(t.ola ? { alcanza: [] } : {}), ...(p.imitando !== undefined ? { imita: p.imitando } : {}), /* Ha gastado en ella lo que le quedaba de Chakra: sale igual y cae (13.3). */ ...(estaInconsciente(p) ? { sale: true as const } : {}), resueltoContra: [] }];
  ponerEnSuSegundo(c, segundoDe(c, p));
  delete p.enElSegundo;
  declararDragones(c, p, opciones.respuesta);
}

/** Sigue en el combate: ni inconsciente ni ha escapado. */
export const enCombate = (p: Participante) => !p.escapado && !estaInconsciente(p);

/**
 * Lo que falta resolver antes de cerrar el turno: los ataques del PJ y los de los NPC
 * declarados en una respuesta anterior (el jugador ya ha reaccionado). Los de quien ya no
 * puede atacar (inconsciente, huido o desinvocado) se quitan solos.
 */
export function faltaPorResolver(c: Combate, respuesta?: string): string | null {
  c.pendientes = (c.pendientes ?? []).filter((p) => {
    const a = buscarParticipante(c, p.atacante);
    return a && (enCombate(a) || (p.sale && !a.escapado));
  });
  marcarForcejeos(c);
  // Los segundos que quedan: moverse puede cruzar a alguien con otro ataque.
  avanzar(c, { fin: true });
  const faltan = c.pendientes.filter((p) => {
    if (esperaRefuerzoDelPJ(c, p, respuesta)) return false;
    if (p.opcional || (p.resueltoContra.length && !faltanEnCamino(c, p).length) || cubre(c, p)) return false;
    return !esperaAlJugador(c, p, respuesta);
  });
  if (!faltan.length) return null;
  const lista = faltan.map((p) => `${p.tecnica.nombre} (${p.tecnica.id}) de ${p.atacante}${textoBlanco(p)}${faltanEnCamino(c, p).length ? ` contra ${faltanEnCamino(c, p).join(" y ")}` : ""}`).join(", ");
  return `Antes de cerrar el turno falta resolver ${lista}: enfréntalo con la reacción de su objetivo (resolver_ataque o resistir_control; «fuera_de_alcance» si ya no le alcanza).`;
}

export interface CierreTurno {
  /** Turno que se ha cerrado. */
  turno: number;
  avisos: string[];
  /** Si un bando entero ha caído o huido: por qué termina el combate. */
  fin: string | null;
  /** El PJ ha muerto en el cierre (Daño por Turno, Infección, asfixia con 0 PV). */
  muertePJ: boolean;
}

/**
 * Cierra el turno (normas 13.1 y 14): todo lo de finDeTurno (acciones, Hide, cooldowns,
 * mantenidas, Daño por Turno, Sangrado, huida, llamas…) y deja listo el siguiente.
 * Quien llame comprueba antes faltaPorResolver.
 */
export function cerrarTurno(c: Combate, respuesta?: string): CierreTurno {
  const turno = c.turno;
  const pj = c.participantes.find((p) => p.esPJ);
  // Si el jugador eligió moverse al final del turno, va ahora (plan.ts).
  avanzar(c, { cierre: true });
  const segundos = [...loHecho(c), ...cortar(c), ...(c.pendientes ?? []).flatMap((x) => llegarConTsuga(c, x))];
  const alFinal = seguirPlan(c, { cierre: true });
  // Un choque en el que el jugador aún puede reforzar su jutsu sigue el turno que viene (choque.ts).
  const forcejeos = (c.pendientes ?? []).filter((x) => esperaRefuerzoDelPJ(c, x, respuesta));
  // Ichi-Ni de un NPC: el jugador aún no ha podido reaccionar.
  const siguen = (c.pendientes ?? []).filter((x) => forcejeos.includes(x) || (x.tecnica.ichiNi && !x.resueltoContra.length && esperaAlJugador(c, x, respuesta)));
  c.pendientes = (c.pendientes ?? []).filter((x) => !siguen.includes(x));
  const alAire = [...finDeTrayectorias(c), ...columnasAlFinal(c), ...lavaSinDar(c), ...fuegoSinDar(c)];
  const olas = olasAlFinal(c);
  const prendidas = cenizasPrendidas(c);
  const avisos = [...segundos, ...(alFinal ? [alFinal] : []), ...alAire, ...olas.avisos, ...finDeTurno(c)];
  // Lo que quedaba sin resolver ya no llega (quien llama ha comprobado faltaPorResolver).
  c.pendientes = siguen;
  if (porSegundos(c)) for (const x of siguen) x.segundo = 1;
  marcarForcejeos(c);
  // Koukiaru Taiyou: la llamarada del turno que empieza (con su respuesta: el jugador aún tiene que reaccionar).
  avisos.push(...llamaradasDelTurno(c, respuesta));
  // Kaihō Suishō: la gran ola sigue avanzando.
  avisos.push(...olasDelTurno(c, olas.siguen, respuesta));
  // Haisekishō: la ceniza que tocó un Katon que no iba contra nadie.
  avisos.push(...estallarPrendidas(c, prendidas, respuesta));
  // Doku Outsu: quien acumuló el veneno lo dispara ahora.
  avisos.push(...dispararCargas(c, respuesta));
  // Sen'Eijashu: las serpientes que se siguen manteniendo vuelven a morder.
  avisos.push(...serpientesDelTurno(c, respuesta));
  // Kogeki Mushi: los insectos que saltaron de una trampa siguen encima.
  avisos.push(...picarOtraVez(c, respuesta));
  // Suiryū No Haha: los dragones que siguen en pie.
  avisos.push(...dragonesDelTurno(c, respuesta));
  // Yogyuu: los murciélagos que quedan.
  avisos.push(...murcielagosDelTurno(c, respuesta));
  c.ultimoCierre = { turno, avisos };
  const muertePJ = !!pj && avisos.some((a) => (a.startsWith(`${pj.nombre} estaba a 0 PV`) && /muere/.test(a)) || a.startsWith(`${pj.nombre} muere por paro`));
  return { turno, avisos, fin: motivoFin(c), muertePJ };
}

/** Un bando entero ha caído o huido (idea de Ivan, 18-12-2026): el combate termina solo. */
export function motivoFin(c: Combate): string | null {
  const pj = c.participantes.find((p) => p.esPJ);
  if (pj?.escapado) return `${pj.nombre} ha escapado.`;
  // Las invocaciones no sostienen un bando: caen con su invocador.
  // El Ninken, sí: él y su dueño son una unidad (INUZ101B).
  const luchan = c.participantes.filter((p) => !p.invocador || p.invocacion?.ninken);
  // La estatua y el sellado en un lienzo cuentan como caídos (cuerpo-ajeno.ts).
  const sigue = (p: Participante) => enCombate(p) && !fueraPorSello(p);
  const rivales = luchan.filter((p) => !delBandoPJ(c, p));
  const suyos = luchan.filter((p) => delBandoPJ(c, p));
  if (rivales.length && rivales.every((p) => !sigue(p))) return "Todos los rivales han caído o huido.";
  if (suyos.length && suyos.every((p) => !sigue(p))) return `${pj?.nombre ?? "El PJ"} y su bando han caído.`;
  return null;
}

// ---------------------------------------------------------------------------
// Panel de combate de la app (Ivan, 18-12-2026): el estado no se escribe en el chat.
// ---------------------------------------------------------------------------

export interface LuchadorPanel {
  nombre: string;
  /** «pj», «aliado» (su bando) o «rival». */
  bando: "pj" | "aliado" | "rival";
  /** Con clones que el PJ no distingue de él: cuántos hay a la vista, él incluido. */
  iguales?: number;
  /** Clon del PJ o de un aliado, o de un rival que ya se ha delatado. */
  clon?: true;
  /** De su bando, los números exactos; de los rivales, en tanto por ciento (max 100; Ivan, 23-12-2026). */
  vida?: { actual: number; max: number };
  chakra?: { actual: number; max: number };
  /** «ileso», «herido», «malherido»… */
  aspecto: string;
  /** extra: acciones de más por el crítico de iniciativa (ya sumadas en max). */
  acciones?: { usadas: number; max: number; extra?: number };
  /** Acciones de movimiento: moverse, esquivar y bloquear (Ivan, 22-12-2026). */
  /** paraMoverse: las que quedan para moverse o esquivar, si una inmovilización breve las limita. */
  movimiento?: { usadas: number; max: number; paraMoverse?: number };
  /** Esquiva, Bloqueo, Postura Defensiva… */
  defensas: string[];
  mantenidas: string[];
  cooldowns: { nombre: string; turnos: number }[];
  efectos: string[];
  /** Inconsciente o huido. */
  fuera?: string;
}

/** Mapa del escenario para el panel (posiciones.ts y trampas.ts; Ivan, 20-12-2026). */
export interface MapaPanel {
  /** Terreno con números: obstáculos, agua, sombras marcadas, cuevas. */
  /** «suelo»: lo que deja un jutsu en el suelo. aspecto: de qué está hecho (la app elige el dibujo); resistencia, si se puede romper; rival, si lo ha puesto un rival. */
  elementos: { nombre: string; tipo: "obstaculo" | "cupula" | "agua" | "sombra" | "cueva" | "suelo" | "arena" | "lava" | "hielo"; /** Suelo de hielo de una parte del agua. */ contorno?: { x: number; y: number }[]; x: number; y: number; radio?: number; ancho?: number; largo?: number; altura?: number; aspecto?: Aspecto; resistencia?: number; rival?: boolean; /** Lo que el agua ha apagado de unas llamas (vapor.ts). */ huecos?: Hueco[]; /** Una cúpula suya: entra y sale. */ tuya?: true }[];
  /** La gran ola del Kaihō Suishō (Ivan, 23-12-2026): su cresta, de `ancho` m y hacia dónde va, o un anillo de `radio` m. */
  /** Dragones menores de Suiryū No Haha. */
  dragones?: { nombre: string; clase: "mediano" | "pequeño"; x: number; y: number; rival: boolean }[];
  olas?: { nombre: string; x: number; y: number; hacia?: { x: number; y: number }; ancho?: number; radio?: number; rival: boolean }[];
  sol?: string;
  /** Lugar de la biblioteca de escenarios, si lo es. */
  lugar?: string;
  /** Todo el suelo es de arena (Suna y su desierto). */
  suelo?: "arena" | "hielo";
  /** Niebla, humo o tormenta de arena que llena todo el campo, el de la escena o el de un jutsu (Ivan, 23-12-2026). */
  velo?: "niebla" | "humo" | "tormenta";
  /** El velo es de niebla clara (Ivan, 24-12-2026). Va aparte para no romper las apps sin actualizar. */
  veloClaro?: true;
  /** De noche: los fuegos que alumbran, y cuántos metros llega su luz desde el borde (combate/luz.ts). */
  noche?: { luces: Luz[]; alcance: number };
  /** Sombras del sol (obstáculos y cuerpos), como segmentos. */
  sombras: { desde: { x: number; y: number }; hasta: { x: number; y: number }; ancho: number; /** Rectangular: sus esquinas. */ puntos?: { x: number; y: number }[] }[];
  /** Dónde está cada uno (menos los rivales que se han movido con un Hide sin que se les vea). */
  /** z: metros sobre el suelo, subido a algo; apoyo: a qué. */
  posiciones: { nombre: string; bando: "pj" | "aliado" | "rival"; x: number; y: number; z?: number; apoyo?: string; fuera?: boolean; sumergido?: boolean; /** Un clon o Ninken del PJ con movimiento: cuánto anda (ventanas de cada segundo). */ anda?: { porSegundo: number; segundos: number; salto: number; vuela?: true }; /** Clon del PJ: su avatar con los ojos en X. */ clon?: true; /** Clon de un rival que el PJ ha distinguido. */ falso?: true; /** Con alas en el mapa (Ivan, 24-12-2026). */ vuela?: true; /** Metros más ancha que es su ficha, y hasta dónde llega el brazo del Bubun Baika (gordura.ts; Ivan, 26-12-2026). */ crece?: number; brazo?: { x: number; y: number }; /** Lo que se le ve encima, para dibujarlo en su ficha: `chapas`, todos en orden; `estados`, los que conocen las apps sin actualizar. */ estados?: EstadoVisible[]; chapas?: Estado[] }[];
  /** Trampas de tu bando y las de los rivales que ya se han visto. */
  /** hilo: tendido, salta al cruzarlo. */
  trampas: { nombre: string; x: number; y: number; radio: number; tuya: boolean; /** Lo que lleva, para dibujarlo. */ objeto?: string; hilo?: { desde: { x: number; y: number }; hasta: { x: number; y: number } } }[];
  /** Armas arrojadas clavadas donde acabaron, sin dar a nadie (Ivan, 22-12-2026). */
  /** `hilo`: dónde está la otra punta. El de un rival, solo si se ha descubierto. `suelto`: clavada en el suelo; `decide`: lo que el PJ puede hacer con ella, gratis. */
  clavadas?: { id: number; nombre: string; x: number; y: number; hilo?: { x: number; y: number }; suelto?: true; decide?: "soltar" | "coger" }[];
  /** Áreas en juego (Ivan, 20-12-2026): técnicas de área sin resolver y zonas como Tentai Kage. */
  /** Radio 0: un cono o una franja (`puntos`, su contorno) o un proyectil (línea de x, y `hasta` donde llega). */
  /** `sombra`: la franja del Kagemane, mientras se extiende y mientras atrapa a alguien. */
  areas: { nombre: string; x: number; y: number; radio: number; rival: boolean; aspecto?: Aspecto; /** Niebla clara. */ clara?: true; /** Con la forma de lo que se toca. */ contorno?: { x: number; y: number }[]; /** Se dibuja como una cúpula, pero no tapa ni frena. */ burbuja?: true; sombra?: true; puntos?: { x: number; y: number }[]; hasta?: { x: number; y: number }; /** El arma que va por el aire. */ objeto?: string }[];
  /** Lo que puede moverse el PJ este turno (para moverlo desde el mapa; Ivan, 20-12-2026). */
  /** liberable: atrapado por otro, puede elegir a dónde irá si se libera (destino). */
  /** salto y vuela: para calcular la ruta en la app con el mismo motor (ruta.ts). */
  tu?: { x: number; y: number; z?: number; porSegundo: number; segundos: number; salto?: number; vuela?: boolean; /** Si lanza el Kōri Shunpō este turno, sin mejoras (yuki.ts): desde el hielo, cada punto de más es medio metro. */ conShunpo?: { porSegundo: number; salto: number; hielo?: true }; /** Gigante a pie: los árboles y las rocas no le frenan. */ arrasa?: boolean; /** Lo que le espera si está cayendo. */ cayendo?: string; motivo?: string; liberable?: boolean; destino?: { x: number; y: number; z?: number } };
}

const avisoDeCaida = (p: Participante): string => {
  const k = p.cayendo!;
  const total = Math.round(k.metros + (p.pos!.z ?? 0) - (k.suelo.z ?? 0));
  const llega = (p.pos!.z ?? 0) - (k.suelo.z ?? 0) <= METROS_POR_TURNO;
  const daño = `Si llegas abajo, recibes 1 de Daño por metro (${total} m en total).`;
  return `Estás cayendo${k.de ? ` por ${k.de}` : ""}. ${k.puede ? `Guarda 1 de movimiento para agarrarte a la pared, o usa una técnica que te libre.` : `Este turno tienes 1 acción y nada de movimiento: úsala en una técnica que te libre (volar, amortiguar, levantar algo sólido debajo) o en lo que quieras. ${llega ? "Al acabar el turno llegas abajo." : k.pared ? "El que viene podrás agarrarte a la pared con 1 de movimiento." : ""}`} ${daño}`;
};

/** Las trampas que ve el jugador: las de su bando y las descubiertas. */
const trampaALaVista = (c: Combate, t: NonNullable<Combate["trampas"]>[number]): boolean => {
  const dueño = buscarParticipante(c, t.dueño);
  return !!t.vista || (!!dueño && delBandoPJ(c, dueño));
};
const esDelBando = (c: Combate, nombre?: string): boolean => {
  const p = nombre ? buscarParticipante(c, nombre) : null;
  return !!p && delBandoPJ(c, p);
};
const hiloALaVista = (c: Combate, id: number): boolean => (c.trampas ?? []).some((t) => t.id === id && trampaALaVista(c, t));

/** La sombra de un Nara hasta alguien, como franjas del mapa (sombras.ts). */
const sombraEnMapa = (c: Combate, nara: Participante, obj: Participante, t?: TecnicaLanzada): MapaPanel["areas"] =>
  franjasDeSombra(c, nara, obj, t).map((puntos) => ({ nombre: t?.nombre ?? "Kagemane No Jutsu", x: nara.pos!.x, y: nara.pos!.y, radio: 0, rival: !delBandoPJ(c, nara), sombra: true, puntos }));

/** Los Jiki de su bando: Unidades de Satetsu y armadura de arena (satetsu.ts). */
function arenaDe(c: Combate, p: Participante): string[] {
  const u = delBandoPJ(c, p) ? unidadesLibres(c, p) : null;
  return u ? [`Satetsu: ${u.libres} de ${u.total} Unidades libres`, ...(p.coraza ? [`Armadura de arena (${p.coraza.valor})`] : [])] : [];
}

/** Técnicas de área pendientes (con su centro) y zonas que van con alguien (Tentai Kage). */
/** El arma como se ve: el hilo de un rival, solo si el PJ lo ha descubierto por Sigilo (Ivan, 23-12-2026); el sello, siempre. */
const armaALaVista = (c: Combate, de: Participante, t: TecnicaLanzada, i: number) => {
  const nombre = t.arrojadas?.[i];
  return nombre ? { objeto: t.hiloVisto || delBandoPJ(c, de) ? nombre : sinHilo(nombre) } : {};
};

function areasDelMapa(c: Combate): MapaPanel["areas"] {
  const res: MapaPanel["areas"] = [];
  for (const p of c.pendientes ?? []) {
    const a = buscarParticipante(c, p.atacante);
    if (p.oculto && !p.resueltoContra.length) continue;
    if (a && p.tecnica.ola) {
      const z = zonaDeOla(p.tecnica.ola);
      res.push({ nombre: p.tecnica.nombre, x: p.tecnica.ola.desde.x, y: p.tecnica.ola.desde.y, radio: 0, rival: !delBandoPJ(c, a), ...z });
      continue;
    }
    // Quien no está a la vista no deja ver de dónde sale.
    if (a?.pos && extiendeSombra(p.tecnica)) {
      const obj = objetivoDe(c, a, p.resueltoContra);
      if (obj && !a.inadvertido?.posicion && obj.enSombraDe !== a.nombre) res.push(...sombraEnMapa(c, a, obj, p.tecnica));
      continue;
    }
    if (a && !a.inadvertido?.posicion && p.tecnica.tiro?.cono) {
      // Varios proyectiles: una línea de cada uno que sigue en el aire.
      const { desde } = p.tecnica.tiro;
      res.push(...finesDeCono(c, p.tecnica).map(({ i, ...hasta }) => ({ nombre: p.tecnica.nombre, x: desde.x, y: desde.y, radio: 0, rival: !delBandoPJ(c, a), hasta, ...armaALaVista(c, a, p.tecnica, i) })));
      continue;
    }
    const forma = a && !a.inadvertido?.posicion ? dibujoDe(c, a, p.tecnica, p.resueltoContra) : null;
    if (a?.pos && forma) res.push({ nombre: p.tecnica.nombre, x: a.pos.x, y: a.pos.y, radio: 0, rival: !delBandoPJ(c, a), ...forma, ...("hasta" in forma ? armaALaVista(c, a, p.tecnica, 0) : {}) });
    const radio = radioDeArea(p.tecnica);
    const centro = a && radio > 0 && !p.tecnica.salvoCono ? centroDelArea(c, a, p.tecnica, p.resueltoContra) : null;
    if (a && centro) for (const q of p.tecnica.centros ?? [centro]) res.push({ nombre: p.tecnica.nombre, x: q.x, y: q.y, radio, rival: !delBandoPJ(c, a) });
  }
  for (const a of c.participantes) {
    const s = a.inadvertido?.posicion ? null : sombraExtendiendose(c, a);
    if (s) res.push(...sombraEnMapa(c, a, s.obj, s.t));
  }
  for (const { nara, obj } of unidosPorSombra(c)) if (!nara.inadvertido?.posicion) res.push(...sombraEnMapa(c, nara, obj));
  for (const s of c.suelos ?? []) {
    const a = buscarParticipante(c, s.de);
    if (a) res.push({ nombre: s.tecnica, x: s.x, y: s.y, radio: s.radio, rival: !delBandoPJ(c, a), aspecto: "carne" });
  }
  for (const b of c.babas ?? []) {
    const a = buscarParticipante(c, b.de);
    if (a) res.push({ nombre: nombreDeBaba(b), x: b.x, y: b.y, radio: b.radio, rival: !delBandoPJ(c, a), aspecto: "baba" });
  }
  // A dónde ha ido su Insecto Explorador (explorador.ts): el de un rival no se ve.
  for (const a of c.participantes) if (a.explorador && delBandoPJ(c, a)) for (const q of a.explorador.sitios) res.push({ nombre: "Insecto Explorador", x: q.x, y: q.y, radio: a.explorador.radio, rival: false, aspecto: "aura" });
  for (const { de, en } of reinasEnMapa(c)) if (delBandoPJ(c, de)) res.push({ nombre: "Insecto Reina", x: en.x, y: en.y, radio: 1, rival: false, aspecto: "aura" });
  for (const g of c.gases ?? []) {
    const a = buscarParticipante(c, g.de);
    if (a) res.push({ nombre: g.tecnica, x: g.x, y: g.y, radio: g.radio, rival: !delBandoPJ(c, a), aspecto: aspectoDeGas(g) });
  }
  for (const n of c.nubes ?? []) {
    const a = buscarParticipante(c, n.de);
    if (a && n.centro) res.push({ nombre: n.tecnica, x: n.centro.x, y: n.centro.y, radio: n.radio ?? 0, rival: !delBandoPJ(c, a), aspecto: n.tipo === "humo" ? "humo" : "niebla", ...(n.tipo === "niebla_clara" ? { clara: true as const } : {}), ...(n.contorno ? { contorno: n.contorno } : {}) });
  }
  for (const z of c.auras ?? []) {
    const a = buscarParticipante(c, z.de);
    if (a?.pos) res.push({ nombre: z.tecnica, x: a.pos.x, y: a.pos.y, radio: z.radio, rival: !delBandoPJ(c, a), aspecto: "aura" });
  }
  // Hiru To Yoru (cielo.ts).
  for (const b of bolasDe(c)) res.push({ nombre: b.tecnica, x: b.x, y: b.y, radio: b.radio, rival: !delBandoPJ(c, buscarParticipante(c, b.de)!), aspecto: "aura" });
  // Suiatsu No Ori y Suirō (agua.ts), y la prisión de arena (satetsu.ts).
  for (const b of [...burbujasDe(c).map((x) => ({ ...x, aspecto: "agua" as const })), ...prisionesDe(c).map((x) => ({ ...x, aspecto: "arena" as const }))]) {
    const a = buscarParticipante(c, b.de);
    if (a && !a.inadvertido?.posicion) res.push({ nombre: b.nombre, x: b.x, y: b.y, radio: b.radio, rival: !delBandoPJ(c, a), aspecto: b.aspecto, burbuja: true });
  }
  return res;
}

export interface PanelCombate {
  turno: number;
  mapa?: MapaPanel;
  /** Kikaichū No Tate: si le protege y con cuántos enjambres (kikaichu.ts). */
  tate?: { activo: boolean; enjambres: number };
  /** El PJ sigue en el Tsūga o en el Gatsūga: solo jutsus del clan hasta que lo deje (Ivan, 29-12-2026). */
  giro?: { nombre: string; chakra: number };
  luchadores: LuchadorPanel[];
  /** Lo que pasó al cerrar el turno anterior. */
  avisos: string[];
  /** Los mismos ataques que contraTi, con su número, para las ventanas del turno (Ivan, 22-12-2026). */
  /** enElSitio: puede esquivarlo sin moverse (Kawamawari); sinEsquiva: por qué no puede esquivarlo. */
  /** conChoque: ya hay un Choque lanzado (del rival o suyo), así que un ninjutsu del PJ choca sin lanzarlo él; noChoca: por qué no puede chocar con él. */
  ataques: { id: number; de: string; tecnica: string; /** El que tiene que alcanzar la Esquiva. */ nivel?: number; conChoque?: true; noChoca?: string; enElSitio?: true; area?: { x: number; y: number; radio: number }; sinEsquiva: string | null; /** Un genjutsu: solo se resiste. */ ilusion?: true; /** En qué segundo del turno llega: los del mismo se paran con una sola defensa. */ segundo?: number; /** Había declarado antes que él: solo le defiende la Postura Defensiva. */ tarde?: true }[];
  /** Quién declara primero (el que menos sacó en la iniciativa). */
  empieza?: string;
  /** Todos, en el orden en que declaran este turno (Ivan, 25-12-2026). */
  orden?: string[];
  /** Quienes declaran después que el PJ: contra lo que lancen solo le defiende la Postura Defensiva. */
  despuesDeTi?: string[];
  /** Los ataques que ha visto lanzar y no van contra él, con su segundo: para esperar a que lleguen. */
  enMarcha?: string[];
  /** Por qué no puede bloquear ni chocar (null: puede). La esquiva va con cada ataque. */
  defensa?: { bloqueo: string | null };
  /** Lo que ya ha elegido este turno en las ventanas. */
  plan?: PlanPJ;
  /** Al empezar, con Kōgu No Ketsugō: se le pregunta qué herramientas llevaba ya preparadas (Ivan, 22-12-2026). */
  preparar?: true;
  /** Armas del PJ con herramientas ya atadas, listas para lanzar. */
  preparadas?: string[];
  /** Ataques que esperan la reacción del PJ. */
  contraTi: string[];
  /** El turno que se para en cada segundo (parada.ts): el último jugado, lo que escribió y lo que le queda por concretar. */
  enCurso?: { segundo: number; texto: string; reacciones: ReaccionPlan[]; acciones: AccionDelPJ[]; sucesos: string[]; acabado?: true };
  /** Los choques del PJ que siguen, y si puede reforzar su jutsu (choque.ts). */
  choques?: string[];
}

function aspectoDe(p: Participante): string {
  if (p.escapado) return "ha huido";
  if (estaInconsciente(p)) return "inconsciente";
  const v = p.vidaMax ? p.vida / p.vidaMax : 0;
  const vida = v >= 1 ? "ileso" : v >= 0.7 ? "con rasguños" : v >= 0.4 ? "herido" : v >= 0.15 ? "malherido" : "al límite";
  const ch = p.chakraMax ? p.chakra / p.chakraMax : 0;
  return ch < 0.15 ? `${vida}, jadea agotado` : ch < 0.4 ? `${vida}, cansado` : vida;
}

function nombreDe(c: Combate, p: Participante, id: string): string {
  if (id === ID_ESQUIVA) return "Esquiva";
  if (id === ID_BLOQUEO) return "Bloqueo";
  const conocidas = [p.ultima, p.reaccion, ...(c.pendientes ?? []).map((x) => x.tecnica), ...p.mantenidas];
  return conocidas.find((t) => t?.id === id)?.nombre ?? id;
}

/** Lo que le queda a un rival, sin decir sus números; mientras le quede algo, al menos un 1 %. */
const enPorcentaje = (actual: number, max: number) => ({ actual: max > 0 ? Math.min(100, Math.max(0, Math.ceil((actual / max) * 100))) : 0, max: 100 });

/** Lo que enseña la app: del bando del PJ, todo; de los rivales, lo que se percibe (normas 16) y su Vida y Chakra en tanto por ciento. */
export function panelCombate(c: Combate): PanelCombate {
  // Los clones de un rival que el PJ no distingue van con el original, en uno solo (despiste.ts).
  const luchadores = c.participantes.filter((p) => !enganaAlPJ(c, p)).map((p): LuchadorPanel => {
    const iguales = igualesALaVista(c, p);
    // Lo hecho con un Hide que ha pasado inadvertido no se enseña.
    const seVe = (id: string) => !p.inadvertido?.tecnicas?.includes(id);
    const suyo = delBandoPJ(c, p);
    const fuera = p.escapado ? "ha huido" : estaInconsciente(p) ? "inconsciente" : undefined;
    const defensas = [
      ...(p.esquiva && seVe(ID_ESQUIVA) ? [`Esquiva nivel ${p.esquiva.nivel}${suyo ? ` (${p.esquiva.potencial} de potencial)` : ""}`] : []),
      ...(p.bloqueo && seVe(ID_BLOQUEO) ? [suyo ? `Bloqueo ${p.bloqueo.resistencia}` : "Bloqueo"] : []),
      ...(p.mantenidas.some((m) => m.id === ID_POSTURA) && seVe(ID_POSTURA) ? ["Postura Defensiva"] : []),
    ];
    return {
      nombre: nombreALaVista(c, p),
      ...(iguales ? { iguales } : {}),
      ...(p.invocacion?.clon ? { clon: true as const } : {}),
      bando: p.esPJ ? "pj" : suyo ? "aliado" : "rival",
      vida: suyo ? { actual: p.vida, max: p.vidaMax } : enPorcentaje(p.vida, p.vidaMax),
      chakra: suyo ? { actual: p.chakra, max: p.chakraMax } : enPorcentaje(p.chakra, p.chakraMax),
      aspecto: aspectoDe(p),
      ...(suyo && (!p.invocador || !!p.invocacion?.jefe || !!p.invocacion?.acciones) ? { acciones: { usadas: p.acciones ?? 0, max: accionesMaximas(p), ...(p.accionExtra ? { extra: p.accionExtra } : {}) } } : {}),
      ...(suyo ? { movimiento: { usadas: movimientosMaximos(p) - movimientosSinGastar(p), max: movimientosMaximos(p), ...(p.segundosPerdidos ? { paraMoverse: movimientosLibres(p) } : {}) } } : {}),
      defensas,
      mantenidas: p.mantenidas.filter((m) => m.id !== ID_POSTURA && !/^Clon: /.test(m.nombre) && seVe(m.id)).map((m) => m.nombre),
      cooldowns: suyo ? Object.entries(p.cooldowns).map(([id, n]) => ({ nombre: nombreDe(c, p, id), turnos: n })) : [],
      efectos: [...(p.tamano ? [p.tamano === "gigante" ? "Gigante" : "Diminuto"] : []), ...(p.invocacion?.vuela ? ["Volando"] : []), ...(textoCayendo(p) ? [textoCayendo(p)!] : []), ...arenaDe(c, p), ...(suyo ? textoArmaduras(p) : []), ...(p.concentrado ? ["Concentrado"] : []), ...(p.clones ? [suyo ? `${p.clones.id === ZANZO ? "Imágenes" : p.clones.id ? "Réplicas" : "Clones"}: ${p.clones.cantidad}` : "Clones"] : []), ...p.efectos.filter((e) => !e.bono && e.nombre !== "Contraataque").map((e) => `${e.nombre === "Daño por Turno" && e.veneno ? "Veneno" : e.nombre}${e.nivel ? ` ${e.nivel}` : ""}`)],
      ...(fuera ? { fuera } : {}),
    };
  });
  const ataques = ataquesContraPJ(c);
  const contraTi = ataques.map((x) => textoALaVista(c, `${x.atacante}: ${x.tecnica.nombre}`));
  const pj = c.participantes.find((p) => p.esPJ);
  const tate = tateDe(pj);
  const giro = pj && giroDe(pj);
  const choques = (c.pendientes ?? []).flatMap((x) => (x.forcejeo ? [describirForcejeo(c, x, true)] : [])).filter((x) => x !== null);
  return {
    ...(choques.length ? { choques: choques.map((x) => textoALaVista(c, x)) } : {}),
    ataques: ataques.flatMap((x) => (x.id === undefined ? [] : [{ id: x.id, de: textoALaVista(c, x.atacante), tecnica: x.tecnica.nombre, ...(pj ? choqueContra(pj, x.tecnica) : {}), ...(pj && esquivaEnElSitio(pj, x.tecnica) ? { enElSitio: true as const } : {}), ...areaDe(c, x), ...(pj && !esIlusion(x.tecnica) ? { nivel: nivelDeEsquiva(c, x, pj) } : {}), sinEsquiva: pj ? sinEsquiva(pj, x.tecnica) : null, ...(esIlusion(x.tecnica) ? { ilusion: true as const } : {}), ...(x.segundo ? { segundo: x.segundo } : {}), ...(pj && yaHabiaDeclarado(c, x, pj) ? { tarde: true as const } : {}) }])),
    ...(c.iniciativa ? { empieza: c.iniciativa.empieza } : {}),
    ...(pj && porSegundos(c)
      ? {
          enMarcha: (c.pendientes ?? []).flatMap((x) => {
            const a = buscarParticipante(c, x.atacante);
            return ataques.includes(x) || !a || a.esPJ || a.inadvertido?.tecnicas?.includes(x.tecnica.id) ? [] : [textoALaVista(c, `${x.tecnica.nombre} de ${x.atacante}, en el segundo ${x.segundo ?? 1}`)];
          }),
        }
      : {}),
    ...(pj && porSegundos(c) ? { orden: ordenAlDeclarar(c).map((p) => nombreALaVista(c, p)), despuesDeTi: ordenAlDeclarar(c).filter((p) => !delBandoPJ(c, p) && declaraDespues(c, p, pj)).map((p) => nombreALaVista(c, p)) } : {}),
    ...(pj ? { defensa: defensaDelPJ(pj) } : {}),
    ...(c.planPJ ? { plan: c.planPJ } : {}),
    ...(c.enCurso ? { enCurso: { segundo: c.enCurso.segundo, texto: c.enCurso.texto, reacciones: c.enCurso.reacciones, acciones: c.enCurso.acciones, sucesos: c.enCurso.sucesos ?? [], ...(c.enCurso.acabado ? { acabado: true as const } : {}) } } : {}),
    ...(tate ? { tate } : {}),
    ...(giro ? { giro: { nombre: giro.medias?.length || /gats/i.test(giro.forma ?? "") ? "Gatsūga" : "Tsūga", chakra: giro.porTurno - parteDelGatsuga(giro.porTurno, giro.medias?.length ?? 0) * (giro.medias?.length ?? 0) } } : {}),
    ...(puedePreparar(c) ? { preparar: true as const } : {}),
    ...(pj?.atadas?.length ? { preparadas: pj.atadas } : {}),
    turno: c.turno, ...(c.mapa ? { mapa: mapaPanel(c) } : {}), luchadores, avisos: (c.ultimoCierre?.avisos ?? []).map((a) => textoALaVista(c, a)), contraTi };
}

/** El área de un ataque, si se sabe dónde cae: para esquivarlo hay que salir de ella (DEFE001R). */
function areaDe(c: Combate, x: Pendiente): { area?: { x: number; y: number; radio: number } } {
  // De una ola se sale por un lado, por detrás o subiéndose a algo: lo mira el motor (plan.ts).
  if (x.tecnica.ola) return {};
  const a = buscarParticipante(c, x.atacante);
  const radio = radioDeArea(x.tecnica);
  const centro = a && radio > 0 ? centroDelArea(c, a, x.tecnica, []) : null;
  return centro ? { area: { x: centro.x, y: centro.y, radio } } : {};
}

/** El nivel que tiene que alcanzar la Esquiva. */
function nivelDeEsquiva(c: Combate, x: Pendiente, pj: Participante): number {
  const a = buscarParticipante(c, x.atacante);
  return a ? nivelContraEsquiva(c, a, pj, x.tecnica) : x.tecnica.nivel;
}
const enfriando = (p: Participante, id: string, activa: boolean, nombre: string) => (!activa && p.cooldowns[id] ? `${nombre} está en cooldown.` : null);
const sinEsquiva = (p: Participante, t: TecnicaLanzada) => motivoSinDefensa(p, "esquiva", t) ?? enfriando(p, ID_ESQUIVA, !!p.esquiva, "La Esquiva");

/** Por qué el PJ no puede bloquear ahora, o null. */
function defensaDelPJ(p: Participante): { bloqueo: string | null } {
  return {
    bloqueo: motivoSinDefensa(p, "bloqueo") ?? enfriando(p, ID_BLOQUEO, !!p.bloqueo, "El Bloqueo"),
  };
}

const esDeRival = (c: Combate, nombre: string): boolean => {
  const p = buscarParticipante(c, nombre);
  return !!p && !delBandoPJ(c, p);
};
/** El terreno que arde (Enryūka, Gōryūka). */
/** El agua electrificada por un Raiton este turno (electricidad.ts): encima del agua, con su forma. */
const enCorriente = (c: Combate): MapaPanel["elementos"] =>
  (c.pendientes ?? [])
    .filter((x) => !x.oculto || x.resueltoContra.length)
    .flatMap((x) => (aguaElectrica(c, x)?.aguas ?? []).map(({ x: ex, y, radio, ancho, largo }) => ({ nombre: `Agua electrificada (${x.tecnica.nombre})`, tipo: "suelo" as const, x: ex, y, ...(radio !== undefined ? { radio } : {}), ...(ancho !== undefined ? { ancho } : {}), ...(largo !== undefined ? { largo } : {}), aspecto: "rayo" as const, rival: esDeRival(c, x.atacante) })));

const enLlamas = (c: Combate): MapaPanel["elementos"] =>
  (c.zonas ?? []).flatMap((z) => (z.sitios ?? []).map((s) => ({ nombre: `${z.lava ? "Lava" : z.aceite ? "Aceite en llamas" : "Llamas"} de ${z.tecnica}`, tipo: "suelo" as const, ...s, aspecto: z.lava ? ("lava" as const) : ("fuego" as const), rival: esDeRival(c, z.de) })));

/** La niebla o el humo sin sitio propio cubren el campo; si hay de los dos, se ve el humo. */
function veloDelCampo(c: Combate): Pick<MapaPanel, "velo" | "veloClaro"> {
  const hay = [c.escena?.niebla, ...(c.nubes ?? []).filter((n) => !n.centro).map((n) => n.tipo)].filter(Boolean);
  if (hayTormenta(c)) return { velo: "tormenta" };
  if (!hay.length) return {};
  if (hay.includes("humo")) return { velo: "humo" };
  return { velo: "niebla", ...(hay.every((n) => n === "niebla_clara") ? { veloClaro: true as const } : {}) };
}

/** La cresta de cada ola: dónde está al empezar el turno; lo que va a barrer sale en `areas`. */
function olasDelMapa(c: Combate): Pick<MapaPanel, "olas"> {
  const m = (n: number) => Math.round(n * 100) / 100;
  const olas = (c.pendientes ?? []).flatMap(({ atacante, tecnica: { nombre, ola: o } }) => (o ? [{ nombre, x: m(o.desde.x + (o.hacia?.x ?? 0) * o.hecho), y: m(o.desde.y + (o.hacia?.y ?? 0) * o.hecho), ...(o.hacia ? { hacia: { x: m(o.hacia.x), y: m(o.hacia.y) }, ancho: o.ancho! } : { radio: o.hecho }), rival: esDeRival(c, atacante) }] : []));
  return olas.length ? { olas } : {};
}

export function mapaPanel(c: Combate): MapaPanel {
  const m = c.mapa!;
  const pj = c.participantes.find((p) => p.esPJ);
  llevarPegados(c);
  return {
    elementos: [...m.elementos.map(({ nombre, tipo, x, y, radio, ancho, largo, altura, hondo, lleno, aspecto, jutsu, contorno }) => ({ nombre, tipo, x, y, ...(contorno ? { contorno } : {}), ...(radio !== undefined ? { radio } : {}), ...(ancho !== undefined ? { ancho } : {}), ...(largo !== undefined ? { largo } : {}), ...(altura !== undefined ? { altura } : {}), ...(hondo !== undefined ? { hondo } : {}), ...(lleno ? { lleno: lleno.de } : {}), ...(aspecto ? { aspecto } : esHoguera({ nombre, tipo }) ? { aspecto: "fuego" as const } : {}), ...(tipo === "cupula" && jutsu?.de === pj?.nombre ? { tuya: true as const } : {}), ...(jutsu ? { rival: esDeRival(c, jutsu.de), ...(jutsu.resistencia !== undefined ? { resistencia: jutsu.resistencia } : {}) } : {}) })), ...enLlamas(c), ...enCorriente(c)],
    ...olasDelMapa(c),
    ...(c.participantes.some((p) => p.dragones) ? { dragones: dragonesDe(c) } : {}),
    ...(m.sol ? { sol: m.sol } : {}),
    ...(m.lugar ? { lugar: m.lugar } : {}),
    ...(m.helado ? { suelo: "hielo" as const } : m.suelo ? { suelo: m.suelo } : {}),
    ...veloDelCampo(c),
    ...(c.escena?.momento === "noche" ? { noche: { luces: lucesDe(c), alcance: LUZ_FUEGO } } : {}),
    // La sombra de un hilo rival solo sale si ya lo ha visto: si no, el mapa lo delataría.
    sombras: [...sombrasDelSol(c), ...sombrasDeHilos(c).filter((s) => (s.trampa ? hiloALaVista(c, s.trampa) : s.visto || esDelBando(c, s.dueño)))].map((s) => ({ desde: s.desde, hasta: s.hasta, ancho: s.ancho, ...(s.puntos ? { puntos: s.puntos } : {}) })),
    posiciones: c.participantes
      .filter((p) => p.pos && !p.escapado && (delBandoPJ(c, p) || !p.inadvertido?.posicion))
      .map((p) => ({
        nombre: nombreALaVista(c, p),
        bando: p.esPJ ? "pj" : delBandoPJ(c, p) ? "aliado" : "rival",
        // Los de un rival, solo si el PJ los distingue (Ivan, 24-12-2026; despiste.ts).
        ...(((p.invocacion?.clon && p.invocacion.clon.id !== BUNRETSU) || p.invocacion?.ninken?.copia) && pj && p.invocador === pj.nombre ? { clon: true as const } : clonDescubierto(c, p) ? { falso: true as const } : {}),
        ...(pj && p.invocador === pj.nombre && (p.invocacion?.clon || p.invocacion?.ninken) && movimientosLibres(p) > 0 && !motivoNoSeMueve(p) && !estaInconsciente(p) ? { anda: { porSegundo: metrosPorSegundo(p, c), segundos: movimientosLibres(p), salto: saltoDe(p, c), ...(enVuelo(p) ? { vuela: true as const } : {}) } } : {}),
        x: p.pos!.x,
        y: p.pos!.y,
        ...(p.pos!.z ? { z: p.pos!.z, apoyo: p.cayendo ? `cayendo${p.cayendo.de ? ` por ${p.cayendo.de}` : ""}` : fraseApoyo(c, p.pos) } : {}),
        ...(estaInconsciente(p) ? { fuera: true } : {}),
        ...(p.sumergido || esferaEn(c, p.pos) ? { sumergido: true } : {}),
        ...(enVuelo(p) && !estaInconsciente(p) ? { vuela: true as const } : {}),
        ...tamanoEnElMapa(c, p),
        ...(estadosVisibles(p).length ? { estados: estadosVisibles(p) } : {}),
        ...(estadosDe(p, c).length ? { chapas: estadosDe(p, c) } : {}),
      })),
    trampas: (c.trampas ?? [])
      .map((t) => ({ t, dueño: buscarParticipante(c, t.dueño) }))
      .filter(({ t }) => trampaALaVista(c, t))
      .map(({ t, dueño }) => ({ nombre: t.nombre, x: t.x, y: t.y, radio: t.radio, tuya: !!dueño && delBandoPJ(c, dueño), objeto: t.carga === "tetsubishi" ? "Tetsubishi" : (t.lleva ?? t.nombre), ...(t.hilo ? { hilo: t.hilo } : {}) })),
    ...(c.clavadas?.length ? {
          clavadas: c.clavadas.map((k) => {
            const seVe = !!k.hiloVisto || esDelBando(c, k.de);
            const mano = seVe ? manoDelHilo(c, k) : null;
            const decide = pj ? opcionDelHilo(pj, k) : null;
            return { id: k.id, nombre: seVe ? k.nombre : sinHilo(k.nombre), x: k.x, y: k.y, ...(mano ? { hilo: { x: mano.x, y: mano.y }, ...(k.suelto ? { suelto: true as const } : {}) } : {}), ...(decide ? { decide } : {}) };
          }),
        } : {}),
    areas: areasDelMapa(c),
    ...(pj?.pos
      ? {
          tu: {
            x: pj.pos.x,
            y: pj.pos.y,
            ...(pj.pos.z ? { z: pj.pos.z } : {}),
            salto: saltoDe(pj, c),
            ...(pj.shunpo === undefined && pj.deEscena?.some((x) => x.id === "YUKI101B") ? { conShunpo: alcanceConShunpo(c, pj) } : {}),
            ...(enVuelo(pj) ? { vuela: true } : {}),
            ...(arrasa(pj) ? { arrasa: true } : {}),
            porSegundo: metrosPorSegundo(pj, c),
            segundos: Math.max(0, movimientosLibres(pj) - (pj.cayendo?.puede ? 1 : 0)),
            ...(pj.cayendo && !enVuelo(pj) ? { cayendo: avisoDeCaida(pj) } : {}),
            ...(motivoControlado(pj) || motivoNoSeMueve(trasConcentrarse(pj)) || motivoHuracan(c, pj) || estaInconsciente(pj) ? { motivo: motivoControlado(pj) ?? motivoNoSeMueve(trasConcentrarse(pj)) ?? motivoHuracan(c, pj) ?? "Estás inconsciente." } : {}),
            ...(!estaInconsciente(pj) && puedeLiberarse(pj) ? { liberable: true } : {}),
            ...(c.destinoPJ ? { destino: c.destinoPJ } : {}),
          },
        }
      : {}),
  };
}
