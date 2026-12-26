/** Combate: acciones (parte de combate.ts, dividido por mecánica el 19-12-2026). */
import { INFECCION_CONTROLADA } from "./remedios.js";
import type { ModoArma } from "../armas.js";
import { SIN_MOVERSE } from "./pactos.js";
import { TECNICAS_QUE_CORTAN, VARIANTE_QUE_CORTA } from "../cortes.js";
import { calcularChakra, calcularVida, modificador, type Atributos, type Cuerpo } from "../atributos.js";
import { tirarDado, type Aleatorio } from "../dados.js";
import { calcularFormula, efectosDe, type Atr, type EfectoCalculado } from "../pasivas.js";
import { reglaEspecialidad, type CondicionEsp, type ReglaEspecialidad } from "../especialidades.js";
import type { DatosInvocacion, InvocacionCalculada, FichaJefe } from "../invocaciones.js";
import { motivoConcentrado } from "./concentrado.js";
import { PANICO, brazosPerdidos } from "./cuerpo-ajeno.js";
import { aplicarEfecto, estaInconsciente } from "./ataque.js";
import { type Combate, type Participante } from "./base.js";
import { delBandoPJ, motivoInmovilizado, type NivelIntensidad } from "./preparar.js";
import { finDeTurno } from "./turno.js";
// ---------------------------------------------------------------------------
// Acciones por turno, grupos y Restricción (normas 13.1, 13.6, 13.9 y 14)
// ---------------------------------------------------------------------------

/**
 * Normas 13.9: miembros de un grupo que siguen en pie. Cada vez que el grupo
 * pierde los PV de un miembro (PV del grupo ÷ miembros), cae uno.
 */
export function enPie(p: Participante): number {
  if (!p.miembros) return p.vida > 0 ? 1 : 0;
  const porMiembro = p.vidaMax / p.miembros;
  return Math.max(0, Math.min(p.miembros, Math.ceil(p.vida / porMiembro - 1e-9)));
}

/** Normas 13.1 (Ivan, 22-12-2026): acciones normales por turno; las de movimiento van aparte (plan.ts). */
export const ACCIONES = 3;

/** Normas 13.1 y 13.9: 3 acciones por turno; un grupo, 1 por miembro en pie (máximo 3). El crítico de iniciativa suma 1 en el primer turno; cada brazo incapacitado quita 1 (Hebikimo). */
export function accionesMaximas(p: Participante): number {
  const max = (p.miembros ? Math.min(ACCIONES, enPie(p)) : p.invocacion?.acciones ?? ACCIONES) + (p.accionExtra ?? 0) - brazosPerdidos(p);
  // Cayendo (huecos.ts) o aturdido (aturdido.ts), solo le queda una.
  return Math.min(max, p.enCaida?.acciones ?? max, p.aturdido ? 1 : max);
}

/** Acciones normales que le quedan este turno. */
export const accionesLibres = (p: Participante): number => Math.max(0, accionesMaximas(p) - (p.acciones ?? 0));

/**
 * Cuenta una acción del turno. Esquivar no cuenta: gasta movimiento; chocar
 * gasta la de Choque y la del ninjutsu, al lanzarlos (13.7); bloquear
 * gasta la acción y el movimiento de ese segundo (plan.ts). Devuelve el motivo si ya no le quedan.
 * `reaccionaEn`: se defiende en ese segundo; si lo había dejado pasar esperando, usa esa acción.
 */
export function gastarAccion(p: Participante, reaccionaEn?: number): string | null {
  const concentrado = motivoConcentrado(p);
  if (concentrado) return concentrado;
  if (reaccionaEn !== undefined && p.saltados?.includes(reaccionaEn)) {
    p.saltados = p.saltados.filter((s) => s !== reaccionaEn);
    return null;
  }
  const max = accionesMaximas(p);
  if ((p.acciones ?? 0) >= max) {
    if (p.enCaida) return `${p.nombre} ha caído este turno: solo tenía 1 acción, y ya la ha gastado (normas 14, Cayendo).`;
    if (p.aturdido) return `${p.nombre} está aturdido: este turno solo tenía 1 acción, y ya la ha gastado (normas 14, Aturdido).`;
    return p.miembros
      ? `${p.nombre} ya ha hecho sus ${max} acciones este turno (1 por miembro en pie, normas 13.9).`
      : `${p.nombre} ya ha hecho sus ${max} acciones este turno (normas 13.1). Esquivar gasta movimiento, no acciones; bloquear, las dos de su segundo; chocar, dos acciones: Choque y el ninjutsu.`;
  }
  p.acciones = (p.acciones ?? 0) + 1;
  return null;
}

/** Con una acción por segundo: no un grupo, que ataca a la vez, ni quien tiene menos de 3, que las usa cuando quiere. */
const vaPorSegundos = (p: Participante): boolean => (p.miembros ?? 1) <= 1 && accionesMaximas(p) >= ACCIONES;

/**
 * Por qué no puede bloquear en ese segundo, o null (normas 13.1; Ivan, 26-12-2026): el Bloqueo gasta la
 * acción de su segundo. La que dejó pasar al esperar vale; la que ya usó en otra cosa, no, salvo que le
 * quede la de más del crítico de iniciativa. Sin segundo (combates de antes, Entablar), basta con que le quede una.
 */
export function motivoSinAccionParaBloquear(p: Participante, segundo?: number): string | null {
  const usadas = p.acciones ?? 0;
  if (segundo !== undefined && vaPorSegundos(p)) {
    if (segundo > usadas || p.saltados?.includes(segundo)) return null;
    if (accionesMaximas(p) > ACCIONES && accionesLibres(p) > 0) return null;
    return `${p.nombre} ya ha gastado su acción del segundo ${segundo}: bloquear gasta la acción y el movimiento de ese segundo (normas 13.1). Se resuelve con «ninguna».`;
  }
  return accionesLibres(p) < 1 ? `A ${p.nombre} no le quedan acciones para bloquear (gasta 1 acción y 1 de movimiento; normas 13.1). Se resuelve con «ninguna».` : null;
}
/** Gasta la acción del segundo en que bloquea: las de antes que no usó ya han pasado. */
export function gastarAlBloquear(p: Participante, segundo?: number): void {
  if (segundo !== undefined && vaPorSegundos(p) && segundo > (p.acciones ?? 0)) p.acciones = segundo;
  else gastarAccion(p, segundo);
}

/** Normas 13.6: un Hide por turno. */
export function gastarHide(p: Participante): string | null {
  if ((p.hides ?? 0) >= 1) return `${p.nombre} ya ha hecho una acción oculta este turno (normas 13.6: un Hide por turno).`;
  p.hides = (p.hides ?? 0) + 1;
  return null;
}

export const TOPE_RESTRICCION: Record<NivelIntensidad, number> = { básico: 4, medio: 3, crítico: 1 };

/** Normas 14: con Restricción, nivel máximo de jutsu 4 (básica), 3 (media) o 1 (crítica). */
export function topeRestriccion(p: Participante): number | null {
  const r = p.efectos.filter((e) => e.nombre === "Restricción" && e.nivel);
  return r.length ? Math.min(...r.map((e) => TOPE_RESTRICCION[e.nivel!])) : null;
}

/** Normas 14: superar el tope de Restricción bloquea 1 Tenketsu por nivel excedido. */
export function castigoRestriccion(p: Participante, nivel: number): string | null {
  const tope = topeRestriccion(p);
  if (tope === null || nivel <= tope) return null;
  const exceso = nivel - tope;
  aplicarEfecto(p, { nombre: "Bloqueo", valor: exceso, nivel: null, turnos: null });
  p.cuerpoActual.tenketsu = Math.max(0, p.cuerpoActual.tenketsu);
  return `${p.nombre} lanza a nivel ${nivel} con Restricción (máximo ${tope}): se le bloquean ${exceso} Tenketsu (normas 14).`;
}

/** También la controlada de los analgésicos (remedios.ts). */
const esInfeccion = (e: { nombre: string }) => e.nombre === "Infección" || e.nombre === INFECCION_CONTROLADA;

/** Pierde Salud por Sangrado; cada punto expulsa uno de Infección (normas 14). */
export function sangrar(p: Participante, n: number): void {
  p.cuerpoActual.salud -= n;
  for (const inf of p.efectos.filter((x) => esInfeccion(x))) {
    const van = Math.min(n, inf.valor);
    inf.valor -= van;
    n -= van;
    if (inf.valor <= 0) p.efectos = p.efectos.filter((x) => x !== inf);
  }
}

/** Normas 14: la ayuda médica expulsa la Infección. */
export function expulsarInfeccion(p: Participante): boolean {
  const antes = p.efectos.length;
  p.efectos = p.efectos.filter((x) => !esInfeccion(x));
  return p.efectos.length < antes;
}

/** Respiración (13.1): empieza o deja de aguantar la respiración. */
export function cambiarRespiracion(p: Participante, sinAire: boolean): string {
  if (sinAire) {
    if (p.sinAire === undefined || p.sinAire === null) p.sinAire = 0;
    return `${p.nombre} aguanta la respiración (${p.sinAire} de 3 turnos).`;
  }
  p.sinAire = null;
  return `${p.nombre} vuelve a respirar.`;
}

/**
 * Huir (normas 13.10): se declara como acción. Escapa si supera en Velocidad
 * a todos sus perseguidores durante el turno completo (se comprueba en
 * finDeTurno). Quien tiene Nunca Eludir no puede (normas 7).
 */
export function intentarHuir(p: Participante, c: Combate, rasgos: string[] = []): { resumen: string } | { motivo: string } {
  if (rasgos.includes("Nunca Eludir")) return { motivo: `${p.nombre} tiene Nunca Eludir: no puede huir ni rendirse (normas 7).` };
  if (estaInconsciente(p)) return { motivo: `${p.nombre} está inconsciente.` };
  const inm = motivoInmovilizado(p);
  if (inm) return { motivo: inm };
  if (p.efectos.some((e) => e.nombre === SIN_MOVERSE)) return { motivo: `${p.nombre} no puede moverse: tampoco huir.` };
  const persiguen = c.participantes.filter((x) => delBandoPJ(c, x) !== delBandoPJ(c, p) && !estaInconsciente(x));
  const mas = persiguen.filter((x) => x.cuerpoActual.velocidad >= p.cuerpoActual.velocidad);
  p.huyendo = true;
  // Onitsuki: «al intentar huir, el usuario siempre es más rápido».
  const panico = p.efectos.find((e) => e.nombre === PANICO);
  if (panico) return { resumen: `${p.nombre} intenta huir en pánico, pero ${panico.lanzador} siempre es más rápido (${panico.tecnica}): si no se libera, no escapará al final del turno.` };
  return {
    resumen: mas.length
      ? `${p.nombre} intenta huir, pero ${mas.map((x) => x.nombre).join(", ")} es igual o más rápido: si nada cambia, no escapará al final del turno.`
      : `${p.nombre} huye con Velocidad ${p.cuerpoActual.velocidad}, más que sus perseguidores: si nadie lo frena este turno, escapa al cerrar el turno. También puede escapar con una acción sigilosa fuera de su vista (tirada_sigilo).`,
  };
}
