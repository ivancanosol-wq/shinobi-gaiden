/**
 * El turno se para en cada segundo (Ivan, 29-12-2026; normas 13.1).
 *
 * El jugador declara escribiendo y, si hay rivales que declaran después que él, declaran. Entonces el motor va segundo a
 * segundo: pregunta en el mapa lo que falta de ese segundo (hacia dónde apunta, a dónde se mueve, cómo se aparta), hace lo de
 * los dos bandos, lo resuelve y enseña cómo queda; el segundo siguiente se decide viendo eso. Lo que se lanza es lo que ya
 * se había declarado: en cada segundo solo se concreta.
 *
 * Decisiones de Claude: cada acción tiene su segundo desde que se declara, y defenderse con una técnica ocupa el segundo del
 * ataque; Choque va en otro que quede libre, mejor antes. La Postura Defensiva va en el orden en que la escribe (Ivan,
 * 1-1-2027). Un golpe cuerpo a cuerpo sin objetivo dicho va contra el rival más cercano. Deshacer el Tsūga pasa al segundo siguiente lo
 * que tenía declarado y no podía lanzar girando. Kage Shuriken sale en dos segundos seguidos, uno por lanzamiento; si en el
 * segundo se defiende gastando su acción, ese ya no sale.
 */
import { accionesLibres } from "./acciones.js";
import { estaInconsciente, fueraDelArea, radioDeArea } from "./ataque.js";
import { ID_CHOQUE } from "./choque.js";
import { esControl, sujeta } from "./cuerpo-ajeno.js";
import { ID_KAWARIMI, ID_POSTURA, type Combate, type Participante, type Pendiente } from "./base.js";
import { esIlusion } from "./ilusiones.js";
import { accionesDeLanza, enSuSegundo, type LanzaPlan, type ReaccionPlan } from "./plan.js";
import { distanciaEntre } from "./posiciones.js";
import { buscarParticipante, delBandoPJ } from "./preparar.js";
import { cortarAturdidos, loHecho, pasarAlSegundo, SEGUNDOS } from "./segundos.js";
import { cubre, enSuCamino, faltanEnCamino } from "./trayectoria.js";
import { dejarElTsuga, girosCortados, llegarConTsuga } from "./tsuga.js";

/** Una acción declarada del jugador, con los segundos que ocupa: sale en `cae`. */
export interface AccionDelPJ {
  lanza: LanzaPlan;
  desde: number;
  cae: number;
}
/** Lo que un NPC declara para un segundo: una herramienta del narrador con su entrada. */
export interface AccionDeNpc {
  segundo: number;
  herramienta: string;
  entrada: Record<string, unknown>;
  /** Contra quién, si es un golpe cuerpo a cuerpo. */
  objetivo?: string;
}
export interface PlanDeNpc {
  npc: string;
  acciones: AccionDeNpc[];
  /** Cómo se defiende en cada segundo, por orden de preferencia. */
  defensas: { segundo: number; defensa: string[] }[];
}
export interface TurnoEnCurso {
  /** Lo que escribió el jugador: va al narrador cuando acaba el turno. */
  texto: string;
  /** El último segundo ya jugado (0: ninguno). */
  segundo: number;
  reacciones: ReaccionPlan[];
  acciones: AccionDelPJ[];
  /** Lo de quienes declaran después que el jugador. Secreto: no sale en el panel. */
  rivales: PlanDeNpc[];
  /** Kage Shuriken: el segundo lanzamiento, que sale solo en el segundo siguiente al primero. */
  sombra?: { segundo: number; lanza: LanzaPlan };
  hecho: string[];
  fallos: string[];
  /** Lo que se ha visto en el último segundo, para la app. */
  sucesos?: string[];
  /** Por qué no sigue segundo a segundo: lo que quede lo cierra el narrador. */
  acabado?: string;
  /** Ha acabado porque el motor no podía resolver algo: el narrador sigue desde ahí. */
  atascado?: true;
}

const defiendeCon = (r: ReaccionPlan): boolean => r.defensa === "tecnica" && !!r.lanza && !r.lanza.clon && r.con === undefined && accionesDeLanza(r.lanza) > 0;

/** En qué segundo sale cada acción. Los que ocupan sus defensas quedan fuera. */
function repartir(c: Combate, p: Participante, reacciones: ReaccionPlan[], acciones: LanzaPlan[], gastadas = 0): { acciones: AccionDelPJ[]; gasto: number } {
  const cuando = (r: ReaccionPlan) => (c.pendientes ?? []).find((x) => x.id === r.ataque)?.segundo ?? 1;
  const usados = new Set(reacciones.filter((r) => defiendeCon(r) || (r.defensa === "bloqueo" && r.con === undefined)).map(cuando).filter((s) => s > gastadas));
  let gasto = usados.size;
  const sale: AccionDelPJ[] = [];
  const conQueChoca = reacciones.find((r) => r.lanza?.choca && r.con === undefined);
  const choque = conQueChoca && acciones.find((t) => t.id === ID_CHOQUE && !t.clon);
  if (choque) {
    const s = cuando(conQueChoca);
    const libres = Array.from({ length: SEGUNDOS }, (_, i) => i + 1).filter((x) => x > gastadas && !usados.has(x));
    usados.add(libres.find((x) => x < s) ?? libres[0] ?? s);
    gasto += 1;
    // Se lanza justo antes del ninjutsu con el que choca.
    sale.push({ lanza: choque, desde: s, cae: s });
  }
  const lista = acciones.filter((t) => t !== choque);
  const lugares = enSuSegundo(lista, [...usados], gastadas);
  lista.forEach((lanza, i) => {
    const { desde, segundo, gasta } = lugares[i]!;
    gasto += gasta;
    sale.push({ lanza, desde, cae: Math.min(SEGUNDOS, Math.max(1, lanza.id === "CONCENTRARSE" || lanza.sombra ? desde : segundo)) });
  });
  return { acciones: sale.sort((a, b) => a.cae - b.cae), gasto };
}

/** Guarda lo que ha declarado el jugador y reparte sus acciones en los segundos. A quién y hacia dónde se elige después. */
export function empezarEnCurso(c: Combate, datos: { texto: string; reacciones: ReaccionPlan[]; acciones: LanzaPlan[] }): { motivo: string } | { resumen: string } {
  const p = c.participantes.find((x) => x.esPJ);
  if (!p) return { motivo: "No estás en el combate." };
  if (estaInconsciente(p)) return { motivo: "Estás inconsciente." };
  if (!c.iniciativas || !c.mapa) return { motivo: "Este combate no va segundo a segundo." };
  if (c.enCurso) return { motivo: "Ya has declarado este turno." };
  const { acciones, gasto } = repartir(c, p, datos.reacciones, datos.acciones);
  if (gasto > accionesLibres(p)) return { motivo: `Eso gasta ${gasto} acciones y te quedan ${accionesLibres(p)}.` };
  const postura = acciones.find((a) => a.lanza.id === ID_POSTURA && !a.lanza.clon);
  const tarde = postura && datos.reacciones.find((r) => r.especialidad === ID_KAWARIMI && ((c.pendientes ?? []).find((x) => x.id === r.ataque)?.segundo ?? 1) < postura.cae);
  if (tarde) return { motivo: `El Kawarimi necesita la Postura Defensiva ya activa, y sale en el segundo ${postura.cae}: ponla antes.` };
  c.enCurso = { texto: datos.texto, segundo: 0, reacciones: datos.reacciones, acciones, rivales: [], hecho: [], fallos: [] };
  delete c.planPJ;
  return { resumen: acciones.map((a) => `${a.lanza.nombre}, en el segundo ${a.cae}`).join("; ") || "Sin acciones." };
}

/** Lo que el jugador tiene declarado para ese segundo. */
export function loDelSegundo(c: Combate, s: number): { acciones: AccionDelPJ[]; reacciones: ReaccionPlan[] } {
  const e = c.enCurso;
  const llega = (r: ReaccionPlan) => (c.pendientes ?? []).find((x) => x.id === r.ataque)?.segundo ?? 1;
  return { acciones: e?.acciones.filter((a) => a.cae === s) ?? [], reacciones: e?.reacciones.filter((r) => llega(r) === s) ?? [] };
}

/**
 * Lleva el combate al segundo siguiente: `avanzar` no pasa de él. Lo que el jugador no lanza porque deshace el Tsūga pasa al
 * siguiente. Devuelve lo que ha pasado al moverse todos.
 */
export function pasarAlSiguiente(c: Combate, aplaza: LanzaPlan[] = []): string[] {
  const e = c.enCurso!;
  e.segundo += 1;
  pasarAlSegundo(c, e.segundo);
  if (aplaza.length) {
    const p = c.participantes.find((x) => x.esPJ)!;
    const luego = e.acciones.filter((a) => a.cae > e.segundo).map((a) => a.lanza);
    const r = repartir(c, p, e.reacciones, [...aplaza, ...luego].map(({ segundo: _, ...t }) => t), e.segundo);
    const caben = r.acciones.filter((a) => a.desde + accionesDeLanza(a.lanza) - 1 <= SEGUNDOS);
    e.acciones = [...e.acciones.filter((a) => a.cae <= e.segundo && !aplaza.includes(a.lanza)), ...caben];
    for (const a of r.acciones) if (!caben.includes(a)) e.fallos.push(`${a.lanza.nombre}: al deshacer el Tsūga ya no le da tiempo este turno.`);
  }
  return loHecho(c);
}

/** Al acabar el segundo: el Tsūga llega al final de su línea y, si lo deshace, se acaba. */
export function acabarSegundo(c: Combate): string[] {
  const e = c.enCurso!;
  const s = e.segundo;
  const paran = girosCortados(c);
  for (const p of cortarAturdidos(c)) {
    const suyas = e.acciones.filter((a) => a.cae > s && (p.esPJ ? !a.lanza.clon : a.lanza.clon === p.nombre));
    e.acciones = e.acciones.filter((a) => !suyas.includes(a));
  }
  const frases = [...(c.pendientes ?? []).filter((x) => (x.segundo ?? 1) === s).flatMap((x) => llegarConTsuga(c, x)), ...dejarElTsuga(c, s + 1)];
  return [...loHecho(c), ...paran, ...frases];
}

const enPie = (p: Participante) => !!p.pos && !p.escapado && !estaInconsciente(p);
const deLosSuyos = (a: Participante, o: Participante) => o.invocador === a.nombre || a.invocador === o.nombre;

/** Contra quién hay que resolver ahora ese ataque; vacío, si ya no le queda nadie. */
export function contraQuienes(c: Combate, x: Pendiente): string[] {
  const a = buscarParticipante(c, x.atacante);
  const t = x.tecnica;
  if (!a || x.opcional || x.chocado || t.parado) return [];
  if (x.forcejeo) return [x.forcejeo.con];
  const faltan = faltanEnCamino(c, x);
  if (x.alcanza || faltan.length) return faltan;
  if (t.tiro) return x.resueltoContra.length ? [] : enSuCamino(c, x).map((p) => p.nombre);
  if (cubre(c, x)) return [];
  const rivales = c.participantes.filter((o) => o !== a && enPie(o) && delBandoPJ(c, o) !== delBandoPJ(c, a));
  const cerca = [...rivales].sort((m, n) => (a.pos ? distanciaEntre(a.pos, m.pos!) - distanciaEntre(a.pos, n.pos!) : 0)).map((o) => o.nombre);
  const blanco = t.blanco?.nombre ?? (x.contra && buscarParticipante(c, x.contra) ? x.contra : undefined);
  const alcanza = !!t.forma || radioDeArea(t) > 0;
  const mental = esIlusion(t) || esControl(t) || sujeta(t);
  // Un área con su sitio: todos los que están dentro, también los de su bando (13.11).
  if (alcanza && (x.resueltoContra.length || t.centroUsuario || t.centro)) {
    const posibles = mental ? rivales : c.participantes.filter((o) => o !== a && enPie(o) && !deLosSuyos(a, o));
    return posibles.filter((o) => !x.resueltoContra.includes(o.nombre) && !fueraDelArea(c, a, o, t, x.resueltoContra)).map((o) => o.nombre);
  }
  if (x.resueltoContra.length) return [];
  return blanco ? [blanco] : cerca.slice(0, 1);
}

/** El primer ataque de ese segundo que falta por resolver, y contra quién. */
export function siguientePendiente(c: Combate, salta: Pendiente[] = []): { x: Pendiente; contra: string } | null {
  const s = c.enCurso?.segundo ?? c.segundo ?? 1;
  for (const x of c.pendientes ?? []) {
    if ((x.segundo ?? 1) !== s || x.pasado || salta.includes(x)) continue;
    const a = buscarParticipante(c, x.atacante);
    if (!a || a.escapado || (estaInconsciente(a) && !x.sale)) continue;
    const contra = contraQuienes(c, x)[0];
    if (contra) return { x, contra };
  }
  return null;
}

/** Cómo ha dicho ese NPC que se defiende en ese segundo. */
export const enSuPreferencia = (c: Combate, nombre: string, s: number): string[] =>
  c.enCurso?.rivales.find((r) => r.npc === nombre)?.defensas.find((d) => d.segundo === s)?.defensa ?? [];
