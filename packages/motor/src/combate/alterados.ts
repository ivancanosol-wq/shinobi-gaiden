/**
 * Combate: estados que dejan sin actuar, sin ver, sin oír o sin hablar, y cuáles se anulan entre sí
 * (Ivan, 24-12-2026: «añade todo con sus interacciones, sus técnicas y sus iconos bien situados»).
 *
 * - Congelado: no se mueve ni actúa. Shimei No Banpan (ICHI303E): 2 turnos, o 1 si solo se sabe el apodo
 *   («4 segundos»). Los segundos sin moverse de un jutsu Hyōton (ballena, columnas) también son hielo.
 * - Dormido: no se mueve ni actúa. Senritsu: Morpheo (SHIJ302E).
 * - Sordo: no le afectan los genjutsus que entran por el oído (DE_OIDO), y se libra de los que sufría.
 * - En silencio: no usa las técnicas que necesitan la voz (DE_VOZ). Shinkan (ICHI002R), mientras se mantenga
 *   y con [MINT] igual o superior al de la víctima; Ake No Kiwa (CHIN302E), 2 turnos.
 * - Petrificado en espuma: Kame Suihou (INTO103E), 3 turnos; deshace lo que mantenía y no se puede romper.
 *
 * Se anulan: el fuego, la lava y el Shakuton descongelan; el hielo y el agua apagan a quien arde; perder Vida despierta; quien cae
 * inconsciente deja de tener miedo, decaimiento y confusión; quien vuela y queda congelado, dormido o de
 * piedra, cae. Los que dejan quieto no se suman: cada uno lleva su cuenta y solo se enseña el que manda.
 *
 * Decisiones de Claude: los turnos cuentan enteros desde el siguiente; Morpheo dura [MINTx1] turnos y
 * como poco los 2 de su texto; quien lo resiste pierde [MINTx1] de Destreza y de Control de Chakra.
 */
import { calcularFormula } from "../pasivas.js";
import { RESTA_CONFUSION, aplicarEfecto, estaInconsciente, quitarEfecto } from "./ataque.js";
import type { Combate, EfectoActivo, Participante, TecnicaLanzada } from "./base.js";
import { DECAIMIENTO, PANICO, PETRIFICADO } from "./cuerpo-ajeno.js";
import { dejarCaer, resolverCaidas } from "./huecos.js";
import { atributosEnCombate, normal, valorDe } from "./preparar.js";
import { marcas, quitarIlusion } from "./ilusiones.js";
import { limpiarSinCausa } from "./sangre.js";
import { esDeHielo } from "./suelo-hielo.js";
import { desactivarMantenida } from "./tecnicas.js";
import { UNOS_SEGUNDOS } from "./aldea.js";
import { enFuego, esDeAgua, esDeFuego } from "./vapor.js";
import { VOLANDO, bajoTierra, enVuelo } from "./vuelo.js";
import { enLava } from "./lava.js";
import { elementoLanzada } from "./resistencias.js";

export const CONGELADO = "Congelación";
export const DORMIDO = "Sueño";
export const SORDO = "Sordera";
export const SILENCIO = "Silencio";
export const ESPUMA = "Espuma endurecida";
const DESVELADO = "Desvelado";

export const MORPHEO = "SHIJ302E";
export const SHINKAN = "ICHI002R";
const HOSHASEN = "PAKU302E";
const HI_NO_ME = "PAKU301E";

const de = (p: Participante, nombre: string) => p.efectos.find((e) => e.nombre === nombre);
const turnosDe = (n: number) => `${n} turno${n === 1 ? "" : "s"}`;

// ---- Lo que dice la técnica ----

const NOMBRES: Record<string, string> = { congelacion: CONGELADO, sordera: SORDO, silencio: SILENCIO, espuma: ESPUMA };
/** «2 de Turnos de congelación» y «Silencio de 2 turnos»: el resto de este turno y esos enteros. */
export function alteradoDe(tipo: string, valor: number | null): { nombre: string; valor: number; turnos: number } | null {
  const m = /^turnos de (congelacion|sordera|silencio|espuma)$/.exec(tipo.trim());
  if (m && valor) return { nombre: NOMBRES[m[1]!]!, valor, turnos: valor + 1 };
  const calla = valor === null ? /^silencio de (\d+) turnos?$/.exec(tipo.trim()) : null;
  return calla ? { nombre: SILENCIO, valor: Number(calla[1]), turnos: Number(calla[1]) + 1 } : null;
}

export const esAlterado = (nombre: string): boolean => [CONGELADO, DORMIDO, SORDO, SILENCIO, ESPUMA].includes(nombre);

/** Otra vez el mismo no se suma: queda el que más dure. Lo que se mantiene dura lo que se mantenga. */
export function masLargo(p: Participante, e: EfectoActivo): boolean {
  const previo = p.efectos.find((x) => x.nombre === e.nombre && x.de === e.de);
  if (!previo) return true;
  if (previo.turnos === null || (e.turnos !== null && previo.turnos >= e.turnos)) return false;
  p.efectos = p.efectos.filter((x) => x !== previo);
  return true;
}

// ---- Lo que no deja hacer ----

/** Congelado, dormido o cubierto de espuma: ni moverse ni actuar. */
export function motivoAlterado(p: Participante): string | null {
  const e = de(p, ESPUMA) ?? de(p, CONGELADO) ?? de(p, DORMIDO);
  if (!e) return null;
  const queda = e.turnos === null ? "" : ` Le quedan ${turnosDe(e.turnos)}, contando este.`;
  if (e.nombre === ESPUMA) return `${p.nombre} está petrificado dentro de la espuma: no puede moverse, actuar ni mantener técnicas, y no se puede romper.${queda}`;
  if (e.nombre === CONGELADO) return `${p.nombre} está congelado: no puede moverse ni actuar. Un golpe de fuego, lava o Shakuton lo descongela.${queda}`;
  return `${p.nombre} está dormido: no puede moverse ni actuar. Cualquier daño lo despierta.${queda}`;
}

/** Sin mover ni un dedo: ni las alas. */
export const cuerpoParado = (p: Participante): boolean => !!motivoAlterado(p) || (de(p, PETRIFICADO)?.valor ?? 0) >= 2;

/** Genjutsus que entran por el oído. */
const DE_OIDO = ["SHIJ003R", "SHIJ301E", MORPHEO, "YIN201E", "KUMGEN", "INMO203E", "INGA303E", "SUZU101B", "SUZU003R", "SUZU302E", "NAGA001R", "SHII001R", "SHII101B", "SHII102E", "SHII103E"];
export const esDeOido = (id: string | undefined): boolean => !!id && DE_OIDO.includes(id);

/** Técnicas que necesitan la voz de quien las usa. */
const DE_VOZ = ["SUZU101B", "SUZU001R", "SUZU002R", "SUZU003R", "SUZU101E", "SUZU103E", "SUZU201E", "SUZU202E", "SUZU301E", "SUZU302E", "SUZU303E", "INAV303E", "INLO301E", "INMO203E", "INGT202E", "MIRO303E", "SPGA301E"];
export const necesitaVoz = (id: string): boolean => id.startsWith("ICHI") || DE_VOZ.includes(id);
export function motivoSinVoz(p: Participante, id: string): string | null {
  const e = necesitaVoz(id) ? de(p, SILENCIO) : undefined;
  return e ? `${p.nombre} no puede hablar (${e.tecnica ?? "Silencio"}) y esa técnica necesita la voz.` : null;
}

/** Por qué no le hace nada: sordo ante un genjutsu de oído, o con Hi No Me ante la luz de Hoshasen. */
export function motivoInmune(o: Participante, t: TecnicaLanzada | null | undefined): string | null {
  if (!t) return null;
  if (esDeOido(t.id) && de(o, SORDO)) return `${o.nombre} está sordo: ${t.nombre} entra por el oído y no le hace nada.`;
  return t.id === HOSHASEN && o.mantenidas.some((m) => m.id === HI_NO_ME) ? `${o.nombre} tiene Hi No Me activo: la luz de ${t.nombre} no lo ciega.` : null;
}

// ---- Shinkan y Morpheo (resistir_control) ----

const MINT = (p: Participante) => calcularFormula("MINTx1", atributosEnCombate(p)) ?? 0;

export function motivoVozOSueño(a: Participante, o: Participante, t: TecnicaLanzada): string | null {
  if (t.id === SHINKAN && MINT(a) < MINT(o)) return `${t.nombre} no calla a ${o.nombre}: su modificador de Inteligencia (${MINT(o)}) supera al de ${a.nombre} (${MINT(a)}).`;
  if (t.id !== MORPHEO) return null;
  if (de(o, DORMIDO)) return `${o.nombre} ya está dormido.`;
  const e = de(o, DESVELADO);
  return e ? `${o.nombre} se ha despertado hace poco: ${t.nombre} no puede volver a afectarle hasta que pasen 3 turnos completos.` : null;
}

/** Sin comparativa: Morpheo lo resiste quien tenga más de 35 de Inteligencia; Shinkan ya la ha comprobado. */
export function ganaSinComparar(o: Participante, t: TecnicaLanzada | null): "atacante" | "defensor" | null {
  if (t?.id === SHINKAN) return "atacante";
  return t?.id === MORPHEO ? (atributosEnCombate(o).INT > 35 ? "defensor" : "atacante") : null;
}

export function callar(a: Participante, o: Participante, t: TecnicaLanzada): string {
  o.efectos = o.efectos.filter((e) => !(e.nombre === SILENCIO && e.de === a.nombre));
  o.efectos.push({ nombre: SILENCIO, valor: 1, nivel: null, turnos: null, origen: t.id, tecnica: t.nombre, lanzador: a.nombre, de: a.nombre });
  return `${o.nombre} no puede pronunciar ni una palabra ni usar técnicas que necesiten la voz, mientras ${a.nombre} lo mantenga.`;
}
export function dormir(a: Participante, o: Participante, t: TecnicaLanzada): string {
  const turnos = Math.max(2, valorDe(t.efectos, /^de turnos de sueno$/));
  aplicarEfecto(o, { nombre: DORMIDO, valor: turnos, nivel: null, turnos: turnos + 1, origen: t.id, tecnica: t.nombre, lanzador: a.nombre });
  return `${o.nombre} se duerme: no puede moverse ni actuar este turno ni los ${turnos} siguientes. Cualquier daño lo despierta.`;
}
/** Resistió Morpheo: solo le queda el cansancio. */
export function cansar(a: Participante, o: Participante, t: TecnicaLanzada | null): string | null {
  if (t?.id !== MORPHEO) return null;
  const valor = MINT(a);
  if (valor <= 0) return null;
  for (const nombre of ["Reducción de Destreza", "Reducción de Control de Chakra"]) aplicarEfecto(o, { nombre, valor, nivel: null, turnos: 2, origen: t.id, tecnica: t.nombre });
  return `${o.nombre} aguanta despierto, pero cansado: −${valor} de Destreza y de Control de Chakra hasta el final del turno siguiente.`;
}

// ---- Lo que se anula ----

/** Tras perder Vida (perderVida): se despierta. */
export function despertar(p: Participante): void {
  if (!de(p, DORMIDO)) return;
  p.efectos = p.efectos.filter((e) => e.nombre !== DORMIDO);
  desvelar(p, 4);
  p.desperto = true;
}
/** «Hasta pasados 3 turnos completos»: con 4, lo que queda de este no cuenta. */
export function desvelar(p: Participante, turnos: number): void {
  p.efectos = [...p.efectos.filter((e) => e.nombre !== DESVELADO), { nombre: DESVELADO, valor: 1, nivel: null, turnos, origen: MORPHEO, tecnica: "Senritsu: Morpheo" }];
}

const deHielo = (e: EfectoActivo) => e.nombre === CONGELADO || (e.nombre === UNOS_SEGUNDOS && !!e.hielo);
export const heladoUnosSegundos = (p: Participante): boolean => !!p.segundosPerdidos && !!p.segundosDeHielo;

/** También la lava (Yōton) y el Shakuton descongelan, sin ser fuego para lo demás (Ivan, 24-12-2026). */
const calorDe = (t: TecnicaLanzada): string | null => {
  const e = elementoLanzada(t);
  return esDeFuego(t) ? "El fuego" : /genjutsu/.test(normal(t.naturaleza)) ? null : /\byoton/.test(e) ? "La lava" : e.includes("shakuton") ? "El calor del Shakuton" : null;
};

export function descongelar(p: Participante, calor = "El fuego"): string | null {
  if (!p.efectos.some(deHielo) && !heladoUnosSegundos(p)) return null;
  p.efectos = p.efectos.filter((e) => !deHielo(e));
  if (heladoUnosSegundos(p)) delete p.segundosPerdidos;
  delete p.segundosDeHielo;
  return `${calor} descongela a ${p.nombre}.`;
}
function apagar(p: Participante): string | null {
  if (!p.efectos.some((e) => e.arde)) return null;
  p.efectos = p.efectos.filter((e) => !e.arde);
  return `${p.nombre} deja de arder.`;
}

/** Un golpe que le llega, antes de ponerle sus efectos: el fuego y el hielo no pueden estar juntos. */
export function alTocarle(p: Participante, efectos: EfectoActivo[], t: TecnicaLanzada): string | null {
  const [fuego, hielo] = [esDeFuego(t), esDeHielo(t)];
  for (const e of efectos) {
    if (fuego && e.nombre === "Daño por Turno" && !e.veneno) e.arde = true;
    if (hielo && e.nombre === UNOS_SEGUNDOS) e.hielo = true;
  }
  const calor = calorDe(t);
  return calor ? descongelar(p, calor) : hielo || esDeAgua(t) ? apagar(p) : null;
}

/** Lo que restaban al Sigilo unas Confusiones que ya se han quitado, sin pasar de lo que dejan los demás efectos. */
export function devolverSigilo(p: Participante, quitados: EfectoActivo[]): void {
  const otras = p.efectos.reduce((s, e) => s + (e.nombre === "Reducción de Sigilo" || e.nombre === "Mareo" ? e.valor : 0), 0);
  const tope = Math.max(p.cuerpoActual.sigilo, p.cuerpo.sigilo - otras);
  for (const e of quitados) if (e.nombre === "Confusión" && e.nivel) p.cuerpoActual.sigilo = Math.min(tope, p.cuerpoActual.sigilo + RESTA_CONFUSION[e.nivel]);
}

/** Quien cae inconsciente no tiene miedo ni confusión; su Sigilo vuelve. */
function sinMente(p: Participante): string | null {
  // Si ha caído por quedarse sin Sigilo, quitarle la Confusión lo levantaría.
  const fuera = p.efectos.filter((e) => e.nombre === PANICO || e.nombre === DECAIMIENTO || (e.nombre === "Confusión" && p.cuerpoActual.sigilo > 0));
  if (!fuera.length) return null;
  p.efectos = p.efectos.filter((e) => !fuera.includes(e));
  devolverSigilo(p, fuera);
  limpiarSinCausa(p);
  return `Inconsciente, ${p.nombre} deja de sufrir ${[...new Set(fuera.map((e) => e.nombre))].join(" y ")}.`;
}

/** Tras un golpe, un control o al cerrar el turno: lo que un estado nuevo le quita. Repetirlo no cambia nada. */
export function trasAlterar(c: Combate, p: Participante): string[] {
  const avisos: (string | null)[] = [];
  if (p.desperto) {
    delete p.desperto;
    avisos.push(`El daño despierta a ${p.nombre}.`);
  }
  if (de(p, SORDO)) {
    const oia = p.efectos.filter((e) => esDeOido(e.origen) && ![DORMIDO, DESVELADO].includes(e.nombre));
    const ilusiones = marcas(p).filter((m) => oia.includes(m));
    for (const m of ilusiones) quitarIlusion(p, m);
    for (const e of oia) if (p.efectos.includes(e)) quitarEfecto(p, e);
    p.efectos = p.efectos.filter((e) => !oia.includes(e));
    limpiarSinCausa(p);
    if (oia.length) avisos.push(`Sordo, ${p.nombre} se libra de ${[...new Set(oia.map((e) => e.tecnica ?? e.nombre))].join(", ")}.`);
  }
  const [mudo, espuma] = [de(p, SILENCIO), de(p, ESPUMA)];
  const caen = p.mantenidas.filter((m) => espuma || (mudo && necesitaVoz(m.id)));
  for (const m of caen) desactivarMantenida(p, m.id);
  if (caen.length) avisos.push(`${p.nombre} no puede seguir manteniendo ${caen.map((m) => m.nombre).join(", ")}.`);
  if (estaInconsciente(p)) avisos.push(sinMente(p));
  const volaba = !!p.invocacion?.vuela || !!de(p, VOLANDO);
  if (volaba && cuerpoParado(p) && p.pos && (p.pos.z ?? 0) > 0 && !p.cayendo && !p.escapado) {
    dejarCaer(c, [p]);
    avisos.push(...resolverCaidas(c));
  }
  return avisos.filter((x): x is string => !!x);
}

/** Al empezar a cerrar el turno, antes de cobrar el Daño por Turno: las llamas y el agua donde está. */
export function elementosDondeEsta(c: Combate): string[] {
  return c.participantes.flatMap((p) => {
    if (p.escapado) return [];
    const a = p.sumergido ? apagar(p) : !p.pos || !c.mapa || bajoTierra(p) ? null : enFuego(c, p.pos) ? descongelar(p) : enLava(c, p.pos) && !enVuelo(p) ? descongelar(p, "La lava") : null;
    return a ? [a] : [];
  });
}
