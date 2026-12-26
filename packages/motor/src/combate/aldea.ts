/**
 * Combate: técnicas de aldea con una mecánica propia (Ivan, 22-12-2026: «Si» a las cinco propuestas).
 *
 * - Doton: Kage Bunshin a nivel 4 (KONDOT): un clon de barro que, al deshacerse, daña a quien lo
 *   destruye si está a 2 m o menos (un golpe cuerpo a cuerpo). Va en clones.ts.
 * - Koukiaru Taiyou a nivel 2 (SUNKAT): una llamarada por turno durante 3 turnos, contando el que
 *   la lanza. Las siguientes las declara el motor al empezar el turno, sin acción ni Chakra; cada una
 *   se enfrenta como cualquier ataque.
 * - Hari Jizou (GENHAR) a nivel 1 y 2: qué golpes para y, a nivel 1, el daño a quien toca el pelo.
 * - Jishin a nivel 5 (KUMDOT): su daño va solo a las barreras y muros de técnicas de quienes estén
 *   en 50 m, no a las personas. No se bloquea: se aplica al lanzarla.
 * - Kōtei No Ikari desde nivel 3 (KUMKAT): atraviesa a quien encuentra. Daño entero al primero de la
 *   línea; desde nivel 4, la mitad al segundo; a los demás, nada.
 * - «Inmovilización de 2 segundos» (Chidori Senbon, Chakra No Hari, Hari Jizou): si llega, durante
 *   esos segundos del turno siguiente no puede moverse ni esquivar; bloquear, sí (plan.ts; Ivan,
 *   22-12-2026; efecto «Inmovilizado unos segundos»).
 */
import { estaInconsciente, metrosDelante } from "./ataque.js";
import type { Combate, Participante, Pendiente, TecnicaLanzada } from "./base.js";
import { distanciaEntre } from "./posiciones.js";
import { buscarParticipante, esDaño, normal, valorDe } from "./preparar.js";
import { desactivarMantenida } from "./tecnicas.js";
import { sacudirMuros } from "./terreno.js";
import { apuntarAlDeclarar } from "./trayectoria.js";
import { ponerEnSuSegundo } from "./segundos.js";

const narrado = (t: TecnicaLanzada, re: RegExp) => t.efectos.some((e) => e.valor === null && re.test(normal(e.tipo).trim()));

// ---- Koukiaru Taiyou: una llamarada por turno ----

/** Turnos con llamarada, contando el del lanzamiento (Ivan, 22-12-2026). */
export const TURNOS_LLAMARADA = 3;

/** Va la primera en registrarTecnica: las llamaradas siguientes no llevan los bonos de un uso de esta. */
export function prepararLlamaradas(p: Participante, t: TecnicaLanzada): string[] {
  if (!narrado(t, /^una llamarada por turno$/)) return [];
  p.llamaradas = { tecnica: { ...t, efectos: t.efectos.map((e) => ({ ...e })) }, quedan: TURNOS_LLAMARADA - 1 };
  return [`${t.nombre}: esta llamarada y otra gratis en cada uno de los ${TURNOS_LLAMARADA - 1} turnos siguientes (las declara el motor; tú dices a quién van al resolverlas)`];
}

/** Un ataque que declara el motor al empezar el turno, sin acción ni Chakra (llamaradas, Doku Outsu). */
export function declararSinAccion(c: Combate, p: Participante, tecnica: TecnicaLanzada, respuesta?: string, opcional = false): Pendiente {
  apuntarAlDeclarar(c, p, tecnica);
  c.ultimoAtaque = (c.ultimoAtaque ?? 0) + 1;
  const x: Pendiente = { id: c.ultimoAtaque, atacante: p.nombre, tecnica, ...(respuesta ? { respuesta } : {}), ...(opcional ? { opcional: true as const } : {}), sola: true, resueltoContra: [] };
  c.pendientes = [...(c.pendientes ?? []), x];
  ponerEnSuSegundo(c, 1);
  return x;
}

/** Al empezar un turno: la llamarada de cada anillo encendido, como ataque pendiente. */
export function llamaradasDelTurno(c: Combate, respuesta?: string): string[] {
  const avisos: string[] = [];
  for (const p of c.participantes) {
    const l = p.llamaradas;
    if (!l) continue;
    if (p.escapado || estaInconsciente(p)) {
      delete p.llamaradas;
      continue;
    }
    l.quedan -= 1;
    const tecnica = { ...l.tecnica, efectos: l.tecnica.efectos.map((e) => ({ ...e })) };
    declararSinAccion(c, p, tecnica, respuesta);
    avisos.push(`El anillo de ${p.nombre} (${tecnica.nombre}) lanza otra llamarada, sin gastar acción ni Chakra: queda pendiente de resolver. ${l.quedan ? `Le queda ${l.quedan} más.` : "Es la última."}`);
    if (l.quedan <= 0) delete p.llamaradas;
  }
  return avisos;
}

// ---- Jishin: solo barreras y muros ----

const A_BARRERAS = /^de dano a estructuras y barreras$/;
/** Hasta dónde llega: «Terremoto de 50 m» (su descripción: a la redonda). */
const METROS_JISHIN = 50;

export function sacudirBarreras(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  const daño = valorDe(t.efectos, A_BARRERAS);
  if (!c || daño <= 0) return [];
  const notas: string[] = [];
  for (const q of c.participantes) {
    if (q === p || q.escapado || (p.pos && q.pos && distanciaEntre(p.pos, q.pos) > METROS_JISHIN + 0.05)) continue;
    const caen: string[] = [];
    // Muros y barreras lanzados (los que chocan) o mantenidos: pierden Resistencia. La misma técnica, una vez.
    const vistos = new Set<unknown>();
    for (const x of [q.reaccion, q.ultima, ...q.mantenidas]) {
      if (!x?.efectos || vistos.has(x.efectos) || /taijutsu/.test(normal("naturaleza" in x ? x.naturaleza : ""))) continue;
      vistos.add(x.efectos);
      const r = x.efectos.find((e) => (e.valor ?? 0) > 0 && /^de resistencia$/.test(normal(e.tipo).trim()));
      if (!r) continue;
      r.valor = Math.max(0, r.valor! - daño);
      caen.push(`${x.nombre} ${r.valor ? `se queda en ${r.valor} de Resistencia` : "se derrumba"}`);
      if (!r.valor && q.mantenidas.some((m) => m.id === x.id)) desactivarMantenida(q, x.id);
    }
    if (q.escudoArmas?.length) {
      for (const b of q.escudoArmas) {
        b.valor = Math.max(0, b.valor - daño);
        caen.push(`${b.tecnica} ${b.valor ? `se queda en ${b.valor}` : "se rompe"}`);
      }
      q.escudoArmas = q.escudoArmas.filter((b) => b.valor > 0);
    }
    if (q.escudoElemental) {
      q.escudoElemental = Math.max(0, q.escudoElemental - daño);
      caen.push(`su barrera contra ninjutsu elemental ${q.escudoElemental ? `se queda en ${q.escudoElemental}` : "se rompe"}`);
    }
    if (caen.length) notas.push(`${q.nombre}: ${[...new Set(caen)].join("; ")}`);
  }
  const enPie = sacudirMuros(c, p, METROS_JISHIN, daño);
  if (enPie.length) notas.push(`En el campo, ${enPie.join("; ")}`);
  return [`${t.nombre}: ${daño} de Daño a barreras y muros en ${METROS_JISHIN} m, sin dañar a las personas. ${notas.length ? notas.join(". ") : "Nadie tiene ninguno en pie."}`];
}

// ---- Kōtei No Ikari: entero, mitad y nada ----

/** Parte del daño para el primero, el segundo… o null si no atraviesa así. */
export function repartoAlAtravesar(t: TecnicaLanzada): number[] | null {
  if (narrado(t, /^al primero, mitad al segundo\b/)) return [1, 0.5];
  return narrado(t, /^al primero$/) ? [1] : null;
}

/** Cuántos hay antes que él en la línea; quien la ha esquivado no cuenta. */
function puestoEnLaLinea(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada): number {
  const dados = t.atravesados ?? [];
  if (!a.pos || !o.pos) return dados.filter((n) => n !== o.nombre).length;
  const primero = (c.pendientes ?? []).find((p) => p.tecnica === t)?.resueltoContra[0];
  const hacia = t.centro ?? (primero ? buscarParticipante(c, primero)?.pos : null) ?? o.pos;
  const largo = distanciaEntre(a.pos, hacia) || 1;
  const suyo = metrosDelante(a.pos, o.pos, hacia);
  return c.participantes.filter((q) => {
    if (q === a || q === o || !q.pos || q.escapado || t.libres?.includes(q.nombre)) return false;
    // Quien ya había caído no cuenta; a quien ha tumbado este mismo pulso, sí.
    if (estaInconsciente(q) && !dados.includes(q.nombre)) return false;
    const delante = metrosDelante(a.pos!, q.pos, hacia);
    const aparte = Math.abs((hacia.x - a.pos!.x) * (q.pos.y - a.pos!.y) - (hacia.y - a.pos!.y) * (q.pos.x - a.pos!.x)) / largo;
    return delante > 0 && delante < suyo && aparte <= (t.forma?.linea ?? 2) / 2 + 0.05;
  }).length;
}

/** Resuelve el golpe con la parte del daño que le toca por su puesto. */
export function alAtravesar<R extends { receptor: string | null; resumen: string }>(
  c: Combate,
  a: Participante | null | undefined,
  o: Participante | null | undefined,
  resolver: () => R | { motivo: string },
  nada: (resumen: string) => R,
): R | { motivo: string } {
  const t = a?.ultima;
  const partes = t ? repartoAlAtravesar(t) : null;
  if (!a || !o || !t || !partes) return resolver();
  const puesto = puestoEnLaLinea(c, a, o, t);
  const parte = partes[puesto] ?? 0;
  if (!parte) return nada(`${t.nombre} ya ha perdido la fuerza al atravesar a ${puesto === 1 ? "otro" : `${puesto} personas`} antes: a ${o.nombre} no le hace nada.`);
  const enteros = t.efectos;
  if (parte < 1) t.efectos = enteros.map((e) => (e.valor !== null && esDaño(e.tipo) ? { ...e, valor: Math.floor(e.valor * parte) } : e));
  try {
    const r = resolver();
    if (!("motivo" in r)) {
      const lista = r.receptor === o.nombre ? "atravesados" : "libres";
      t[lista] = [...new Set([...(t[lista] ?? []), o.nombre])];
      if (parte < 1) r.resumen = `${r.resumen} (Es el segundo de la línea: la mitad del daño.)`;
    }
    return r;
  } finally {
    t.efectos = enteros;
  }
}

// ---- Inmovilización de unos segundos ----

export const UNOS_SEGUNDOS = "Inmovilizado unos segundos";

/** Al cerrar el turno: los segundos del siguiente en los que no puede moverse ni esquivar. */
export function segundosQuePierde(p: Participante): string | null {
  const e = p.efectos.find((x) => x.nombre === UNOS_SEGUNDOS);
  delete p.segundosPerdidos;
  delete p.segundosDeHielo;
  if (!e) return null;
  p.segundosPerdidos = Math.min(3, e.valor);
  if (e.hielo) p.segundosDeHielo = true;
  p.efectos = p.efectos.filter((x) => x.nombre !== UNOS_SEGUNDOS);
  return `${p.nombre} sigue inmovilizado ${p.segundosPerdidos} s: este turno solo le quedan ${3 - p.segundosPerdidos} acciones de movimiento para moverse o esquivar; bloquear y atacar, como siempre.`;
}

// ---- Hari Jizou: el pelo que para golpes ----

export const PELO = "GENHAR";
export const esPelo = (t: TecnicaLanzada): boolean => t.id === PELO && t.nivel <= 2 && !t.variante;

/**
 * Lo que aguanta el Hari Jizou contra ese golpe: a nivel 1, solo lo que no gasta Chakra; a nivel 2,
 * también técnicas de nivel 1 y 2, con su «[MCCKx3] extra». Null si no es el pelo.
 */
export function resistenciaDelPelo(suya: TecnicaLanzada, t: TecnicaLanzada): number | null {
  if (!esPelo(suya)) return null;
  const conChakra = (t.coste ?? 0) > 0;
  if (conChakra && (suya.nivel < 2 || t.nivel > 2)) return 0;
  return valorDe(suya.efectos, /^(de resistencia( contra ataques sin chakra)?|extra)$/);
}
