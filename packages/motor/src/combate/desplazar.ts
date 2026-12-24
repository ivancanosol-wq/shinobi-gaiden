/**
 * Combate: técnicas que reaparecen en otro sitio (Ivan, 24-12-2026: que muevan de verdad). Donde diga `centro`, sin
 * gastar movimiento y a través de lo que haya en medio, también de muros y cúpulas. Los metros son los de su Efecto,
 * sin pasar del máximo que da su texto.
 *
 * - Nunogakure (MAKI301E) se lleva a los aliados que estén a 2 m, y nadie puede reaparecer a menos de 10 m de un enemigo.
 *
 * Decisiones de Claude: quien no puede moverse tampoco reaparece; los 3 segundos de Nunogakure y de Kerumi
 * Dasshutsu Suru son su turno, sin gastar más acciones; Shikigami No Mai reaparece una vez, donde junta sus papeles.
 */
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { alMoverse } from "./gases.js";
import { resolverCaidas } from "./huecos.js";
import { ajustarEscena } from "./medidores.js";
import { distanciaEntre, motivoNoSeMueve, type Punto } from "./posiciones.js";
import { buscarParticipante, delBandoPJ, normal } from "./preparar.js";
import { asentar } from "./ruta.js";

interface Salto {
  maximo: number;
  /** Metros a los que se lleva a sus aliados. */
  conAliados?: number;
  /** Lo más cerca de un enemigo que puede aparecer. */
  lejosDeEnemigos?: number;
}
const SALTOS: Record<string, Salto> = {
  IBUR102E: { maximo: 30 }, // Kerumi Dasshutsu Suru
  RYOT203E: { maximo: 30 }, // Jinton: Chiri No Shunpo
  ORIG203E: { maximo: 150 }, // Shikigami No Mai
  JINS102E: { maximo: 20 }, // Migawari
  MAKI301E: { maximo: 40, conAliados: 2, lejosDeEnemigos: 10 }, // Nunogakure No Jutsu
};
const DISTANCIA = /^de (distancia( de desplazamiento)?|radio de dispersion)$/;

/** Metros a los que reaparece con esa técnica; 0 si no es de estas. */
export function metrosDeSalto(t: Pick<TecnicaLanzada, "id" | "efectos">): number {
  const s = SALTOS[t.id];
  return s ? Math.min(s.maximo, t.efectos.find((e) => DISTANCIA.test(normal(e.tipo).trim()))?.valor ?? s.maximo) : 0;
}

export const avisoDeSalto = (t: TecnicaLanzada): string[] => (metrosDeSalto(t) ? [`reaparece a ${metrosDeSalto(t)} m como mucho, donde diga «centro», sin gastar movimiento`] : []);

const redondo = (n: number) => Math.round(n * 10) / 10;

/** Deja a p en ese punto sin recorrer lo de en medio: suelta a quien tuviera trabado. */
export function poner(c: Combate, p: Participante, punto: Punto): void {
  p.pos = asentar(c.mapa?.elementos ?? [], punto);
  const pareja = p.entablado ? buscarParticipante(c, p.entablado) : undefined;
  for (const x of [p, pareja]) {
    if (!x) continue;
    x.entablado = null;
    x.ventajaEntablado = false;
  }
}

/** `centro` de estas técnicas. */
export function saltar(c: Combate, p: Participante, t: TecnicaLanzada, punto: Punto): { resumen: string } | { motivo: string } {
  const s = SALTOS[t.id]!;
  const metros = metrosDeSalto(t);
  if (!c.mapa || !p.pos) return { motivo: "Sin escenario no hay a dónde ir." };
  if (t.saltado) return { motivo: `${p.nombre} ya ha reaparecido con ${t.nombre}.` };
  const no = motivoNoSeMueve(p);
  if (no) return { motivo: no };
  const desde = p.pos;
  const lejos = distanciaEntre(desde, punto);
  if (lejos > metros + 0.05) return { motivo: `Con ${t.nombre} reaparece a ${metros} m como mucho, y ese punto está a ${redondo(lejos)} m.` };
  const vivos = c.participantes.filter((q) => q.pos && !q.escapado);
  const van = [p, ...(s.conAliados ? vivos.filter((q) => q !== p && delBandoPJ(c, q) === delBandoPJ(c, p) && !motivoNoSeMueve(q) && distanciaEntre(q.pos!, desde) <= s.conAliados! + 0.05) : [])];
  const sitios = van.map((q) => ({ q, a: { x: redondo(punto.x + q.pos!.x - desde.x), y: redondo(punto.y + q.pos!.y - desde.y), ...(q === p && punto.z ? { z: punto.z } : {}) } }));
  for (const { a } of sitios) {
    if (vivos.some((q) => !van.includes(q) && distanciaEntre(q.pos!, a) < 0.5)) return { motivo: "Ahí ya hay alguien: di un punto libre a su lado." };
    const cerca = s.lejosDeEnemigos ? vivos.find((q) => delBandoPJ(c, q) !== delBandoPJ(c, p) && distanciaEntre(q.pos!, a) < s.lejosDeEnemigos!) : undefined;
    if (cerca) return { motivo: `Con ${t.nombre} no puede aparecer a menos de ${s.lejosDeEnemigos} m de un enemigo, y ahí ${cerca.nombre} está a ${redondo(distanciaEntre(cerca.pos!, a))} m.` };
  }
  for (const { q, a } of sitios) poner(c, q, a);
  t.saltado = true;
  alMoverse(c);
  const cae = resolverCaidas(c);
  for (const q of c.participantes) ajustarEscena(c, q);
  return { resumen: [`${t.nombre}: ${p.nombre} reaparece en (${p.pos.x}, ${p.pos.y})${van.length > 1 ? `, con ${van.slice(1).map((q) => q.nombre).join(", ")}` : ""}.`, ...cae].join(" ") };
}
