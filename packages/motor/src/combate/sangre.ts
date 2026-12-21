/**
 * Combate: técnicas de sangre (Senpō: Chi No Meiyaku / Kuroyuketsu, SPMU302E; Ivan, 20-12-2026).
 *
 * - Chi No Meiyaku (mantenida): cada golpe del usuario o de sus invocaciones que deja Sangrado
 *   drena «[X] de Chakra Drenado por Sangrado» al golpeado; si el golpe es del propio usuario,
 *   recupera la mitad de ese daño como Vida («Mitad del Daño como Vida»).
 * - Kuroyuketsu: solo sangrando; tras un turno de concentración, el sello dura 2 turnos. Cada golpe
 *   suyo que llega a quien ya sangraba le resta «[X] de Reducción de Fuerza y Velocidad» y le deja el
 *   Chakra máximo a la mitad, hasta que se cure el Sangrado.
 *
 * Por patrón, no por ID: lo reconocen las líneas de Efecto.
 */
import type { EfectoCalculado } from "../pasivas.js";
import { aplicarEfecto, curar, quitarEfecto, type ResultadoAtaque } from "./ataque.js";
import type { Combate, EfectoActivo, Participante, TecnicaLanzada } from "./base.js";
import { buscarParticipante, estadisticasDe, nombreEstadistica, normal } from "./preparar.js";

const DRENA_POR_SANGRADO = /^de chakra drenado por sangrado$/;
const VIDA_POR_SANGRE = /^mitad del dano como vida$/;
const SELLO = /^de reduccion de (.+) y mitad de chakra maximo$/;
/** Turnos del sello: 1 de concentración + 2 activo. */
const TURNOS_SELLO = 3;
export const SELLO_DE_SANGRE = "Sello de sangre";
/** Lo devuelve quitarEfecto (el Chakra máximo; el Chakra no vuelve solo). */
export const SELLO_CHAKRA = "Chakra máximo sellado";

const tipo = (e: EfectoCalculado) => normal(e.tipo).trim();
export const sangra = (p: Participante) => p.efectos.some((e) => e.nombre === "Sangrado");

/** ¿La técnica es un sello de sangre (Kuroyuketsu)? */
export const esSelloDeSangre = (efectos: EfectoCalculado[]) => efectos.some((e) => e.valor !== null && SELLO.test(tipo(e)));

/** Kuroyuketsu solo se lanza sangrando (`efecto`: la línea de Efecto de la variante que usa). */
export function motivoSelloDeSangre(p: Participante, efecto: string, nombre: string): string | null {
  if (!/reducci[oó]n de .+ y mitad de chakra m[aá]ximo/i.test(efecto)) return null;
  return sangra(p) ? null : `${nombre} requiere que ${p.nombre} esté sangrando (tiene que tener Sangrado).`;
}

/** Al lanzar Kuroyuketsu: un turno de concentración y luego 2 turnos de sello. */
export function prepararSelloDeSangre(p: Participante, t: TecnicaLanzada): string[] {
  const e = t.efectos.find((x) => x.valor !== null && SELLO.test(tipo(x)));
  if (!e) return [];
  const partes = SELLO.exec(tipo(e))![1]!;
  p.efectos = [
    ...p.efectos.filter((x) => !(x.nombre === SELLO_DE_SANGRE && x.origen === t.id)),
    { nombre: SELLO_DE_SANGRE, valor: e.valor!, nivel: null, turnos: TURNOS_SELLO, origen: t.id, tecnica: t.nombre, tipo: partes },
  ];
  return [`${t.nombre}: este turno se concentra; los 2 turnos siguientes, cada golpe suyo que llegue a quien ya sangra le resta ${e.valor} de ${(estadisticasDe(partes) ?? []).map(nombreEstadistica).join(" y ")} y le deja el Chakra máximo a la mitad, hasta que se cure el Sangrado`];
}

/** El sello ya está activo (pasó el turno de concentración). */
const selloActivo = (p: Participante) => p.efectos.find((e) => e.nombre === SELLO_DE_SANGRE && e.turnos !== null && e.turnos < TURNOS_SELLO);

/**
 * Tras un golpe resuelto: Chi No Meiyaku (drena y cura) y Kuroyuketsu (sella).
 * `sangraba`: si el golpeado ya sangraba antes del golpe. Devuelve la frase o null.
 */
export function golpeDeSangre(c: Combate, atq: Participante, obj: Participante, r: ResultadoAtaque, sangraba: boolean): string | null {
  if (r.receptor !== obj.nombre || atq === obj) return null;
  const frases: string[] = [];
  const dueño = atq.invocador ? buscarParticipante(c, atq.invocador) : atq;
  const pacto = dueño?.mantenidas.find((m) => (m.efectos ?? []).some((e) => e.valor !== null && DRENA_POR_SANGRADO.test(tipo(e))));
  if (dueño && pacto && r.efectos.some((e) => e.nombre === "Sangrado")) {
    const dren = pacto.efectos!.find((e) => DRENA_POR_SANGRADO.test(tipo(e)))!.valor!;
    const quita = Math.min(obj.chakra, dren);
    obj.chakra -= quita;
    frases.push(`${pacto.nombre}: ${obj.nombre} pierde ${quita} de Chakra por el Sangrado (${obj.chakra} / ${obj.chakraMax})`);
    if (atq === dueño && pacto.efectos!.some((e) => VIDA_POR_SANGRE.test(tipo(e))) && r.daño > 0) {
      const vida = curar(dueño, Math.floor(r.daño / 2));
      if (vida) frases.push(`${dueño.nombre} recupera ${vida} de Vida con la sangre (${dueño.vida} / ${dueño.vidaMax})`);
    }
  }
  const sello = atq === dueño ? selloActivo(atq) : undefined;
  if (sello && sangraba) {
    for (const k of estadisticasDe(sello.tipo!) ?? []) {
      const nombre = `Reducción de ${nombreEstadistica(k)}`;
      aplicarEfecto(obj, { nombre, valor: sello.valor, nivel: null, turnos: null, origen: sello.origen, tecnica: sello.tecnica, mientras: "Sangrado" });
    }
    if (!obj.efectos.some((e) => e.nombre === SELLO_CHAKRA)) {
      const quita = obj.chakraMax - Math.floor(obj.chakraMax / 2);
      obj.chakraMax -= quita;
      obj.chakra = Math.min(obj.chakra, obj.chakraMax);
      obj.efectos.push({ nombre: SELLO_CHAKRA, valor: quita, nivel: null, turnos: null, origen: sello.origen, tecnica: sello.tecnica, mientras: "Sangrado" });
    }
    frases.push(`${sello.tecnica}: sella la herida de ${obj.nombre}: −${sello.valor} de ${(estadisticasDe(sello.tipo!) ?? []).map(nombreEstadistica).join(" y ")} y Chakra máximo a la mitad (${obj.chakra} / ${obj.chakraMax}) hasta que se cure el Sangrado`);
  }
  return frases.length ? `${frases.join(". ")}.` : null;
}

/** Lo que dura «hasta que se cure» un efecto se va cuando ese efecto ya no está. */
export const sinSuCausa = (p: Participante, e: EfectoActivo) => !!e.mientras && !p.efectos.some((x) => x.nombre === e.mientras);

/** Tras una cura: quita lo que ya no tiene causa. */
export function limpiarSinCausa(p: Participante): string[] {
  const van = p.efectos.filter((e) => sinSuCausa(p, e));
  for (const e of van) quitarEfecto(p, e);
  p.efectos = p.efectos.filter((e) => !van.includes(e));
  return van.length ? [`${p.nombre} se libra de ${[...new Set(van.map((e) => e.tecnica ?? e.nombre))].join(", ")} al curarse el Sangrado`] : [];
}
