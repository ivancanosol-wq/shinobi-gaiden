/**
 * Combate: murciélagos (Ivan, 22-12-2026).
 *
 * - Yogyuu (INMU102E): diez murciélagos, 3 turnos. Cada turno los que quedan pueden intentar morder,
 *   una vez cada uno; en cuanto uno lo consigue, desaparece y los demás esperan al turno siguiente,
 *   por cada rival. El motor encadena los intentos en una sola resolución, con la misma defensa
 *   mientras el rival pueda pagarla. El que no lo consigue sigue vivo; un golpe elimina a uno
 *   (objetivo «murciélago de X», o ganarle un choque).
 * - Kyūketsu Kōmori (INMU203E): el invocador se cura la mitad de la Vida que pierde el objetivo.
 */
import { declararSinAccion } from "./aldea.js";
import { curar, estaInconsciente, type Defensa, type ResultadoAtaque } from "./ataque.js";
import { conPendiente, controlaJugador, type Combate, type Participante, type TecnicaLanzada } from "./base.js";
import { quienPaga } from "./invocaciones.js";
import { dañoDe } from "./medidores.js";
import { noLlega, posicionEntre } from "./posiciones.js";
import { buscarParticipante, normal } from "./preparar.js";

export const YOGYUU = "INMU102E";
const CUANTOS = 10;
const TURNOS = 3;

const plural = (n: number) => `${n} murciélago${n === 1 ? "" : "s"}`;
const copia = (t: TecnicaLanzada, hay: number): TecnicaLanzada => ({ ...t, efectos: t.efectos.map((e) => ({ ...e })), bandada: { intentos: hay, mordidos: [] } });

/** Al lanzar Yogyuu. */
export function soltarMurcielagos(p: Participante, t: TecnicaLanzada): string[] {
  if (t.id !== YOGYUU) return [];
  p.bandada = { tecnica: copia(t, CUANTOS), hay: CUANTOS, turnos: TURNOS };
  t.bandada = { intentos: CUANTOS, mordidos: [] };
  return [`${t.nombre}: ${plural(CUANTOS)} durante ${TURNOS} turnos, sin gastar más acciones. resolver_ataque una vez por rival y turno: el motor hace los intentos hasta que uno muerde; ese desaparece y los demás esperan al turno siguiente contra ese rival. Con tecnica «${YOGYUU}:N», solo lo intentan N. Se les ataca con objetivo «murciélago de ${p.nombre}»`];
}

/** Todos los intentos contra uno: hasta que un murciélago muerde o se acaban. Va dentro de conPendiente. */
export function ataqueDeBandada(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada, forma: string | undefined, defensa: Defensa, resolver: (d: Defensa) => ResultadoAtaque | { motivo: string }): ResultadoAtaque | { motivo: string } {
  const b = t.bandada!;
  if (defensa === "fuera_de_alcance") return resolver(defensa);
  if (b.mordidos.includes(o.nombre)) return { motivo: `${t.nombre}: a ${o.nombre} ya le ha mordido uno este turno; los demás esperan al siguiente.` };
  if (b.intentos <= 0 || !a.bandada) return { motivo: `${t.nombre}: a los murciélagos de ${a.nombre} no les quedan intentos este turno.` };
  const n = forma === undefined ? b.intentos : Number(forma);
  if (!Number.isInteger(n) || n < 1 || n > b.intentos) return { motivo: `${t.nombre}: ${b.intentos === 1 ? "queda 1 intento" : `quedan ${b.intentos} intentos`} este turno; di cuántos con «${YOGYUU}:N».` };
  const lejos = noLlega(c, a, o, t, posicionEntre(c, a, o));
  if (lejos) return { resumen: lejos, daño: 0, receptor: null, efectos: [] };
  let con = defensa;
  let fallan = 0;
  let caen = 0;
  let r: ResultadoAtaque | null = null;
  while (fallan + caen < n) {
    let x = resolver(con);
    if ("motivo" in x) {
      if (!r) return x;
      // Ya no puede pagar la defensa: el siguiente le llega.
      con = "ninguna";
      x = resolver(con);
      if ("motivo" in x) return x;
    }
    r = x;
    b.intentos -= 1;
    if (x.receptor === o.nombre && !(con === "bloqueo" && x.daño <= 0)) {
      a.bandada.hay -= 1;
      b.mordidos.push(o.nombre);
      const antes = [fallan ? `${plural(fallan)} no lo consigue${fallan === 1 ? "" : "n"}` : "", caen ? `${plural(caen)} cae${caen === 1 ? "" : "n"} en el choque` : ""].filter(Boolean).join(" y ");
      return { ...x, resumen: `${antes ? `${antes}; otro muerde. ` : ""}${x.resumen} El que ha mordido desaparece (${quedan(a)}); los demás esperan al turno siguiente contra ${o.nombre}.` };
    }
    // Quien pierde el choque recibe el golpe del rival: ese murciélago cae.
    if (con === "choque" && x.receptor === a.nombre) {
      a.bandada.hay -= 1;
      caen += 1;
    } else fallan += 1;
    // Con una técnica se choca contra uno; los demás llegan.
    if (con === "choque") {
      if (x.receptor === a.nombre && x.daño > 0 && fallan + caen < n) return { ...x, resumen: `${x.resumen} Un murciélago cae (${quedan(a)}). Quedan ${b.intentos} intentos: resuélvelos con otra llamada.` };
      con = "ninguna";
    }
  }
  return { ...r!, resumen: `${plural(fallan + caen)} de ${a.nombre} lo intenta${fallan + caen === 1 ? "" : "n"} y ninguno muerde a ${o.nombre}. ${r!.resumen} (${quedan(a)}).` };
}
const quedan = (p: Participante) => (p.bandada && p.bandada.hay > 0 ? `quedan ${p.bandada.hay}` : "no queda ninguno");

/** «murciélago de X». */
export function objetivoMurcielago(c: Combate, nombre: string): Participante | null {
  const de = /^murci[eé]lagos?\s+de\s+(.+)$/i.exec(nombre.trim())?.[1];
  const p = de && !buscarParticipante(c, nombre) ? buscarParticipante(c, de) : undefined;
  return p?.bandada && p.bandada.hay > 0 ? p : null;
}

/** «Un solo golpe elimina a uno». */
export function atacarMurcielago(c: Combate, nombreAtacante: string, dueño: Participante, opciones: { tecnica?: string; respuesta?: string }): ResultadoAtaque | { motivo: string } {
  const a = buscarParticipante(c, nombreAtacante);
  if (!a) return { motivo: `«${nombreAtacante}» no está en el combate.` };
  return conPendiente<ResultadoAtaque>(c, a, dueño, opciones, () => {
    const t = a.ultima;
    if (!t || dañoDe(t) <= 0) return { motivo: `${a.nombre} no ha lanzado ninguna técnica con Daño con la que atacar a un murciélago.` };
    const clave = `murciélago de ${dueño.nombre}`;
    const dados = t.golpesDados?.[clave] ?? 0;
    if (dados >= (t.golpes ?? 1)) return { motivo: `${t.nombre} ya ha golpeado a los murciélagos.` };
    t.golpesDados = { ...t.golpesDados, [clave]: dados + 1 };
    dueño.bandada!.hay -= 1;
    const suya = (c.pendientes ?? []).find((x) => x.atacante === dueño.nombre && x.tecnica.id === YOGYUU)?.tecnica.bandada;
    if (suya) suya.intentos = Math.min(suya.intentos, dueño.bandada!.hay);
    return { resumen: `${t.nombre} acaba con un murciélago de ${dueño.nombre} (${quedan(dueño)}).`, daño: 0, receptor: null, efectos: [] };
  });
}

/** Al empezar un turno: los que quedan vuelven a intentarlo; tras el tercero, se van. */
export function murcielagosDelTurno(c: Combate, respuesta?: string): string[] {
  const avisos: string[] = [];
  for (const p of c.participantes) {
    const b = p.bandada;
    if (!b) continue;
    b.turnos -= 1;
    if (b.turnos <= 0 || b.hay <= 0 || p.escapado || estaInconsciente(p)) {
      if (b.hay > 0) avisos.push(`Los murciélagos de ${p.nombre} (${b.tecnica.nombre}) se van.`);
      delete p.bandada;
      continue;
    }
    const suyo = controlaJugador(c, p);
    declararSinAccion(c, p, copia(b.tecnica, b.hay), respuesta, suyo);
    avisos.push(`${plural(b.hay)} de ${p.nombre} (${b.tecnica.nombre}, ${YOGYUU}) ${b.hay === 1 ? "puede" : "pueden"} volver a morder, uno a cada rival, sin gastar acción${b.turnos === 1 ? "; es su último turno" : ""}${suyo ? "" : " («fuera_de_alcance» si no van a por nadie)"}.`);
  }
  return avisos;
}

/** Kyūketsu Kōmori: la mitad de la Vida que ha perdido, para el invocador. */
export function chuparSangre(c: Combate, atq: Participante, obj: Participante, t: TecnicaLanzada, r: ResultadoAtaque, perdida: number): string | null {
  if (r.receptor !== obj.nombre || perdida <= 1 || !t.efectos.some((e) => normal(e.tipo).trim() === "la mitad cura al invocador")) return null;
  const de = quienPaga(c, atq);
  const cura = curar(de, Math.floor(perdida / 2));
  return `${de.nombre} recupera ${cura} PV con la sangre (${de.vida} / ${de.vidaMax}).`;
}
