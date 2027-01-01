/**
 * Combate: lo que se elige junto a otra cosa en las ventanas del turno (Ivan, 29-12-2026): las especialidades de
 * Taijutsu que van con un golpe y de qué control puede intentar liberarse. Las reglas de cada una, en maniobras.ts.
 *
 * Decisiones de Claude: Kensei No Mōi no se junta con las otras, porque renuncia al golpe; Rensoku Dageki sale si no han
 * entablado e Ichi-Ni si sí, así que se pueden pedir las dos y el motor usa la que toque.
 */
import { calcularFormula } from "../pasivas.js";
import { ID_BLOQUEO, ID_ESQUIVA, type Combate, type EfectoActivo, type Participante } from "./base.js";
import { motivoLiberarse } from "./agarres.js";
import { estaInconsciente } from "./ataque.js";
import type { TipoResistencia } from "./comparativas.js";
import { GOLPE_FUERTE, GOLPE_RAPIDO } from "./golpes.js";
import { BAJO_CONTROL, CONTROL_FISICO, EN_ILUSION, motivoSinIlusion } from "./ilusiones.js";
import { llevaEnjambresDe } from "./kikaichu.js";
import { formulaDeTabla } from "../tablas/lector.js";
import { AGARRE, ICHI_NI, KENSEI, RENSOKU, SEKKO, UKE, ZUTSU, motivoAguantado, motivoManiobra } from "./maniobras.js";
import { atributosEnCombate, buscarParticipante, delBandoPJ, motivoInmovilizado } from "./preparar.js";

export interface Acompanante {
  id: string;
  nombre: string;
  detalle: string;
  /** Uke Nagashi: con cuál para el golpe. */
  defensa?: "esquiva" | "bloqueo";
  /** Rensoku Dageki: golpes de más como mucho. */
  maximo?: number;
  motivo?: string;
}

/** Las que el PJ puede poner a ese golpe, con el motivo si ahora no. */
export function acompanantes(c: Combate, p: Participante, golpe: string): Acompanante[] {
  const tiene = (id: string) => !!p.especialidades?.includes(id);
  const lista: Acompanante[] = [];
  if (golpe === GOLPE_RAPIDO) {
    if (tiene(RENSOKU)) lista.push({ id: RENSOKU, nombre: "Rensoku Dageki", detalle: "Encadena más golpes en la misma acción, si no entabláis. Cada uno paga su Chakra", maximo: Math.max(1, calcularFormula(formulaDeTabla(RENSOKU, "Encadenar Golpe Rápido"), atributosEnCombate(p)) ?? 0) });
    if (tiene(KENSEI)) {
      const no = c.enCurso || !c.iniciativas ? motivoManiobra(c, p, GOLPE_RAPIDO, [KENSEI]) : null;
      lista.push({ id: KENSEI, nombre: "Kensei No Mōi", detalle: "Es una finta: no hace daño, y tu siguiente acción de este turno es sigilosa", ...(no ? { motivo: no } : {}) });
    }
    if (tiene(UKE))
      for (const defensa of ["bloqueo", "esquiva"] as const) {
        const id = defensa === "bloqueo" ? ID_BLOQUEO : ID_ESQUIVA;
        const activa = defensa === "bloqueo" ? p.bloqueo : p.esquiva;
        const no = motivoInmovilizado(p) ?? (!activa && p.cooldowns[id] ? `${defensa === "bloqueo" ? "El Bloqueo" : "La Esquiva"} está en cooldown.` : null);
        lista.push({ id: UKE, nombre: `Uke Nagashi con ${defensa === "bloqueo" ? "Bloqueo" : "Esquiva"}`, detalle: `Si entabláis, ${defensa === "bloqueo" ? "bloqueas" : "esquivas"} su golpe y después contraatacas con este, con ventaja`, defensa, ...(no ? { motivo: no } : {}) });
      }
    if (tiene(ICHI_NI)) lista.push({ id: ICHI_NI, nombre: "Ichi-Ni", detalle: "Si este golpe da al entablar, detrás va un Golpe Fuerte sigiloso en la misma acción, con su Chakra" });
  }
  // Segundo a segundo, para entonces puede haber roto el entablado: se sabe al lanzarlo.
  if (golpe === GOLPE_FUERTE && tiene(ZUTSU)) lista.push({ id: ZUTSU, nombre: "Zutsū Uchi", detalle: "A la cabeza: si entra limpio, causa Mareo. Solo fuera del entablado", ...(p.entablado && !c.iniciativas ? { motivo: "Solo fuera del entablado." } : {}) });
  if (golpe === AGARRE && tiene(SEKKO)) lista.push({ id: SEKKO, nombre: "Sekkō Inyō", detalle: "Si entabláis y lo agarras, cuenta como un sello de mano en vez de darte ventaja" });
  return lista;
}

/** Por qué no caben juntas, o null. */
export function motivoJuntas(con: { id: string; defensa?: string }[]): string | null {
  if (con.length > 1 && con.some((x) => x.id === KENSEI)) return "Kensei No Mōi renuncia al golpe: no se junta con otra.";
  return con.filter((x) => x.id === UKE).length > 1 ? "Uke Nagashi va con el Bloqueo o con la Esquiva, no con los dos." : null;
}

/** Quién lo retiene, con qué clase de control y con qué técnica: de lo que puede intentar liberarse (normas 13.8). */
export function retenidoPor(c: Combate, p: Participante): { tipo: TipoResistencia; de: string; que: string; motivo?: string }[] {
  const rivales = c.participantes.filter((o) => o !== p && delBandoPJ(c, o) !== delBandoPJ(c, p) && !o.escapado);
  // Una Inmovilización que no dice de quién es: de quien ha usado esa técnica.
  const suyo = (e: EfectoActivo) => e.lanzador ?? e.de ?? (rivales.find((o) => [o.ultima, ...o.mantenidas].some((t) => t?.id === e.origen)) ?? rivales.find((o) => !estaInconsciente(o)))?.nombre;
  const van: { tipo: TipoResistencia; de: string; que: string }[] = [];
  const pon = (tipo: TipoResistencia, de: string | undefined, que: string | undefined) => {
    if (de && buscarParticipante(c, de) && !van.some((x) => x.tipo === tipo && x.de === de)) van.push({ tipo, de, que: que ?? "su control" });
  };
  for (const e of p.efectos) {
    if (e.nombre === "Inmovilización" || e.nombre === CONTROL_FISICO || e.nombre === "Ugoki") pon("control_fisico", suyo(e), e.nombre === "Ugoki" ? undefined : e.tecnica);
    else if (e.nombre === "Abrazo") pon("control_fisico", e.tecnica, "el Abrazo");
    else if (e.nombre === BAJO_CONTROL) pon("control_mental", suyo(e), e.tecnica);
    else if (e.nombre === EN_ILUSION) pon("ilusion", suyo(e), e.tecnica);
  }
  for (const o of rivales) if (llevaEnjambresDe(p, o)) pon("control_fisico", o.nombre, "sus Kikaichū");
  return van.map((x) => {
    const a = buscarParticipante(c, x.de)!;
    const no = llevaEnjambresDe(p, a) ? null : (motivoLiberarse(a, p) ?? motivoAguantado(c, a, p) ?? (x.tipo === "ilusion" ? motivoSinIlusion(a, p) : null));
    return no ? { ...x, motivo: no } : x;
  });
}
