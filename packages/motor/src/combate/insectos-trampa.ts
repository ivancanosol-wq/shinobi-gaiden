/**
 * Combate: los insectos de las trampas de los Aburame (rama 2; Ivan, 27-12-2026).
 *
 * - Se meten en una trampa suya ya puesta (trampas.ts), a su alcance: 1 acción y el Chakra de la técnica. Fuera de
 *   una trampa no se usan (`motivoInsectos`). Una trampa que solo vaya a llevar insectos se coloca con «Insectos».
 * - Jumon No Kikai (ABUR002R): 45 al meterlos y 35 al saltar. Pican a todos los de su Radio menos al Aburame:
 *   Infección, y mientras dure baja lo que haya elegido (Salud, Velocidad, Tenketsu o Sigilo) tantos puntos como
 *   Infección tenga (`envenenar`, `ajustarVeneno`). Con la forma «Activadores» no pican: disparan la trampa al
 *   detectar a un rival en su Radio, sin hilo ni pisarla, desde el mismo turno.
 * - La trampa que los lleva se cambia de sitio una vez por turno, gratis (`moverTrampa`).
 * - Kogeki Mushi (ABUR201E): 25 al meterlos. Al saltar atacan a todos los de la trampa y siguen con ellos, un ataque
 *   por turno, mientras se paguen 15; se acaban si les ganan o les empatan un choque (`picarOtraVez`, `trasPicar`).
 * - Jumon No Kansatsu (ABUR203E): los del Jumon, además, exploran su Radio alrededor de la trampa, sin coste. A quien esté
 *   ahí el Aburame lo sigue como un Ninken su rastro (rastro.ts), salvo que no distingue al verdadero de sus clones (Ivan,
 *   27-12-2026), y sabe al instante qué trampa salta en esa zona y por quién (`avisoDeTrampa`).
 * - Si al saltar el Aburame no está a su Rango, ha caído o no puede pagar, los insectos no actúan.
 */
import { declararSinAccion } from "./aldea.js";
import { aplicarEfecto, estaInconsciente, quitarEfecto, type Defensa, type ResultadoAtaque } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { distanciaEntre, type Punto } from "./posiciones.js";
import { encimaDe } from "./ruta.js";
import { buscarParticipante, normal, valorDe } from "./preparar.js";
import type { Trampa } from "./trampas.js";
import { formulaDe } from "./tecnicas.js";
import { KANSATSU } from "../kikaichu.js";

export const JUMON = "ABUR002R";
export const KOGEKI_MUSHI = "ABUR201E";
export const ACTIVADORES = "Activadores";
const VALORES = ["Salud", "Velocidad", "Tenketsu", "Sigilo"];
export const esDeTrampa = (id: string): boolean => id === JUMON || id === KOGEKI_MUSHI;
/** Una trampa sin más carga que los insectos que se le metan. */
export const soloInsectos = (lleva?: string): boolean => /^insectos$/.test(normal(lleva ?? "").trim());

/** Unos insectos dentro de una trampa. */
export interface InsectosDeTrampa {
  tecnica: TecnicaLanzada;
  /** Chakra al saltar (Jumon) o cada turno después (Kogeki Mushi). */
  porTurno: number;
  rango: number;
  radio: number;
  /** Lo que sus mejoras suman al Sigilo de la trampa. */
  sigilo: number;
  /** Orden en que se metieron. */
  n: number;
  dispara?: true;
}

const libres = (c: Combate, p: Participante, id: string): Trampa[] => (c.trampas ?? []).filter((t) => t.dueño === p.nombre && (t.carga === "kit" || t.carga === "tecnica") && !t.insectos?.some((x) => x.tecnica.id === id));
const llega = (p: Participante, rango: number, a: Punto) => !p.pos || distanciaEntre(p.pos, a) <= rango + 0.05;

/** Antes de pagar: hace falta una trampa suya donde meterlos. */
export function motivoInsectos(c: Combate, p: Participante, id: string): string | null {
  if (!esDeTrampa(id)) return null;
  const suyas = libres(c, p, id);
  if (!suyas.length) return `${p.nombre} no tiene ninguna trampa puesta donde meter esos insectos: solo se usan en trampas. Antes se coloca una con «trampa» (con «Insectos» si no va a llevar nada más).`;
  const rango = formulaDe(p, "[MCCKx10]");
  return suyas.some((t) => llega(p, rango, t)) ? null : `Las trampas de ${p.nombre} quedan a más de ${rango} m: no llega a meterles insectos.`;
}

/** Al lanzarla: van a la última trampa que ha puesto, o a la que diga `centro` (`cambiarDeTrampa`). */
export function meterInsectos(c: Combate | undefined, p: Participante, t: TecnicaLanzada, porTurno: number): string[] {
  if (!c || !esDeTrampa(t.id)) return [];
  const rango = valorDe(t.efectos, /^de rango$/) || formulaDe(p, "[MCCKx10]");
  const trampa = libres(c, p, t.id).filter((x) => llega(p, rango, x)).at(-1);
  if (!trampa) return [];
  const radio = valorDe(t.efectos, /^de radio de deteccion$/) || valorDe(t.efectos, /^de radio$/) || formulaDe(p, "[MCCKx1]");
  const sigilo = t.efectos.reduce((s, e) => s + (/^(de )?sigilo$/.test(normal(e.tipo).trim()) ? (e.valor ?? 0) : 0), 0);
  const dentro: InsectosDeTrampa = {
    tecnica: { ...t, suelta: true, efectos: t.efectos.filter((e) => !/^(de )?(rango|sigilo)$/.test(normal(e.tipo).trim())) },
    porTurno,
    rango,
    radio,
    sigilo,
    n: Math.max(0, ...(c.trampas ?? []).flatMap((x) => (x.insectos ?? []).map((i) => i.n))) + 1,
    ...(t.variante === ACTIVADORES ? { dispara: true as const } : {}),
  };
  // El daño y el veneno son de la trampa, no del lanzamiento.
  t.efectos = [{ valor: rango, tipo: "de Rango" }, { valor: radio, tipo: "de Radio" }];
  poner(trampa, dentro);
  return [frase(t, trampa, dentro)];
}

const frase = (t: TecnicaLanzada, x: Trampa, i: InsectosDeTrampa): string =>
  `${t.nombre}: los insectos entran en ${x.nombre} (n.º ${x.id}, Sigilo ${x.sigilo}). ${
    t.id === KOGEKI_MUSHI
      ? `Al saltar atacan a todos los que estén en ella y siguen cada turno, por ${i.porTurno} de Chakra`
      : `${i.dispara ? `La disparan cuando un rival pase a ${i.radio} m, sin hilo ni pisarla` : `Al saltar pican a todos los de ${i.radio} m a la redonda`}: ${i.porTurno} de Chakra en ese momento`
  }.`;

function poner(x: Trampa, i: InsectosDeTrampa): void {
  x.insectos = [...(x.insectos ?? []), i];
  x.sigilo += i.sigilo;
}

/** `centro` en usar_tecnica: la trampa que tiene más cerca ese punto. */
export function cambiarDeTrampa(c: Combate, p: Participante, t: TecnicaLanzada, punto: Punto): { resumen: string } | null {
  if (!esDeTrampa(t.id)) return null;
  const suyas = (c.trampas ?? []).filter((x) => x.dueño === p.nombre).flatMap((x) => (x.insectos ?? []).filter((i) => i.tecnica.id === t.id).map((i) => ({ x, i })));
  const ahora = suyas.sort((a, b) => b.i.n - a.i.n)[0];
  if (!ahora) return null;
  const { x, i } = ahora;
  const cerca = [x, ...libres(c, p, t.id).filter((y) => llega(p, i.rango, y))].sort((a, b) => distanciaEntre(a, punto) - distanciaEntre(b, punto))[0]!;
  if (cerca !== x) {
    x.insectos = x.insectos!.filter((y) => y !== i);
    x.sigilo -= i.sigilo;
    if (!x.insectos.length) delete x.insectos;
    poner(cerca, i);
  }
  return { resumen: frase(t, cerca, i) };
}

/** Los activadores vigilan más allá de la trampa: a cuántos metros la disparan. Null si no los lleva. */
export const radioQueVigilan = (t: Trampa): number | null => t.insectos?.find((i) => i.dispara)?.radio ?? null;

/** Puede dar la orden a esos insectos: en pie, a su Rango y con Chakra para pagarla. */
function motivoQuietos(dueño: Participante, t: Punto, i: InsectosDeTrampa): string | null {
  if (dueño.escapado || estaInconsciente(dueño)) return `${dueño.nombre} no puede darles la orden`;
  if (!llega(dueño, i.rango, t)) return `la trampa queda a más de ${i.rango} m de ${dueño.nombre}`;
  return i.tecnica.id === JUMON && dueño.chakra <= i.porTurno ? `a ${dueño.nombre} no le llega el Chakra (${i.porTurno})` : null;
}

/** Jumon No Kansatsu: las trampas desde las que exploran los insectos de `p`, y a cuántos metros. */
export const zonasDeKansatsu = (c: Combate, p: Participante): { trampa: Trampa; radio: number }[] =>
  !p.especialidades?.includes(KANSATSU) || p.escapado || estaInconsciente(p)
    ? []
    : (c.trampas ?? []).flatMap((trampa) => {
        const i = trampa.dueño === p.nombre && trampa.insectos?.find((x) => x.tecnica.id === JUMON);
        return i && llega(p, i.rango, trampa) ? [{ trampa, radio: i.radio }] : [];
      });

/** Los insectos de `a`, o los de su dueño si es un clon suyo, tienen localizado a `o`. */
export function loDetectanInsectos(c: Combate, a: Participante, o: Participante): Participante | undefined {
  const p = (a.invocador && buscarParticipante(c, a.invocador)) || a;
  return o.pos && zonasDeKansatsu(c, p).some((z) => distanciaEntre(z.trampa, o.pos!) <= z.radio + 0.05) ? p : undefined;
}

/** Para el narrador: lo que detectan ahora mismo en cada zona. */
export const loQueExploran = (c: Combate): string[] =>
  c.participantes.flatMap((p) =>
    zonasDeKansatsu(c, p).map(({ trampa, radio }) => {
      const hay = c.participantes.filter((q) => q !== p && q.pos && !q.escapado && distanciaEntre(trampa, q.pos) <= radio + 0.05).length;
      return `Jumon No Kansatsu de ${p.nombre}, a ${radio} m de ${trampa.nombre} (n.º ${trampa.id}): conoce el terreno (desniveles, obstáculos, suelo inestable) y nota ${hay ? `${hay} ser${hay > 1 ? "es" : ""} vivo${hay > 1 ? "s" : ""}, por dónde y cuántos, sin saber si son amigos` : "que no hay nadie"}.`;
    }),
  );

/** Salta una trampa, de quien sea: lo que saben al instante los Aburame que tienen insectos alrededor. */
export function avisoDeTrampa(c: Combate, t: Trampa, victima: string): string[] {
  return c.participantes.flatMap((p) => {
    if (!zonasDeKansatsu(c, p).some((z) => distanciaEntre(z.trampa, t) <= z.radio + 0.05)) return [];
    const n = c.participantes.filter((q) => q !== p && q.pos && !q.escapado && distanciaEntre(q.pos, t) <= t.radio + 0.05).length;
    return [`Jumon No Kansatsu: ${p.nombre} sabe al instante que ha saltado ${t.nombre} por ${victima}${n > 1 ? ` y que son ${n}` : ""}.`];
  });
}

/** Los activadores, si pueden dispararla: con lo que cuesta. */
export function dispararConInsectos(c: Combate, t: Trampa): string | null {
  const dueño = buscarParticipante(c, t.dueño);
  const i = t.insectos?.find((x) => x.dispara);
  // Kikai Hyouji: los enjambres propios la disparan gratis.
  if (dueño && !i && t.enjambres) return `Los enjambres de ${dueño.nombre} lo detectan y disparan ${t.nombre}.`;
  if (!dueño || !i || motivoQuietos(dueño, t, i)) return null;
  dueño.chakra -= i.porTurno;
  return `Los insectos de ${dueño.nombre} lo detectan y disparan ${t.nombre} (${i.porTurno} de Chakra).`;
}

/** Al saltar: cada carga de insectos ataca a los que pilla. `sinVerla`: quien no la vio venir. */
export function saltanInsectos(c: Combate, t: Trampa, sinVerla?: string, respuesta?: string): string[] {
  const dueño = buscarParticipante(c, t.dueño);
  if (!dueño) return [];
  return (t.insectos ?? [])
    .filter((i) => !i.dispara)
    .map((i) => {
      const { tecnica } = i;
      const no = motivoQuietos(dueño, t, i);
      if (no) return `${tecnica.nombre}: los insectos no actúan, ${no}.`;
      const jumon = tecnica.id === JUMON;
      const radio = jumon ? i.radio : Math.max(t.radio, i.radio);
      const pilla = c.participantes.filter((q) => q !== dueño && q.pos && !q.escapado && !estaInconsciente(q) && distanciaEntre(q.pos, t) <= radio + 0.05).map((q) => q.nombre);
      if (jumon) dueño.chakra -= i.porTurno;
      if (!pilla.length) return `${tecnica.nombre}: los insectos salen y no pillan a nadie.`;
      atacar(c, dueño, { ...tecnica, centro: { x: t.x, y: t.y, ...(t.z ? { z: t.z } : {}) }, ...(sinVerla ? { noLaVen: [sinVerla] } : {}) }, pilla, respuesta);
      if (!jumon) {
        dueño.picadores = { tecnica, sobre: pilla };
        dueño.mantenidas = [...dueño.mantenidas.filter((m) => m.id !== KOGEKI_MUSHI), { id: KOGEKI_MUSHI, nombre: tecnica.nombre, porTurno: i.porTurno, nivel: tecnica.nivel, desde: c.turno }];
      }
      return `${tecnica.nombre}${jumon ? ` (${i.porTurno} de Chakra)` : ""}: los insectos van a por ${pilla.join(" y ")}: resuélvelo contra cada uno (resolver_ataque, atacante ${dueño.nombre}, tecnica ${tecnica.id})${sinVerla ? `; ${sinVerla} no los vio y no puede defenderse` : ""}.`;
    });
}

function atacar(c: Combate, dueño: Participante, t: TecnicaLanzada, a: string[], respuesta?: string): void {
  declararSinAccion(c, dueño, { ...t, efectos: t.efectos.map((e) => ({ ...e })) }, respuesta).alcanza = [...a];
}

/** Al empezar un turno, ya cobrado el anterior: los del Kogeki Mushi que siguen encima. */
export function picarOtraVez(c: Combate, respuesta?: string): string[] {
  const avisos: string[] = [];
  for (const p of c.participantes) {
    const k = p.picadores;
    if (!k) continue;
    const quedan = k.sobre.filter((n) => {
      const q = buscarParticipante(c, n);
      return q && !q.escapado && !estaInconsciente(q);
    });
    if (p.escapado || estaInconsciente(p) || !quedan.length || !p.mantenidas.some((m) => m.id === KOGEKI_MUSHI)) {
      dejarDePicar(p);
      continue;
    }
    k.sobre = quedan;
    // Ya encima de ellos: no salen de un centro.
    const { efectos, ...resto } = k.tecnica;
    atacar(c, p, { ...resto, efectos: efectos.filter((e) => e.tipo !== "de Radio") }, quedan, respuesta);
    avisos.push(`Los insectos de ${p.nombre} (${k.tecnica.nombre}, ${KOGEKI_MUSHI}) vuelven a atacar a ${quedan.join(" y ")}, sin gastar acción. Se los quita quien les iguale o supere el daño en un choque.`);
  }
  return avisos;
}
function dejarDePicar(p: Participante): void {
  delete p.picadores;
  p.mantenidas = p.mantenidas.filter((m) => m.id !== KOGEKI_MUSHI);
}

/** Tras resolverse: el veneno del Jumon, o los del Kogeki que caen en un choque. */
export function trasPicar(atq: Participante, obj: Participante, t: TecnicaLanzada, defensa: Defensa, r: ResultadoAtaque): string | null {
  if (t.id === KOGEKI_MUSHI && atq.picadores && defensa === "choque" && r.receptor !== obj.nombre) {
    dejarDePicar(atq);
    return `Los insectos de ${atq.nombre} mueren: ya no atacan más.`;
  }
  if (t.id !== JUMON || r.receptor !== obj.nombre || !VALORES.includes(t.variante ?? "")) return null;
  const inf = infeccion(obj);
  if (!inf) return null;
  aplicarEfecto(obj, { nombre: `Reducción de ${t.variante}`, valor: inf, nivel: null, turnos: null, origen: JUMON, tecnica: t.nombre, mientras: "Infección" });
  return `El veneno le baja ${inf} de ${t.variante}, lo mismo que su Infección, hasta que se cure.`;
}

const infeccion = (p: Participante): number => p.efectos.find((e) => e.nombre === "Infección")?.valor ?? 0;

/** Sube y baja con la Infección, y se va con ella. */
export function ajustarVeneno(p: Participante): void {
  const inf = infeccion(p);
  for (const e of p.efectos.filter((x) => x.origen === JUMON && x.mientras === "Infección" && x.valor !== inf)) {
    quitarEfecto(p, e);
    p.efectos = p.efectos.filter((x) => x !== e);
    if (inf) aplicarEfecto(p, { ...e, valor: inf });
  }
}

/** Cambiar de sitio una trampa con insectos del Jumon, sin volver a instalarla: gratis, una vez por turno. */
export function moverTrampa(c: Combate, nombre: string, id: number, punto: Punto): { motivo: string } | { resumen: string } {
  const p = buscarParticipante(c, nombre);
  const t = (c.trampas ?? []).find((x) => x.id === id && x.dueño === p?.nombre);
  if (!p || !t) return { motivo: `${nombre} no tiene la trampa n.º ${id}.` };
  const i = t.insectos?.find((x) => x.tecnica.id === JUMON);
  if (!i) return { motivo: `${t.nombre} no lleva insectos del Jumon No Kikai: no se puede cambiar de sitio.` };
  if (t.movida === c.turno) return { motivo: `${t.nombre} ya ha cambiado de sitio este turno.` };
  if (!llega(p, i.rango, t) || !llega(p, i.rango, punto)) return { motivo: `Los insectos solo la mueven a ${i.rango} m o menos de ${p.nombre}.` };
  const { x, y } = t;
  delete t.z;
  Object.assign(t, encimaDe(c.mapa?.elementos ?? [], punto), { movida: c.turno });
  const corre = (q: Punto): Punto => ({ ...q, x: Math.round((q.x + t.x - x) * 10) / 10, y: Math.round((q.y + t.y - y) * 10) / 10 });
  if (t.hilo) t.hilo = { desde: corre(t.hilo.desde), hasta: corre(t.hilo.hasta) };
  return { resumen: `Los insectos de ${p.nombre} llevan ${t.nombre} de (${x}, ${y}) a (${t.x}, ${t.y}).` };
}
