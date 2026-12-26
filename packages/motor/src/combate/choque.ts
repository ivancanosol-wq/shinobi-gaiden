/**
 * Choque (DEFE003R; normas 13.7; Ivan, 25-12-2026): es una técnica en sí, no lo que pasa cuando dos
 * jutsus se encuentran.
 *
 * - Se lanza antes que un ninjutsu, con su propia acción y su Chakra, y el siguiente ninjutsu de ese
 *   turno sale preparado para chocar (`Participante.choque` → `TecnicaLanzada.choque`), tanto si
 *   responde a otro como si se adelanta. Sus mejoras de Daño solo cuentan al chocar.
 * - Dos ninjutsus chocan si uno de los dos va con Choque; si no, cada uno sigue hacia quien iba.
 * - Contra Taijutsu o armas hace falta Kōgeki Sakidori (DEFE301E): al instante y sin esas mejoras.
 * - No son un Choque: las defensas con Resistencia, arma contra arma, el Golpe Rápido que cancela un
 *   jutsu, una Chakura Tō o un arma creada, y las técnicas cuyo texto dice que chocan (`chocaSolo`).
 * - Forcejeo (`Pendiente.forcejeo`): quien va perdiendo puede volver a lanzar su jutsu con mejoras,
 *   pagándolo entero, y entonces le toca al otro. Acaba cuando quien pierde no refuerza.
 *
 * Decisiones de Claude: reforzar gasta 1 acción (y otra si antes vuelve a lanzar Choque), sin
 * esperar al cooldown, y suma el Daño de las mejoras, no el del jutsu otra vez; mientras dura,
 * ninguno de los dos se mueve; un empate acaba al momento; el PJ contesta en su mensaje siguiente.
 */
import { resolverAtaque, type Defensa, type ResultadoAtaque } from "./ataque.js";
import { accionesLibres } from "./acciones.js";
import type { Combate, Participante, Pendiente, TecnicaLanzada } from "./base.js";
import { esPalma } from "./gigante.js";
import { golpeaAgrandado } from "./gordura.js";
import { TSUGA } from "./ninken.js";
import { dañoDe, resistenciaDe } from "./medidores.js";
import { buscarParticipante, delBandoPJ, motivoNoActua, normal } from "./preparar.js";
import { motivoNoLoVeVenir, noLoVeVenir } from "./comparativas.js";
import { esIlusion } from "./ilusiones.js";
import { interrumpe, sePrepara } from "./interrumpir.js";
import { esElemental, modoArmaDe } from "./resistencias.js";
import { chakraDisponible } from "./senjutsu.js";
import { esRodar } from "./nikudan.js";

export const ID_CHOQUE = "DEFE003R";
export const ID_SAKIDORI = "DEFE301E";

/** Un ninjutsu con el que se puede chocar: ni golpes, ni armas, ni genjutsu. */
export const chocaComoNinjutsu = (t: Pick<TecnicaLanzada, "id" | "naturaleza" | "elemento" | "arma" | "proyectil">): boolean =>
  !modoArmaDe(t) && (esElemental(t) || (!/^(TAIJ|BUKI|DEFE|GOLPE:|ABRAZO:)/.test(t.id) && !/\btaijutsu|bukijutsu|genjutsu/.test(normal(t.naturaleza))));

/** Un ninjutsu que hace daño y no es una defensa: con él hay que lanzar Choque para interceptar a otro. */
export const pideChoque = (t: TecnicaLanzada): boolean => dañoDe(t) > 0 && resistenciaDe(t) <= 0 && chocaComoNinjutsu(t);

/** Lo que le pasa a un ninjutsu suyo contra ese ataque, para las ventanas (plan.ts): si le hace falta Choque y si aun así no puede. */
export function choqueContra(p: Participante, t: TecnicaLanzada): { conChoque?: true; noChoca?: string } {
  if (esIlusion(t)) return { noChoca: `${t.nombre} es una ilusión: no choca, se resiste.` };
  if (t.id === TSUGA || t.taladro) return { conChoque: true };
  if (!chocaComoNinjutsu(t) && !p.especialidades?.includes(ID_SAKIDORI)) return { noChoca: `${t.nombre} no es un ninjutsu: para chocar con él hace falta Kōgeki Sakidori.` };
  return t.choque || p.choque ? { conChoque: true } : {};
}
/** Para defenderse con ella hay que lanzar antes Choque. */
export const necesitaChoque = (p: Participante, t: TecnicaLanzada): boolean => pideChoque(t) && !interrumpe(t) && !chocaSolo(p, t, { id: "KATO001R", nombre: "", naturaleza: "Katon", nivel: 1, efectos: [] });

/** Las que chocan sin lanzar Choque porque lo dice su texto. */
function chocaSolo(p: Participante, t: TecnicaLanzada, contra: TecnicaLanzada): boolean {
  // Chō Harite: «puede chocar contra Ninjutsus y Taijutsus». Raijinga: «ataques básicos que chocan contra jutsus».
  // Tsūga: golpea «arma, Ninjutsu o Taijutsu que toque su trayectoria».
  if (t.id === TSUGA || esRodar(p, t) || esPalma(p, t) || t.id === "JIKI203E" || t.id.startsWith("SER:")) return true;
  // Una invocación o un Ninken mediano: «Golpe Fuerte y Choque». Un jefe, también.
  if (t.id.startsWith("GOLPE:")) return p.invocacion?.tamano !== "pequeño" && p.invocacion?.tamano !== "grande";
  // Amanoyumi: Midori, la flecha que «incrementa su daño frente a choques».
  if (t.id === "YOIC102E") return chocaComoNinjutsu(contra);
  // Dai Kaiten con Kongou, contra armas.
  if (t.choqueArmas && modoArmaDe(contra)) return true;
  // Bubun Baika («con la masa del cuerpo») y Jūkenpō Ichigekishin («con puro Taijutsu»), contra ninjutsus.
  const golpe = /\btaijutsu/.test(normal(t.naturaleza)) || t.id.startsWith("TAIJ");
  return chocaComoNinjutsu(contra) && ((golpe && (!!p.especialidades?.includes("HYUG301E") || golpeaAgrandado(p))) || t.id === "AKIM001R");
}

/** Por qué `suya` no choca con `t`, o null. */
export function motivoNoChocan(atq: Participante, t: TecnicaLanzada, obj: Participante, suya: TecnicaLanzada): string | null {
  if (dañoDe(suya) <= 0 || resistenciaDe(suya) > 0 || t.id === TSUGA || !!t.taladro || chocaSolo(obj, suya, t)) return null;
  // Parar con un arma tiene sus reglas (BUKI101B, normas 15.1 y 15.4).
  if (modoArmaDe(suya)) return null;
  const [a, b] = [chocaComoNinjutsu(t), chocaComoNinjutsu(suya)];
  if (a && b) return t.choque || suya.choque ? null : `${suya.nombre} y ${t.nombre} no chocan: nadie ha lanzado antes Choque (${ID_CHOQUE}; normas 13.7).`;
  if (!a && !b) return `${suya.nombre} no choca con ${t.nombre}: un Choque es cosa de ninjutsus (normas 13.7). Golpe contra golpe, con Entablar Taijutsu (13.5).`;
  const [quien, nin, otro] = b ? [obj, suya, t] : [atq, t, suya];
  if (!nin.choque) return `${suya.nombre} no choca con ${t.nombre}: contra Taijutsu o armas hacen falta Choque (${ID_CHOQUE}) y Kōgeki Sakidori (normas 13.7).`;
  return quien.especialidades?.includes(ID_SAKIDORI) ? null : `${suya.nombre} no choca con ${t.nombre}: contra Taijutsu o armas hace falta Kōgeki Sakidori, y ${quien.nombre} no la tiene (${otro.nombre} no es un ninjutsu; normas 13.7).`;
}

/** Al lanzarla como reacción, antes de pagarla: por qué no puede chocar con nada de lo que le viene, o null. */
export function motivoReaccion(c: Combate, p: Participante, t: TecnicaLanzada): string | null {
  const contra = (c.pendientes ?? []).filter((x) => {
    const a = buscarParticipante(c, x.atacante);
    return a && a !== p && !x.forcejeo && !x.pasado && !x.resueltoContra.includes(p.nombre) && delBandoPJ(c, a) !== delBandoPJ(c, p);
  });
  if ((t.id === ID_CHOQUE || dañoDe(t) > 0) && contra.length && contra.every((x) => noLoVeVenir(p, x))) return motivoNoLoVeVenir(p, contra[0]!);
  if (t.id === ID_CHOQUE || t.id === "TAIJ001R" || interrumpe(t) || dañoDe(t) <= 0) return null;
  const con: TecnicaLanzada = p.choque && chocaComoNinjutsu(t) ? { ...t, choque: { daño: p.choque.daño } } : t;
  const vienen = (c.pendientes ?? []).flatMap((x) => {
    const a = buscarParticipante(c, x.atacante);
    return a && a !== p && !x.forcejeo && !x.resueltoContra.includes(p.nombre) && delBandoPJ(c, a) !== delBandoPJ(c, p) ? [sePrepara(x.tecnica) && !chocaComoNinjutsu(t) ? null : motivoNoChocan(a, x.tecnica, p, con)] : [];
  });
  return vienen.length && vienen.every(Boolean) ? vienen[0]! : null;
}

/** Al lanzar Choque: el siguiente ninjutsu sale preparado. */
export function prepararChoque(p: Participante, t: TecnicaLanzada): string[] {
  const daño = dañoDe(t);
  p.choque = { daño };
  p.ultima = t;
  p.cooldowns[t.id] = 2;
  return [`Choque: el siguiente ninjutsu que lance ${p.nombre} este turno sale preparado para chocar${daño ? `, con ${daño} de Daño más si choca` : ""}`];
}

/** El ninjutsu que se lanza después lo lleva puesto. */
export function llevarChoque(p: Participante, t: TecnicaLanzada): string[] {
  if (!p.choque || !pideChoque(t)) return [];
  t.choque = p.choque;
  delete p.choque;
  return [`${t.nombre} va con Choque: si se cruza con otro ninjutsu, chocan`];
}

/** Daño que añaden las mejoras de Choque: solo entre dos ninjutsus (Kōgeki Sakidori no las lleva). */
export const dañoDeChoque = (t: TecnicaLanzada, contra: TecnicaLanzada): number => (t.choque && chocaComoNinjutsu(t) && chocaComoNinjutsu(contra) ? t.choque.daño : 0);

// ---------------------------------------------------------------------------
// Forcejeo: el choque que sigue mientras quien pierde refuerce
// ---------------------------------------------------------------------------

const dosDe = (c: Combate, x: Pendiente): [Participante, Participante] | null => {
  const [a, o] = [buscarParticipante(c, x.atacante), x.forcejeo ? buscarParticipante(c, x.forcejeo.con) : null];
  return a && o ? [a, o] : null;
};
const forcejeoDe = (c: Combate, p: Participante): Pendiente | undefined => (c.pendientes ?? []).find((x) => x.forcejeo && (x.atacante === p.nombre || x.forcejeo.con === p.nombre));

/** Quiénes están en uno y quién puede reforzar su jutsu ahora. */
export function marcarForcejeos(c: Combate): void {
  for (const p of c.participantes) delete p.forcejea;
  for (const x of c.pendientes ?? []) {
    const dos = dosDe(c, x);
    if (!dos) continue;
    for (const p of dos) p.forcejea = p.nombre === x.forcejeo!.pierde ? { refuerza: (p === dos[0] ? x.tecnica : x.forcejeo!.suya).id } : {};
  }
}

/** Está perdiendo un choque y esa técnica es con la que lo refuerza (o Choque, para sumar sus mejoras). */
export const refuerzaCon = (p: Participante, id: string): boolean => !!p.forcejea?.refuerza && (id === p.forcejea.refuerza || id === ID_CHOQUE);

/** Le toca al jugador decidir y aún no ha contestado: se queda para su mensaje siguiente. */
export function esperaRefuerzoDelPJ(c: Combate, x: Pendiente, respuesta?: string): boolean {
  const f = x.forcejeo;
  return !!f && !!respuesta && f.respuesta === respuesta && !f.sinRefuerzo?.includes(f.pierde) && !!buscarParticipante(c, f.pierde)?.esPJ;
}

/** Cómo acabaría ahora, con todo lo que cuenta en un choque: se resuelve en una copia del combate. */
function probar(c: Combate, x: Pendiente, respuesta?: string): { a: number; d: number } | null {
  const copia = structuredClone(c);
  const y = copia.pendientes![c.pendientes!.indexOf(x)]!;
  const o = buscarParticipante(copia, y.forcejeo!.con)!;
  o.reaccion = o.ultima = y.forcejeo!.suya;
  delete y.forcejeo;
  y.forcejeado = true;
  marcarForcejeos(copia);
  const r = resolverAtaque(copia, y.atacante, o.nombre, "choque", { tecnica: y.tecnica.id, ...(respuesta ? { respuesta } : {}) });
  return "motivo" in r ? null : (r.fuerzas ?? null);
}

function medir(c: Combate, x: Pendiente, van: { a: number; d: number }): string {
  const [a, o] = dosDe(c, x)!;
  const f = x.forcejeo!;
  // Igualados, le sigue tocando al mismo.
  if (van.a !== van.d) f.pierde = van.a < van.d ? a.nombre : o.nombre;
  f.diferencia = Math.abs(van.a - van.d);
  marcarForcejeos(c);
  return `${x.tecnica.nombre} de ${a.nombre} (${van.a}) contra ${f.suya.nombre} de ${o.nombre} (${van.d})`;
}

const comoSigue = (c: Combate, x: Pendiente): string => {
  const f = x.forcejeo!;
  const p = buscarParticipante(c, f.pierde)!;
  const id = p.forcejea?.refuerza;
  const acabar = `resolver_ataque otra vez (atacante ${x.atacante}, objetivo ${f.con}, tecnica ${x.tecnica.id}, «choque»)`;
  return f.diferencia === 0
    ? `Están igualados: si nadie refuerza, se anulan: ${acabar}.`
    : p.esPJ && !f.sinRefuerzo?.includes(p.nombre)
      ? `${p.nombre} va perdiendo por ${f.diferencia}. Cuéntale al jugador cómo va el pulso y termina ahí: en su mensaje siguiente puede reforzarlo (usar_tecnica ${id} otra vez, con mejoras); si no lo hace, ${acabar}.`
      : `${p.nombre} va perdiendo por ${f.diferencia}${p.esPJ ? " y no tiene mejoras con las que reforzarlo" : `: si quiere y puede, refuerza (tecnica_npc ${id} otra vez, con mejoras y reaccion)`}; para acabarlo, ${acabar}.`;
};

/** Si el choque se queda en un pulso porque quien pierde puede reforzar. null: se resuelve al momento. */
export function abrirForcejeo(c: Combate, a: Participante, o: Participante, x: Pendiente, opciones: { respuesta?: string; sinRefuerzo?: string[] }): ResultadoAtaque | null {
  const [t, suya] = [x.tecnica, o.reaccion ?? o.ultima];
  if (!suya || suya === t || x.forcejeado || x.resueltoContra.length || (!t.choque && !suya.choque) || !pideChoque(t) || !pideChoque(suya)) return null;
  // Lo que va por partes, se mantiene o sigue solo se resuelve al momento.
  const simple = (p: Participante, y: TecnicaLanzada) => (y.golpes ?? 1) <= 1 && !y.tiro?.cono && !y.ola && !y.dragon && !y.manada && !y.bandada && !p.mantenidas.some((m) => m.id === y.id);
  if (!simple(a, t) || !simple(o, suya)) return null;
  x.forcejeo = { con: o.nombre, suya, pierde: o.nombre, diferencia: 0, ...(opciones.respuesta ? { respuesta: opciones.respuesta } : {}), ...(opciones.sinRefuerzo?.length ? { sinRefuerzo: opciones.sinRefuerzo } : {}) };
  // Si no se puede resolver aún, no llegan a tocarse o empatan, sigue el camino de siempre.
  const van = probar(c, x, opciones.respuesta);
  const pierde = van && van.a < van.d ? a : o;
  const conQue = pierde === a ? t : suya;
  // El PJ contesta en su mensaje siguiente, con las acciones del turno nuevo.
  const puede = !pierde.invocador && !motivoNoActua(pierde) && chakraDisponible(pierde) >= (conQue.coste ?? 0) && (pierde.esPJ || accionesLibres(pierde) > 0);
  if (!van || van.a === van.d || !puede || opciones.sinRefuerzo?.includes(pierde.nombre)) {
    delete x.forcejeo;
    return null;
  }
  const como = medir(c, x, van);
  return { resumen: `Los dos jutsus chocan y empujan: ${como}. ${comoSigue(c, x)}`, daño: 0, receptor: null, efectos: [] };
}

/** Refuerza su jutsu en el pulso: suma el Daño de las mejoras con las que lo vuelve a pagar y las de Choque, si lo ha lanzado antes. */
export function reforzarChoque(c: Combate, p: Participante, t: TecnicaLanzada): string[] {
  const x = forcejeoDe(c, p)!;
  const suya = x.atacante === p.nombre ? x.tecnica : x.forcejeo!.suya;
  const mas = (t.mejoraDaño ?? 0) + (p.choque?.daño ?? 0);
  delete p.choque;
  suya.choque = { daño: (suya.choque?.daño ?? 0) + mas };
  t.refuerzo = true;
  p.ultima = t;
  p.cooldowns[t.id] = 2;
  const como = medir(c, x, probar(c, x) ?? { a: 0, d: 0 });
  return [`${p.nombre} refuerza ${t.nombre} con ${mas} de Daño: ${como}. ${comoSigue(c, x)}`];
}

/** En qué respuesta ha reforzado: si sigue perdiendo el PJ, contesta en la siguiente. */
export function anotarRefuerzo(c: Combate, p: Participante, respuesta?: string): void {
  const f = forcejeoDe(c, p)?.forcejeo;
  if (f && respuesta) f.respuesta = respuesta;
}

/** Antes de pagar el refuerzo: por qué no serviría, o null. */
export const motivoRefuerzo = (p: Participante, id: string, mejora: number): string | null =>
  id !== ID_CHOQUE && refuerzaCon(p, id) && mejora + (p.choque?.daño ?? 0) <= 0 ? `Reforzar un choque es volver a pagar el jutsu con mejoras de Daño, suyas o de Choque (normas 13.7): di cuáles. Si ${p.nombre} no lo refuerza, resolver_ataque con «choque».` : null;

/** Se acaba el pulso: `resolver` lo enfrenta como un choque normal. */
export function acabarForcejeo<T extends object>(c: Combate, x: Pendiente, o: Participante, defensa: Defensa, respuesta: string | undefined, resolver: () => T | { motivo: string }): T | { motivo: string } {
  const f = x.forcejeo!;
  if (o.nombre !== f.con) return { motivo: `${x.tecnica.nombre} está chocando con ${f.suya.nombre} de ${f.con}: acaba antes ese choque (objetivo ${f.con}).` };
  if (defensa !== "choque" && defensa !== "ninguna") return { motivo: `${x.tecnica.nombre} y ${f.suya.nombre} están chocando: quien va perdiendo refuerza o lo suelta (resolver_ataque con «choque»), no se esquiva ni se bloquea (normas 13.7).` };
  if (esperaRefuerzoDelPJ(c, x, respuesta)) return { motivo: `${f.pierde} va perdiendo el choque y el jugador aún no ha dicho si lo refuerza: cuéntaselo y termina tu respuesta; se resuelve en la siguiente.` };
  const [reaccion, ultima] = [o.reaccion, o.ultima];
  o.reaccion = o.ultima = f.suya;
  delete x.forcejeo;
  x.forcejeado = true;
  marcarForcejeos(c);
  const r = resolver();
  o.reaccion = reaccion;
  o.ultima = ultima;
  if ("motivo" in r) {
    x.forcejeo = f;
    delete x.forcejeado;
    marcarForcejeos(c);
  }
  return r;
}

/** Lo que ve cada uno: el narrador (con cómo se sigue) o el jugador. */
export function describirForcejeo(c: Combate, x: Pendiente, paraElJugador = false): string | null {
  const dos = dosDe(c, x);
  if (!dos) return null;
  const f = x.forcejeo!;
  const [a, o] = dos;
  if (!paraElJugador) return `${x.tecnica.nombre} (${x.tecnica.id}) de ${a.nombre} choca con ${f.suya.nombre} (${f.suya.id}) de ${o.nombre}. ${f.diferencia ? `${f.pierde} va perdiendo por ${f.diferencia}` : "Están igualados"}: si lo que declara es reforzarlo, ${buscarParticipante(c, f.pierde)?.esPJ ? "usar_tecnica" : "tecnica_npc"} con ese mismo jutsu y mejoras; si no, resolver_ataque (atacante ${a.nombre}, objetivo ${o.nombre}, «choque»)`;
  const pj = dos.find((p) => p.esPJ);
  if (!pj) return null;
  const [tuyo, suyo, rival] = pj === a ? [x.tecnica, f.suya, o] : [f.suya, x.tecnica, a];
  const va = `Tu ${tuyo.nombre} choca con ${suyo.nombre}, de ${rival.nombre}.`;
  return f.pierde === pj.nombre && f.diferencia ? `${va} Vas perdiendo por ${f.diferencia}: vuelve a lanzar ${tuyo.nombre} con mejoras para reforzarlo (1 acción), o recibes lo que sobra.` : `${va} ${f.diferencia ? `Vas ganando por ${f.diferencia}.` : "Estáis igualados."}`;
}
