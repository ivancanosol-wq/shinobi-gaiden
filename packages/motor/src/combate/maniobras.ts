/**
 * Combate: las maniobras de Taijutsu de academia (tecnicas-academia.md; Ivan, 25-12-2026).
 *
 * - Rensoku Dageki: tras un Golpe Rápido, hasta [MDESx1] más. Toda la cadena gasta la acción del
 *   primero (normas 13.1) y quien la da avanza con el rival al que empuja.
 * - Kensei No Mōi: el Golpe Rápido es una finta, sin daño ni cooldown, y la acción siguiente, sigilosa.
 * - Uke Nagashi: en el entablado para la ofensiva del rival con su Bloqueo o su Esquiva y después su
 *   Golpe Rápido se compara contra ella con ventaja (Ivan, 1-1-2027).
 * - Zutsū Uchi: el Golpe Fuerte va a la cabeza. Mareo, solo si entra limpio.
 * - Ichi-Ni: tras un Golpe Rápido que ha dado en el entablado, un Golpe Fuerte sigiloso que lo rompe.
 * - Sekkō Inyō: los Agarres del entablado dan sellos en vez de ventaja, y el jutsu de después no gasta acción.
 * - Agarre: al moverse se lleva al agarrado; un Golpe Fuerte lo tira al suelo, y si es él quien se lo da a quien lo sujeta, se suelta.
 * - Kansetsu Dageki: el Agarre daña al cogerlo y cada turno, o lesiona. Kōsoku Shime: aguanta un turno más.
 *
 * Los números, las acciones y las esperas salen de su tabla (tablas/lector.ts; Ivan, 31-12-2026).
 *
 * Decisiones de Claude: una Lesión definitiva inutiliza un brazo; el sello de Sekkō Inyō vale hasta el
 * final del turno siguiente a romper el entablado; Uke Nagashi bloquea si el Bloqueo lo aguanta entero y,
 * si no, esquiva si puede; un Agarre no se bloquea, solo se esquiva.
 */
import { BUBUN, BUBUN_SOSA } from "../bubun.js";
import { calcularFormula } from "../pasivas.js";
import { aplicarEfecto, liberar, recibir, type ResultadoAtaque, RESTA_LESION } from "./ataque.js";
import { ID_BLOQUEO, ID_ESQUIVA, ID_KAWARIMI, ID_POSTURA, type Combate, type EfectoActivo, type Participante, type TecnicaLanzada } from "./base.js";
import { BRAZO, brazosPerdidos, piernasPerdidas } from "./cuerpo-ajeno.js";
import { RESISTE_CON } from "./comparativas.js";
import { extremidadDe } from "./manos.js";
import { romperEntablado } from "./entablar.js";
import { GOLPE_FUERTE, GOLPE_RAPIDO } from "./golpes.js";
import { CONTROL_FISICO } from "./ilusiones.js";
import { UCHI_MAWASHI, motivoBloqueo, motivoUchi } from "./defensas.js";
import { menosEsquiva } from "./efectos-texto.js";
import { JIHI, RANHANSHA, motivoInstinto } from "./liberarse.js";
import { motivoSinDefensa } from "./plan.js";
import { ALCANCE_CUERPO, distanciaEntre } from "./posiciones.js";
import { atributosEnCombate, buscarParticipante, delBandoPJ, nivelIntensidad, normal } from "./preparar.js";
import { asentar } from "./ruta.js";
import { desactivarMantenida, leerDeclarada } from "./tecnicas.js";
import { motivoSeComeSolo } from "./shokuji.js";
import { esOfensiva } from "../turnos.js";
import { accionesDeTabla, condicionDeTabla, formulaDeTabla, leerEfecto, tecnicaDeTabla } from "../tablas/lector.js";
import { aQuien, conMatiz, daEstado, daEstados, esPasivaDeTabla, formulaDeFila, hastaElTurno, leFaltan, pideEntablado, pideRivalA, toca, unaVezPor, vaConDeTabla, vaEnLugar, valeContra, type Situacion } from "../tablas/momento.js";
import type { FilaTabla } from "../tablas/tipos.js";

export const AGARRE = "TAIJ003R";
export const ENTABLAR = "TAIJ101B";
export const UKE = "TAIJ101E";
export const KENSEI = "TAIJ102E";
export const RENSOKU = "TAIJ103E";
export const ZUTSU = "TAIJ201E";
export const ICHI_NI = "TAIJ202E";
export const UCHI = "TAIJ203E";
export const SEKKO = "TAIJ301E";
export const DAGEKI = "TAIJ302E";
export const KOSOKU = "TAIJ303E";
/** Su parte pasiva: aguantar un turno más. */
const KOSOKU_AGUANTA = "TAIJ303P";
const LLEVAR = "Llevar al agarrado";
const TIRAR = "Tirar al agarrado";
/** Lo que se hace con alguien ya agarrado, sin gastar acción. */
export const DEL_AGARRE = [DAGEKI, KOSOKU];
/** «más de 35» (la Lesión de Kansetsu Dageki que ya es definitiva) o una fórmula con su mínimo («7-MDES» sellos). */
const llega = (p: Participante, hay: number) => (pide: string) => (/^más de/.test(pide) ? hay > Number(/\d+/.exec(pide)![0]) : hay >= Math.max(1, formula(p, pide)));

const formula = (p: Participante, f: string) => Math.max(0, calcularFormula(f, atributosEnCombate(p)) ?? 0);
const ids = (con: string[]) => con.map((d) => leerDeclarada(d).id);

/** Las que no se lanzan solas: van en «con» de su golpe. */
const VA_CON: Record<string, string> = {
  // Dominio De La Forma Del Agua (manos.ts).
  TERU003R: "el ninjutsu que lance por la boca",
};
const conQueVa = (id: string): string | null => {
  // La que gasta su propia acción (Kage Shuriken, «Encadenar») se lanza después, no con la otra.
  const t = accionesDeTabla(id) ? null : vaConDeTabla(id);
  return t ? `${t.nombre} (${t.id})` : (VA_CON[id] ?? null);
};
export const vaConOtra = (id: string): boolean => conQueVa(id) !== null;

// ---------------------------------------------------------------------------
// Agarre fuera del entablado
// ---------------------------------------------------------------------------

const suAgarre = (a: Participante, o: Participante): EfectoActivo | undefined => o.efectos.find((e) => e.nombre === CONTROL_FISICO && e.origen === AGARRE && e.lanzador === a.nombre);
/** A quién tiene agarrado ahora. */
export const agarrados = (c: Combate, a: Participante): Participante[] => (a.mantenidas.some((m) => m.id === AGARRE) ? c.participantes.filter((o) => suAgarre(a, o)) : []);

/** El Agarre que no tiene a nadie (lo han resistido o se han soltado) se acaba y deja de cobrarse (Ivan, 27-12-2026). */
export function soltarVacio(c: Combate, a: Participante): string | null {
  if (!a.mantenidas.some((m) => m.id === AGARRE) || agarrados(c, a).length) return null;
  if ((c.pendientes ?? []).some((x) => x.atacante === a.nombre && x.tecnica.id === AGARRE && !x.pasado && !x.resueltoContra.length)) return null;
  desactivarMantenida(a, AGARRE);
  return `${a.nombre} no tiene a nadie agarrado: el Agarre se acaba.`;
}
export const soltarVacios = (c: Combate): string[] => c.participantes.flatMap((a) => soltarVacio(c, a) ?? []);

/** Kansetsu Dageki, al coger a alguien: hace daño desde que se ejecuta. */
export function dañoAlAgarrar(a: Participante, o: Participante): string | null {
  const e = suAgarre(a, o);
  if (!e || !a.especialidades?.includes(DAGEKI) || !esPasivaDeTabla(DAGEKI)) return null;
  const f = toca(DAGEKI, "de Vida", { momento: "Al ganar", entablado: false, golpe: { id: AGARRE } });
  if (!f) return null;
  e.reciente = true; // el del turno en que lo coge ya está hecho
  return apretar(a, aQuien(f, a, o), f);
}

function apretar(a: Participante, o: Participante, f: FilaTabla): string {
  const daño = formula(a, formulaDeFila(f));
  const r = recibir(o, daño, [], undefined, false, true);
  return `Kansetsu Dageki: el Agarre de ${a.nombre} hace ${daño + (r.critico ?? 0)} de Daño a ${o.nombre} (${r.vidaReceptor} PV).${r.muerte ? ` ${o.nombre} estaba a 0 PV y muere${o.esPJ ? " (muerte_del_pj)" : ""}.` : ""}`;
}

/** La de fuera del entablado, que es la misma Lesión, dice si se acumula. */
const fueraSeAcumula = () => tecnicaDeTabla(DAGEKI)!.efectos.some((f) => leerEfecto(f["¿Qué efecto?"]).que === "Lesión" && conMatiz(f, "Acumulable"));
/** La Lesión que se acumula sobre el mismo. Lo que la hace definitiva también lo dice la tabla: solo fuera del entablado. */
function lesionar(a: Participante, rival: Participante, que: string, f: FilaTabla, s: Situacion): string {
  const o = aQuien(f, a, rival);
  const nombre = daEstado(f);
  if (!nombre) return "";
  const previa = o.efectos.find((x) => x.nombre === nombre && x.origen === DAGEKI);
  // «Acumulable»: se suma a la que ya tenía; si no, la nueva la sustituye.
  const valor = (fueraSeAcumula() ? (previa?.valor ?? 0) : 0) + formula(a, formulaDeFila(f));
  const nivel = nivelIntensidad(valor);
  if (!nivel) return `Kansetsu Dageki: ${a.nombre} no tiene Fuerza para lesionar a ${o.nombre}.`;
  if (previa) {
    o.cuerpoActual.velocidad = Math.max(0, o.cuerpoActual.velocidad + RESTA_LESION[previa.nivel!] - RESTA_LESION[nivel]);
    Object.assign(previa, { valor, nivel });
  } else aplicarEfecto(o, { nombre, valor, nivel, turnos: null, origen: DAGEKI, tecnica: "Kansetsu Dageki" });
  const extremidad = toca(DAGEKI, "Extremidad incapacitada", { ...s, tiene: { Lesión: llega(a, valor) } });
  const rompe = !!extremidad && daEstados(extremidad).includes(que) && !o.efectos.some((x) => x.definitivo && x.origen === DAGEKI);
  if (rompe) o.efectos.push({ nombre: que, valor: 1, nivel: null, turnos: null, origen: DAGEKI, tecnica: "Kansetsu Dageki", ...(extremidad!["¿Hasta cuándo?"] === "La misión" ? { definitivo: true as const } : {}) });
  return `Kansetsu Dageki: ${a.nombre} fuerza la articulación de ${o.nombre}, Lesión ${nivel === "básico" ? "básica" : nivel === "medio" ? "media" : "crítica"} (${valor}).${rompe ? ` Pasa de ${/\d+/.exec(condicionDeTabla(DAGEKI, "Lesión"))![0]}: le inutiliza ${que === BRAZO ? "un brazo" : "una pierna"} el resto de la misión.` : ""}`;
}

/** Al cerrar el turno: lo que hace el Agarre que sigue. */
export function agarresAlFinal(c: Combate): string[] {
  const avisos: string[] = [];
  for (const a of c.participantes) {
    if (!a.especialidades?.includes(DAGEKI)) continue;
    let forzado = false;
    for (const o of agarrados(c, a)) {
      const e = suAgarre(a, o)!;
      if (e.reciente) delete e.reciente;
      else {
        const s: Situacion = { momento: "Cada turno", entablado: false, golpe: { id: AGARRE } };
        // «Opcional»: lesiona si lo ha pedido. «En lugar de Daño»: entonces no hace daño.
        const fila = toca(DAGEKI, "Lesión", s);
        const lesion = fila && (a.torsion || !conMatiz(fila, "Opcional")) ? fila : null;
        const daño = lesion && conMatiz(lesion, "En lugar de Daño") ? null : toca(DAGEKI, "de Vida", s);
        if (lesion) avisos.push(lesionar(a, o, a.torsion ?? BRAZO, lesion, s));
        if (daño) avisos.push(apretar(a, aQuien(daño, a, o), daño));
        forzado = true;
      }
    }
    if (forzado || !agarrados(c, a).length) delete a.torsion;
  }
  return avisos;
}

/** Kōsoku Shime: la primera vez que se iba a soltar, lo aguanta un turno más. */
export function aguantarAgarre(c: Combate, a: Participante, o: Participante): string | null {
  const e = suAgarre(a, o);
  const f = toca(KOSOKU_AGUANTA, "Inmovilización", { momento: "Al librarse el rival", entablado: !!a.entablado, golpe: { id: AGARRE } });
  if (!f || !e || !esPasivaDeTabla(KOSOKU_AGUANTA) || daEstado(f) !== CONTROL_FISICO || (e.aguantado !== undefined && unaVezPor(KOSOKU_AGUANTA, "Agarre")) || !a.especialidades?.includes(KOSOKU)) return null;
  e.aguantado = hastaElTurno(f, c.turno)!;
  return `${o.nombre} iba a soltarse, pero Kōsoku Shime mantiene el Agarre de ${a.nombre} un turno más: puede volver a intentarlo el turno siguiente.`;
}
export function motivoAguantado(c: Combate, a: Participante, o: Participante): string | null {
  const e = suAgarre(a, o);
  const f = toca(KOSOKU_AGUANTA, "Inmovilización", { momento: "Al librarse el rival", entablado: !!a.entablado, golpe: { id: AGARRE } });
  return e?.aguantado !== undefined && e.aguantado >= c.turno && f && conMatiz(f, "Sin reintento") ? `Kōsoku Shime mantiene el Agarre de ${a.nombre} hasta el turno siguiente: ${o.nombre} no puede volver a intentarlo ahora.` : null;
}

/** Un Golpe Fuerte al que tiene agarrado lo lanza al suelo y lo suelta. */
function soltarConGolpe(a: Participante, o: Participante, t: TecnicaLanzada): string | null {
  const s: Situacion = { momento: "Al dar", entablado: !!a.entablado, golpe: { id: t.id } };
  // «Mismo objetivo»: el que tiene agarrado, no cualquiera al que golpee.
  const vale = (f: FilaTabla | null) => (f && (suAgarre(a, o) || (!conMatiz(f, "Mismo objetivo") && a.mantenidas.some((m) => m.id === AGARRE))) ? f : null);
  const tira = vale(toca(TIRAR, "Derribar", s));
  const suelta = vale(toca(TIRAR, "Quitar Inmovilizado", s));
  if (!tira && !suelta) return null;
  if (suelta) {
    liberar(aQuien(suelta, a, o));
    desactivarMantenida(a, AGARRE);
  }
  if (tira && daEstado(tira)) derribar(aQuien(tira, a, o), t, daEstado(tira)!);
  return `${tira ? "Lo lanza al suelo" : ""}${tira && suelta ? " y rompe" : suelta ? "Rompe" : ""}${suelta ? " el Agarre" : ""}${tira ? ": levantarse le gasta 1 de movimiento el turno siguiente" : ""}.`;
}

/** Normas 14.4, Inmovilizado: el de un Agarre se quita también acertando con un Golpe Fuerte a quien sujeta. */
function soltarseConGolpe(p: Participante, a: Participante, t: TecnicaLanzada): string | null {
  if (t.id !== GOLPE_FUERTE || !suAgarre(a, p)) return null;
  liberar(p);
  desactivarMantenida(a, AGARRE);
  return `El golpe le hace soltar el Agarre: ${p.nombre} queda libre.`;
}

/** Estado Derribado (normas 14.4): levantarse gasta 1 de movimiento en el turno siguiente (`porDerribado`, en plan.ts). */
function derribar(o: Participante, t: TecnicaLanzada, nombre: string): void {
  o.efectos = [...o.efectos.filter((e) => e.nombre !== nombre), { nombre, valor: 1, nivel: null, turnos: 2, origen: t.id, tecnica: t.nombre }];
}

/** Con alguien agarrado, el Golpe Rápido y Kōsoku Shime, «Mismo objetivo»: solo a él. */
export function soloAlAgarrado(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada): string | null {
  if (t.id !== GOLPE_RAPIDO && t.id !== KOSOKU) return null;
  const van = agarrados(c, a);
  if (!van.length || van.includes(o)) return null;
  const f = t.id === KOSOKU ? toca(KOSOKU, "Lesión", { momento: "Mientras dure", entablado: !!a.entablado, golpe: { id: AGARRE } }) : toca(AGARRE, "Permitir Golpe Rápido", { momento: "Mientras dure", entablado: !!a.entablado });
  return f && conMatiz(f, "Mismo objetivo") ? `${a.nombre} tiene agarrado a ${van.map((x) => x.nombre).join(" y ")}: mientras lo sujeta, ${t.nombre} solo puede ir contra él, no contra ${o.nombre}.` : null;
}

/** «Llevar al agarrado» (normas 14.6): quien se mueve arrastra a quien tiene agarrado, sin gastar más. */
export function llevarAgarrados(c: Combate, a: Participante, desde: { x: number; y: number }): string {
  const van = toca(LLEVAR, "Llevar consigo", { momento: "Al lanzarla", entablado: !!a.entablado }) ? agarrados(c, a).filter((o) => o.pos) : [];
  for (const o of van) o.pos = asentar(c.mapa?.elementos ?? [], { x: o.pos!.x + a.pos!.x - desde.x, y: o.pos!.y + a.pos!.y - desde.y });
  return van.length ? ` Se lleva consigo a ${van.map((o) => o.nombre).join(" y ")}, a quien tiene agarrado.` : "";
}

// ---------------------------------------------------------------------------
// Al lanzar
// ---------------------------------------------------------------------------

/** Por qué no puede usar así la maniobra, o null. */
export function motivoManiobra(c: Combate, p: Participante, id: string, con: string[]): string | null {
  const defensa = motivoBloqueo(p, id) ?? motivoUchi(p, id) ?? motivoInstinto(p, id);
  if (defensa) return defensa;
  const sin = (p.miembros ?? 1) > 1 ? null : leFaltan(id, { brazos: brazosPerdidos(p), piernas: piernasPerdidas(p) });
  if (sin) return `${p.nombre} tiene inutilizados ${sin} y ${id === AGARRE ? "el Agarre" : "ese golpe"} se hace con ellos.`;
  const sola = motivoSeComeSolo(id);
  if (sola) return sola;
  const va = conQueVa(id);
  if (va) return `${id} no se lanza sola: va en «con» al usar ${va}.`;
  if (id === DAGEKI && !(p.entablado ? p.ventajaEntablado : agarrados(c, p).length)) return `Kansetsu Dageki solo se fuerza con un Agarre: en el entablado, si ${p.nombre} tiene la ventaja; fuera, si tiene a alguien agarrado.`;
  if (id === KOSOKU && p.entablado && pideEntablado(KOSOKU) === false) return "Kōsoku Shime solo se usa fuera del entablado.";
  if (id === GOLPE_RAPIDO && agarrados(c, p).length && !toca(AGARRE, "Permitir Golpe Rápido", { momento: "Mientras dure", entablado: !!p.entablado })) return `${p.nombre} no puede dar un Golpe Rápido mientras mantiene el Agarre.`;
  if (id === KOSOKU && !agarrados(c, p).length) return `Kōsoku Shime solo lesiona a quien ${p.nombre} tiene agarrado fuera del entablado.`;
  for (const x of ids(con)) {
    if (x === RENSOKU) {
      const max = golpesDeCadena(p);
      if (!toca(RENSOKU, "Encadenar Golpe Rápido", { momento: "Al dar", entablado: !!p.entablado, golpe: { id: GOLPE_RAPIDO } })) return "Rensoku Dageki no encadena ahora (su tabla).";
      if (p.cadena === undefined) return `Rensoku Dageki encadena golpes justo después de un Golpe Rápido: ${p.nombre} tiene que dar antes uno.`;
      if (p.cadena >= max) return `${p.nombre} ya ha encadenado ${max} golpe${max > 1 ? "s" : ""} con Rensoku Dageki ([${formulaDeTabla(RENSOKU, "Encadenar Golpe Rápido")}]).`;
    }
    if (x === KENSEI && !p.entablado && p.pos && !c.participantes.some((o) => delBandoPJ(c, o) !== delBandoPJ(c, p) && o.pos && distanciaEntre(o.pos, p.pos!) <= (pideRivalA(KENSEI) ?? ALCANCE_CUERPO) + 0.05)) return `Kensei No Mōi finge un Golpe Rápido y ${p.nombre} no tiene a ningún rival a su alcance.`;
    if (x === UKE && !p.bloqueo && !p.esquiva) return `Uke Nagashi para la ofensiva con el Bloqueo o la Esquiva: ${p.nombre} tiene que activar antes una (${ID_BLOQUEO} o ${ID_ESQUIVA}).`;
    if (x === ICHI_NI && !p.trasRapido) return `Ichi-Ni va justo después de un Golpe Rápido que ha dado en el entablado.`;
  }
  return null;
}

/** Un jutsu de sellos: ninjutsu o genjutsu. */
const conSellos = (t: { id: string; naturaleza: string }) => !/^(TAIJ|BUKI|DEFE|RESI)/.test(t.id) && !/taijutsu|bukijutsu/.test(normal(t.naturaleza));
/** Sellos que hay que reunir con Sekkō Inyō. */
const filaDeSellos = (p: Participante) => toca(SEKKO, "Ahorrar acciones de Técnica + Sellos", { momento: "Al acabar", entablado: false, tiene: { Sellos: llega(p, p.sellos ?? 0) } });
/** Los golpes que puede encadenar con Rensoku Dageki. */
export const golpesDeCadena = (p: Participante) => Math.max(1, formula(p, formulaDeTabla(RENSOKU, "Encadenar Golpe Rápido")));

/** Sekkō Inyō: ya tiene hechos los sellos de ese jutsu. */
export const sellosListos = (p: Participante, t: { id: string; naturaleza: string }): boolean =>
  !p.entablado && !!p.sellos && !!filaDeSellos(p) && !!p.especialidades?.includes(SEKKO) && conSellos(t);

/** Lo que no gasta acción, con su nota (null: gasta la suya). Gasta los sellos reunidos. */
export function sinAccion(p: Participante, t: { id: string; naturaleza: string }, con: string[]): string | null {
  const x = ids(con);
  if ([RENSOKU, ICHI_NI].some((e) => x.includes(e) && accionesDeTabla(e) === 0)) return "Va en la misma cadena que el golpe anterior: no gasta otra acción.";
  // Kansetsu Dageki y Kōsoku Shime: su tabla dice 0 acciones.
  if (accionesDeTabla(t.id) === 0) return "Forma parte del Agarre: no gasta acción.";
  if (t.id === ID_KAWARIMI) return "Es su forma de esquivar: no gasta acción, solo el movimiento al esquivar.";
  if (t.id === UCHI_MAWASHI) return "Va con el Bloqueo: no gasta acción aparte.";
  if (t.id in RESISTE_CON) return "Va con el intento de resistir o de liberarse: no gasta otra acción.";
  if (t.id === JIHI || t.id === RANHANSHA) return "Es instantáneo: no gasta acción.";
  if (t.id === BUBUN && p.especialidades?.includes(BUBUN_SOSA)) return "Bubun Sōsa: es instantáneo, no gasta acción.";
  if (sellosListos(p, t)) {
    const f = filaDeSellos(p);
    if (f && conMatiz(f, "1 vez por Entablado")) delete p.sellos;
    return "Sekkō Inyō: ya llevaba hechos los sellos, no gasta acción.";
  }
  return null;
}

/** Un NPC las declara como parte de lo que ya estaba haciendo: no cierran el turno. */
export const sigueEnLoSuyo = (id: string, con: string[]): boolean => ids(con).includes(ICHI_NI) || accionesDeTabla(id) === 0;

// Función: al cargar el módulo aún no están las constantes de los que se importan entre sí.
const noSonLaSiguiente = () => [ID_ESQUIVA, ID_BLOQUEO, ID_POSTURA, ID_KAWARIMI, DAGEKI, KOSOKU, UCHI_MAWASHI, JIHI, RANHANSHA];

/** La acción siguiente de quien se ha perdido de vista (Kensei No Mōi, Kawarimi): sigilosa. */
export function siguienteEsSigilosa(p: Participante, como: string, hasta: number, contra?: string): void {
  p.siguienteSigilosa = { como, hasta, ...(contra ? { contra } : {}) };
}

/** «Sumar efectos de Golpe sigiloso»: en qué lo dice el matiz. `contra`: su rival. */
export function darSigilo(p: Participante, contra: Participante, f: FilaTabla, como: string, turno: number): void {
  const hasta = hastaElTurno(f, turno);
  if (hasta === null) throw new Error(`${como}: el sigilo dura «${f["¿Hasta cuándo?"]}» y el motor no sabe cuánto es.`);
  if (conMatiz(f, "En la siguiente acción")) siguienteEsSigilosa(p, como, hasta);
  else if (conMatiz(f, "En el siguiente Ataque")) p.trasGolpeFuerte = { hasta, ...(conMatiz(f, "Mismo objetivo") ? { contra: contra.nombre } : {}) };
  else throw new Error(`${como}: la tabla no dice en qué es sigiloso, o el motor no sabe hacerlo («${f["¿Con qué matiz?"]}»).`);
}

/** Al registrarla: la cadena, la finta y lo demás que se declara con ella. */
export function prepararManiobra(c: Combate | undefined, p: Participante, t: TecnicaLanzada, con: string[]): string[] {
  const x = ids(con);
  const notas: string[] = [];
  const s = p.siguienteSigilosa;
  if (s && !noSonLaSiguiente().includes(t.id)) {
    delete p.siguienteSigilosa;
    if (s.contra) {
      // Kōgeki No Kōtai: solo el contragolpe, y a quien le ha golpeado.
      if (/taijutsu/.test(normal(t.naturaleza)) && esOfensiva(t)) Object.assign(t, { sigilosa: s.como, soloContra: s.contra });
    } else if (esOfensiva(t) && !x.includes(KENSEI)) {
      t.sigilosa = s.como;
      notas.push(`${s.como}: este ataque es sigiloso; el motor tira el Sigilo al resolverlo`);
    } else {
      p.hides = (p.hides ?? 0) - 1;
      notas.push(`${s.como}: puede hacerlo sin que se vea (tirada_sigilo) y no gasta su Hide del turno`);
    }
  }
  // Defenderse en medio no corta la cadena.
  if (!noSonLaSiguiente().includes(t.id)) delete p.trasRapido;
  if (t.id === GOLPE_RAPIDO && !p.entablado) {
    p.cadena = x.includes(RENSOKU) ? (p.cadena ?? 0) + 1 : 0;
    if (x.includes(RENSOKU)) {
      t.encadenado = true;
      notas.push(`Rensoku Dageki: golpe ${p.cadena} de ${golpesDeCadena(p)} encadenados; ${p.nombre} avanza con el rival al empujarlo`);
    }
  } else if (!noSonLaSiguiente().includes(t.id)) delete p.cadena;
  if (x.some(vaEnLugar)) {
    t.finta = p.entablado ? "dentro" : "fuera";
    const f = toca(KENSEI, "Sumar efectos de Golpe sigiloso", { momento: "Al lanzarla", entablado: !!p.entablado });
    if (f) {
      darSigilo(p, p, f, "Kensei No Mōi", c?.turno ?? 0);
      notas.push("Kensei No Mōi: finta sin daño; no se resuelve. Su acción inmediata, este turno, es sigilosa");
    }
  }
  if (x.includes(UKE)) t.uke = true;
  if (x.includes(ZUTSU)) t.cabeza = true;
  if (x.includes(SEKKO)) t.sello = true;
  if (x.includes(ICHI_NI)) {
    t.ichiNi = true;
    const va = toca(ICHI_NI, "Encadenar Golpe Fuerte", { momento: "Al ganar", entablado: true, golpe: { id: GOLPE_RAPIDO } });
    if (va && conMatiz(va, "Sin comparativa")) t.sinComparativa = true;
    const f = toca(ICHI_NI, "Sumar efectos de Golpe sigiloso", { momento: "Al ganar", entablado: true, golpe: { id: GOLPE_RAPIDO } });
    if (f && conMatiz(f, "En Golpe Fuerte encadenado")) t.sigilosa = "Ichi-Ni";
  }
  if (t.id === DAGEKI && c) {
    t.efectos = [];
    const o = p.entablado ? buscarParticipante(c, p.entablado) : undefined;
    const s: Situacion = { momento: "Al ganar", entablado: true, ventaja: !!p.ventajaEntablado, golpe: { id: AGARRE } };
    const f = o ? toca(DAGEKI, "Lesión", s) : null;
    if (o && f) {
      const renuncia = conMatiz(f, "En lugar de Ventaja en comparativa");
      if (renuncia) p.ventajaEntablado = false;
      notas.push(`${lesionar(p, o, extremidadDe(t.variante), f, s)}${renuncia ? " Renuncia a la ventaja del siguiente intercambio." : ""}`);
    } else if (!o) {
      p.torsion = extremidadDe(t.variante);
      notas.push(`Kansetsu Dageki: el siguiente cierre de turno, el Agarre lesiona en vez de hacer daño`);
    }
  }
  return notas;
}

/** Después de cada golpe: suelta el Agarre y rompe el entablado. */
export function trasManiobra(c: Combate, atq: Participante, obj: Participante, t: TecnicaLanzada, r: ResultadoAtaque): string | null {
  // «Al dar»: llega al objetivo. Sin eso, Rensoku Dageki no sigue.
  if (r.receptor !== obj.nombre && t.id === GOLPE_RAPIDO && !t.finta) delete atq.cadena;
  if (r.receptor !== obj.nombre || !r.daño) return null;
  const rompe = t.ichiNi && atq.entablado === obj.nombre && toca(ICHI_NI, "Quitar Entablado", { momento: "Al dar", entablado: true, golpe: { id: t.id, encadenado: true } }) ? romperEntablado(c, atq.nombre, true) : null;
  return [soltarConGolpe(atq, obj, t), soltarseConGolpe(atq, obj, t), rompe && "resumen" in rompe ? rompe.resumen : null].filter(Boolean).join(" ") || null;
}

/** Rensoku Dageki: quien empuja avanza lo mismo que el rival. */
export function avanzarConElRival(c: Combate, de: Participante, a: Participante, t: TecnicaLanzada, antes: { x: number; y: number } | undefined): void {
  if (!t.encadenado || !toca(RENSOKU, "Avanzar", { momento: "Al dar", entablado: false, golpe: { id: t.id, encadenado: true } }) || !antes || !de.pos || !a.pos || a.cayendo) return;
  de.pos = asentar(c.mapa?.elementos ?? [], { x: de.pos.x + a.pos.x - antes.x, y: de.pos.y + a.pos.y - antes.y });
}

// ---------------------------------------------------------------------------
// En el entablado (entablar.ts)
// ---------------------------------------------------------------------------

/**
 * Uke Nagashi: para la ofensiva del rival. Con `entera`, antes de comparar, solo si la para del todo; sin él,
 * cuando ya ha perdido, el Bloqueo que no la aguanta entera quita lo que puede. Devuelve lo que le llega, o null.
 */
export function pararConUke(c: Combate, p: Participante, suya: TecnicaLanzada, t: TecnicaLanzada, daño: number, entera = false): { daño: number; efectos: boolean; frase: string } | null {
  if (!suya.uke) return null;
  const puede = (que: string) => {
    const f = toca(UKE, que, { momento: "En respuesta", entablado: true });
    return !!f && valeContra(f, t.nombre);
  };
  const b = p.bloqueo && puede("Permitir Bloqueo") && !motivoSinDefensa(p, "bloqueo", t, { ...p, acciones: 0 }) ? p.bloqueo : null;
  const gasto = t.nivel === 0 ? 1 : (p.esquiva?.nivel ?? 0);
  const esquiva = p.esquiva && puede("Permitir Esquiva") && p.esquiva.nivel >= t.nivel && p.esquiva.potencial - menosEsquiva(p, t) >= gasto && !motivoSinDefensa(p, "esquiva", t) ? p.esquiva : null;
  if (esquiva && !(b && b.resistencia >= daño)) {
    esquiva.potencial -= gasto;
    p.defendidos = (p.defendidos ?? 0) + 1;
    return { daño: 0, efectos: false, frase: `${p.nombre} la esquiva con Uke Nagashi (gasta ${gasto} de potencial; le quedan ${esquiva.potencial})` };
  }
  if (!b || (entera && b.resistencia < daño)) return null;
  const pasa = Math.max(0, daño - b.resistencia);
  b.resistencia = Math.max(0, b.resistencia - daño);
  // La acción de su segundo es la del Golpe Rápido con el que va (normas 13.1; su tabla: 0 acciones): solo gasta el movimiento.
  p.bloqueados = (p.bloqueados ?? 0) + 1;
  p.defendidos = (p.defendidos ?? 0) + 1;
  return { daño: pasa, efectos: pasa > 0, frase: `${p.nombre} la bloquea con Uke Nagashi${pasa ? `, pero le llegan ${pasa} de daño` : ` (le quedan ${b.resistencia} de resistencia)`}` };
}

/** Hasta cuándo valen los sellos de un entablado que se ha roto en ese turno. */
const turnoDeSellos = (turno: number): number => hastaElTurno(tecnicaDeTabla(SEKKO)!.efectos.find((f) => leerEfecto(f["¿Qué efecto?"]).que === "Ahorrar acciones de Técnica + Sellos")!, turno) ?? turno;

/** Al cerrar el turno: lo que solo duraba este. */
export function maniobrasAlFinal(c: Combate): void {
  for (const p of c.participantes) {
    delete p.cadena;
    delete p.trasRapido;
    if (p.siguienteSigilosa && p.siguienteSigilosa.hasta <= c.turno) delete p.siguienteSigilosa;
    if (p.agarradoPor && c.turno >= (p.agarradoHasta ?? 0)) p.agarradoPor = null;
    if (!p.agarradoPor) delete p.agarradoHasta;
    if (p.sellos && !p.entablado) {
      p.sellosHasta ??= turnoDeSellos(c.turno);
      if (p.sellosHasta <= c.turno) {
        delete p.sellos;
        delete p.sellosHasta;
      }
    } else delete p.sellosHasta;
  }
}
