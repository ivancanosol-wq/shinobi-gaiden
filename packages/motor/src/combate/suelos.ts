/**
 * Combate: suelos que atrapan (Gamaguchi Shibari, INGA203E; Ivan, 21-12-2026: «está bien»).
 *
 * El suelo se vuelve carne del estómago de un sapo mientras el invocador lo mantiene: una zona
 * de 10 m de radio (el texto no la mide; la misma que en un edificio) alrededor de donde la pone
 * (`centro`; si no lo dice, donde está él). Al cerrar cada turno, a cada rival que esté dentro le
 * hace [MCCKx1] de Daño y −1 de Velocidad, que se suma turno a turno mientras siga dentro; si sale,
 * se le cuenta de cero y recupera esa Velocidad. Al cuarto turno seguido queda Encerrado: no se
 * mueve ni ataca a nadie y solo puede romper la carne, [MCCKx40] de Resistencia, con sus
 * ofensivas (huir_o_respirar «romper_encierro»). En una cueva cubre todo el sitio (hasta 10 m) y
 * nace cerrada: quien esté dentro queda Encerrado ya. Al invocador y a su bando no les afecta.
 */
import { perderVida, quitarEfecto } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { dañoDe } from "./medidores.js";
import { buscarParticipante, delBandoPJ } from "./preparar.js";
import { distanciaEntre, enCueva } from "./posiciones.js";
import { formulaDe } from "./tecnicas.js";

export const GAMAGUCHI = "INGA203E";
/** Radio de la carne (decisión de Claude con el visto bueno de Ivan, 21-12-2026). */
export const RADIO_GAMAGUCHI = 10;
/** Turnos seguidos dentro hasta quedar encerrado. */
export const TURNOS_ENCIERRO = 4;
export const ENCERRADO = "Encerrado";

export interface Suelo {
  de: string;
  tecnica: string;
  origen: string;
  x: number;
  y: number;
  radio: number;
  /** Daño por turno a quien está dentro. */
  daño: number;
  /** Resistencia para salir de la carne cerrada. */
  resistencia: number;
  cerrado?: boolean;
  /** Turnos seguidos que lleva dentro cada rival. */
  dentro: Record<string, number>;
}

const base = (id: string) => id.replace(/:.*$/, "");

/** Al lanzarla: pone la carne donde está el invocador (centro lo cambia luego). */
export function crearSuelo(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (!c || base(t.id) !== GAMAGUCHI) return [];
  if (!p.pos) return [`${t.nombre}: sin escenario el motor no sabe dónde está la carne; primero escenario.`];
  const s: Suelo = {
    de: p.nombre,
    tecnica: t.nombre,
    origen: t.id,
    x: p.pos.x,
    y: p.pos.y,
    radio: RADIO_GAMAGUCHI,
    daño: formulaDe(p, "MCCKx1"),
    resistencia: formulaDe(p, "MCCKx40"),
    ...(enCueva(c, p.pos) ? { cerrado: true } : {}),
    dentro: {},
  };
  c.suelos = [...(c.suelos ?? []).filter((x) => !(x.de === p.nombre && x.origen === t.id)), s];
  const notas = [`${t.nombre}: el suelo se vuelve carne en ${s.radio} m alrededor de (${s.x}, ${s.y}) (con centro, donde diga); cada rival dentro al cerrar el turno recibe ${s.daño} de Daño y −1 de Velocidad por turno seguido, y al ${TURNOS_ENCIERRO}.º queda encerrado (${s.resistencia} de Resistencia para salir)`];
  if (s.cerrado) notas.push(...encerrarDentro(c, s));
  return notas;
}

/** `centro` en usar_tecnica: la carne va al punto elegido. */
export function moverSuelo(c: Combate, p: Participante, t: TecnicaLanzada, punto: { x: number; y: number }): void {
  const s = (c.suelos ?? []).find((x) => x.de === p.nombre && x.origen === t.id);
  if (s) Object.assign(s, { x: punto.x, y: punto.y });
}

const rivalesDentro = (c: Combate, s: Suelo) => {
  const dueño = buscarParticipante(c, s.de);
  return c.participantes.filter((q) => dueño && q !== dueño && !q.escapado && delBandoPJ(c, q) !== delBandoPJ(c, dueño) && q.pos && distanciaEntre(q.pos, s) <= s.radio + 0.05);
};

function encerrar(q: Participante, s: Suelo): void {
  if (q.efectos.some((e) => e.nombre === ENCERRADO && e.origen === s.origen)) return;
  q.efectos.push({ nombre: ENCERRADO, valor: s.resistencia, nivel: null, turnos: null, origen: s.origen, tecnica: s.tecnica, de: s.de });
}

function encerrarDentro(c: Combate, s: Suelo): string[] {
  const dentro = rivalesDentro(c, s);
  for (const q of dentro) encerrar(q, s);
  return dentro.length ? [`${dentro.map((q) => q.nombre).join(", ")} ${dentro.length > 1 ? "quedan encerrados" : "queda encerrado"} en la carne (${s.resistencia} de Resistencia para salir)`] : [];
}

/** Quitar la Velocidad que le quitó la carne y el encierro. */
function soltar(q: Participante, s: Suelo, tambienEncierro: boolean): void {
  const van = q.efectos.filter((e) => e.origen === s.origen && e.de === s.de && (e.nombre === "Reducción de Velocidad" || (tambienEncierro && e.nombre === ENCERRADO)));
  for (const e of van) quitarEfecto(q, e);
  q.efectos = q.efectos.filter((e) => !van.includes(e));
}

/** Al cerrar el turno: daño, Velocidad y encierro a quien sigue dentro; la carne se va si no se mantiene. */
export function suelosAlFinal(c: Combate): string[] {
  const avisos: string[] = [];
  for (const s of [...(c.suelos ?? [])]) {
    const dueño = buscarParticipante(c, s.de);
    if (!dueño?.mantenidas.some((m) => m.id === s.origen)) {
      for (const q of c.participantes) soltar(q, s, true);
      c.suelos = (c.suelos ?? []).filter((x) => x !== s);
      avisos.push(`La carne de ${s.tecnica} desaparece.`);
      continue;
    }
    const dentro = rivalesDentro(c, s);
    for (const [n] of Object.entries(s.dentro)) {
      if (dentro.some((q) => q.nombre === n)) continue;
      const q = buscarParticipante(c, n);
      if (q) soltar(q, s, true);
      delete s.dentro[n];
    }
    for (const q of dentro) {
      const n = (s.dentro[q.nombre] ?? 0) + 1;
      s.dentro[q.nombre] = n;
      if (q.vida <= 0) avisos.push(`${q.nombre} estaba a 0 PV y la carne de ${s.tecnica} le sigue dañando: muere (normas 13.2${q.esPJ ? "; muerte_del_pj" : ""}).`);
      perderVida(q, s.daño);
      // −1 de Velocidad por cada turno seguido (se suma); ligado a quien la mantiene.
      q.efectos.push({ nombre: "Reducción de Velocidad", valor: 1, nivel: null, turnos: null, origen: s.origen, tecnica: s.tecnica, de: s.de });
      q.cuerpoActual.velocidad = Math.max(0, q.cuerpoActual.velocidad - 1);
      avisos.push(`${q.nombre} sigue en la carne de ${s.tecnica} (${n}.º turno): ${s.daño} de Daño (${q.vida} / ${q.vidaMax} PV) y −1 de Velocidad (${q.cuerpoActual.velocidad}).`);
      if (n >= TURNOS_ENCIERRO && !q.efectos.some((e) => e.nombre === ENCERRADO && e.origen === s.origen)) {
        encerrar(q, s);
        avisos.push(`${q.nombre} queda encerrado en la carne: no puede moverse ni atacar a nadie; para salir, romperla (${s.resistencia} de Resistencia) con sus ofensivas.`);
      }
    }
  }
  return avisos;
}

export const encierroDe = (p: Participante) => p.efectos.find((e) => e.nombre === ENCERRADO);

/** Encerrado: solo puede atacar la carne. */
export function motivoEncerrado(p: Participante): string | null {
  const e = encierroDe(p);
  return e ? `${p.nombre} está encerrado en la carne de ${e.tecnica}: no puede moverse ni atacar a nadie; solo romperla con una ofensiva y huir_o_respirar «romper_encierro» (le quedan ${e.valor} de Resistencia).` : null;
}

/** Su última ofensiva va contra la carne: resta su Daño a la Resistencia; si llega a 0, sale. */
export function romperEncierro(c: Combate, p: Participante): { resumen: string } | { motivo: string } {
  const e = encierroDe(p);
  if (!e) return { motivo: `${p.nombre} no está encerrado.` };
  const t = p.ultima;
  const daño = t ? dañoDe(t) : 0;
  if (!t || daño <= 0) return { motivo: `${p.nombre} tiene que lanzar antes una ofensiva con Daño (usar_tecnica o tecnica_npc) para golpear la carne.` };
  c.pendientes = (c.pendientes ?? []).filter((x) => x.tecnica !== t);
  p.ultima = null;
  e.valor -= daño;
  if (e.valor > 0) return { resumen: `${t.nombre} golpea la carne de ${e.tecnica} con ${daño}: le quedan ${e.valor} de Resistencia.` };
  const s = (c.suelos ?? []).find((x) => x.origen === e.origen && x.de === e.de);
  if (s) {
    soltar(p, s, true);
    delete s.dentro[p.nombre];
  } else p.efectos = p.efectos.filter((x) => x !== e);
  return { resumen: `${t.nombre} rompe la carne de ${e.tecnica} (${daño} de daño): ${p.nombre} sale${s?.cerrado ? "" : " y vuelve a contar de cero si sigue encima"}.` };
}
