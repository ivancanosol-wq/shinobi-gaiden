/**
 * Combate: el virus de los murciélagos (Gaidoku Kanshou, INMU002R, y Akumu Kansen, INMU201E).
 *
 * Mientras el invocador mantiene Gaidoku Kanshou, cada mordedura de sus murciélagos que hace daño
 * infecta: 2 turnos con menos Fuerza y perdiendo Chakra al cerrar cada uno. Con Akumu Kansen encima,
 * 3 turnos y menos Fuerza y Destreza. Otra mordedura lo renueva, no lo suma. A las 11 mordeduras (8 con
 * Akumu Kansen o «Mordeduras contagiosas») o a las 3 de uno grande (2 con la mejora) queda «infectado
 * pleno»: ya no se le pasa solo, aunque dejen de estimular el virus, hasta que lo cure una técnica
 * sanadora (decisión de Claude, como la toxina de Jūyōna). El mediano cuenta como los pequeños
 * (decisión de Claude). Los síntomas los narra Claude.
 */
import type { ResultadoAtaque } from "./ataque.js";
import { aplicarEfecto, quitarEfecto } from "./ataque.js";
import type { Combate, EfectoActivo, Participante, TecnicaLanzada } from "./base.js";
import { buscarParticipante, normal, valorDe } from "./preparar.js";
import { costarConcentrarse } from "./concentrado.js";
import { conResistencias } from "./resistencias.js";

const GAIDOKU = "INMU002R";
const AKUMU = "INMU201E";
const FAMILIA = "Murciélagos";
const YOGYUU = "INMU102E";
const KYUKETSU = "INMU203E";

/** «Requiere una invocación presente» y, Akumu Kansen, «Gaidoku Kanshou activo». */
export function motivoVirus(c: Combate, p: Participante, id: string): string | null {
  if (id === AKUMU && !p.mantenidas.some((m) => m.id === GAIDOKU)) return `Akumu Kansen necesita Gaidoku Kanshou activo y ${p.nombre} no lo mantiene.`;
  if (id !== GAIDOKU) return null;
  const hay = p.bandada || c.participantes.some((q) => q.invocador === p.nombre && q.invocacion?.familia === FAMILIA && !q.escapado);
  return hay ? null : `Gaidoku Kanshou necesita un murciélago invocado presente y ${p.nombre} no tiene ninguno.`;
}

/** Mayor número que deja `re` en los efectos sin valor propio. */
const numero = (m: Participante["mantenidas"][number] | undefined, re: RegExp) => Math.max(0, ...(m?.efectos ?? []).map((e) => Number(re.exec(normal(e.tipo).trim())?.[1] ?? 0)));

/** Tras un golpe resuelto que ha hecho daño. */
export function contagiar(c: Combate, atq: Participante, obj: Participante, t: TecnicaLanzada, r: ResultadoAtaque, perdida: number): string | null {
  if (r.receptor !== obj.nombre || perdida <= 0) return null;
  const suyo = t.id === YOGYUU || t.id === KYUKETSU;
  const dueño = suyo ? atq : atq.invocacion?.familia === FAMILIA && t.id === `GOLPE:${FAMILIA}` ? buscarParticipante(c, atq.invocador ?? "") : undefined;
  const virus = dueño?.mantenidas.find((m) => m.id === GAIDOKU);
  if (!dueño || !virus) return null;
  const fuerte = dueño.mantenidas.find((m) => m.id === AKUMU);
  const contagiosa = numero(virus, /^la infeccion plena llega a las (\d+) mordeduras/) > 0;
  const grande = t.id === KYUKETSU || (!suyo && (atq.invocacion?.tamano === "grande" || !!atq.invocacion?.jefe));
  const n = (obj.mordeduras ??= { pequeñas: 0, grandes: 0 });
  if (grande) n.grandes += 1;
  else n.pequeñas += 1;
  const pleno = n.pequeñas >= (contagiosa || fuerte ? 8 : 11) || n.grandes >= (contagiosa ? 2 : 3);
  const ya = obj.efectos.some((e) => e.origen === GAIDOKU && e.turnos === null);
  const turnos = (fuerte ? 3 : 2) + numero(virus, /^la infeccion dura (\d+) turnos? mas$/);
  const debil = numero(virus, /^[−-](\d+) de fuerza\b/);
  const debilFuerte = numero(fuerte, /^[−-](\d+) de fuerza y de destreza$/);
  const drena = valorDe(virus.efectos ?? [], /^de chakra que quita el virus$/);
  const base = { nivel: null, origen: GAIDOKU, tecnica: virus.nombre };
  const dura = pleno || ya ? null : turnos;
  // Los «N turnos» cuentan enteros desde el siguiente, como los demás pactos (pactos.ts).
  const efectos: EfectoActivo[] = [
    { ...base, nombre: "Reducción de Fuerza", valor: Math.max(debil, debilFuerte), turnos: dura === null ? null : dura + 1 },
    ...(debilFuerte ? [{ ...base, nombre: "Reducción de Destreza", valor: debilFuerte, turnos: dura === null ? null : dura + 1 }] : []),
    { ...base, nombre: "Chakra drenado", valor: drena, turnos: dura, porTurno: true, reciente: !obj.efectos.some((e) => e.origen === GAIDOKU) },
  ].filter((e) => e.valor > 0);
  const llega = conResistencias(obj, efectos, t);
  if (!llega.length) return null;
  const antes = obj.efectos.filter((e) => e.origen === GAIDOKU);
  for (const e of antes) quitarEfecto(obj, e);
  obj.efectos = obj.efectos.filter((e) => !antes.includes(e));
  for (const e of llega) aplicarEfecto(obj, e);
  costarConcentrarse(obj, numero(fuerte, /^[−-](\d+) a mantener la concentracion$/), dura === null ? null : dura + 1, virus.nombre, GAIDOKU);
  const que = llega.map((e) => (e.nombre === "Chakra drenado" ? `pierde ${e.valor} de Chakra por turno` : `−${e.valor} de ${e.nombre.replace("Reducción de ", "")}`)).join(", ");
  return `${virus.nombre} infecta a ${obj.nombre}: ${que}, ${dura === null ? "infectado pleno, hasta que lo cure una técnica sanadora" : `${turnos} turnos`}.`;
}

/** Una técnica sanadora lo cura. */
export function curarVirus(p: Participante): boolean {
  const van = p.efectos.filter((e) => e.origen === GAIDOKU);
  if (!van.length) return false;
  for (const e of van) quitarEfecto(p, e);
  p.efectos = p.efectos.filter((e) => !van.includes(e));
  delete p.mordeduras;
  return true;
}
