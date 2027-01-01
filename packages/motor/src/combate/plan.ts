/**
 * Combate: acciones de movimiento y lo que el jugador elige en las ventanas de cada turno
 * (Ivan, 22-12-2026).
 *
 * Cada uno tiene 3 acciones y, aparte, 3 de movimiento. Las de movimiento sirven para moverse
 * (una por segundo) y para defenderse: esquivar o bloquear gasta 1 por cada ataque;
 * bloquear gasta además 1 acción. Chocar gasta 2 acciones, la de Choque y la del ninjutsu (choque.ts; Ivan, 25-12-2026). Los cooldowns no cambian. Inmovilizado o atrapado por otro no se puede usar ninguna; quien se
 * queda quieto por una técnica suya puede bloquear y chocar, pero no moverse ni esquivar.
 *
 * Excepción (Ivan, 22-12-2026): Kawamawari (DEFE103E) esquiva en el sitio, sin gastar movimiento y
 * aunque esté quieto por una técnica suya; no vale contra ataques de área.
 *
 * Ventanas: el jugador dice cómo reacciona a cada ataque declarado contra él (si esquiva, hacia
 * dónde; si usa una técnica suya, cuál y hacia dónde), a dónde se mueve y qué técnicas lanza. Se puede cambiar hasta que envía su mensaje. El narrador lo recibe
 * escrito y el motor lo mueve: al esquivar, a donde dijo; lo demás, tras reaccionar o al cerrar
 * el turno.
 */
import { accionesDeInsectos } from "../kikaichu.js";
import { ID_MARCAR } from "./rastro.js";
import { esquivarConLosSuyos, esquivarEnElSitioConLosSuyos } from "./imitar.js";
import { esIlusion, motivoSoloResistir } from "./ilusiones.js";
import { esRodar } from "./nikudan.js";
import { motivoTsuga, sigueGirando } from "./tsuga.js";
import { esNinken, motivoNinken, ninkenDe, ninkenLibres } from "./ninken.js";
import { clonesDe, clonesLibres, motivoTecnicaDeClon, TOQUE_DE_CLON } from "./clones.js";
import { seHaDespistado } from "./despiste.js";
import { CLONES_CONCENTRADOS, CONCENTRARSE, motivoConcentrado, salirDeConcentracion } from "./concentrado.js";
import { ALTO_OLA, enLaOla } from "./ola.js";
import { motivoControlado, motivoNoAtaca, piernasPerdidas, soloTecnicas } from "./cuerpo-ajeno.js";
import type { Aleatorio } from "../dados.js";
import { RESISTE_CON } from "./comparativas.js";
import { activaInstinto } from "./liberarse.js";
import { buscarParticipante, delBandoPJ, motivoInmovilizado, motivoKawarimi, motivoNoActua, posturaVale, torpe } from "./preparar.js";
import { centroDelArea, estaInconsciente, radioDeArea, type Defensa } from "./ataque.js";
import { ID_BLOQUEO, ID_ESQUIVA, ID_KAWARIMI, ID_POSTURA, type Combate, type MovimientoDeclarado, type Participante, type Pendiente, type TecnicaLanzada } from "./base.js";
import { motivoHuracan } from "./clima.js";
import { distanciaEntre, metrosPorSegundo, mover, motivoNoSeMueve, rutaDe, type ElementoMapa } from "./posiciones.js";
import { BUBUN } from "../bubun.js";
import { accionesLibres, gastarAlBloquear, motivoSinAccionParaBloquear } from "./acciones.js";
import { ID_CHOQUE, choqueContra, refuerzaCon } from "./choque.js";
import { SEGUNDOS, juntosCon, porSegundos, sigueAlcanzado, sitioAlLanzar, yaDefendido, yaHabiaDeclarado } from "./segundos.js";
import { formulaDe, motivoCooldown } from "./tecnicas.js";
import { SHUNPO } from "./yuki.js";
import { motivoBandana } from "./escudos.js";
import { BAJO_LA_MANTA } from "./manta.js";
import { enLinea, enTrayectoria, ladoDe } from "./trayectoria.js";
import { porElAgua } from "./electricidad.js";
import { quedanEnExplosion } from "./herramientas.js";
import { asentar, encimaDe, type Punto } from "./ruta.js";
import { DERRIBADO } from "../tablas/entablado.js";
import { accionesDeTabla } from "../tablas/lector.js";

/** Las que gastan movimiento. El choque, no: su acción se cobra al lanzar la técnica (Ivan, 22-12-2026). */
export type DefensaActiva = "esquiva" | "bloqueo";
export const esDefensaActiva = (d: Defensa): d is DefensaActiva => d === "esquiva" || d === "bloqueo";

export const MOVIMIENTOS = 3;
/** Levantarse, en el turno siguiente a que lo derriben (normas 14.4). */
const porDerribado = (p: Participante): number => (p.efectos.some((e) => e.nombre === DERRIBADO && e.turnos === 1) ? 1 : 0);
/** Cada pierna incapacitada quita una (Hebikimo, cuerpo-ajeno.ts). */
export const movimientosMaximos = (p: Participante): number => (p.enCaida || (motivoInmovilizado(p) && !torpe(p)) ? 0 : Math.min(p.aturdido ? 1 : MOVIMIENTOS, MOVIMIENTOS - piernasPerdidas(p) - porDerribado(p)));
/** Acciones de movimiento sin gastar este turno: con todas ellas puede bloquear. */
export const movimientosSinGastar = (p: Participante): number => Math.max(0, movimientosMaximos(p) - (p.segundosMovidos ?? 0) - (p.defendidos ?? 0));
/**
 * Las que le quedan para moverse o esquivar: una inmovilización de N segundos (aldea.ts) quita N
 * de esas, pero no impide bloquear (Ivan, 22-12-2026).
 */
export const movimientosLibres = (p: Participante): number =>
  Math.max(0, Math.min(movimientosSinGastar(p), movimientosSinGastar(p) + (p.bloqueados ?? 0) - (p.segundosPerdidos ?? 0)));

const COMO: Record<DefensaActiva, string> = { esquiva: "esquivar", bloqueo: "bloquear" };

/** Kawamawari (DEFE103E): esquiva sin desplazarse. No vale contra áreas, conos ni líneas. */
export const ID_KAWAMAWARI = "DEFE103E";
export const esquivaEnElSitio = (p: Participante, t: TecnicaLanzada | null | undefined): boolean =>
  !!t && !!p.especialidades?.includes(ID_KAWAMAWARI) && !t.forma && !t.centroUsuario && radioDeArea(t) <= 0;

/** El sello que va con él no se esquiva (herramientas.ts; Ivan, 26-12-2026). */
export const motivoPegado = (p: Participante) => `${p.nombre} lleva el sello pegado: no puede esquivar su explosión.`;
/** Regenera Chakra en ese segundo (14): no se defiende. */
export const regenerando = (p: Participante, segundo?: number): boolean => segundo !== undefined && p.regeneraEn === segundo;
/** Por qué no puede defenderse así ahora (de esa técnica), o null. */
export function motivoSinDefensa(p: Participante, defensa: DefensaActiva, t?: TecnicaLanzada | null, quien: Participante = p, segundo?: number): string | null {
  // quien: de quién son las acciones (una invocación normal gasta las de su invocador). segundo: en el que le llega.
  const concentrado = motivoConcentrado(p) ?? motivoSoloResistir(t, p);
  if (concentrado) return concentrado;
  if (regenerando(p, segundo)) return `${p.nombre} regenera Chakra en el segundo ${segundo}: en él no puede esquivar ni bloquear (normas 14). Se resuelve con «ninguna».`;
  if (defensa === "esquiva" && t?.pegadoA === p.nombre) return motivoPegado(p);
  if (defensa === "esquiva" && (esquivaEnElSitio(p, t) || (p.kawarimi && p.enCaida))) return motivoInmovilizado(p);
  if (torpe(p)) return motivoNoActua(p);
  if (p.enCaida) return `${p.nombre} está cayendo: este turno no tiene movimiento para ${COMO[defensa]}. Se resuelve con «ninguna», o usa su acción en una técnica que lo defienda.`;
  const quieto = defensa === "esquiva" ? motivoNoSeMueve(p) : motivoInmovilizado(p);
  if (quieto) return quieto;
  const sinAccion = defensa === "bloqueo" ? motivoSinAccionParaBloquear(quien, segundo) : null;
  if (sinAccion) return sinAccion;
  return (defensa === "bloqueo" ? movimientosSinGastar(p) : movimientosLibres(p)) < 1 ? `A ${p.nombre} no le quedan acciones de movimiento para ${COMO[defensa]} (${p.aturdido ? "aturdido, solo tiene 1 este turno" : `${MOVIMIENTOS} por turno`}: moverse, esquivar y bloquear gastan 1 cada una; normas 13.1). Se resuelve con «ninguna».` : null;
}

// ---------------------------------------------------------------------------
// El plan del jugador
// ---------------------------------------------------------------------------

/** `veces`: golpes de más de la cadena; `defensa`: con cuál para en el entablado (Uke Nagashi); `mejoras`: las de esa defensa o las del Golpe Fuerte de Ichi-Ni. */
export interface ConPlan {
  id: string;
  nombre: string;
  veces?: number;
  defensa?: DefensaActiva;
  mejoras?: { indice: number; nombre: string }[];
}
/** Una técnica que va a lanzar, con hacia dónde si es de apuntado o usa herramientas. */
export interface LanzaPlan {
  id: string;
  nombre: string;
  variante?: string;
  apunta: boolean;
  /** Mejoras que le pone, por su posición en la rama; `de`: la técnica que se la presta (Ivan, 22-12-2026). */
  mejoras?: { indice: number; nombre: string; de?: string }[];
  /** Metros a los que llega, con esas mejoras; sin él, no la limita. */
  alcance?: number;
  /** Siempre un punto, no una persona: aún se puede mover (Ivan, 22-12-2026). */
  hacia?: Punto;
  /** Gatsūga con Sōretsu: hacia dónde va cada Ninken (tsuga.ts); sin ellos, juntos por su línea. */
  haciaNinken?: Punto[];
  /** Ataca: con Pánico o Decaimiento solo vale para defenderse. */
  ofensiva?: true;
  /** Es un ninjutsu: para defenderse con él hay que lanzar antes Choque (choque.ts). */
  choca?: true;
  /** Ya lanzada: el siguiente uso de la misma técnica toma el otro punto. */
  lanzada?: true;
  /** Armas y herramientas que usa; cada una, tantas veces como lanza. */
  objetos?: string[];
  /** Con un sello explosivo atado a lo que arroja: estalla al llegar o el arma queda clavada con él (herramientas.ts). */
  sello?: "al_llegar" | "clavado";
  /** Acciones de más por atar las herramientas a las armas. */
  atar?: number;
  /** Lo repite en su sombra: Kage Shuriken, 1 acción más y otra vez su Chakra y sus armas (Ivan, 25-12-2026). */
  sombra?: true;
  /** Sale del Kit de Trampas que lleva en el cuerpo: sigiloso, una vez por kit (manta.ts). */
  mecanismo?: true;
  /** Con su Hide (13.6): al lanzarla se tira Sigilo y, si no la ven venir, no hay defensa. */
  oculta?: true;
  /** Nikudan Sensha sin estar en el Baika: 1 acción más para expandirse (nikudan.ts). */
  expande?: true;
  /** Ventaja de su Chakura Tō, por 20 de Chakra: el efecto que sube o «ninjutsu» (normas 15.4). */
  ventaja?: string;
  /** Donde hay que elegir uno (Ryūha No Chūkei, Kunai Granada): «Sangrado» o «Lesión». */
  efecto?: string;
  /** Espera a ese segundo del turno: las acciones que deja pasar se pierden (segundos.ts; Ivan, 25-12-2026). */
  segundo?: number;
  /** El clon suyo que la lanza, con su propia acción (clones.ts). */
  clon?: string;
  /** Contra quién, si es un golpe cuerpo a cuerpo y tiene a varios cerca. */
  contra?: string;
  /** Cuántas manda, si cobra cada una (esferas, soles, senbon…); al concentrarse, los segundos o los clones. */
  cantidad?: number;
  /** Las especialidades de Taijutsu que van con el golpe (acompanantes.ts; Ivan, 29-12-2026). */
  con?: ConPlan[];
  /** Ya lleva hechos los sellos (Sekkō Inyō): no gasta acción. */
  gratis?: true;
}

/** Botiquín o analgésicos en las ventanas, como una técnica más: «REMEDIO:botiquin:vida:3», con las acciones que cuesta (remedios.ts). */
export const idDeRemedio = (remedio: string, para: string, acciones: number) => `REMEDIO:${remedio}:${para}:${acciones}`;
const leerRemedio = (id: string) => /^REMEDIO:(\w+):(\w+):(\d+)$/.exec(id);
const accionesDeRemedioId = (id: string): number | null => (leerRemedio(id) ? Number(leerRemedio(id)![3]) : null);

/** Moverse oculto (13.6), en las ventanas como una técnica más: 1 acción y su Hide del turno. */
export const OCULTARSE = "OCULTARSE";

/** Intentar liberarse, en las ventanas como una técnica más: «LIBERARSE:control_fisico:Yami», con las mejoras de su Resistencia. */
export const idDeLiberarse = (tipo: string, de: string) => `LIBERARSE:${tipo}:${de}`;
export const esLiberarse = (id: string): boolean => id.startsWith("LIBERARSE:");
export const leerLiberarse = (id: string): { tipo: string; de: string } | null => {
  const [, tipo, de] = /^LIBERARSE:(\w+):(.+)$/.exec(id) ?? [];
  return tipo && de ? { tipo, de } : null;
};

/** Las que van con una defensa, un Agarre o al liberarse (maniobras.ts, defensas.ts y liberarse.ts). */
const SIN_ACCION = ["DEFE101E", "DEFE202E", "RESI103E", "RESI203E", "RESI001R", "RESI002R", "RESI003R"];
/**
 * Acciones que gasta su dueño: la de la técnica y las de atar, un segundo cada una al concentrarse y ninguna si la hace un clon.
 * El Bubun Baika solo lleva variante con Bubun Sōsa, que lo hace instantáneo (bubun.ts).
 */
export const accionesDeLanza = (t: Pick<LanzaPlan, "id" | "variante" | "atar" | "sombra" | "expande" | "cantidad" | "clon" | "gratis">): number =>
  t.clon || t.gratis || (t.id === BUBUN && t.variante) || t.id === CLONES_CONCENTRADOS || SIN_ACCION.includes(t.id) || accionesDeTabla(t.id) === 0 ? 0 : t.id === CONCENTRARSE ? (t.cantidad ?? 1) : (accionesDeRemedioId(t.id) ?? accionesDeInsectos(t.id, t.variante) ?? 1 + (t.atar ?? 0) + (t.sombra ? 1 : 0) + (t.expande ? 1 : 0));
/**
 * En qué segundos van, una detrás de otra (Ivan, 25 y 26-12-2026). `desde` y `segundo`, el primero y el último de los suyos;
 * `gasta`, sus acciones y las que deja pasar al esperar. En los segundos en que bloquea no cabe ninguna, y solo se
 * concentra cuando ya no le queda nada que bloquear. `gastadas`: las acciones que ya ha usado este turno.
 */
export function enSuSegundo(lista: Pick<LanzaPlan, "id" | "variante" | "atar" | "sombra" | "expande" | "cantidad" | "clon" | "segundo" | "gratis">[], bloquea: number[] = [], gastadas = 0): { gasta: number; desde: number; segundo: number }[] {
  let cola = gastadas;
  return lista.map((t) => {
    if (t.clon) return { gasta: 0, desde: t.segundo ?? 1, segundo: t.segundo ?? 1 };
    const n = accionesDeLanza(t);
    let desde = Math.max(cola + 1, t.segundo ?? 0, t.id === CONCENTRARSE ? Math.max(0, ...bloquea) + 1 : 0);
    // Las de una misma técnica van seguidas.
    while (bloquea.some((s) => s >= desde && s < desde + n)) desde += 1;
    const antes = cola;
    cola = desde + n - 1;
    const libres = Array.from({ length: cola - antes }, (_, i) => antes + 1 + i).filter((s) => !bloquea.includes(s));
    return { gasta: libres.length, desde, segundo: cola };
  });
}
/** Clones que gasta. */
export const clonesDeLanza = (t: Pick<LanzaPlan, "id" | "cantidad" | "clon">): number => (t.clon ? 1 : t.id === CLONES_CONCENTRADOS ? (t.cantidad ?? 1) : 0);

export interface ReaccionPlan {
  /** Pendiente.id del ataque. */
  ataque: number;
  /** «tecnica»: se defiende con una técnica suya (Ivan, 22-12-2026): un muro, chocar con ella… */
  defensa: DefensaActiva | "tecnica" | "ninguna";
  lanza?: LanzaPlan;
  /** Al esquivar, hacia dónde: como mucho lo que avanza en un segundo. */
  hacia?: Punto;
  /** Mejoras con las que activa la Esquiva o el Bloqueo, por su posición en la rama (Ivan, 29-12-2026). */
  mejoras?: { indice: number; nombre: string }[];
  /** La especialidad que va con ella: Kawarimi No Jutsu al esquivar, Uchi Mawashi al bloquear (defensas.ts). */
  especialidad?: "DEFE101E" | "DEFE202E";
  /** Bloquea cubriéndose con la placa de la bandana: una vez por combate (escudos.ts). */
  bandana?: true;
  /** Llega a la vez que este otro (Pendiente.id) y la misma defensa vale para los dos: no gasta nada (segundos.ts). */
  con?: number;
}
export interface PlanPJ {
  reacciones: ReaccionPlan[];
  mover?: Punto;
  /** «antes» de sus acciones (tras reaccionar) o «despues», al cerrar el turno. */
  cuando?: "antes" | "despues";
  /**
   * Un destino por cada segundo en que se mueve (Ivan, 26-12-2026), en vez de `mover` y `cuando`: solo
   * en los combates por segundos. Con `clon`, el que se mueve es ese clon o Ninken suyo.
   */
  pasos?: PasoPlan[];
  /** Lo que lanza este turno, en orden. */
  acciones?: LanzaPlan[];
  /** Ya lo ha jugado el motor al enviar el mensaje (turno-pj.ts del backend; Ivan, 29-12-2026): lo que salió y lo que no, para el narrador. */
  jugado?: { hecho: string[]; fallos: string[] };
  /** Deshace el Tsūga: al acabar este segundo ya no gira (tsuga.ts; Ivan, 29-12-2026). */
  dejaDeGirar?: true;
}
export interface PasoPlan {
  segundo: number;
  hacia: Punto;
  clon?: string;
}

/** Ataques sin resolver que el PJ ve venir: los de rivales y cualquier proyectil que pase por donde está, también de un aliado. */
export const ataquesContraPJ = (c: Combate): Pendiente[] =>
  (c.pendientes ?? []).filter((x) => {
    const a = buscarParticipante(c, x.atacante);
    const pj = c.participantes.find((y) => y.esPJ);
    if (x.oculto || x.forcejeo || !a || a === pj) return false;
    if (x.alcanza) return !!pj && quedanEnExplosion(c, x).includes(pj.nombre);
    if (pj && porElAgua(c, x).includes(pj)) return true;
    // De un cono pueden llegarle varios, uno tras otro.
    if (pj && x.tecnica.tiro?.cono) return enTrayectoria(c, x, pj);
    if (pj && x.cruzan?.includes(pj.nombre)) return !x.resueltoContra.includes(pj.nombre);
    if (x.resueltoContra.length || (pj && seHaDespistado(x, pj))) return false;
    return x.tecnica.tiro && pj?.pos ? enTrayectoria(c, x, pj) : !delBandoPJ(c, a);
  });

const sitio = (c: Combate, p: Punto): Punto => {
  const e: ElementoMapa[] = c.mapa?.elementos ?? [];
  return p.z ? asentar(e, p) : encimaDe(e, p);
};
export const segundosHasta = (c: Combate, p: Participante, desde: Punto, hasta: Punto): number => {
  const q = { ...p, pos: desde };
  const m = rutaDe(c, q, hasta).metros;
  return m < 0.1 ? 0 : metrosPorSegundo(q, c) > 0 ? Math.ceil(m / metrosPorSegundo(q, c) - 1e-9) : Infinity;
};

/** El Kōri Shunpō que va a lanzar: se mueve con él, así que espera a que lo lance. */
const lanzaShunpo = (plan: PlanPJ): LanzaPlan | undefined => [...plan.reacciones.map((r) => (r.defensa === "tecnica" ? r.lanza : undefined)), ...(plan.acciones ?? [])].find((t) => t?.id === SHUNPO && !t.lanzada);
/** Lo que sumará, con sus mejoras de Velocidad. */
const shunpoDelPlan = (p: Participante, t: LanzaPlan): number => (t.mejoras ?? []).reduce((s, m) => s + Number(/(\d+) de Velocidad/i.exec(m.nombre)?.[1] ?? 0), formulaDe(p, "MDESx1"));

/** DEFE001R: al menos 1 metro fuera de la trayectoria; de un área, fuera de todo su alcance. */
export function noSale(c: Combate, x: Pendiente, desde: Punto, hacia: Punto): string | null {
  const a = buscarParticipante(c, x.atacante);
  if (x.tecnica.ola && enLaOla(x.tecnica.ola, hacia)) return `Ahí te pilla igual ${x.tecnica.nombre}: sal de su frente, ponte detrás o sube a ${ALTO_OLA} m o más.`;
  const radio = radioDeArea(x.tecnica);
  const centro = a && radio > 0 ? centroDelArea(c, a, x.tecnica, []) : null;
  if (centro && (x.tecnica.centros ?? [centro]).some((q) => distanciaEntre(q, hacia) <= radio + 0.05)) return `Ahí sigues dentro del área de ${x.tecnica.nombre} (${radio} m).`;
  const tiro = x.tecnica.tiro;
  if (tiro && (tiro.cono?.filter((l) => !l.parado) ?? [tiro]).some((l) => enLinea(tiro.desde, l.hacia, hacia, Infinity, ladoDe(x.tecnica)))) return `Ahí sigues en la trayectoria de ${x.tecnica.nombre}: apártate al menos ${Math.ceil(ladoDe(x.tecnica) - 0.1)} m de su línea.`;
  return distanciaEntre(desde, hacia) < 0.95 ? `Para esquivar ${x.tecnica.nombre} tienes que moverte al menos 1 m.` : null;
}

/** Un NPC que esquiva dice hacia dónde (Ivan, 22-12-2026), con lo mismo que se le pide al jugador: así sirve cubrir un sitio. */
export function motivoEsquivaHacia(c: Combate, p: Participante, x: Pendiente | undefined, hacia: Punto | undefined): string | null {
  if (!p.pos || !x || x.defendidoPor?.includes(p.nombre) || yaDefendido(c, x, p, "esquiva") || (x.tecnica.tiro && !enTrayectoria(c, x, p) && !porElAgua(c, x).includes(p))) return null;
  if (!hacia) return esquivaEnElSitio(p, x.tecnica) ? null : `Di en «hacia» a qué punto «x, y» esquiva ${p.nombre}: está en (${p.pos.x}, ${p.pos.y}) y se aparta entre 1 y ${Math.round(metrosPorSegundo(p, c) * 10) / 10} m.`;
  const h = sitio(c, hacia);
  if (segundosHasta(c, p, p.pos, h) > 1) return `Al esquivar ${x.tecnica.nombre}, ${p.nombre} se mueve un segundo: ${Math.round(metrosPorSegundo(p, c) * 10) / 10} m como mucho.`;
  return noSale(c, x, p.pos, h);
}

/** El PJ sale de su concentración al recibir lo que le llega: lo que haga después ya puede. */
export const trasConcentrarse = (p: Participante): Participante => (p.concentrado?.espera ? { ...p, concentrado: undefined } : p);

/** Por qué no puede lanzarla así desde ahí, o null. */
function motivoNoLanza(c: Combate, p: Participante, t: LanzaPlan, desde: Punto | undefined): string | null {
  if (t.clon) {
    const x = [...clonesDe(c, p), ...ninkenDe(c, p)].find((y) => y.nombre === t.clon);
    if (!x) return `No tienes ningún clon llamado «${t.clon}».`;
    if (![...clonesLibres(c, p), ...ninkenLibres(c, p)].includes(x)) return `${x.nombre} ya ha hecho su acción este turno.`;
    if (t.sombra) return `${x.nombre} solo tiene una acción: no le da para repetirlo con Kage Shuriken.`;
    if (t.atar) return `${x.nombre} solo tiene una acción: no le da para atar nada al arma. Llévala ya preparada.`;
    // Oler no es una técnica: si llega a la muestra se mira al hacerlo, cuando ya se haya movido (rastro.ts).
    if (/^OLFATEAR:/.test(t.id)) return motivoNoActua(x);
    return (t.id === TOQUE_DE_CLON ? (x.invocacion?.golpe ? null : `${x.nombre} no ataca al tocar.`) : motivoTecnicaDeClon(x, t.id)) ?? (esNinken(x) ? motivoNinken(c, x, t.id, t.variante) ?? motivoTsuga(c, x, t.id, t.variante) : null) ?? motivoNoLanza(c, x, { ...t, clon: undefined }, porSegundos(c) ? sitioAlLanzar(c, x, t.segundo ?? 1) : x.pos);
  }
  // Con solo el torso de piedra, al lanzarla se mira su naturaleza.
  // Con Ugoki, lo mismo: solo Taijutsu cuerpo a cuerpo. Liberarse tiene su propio motivo (motivoLiberarse).
  const inm = (soloTecnicas(p) || torpe(p) || esLiberarse(t.id) || activaInstinto(t.id) || t.id in RESISTE_CON ? null : motivoNoActua(p)) ?? motivoCooldown(p, t.id, c);
  if (inm) return inm;
  if (!t.apunta || !c.mapa || !desde) return null;
  if (!t.hacia) return `Toca en el mapa hacia dónde lanzas ${t.nombre}.`;
  const m = distanciaEntre(desde, t.hacia);
  return t.alcance && m > t.alcance + 0.05 ? `${t.nombre} llega a ${t.alcance} m y ese punto está a ${Math.round(m * 10) / 10} m.` : null;
}

/** Normas 13.7: defenderse con un ninjutsu es chocar, y pide lanzar antes Choque. */
function motivoSinChoque(p: Participante, x: Pendiente, t: LanzaPlan, plan: PlanPJ): string | null {
  if (t.id === ID_CHOQUE) return `Choque va antes de un ninjutsu: elige también con cuál chocas con ${x.tecnica.nombre}.`;
  if (!t.choca) return null;
  const { conChoque, noChoca } = choqueContra(p, x.tecnica);
  if (noChoca) return noChoca;
  if (conChoque) return null;
  if (t.clon) return `${t.clon} solo tiene una acción: no puede lanzar Choque y ${t.nombre}.`;
  return plan.acciones?.some((y) => y.id === ID_CHOQUE && !y.clon) ? null : `Para parar ${x.tecnica.nombre} con ${t.nombre} tienes que lanzar antes Choque, que gasta su propia acción.`;
}

/** Sus clones y sus Ninken, que se mueven por su cuenta. */
const losSuyos = (c: Combate, p: Participante): Participante[] => [...clonesDe(c, p), ...ninkenDe(c, p)];

/** Declara los pasos de un clon o un Ninken, cada uno desde donde lo dejó el anterior. */
function pasosDeClon(c: Combate, p: Participante, nombre: string, pasos: PasoPlan[]): PasoPlan[] | { motivo: string } {
  const x = losSuyos(c, p).find((y) => y.nombre === nombre);
  if (!x?.pos) return { motivo: `No tienes ningún clon llamado «${nombre}» en el mapa.` };
  const quieto = motivoNoSeMueve(x);
  if (quieto) return { motivo: quieto };
  let desde: Punto = x.pos;
  const van: PasoPlan[] = [];
  for (const { segundo, hacia } of pasos) {
    const hasta = sitio(c, hacia);
    const seg = segundosHasta(c, x, desde, hasta);
    if (!seg) continue;
    if (seg > 1) return { motivo: lejosDeUnPaso(c, x, segundo) };
    desde = hasta;
    van.push({ segundo, hacia: hasta, clon: x.nombre });
  }
  return van.length > movimientosLibres(x) ? { motivo: `A ${x.nombre} le quedan ${movimientosLibres(x)} acciones de movimiento.` } : van;
}
const lejosDeUnPaso = (c: Combate, p: Participante, segundo: number) => `En el segundo ${segundo}, ${p.nombre} llega a ${Math.round(metrosPorSegundo(p, c) * 10) / 10} m como mucho: elige un punto más cerca.`;

/** Guarda lo que ha elegido el jugador, si cabe en sus acciones y en su movimiento. Sustituye al plan anterior. */
export function planearPJ(c: Combate, plan: PlanPJ): { motivo: string } | { resumen: string } {
  const antes = c.movimientos;
  const pj = c.participantes.find((x) => x.esPJ);
  const suyos = pj ? [pj, ...losSuyos(c, pj)].map((x) => x.nombre) : [];
  c.movimientos = antes?.filter((m) => !suyos.includes(m.quien));
  const r = calcularPlan(c, plan);
  if ("motivo" in r) c.movimientos = antes;
  if (!c.movimientos?.length) delete c.movimientos;
  return r;
}

/**
 * Los segundos del turno en los que se mueve: los primeros que no usa para defenderse o, si va al final,
 * los últimos (segundos.ts).
 */
function segundosDeMoverse(c: Combate, plan: PlanPJ, seg: number, alFinal: boolean): number[] {
  const usa = plan.reacciones.filter((r) => esDefensaActiva(r.defensa as Defensa) && r.con === undefined).map((r) => (c.pendientes ?? []).find((x) => x.id === r.ataque)?.segundo ?? 1);
  const libres = Array.from({ length: SEGUNDOS }, (_, i) => i + 1).filter((s) => !usa.includes(s));
  return alFinal ? libres.slice(-seg) : libres.slice(0, seg);
}

/**
 * El Tsūga y el Nikudan Sensha corren todo lo que queda de turno (tsuga.ts): desde su segundo ni anda ni se defiende. Y
 * girando solo valen jutsus del clan: lo demás va antes de lanzarlo, y si ya gira de antes, dejarlo es no embestir.
 */
function motivoDeGiro(c: Combate, p: Participante, lanza: LanzaPlan[], segundos: number[], van: PasoPlan[], plan: PlanPJ, ataques: Pendiente[]): string | null {
  if (!porSegundos(c)) return null;
  const i = lanza.findIndex((t) => !t.clon && (t.id === "INUZ003R" || esRodar(p, t)));
  if (i < 0) return null;
  const { nombre, id } = lanza[i]!;
  const s = segundos[i]!;
  const anda = van.find((x) => !x.clon && x.segundo >= s);
  if (anda) return `${nombre} corre todo lo que te queda de turno desde el segundo ${s}: en el ${anda.segundo} ya no puedes moverte.`;
  for (const r of plan.reacciones) {
    const x = ataques.find((y) => y.id === r.ataque);
    if (x && (x.segundo ?? 1) >= s && (r.defensa === "bloqueo" || (r.defensa === "esquiva" && !(esquivaEnElSitio(p, x.tecnica) && !r.hacia)))) return `${nombre} corre todo lo que te queda de turno desde el segundo ${s}: no te queda movimiento para defenderte de ${x.tecnica.nombre}, que llega en el ${x.segundo ?? 1}.`;
  }
  if (id !== "INUZ003R") return null;
  const otra = lanza.find((t, k) => !t.clon && !t.id.startsWith("INUZ") && accionesDeLanza(t) > 0 && (k > i || sigueGirando(p, id)));
  if (!otra) return null;
  return sigueGirando(p, id) ? `Si usas ${otra.nombre} dejas de girar y no puedes volver a embestir este turno: elige una de las dos.` : `Mientras giras solo puedes usar jutsus de tu clan: ${otra.nombre} va antes de ${nombre}, o en otro turno.`;
}

function calcularPlan(c: Combate, plan: PlanPJ): { motivo: string } | { resumen: string } {
  const p = c.participantes.find((x) => x.esPJ);
  if (!p) return { motivo: "No estás en el combate." };
  if (estaInconsciente(p)) return { motivo: "Estás inconsciente." };
  const manda = motivoControlado(p);
  // Bajo un control mental solo puede intentar liberarse.
  if (manda && !(plan.acciones?.length && plan.acciones.every((t) => esLiberarse(t.id)) && plan.reacciones.every((r) => r.defensa === "ninguna"))) return { motivo: manda };
  const ataques = ataquesContraPJ(c);
  const limpio: PlanPJ = { reacciones: [] };
  let gasto = 0;
  /** De esas, las de moverse y esquivar. */
  let moviendose = 0;
  /** Acciones normales: bloqueos y técnicas. */
  let acciones = 0;
  /** Segundos cuya acción gasta en bloquear. */
  const bloquea: number[] = [];
  const lanzadas: LanzaPlan[] = [];
  let desde = p.pos;
  // Segundo a segundo: lo que anda en cada uno y dónde está al acabarlo.
  const pasos = porSegundos(c) ? [...(plan.pasos ?? [])].sort((a, b) => a.segundo - b.segundo) : [];
  if (pasos.some((x, i) => !Number.isInteger(x.segundo) || x.segundo < 1 || x.segundo > SEGUNDOS || pasos.some((y, k) => k < i && y.segundo === x.segundo && y.clon === x.clon))) return { motivo: `Un turno son ${SEGUNDOS} segundos, con un solo destino en cada uno.` };
  const ahora = c.enCurso && !c.enCurso.acabado ? c.enCurso.segundo + 1 : null;
  if (ahora && pasos.some((x) => x.segundo !== ahora)) return { motivo: `Ahora se decide el segundo ${ahora}.` };
  const suyos = pasos.filter((x) => !x.clon);
  const salta = lanzaShunpo(plan);
  const corre = salta ? { ...p, shunpo: shunpoDelPlan(p, salta) } : p;
  const van: PasoPlan[] = [];
  const donde: (Punto | undefined)[] = [desde];
  /** Segundos cuyo movimiento gasta en defenderse. */
  const ocupados = new Set<number>();
  const andarHasta = (hasta: number): string | null => {
    for (let s = donde.length; s <= hasta; s++) {
      const paso = suyos.find((x) => x.segundo === s);
      if (paso && desde) {
        const no = motivoNoSeMueve(trasConcentrarse(p)) ?? motivoHuracan(c, p, !!plan.acciones?.length);
        if (no) return no;
        const h = sitio(c, paso.hacia);
        const seg = segundosHasta(c, corre, desde, h);
        if (seg > 1) return lejosDeUnPaso(c, corre, s);
        if (seg && ocupados.has(s)) return `En el segundo ${s} ya usas tu movimiento para defenderte.`;
        if (seg) {
          gasto += 1;
          moviendose += 1;
          desde = h;
          van.push({ segundo: s, hacia: h });
        }
      }
      donde[s] = desde;
    }
    return null;
  };
  // En el orden en que llegan, que es como se resuelven.
  for (const x of ataques) {
    const r = plan.reacciones.find((y) => y.ataque === x.id);
    if (!r) continue;
    const noAnda = suyos.length ? andarHasta(Math.min(SEGUNDOS, x.segundo ?? 1) - 1) : null;
    if (noAnda) return { motivo: noAnda };
    if (r.defensa === "ninguna") {
      limpio.reacciones.push({ ataque: r.ataque, defensa: "ninguna" });
      continue;
    }
    if (yaHabiaDeclarado(c, x, p)) return { motivo: `${x.atacante} declara después que tú: contra ${x.tecnica.nombre} solo te defiende la Postura Defensiva.` };
    // Los que llegan a la vez se paran con una sola defensa (segundos.ts).
    const misma = limpio.reacciones.find((y) => y.con === undefined && y.defensa === r.defensa && juntosCon(c, x).some((q) => q.id === y.ataque) && (r.defensa !== "tecnica" || (y.lanza?.id === r.lanza?.id && y.lanza?.clon === r.lanza?.clon)));
    if (misma && (r.defensa !== "esquiva" || !sigueAlcanzado(c, x, { ...p, pos: desde }))) {
      limpio.reacciones.push({ ataque: r.ataque, defensa: r.defensa, con: misma.ataque });
      continue;
    }
    if (misma && !r.hacia && desde) {
      const otro = ataques.find((y) => y.id === misma.ataque)!;
      return { motivo: `${x.tecnica.nombre} llega a la vez que ${otro.tecnica.nombre} y ahí te da igual: apártate de los dos, o defiéndete de otra forma.` };
    }
    if (r.defensa === "tecnica") {
      const no = r.lanza?.clon ? null : motivoConcentrado(p);
      if (no) return { motivo: no };
      if (!r.lanza) return { motivo: `Elige con qué técnica te defiendes de ${x.tecnica.nombre}.` };
      const mal = (torpe(p) && !r.lanza.clon ? motivoNoActua(p) : null) ?? motivoNoLanza(c, p, r.lanza, desde) ?? motivoSinChoque(p, x, r.lanza, plan);
      if (mal) return { motivo: mal };
      const { segundo: _, ...lanza } = r.lanza;
      lanzadas.push(lanza);
      limpio.reacciones.push({ ataque: r.ataque, defensa: "tecnica", lanza });
      continue;
    }
    const sinPlaca = r.bandana ? (motivoBandana(p) ?? (limpio.reacciones.some((y) => y.bandana) ? "La bandana solo para un golpe por combate." : null)) : null;
    if (sinPlaca) return { motivo: sinPlaca };
    const kawarimi = r.defensa === "esquiva" && r.especialidad === ID_KAWARIMI;
    if (kawarimi && !posturaVale(p, c.turno) && ![...(plan.acciones ?? []), ...(c.enCurso?.acciones ?? []).map((a) => a.lanza)].some((t) => t.id === ID_POSTURA && !t.clon)) return { motivo: motivoKawarimi(p, c.turno)! };
    const m = motivoSinDefensa(kawarimi ? { ...p, kawarimi: p.kawarimi ?? { nivel: 0 } } : p, r.defensa, x.tecnica, p, x.segundo);
    if (m) return { motivo: m };
    /** En el aire el Kawarimi no gasta movimiento (gastarDefensa). */
    const enElAire = kawarimi && !!p.enCaida;
    // Kawamawari no gasta, salvo que elija moverse.
    if (!enElAire && !(r.defensa === "esquiva" && !r.hacia && esquivaEnElSitio(p, x.tecnica))) {
      gasto += 1;
      ocupados.add(x.segundo ?? 1);
      if (r.defensa === "esquiva") moviendose += 1;
    }
    if (r.defensa === "bloqueo") {
      acciones += 1;
      if (porSegundos(c)) bloquea.push(x.segundo ?? 1);
    }
    const hacia = r.defensa === "esquiva" && r.hacia && desde ? sitio(c, r.hacia) : undefined;
    if (hacia && segundosHasta(c, p, desde!, hacia) > 1) return { motivo: `Al esquivar ${x.tecnica.nombre} te mueves un segundo: ${Math.round(metrosPorSegundo(p, c) * 10) / 10} m como mucho.` };
    const mal = hacia ? noSale(c, x, desde!, hacia) : null;
    if (mal) return { motivo: mal };
    if (hacia) desde = hacia;
    limpio.reacciones.push({ ataque: r.ataque, defensa: r.defensa, ...(hacia ? { hacia } : {}), ...(r.mejoras?.length ? { mejoras: r.mejoras } : {}), ...(r.especialidad ? { especialidad: r.especialidad } : {}), ...(r.bandana && r.defensa === "bloqueo" ? { bandana: true as const } : {}) });
  }
  if (plan.reacciones.some((r) => !ataques.some((x) => x.id === r.ataque))) return { motivo: "Ese ataque ya no está pendiente: vuelve a abrir el turno." };
  if (suyos.length) {
    const noAnda = andarHasta(SEGUNDOS);
    if (noAnda) return { motivo: noAnda };
  }
  for (const clon of new Set(pasos.flatMap((x) => x.clon ?? []))) {
    const r = pasosDeClon(c, p, clon, pasos.filter((x) => x.clon === clon));
    if ("motivo" in r) return r;
    van.push(...r);
  }
  if (van.length) {
    limpio.pasos = van;
    c.movimientos = [...(c.movimientos ?? []), ...van.map((x): MovimientoDeclarado => ({ quien: x.clon ?? p.nombre, segundo: x.segundo, punto: x.hacia }))];
  }
  if (plan.mover && desde && !pasos.length) {
    const m = motivoNoSeMueve(trasConcentrarse(p)) ?? motivoHuracan(c, p, !!plan.acciones?.length);
    if (m) return { motivo: m };
    const hasta = sitio(c, plan.mover);
    const seg = segundosHasta(c, corre, desde, hasta);
    if (seg > 0) {
      gasto += seg;
      moviendose += seg;
      limpio.mover = hasta;
      limpio.cuando = plan.cuando === "despues" ? "despues" : "antes";
      if (porSegundos(c)) c.movimientos = [...(c.movimientos ?? []), ...segundosDeMoverse(c, limpio, seg, limpio.cuando === "despues").map((segundo): MovimientoDeclarado => ({ quien: p.nombre, segundo, punto: hasta }))];
    }
  }
  const tira = limpio.mover && limpio.cuando === "antes" ? limpio.mover : desde;
  // Bloquear gasta la acción de su segundo: lo que lanza va en los otros (Ivan, 26-12-2026).
  const dosCosas = ataques.find((x) => bloquea.includes(x.segundo ?? 1) && limpio.reacciones.some((r) => r.ataque === x.id && r.lanza && accionesDeLanza(r.lanza) > 0));
  if (dosCosas) return { motivo: `En el segundo ${dosCosas.segundo ?? 1} no puedes bloquear y además usar una técnica contra ${dosCosas.tecnica.nombre}: cada segundo tienes una sola acción.` };
  const declaradas = [...lanzadas, ...(plan.acciones ?? [])];
  const gastadas = c.enCurso ? (p.acciones ?? 0) : 0;
  const lugares = enSuSegundo(declaradas, bloquea, gastadas);
  /** El segundo en que acaba lo último que lanza él. */
  let cola = gastadas;
  const suyas = declaradas.map((t, i): LanzaPlan => {
    const { gasta, desde: s, segundo } = lugares[i]!;
    acciones += gasta;
    if (t.clon) return t;
    // Para saltarse el segundo en que bloquea, espera al siguiente.
    const salta = s > cola + 1 && s <= SEGUNDOS;
    cola = segundo;
    return salta && t.segundo !== s ? { ...t, segundo: s } : t;
  });
  const defensivas = lanzadas.splice(0).length;
  suyas.slice(0, defensivas).forEach((t, i) => {
    lanzadas.push(t);
    limpio.reacciones.filter((r) => r.lanza)[i]!.lanza = t;
  });
  const giro = motivoDeGiro(c, p, declaradas, lugares.map((x) => x.segundo), van, limpio, ataques);
  if (giro) return { motivo: giro };
  /** Rodando no se sabe dónde acaba hasta que se resuelve: lo que lance después lo mira la herramienta. */
  const rueda = porSegundos(c) ? declaradas.findIndex((t) => !t.clon && esRodar(p, t)) : -1;
  for (const [i, t] of suyas.slice(defensivas).entries()) {
    // Lo que lanza sale de donde esté en ese segundo.
    const cuando = lugares[defensivas + i]!.segundo;
    const enSuSitio = suyos.length && !t.clon ? (donde[Math.max(1, cuando) - 1] ?? desde) : porSegundos(c) ? sitioAlLanzar(c, { ...p, pos: desde }, cuando) : tira;
    const mal = motivoNoLanza(c, p, t, rueda >= 0 && defensivas + i > rueda && !t.clon ? undefined : enSuSitio) ?? motivoNoAtaca(p, !!t.ofensiva);
    if (mal) return { motivo: mal };
    lanzadas.push(t);
  }
  if (plan.acciones?.length) limpio.acciones = suyas.slice(defensivas);
  // Un turno de cooldown (13.1), salvo el Bukijutsu y los golpes que se encadenan.
  const conClones = lanzadas.filter((t) => clonesDeLanza(t) > 0);
  const doble = conClones.find((t, i) => t.clon && conClones.findIndex((y) => y.clon === t.clon) < i);
  if (doble) return { motivo: `${doble.clon} solo tiene una acción por turno.` };
  const usan = conClones.filter((t) => !t.clon || !ninkenDe(c, p).some((x) => x.nombre === t.clon)).reduce((s, t) => s + clonesDeLanza(t), 0);
  const conAccion = usan ? clonesLibres(c, p).length : 0;
  if (usan > conAccion) return { motivo: `Eso necesita ${usan} clones y te quedan ${conAccion} con su acción sin usar.` };
  const cuandoSeConcentra = lanzadas.findIndex((t) => t.id === CONCENTRARSE);
  if (cuandoSeConcentra >= 0) {
    if (lanzadas.slice(cuandoSeConcentra + 1).some((t) => accionesDeLanza(t) > 0)) return { motivo: "Concentrado no puedes usar técnicas: déjalo para el final." };
    if ((limpio.mover && limpio.cuando === "despues") || van.some((x) => !x.clon && x.segundo > cola - accionesDeLanza(lanzadas[cuandoSeConcentra]!))) return { motivo: "Concentrado no puedes moverte: muévete antes." };
  }
  const repetida = lanzadas.find((t, i) => !/^(BUKI|TAIJ|YUKI002R|CONCENTRARSE)/.test(t.id) && lanzadas.findIndex((y) => y.id === t.id && y.clon === t.clon) < i);
  if (repetida) return { motivo: `${repetida.nombre} tiene un turno de cooldown: solo puedes lanzarla una vez.` };
  if (p.enCaida && gasto) return { motivo: "Estás cayendo: este turno tienes 1 acción y nada de movimiento." };
  // Si cae, moverse empieza por agarrarse (huecos.ts).
  if (p.cayendo && (limpio.mover || van.some((x) => !x.clon) || limpio.reacciones.some((r) => r.hacia))) {
    gasto += 1;
    moviendose += 1;
  }
  const libres = movimientosSinGastar(p);
  const paraMoverse = movimientosLibres(p);
  if (gasto > libres) return { motivo: `Eso gasta ${gasto} acciones de movimiento y te quedan ${libres}.` };
  if (moviendose > paraMoverse) return { motivo: `Eso son ${moviendose} acciones de moverte y esquivar y este turno te quedan ${paraMoverse}${p.segundosPerdidos ? ` (sigues inmovilizado ${p.segundosPerdidos} s; bloquear sí puedes)` : ""}.` };
  if (acciones > accionesLibres(p)) return { motivo: `Eso gasta ${acciones} acciones y te quedan ${accionesLibres(p)}.` };
  if (plan.dejaDeGirar) limpio.dejaDeGirar = true;
  if (plan.dejaDeGirar) p.dejaDeGirar = c.enCurso ? c.enCurso.segundo + 1 : SEGUNDOS;
  else delete p.dejaDeGirar;
  c.planPJ = limpio;
  return { resumen: describirPlan(c).join(" ") || "Sin reacciones ni movimiento." };
}

const punto = (p: Punto) => `(${p.x}, ${p.y}${p.z ? `, a ${p.z} m de alto` : ""})`;

/** «3 Shuriken, Kunai». */
const contar = (l: string[]) => [...new Set(l)].map((n) => [l.filter((x) => x === n).length, n] as const).map(([k, n]) => (k > 1 ? `${k} ${n}` : n)).join(", ");
/** «, mejoras 0 y 2 (Rango, Daño)» y «, prestadas 1 (Impacto, de Hōenka No Jutsu)», como las pide usar_tecnica. */
const conMejoras = (t: Pick<LanzaPlan, "mejoras">) =>
  ([["mejoras", t.mejoras?.filter((m) => !m.de)], ["prestadas", t.mejoras?.filter((m) => m.de)]] as const)
    .map(([n, l]) => (l?.length ? `, ${n} ${l.map((m) => m.indice).join(" y ")} (${l.map((m) => m.nombre).join(", ")}${l[0]!.de ? `, de ${l[0]!.de}` : ""})` : ""))
    .join("");
/** Lo que hace con un arma clavada va en las ventanas como una técnica más: «CLAVADA:detonar:3». */
export const idDeClavada = (uso: string, numero: number) => `CLAVADA:${uso}:${numero}`;
const como = (t: LanzaPlan) => {
  if (t.id === OCULTARSE) return t.variante === BAJO_LA_MANTA ? "se esconde bajo su manta, quieto (tirada_sigilo con moverse y manta)" : "se oculta para moverse (tirada_sigilo con moverse)";
  if (t.id === CONCENTRARSE) return `se concentra ${t.cantidad ?? 1} s (concentrarse, segundos ${t.cantidad ?? 1})`;
  if (t.id === CLONES_CONCENTRADOS) return `manda ${t.cantidad ?? 1} de sus clones a concentrarse (concentrarse, clones ${t.cantidad ?? 1})`;
  if (t.id === TOQUE_DE_CLON) return `${t.clon} se lanza a tocar a un rival (invocacion «atacar», nombre «${t.clon}»)`;
  if (t.id === ID_MARCAR) return `${t.clon} marca a los rivales que tenga en su radio (herramienta: marcar, personaje «${t.clon}»)`;
  const suelta = leerLiberarse(t.id);
  if (suelta) return `intenta liberarse de ${suelta.de}${conMejoras(t)} (${t.mejoras?.length ? `primero su Resistencia ${{ control_fisico: "RESI001R", control_mental: "RESI002R", ilusion: "RESI003R" }[suelta.tipo]} con esas mejoras, sin gastar acción, y después ` : ""}resistir_control, ${suelta.tipo}, liberandose, atacante «${suelta.de}»)`;
  const olor = /^OLFATEAR:(.+)$/.exec(t.id)?.[1];
  if (olor) return `${t.clon} memoriza el olor de ${olor} (herramienta: olfatear, personaje «${t.clon}», objetivo «${olor}»)`;
  const [, remedio, para] = leerRemedio(t.id) ?? [];
  if (remedio) return `${t.nombre} (herramienta: ${remedio}, para ${para})`;
  const [, uso, numero] = /^CLAVADA:(\w+):(\d+)$/.exec(t.id) ?? [];
  return uso ? `${t.nombre} (herramienta: ${uso}, numero ${numero})` : comoLanza(t);
};
const comoLanza = (t: LanzaPlan) =>
  `${t.nombre} (${t.id}${t.variante ? `, ${t.variante}` : ""})${t.clon ? ` con ${t.clon} (tecnica_npc, npc «${t.clon}»)` : ""}${conMejoras(t)}${t.cantidad ? `, cantidad ${t.cantidad}` : ""}${t.objetos?.length ? ` con ${contar(t.objetos)}` : ""}${t.sello ? (t.sello === "clavado" ? ", sello clavado (no estalla al llegar)" : ", sello al_llegar") : ""}${t.ventaja ? `, con «Chakura Tō:${t.ventaja}»` : ""}${t.efecto ? `, con «Ryūha:${t.efecto}»` : ""}${t.hacia ? ` hacia ${punto(t.hacia)}` : ""}${t.hacia && t.haciaNinken ? ` y sus Ninken, cada uno por su lado, hacia ${t.haciaNinken.map(punto).join(" y ")} (centro «${[t.hacia, ...t.haciaNinken].map((q) => `${q.x}, ${q.y}`).join("; ")}»)` : ""}${t.sombra ? ", y justo después lo repite en su sombra (usar_tecnica BUKI202E, con los mismos «objetos»)" : ""}${t.con?.length ? `, con ${t.con.map((x) => `${x.nombre} (${x.id}${x.veces ? `, ${x.veces} golpes de más` : ""})`).join(" y ")}` : ""}${t.oculta ? ", con su Hide: tira su Sigilo (tirada_sigilo) al lanzarla" : ""}`;

/** A qué punto apuntó en las ventanas esa técnica (y la da por lanzada), o null. */
export function puntoDelPlan(c: Combate, id: string, clon?: string): string | null {
  const plan = c.planPJ;
  const t = [...(plan?.reacciones ?? []).map((r) => r.lanza), ...(plan?.acciones ?? [])].find((x) => x?.id === id && x.clon === clon && !x.lanzada);
  if (!t) return null;
  t.lanzada = true;
  return t.hacia ? `${t.hacia.x}, ${t.hacia.y}${(t.haciaNinken ?? []).map((q) => `; ${q.x}, ${q.y}`).join("")}` : null;
}

/**
 * Ya jugado el plan (turno-pj.ts del backend), el PJ no lanza nada que no eligiera el jugador (Ivan,
 * 29-12-2026: «lo que pones no se cumple»). Sí lo que falte por lanzar del plan, la Esquiva o el Bloqueo
 * de una defensa elegida y reforzar un choque.
 */
export function motivoFueraDelPlan(c: Combate, id: string): string | null {
  const plan = c.planPJ;
  const p = c.participantes.find((x) => x.esPJ);
  if (!plan?.jugado || !p) return null;
  if (refuerzaCon(p, id)) return null;
  if (id === ID_ESQUIVA && plan.reacciones.some((r) => r.defensa === "esquiva")) return null;
  if (id === ID_BLOQUEO && plan.reacciones.some((r) => r.defensa === "bloqueo")) return null;
  if (plan.reacciones.some((r) => r.especialidad === id)) return null;
  // Rensoku Dageki sigue si no entablan, Ichi-Ni sale si el Golpe Rápido entra en el entablado, y las Resistencias van con el intento de liberarse.
  if ((id === "TAIJ002R" || id === "TAIJ001R") && plan.acciones?.some((t) => t.con?.some((x) => x.id === (id === "TAIJ002R" ? "TAIJ202E" : "TAIJ103E")))) return null;
  if (/^RESI00[123]R$/.test(id) && plan.acciones?.some((t) => esLiberarse(t.id) && !t.lanzada)) return null;
  const queda = [...plan.reacciones.map((r) => r.lanza), ...(plan.acciones ?? [])].some((x) => x?.id === id && !x.clon && !x.lanzada);
  return queda ? null : "Lo que hace el PJ este turno lo eligió el jugador en las ventanas y ya lo ha lanzado el motor (lo tienes en <combate>): no lances nada más por él.";
}

/** En qué segundo dijo en las ventanas que la lanza, si esperaba. */
export function segundoDelPlan(c: Combate, id: string, clon?: string): number | undefined {
  const plan = c.planPJ;
  return [...(plan?.reacciones ?? []).map((r) => r.lanza), ...(plan?.acciones ?? [])].find((x) => x?.id === id && x.clon === clon && !x.lanzada)?.segundo;
}

/** Si en las ventanas eligió que el sello estalle al llegar o se quede clavado. */
export function selloDelPlan(c: Combate, id: string, clon?: string): LanzaPlan["sello"] | null {
  const plan = c.planPJ;
  return [...(plan?.reacciones ?? []).map((r) => r.lanza), ...(plan?.acciones ?? [])].find((x) => x?.id === id && x.clon === clon && !x.lanzada)?.sello ?? null;
}

/** La ventaja de su Chakura Tō que eligió en las ventanas para esa técnica. */
export function ventajaDelPlan(c: Combate, id: string, clon?: string): string | undefined {
  const plan = c.planPJ;
  return [...(plan?.reacciones ?? []).map((r) => r.lanza), ...(plan?.acciones ?? [])].find((x) => x?.id === id && x.clon === clon && !x.lanzada)?.ventaja;
}

/** El plan, para el narrador. */
export function describirPlan(c: Combate): string[] {
  const plan = c.planPJ;
  if (!plan) return [];
  // Choque va delante del ninjutsu con el que se defiende (choque.ts).
  const choque = plan.reacciones.some((r) => r.lanza?.choca) ? plan.acciones?.find((t) => t.id === ID_CHOQUE && !t.clon) : undefined;
  let falta = choque && !choque.lanzada ? `antes lanza ${como(choque)} y después ` : "";
  const antesDe = (t: LanzaPlan) => {
    const frase = t.choca ? falta : "";
    if (t.choca) falta = "";
    return frase;
  };
  const lineas = plan.reacciones.flatMap((r) => {
    const x = (c.pendientes ?? []).find((y) => y.id === r.ataque && !y.resueltoContra.some((n) => buscarParticipante(c, n)?.esPJ));
    if (!x) return [];
    const otro = r.con === undefined ? undefined : (c.pendientes ?? []).find((y) => y.id === r.con);
    if (otro) return [`Contra ${x.tecnica.nombre} (${x.tecnica.id}) de ${x.atacante}: la misma defensa que contra ${otro.tecnica.nombre} de ${otro.atacante} (${r.defensa === "tecnica" ? "la misma técnica" : r.defensa}), porque llegan a la vez; no gasta nada más.`];
    const que = r.defensa === "ninguna" ? (esIlusion(x.tecnica) ? "la resiste, sin gastar nada (resistir_control, ilusion)" : "no se defiende") : r.defensa === "tecnica" && r.lanza!.lanzada ? `se defiende con ${r.lanza!.nombre} (${r.lanza!.id}), que ya ha lanzado el motor: resuélvelo con la defensa que toque${r.lanza!.choca || r.lanza!.id === "TAIJ001R" ? " («choque»)" : ""}` : r.defensa === "tecnica" ? `${antesDe(r.lanza!)}se defiende con ${como(r.lanza!)}${r.lanza!.choca ? " (reaccion y «choque»)" : ""}${r.lanza!.id === "TAIJ001R" ? " (reaccion y «choque»: si le alcanza y es un jutsu a distancia, lo cancela)" : ""}` : COMO[r.defensa] + (r.mejoras?.length ? `, con mejoras ${r.mejoras.map((m) => m.indice).join(" y ")} (${r.mejoras.map((m) => m.nombre).join(", ")})` : "") + (r.especialidad ? (r.especialidad === ID_KAWARIMI ? `, con Kawarimi No Jutsu (${r.especialidad}), que lanza antes` : `, con Uchi Mawashi (${r.especialidad}), que lanza tras activar el Bloqueo`) : "") + (r.hacia ? ` hacia ${punto(r.hacia)}` : "");
    return [`Contra ${x.tecnica.nombre} (${x.tecnica.id}) de ${x.atacante}: ${que}.`];
  });
  const suyos = (c.movimientos ?? []).filter((m) => m.quien === c.participantes.find((x) => x.esPJ)?.nombre).map((m) => m.segundo);
  const nombrePJ = c.participantes.find((x) => x.esPJ)?.nombre;
  for (const quien of new Set((plan.pasos ?? []).map((x) => x.clon ?? nombrePJ))) lineas.push(`${quien === nombrePJ ? "Se mueve" : `${quien} se mueve`}: ${plan.pasos!.filter((x) => (x.clon ?? nombrePJ) === quien).map((x) => `en el segundo ${x.segundo}, a ${punto(x.hacia)}`).join("; ")}. Va a la vez que actúa y lo mueve el motor: no uses mover.`);
  if (plan.mover && porSegundos(c)) lineas.push(`Se mueve a ${punto(plan.mover)}${suyos.length ? ` en ${suyos.length > 1 ? `los segundos ${suyos.join(", ")}` : `el segundo ${suyos[0]}`}` : ""}, a la vez que actúa: lo mueve el motor, no uses mover.`);
  else if (plan.mover) lineas.push(`Se mueve a ${punto(plan.mover)} ${plan.cuando === "despues" ? "al final del turno" : "después de reaccionar y antes de actuar"}.`);
  const pj = c.participantes.find((x) => x.esPJ);
  // Lo que ya lanzó el motor al enviar el jugador su mensaje no se repite (turno-pj.ts).
  plan.acciones?.filter((t) => t !== choque && !(plan.jugado && t.lanzada)).forEach((t, i) => lineas.push(`Acción ${i + 1}: ${/^(CLAVADA|CONCENTRARSE|OCULTARSE|TOQUE|REMEDIO|OLFATEAR|LIBERARSE)/.test(t.id) ? "" : "lanza "}${como(t)}${t.segundo ? `, en el segundo ${t.segundo} (espera: «segundo» ${t.segundo})` : ""}${pj && refuerzaCon(pj, t.id) ? " (con reaccion: refuerza el choque en el que está)" : ""}.`));
  // Lo que va detrás del Golpe Rápido, ya lanzado, depende de cómo se resuelva (maniobras.ts).
  for (const x of plan.jugado ? (plan.acciones ?? []).filter((t) => t.lanzada).flatMap((t) => t.con ?? []) : []) {
    if (x.veces) lineas.push(`Tras resolver su Golpe Rápido, si no han entablado, encadena ${x.veces} más con Rensoku Dageki: usar_tecnica TAIJ001R con ["${x.id}"] y las mismas mejoras, resolviendo cada uno.`);
    else if (x.id === "TAIJ202E") lineas.push(`Si su Golpe Rápido da en el entablado, detrás va Ichi-Ni: usar_tecnica TAIJ002R con ["${x.id}"]${conMejoras({ mejoras: x.mejoras })}.`);
  }
  return lineas;
}

/**
 * Mueve al PJ a donde eligió si ya toca: tras reaccionar al último ataque o, con cierre, al
 * cerrar el turno. Devuelve la frase, o null si no había nada que hacer.
 */
export function seguirPlan(c: Combate, opciones: { cierre?: boolean } = {}, rng?: Aleatorio): string | null {
  const plan = c.planPJ;
  const p = c.participantes.find((x) => x.esPJ);
  const sale = salirDeConcentracion(c);
  if (sale) c.movidoPJ = [...(c.movidoPJ ?? []), sale];
  // Con los segundos, su movimiento ya va en ellos (segundos.ts).
  if (porSegundos(c) || !plan?.mover || !p?.pos || estaInconsciente(p)) return null;
  if (!opciones.cierre && (plan.cuando === "despues" || ataquesContraPJ(c).length || (p.shunpo === undefined && lanzaShunpo(plan)))) return null;
  const hasta = plan.mover;
  delete plan.mover;
  const seg = segundosHasta(c, p, p.pos, hasta);
  if (!seg) return null;
  const r = seg > movimientosLibres(p) ? { motivo: "ya no le queda movimiento para llegar." } : mover(c, p.nombre, { punto: hasta, segundos: seg }, rng);
  const frase = "resumen" in r ? r.resumen : `${p.nombre} no llega a moverse a ${punto(hasta)}: ${r.motivo}`;
  c.movidoPJ = [...(c.movidoPJ ?? []), frase];
  return frase;
}

/**
 * Tras una defensa que ha valido: gasta 1 de movimiento (y al bloquear, la acción de ese segundo), una sola vez por ataque aunque traiga
 * varios golpes. Si se sabe hacia dónde esquiva (el jugador, en las ventanas; un NPC, `hacia`), ese segundo lo lleva allí.
 */
export function gastarDefensa(c: Combate, p: Participante, defensa: DefensaActiva, ataque: Pendiente | undefined, t: TecnicaLanzada | null | undefined, quien: Participante = p, hacia?: Punto, rng?: Aleatorio): string | null {
  const a = defensa !== "esquiva" ? undefined : (p.esPJ ? c.planPJ?.reacciones.find((r) => r.ataque === ataque?.id && r.hacia)?.hacia : undefined) ?? (hacia && (!p.esPJ || ataque?.imita !== undefined) ? sitio(c, hacia) : undefined);
  if (a && p.pos && segundosHasta(c, p, p.pos, a) === 1) {
    const r = esquivarConLosSuyos(c, p, () => mover(c, p.nombre, { punto: a, segundos: 1 }, rng));
    if ("resumen" in r) return r.resumen;
  }
  // El Kawarimi también se hace en el aire, sin nada en lo que apoyarse.
  if (defensa === "esquiva" && p.kawarimi && p.enCaida) return null;
  if (defensa === "esquiva" && esquivaEnElSitio(p, t)) return [`${p.nombre} esquiva sin moverse del sitio (Kawamawari).`, esquivarEnElSitioConLosSuyos(c, p)].filter(Boolean).join(" ");
  if (defensa === "bloqueo") {
    gastarAlBloquear(quien, ataque?.segundo);
    p.bloqueados = (p.bloqueados ?? 0) + 1;
  }
  p.defendidos = (p.defendidos ?? 0) + 1;
  return null;
}

/** Algo que declara el jugador y lo que gasta. `moverse`: cuenta para el tope de quien está inmovilizado unos segundos. */
export interface GastoDeclarado {
  clave: string;
  acciones: number;
  movimiento: number;
  moverse?: boolean;
}

/**
 * Lo que se queda fuera si no llegan las acciones o el movimiento (Ivan, 22-12-2026): lo último que
 * ha escrito de lo que gasta lo que falta. `declarado` va en el orden en que lo escribe.
 */
export function loQueNoLlega(declarado: GastoDeclarado[], libres: { acciones: number; movimiento: number; paraMoverse?: number }): string[] {
  const quedan = [...declarado];
  const fuera: string[] = [];
  const gastos: [(x: GastoDeclarado) => number, number][] = [
    [(x) => x.acciones, libres.acciones],
    [(x) => x.movimiento, libres.movimiento],
    [(x) => (x.moverse ? x.movimiento : 0), libres.paraMoverse ?? Infinity],
  ];
  for (const [gasto, tope] of gastos) {
    while (quedan.reduce((n, x) => n + gasto(x), 0) > tope) {
      const x = quedan.filter((y) => gasto(y) > 0).at(-1)!;
      quedan.splice(quedan.indexOf(x), 1);
      fuera.push(x.clave);
    }
  }
  return fuera;
}
