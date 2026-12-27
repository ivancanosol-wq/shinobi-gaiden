/**
 * Combate: Rinkaichū (ABUR303E; Ivan, 27-12-2026), los insectos que se meten en el cuerpo del rival.
 *
 * - Al empezar cada combate el Aburame dice si lleva estos o los normales, sin gastar acción, y no cambia hasta que acaba.
 * - Entran con cada golpe de Taijutsu suyo que llega, sin gastar más, o tocando a 2 m con 1 acción (el Kikaichu, que con
 *   ellos es un toque). Uno por rival: lleve los que lleve sangra igual. Quien tiene esta especialidad es inmune.
 * - En el brazo hacen un Sangrado de [MCCKx1] al entrar y otro cada turno. Con el Kikaichū No Hōi activo, además, una
 *   Lesión en la pierna al activarlo y otra cada turno, en vez de la Restricción: es una orden, no un ataque.
 * - Mueren cuando quien los lleva recibe Sangrado o Lesión de un ataque suyo o de su bando (`curarRinkaichu`). Alejarse
 *   no sirve, y no pasan de un enemigo a otro.
 * - Crear uno cuesta 1 de Salud y no quita el Chakra que regenera ese turno (`crearEnjambre`).
 * - Fuera de un cuerpo mueren: con ellos no hay Tate, Yūdō Mushi ni enjambres en las trampas, y no quitan visión. El
 *   Explorador y la Reina llegan a la mitad (`alcanceConRinkaichu`).
 */
import { HOI, KIKAICHU, RINKAICHU } from "../kikaichu.js";
import { aplicarEfecto, estaInconsciente, type ResultadoAtaque } from "./ataque.js";
import type { Combate, EfectoActivo, Participante, TecnicaLanzada } from "./base.js";
import { contarPegados, enjambresListos } from "./kikaichu.js";
import { esCuerpoACuerpo } from "./posiciones.js";
import { buscarParticipante, delBandoPJ, nivelIntensidad, normal } from "./preparar.js";
import { formulaDe } from "./tecnicas.js";

const DENTRO = "Rinkaichū";
/** Hasta dónde llega el toque. */
export const TOQUE = 2;

const dentroDe = (o: Participante): EfectoActivo | undefined => o.efectos.find((e) => e.origen === RINKAICHU);

/** Antes de usarla. */
export function motivoRinkaichu(c: Combate, p: Participante, id: string): string | null {
  if (id !== RINKAICHU) return null;
  if (p.recursos?.Enjambres?.aLaVez === undefined || !p.especialidades?.includes(RINKAICHU)) return `${p.nombre} no tiene Rinkaichū.`;
  if (p.rinkaichu) return `${p.nombre} ya lleva los Rinkaichū en este combate.`;
  return c.turno > 1 || p.vasija || p.recursos.Enjambres.fuera || p.mantenidas.some((m) => m.id === HOI) ? "Los Rinkaichū se eligen en el primer turno, antes de usar los insectos: este combate va con los normales." : null;
}

/** El alcance del Explorador y de la Reina con ellos. */
export const alcanceConRinkaichu = (p: Participante | null | undefined, metros: number): number => (p?.rinkaichu ? Math.floor(metros / 2) : metros);

/** Al lanzar una técnica: elegirlos, el toque y la orden del Hōi. */
export function lanzarRinkaichu(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (c && t.id === RINKAICHU) {
    p.rinkaichu = true;
    t.efectos = [];
    return [`${p.nombre} lleva los Rinkaichū en este combate, en vez de los insectos normales: entran al golpear cuerpo a cuerpo o al tocar.`];
  }
  if (!c || !p.rinkaichu) return [];
  if (t.id === KIKAICHU) {
    t.enjambres = 1;
    t.efectos = [...t.efectos.filter((e) => !/^de (bloqueo|rango|reduccion de vision)/.test(normal(e.tipo).trim())), { valor: TOQUE, tipo: "de Rango" }];
    return [];
  }
  if (t.id !== HOI) return [];
  delete t.enjambres;
  t.efectos = t.efectos.filter((e) => normal(e.tipo).trim() !== "de restriccion");
  const hieren = c.participantes.flatMap((o) => (dentroDe(o)?.de === p.nombre ? [herir(c, p, o)] : []));
  return hieren.length ? hieren : [`Aún nadie lleva dentro los Rinkaichū de ${p.nombre}: el Hōi hará Lesión a quien infecte mientras lo mantenga.`];
}

function sangrar(p: Participante, o: Participante): string {
  const valor = formulaDe(p, "[MCCKx1]");
  if (valor > 0) aplicarEfecto(o, { nombre: "Sangrado", valor, nivel: nivelIntensidad(valor), turnos: null });
  return `Los Rinkaichū hacen sangrar a ${o.nombre} por el brazo (${o.cuerpoActual.salud} de Salud).`;
}

function herir(c: Combate, p: Participante, o: Participante): string {
  const valor = formulaDe(p, "[MCCKx1]");
  dentroDe(o)!.lesionEn = c.turno;
  if (valor > 0) aplicarEfecto(o, { nombre: "Lesión", valor, nivel: nivelIntensidad(valor), turnos: null });
  return `Con el Hōi, los Rinkaichū hieren la pierna de ${o.nombre} (${o.cuerpoActual.velocidad} de Velocidad).`;
}

const conHoi = (p: Participante): boolean => p.mantenidas.some((m) => m.id === HOI);

/** Un golpe de Taijutsu o un toque que ha llegado. `perdida`: el daño que ha pasado. */
export function infectar(c: Combate, p: Participante, o: Participante, t: TecnicaLanzada, perdida: number): string | null {
  const toca = t.id === KIKAICHU;
  if (!p.rinkaichu || delBandoPJ(c, p) === delBandoPJ(c, o) || !(toca || (esCuerpoACuerpo(t) && !t.arma && perdida > 0))) return null;
  if (o.especialidades?.includes(RINKAICHU)) return `Los Rinkaichū no le hacen nada a ${o.nombre}, que también los domina.`;
  if (dentroDe(o)) return toca ? `${o.nombre} ya lleva Rinkaichū dentro: no entran más.` : null;
  contarPegados(c);
  if (!enjambresListos(p)) return null;
  o.efectos.push({ nombre: DENTRO, valor: 1, nivel: null, turnos: null, origen: RINKAICHU, tecnica: DENTRO, de: p.nombre, enjambres: 1, pegadosEn: c.turno });
  contarPegados(c);
  return [`Un enjambre de Rinkaichū entra en ${o.nombre}: sangrará cada turno hasta que reciba Sangrado o Lesión de un ataque suyo o de su bando.`, sangrar(p, o), ...(conHoi(p) ? [herir(c, p, o)] : [])].join(" ");
}

/** Lo hiere un ataque suyo o de su propio bando: mueren. */
export function curarRinkaichu(c: Combate, atq: Participante, o: Participante, r: Pick<ResultadoAtaque, "receptor" | "efectos">): string | null {
  const e = dentroDe(o);
  if (!e || r.receptor !== o.nombre || e.de === atq.nombre || delBandoPJ(c, atq) !== delBandoPJ(c, o) || !r.efectos.some((x) => x.nombre === "Sangrado" || x.nombre === "Lesión")) return null;
  o.efectos = o.efectos.filter((x) => x !== e);
  const suyos = buscarParticipante(c, e.de!)?.recursos?.Enjambres;
  if (suyos) suyos.valor = Math.max(0, suyos.valor - 1);
  contarPegados(c);
  return `La herida mata a los Rinkaichū que ${o.nombre} llevaba dentro: dejan de hacerle sangrar.`;
}

/** Al acabar cada turno, desde el siguiente al que entraron. */
export function rinkaichuAlFinal(c: Combate): string[] {
  return c.participantes.flatMap((o) => {
    const e = dentroDe(o);
    const p = e && buscarParticipante(c, e.de!);
    if (!p || o.escapado || estaInconsciente(o)) return [];
    return [...((e.pegadosEn ?? 0) < c.turno ? [sangrar(p, o)] : []), ...(conHoi(p) && (e.lesionEn ?? 0) < c.turno ? [herir(c, p, o)] : [])];
  });
}
