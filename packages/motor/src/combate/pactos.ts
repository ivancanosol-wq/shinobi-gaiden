/**
 * Combate: salamandra y tortuga (Ivan, 22-12-2026).
 *
 * - Doku Heiki No Sakusei (INSA202E): forja N armas de veneno (shuriken, kunai o senbon). Al
 *   atacar con ellas se gastan antes que las del inventario; cada una suma su Daño y la que
 *   llega al cuerpo deja su veneno por turno y no deja moverse (los 3 segundos), aunque sí atacar.
 * - Enjō Nōryoku (INSA203E): potencia la siguiente técnica de veneno del turno (BONOS, clase
 *   «veneno») y puede cegar: nubes y lluvias, siempre que lleguen; armas y golpes, si hacen
 *   daño y sale un crítico, un 20 en 1d20 (Ivan: «cuando el dado da la puntuación máxima»).
 * - Tsume (INTO002R): cada zarpazo que llega resta Velocidad y, con «Poro abierto», hace Sangrado.
 *   Con «Garra doble», los golpes blancos son dos.
 * - Kame Hasami (INTO203E): el mordido no puede moverse.
 * - Hadae (INTO003R): inmune a lo que corta o clava; el resto del daño baja un porcentaje.
 *
 * Los «N turnos» cuentan el turno siguiente entero: el golpe se resuelve justo antes de
 * cerrar el turno, y con 1 se irían sin haber hecho nada (decisión mía).
 */
import { esCritico } from "../dados.js";
import { calcularFormula, type EfectoCalculado } from "../pasivas.js";
import { aplicarEfecto, type ResultadoAtaque } from "./ataque.js";
import type { EfectoActivo, Participante, TecnicaLanzada } from "./base.js";
import { resistenciaDe } from "./medidores.js";
import { atributosEnCombate, esGolpeBlanco, nivelIntensidad, normal, valorDe } from "./preparar.js";
import { conResistencias, cortaOClava, esBukijutsu } from "./resistencias.js";

export const DOKU_HEIKI = "INSA202E";
const ENJO = "INSA203E";
const TSUME = "INTO002R";
const HADAE = "INTO003R";
const TATCHI = "INSA003R";
export const ARMAS_FORJADAS = "Armas de veneno";
export const SIN_MOVERSE = "Sin moverse";
export const VISION_CIEGO = 10; // como la niebla espesa

/** Nubes, lluvias y ondas de veneno: envuelven el cuerpo entero (Doku Mizumi, Doku Bunshin, Doku Ame). */
const NUBE_DE_VENENO = ["INSA002R", "INSA103E", "INSA201E"];

/** ¿Es una técnica de veneno? Por su efecto, su nombre, o porque el golpe o las armas lo llevan. */
export const esDeVeneno = (p: Participante, t: TecnicaLanzada): boolean =>
  NUBE_DE_VENENO.includes(t.id) ||
  !!t.forjadas ||
  /\b(doku|veneno)/.test(normal(t.nombre)) ||
  t.efectos.some((e) => e.valor !== null && /veneno/.test(normal(e.tipo))) ||
  venenoDeTatchi(p, t);

/** Yūdokuna Tatchi activo y un golpe que lo lleva: Taijutsu o, con «Veneno en armas», armas que cortan. */
function venenoDeTatchi(p: Participante, t: TecnicaLanzada): boolean {
  if (!p.mantenidas.some((m) => m.id === TATCHI)) return false;
  return /taijutsu/.test(normal(t.naturaleza)) || !!tatchiEnArmas(p, t);
}

/** «Veneno en armas» (Yūdokuna Tatchi): su Daño, también a las armas que cortan. */
export function tatchiEnArmas(p: Participante, t: TecnicaLanzada): number {
  const m = p.mantenidas.find((x) => x.id === TATCHI && (x.efectos ?? []).some((e) => /aplicarlo a armas cortantes/.test(normal(e.tipo))));
  if (!m || /taijutsu/.test(normal(t.naturaleza)) || !esBukijutsu(t) || !cortaOClava(t)) return 0;
  return valorDe(m.efectos ?? [], /^de dano a golpes blancos y taijutsus$/);
}

/** Armas de veneno que le quedan. */
export const armasForjadas = (p: Participante | undefined): number => p?.efectos.find((e) => e.nombre === ARMAS_FORJADAS)?.usos ?? 0;
/** Las que se pueden forjar. */
export const ES_FORJABLE = /^(shuriken|kunai|senbon)$/i;

/** Antes de sumar bonos: forja las armas o suma a la ofensiva las que usa. */
export function usarForja(p: Participante, t: TecnicaLanzada): string[] {
  if (t.id === DOKU_HEIKI) {
    const daño = valorDe(t.efectos, /^de dano del arma$/);
    const veneno = valorDe(t.efectos, /^de veneno por turno$/);
    const n = t.golpes ?? 1;
    delete t.golpes;
    t.efectos = t.efectos.filter((e) => !/^de (dano del arma|veneno por turno)$/.test(normal(e.tipo).trim()));
    const quedan = armasForjadas(p);
    p.efectos = [
      ...p.efectos.filter((e) => e.nombre !== ARMAS_FORJADAS),
      { nombre: ARMAS_FORJADAS, valor: daño, dañoPorTurno: veneno, nivel: null, turnos: null, usos: quedan + n, origen: t.id, tecnica: t.nombre },
    ];
    return [`${t.nombre}: ${quedan + n} arma${quedan + n > 1 ? "s" : ""} de veneno listas (shuriken, kunai o senbon en «objetos»): +${daño} de Daño cada una; la que llegue al cuerpo deja ${veneno} de veneno por turno durante 3 turnos y no deja moverse el turno siguiente`];
  }
  const forja = p.efectos.find((e) => e.nombre === ARMAS_FORJADAS);
  const n = Math.min(t.forjadas ?? 0, forja?.usos ?? 0);
  if (!forja || !n) {
    delete t.forjadas;
    return [];
  }
  t.forjadas = n;
  t.efectos.push({ valor: forja.valor * n, tipo: "de Daño" }, { valor: forja.dañoPorTurno ?? 0, tipo: "de veneno por turno" }, { valor: 1, tipo: "de turnos sin moverse" });
  forja.usos! -= n;
  if (!forja.usos) p.efectos = p.efectos.filter((e) => e !== forja);
  return [`${forja.tecnica}: ${n} arma${n > 1 ? "s" : ""} de veneno, +${forja.valor * n} de Daño (quedan ${forja.usos})`];
}

/** Tsume con «Garra doble»: sus golpes blancos son dos zarpazos, cada uno con su resolver_ataque (decisión de Claude: solo los golpes blancos). */
export function zarpazos(p: Participante, t: TecnicaLanzada): string[] {
  const m = esGolpeBlanco(t) && !t.golpes ? p.mantenidas.find((x) => x.id === TSUME) : undefined;
  if (!m?.efectos?.some((e) => /^dos zarpazos$/.test(normal(e.tipo).trim()))) return [];
  t.golpes = 2;
  return [`${m.nombre}, Garra doble: dos zarpazos, resolver_ataque una vez por cada uno`];
}

/** Yūdokuna Tatchi con «Duradero»: «Dura 2 turnos más sin pagar» (los primeros, decisión de Claude: cuesta lo mismo). */
export const turnosSinPagar = (t: TecnicaLanzada): number => Number(t.efectos.map((e) => /^dura (\d+) turnos mas sin pagar$/.exec(normal(e.tipo).trim())?.[1]).find((x) => x) ?? 0);

/** Tras un golpe resuelto. `perdida`: la Vida que ha perdido de verdad con él. */
export function golpeDePactos(atq: Participante, obj: Participante, t: TecnicaLanzada, r: ResultadoAtaque, perdida: number): string | null {
  if (r.receptor !== obj.nombre || atq === obj || !(perdida > 0 || r.efectos.length)) return null;
  const partes: string[] = [];
  const poner = (e: Omit<EfectoActivo, "nivel"> & { nivel?: EfectoActivo["nivel"] }) => {
    for (const x of conResistencias(obj, [{ nivel: null, ...e }], t)) aplicarEfecto(obj, x);
  };
  const quieto = valorDe(t.efectos, /^de turnos sin moverse$/);
  if (quieto > 0) {
    obj.efectos = obj.efectos.filter((e) => e.nombre !== SIN_MOVERSE);
    poner({ nombre: SIN_MOVERSE, valor: quieto, turnos: quieto + 1, origen: t.id, tecnica: t.nombre });
    partes.push(`${obj.nombre} no puede moverse hasta el final del turno siguiente, pero sí atacar.`);
  }
  const nube = NUBE_DE_VENENO.includes(t.id);
  // Armas y golpes: ciega el mismo crítico del golpe, sin otro dado (Ivan, 22-12-2026).
  if (t.ciega && (nube || (perdida > 0 && r.dado !== undefined && esCritico(r.dado)))) {
    poner({ nombre: "Reducción de Visión", valor: VISION_CIEGO, turnos: 2, origen: ENJO, tecnica: "Enjō Nōryoku" });
    partes.push(`El veneno le llega a los ojos: ${obj.nombre} queda con ${VISION_CIEGO} de Reducción de Visión hasta el final del turno siguiente.`);
  }
  // Toshutsu (INTO201E): «en la cara» ciega; en la cara, con un crítico (Ivan, 24-12-2026).
  if (t.id === "INTO201E" && perdida > 0 && r.dado !== undefined && esCritico(r.dado)) {
    poner({ nombre: "Reducción de Visión", valor: VISION_CIEGO, turnos: 2, origen: t.id, tecnica: t.nombre });
    partes.push(`Le da en la cara: ${obj.nombre} queda con ${VISION_CIEGO} de Reducción de Visión hasta el final del turno siguiente.`);
  }
  const tsume = /taijutsu/.test(normal(t.naturaleza)) ? atq.mantenidas.find((m) => m.id === TSUME) : undefined;
  if (tsume) {
    const tipos = (tsume.efectos ?? []).map((e) => normal(e.tipo));
    const num = (re: RegExp) => Number(tipos.map((x) => re.exec(x)?.[1]).find((x) => x) ?? 0);
    const velocidad = num(/^[−-](\d+) de velocidad un turno tras el ataque$/);
    const turnos = num(/^la perdida de velocidad dura (\d+) turnos$/) || 1;
    const sangrado = num(/^los zarpazos causan sangrado de (\d+) \d+ turnos$/);
    if (velocidad > 0) {
      poner({ nombre: "Reducción de Velocidad", valor: velocidad, turnos: turnos + 1, origen: TSUME, tecnica: tsume.nombre });
      partes.push(`${tsume.nombre}: −${velocidad} de Velocidad a ${obj.nombre}, ${turnos} turno${turnos > 1 ? "s" : ""}.`);
    }
    const nivel = nivelIntensidad(sangrado);
    if (nivel) {
      obj.efectos = obj.efectos.filter((e) => !(e.nombre === "Sangrado" && e.origen === TSUME));
      poner({ nombre: "Sangrado", valor: sangrado, nivel, turnos: 3, origen: TSUME, tecnica: tsume.nombre });
      partes.push(`Los zarpazos le causan ${sangrado} de Sangrado, 2 turnos.`);
    }
  }
  return partes.length ? partes.join(" ") : null;
}

/** Hadae: lo que queda del golpe, o null si no la mantiene. `inmune`: no le llega nada. */
export function conHadae(p: Participante, t: TecnicaLanzada, daño: number): { daño: number; inmune: boolean; frase: string } | null {
  const m = p.mantenidas.find((x) => x.id === HADAE);
  if (!m) return null;
  if (cortaOClava(t)) return { daño: 0, inmune: true, frase: `${m.nombre}: no le hace nada lo que corta o clava` };
  const efectos: EfectoCalculado[] = m.efectos ?? [];
  const pares = efectos.flatMap((e) => {
    const x = /^[−-](\d+)%\/[−-](\d+)% de dano$/.exec(normal(e.tipo).trim());
    return x ? [[Number(x[1]), Number(x[2])] as const] : [];
  });
  // «25 % si tiene hasta [MCCKx5] de Resistencia, 35 % si más»: la que le dan sus Escamas (Ivan).
  const mucha = resistenciaDe({ efectos } as TecnicaLanzada) > (calcularFormula("MCCKx5", atributosEnCombate(p)) ?? 0);
  const pct = Math.max(0, ...pares.map((x) => x[mucha ? 1 : 0]));
  const contundente = /taijutsu/.test(normal(t.naturaleza)) || esBukijutsu(t);
  const menos = contundente ? Math.max(0, ...efectos.map((e) => Number(/^tambien reduce el dano contundente en [−-](\d+)$/.exec(normal(e.tipo).trim())?.[1] ?? 0))) : 0;
  const quita = Math.min(daño, Math.floor((daño * pct) / 100) + menos);
  return { daño: daño - quita, inmune: false, frase: quita ? `${m.nombre}: ${quita} de daño menos` : "" };
}
