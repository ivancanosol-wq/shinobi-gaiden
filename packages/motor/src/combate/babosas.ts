/**
 * Combate: las babosas de Katsuyu (Ivan, 21-12-2026: «vale»).
 *
 * - Katsuyu Bunretsu (INBA303E): reparte hasta [MCCKx1] babosas, una por aliado como mucho
 *   (Iryō Suraggu: «no se puede usar más de una babosa por persona»), a quienes diga el narrador
 *   en `aliados` (si no, a su bando, empezando por él). Cada una es un escudo de [CCK/4] que para
 *   daño antes que la Vida hasta gastarse; sin mantenimiento, duran hasta acabar el combate.
 * - Iryō Suraggu (INBA001R): con babosas repartidas, cura a distancia a cada uno que lleve una,
 *   una vez por lanzamiento, y la curación se divide entre ellos, como mínimo entre 4.
 */
import type { EfectoCalculado } from "../pasivas.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { buscarParticipante, delBandoPJ, normal } from "./preparar.js";
import { formulaDe } from "./tecnicas.js";

export const KATSUYU_BUNRETSU = "INBA303E";
export const IRYO_SURAGGU = "INBA001R";
export const BABOSA = "Babosa";
/** La curación de Iryō Suraggu se divide como mínimo entre 4. */
export const DIVISIONES_MINIMAS = 4;

const base = (id: string) => id.replace(/:.*$/, "");
/** Las babosas son del invocador, aunque las reparta su invocación. */
const dueñoDe = (c: Combate, p: Participante) => (p.invocador ? (buscarParticipante(c, p.invocador) ?? p) : p);
const portadores = (c: Combate, dueño: string) => c.participantes.filter((q) => q.efectos.some((e) => e.nombre === BABOSA && e.canalDe === dueño && e.valor > 0));

/** Al lanzar Katsuyu Bunretsu: una babosa a cada uno, hasta [MCCKx1]. */
export function repartirBabosas(c: Combate | undefined, p: Participante, t: TecnicaLanzada, aliados?: Participante[]): string[] {
  if (!c || base(t.id) !== KATSUYU_BUNRETSU) return [];
  const dueño = dueñoDe(c, p);
  const max = formulaDe(dueño, "MCCKx1");
  const absorbe = formulaDe(dueño, "CCK/4");
  const bando = c.participantes.filter((q) => !q.escapado && delBandoPJ(c, q) === delBandoPJ(c, p));
  const lista = (aliados?.length ? aliados : [dueño, ...bando.filter((q) => q !== dueño)]).slice(0, max);
  for (const q of lista) {
    q.efectos = q.efectos.filter((e) => !(e.nombre === BABOSA && e.canalDe === dueño.nombre));
    q.efectos.push({ nombre: BABOSA, valor: absorbe, nivel: null, turnos: null, origen: t.id, tecnica: t.nombre, canalDe: dueño.nombre });
  }
  const sobran = (aliados?.length ?? 0) > max ? ` (como mucho ${max}: el resto se queda sin babosa)` : "";
  return [`${t.nombre}: una babosa a ${lista.map((q) => q.nombre).join(", ")}${sobran}; cada una para ${absorbe} de daño antes que la Vida hasta gastarse y sirve de canal para Iryō Suraggu`];
}

/** Al recibir daño: la babosa lo para primero. Devuelve lo que queda y la frase. */
export function babosaPara(p: Participante, daño: number): { daño: number; frase?: string } {
  const b = p.efectos.find((e) => e.nombre === BABOSA && e.valor > 0);
  if (!b || daño <= 0) return { daño };
  const para = Math.min(b.valor, daño);
  b.valor -= para;
  if (b.valor <= 0) p.efectos = p.efectos.filter((e) => e !== b);
  return { daño: daño - para, frase: `la babosa para ${para} de daño${b.valor > 0 ? ` (le quedan ${b.valor})` : " y se deshace"}` };
}

/**
 * Iryō Suraggu con babosas repartidas: a quién puede curar y la curación ya dividida.
 * null si no hay babosas (cura como siempre).
 */
export function curaPorCanal(c: Combate, u: Participante, o: Participante): { efectos: EfectoCalculado[]; nota: string } | { motivo: string } | null {
  const t = u.ultima;
  if (!t || base(t.id) !== IRYO_SURAGGU) return null;
  const dueño = dueñoDe(c, u);
  const con = portadores(c, dueño.nombre);
  if (!con.length) return null;
  if (!con.includes(o)) return { motivo: `${o.nombre} no lleva ninguna babosa de ${dueño.nombre}: con las babosas repartidas, Iryō Suraggu solo cura a quien lleva una (${con.map((q) => q.nombre).join(", ")}).` };
  if (t.golpeados?.includes(o.nombre)) return { motivo: `${t.nombre} ya ha curado a ${o.nombre} en este lanzamiento.` };
  t.golpeados = [...(t.golpeados ?? []), o.nombre];
  const div = Math.max(DIVISIONES_MINIMAS, con.length);
  const efectos = t.efectos.map((e) => (e.valor !== null && /^(de )?(curacion|vida curada|salud curada)\b/.test(normal(e.tipo)) ? { ...e, valor: Math.floor(e.valor / div) } : e));
  return { efectos, nota: `la curación se divide entre ${div} (${con.length} con babosa, mínimo ${DIVISIONES_MINIMAS})` };
}
