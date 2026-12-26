/**
 * Combate: la gran ola del Kaihō Suishō (SUIT002R; Ivan, 23-12-2026: «como un muro que cubra una gran
 * zona del mapa y avance x metros cada turno»).
 *
 * Con agua suficiente, el jutsu se lanza como ola en vez de como chorro: frontal (5 m de radio de agua,
 * Suigen Kyōka) o en todas direcciones (terreno inundado). Es un muro de agua que avanza su Rango cada
 * turno y cada turno es un ataque contra todo el que pille en ese tramo, aliados incluidos.
 *
 * Decisiones de Claude: dura 3 turnos, con todo su daño, dos tercios y un tercio; el frente mide el doble
 * del radio del agua de la que sale, 40 m como mucho, y 4 m de alto; a cada uno le golpea una vez y, si
 * le llega al cuerpo, lo arrastra hasta donde acaba ese turno, más su Empuje por Presión; no pilla a
 * quien vuela ni a quien está subido a 4 m o más; un muro o una cúpula de jutsu cubre a quien tenga
 * detrás mientras aguante, y del escenario, lo que mida 4 m o más y no sea un árbol o una roca suelta;
 * se deshace si cae quien la lanzó. Con Mizukaze Uzu sale de un punto a distancia y arrastra hacia él.
 */
import { empujeDe, estaInconsciente, perderVida, type ResultadoAtaque } from "./ataque.js";
import type { Combate, OlaLanzada, Participante, Pendiente, TecnicaLanzada } from "./base.js";
import { conPendiente } from "./base.js";
import { declararSinAccion } from "./aldea.js";
import { INUNDADO, tamanoDelAgua } from "./fuentes.js";
import { dañoDe } from "./medidores.js";
import { distanciaPlana, empujar, rangoDe, type ElementoMapa } from "./posiciones.js";
import { buscarParticipante, normal } from "./preparar.js";
import { derribable, type Punto } from "./ruta.js";
import { formulaDe } from "./tecnicas.js";
import { golpearMuro, haciaDonde } from "./terreno.js";
import { enVuelo } from "./vuelo.js";

export const KAIHO = "SUIT002R";
const VORTICE = "SUIT203E";
export const CHORRO = "Chorro";
export const OLA_FRONTAL = "Ola frontal";
export const OLA_CIRCULAR = "Ola en todas direcciones";
/** Agua que pide la ola frontal (SUIT201E). */
const AGUA_FRONTAL = 5;
export const TURNOS_OLA = 3;
export const ALTO_OLA = 4;
const FRENTE_MAXIMO = 40;

const redondo = (n: number) => Math.round(n * 10) / 10 + 0;
const enMetros = (n: number) => String(redondo(n)).replace(".", ",");

/** Formas en las que se puede lanzar; la primera, si no se dice otra. */
export const formasDeOla = (id: string): string[] => (id === KAIHO ? [CHORRO, OLA_FRONTAL, OLA_CIRCULAR] : []);
export const esOla = (t: Pick<TecnicaLanzada, "id" | "variante">): boolean => t.id === KAIHO && [OLA_FRONTAL, OLA_CIRCULAR].includes(t.variante ?? "");
/** Metros a los que puede poner el centro del vórtice; 0 si la ola sale de él. */
export const alcanceDeVortice = (p: Participante): number => (p.especialidades?.includes(VORTICE) ? formulaDe(p, "MDESx2") : 0);

/** Por qué no puede lanzarlo como ola con el agua que hay. */
export function motivoOla(c: Combate, p: Participante, id: string, variante: string | undefined, dentro = 0): string | null {
  if (!esOla({ id, variante })) return null;
  if (!c.mapa || !p.pos) return "La gran ola necesita el escenario del combate: sin él, lánzalo como chorro.";
  const pide = variante === OLA_FRONTAL ? AGUA_FRONTAL : INUNDADO;
  // Las fuentes de Naizai Rensei se suman al agua que haya (manos.ts).
  const hay = tamanoDelAgua(c, p.pos) + dentro;
  if (hay >= pide - 0.05) return null;
  return `La ${variante!.toLowerCase()} necesita ${pide} m de radio de agua donde está ${p.nombre}, y ${hay ? `la suya mide ${enMetros(hay)}` : "no está en el agua"}.`;
}

/** Al lanzarla: de dónde sale, hacia dónde y cuánto ocupa. */
export function crearOla(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (!c?.mapa || !p.pos || !esOla(t)) return [];
  const avance = rangoDe(t);
  const circular = t.variante === OLA_CIRCULAR;
  const h = haciaDonde(c, p);
  const l = distanciaPlana(p.pos, h) || 1;
  t.ola = {
    desde: { x: p.pos.x, y: p.pos.y },
    ...(circular ? {} : { hacia: { x: (h.x - p.pos.x) / l, y: (h.y - p.pos.y) / l }, ancho: redondo(Math.min(FRENTE_MAXIMO, 2 * (tamanoDelAgua(c, p.pos) + (t.fuentes ?? 0)))) }),
    turno: 1,
    avance,
    hecho: 0,
    daño: dañoDe(t),
    hechos: [],
  };
  return [`${t.nombre}: ${describirOla(c, p.nombre, t.ola)}. Avanza ${enMetros(avance)} m cada turno, ${TURNOS_OLA} turnos, cada vez con menos fuerza; se deshace si cae ${p.nombre}`];
}

/** `centro` al lanzarla: hacia dónde va la frontal o, con Mizukaze Uzu, dónde se forma el vórtice. */
export function moverOla(c: Combate, p: Participante, t: TecnicaLanzada, punto: Punto): { resumen: string } | { motivo: string } {
  const ola = t.ola!;
  const l = distanciaPlana(ola.desde, punto);
  if (ola.hacia) {
    if (l < 0.1) return { motivo: `Con ${t.nombre}, «centro» es hacia dónde va la ola: di otro punto.` };
    ola.hacia = { x: (punto.x - ola.desde.x) / l, y: (punto.y - ola.desde.y) / l };
  } else {
    const alcance = alcanceDeVortice(p);
    if (!alcance) return { resumen: `${t.nombre} sale de ${p.nombre} en todas direcciones.` };
    const lejos = distanciaPlana(p.pos!, punto);
    if (lejos > alcance + 0.05) return { motivo: `Mizukaze Uzu forma el vórtice a ${enMetros(alcance)} m como mucho y ese punto está a ${enMetros(lejos)} m de ${p.nombre}.` };
    ola.desde = { x: punto.x, y: punto.y };
    ola.vortice = true;
  }
  return { resumen: `${t.nombre}: ${describirOla(c, p.nombre, ola)}.` };
}

const hasta = (o: OlaLanzada) => o.hecho + o.avance;

/** Metros que tiene que recorrer la ola para llegar a ese punto, y lo que se aparta del centro del frente. */
function tramo(o: OlaLanzada, q: Punto): { metros: number; aparte: number } {
  const v = { x: q.x - o.desde.x, y: q.y - o.desde.y };
  if (!o.hacia) return { metros: Math.hypot(v.x, v.y), aparte: 0 };
  return { metros: v.x * o.hacia.x + v.y * o.hacia.y, aparte: Math.abs(v.x * o.hacia.y - v.y * o.hacia.x) };
}

/** Ese punto está donde la ola pasa este turno. */
export function enLaOla(o: OlaLanzada, q: Punto): boolean {
  if ((q.z ?? 0) >= ALTO_OLA) return false;
  const { metros, aparte } = tramo(o, q);
  const detras = o.hacia ? metros <= o.hecho + (o.hecho ? 0.05 : 0) : o.hecho > 0 && metros <= o.hecho + 0.05;
  return !detras && metros <= hasta(o) + 0.05 && (!o.hacia || aparte <= o.ancho! / 2 + 0.05);
}

/** A quiénes pilla este turno y aún no han reaccionado. */
export function quedanEnOla(c: Combate, atacante: string, t: TecnicaLanzada, resueltos: string[]): string[] {
  return c.participantes
    .filter((q) => q.nombre !== atacante && q.pos && !q.escapado && !estaInconsciente(q) && !enVuelo(q) && !resueltos.includes(q.nombre) && !t.ola!.hechos.includes(q.nombre) && enLaOla(t.ola!, q.pos))
    .sort((a, b) => tramo(t.ola!, a.pos!).metros - tramo(t.ola!, b.pos!).metros)
    .map((q) => q.nombre);
}

function describirOla(c: Combate, de: string, o: OlaLanzada): string {
  const pilla = quedanEnOla(c, de, { ola: o } as TecnicaLanzada, []);
  const por = o.hacia ? `de (${enPunto(o, o.hecho)}) a (${enPunto(o, hasta(o))}), ${enMetros(o.ancho!)} m de frente` : `alrededor de (${redondo(o.desde.x)}, ${redondo(o.desde.y)}), de ${enMetros(o.hecho)} a ${enMetros(hasta(o))} m`;
  return `este turno pasa ${por}; pilla a ${pilla.join(" y a ") || "nadie"}`;
}
const enPunto = (o: OlaLanzada, m: number) => `${redondo(o.desde.x + o.hacia!.x * m)}, ${redondo(o.desde.y + o.hacia!.y * m)}`;

/** Para el narrador, en la lista de ataques pendientes. */
export const describirOlaPendiente = (c: Combate, x: Pendiente): string => ` (${describirOla(c, x.atacante, x.tecnica.ola!)}: contra cada uno, con su reacción)`;

/** Un obstáculo del escenario que no la frena: bajo, o un árbol o una roca suelta. */
export const cubiertoPorOla = (t: TecnicaLanzada, e: ElementoMapa): boolean => !!t.ola && !e.jutsu && e.tipo === "obstaculo" && ((e.altura ?? Infinity) < ALTO_OLA || derribable(e));

/** Quien la lanza, puesto donde nace la ola en línea con ese punto: así la paran los muros que haya entre los dos. */
function origen(o: OlaLanzada, q: Punto): Punto {
  if (!o.hacia) return { ...o.desde };
  const { metros } = tramo(o, q);
  return { x: q.x - o.hacia.x * metros, y: q.y - o.hacia.y * metros };
}

/** Lo que golpea: mide desde donde nació la ola, y el Empuje va con el arrastre. */
const golpeDe = (t: TecnicaLanzada): TecnicaLanzada => ({
  ...t,
  efectos: t.efectos.flatMap((e) => (empujeDe([e]) ? [] : [/^de (rango|alcance)$/.test(normal(e.tipo).trim()) ? { ...e, valor: Math.ceil(hasta(t.ola!)) + ALTO_OLA } : e])),
});

/** La ola contra uno: su golpe y, si le llega al cuerpo, el arrastre. */
export function resolverOla(c: Combate, a: Participante, o: Participante, p: Pendiente, defensa: string, opciones: { tecnica?: string; respuesta?: string }, resolver: () => ResultadoAtaque | { motivo: string }): ResultadoAtaque | { motivo: string } {
  const entera = p.tecnica;
  const ola = entera.ola!;
  if (!o.pos || !a.pos) return { motivo: `${entera.nombre}: ${o.nombre} no está en el mapa.` };
  if (defensa !== "fuera_de_alcance" && !quedanEnOla(c, a.nombre, entera, p.resueltoContra).includes(o.nombre)) {
    return { motivo: ola.hechos.includes(o.nombre) || p.resueltoContra.includes(o.nombre) ? `${entera.nombre} ya ha pasado por ${o.nombre}.` : `${entera.nombre} no pilla a ${o.nombre} este turno: ${describirOla(c, a.nombre, ola)}.` };
  }
  const { pos, mira } = a;
  const { metros } = tramo(ola, o.pos);
  const desde = origen(ola, o.pos);
  const parte = golpeDe(entera);
  p.tecnica = parte;
  a.pos = desde;
  let r: ResultadoAtaque | { motivo: string };
  try {
    r = conPendiente(c, a, o, opciones, resolver);
  } finally {
    a.pos = pos;
    a.mira = mira;
    // Lo que se ha dejado en los muros vale para los demás.
    if (parte.contraMuros) entera.contraMuros = parte.contraMuros;
    p.tecnica = entera;
    if (a.ultima === parte) a.ultima = entera;
  }
  if ("motivo" in r || r.receptor !== o.nombre) return r;
  const presion = empujeDe(entera.efectos);
  // El vórtice arrastra hacia su centro: se empuja desde el otro lado.
  const empuje = ola.vortice ? { metros: redondo(metros), desde: { x: 2 * o.pos.x - desde.x, y: 2 * o.pos.y - desde.y } } : { metros: redondo(hasta(ola) - metros) + presion, desde };
  const e = empujar(c, { ...a, pos: empuje.desde }, o, empuje.metros);
  if (!e) return r;
  if (e.daño) perderVida(o, e.daño);
  return {
    ...r,
    resumen: `${r.resumen} La ola lo arrastra: ${e.frase}; queda en (${o.pos.x}, ${o.pos.y}).`,
    daño: r.daño + e.daño,
    vidaReceptor: `${o.vida} / ${o.vidaMax}`,
    ...(estaInconsciente(o) ? { inconsciente: true } : {}),
  };
}

/** Al cerrar el turno: rompe los muros que ha pillado sin nadie detrás y dice qué olas siguen. */
export function olasAlFinal(c: Combate): { avisos: string[]; siguen: Pendiente[] } {
  const siguen = (c.pendientes ?? []).filter((x) => x.tecnica.ola);
  const avisos = siguen.flatMap((x) =>
    (c.mapa?.elementos ?? [])
      .filter((e) => e.jutsu?.resistencia !== undefined && e.jutsu.de !== x.atacante && x.tecnica.contraMuros?.[e.nombre] === undefined && enLaOla(x.tecnica.ola!, { x: e.x, y: e.y }))
      .map((e) => `${x.tecnica.nombre} choca contra ${e.nombre} con ${dañoDe(x.tecnica)} de daño: ${golpearMuro(c, e, dañoDe(x.tecnica))}.`),
  );
  return { avisos, siguen };
}

/** Al empezar el turno: las olas que siguen avanzan otro tramo, sin gastar acción ni Chakra. */
export function olasDelTurno(c: Combate, siguen: Pendiente[], respuesta?: string): string[] {
  return siguen.flatMap((x) => {
    const a = buscarParticipante(c, x.atacante);
    const o = x.tecnica.ola!;
    if (!a || a.escapado || estaInconsciente(a)) return [`${x.tecnica.nombre} se deshace: ${x.atacante} ya no la sostiene.`];
    if (o.turno >= TURNOS_OLA) return [`${x.tecnica.nombre} de ${a.nombre} pierde su fuerza y se deshace.`];
    const turno = o.turno + 1;
    const daño = Math.round((o.daño * (TURNOS_OLA + 1 - turno)) / TURNOS_OLA);
    const { contraMuros: _m, golpeados: _g, golpesDados: _d, ...resto } = x.tecnica;
    let puesto = false;
    const tecnica: TecnicaLanzada = {
      ...resto,
      ola: { ...o, turno, hecho: hasta(o), hechos: [...o.hechos, ...x.resueltoContra] },
      // El daño va en una sola línea: la primera lo lleva todo.
      efectos: x.tecnica.efectos.flatMap((e) => (/^de dano$/.test(normal(e.tipo).trim()) && e.valor !== null ? (puesto ? [] : ((puesto = true), [{ ...e, valor: daño }])) : [{ ...e }])),
    };
    delete tecnica.mejoraDaño;
    declararSinAccion(c, a, tecnica, respuesta);
    c.pendientes!.at(-1)!.alcanza = [];
    return [`${tecnica.nombre} (${tecnica.id}) de ${a.nombre} sigue avanzando, sin gastar acción ni Chakra, con ${daño} de Daño: ${describirOla(c, a.nombre, tecnica.ola!)}.${turno === TURNOS_OLA ? " Es su último turno." : ""}`];
  });
}

/** El contorno de lo que barre este turno: una franja, o un círculo si va en todas direcciones. */
export function zonaDeOla(o: OlaLanzada): { puntos: Punto[] } | { x: number; y: number; radio: number } {
  if (!o.hacia) return { x: redondo(o.desde.x), y: redondo(o.desde.y), radio: redondo(hasta(o)) };
  const u = o.hacia;
  const punto = (d: number, m: number) => ({ x: redondo(o.desde.x + u.x * d - u.y * m), y: redondo(o.desde.y + u.y * d + u.x * m) });
  const m = o.ancho! / 2;
  return { puntos: [punto(o.hecho, m), punto(hasta(o), m), punto(hasta(o), -m), punto(o.hecho, -m)] };
}
