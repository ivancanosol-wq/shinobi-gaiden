/**
 * Combate: Concentrado (Ivan, 24-12-2026) y lo que rompe la concentración.
 *
 * Cualquiera puede concentrarse en su turno. Cada segundo gasta 1 acción. Mientras tanto no usa
 * técnicas ni se mueve, así que tampoco esquiva ni bloquea. Recupera Chakra por segundo:
 * - el primero es la regeneración por Tenketsu de siempre (4 × Tenketsu, una vez por turno, con lo que
 *   sumen las técnicas mantenidas), y se recibe en el acto;
 * - los demás, 2 × Tenketsu cada uno, y solo si nada le ha roto la concentración.
 * El jugador actúa el último, así que sigue concentrado hasta que se resuelven los ataques que le
 * lleguen al empezar el turno siguiente (`espera`); después actúa con normalidad. Los demás, hasta que
 * acaba el turno.
 *
 * Lo mismo que saca del estado corta las técnicas mantenidas que exigen concentración (`EXIGE`) y los
 * genjutsus mantenidos: quedar aturdido, inmovilizado, inconsciente o cayendo, un golpe que quite el 20 % de la
 * Vida máxima o una técnica que lo diga: Horobi No Uta (INAV303E), Hauringuurufu (INLO301E) y, solo las
 * técnicas de nivel 3 o menos con coste por turno, Seikan Bakunen (SHOK202E).
 * A quien recibe Heddo Batto (YOTS102E) con Raiton Chakura Mōdo no se le deja concentrarse ni regenerar
 * 2 turnos, y el infectado por Akumu Kansen (INMU201E) la pierde con golpes más flojos.
 *
 * Decisiones de Claude: los números del Chakra; que cada punto de Akumu Kansen baje 1 el 20 % (5 % como
 * mínimo); que el aullido solo lo sufran los rivales, porque los aliados oyen la voz del usuario.
 */
import { cerrarCampo } from "./ilusiones.js";
import { interrumpe, perderPreparacion } from "./interrumpir.js";
import { alRecuperarChakra } from "./remedios.js";
import { SORDO } from "./alterados.js";
import { aplicarEfecto, estaInconsciente, type ResultadoAtaque } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { regenerarChakra } from "./comparativas.js";
import { accionesLibres } from "./acciones.js";
import { ataquesContraPJ } from "./plan.js";
import { distanciaEntre } from "./posiciones.js";
import { atributosEnCombate, buscarParticipante, delBandoPJ, modDe, motivoInmovilizado, normal, valorDe } from "./preparar.js";
import { desactivarMantenida } from "./tecnicas.js";
import { cortarGiro } from "./tsuga.js";

/** En las ventanas del turno va en la lista como una técnica más; `cantidad`, los segundos. */
export const CONCENTRARSE = "CONCENTRARSE";
/** Lo mismo, para los clones; `cantidad`, cuántos. */
export const CLONES_CONCENTRADOS = "CONCENTRARSE:CLON";
/** Vida máxima que tiene que quitar un golpe para romper la concentración, en tanto por ciento. */
export const GOLPE_QUE_DESCONCENTRA = 20;
const MINIMO_QUE_DESCONCENTRA = 5;
const SIN_CONCENTRACION = "Sin concentración";
const LE_CUESTA = "Le cuesta concentrarse";

/** Mantenidas cuyo texto pide concentración: los rollos de los Maki, el coro de sapos, el dragón Kujaku, el control de Shihai No Enshuu y el ciclón de los Tatsumaki. */
const exigeConcentracion = (m: Participante["mantenidas"][number]): boolean => !!m.genjutsu || /^MAKI/.test(m.id) || ["INGA303E", "KUJA203E", "KUJA301E", "TATS103E"].includes(m.id);

/** Chakra de cada segundo después del primero. */
export const chakraPorSegundo = (p: Participante): number => 2 * Math.max(0, p.cuerpoActual.tenketsu);

/** Concentrado: ni técnicas ni moverse. */
export const motivoConcentrado = (p: Participante): string | null =>
  p.concentrado
    ? `${p.nombre} está concentrado: ${p.concentrado.espera ? "primero recibe sin defenderse los ataques que le llegan (resolver_ataque con «ninguna»); después ya puede actuar" : "hasta que acabe el turno no usa técnicas ni se mueve, esquiva o bloquea"}.`
    : null;

/** Heddo Batto: ni se concentra ni regenera Chakra. */
export const motivoSinConcentracion = (p: Participante): string | null => {
  const e = p.efectos.find((x) => x.nombre === SIN_CONCENTRACION);
  return e ? `${p.nombre} no puede concentrarse ni regenerar Chakra todavía (${e.tecnica}).` : null;
};

/** Entra en el estado: un segundo por acción. */
export function concentrarse(p: Participante, segundos: number): { motivo: string } | { resumen: string; ganado: number; porLlegar: number } {
  const no =
    (estaInconsciente(p) ? `${p.nombre} está inconsciente.` : null) ??
    (p.concentrado ? `${p.nombre} ya está concentrado.` : null) ??
    (p.invocacion?.clon?.medita ? `${p.nombre} solo reúne chakra natural (Bunshin Meisō).` : null) ??
    motivoSinConcentracion(p) ??
    (p.aturdido || p.cayendo || p.enCaida ? `${p.nombre} está ${p.aturdido ? "aturdido" : "cayendo"}: no puede concentrarse.` : null) ??
    motivoInmovilizado(p);
  if (no) return { motivo: no };
  const libres = accionesLibres(p);
  if (!Number.isInteger(segundos) || segundos < 1) return { motivo: "Di cuántos segundos se concentra: de 1 a 3." };
  if (segundos > libres) return { motivo: `Cada segundo concentrado gasta 1 acción y a ${p.nombre} le quedan ${libres}.` };
  p.acciones = (p.acciones ?? 0) + segundos;
  // Un clon gana Chakra para su dueño (Ivan, 24-12-2026): todos sus segundos, al acabar.
  if (p.invocacion?.clon) {
    p.concentrado = { segundos };
    const porLlegar = segundos * chakraPorSegundo(p);
    return { ganado: 0, porLlegar, resumen: `${p.nombre} se concentra: al acabar el turno le da ${porLlegar} de Chakra a ${p.invocador} si nada lo deshace ni le rompe la concentración. Hasta entonces no usa técnicas ni se mueve, esquiva o bloquea.` };
  }
  let ganado: number;
  if (p.regenerado) {
    const antes = p.chakra;
    p.chakra = Math.min(p.chakraMax, p.chakra + chakraPorSegundo(p));
    ganado = p.chakra - antes;
    alRecuperarChakra(p);
  } else ganado = regenerarChakra(p).ganado;
  p.concentrado = { segundos: segundos - 1 };
  const porLlegar = (segundos - 1) * chakraPorSegundo(p);
  return {
    ganado,
    porLlegar,
    resumen: `${p.nombre} se concentra ${segundos} s: recupera ${ganado} de Chakra${porLlegar ? ` y otros ${porLlegar} si nada le rompe la concentración` : ""} (${p.chakra} / ${p.chakraMax}). ${p.esPJ ? "Hasta que se resuelvan los próximos ataques contra él" : "Lo que queda de turno"} no usa técnicas ni se mueve, esquiva o bloquea.`,
  };
}

/** Acaba bien: recupera lo que faltaba. */
function terminar(c: Combate, p: Participante): string | null {
  const k = p.concentrado;
  delete p.concentrado;
  if (!k?.segundos || estaInconsciente(p)) return null;
  if (p.invocacion?.clon) {
    const o = buscarParticipante(c, p.invocador ?? "");
    if (!o || estaInconsciente(o)) return null;
    const tenia = o.chakra;
    o.chakra = Math.min(o.chakraMax, o.chakra + k.segundos * chakraPorSegundo(p));
    return `${p.nombre}, concentrado, le da ${o.chakra - tenia} de Chakra a ${o.nombre} (${o.chakra} / ${o.chakraMax}).`;
  }
  const antes = p.chakra;
  p.chakra = Math.min(p.chakraMax, p.chakra + k.segundos * chakraPorSegundo(p));
  alRecuperarChakra(p, k.segundos);
  return p.chakra > antes ? `${p.nombre} sale de su concentración con ${p.chakra - antes} de Chakra más (${p.chakra} / ${p.chakraMax}).` : null;
}

/** Al cerrar el turno. El PJ aún tiene que recibir lo que le lancen ahora. */
export function concentradosAlFinal(c: Combate): string[] {
  return c.participantes.flatMap((p) => {
    romperSiNoPuede(p);
    if (!p.concentrado) return [];
    if (p.esPJ && !p.concentrado.espera) {
      p.concentrado.espera = true;
      return [];
    }
    return terminar(c, p) ?? [];
  });
}

/** El PJ, cuando ya no le queda ningún ataque por recibir. */
export function salirDeConcentracion(c: Combate): string | null {
  const p = c.participantes.find((x) => x.esPJ);
  return p?.concentrado?.espera && !ataquesContraPJ(c).length ? terminar(c, p) : null;
}

// ---- Lo que la rompe ----

/** Pierde la concentración: sale del estado y se cortan las mantenidas que la exigen. */
export function romperConcentracion(p: Participante, por: string, soloTecnicas?: { nivel: number }): string | null {
  const cortadas = p.mantenidas.filter((m) => exigeConcentracion(m) && (!soloTecnicas || (m.porTurno > 0 && (m.nivel ?? 0) <= soloTecnicas.nivel)));
  const estaba = !soloTecnicas && !!p.concentrado;
  const campo = !soloTecnicas && cerrarCampo(p);
  if (!estaba && !cortadas.length && !campo) return null;
  if (estaba) delete p.concentrado;
  for (const m of cortadas) desactivarMantenida(p, m.id);
  return `${p.nombre} pierde la concentración (${por})${cortadas.length ? `: se corta ${cortadas.map((m) => m.nombre).join(" y ")}` : ""}${campo ? "; el pergamino de Genso Tekina Hogo cae" : ""}.`;
}

/** Inconsciente, cayendo (huecos.ts) o inmovilizado no se sostiene. */
export const romperSiNoPuede = (p: Participante): string | null =>
  estaInconsciente(p) ? romperConcentracion(p, "inconsciente") : p.cayendo ? romperConcentracion(p, "está cayendo") : motivoInmovilizado(p) ? romperConcentracion(p, "inmovilizado") : null;

/** Tras cada golpe: el que quita mucha Vida, el que inmoviliza y los que lo dicen. */
export function desconcentrarAlGolpear(c: Combate, atq: Participante, obj: Participante, t: TecnicaLanzada, r: ResultadoAtaque, perdida: number): string | null {
  const notas: (string | null)[] = [];
  if (r.receptor === obj.nombre && t.id === "YOTS102E" && atq.mantenidas.some((m) => /raiton chakura modo/.test(normal(m.nombre)))) {
    aplicarEfecto(obj, { nombre: SIN_CONCENTRACION, valor: 1, nivel: null, turnos: 3, origen: t.id, tecnica: t.nombre });
    notas.push(`${obj.nombre} no puede concentrarse ni regenerar Chakra en 2 turnos.`, romperConcentracion(obj, t.nombre));
  }
  const menos = Math.max(0, ...obj.efectos.filter((e) => e.nombre === LE_CUESTA).map((e) => e.valor));
  const hace = Math.max(MINIMO_QUE_DESCONCENTRA, GOLPE_QUE_DESCONCENTRA - menos);
  const corta = r.receptor === obj.nombre && atq !== obj && interrumpe(t);
  const fuerte = perdida > 0 && perdida * 100 >= hace * obj.vidaMax;
  if (corta || fuerte) notas.push(romperConcentracion(obj, corta ? t.nombre : "por el golpe"));
  notas.push(romperSiNoPuede(obj));
  // Lo que aún preparaba se pierde con lo mismo que rompe la concentración (interrumpir.ts).
  const aturdido = obj.efectos.some((e) => e.nombre === "Aturdido" && e.origen === t.id) && r.receptor === obj.nombre;
  if (corta || fuerte || aturdido || obj.efectos.some((e) => e.nombre === SIN_CONCENTRACION) || estaInconsciente(obj) || obj.cayendo || motivoInmovilizado(obj)) notas.push(perderPreparacion(c, obj));
  // El Tsūga dura varios segundos: interrumpirlo lo para (Ivan, 29-12-2026).
  if (corta) notas.push(cortarGiro(c, obj, true));
  return notas.filter(Boolean).join(" ") || null;
}

/** Akumu Kansen: lo que le resta para mantenerla. */
export function costarConcentrarse(p: Participante, valor: number, turnos: number | null, tecnica: string, origen: string): void {
  p.efectos = p.efectos.filter((e) => e.nombre !== LE_CUESTA);
  if (valor > 0) p.efectos.push({ nombre: LE_CUESTA, valor, nivel: null, turnos, origen, tecnica });
}

const HAURINGU = "INLO301E";
const HOROBI = "INAV303E";
const BAKUNEN = "SHOK202E";
/** Los cantos, el aullido y las oleadas, contra los rivales que alcanzan: al lanzarlos y cada turno que se mantienen. */
export function romperDeLejos(c: Combate | undefined, p: Participante, t: Pick<TecnicaLanzada, "id" | "nombre"> & { efectos?: TecnicaLanzada["efectos"] }): string[] {
  if (!c || ![HAURINGU, HOROBI, BAKUNEN].includes(t.id)) return [];
  const llega = valorDe(t.efectos ?? [], /^de radio$/) || modDe(atributosEnCombate(p), "CCK") * (t.id === HOROBI ? 7 : 5);
  return c.participantes.flatMap((o) => {
    if (delBandoPJ(c, o) === delBandoPJ(c, p) || o.escapado || (p.pos && o.pos && distanciaEntre(p.pos, o.pos) > llega)) return [];
    if (t.id === BAKUNEN) return romperConcentracion(o, t.nombre, { nivel: 3 }) ?? [];
    return o.efectos.some((e) => e.nombre === SORDO) ? [] : [romperConcentracion(o, t.nombre), perderPreparacion(c, o)].filter((x) => x !== null);
  });
}
export const romperCadaTurno = (c: Combate): string[] => c.participantes.flatMap((p) => (estaInconsciente(p) ? [] : p.mantenidas.flatMap((m) => romperDeLejos(c, p, m))));
