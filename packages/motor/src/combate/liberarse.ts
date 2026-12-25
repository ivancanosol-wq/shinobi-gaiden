/**
 * Combate: las especialidades de Resistencia de academia (tecnicas-academia.md; Ivan, 25-12-2026).
 *
 * - Jihi y Ranhansha: atrapado, activa ya su Instinto De Supervivencia a costa de Velocidad o de Sigilo.
 * - Futatsu: si un control mental le gana por no más que su Umbral, su cuerpo queda inmóvil, pero no obedece.
 * - Tekkō, Tōsō y Gōryū: tras liberarse con una de ellas, el turno siguiente no puede atacar.
 *
 * Tekkō y las demás suben por turno en comparativas.ts (alLiberarse); Ugoki, también allí.
 */
import { efectosAlCuerpo, aplicarEfecto, estaInconsciente } from "./ataque.js";
import type { Combate, EfectoActivo, Participante, TecnicaLanzada } from "./base.js";
import { UMBRAL, type TipoResistencia } from "./comparativas.js";
import { BAJO_CONTROL, bajoControl, marcas } from "./ilusiones.js";
import { atributosEnCombate, valorDe } from "./preparar.js";
import { desactivarMantenida } from "./tecnicas.js";

export const JIHI = "RESI103E";
export const RANHANSHA = "RESI203E";
export const FUTATSU = "RESI202E";
export const AGOTADO = "Agotado";
const CANSAN: Record<TipoResistencia, string> = { control_fisico: "RESI101E", control_mental: "RESI201E", ilusion: "RESI301E" };

export const activaInstinto = (id: string): boolean => id === JIHI || id === RANHANSHA;

export function motivoInstinto(p: Participante, id: string): string | null {
  if (!activaInstinto(id)) return null;
  if (!marcas(p).length && !bajoControl(p)) return `${p.nombre} no está en ninguna ilusión ni bajo ningún control: no hay Instinto De Supervivencia que activar.`;
  return p.alerta ? `${p.nombre} ya tiene activo su Instinto De Supervivencia este turno.` : null;
}

export function activarInstinto(p: Participante, t: TecnicaLanzada): string[] {
  if (!activaInstinto(t.id)) return [];
  p.alerta = true;
  const [estadistica, valor] = t.id === JIHI ? ["Velocidad", -valorDe(t.efectos, /^de velocidad por autolesion$/)] : ["Sigilo", -valorDe(t.efectos, /^de sigilo por mareo$/)];
  t.efectos = [];
  if (valor > 0) for (const e of efectosAlCuerpo([{ valor, tipo: `de Reducción de ${estadistica}` }], t.id)) aplicarEfecto(p, { ...e, tecnica: t.nombre });
  return [`${t.nombre} activa su Instinto De Supervivencia: quien lo tiene atrapado pierde Inteligencia para retenerlo este turno${valor > 0 ? `; ${p.nombre} pierde ${valor} de ${estadistica}` : ""}`];
}

// ---------------------------------------------------------------------------
// Futatsu
// ---------------------------------------------------------------------------

const segunda = (p: Participante) => p.mantenidas.find((m) => m.id === FUTATSU);

/** El control mental entra, pero no manda: `margen`, por cuánto le ha ganado. null: manda. */
export function segundaMente(a: Participante, o: Participante, t: TecnicaLanzada | null, margen: number, turnos = 2): string | null {
  const m = segunda(o);
  if (!t || !m || margen > valorDe(m.efectos ?? [], UMBRAL)) return null;
  const seMantiene = a.mantenidas.some((x) => x.id === t.id);
  const e: EfectoActivo = { nombre: BAJO_CONTROL, valor: 1, nivel: null, turnos: seMantiene ? null : turnos, origen: t.id, tecnica: t.nombre, lanzador: a.nombre, noObedece: true, ...(seMantiene ? { de: a.nombre } : {}) };
  o.efectos = [...o.efectos.filter((x) => !(x.nombre === BAJO_CONTROL && x.origen === t.id && x.lanzador === a.nombre)), e];
  o.atrapado = 0;
  return `Futatsu: ${t.nombre} no manda en ${o.nombre}. Su cuerpo queda inmóvil, pero no obedece, no actúa y no revela secretos mientras lo mantenga o hasta que se libere.`;
}

/** Inmóvil por su segunda mente. */
export function motivoFutatsu(p: Participante): string | null {
  const e = segunda(p) && p.efectos.find((x) => x.nombre === BAJO_CONTROL && x.noObedece);
  return e ? `${p.nombre} resiste ${e.tecnica} con Futatsu: su cuerpo está inmóvil, no obedece ni actúa. Puede liberarse con resistir_control (control_mental, liberandose).` : null;
}
/** El margen de un control que no se resuelve con Destreza contra Inteligencia. */
export const margenMental = (a: Participante, o: Participante): number => atributosEnCombate(a).INT - atributosEnCombate(o).DES;

// ---------------------------------------------------------------------------
// Agotamiento
// ---------------------------------------------------------------------------

/** Se ha liberado: si ha sido con Tekkō, Tōsō o Gōryū, la técnica acaba y el turno siguiente queda agotado. */
export function cansarseAlLiberarse(p: Participante, tipo: TipoResistencia): string | null {
  const m = p.mantenidas.find((x) => x.id === CANSAN[tipo]);
  if (!m || !desactivarMantenida(p, m.id)) return null;
  p.agotara = m.nombre;
  return `${m.nombre} se acaba al liberarse: el turno que viene ${p.nombre} estará agotado y solo podrá moverse o defenderse.`;
}

/** Al empezar el turno. */
export function agotadosDelTurno(c: Combate): string[] {
  return c.participantes.flatMap((p) => {
    const tecnica = p.agotara;
    delete p.agotara;
    if (!tecnica || estaInconsciente(p)) return [];
    p.efectos.push({ nombre: AGOTADO, valor: 1, nivel: null, turnos: 1, tecnica });
    return [`${p.nombre} está agotado tras ${tecnica}: este turno solo puede moverse o defenderse.`];
  });
}
