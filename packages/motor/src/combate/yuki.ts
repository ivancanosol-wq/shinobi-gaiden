/**
 * Combate: los Yuki en el hielo (Ivan, 24-12-2026: «que las técnicas se apliquen con el motor. Kōri Shunpō
 * contaría cualquier superficie de hielo; Shunshin, igual; Kōri No Ryōiki, todo el suelo del escenario se
 * vuelve hielo si hay 5 estructuras de hielo, incluye superficies heladas»; «y da la mejora»).
 *
 * - Kōri Shunpō (YUKI002R), hasta el final del turno: salta huecos de lo que corre en un segundo y, si sale
 *   desde el hielo, suma su Velocidad a ese desplazamiento. Sin cooldown. Lanzado mientras cae sobre hielo,
 *   la caída le hace la mitad de daño (huecos.ts).
 * - Shunshin No Kōri (YUKI201E): con un salto normal (Velocidad/4) de hielo a hielo, si los rivales lo pierden
 *   de vista, su siguiente «moverse oculto» de ese turno no gasta acción.
 * - Kōri No Ryōiki (YUKI202E): con 5 estructuras, todo el suelo es de hielo. Él suma [MDESx1] de Velocidad al
 *   moverse por encima y los rivales la pierden, aunque no toquen el suelo.
 *
 * Decisiones de Claude: «superficie de hielo» es el suelo de hielo y los muros, bloques y cúpulas de hielo,
 * de quien sean, a 1 m o menos. Para llegar a 5 cuentan las estructuras suyas (el Hyōgan Dōmu, [MCCKx2])
 * y cada suelo helado; no los bloques del lugar ni las de otros. El agua se hiela mientras dure y no
 * cuenta para mantenerlo; la lava, no se hiela. La Velocidad de los rivales no baja de 1. Un rival lo pierde
 * de vista si le queda a la espalda o detrás de un obstáculo. «Reduce un nivel la Lesión» al aterrizar pasa a
 * ser la mitad del daño, porque caer ya no hace Lesión; con el Ryōiki, el fondo de un hueco también es de hielo.
 */
import { estaInconsciente, quitarEfecto } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { seguirPlan } from "./plan.js";
import { distanciaPlana, dentroDe, enHielo, metrosPorSegundo, obstaculoEntre, posicionEntre, saltoDe, type ElementoMapa, type Punto } from "./posiciones.js";
import { delBandoPJ, moverAumento, valorDe } from "./preparar.js";
import { trasCambiar } from "./suelo-hielo.js";
import { formulaDe } from "./tecnicas.js";
import { enVuelo } from "./vuelo.js";

export const SHUNPO = "YUKI002R";
const SHUNSHIN = "YUKI201E";
const RYOIKI = "YUKI202E";
const DOMO = "YUKI302E";
export const ESTRUCTURAS_RYOIKI = 5;
export const SUELO_HELADO = "Suelo helado";

const tiene = (p: Participante, id: string) => !!p.especialidades?.includes(id);
const deHielo = (e: ElementoMapa) => (e.tipo === "obstaculo" || e.tipo === "cupula") && e.aspecto === "hielo";

/** Pisa hielo o tiene al lado una estructura de hielo en la que apoyarse. */
export const enSuperficieDeHielo = (c: Combate, p: Punto): boolean =>
  enHielo(c, p) || (c.mapa?.elementos ?? []).some((e) => deHielo(e) && dentroDe(p, e, 1) && (p.z ?? 0) >= 0 && (p.z ?? 0) <= (e.altura ?? 2) + 0.1);

/** Donde va a caer es de hielo: con el Ryōiki, también el fondo de un hueco. */
const caeEnHielo = (c: Combate, suelo: Punto): boolean => ((suelo.z ?? 0) < 0 ? !!c.mapa?.helado : enSuperficieDeHielo(c, suelo));

// ---- Kōri Shunpō y lo que corre por el hielo ----

/** Al lanzarlo: vale para lo que se mueva este turno. */
export function prepararShunpo(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (t.id !== SHUNPO) return [];
  p.shunpo = valorDe(t.efectos, /^de velocidad$/);
  const amortigua = !!c && !!p.cayendo && !p.aterriza && caeEnHielo(c, p.cayendo.suelo);
  if (amortigua) p.aterriza = { por: t.nombre, metros: 0, mitad: true };
  // Si el jugador ya eligió a dónde va, va ahora (plan.ts).
  const va = c && p.esPJ ? seguirPlan(c) : null;
  return [`Kōri Shunpō: hasta el final del turno salta tan lejos como corre y, si sale desde una superficie de hielo, +${p.shunpo} de Velocidad en ese desplazamiento`, ...(amortigua ? ["cae sobre hielo: la mitad del daño de la caída"] : []), ...(va ? [va] : [])];
}

/** Velocidad de más al moverse desde donde está. */
export function velocidadEnHielo(c: Combate | undefined, p: Participante): number {
  if (!c?.mapa || !p.pos || enVuelo(p)) return 0;
  const salto = p.shunpo && enSuperficieDeHielo(c, p.pos) ? p.shunpo : 0;
  return salto + (c.mapa.helado?.includes(p.nombre) && enHielo(c, p.pos) ? formulaDe(p, "MDESx1") : 0);
}

/** Para la app: lo que correrá y saltará el PJ si lo lanza, sin mejoras. */
export function alcanceConShunpo(c: Combate, p: Participante): { porSegundo: number; salto: number; hielo?: true } {
  const q = { ...p, shunpo: formulaDe(p, "MDESx1") };
  return { porSegundo: metrosPorSegundo(q, c), salto: saltoDe(q, c), ...(p.pos && enSuperficieDeHielo(c, p.pos) ? { hielo: true as const } : {}) };
}

/** Tras moverse: si ha sido un salto de hielo a hielo fuera de la vista de los rivales, puede entrar en Sigilo. */
export function saltarPorHielo(c: Combate, p: Participante, desde: Punto, metros: number): string | null {
  if (!tiene(p, SHUNSHIN) || enVuelo(p) || !p.pos || distanciaPlana(desde, p.pos) < 0.1 || metros > p.cuerpoActual.velocidad / 4 + 0.05) return null;
  if (!enSuperficieDeHielo(c, desde) || !enSuperficieDeHielo(c, p.pos)) return null;
  const rivales = c.participantes.filter((q) => q.pos && !q.escapado && !estaInconsciente(q) && delBandoPJ(c, q) !== delBandoPJ(c, p));
  const loVen = rivales.filter((q) => !posicionEntre(c, p, q).espalda && !obstaculoEntre(c, q.pos!, p.pos!));
  if (loVen.length || !rivales.length) return `Shunshin No Kōri: salta de hielo a hielo casi al instante${loVen.length ? `, pero sigue a la vista de ${loVen.map((q) => q.nombre).join(", ")}` : ""}.`;
  p.saltoDeHielo = true;
  return "Shunshin No Kōri: salta de hielo a hielo casi al instante y los rivales lo pierden de vista: puede entrar en Sigilo este turno sin gastar acción (tirada_sigilo con moverse).";
}

// ---- Kōri No Ryōiki ----

/** Las que cuentan para él: sus muros y cúpulas de hielo y los suelos helados. */
export function estructurasDeHielo(c: Combate, p: Participante): number {
  return (c.mapa?.elementos ?? []).reduce((n, e) => {
    if (e.tipo === "hielo") return n + (e.deRyoiki ? 0 : 1);
    if (!deHielo(e) || e.jutsu?.de !== p.nombre) return n;
    return n + (e.jutsu.id === DOMO ? Math.max(1, formulaDe(p, "MCCKx2")) : 1);
  }, 0);
}

/** Pone o quita el hielo de todo el suelo según las estructuras que haya, y la Velocidad que resta a cada rival. */
export function ajustarRyoiki(c: Combate | undefined): string[] {
  if (!c?.mapa) return [];
  const suyos = c.participantes.filter((p) => tiene(p, RYOIKI) && !p.escapado && !estaInconsciente(p) && estructurasDeHielo(c, p) >= ESTRUCTURAS_RYOIKI);
  const antes = c.mapa.helado ?? [];
  if (!suyos.length && !antes.length) return [];
  const notas: string[] = [];
  if (suyos.length) c.mapa.helado = suyos.map((p) => p.nombre);
  else delete c.mapa.helado;
  let cambia = !!antes.length !== !!suyos.length;
  for (const e of c.mapa.elementos)
    if (suyos.length ? e.tipo === "agua" : e.deRyoiki) {
      cambia = true;
      if (suyos.length) Object.assign(e, { tipo: "hielo", deRyoiki: true });
      else {
        e.tipo = "agua";
        delete e.deRyoiki;
      }
    }
  for (const p of suyos.filter((x) => !antes.includes(x.nombre)))
    notas.push(`Kōri No Ryōiki: con ${estructurasDeHielo(c, p)} estructuras de hielo, todo el suelo del escenario se hiela. ${p.nombre}, +${formulaDe(p, "MDESx1")} de Velocidad al moverse por él.`);
  if (!suyos.length) notas.push(`Kōri No Ryōiki de ${antes.join(", ")}: quedan menos de ${ESTRUCTURAS_RYOIKI} estructuras de hielo y el suelo vuelve a ser el de antes.`);
  for (const q of c.participantes) {
    for (const e of q.efectos.filter((x) => x.origen === RYOIKI && !suyos.some((p) => p.nombre === x.lanzador))) {
      quitarEfecto(q, e);
      q.efectos = q.efectos.filter((x) => x !== e);
    }
    for (const p of suyos) {
      if (q.escapado || delBandoPJ(c, q) === delBandoPJ(c, p) || q.efectos.some((x) => x.origen === RYOIKI && x.lanzador === p.nombre)) continue;
      const pierde = Math.min(formulaDe(p, "MDESx1"), q.cuerpoActual.velocidad - 1);
      if (pierde <= 0) continue;
      const aumento = { velocidad: -pierde };
      moverAumento(q, aumento, 1);
      q.efectos.push({ nombre: SUELO_HELADO, valor: pierde, nivel: null, turnos: null, origen: RYOIKI, tecnica: "Kōri No Ryōiki", lanzador: p.nombre, aumento });
      notas.push(`${q.nombre}: −${pierde} de Velocidad por el frío.`);
    }
  }
  return cambia ? [...notas, ...trasCambiar(c)] : notas;
}
