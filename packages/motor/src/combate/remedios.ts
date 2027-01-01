/**
 * Combate: Botiquín y Kit de Analgésicos (objetos.md; Uso De Herramientas, BUKI003R; Ivan, 25-12-2026).
 *
 * - Botiquín: «la totalidad de ese turno» y uno de sus beneficios: Vida ([MDESx2] de Curación, por su
 *   Intensidad), Velocidad perdida por Lesión o Salud ([MDESx1]) o parar el Sangrado, sea cual sea
 *   («Quitar Sangrando», tabla de objetos; Ivan, 1-1-2027).
 * - Analgésicos: [MINTx1] de Infección y los mismos puntos en una estadística de cuerpo; cada segundo que
 *   dedique después a recuperar Chakra le da 1 punto más. Esa Infección es controlada: baja 1 cada turno.
 * - Con Shunkan Riyō (BUKI301E), 1 acción en vez de 3, gastando dos usos.
 *
 * - Píldora soldado: 1 acción; [4 x Tenketsu] de Chakra o una Curación básica (Ivan, 1-1-2027).
 *
 * Decisiones de Claude: vale para uno mismo o para alguien a 2 m; no, entablado o con un ataque encima
 * sin resolver («ni bajo presión»). Mientras dura, la Infección controlada resta Vida como la otra.
 */
import type { Cuerpo } from "../atributos.js";
import { accionesLibres } from "./acciones.js";
import { curar, estaInconsciente } from "./ataque.js";
import type { Combate, Participante } from "./base.js";
import { curacionDe } from "./despues.js";
import { ID_SHUNKAN } from "./herramientas.js";
import { distanciaEntre } from "./posiciones.js";
import { motivoNoActua } from "./preparar.js";
import { ataquesContraPJ } from "./plan.js";
import { formulaDe } from "./tecnicas.js";
import { accionesCon } from "../tablas/momento.js";
import { corchete, formulaDeObjeto, objetoDeTabla } from "../tablas/objetos.js";

export const BOTIQUIN = "Botiquin";
export const ANALGESICOS = "Kit de Analgésicos";
export const INFECCION_CONTROLADA = "Infección controlada";
const ACCIONES_DEL_TURNO = 3;
const ALCANCE = 2;

export const PILDORA = "Píldora soldado";

export type Remedio = "botiquin" | "analgesico" | "pildora";
export const USOS_DE_REMEDIO: Record<Remedio, readonly string[]> = {
  botiquin: ["vida", "velocidad", "salud", "sangrado"],
  analgesico: ["salud", "velocidad", "tenketsu", "sigilo"],
  pildora: ["chakra", "vida"],
};
export const objetoDeRemedio = (r: Remedio): string => ({ botiquin: BOTIQUIN, analgesico: ANALGESICOS, pildora: PILDORA })[r];

/** Lo que cuesta: con Shunkan Riyō y dos usos, 1 acción. */
export function costeDeRemedio(p: Pick<Participante, "especialidades">, usos: number, r: Remedio = "botiquin"): { acciones: number; usos: number } {
  // La píldora dice las suyas: 1 acción.
  const suyas = Number(objetoDeTabla(objetoDeRemedio(r))?.preguntas["¿Cuántas acciones?"]);
  if (suyas) return { acciones: suyas, usos: 1 };
  const con = accionesCon(ID_SHUNKAN, "Herramienta", p.especialidades);
  return con !== null && usos >= 2 ? { acciones: con, usos: 2 } : { acciones: ACCIONES_DEL_TURNO, usos: 1 };
}

const le = (p: Participante, k: keyof Cuerpo) => Math.max(0, p.cuerpo[k] - p.cuerpoActual[k]);

/** Por qué ese remedio no le haría nada, o null. */
export function motivoSinEfecto(o: Participante, r: Remedio, para: string): string | null {
  if (r === "pildora" && para === "chakra") return o.chakra >= o.chakraMax ? `${o.nombre} tiene el Chakra al máximo.` : null;
  if (r !== "analgesico" && para === "vida") return o.vida >= o.vidaMax ? `${o.nombre} tiene la Vida al máximo.` : null;
  if (r === "botiquin" && para === "sangrado") return o.efectos.some((e) => e.nombre === "Sangrado") ? null : `${o.nombre} no está sangrando.`;
  return le(o, para as keyof Cuerpo) ? null : `A ${o.nombre} no le falta ${para === "salud" ? "Salud" : para === "velocidad" ? "Velocidad" : para === "sigilo" ? "Sigilo" : "Tenketsu"}.`;
}

/** Por qué no puede usarlo ahora, o null. */
export function motivoRemedio(c: Combate, p: Participante, o: Participante, r: Remedio, para: string, usos: number): string | null {
  if (!USOS_DE_REMEDIO[r].includes(para)) return `«para» es ${USOS_DE_REMEDIO[r].join(", ")}.`;
  if (usos < 1) return `${p.nombre} no lleva ${objetoDeRemedio(r)}.`;
  if (estaInconsciente(p)) return `${p.nombre} está inconsciente.`;
  const inm = motivoNoActua(p);
  if (inm) return inm;
  // «Sin Entablado» y «Sin un Ataque en camino» los piden el Botiquín y los analgésicos, no la píldora.
  const tranquilo = objetoDeTabla(objetoDeRemedio(r))?.preguntas["¿Qué pide?"] ?? "";
  if (r === "pildora" && o !== p) return "La píldora soldado se la toma quien la lleva.";
  if (p.entablado && /Sin Entablado/.test(tranquilo)) return `${p.nombre} está en un cuerpo a cuerpo: no puede usar ${objetoDeRemedio(r)} bajo presión.`;
  if (o !== p && p.pos && o.pos && distanciaEntre(p.pos, o.pos) > ALCANCE + 0.05) return `${o.nombre} está a más de ${ALCANCE} m: primero hay que acercarse.`;
  if (p.esPJ && /Sin un Ataque en camino/.test(tranquilo) && ataquesContraPJ(c).length) return `A ${p.nombre} le viene un ataque encima: primero tiene que resolverse.`;
  const coste = costeDeRemedio(p, usos, r).acciones;
  const libres = accionesLibres(p);
  if (coste > libres && r === "pildora") return `Tomar la píldora cuesta ${coste} acción y a ${p.nombre} no le quedan.`;
  if (coste > libres) return `Usar ${objetoDeRemedio(r)} pide el turno completo, ${coste} acciones (1 con Shunkan Riyō y dos usos), y a ${p.nombre} le quedan ${libres}.`;
  return motivoSinEfecto(o, r, para);
}

const recuperar = (o: Participante, k: keyof Cuerpo, n: number): number => {
  const van = Math.min(n, le(o, k));
  o.cuerpoActual[k] += van;
  return van;
};
const NOMBRES: Record<keyof Cuerpo, string> = { salud: "Salud", velocidad: "Velocidad", tenketsu: "Tenketsu", sigilo: "Sigilo" };

/** Lo usa: gasta las acciones. `gastados`: los usos que consume. */
export function usarRemedio(c: Combate, p: Participante, o: Participante, r: Remedio, para: string, usos: number): { motivo: string } | { resumen: string; gastados: number } {
  const no = motivoRemedio(c, p, o, r, para, usos);
  if (no) return { motivo: no };
  const coste = costeDeRemedio(p, usos, r);
  p.acciones = (p.acciones ?? 0) + coste.acciones;
  const quien = `${p.nombre} ${r === "pildora" ? "se toma una píldora soldado" : `usa ${r === "botiquin" ? "el Botiquín" : "los analgésicos"}`}${o === p ? "" : ` con ${o.nombre}`}`;
  let que: string;
  if (r === "pildora" && para === "chakra") {
    // «[4 x Tenketsu]»: lo mismo que regenerar un turno, con el Tenketsu de ahora.
    const cada = Number(/^(\d+) x Tenketsu$/.exec(formulaDeObjeto(PILDORA, "Recuperar Chakra", []))?.[1]);
    if (!cada) throw new Error("La tabla de la píldora soldado no dice cuánto Chakra da por Tenketsu.");
    const n = Math.max(0, Math.min(cada * p.cuerpoActual.tenketsu, p.chakraMax - p.chakra));
    p.chakra += n;
    que = `recupera ${n} de Chakra (${p.chakra} / ${p.chakraMax})`;
  } else if (r === "pildora") {
    const n = curar(o, curacionDe([{ valor: Number(formulaDeObjeto(PILDORA, "Curación", [])), tipo: "de Curación" }], o.cuerpoActual.salud).pv);
    que = `recupera ${n} PV (${o.vida} / ${o.vidaMax})`;
  } else if (r === "botiquin" && para === "vida") {
    const n = curar(o, curacionDe([{ valor: formulaDe(p, corchete(BOTIQUIN, "Curación", [])), tipo: "de Curación" }], o.cuerpoActual.salud).pv);
    que = `recupera ${n} PV (${o.vida} / ${o.vidaMax})`;
  } else if (r === "botiquin" && para === "sangrado") {
    o.efectos = o.efectos.filter((e) => e.nombre !== "Sangrado");
    que = "el Sangrado se detiene";
  } else {
    const k = para as keyof Cuerpo;
    const puntos = formulaDe(p, r === "analgesico" ? corchete(ANALGESICOS, "Recuperar una estadística", []) : corchete(BOTIQUIN, para === "salud" ? "Salud Curada" : "Recuperar Velocidad", []));
    que = `recupera ${recuperar(o, k, puntos)} de ${NOMBRES[k]} (${o.cuerpoActual[k]} / ${o.cuerpo[k]})`;
    if (r === "analgesico" && puntos > 0) {
      const previa = o.efectos.find((e) => e.nombre === INFECCION_CONTROLADA);
      o.efectos = o.efectos.filter((e) => e !== previa);
      const infeccion = (previa?.valor ?? 0) + formulaDe(p, corchete(ANALGESICOS, "Infección", []));
      o.efectos.push({ nombre: INFECCION_CONTROLADA, valor: infeccion, nivel: null, turnos: null, tecnica: ANALGESICOS, trata: k });
      que += `, con ${infeccion} de Infección controlada, que baja 1 cada turno; mientras dure, cada segundo que dedique a recuperar Chakra le da 1 punto más`;
    }
  }
  return { resumen: `${quien}: ${que}. Le cuesta ${coste.acciones} ${r === "pildora" ? "acción" : coste.acciones === 1 ? "acción y dos usos (Shunkan Riyō)" : "acciones"}.`, gastados: coste.usos };
}

/** Un segundo recuperando Chakra con analgésicos en el cuerpo: 1 punto de lo que tratan. */
export function alRecuperarChakra(p: Participante, segundos = 1): string | null {
  const e = p.efectos.find((x) => x.nombre === INFECCION_CONTROLADA && x.trata);
  const n = e ? recuperar(p, e.trata!, segundos) : 0;
  return n ? `los analgésicos le devuelven ${n} de ${NOMBRES[e!.trata!]}` : null;
}

/** Al cerrar el turno: resta Vida y baja 1. */
export function controladaAlFinal(p: Participante): { pierde: number; sigue: boolean } | null {
  const e = p.efectos.find((x) => x.nombre === INFECCION_CONTROLADA);
  if (!e) return null;
  const pierde = e.valor;
  e.valor -= 1;
  if (e.valor <= 0) p.efectos = p.efectos.filter((x) => x !== e);
  return { pierde, sigue: e.valor > 0 };
}
