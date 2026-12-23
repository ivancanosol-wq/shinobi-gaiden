/**
 * Combate: técnicas de clanes de NPC que quedaban sueltas (Ivan, 23-12-2026: «sigamos por ahí»),
 * con los patrones que ya existen:
 * - Funshashiki Kasoku Kōgeki (TENB102E): «si impacta en la cabeza, aturde 3 segundos». Acierta en la
 *   cabeza con un crítico, como el veneno de Enjō en los ojos, y son 3 segundos de movimiento (aldea.ts).
 * - Ai Samui (NAGA003R): la extremidad queda incapacitada 1 turno y la zona, frágil: +20 % de daño.
 * - Hebi No Okurimono (NAGA101B): ventaja al liberarse (comparativas.ts). Nan No Kaizō alarga los golpes (materiales.ts).
 * - Chakura No Saisei (SHII201E): sus aliados recuperan Chakra al cerrar 3 turnos.
 * - Shokyou No Kaihi (SHII202E): con Butou-Ka activo, quien baila tiene la misma Resistencia.
 * - Bakuretsu Hyouzankuzushi (HYOT202E): rompe hielo de hasta [CCKx1] de Resistencia.
 * - Sumi Bunshin (EMAK202E): un clon. Sumigasumi: una cortina que lo oculta y, si ataca sin que lo vean, más Daño.
 * - Kekkaimon Gofuu Jutsu (TENR303E): cuatro muros que cierran 80×80 m, hasta el final del combate; 80 de Chakra por
 *   participante. Los 10 m de alto, propuestos a Ivan (23-12-2026).
 *
 * Decisiones de Claude: la fragilidad dura los 2 turnos en que la zona sigue tocada y cuenta para
 * cualquier golpe, porque el motor no sabe dónde da cada uno; la cortina de tinta es humo de 5 m
 * alrededor del usuario; romper hielo es todo o nada.
 */
import { sacudirMuros } from "./terreno.js";
import { esCritico } from "../dados.js";
import { UNOS_SEGUNDOS } from "./aldea.js";
import { aplicarEfecto, type ResultadoAtaque } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { distanciaEntre, type Punto } from "./posiciones.js";
import { atributosEnCombate, delBandoPJ, modDe, normal, valorDe } from "./preparar.js";
import { pagarChakra } from "./senjutsu.js";
import { desactivarMantenida, ponerNube } from "./tecnicas.js";

export const FRAGIL = "Zona frágil";
const REGENERACION = "Chakra que recupera";
const HIELO = "HYOT202E";
/** Rango de una especialidad de nivel 3 (escala aprobada por Ivan, 22-12-2026). */
const METROS_HIELO = 25;
const SAISEI = "SHII201E";
const KAIHI = "SHII202E";
const BUTOU_KA = "SHII002R";
const TINTA = "EMAK202E";
export const PUERTAS = "TENR303E";
const ALTO_PUERTAS = 10;
const TURNOS_CORTINA = 4;
const RADIO_CORTINA = 5;

/** Al lanzarlas. */
export function lanzarSueltasNPC(c: Combate | undefined, p: Participante, t: TecnicaLanzada, aliados?: Participante[]): string[] {
  const variante = normal(t.variante ?? "").trim();
  if (t.id === TINTA && variante === "sumi bunshin") {
    p.clones = { tecnica: t.nombre, cantidad: 1 };
    return [`${p.nombre} tiene un clon de tinta: se ataca con resolver_ataque y objetivo «clon de ${p.nombre}»`];
  }
  // Hebi No Okurimono: 5; desde nivel 2, 10; en nivel 4, 15. Lo que se alarga el cuerpo, igual.
  if (t.id === "NAGA101B") {
    const n = Math.max(t.nivel, t.nivelArbol ?? 0);
    t.efectos = t.efectos.map((e) => (e.valor === 5 ? { ...e, valor: n >= 4 ? 15 : n >= 2 ? 10 : 5 } : e));
    return [];
  }
  if (!c) return [];
  if (t.id === TINTA) return ponerNube(c, p, { tipo: "humo", tecnica: "Sumigasumi No Jutsu", origen: TINTA, turnos: TURNOS_CORTINA, nivel: t.nivel, mantenida: true, ...(p.pos ? { centro: { ...p.pos }, radio: RADIO_CORTINA } : {}) });
  if (t.id === SAISEI) {
    const valor = valorDe(t.efectos, /^de regeneracion de chakra por turno a aliados$/);
    const a = (aliados?.length ? aliados : c.participantes.filter((x) => !x.escapado && delBandoPJ(c, x) === delBandoPJ(c, p))).filter((x) => x !== p);
    for (const q of a) {
      q.efectos = q.efectos.filter((e) => !(e.nombre === REGENERACION && e.origen === SAISEI));
      q.efectos.push({ nombre: REGENERACION, valor, nivel: null, turnos: 3, origen: SAISEI, tecnica: t.nombre, de: p.nombre });
    }
    return a.length ? [`${t.nombre}: ${a.map((x) => x.nombre).join(", ")} recupera${a.length > 1 ? "n" : ""} ${valor} de Chakra al cerrar cada turno, 3 turnos`] : [`${t.nombre}: no hay ningún aliado que la oiga`];
  }
  if (t.id === KAIHI) {
    const valor = valorDe(t.efectos, /^de resistencia$/);
    const bailan = p.mantenidas.some((m) => m.id === BUTOU_KA) ? c.participantes.filter((q) => q !== p && q.efectos.some((e) => e.origen === BUTOU_KA && e.de === p.nombre)) : [];
    for (const q of bailan) q.escudo = (q.escudo ?? 0) + valor;
    return bailan.map((q) => `Con Butou-Ka activo, ${q.nombre} tiene ${valor} de Resistencia al daño`);
  }
  if (t.id === PUERTAS) return cerrarPuertas(c, p, t, aliados);
  return t.id === HIELO ? romperHielo(c, p, t) : [];
}

/** Los cuatro muros: norte, sur, este y oeste, a la mitad del lado de su centro. */
const MUROS = [["norte", 0, 1], ["sur", 0, -1], ["este", 1, 0], ["oeste", -1, 0]] as const;
const nombreMuro = (p: Participante, lado: string) => `Puerta ${lado} de ${p.nombre}`;

/** Kekkaimon Gofuu Jutsu: hacen falta cuatro; los que falten son clones y los paga el usuario. */
function cerrarPuertas(c: Combate, p: Participante, t: TecnicaLanzada, aliados?: Participante[]): string[] {
  const cada = t.coste ?? 80;
  const otros = [...new Set((aliados ?? []).filter((x) => x !== p))].slice(0, 3);
  for (const q of otros) pagarChakra(q, cada);
  const clones = 3 - otros.length;
  if (clones) pagarChakra(p, cada * clones);
  const paga = [...otros.map((q) => `${q.nombre} paga ${cada} de Chakra`), ...(clones ? [`${p.nombre} paga ${cada * clones} más por ${clones} clon${clones > 1 ? "es" : ""}`] : [])].join(", ");
  if (!c.mapa || !p.pos) return [`${t.nombre}: ${paga}. Sin escenario no hay dónde poner las puertas: primero escenario`];
  const lado = valorDe(t.efectos, /^de metros de barrera$/);
  const { x, y } = p.pos;
  c.mapa.elementos = c.mapa.elementos.filter((e) => !MUROS.some(([l]) => e.nombre === nombreMuro(p, l)));
  for (const [l, dx, dy] of MUROS) c.mapa.elementos.push({ nombre: nombreMuro(p, l), tipo: "obstaculo", x: x + (dx * lado) / 2, y: y + (dy * lado) / 2, ancho: dx ? 1 : lado, largo: dy ? 1 : lado, altura: ALTO_PUERTAS });
  return [`${t.nombre}: ${paga}. Cuatro puertas de ${ALTO_PUERTAS} m de alto cierran ${lado}×${lado} m alrededor de (${x}, ${y}) (con centro, donde diga)`];
}

/** Con `centro`, las puertas se levantan alrededor de ese punto. */
export function moverPuertas(c: Combate, p: Participante, t: TecnicaLanzada, punto: Punto): string {
  const lado = valorDe(t.efectos, /^de metros de barrera$/);
  for (const [l, dx, dy] of MUROS) {
    const e = c.mapa?.elementos.find((x) => x.nombre === nombreMuro(p, l));
    if (e) Object.assign(e, { x: punto.x + (dx * lado) / 2, y: punto.y + (dy * lado) / 2 });
  }
  return `Las cuatro puertas cierran ${lado}×${lado} m alrededor de (${punto.x}, ${punto.y}).`;
}

/** Barreras de hielo de los demás, lanzadas o mantenidas, que no aguanten más de su valor. */
function romperHielo(c: Combate, p: Participante, t: TecnicaLanzada): string[] {
  const hasta = valorDe(t.efectos, /^de resistencia que rompe$/);
  const caen: string[] = [];
  const aguantan: string[] = [];
  for (const q of c.participantes) {
    if (q === p || q.escapado || (p.pos && q.pos && distanciaEntre(p.pos, q.pos) > METROS_HIELO + 0.05)) continue;
    const vistos = new Set<unknown>();
    for (const x of [q.reaccion, q.ultima, ...q.mantenidas]) {
      if (!x?.efectos || vistos.has(x.efectos) || !/^HYO[TU]/.test(x.id)) continue;
      vistos.add(x.efectos);
      const r = x.efectos.find((e) => (e.valor ?? 0) > 0 && /^de resistencia$/.test(normal(e.tipo).trim()));
      if (!r) continue;
      if (r.valor! > hasta) {
        aguantan.push(`${x.nombre} de ${q.nombre} aguanta (${r.valor})`);
        continue;
      }
      r.valor = 0;
      caen.push(`${x.nombre} de ${q.nombre} se rompe`);
      if (q.mantenidas.some((m) => m.id === x.id)) desactivarMantenida(q, x.id);
    }
  }
  caen.push(...sacudirMuros(c, p, METROS_HIELO, hasta, true));
  return [`${t.nombre}: rompe el hielo de hasta ${hasta} de Resistencia a ${METROS_HIELO} m. ${[...caen, ...aguantan].join("; ") || "Nadie tiene ninguna barrera de hielo en pie"}`];
}

/** Tras un golpe resuelto: el que da en la cabeza aturde. */
export function aturdir(obj: Participante, t: TecnicaLanzada, r: ResultadoAtaque, perdida: number): string | null {
  const segundos = valorDe(t.efectos, /^de segundos de aturdimiento$/);
  if (!segundos || r.receptor !== obj.nombre || perdida <= 0 || r.dado === undefined || !esCritico(r.dado)) return null;
  aplicarEfecto(obj, { nombre: UNOS_SEGUNDOS, valor: segundos, nivel: null, turnos: null, origen: t.id, tecnica: t.nombre });
  return `El golpe le da en la cabeza: ${obj.nombre} queda aturdido ${segundos} segundos, y el turno que viene no puede moverse ni esquivar.`;
}

/** Ai Samui: la zona petrificada recibe más. */
export const conFragilidad = (p: Participante, daño: number): number => {
  const mas = Math.max(0, ...p.efectos.filter((e) => e.nombre === FRAGIL).map((e) => e.valor));
  return daño > 0 ? Math.floor((daño * (100 + mas)) / 100) : daño;
};

/** Sumigasumi: «si sigue oculto, su siguiente ataque tiene +[MDESx1]»: el que el rival no ha visto venir. */
export const dañoTrasLaTinta = (atq: Participante, obj: Participante): number =>
  obj.sorpresa?.de === atq.nombre && atq.mantenidas.some((m) => m.id === TINTA) ? modDe(atributosEnCombate(atq), "DES") : 0;

/** Chakura No Saisei, al cerrar el turno. */
export const chakraDeAliado = (p: Participante): number => p.efectos.filter((e) => e.nombre === REGENERACION).reduce((s, e) => s + e.valor, 0);
