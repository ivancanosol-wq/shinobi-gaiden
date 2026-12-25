/**
 * Combate: las especialidades de Esquiva y Bloqueo de academia (tecnicas-academia.md; Ivan, 25-12-2026).
 *
 * - Kawarimi No Jutsu: una esquiva sin lanzar aparte la Esquiva, hasta nivel [MINTx1], que también vale en el
 *   aire. Si acaba fuera de la vista de quien le ataca, su acción siguiente es sigilosa.
 * - Mugen Hanshoku: su Esquiva dura dos turnos (la de los demás, el turno en que se activa), y puede esquivar
 *   lo que no ha visto venir a costa de su potencial para el resto del combate.
 * - Gōtei No Tate: menos Sangrado, Empuje y Lesión de lo que pasa el Bloqueo.
 * - Uchi Mawashi: al bloquear un golpe físico directo, desvía el daño de sus mejoras y lo devuelve.
 * - Kōgeki No Kōtai: parte del daño bloqueado pasa sin gastar el Bloqueo, y el contragolpe es sigiloso.
 * - Choque para proteger a otro (normas 13.7): choca quien ha lanzado Choque y lo que sobra sigue hacia el otro.
 *
 * Decisiones de Claude: el Kawarimi gasta el nivel de lo que esquiva si pasa del de su Esquiva, y queda fuera
 * de la vista tras un obstáculo o una nube, o a 10 m; Mugen Hanshoku solo gasta potencial para siempre si sin
 * eso no llega a esquivar; con Kōgeki No Kōtai pasa como mucho la mitad del golpe y sin sus efectos; Uchi
 * Mawashi va con el Bloqueo y no gasta otra acción; el choque por otro se resuelve al momento.
 */
import { calcularFormula } from "../pasivas.js";
import { quitarEfecto, recibir, radioDeArea } from "./ataque.js";
import { ID_BLOQUEO, ID_ESQUIVA, type Combate, type EfectoActivo, type Participante, type TecnicaLanzada } from "./base.js";
import { tapado } from "./despiste.js";
import { masEsquiva } from "./efectos-texto.js";
import { siguienteEsSigilosa } from "./maniobras.js";
import { ALCANCE_CUERPO, distanciaEntre, esCuerpoACuerpo } from "./posiciones.js";
import { atributosEnCombate, delBandoPJ, moverAumento, nivelIntensidad, normal, potencialEsquiva, valorDe } from "./preparar.js";
import { esElemental } from "./resistencias.js";

export const MUGEN = "DEFE102E";
export const GOTEI = "DEFE201E";
export const UCHI_MAWASHI = "DEFE202E";
export const KOTAI = "DEFE203E";
/** A estos metros ya no se sigue con la vista a quien acaba de desaparecer. */
const LEJOS = 10;

const tiene = (p: Participante, id: string) => !!p.especialidades?.includes(id);
const formula = (p: Participante, f: string) => Math.max(0, calcularFormula(f, atributosEnCombate(p)) ?? 0);

// ---------------------------------------------------------------------------
// Esquiva, Kawarimi y Mugen Hanshoku
// ---------------------------------------------------------------------------

/** Potencial de Esquiva al activarla, sin lo que Mugen Hanshoku ya ha gastado en este combate. */
export const potencialMaximo = (p: Participante): number => Math.max(0, potencialEsquiva(atributosEnCombate(p)) + masEsquiva(p) - (p.potencialPerdido ?? 0));

export function prepararKawarimi(p: Participante, t: TecnicaLanzada): string[] {
  p.kawarimi = { nivel: valorDe(t.efectos, /^de nivel maximo$/) };
  if (!p.esquiva) {
    p.esquiva = { nivel: 1, potencial: potencialMaximo(p) };
    p.cooldowns[ID_ESQUIVA] = 2;
  }
  return [`Kawarimi: su siguiente esquiva de este turno llega a técnicas de nivel ${p.kawarimi.nivel} (resolver_ataque con «esquiva»; le quedan ${p.esquiva.potencial} de potencial)`];
}

/** Nivel que esquiva ahora y puntos que le cuesta una técnica de ese nivel. */
export function alcanceDeEsquiva(p: Participante, nivelT: number): { nivel: number; coste: number } {
  const suyo = p.esquiva!.nivel;
  const nivel = Math.max(suyo, p.kawarimi?.nivel ?? 0);
  return { nivel, coste: nivelT === 0 ? 1 : nivelT > suyo && nivelT <= nivel ? nivelT : suyo };
}

/** Solo Mugen Hanshoku puede esquivar un ataque que no se ha visto venir (normas 13.6). */
export const esquivaLoOculto = (p: Participante): boolean => tiene(p, MUGEN);

/** Mugen Hanshoku: esquiva lo que no ha visto venir gastando la diferencia para el resto del combate. */
export function reaccionarAlSigilo(p: Participante, diferencia: number): string | null {
  if (!tiene(p, MUGEN) || diferencia <= 0 || potencialMaximo(p) < diferencia) return null;
  p.potencialPerdido = (p.potencialPerdido ?? 0) + diferencia;
  return `Mugen Hanshoku: reacciona aunque no lo veía venir y pierde ${diferencia} de potencial de Esquiva el resto del combate.`;
}

/** Tras esquivar con el Kawarimi: si su atacante lo pierde de vista, lo siguiente que haga es sigiloso. */
export function desaparecer(c: Combate, p: Participante, de: Participante): string {
  delete p.kawarimi;
  const lejos = !!p.pos && !!de.pos && distanciaEntre(p.pos, de.pos) >= LEJOS;
  if (!lejos && !tapado(c, de, p)) return `En su lugar queda un objeto. ${de.nombre} ve dónde reaparece: no hay distancia ni cobertura para ocultarse.`;
  siguienteEsSigilosa(p, "Kawarimi No Jutsu", c.turno + 1);
  if (!delBandoPJ(c, p)) p.inadvertido = { ...p.inadvertido, posicion: true };
  return `En su lugar queda un objeto. ${de.nombre} no ve dónde reaparece: la siguiente acción de ${p.nombre} es sigilosa, hasta el turno que viene.`;
}

/** Al activarla: la Velocidad de sus mejoras, mientras dure. */
export function ponerEsquiva(p: Participante, t: TecnicaLanzada): void {
  quitarEsquiva(p);
  p.esquiva = { nivel: Math.max(1, t.nivel), potencial: potencialMaximo(p) };
  const velocidad = valorDe(t.efectos, /^de velocidad$/);
  if (!velocidad) return;
  const aumento = { velocidad };
  moverAumento(p, aumento, 1);
  p.efectos.push({ nombre: "Velocidad", valor: velocidad, nivel: null, turnos: null, origen: ID_ESQUIVA, tecnica: t.nombre, aumento });
}
export function quitarEsquiva(p: Participante): void {
  p.esquiva = null;
  for (const e of p.efectos.filter((x) => x.origen === ID_ESQUIVA)) quitarEfecto(p, e);
  p.efectos = p.efectos.filter((x) => x.origen !== ID_ESQUIVA);
}

/** Al cerrar el turno: la Esquiva dura el turno en que se activa; con Mugen Hanshoku, dos si le queda potencial. */
export function esquivaAlFinal(p: Participante): void {
  delete p.kawarimi;
  if (!p.esquiva) return;
  if (tiene(p, MUGEN) && p.esquiva.potencial > 0 && !p.esquiva.segundo) {
    p.esquiva.segundo = true;
    // El cooldown empieza al acabar el segundo.
    if (p.cooldowns[ID_ESQUIVA]) p.cooldowns[ID_ESQUIVA] += 1;
    return;
  }
  quitarEsquiva(p);
}

// ---------------------------------------------------------------------------
// Bloqueo
// ---------------------------------------------------------------------------

/** El Bloqueo activo no recupera resistencia por lanzarlo otra vez. */
export const motivoBloqueo = (p: Participante, id: string): string | null =>
  id === ID_BLOQUEO && p.bloqueo && p.mantenidas.some((m) => m.id === ID_BLOQUEO) && !p.bloqueo.renovable
    ? `${p.nombre} ya tiene el Bloqueo activo, con ${p.bloqueo.resistencia} de resistencia: no hace falta lanzarlo otra vez. Solo la recupera si lo desactiva y pasa su cooldown, o con la Postura Defensiva.`
    : null;

export const motivoUchi = (p: Participante, id: string): string | null =>
  id === UCHI_MAWASHI && !p.bloqueo ? `Uchi Mawashi desvía parte de un golpe que se bloquea: ${p.nombre} necesita el Bloqueo activo (${ID_BLOQUEO}).` : null;

export function prepararUchi(p: Participante, t: TecnicaLanzada): string[] {
  p.desvia = valorDe(t.efectos, /^de dano desviado$/);
  return [`Uchi Mawashi: al bloquear el siguiente golpe físico directo de este turno desvía hasta ${p.desvia} de daño de sus mejoras; no gasta acción`];
}

/** Físico y directo: ni elemental ni de área. */
const fisicoDirecto = (t: TecnicaLanzada) => /taijutsu|bukijutsu/.test(normal(t.naturaleza)) && !esElemental(t) && radioDeArea(t) <= 0 && !t.forma && !t.centroUsuario;

/** Antes de gastar el Bloqueo: lo que desvía Uchi Mawashi y lo que Kōgeki No Kōtai deja pasar. */
export function alBloquear(p: Participante, t: TecnicaLanzada, daño: number): { desviado: number; directo: number } {
  const desviado = p.desvia && fisicoDirecto(t) ? Math.min(p.desvia, t.mejoraDaño ?? 0, daño) : 0;
  if (desviado) delete p.desvia;
  const directo = tiene(p, KOTAI) ? Math.min(formula(p, "MFUEx10"), Math.floor((daño - desviado) / 2)) : 0;
  return { desviado, directo };
}

const DEL_IMPACTO = ["Sangrado", "Lesión"];
/** Gōtei No Tate: menos cortes y lesiones de lo que pasa el Bloqueo. */
export function suavizar(p: Participante, efectos: EfectoActivo[]): EfectoActivo[] {
  if (!tiene(p, GOTEI)) return efectos;
  const menos = formula(p, "MFUE+MCCK");
  return efectos.flatMap((e) => {
    if (!DEL_IMPACTO.includes(e.nombre)) return [e];
    const valor = e.valor - menos;
    return valor > 0 ? [{ ...e, valor, nivel: e.nivel ? nivelIntensidad(valor) : e.nivel }] : [];
  });
}
/** Y metros menos de Empuje. */
export const menosEmpuje = (p: Participante): number => (tiene(p, GOTEI) ? formula(p, "MFUE+MCCK") : 0);

/** Tras aguantar el golpe entero: lo que devuelve Uchi Mawashi y el contragolpe de Kōgeki No Kōtai. */
export function trasBloquear(c: Combate, p: Participante, de: Participante, t: TecnicaLanzada, desviado: number, entero: boolean): string | null {
  const cerca = !p.pos || !de.pos || distanciaEntre(p.pos, de.pos) <= ALCANCE_CUERPO + 0.05;
  const partes: string[] = [];
  if (desviado) {
    const devuelve = cerca && esCuerpoACuerpo(t);
    if (devuelve) recibir(de, desviado, []);
    partes.push(`Uchi Mawashi desvía ${desviado} de daño${devuelve ? ` y se lo devuelve a ${de.nombre} (${de.vida} / ${de.vidaMax} PV)` : ""}.`);
  }
  if (entero && cerca && tiene(p, KOTAI)) {
    siguienteEsSigilosa(p, "Kōgeki No Kōtai", c.turno + 1, de.nombre);
    partes.push(`Kōgeki No Kōtai: si lo siguiente que hace ${p.nombre} es un Taijutsu contra ${de.nombre}, es sigiloso.`);
  }
  return partes.join(" ") || null;
}

// ---------------------------------------------------------------------------
// Choque para proteger a otro
// ---------------------------------------------------------------------------

/** Quién de su bando ha lanzado Choque y un ninjutsu para parar lo que va contra `o`, si `o` no choca él mismo. */
export function quienLoProtege(c: Combate, de: Participante, o: Participante): Participante | undefined {
  if ((o.reaccion ?? o.ultima)?.choque) return undefined;
  return c.participantes.find((p) => p !== o && p !== de && delBandoPJ(c, p) === delBandoPJ(c, o) && !!p.reaccion?.choque);
}

/** Al cerrar el turno: lo que solo duraba este. */
export function defensasAlFinal(p: Participante): void {
  esquivaAlFinal(p);
  delete p.desvia;
}
