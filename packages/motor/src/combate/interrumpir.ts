/**
 * Combate: técnicas que interrumpen (Ivan, 25-12-2026).
 *
 * «Interrumpe» es lo mismo en todas: como respuesta al jutsu que un rival acaba de lanzar, si le da,
 * se lo cancela, igual que un Golpe Rápido (golpes.ts), y siempre le rompe la concentración
 * (concentrado.ts). A la distancia que alcance cada una: Senkou (YOTS001R), Nanoshibari (MAKI202E),
 * Maki No Uzu (MAKI303E) y el Mecanismo Elemental con Suiton (HIGA102E).
 *
 * Los jutsus de ataque con 2 segundos o más de preparación (`PREPARAN`) se pierden si algo le rompe la
 * concentración a quien los prepara antes de que se resuelvan: el golpe de un compañero que llega antes
 * o un golpe o un arma como respuesta. Siguen costando 1 acción.
 *
 * Además, lo que decía el texto de otras y no pasaba:
 * - Heddo Batto (YOTS102E): corta las mantenidas de nivel 2 o menos; vuelven el turno siguiente.
 * - Maki No Uzu: a menos de 10 m del vórtice, con 30 de Fuerza o menos, queda atrapado.
 * - Reizā Sākasu (ARAS102E): los 5 rayos se reparten entre los rivales a los que apunta el cono. Con
 *   más de uno, paralizado del todo 1 turno; con uno solo, el brazo o la pierna que se elija.
 * - Hōyō No Suzaku (INAV301E): cura 3 turnos y se corta si quien lleva las alas recibe daño.
 *
 * Decisiones de Claude: Maki No Uzu atrapa 1 turno; un ninjutsu normal no corta una preparación al
 * responder (para eso está el Choque); lo que ya ha dado a alguien no se cancela.
 */
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { aplicarEfecto, centroDelArea, curar, estaInconsciente, type ResultadoAtaque } from "./ataque.js";
import { curacionDe } from "./despues.js";
import { distanciaEntre } from "./posiciones.js";
import { atributosEnCombate, buscarParticipante, delBandoPJ, normal } from "./preparar.js";
import { desactivarMantenida } from "./tecnicas.js";
import { enSuCamino } from "./trayectoria.js";

const UZU = "MAKI303E";
const MECANISMO = "HIGA102E";
const REIZA = "ARAS102E";
const HEDDO = "YOTS102E";
const SUZAKU = "INAV301E";

/** Las que interrumpen; con variante, solo esa forma. */
const INTERRUMPEN: Record<string, RegExp | null> = { YOTS001R: null, MAKI202E: null, [UZU]: null, [MECANISMO]: /^suiton$/ };

/** Ataques con 2 segundos o más de preparación en su texto; con variante, solo esa forma. */
export const PREPARAN: Record<string, RegExp | null> = {
  ONIK002R: null, // Aku No Kousen
  [REIZA]: null,
  ARAS103E: /^koga$/,
  ARAS302E: null, // Renzokusen
  TOKA303E: /^ryuseigun$/,
  AMAG203E: null, // Kurenai Senzai
  JIKI302E: null, // Ryūsa Bakuryū
  JINS002R: /^denkou sekka$/,
  TATS302E: null, // Kirikiri Mai
  YOIC103E: null, // Ame No Ya
  [MECANISMO]: null,
  RAKA303E: null, // Hyakushiki Kannon
  KUJA001R: null, // Kujaku Myōhō, Juudan
  TENB102E: null, // Funshashiki Kasoku Kōgeki
  TENB202E: null, // Juudan Kakki
  TENB303E: /^taren fujizuho$/,
  SPGA302E: null, // Zessenzan
  SPGT303E: null, // Hakkei
  SPTO003R: null, // Keibiheki
  SPMO301E: null, // Keibatsu
};

const esta = (tabla: Record<string, RegExp | null>, t: Pick<TecnicaLanzada, "id" | "variante">): boolean => {
  const forma = tabla[t.id];
  return forma === null || (!!forma && forma.test(normal(t.variante ?? "")));
};
export const interrumpe = (t: Pick<TecnicaLanzada, "id" | "variante">): boolean => esta(INTERRUMPEN, t);
export const sePrepara = (t: Pick<TecnicaLanzada, "id" | "variante">): boolean => esta(PREPARAN, t);

/**
 * Le han roto la concentración: lo que preparaba y aún no ha dado a nadie se pierde. También lo que lleva un turno entero
 * acumulando (`carga`) y lo que tenía declarado para los segundos siguientes, si se prepara (parada.ts; Ivan, 29-12-2026).
 */
export function perderPreparacion(c: Combate | undefined, p: Participante): string | null {
  if (!c) return null;
  const suyas = (c.pendientes ?? []).filter((x) => x.atacante === p.nombre && !x.pasado && !x.resueltoContra.length && !x.forcejeo && sePrepara(x.tecnica));
  const nombres = suyas.map((x) => x.tecnica.nombre);
  if (suyas.length) c.pendientes = c.pendientes!.filter((x) => !suyas.includes(x));
  for (const x of suyas) if (p.mantenidas.some((m) => m.id === x.tecnica.id)) desactivarMantenida(p, x.tecnica.id);
  if (p.carga) {
    nombres.push(p.carga.nombre);
    delete p.carga;
  }
  const e = c.enCurso;
  if (e) {
    const luego = e.acciones.filter((a) => a.cae > e.segundo && (p.esPJ ? !a.lanza.clon : a.lanza.clon === p.nombre) && sePrepara({ id: a.lanza.id, variante: a.lanza.variante }));
    e.acciones = e.acciones.filter((a) => !luego.includes(a));
    nombres.push(...luego.map((a) => a.lanza.nombre));
    for (const plan of e.rivales) {
      const van = plan.acciones.filter((a) => a.segundo > e.segundo && a.herramienta === "tecnica_npc" && normal(String(a.entrada.npc ?? plan.npc)) === normal(p.nombre) && sePrepara({ id: String(a.entrada.id ?? "").trim().toUpperCase(), variante: typeof a.entrada.variante === "string" ? a.entrada.variante : undefined }));
      if (!van.length) continue;
      plan.acciones = plan.acciones.filter((a) => !van.includes(a));
      nombres.push(...van.map((a) => String(a.entrada.id)));
    }
  }
  return nombres.length ? `${p.nombre} pierde ${nombres.join(" y ")}: aún lo estaba preparando.` : null;
}

/** Cuántos rayos de Reizā Sākasu le tocan: los 5, entre los rivales a los que llega. */
function rayosPara(c: Combate, atq: Participante, obj: Participante, t: TecnicaLanzada): number {
  const x = (c.pendientes ?? []).find((y) => y.tecnica === t || (y.atacante === atq.nombre && y.tecnica.id === t.id));
  const rivales = new Set([obj.nombre, ...(x?.resueltoContra ?? []), ...(x ? enSuCamino(c, x).map((o) => o.nombre) : [])]);
  const suyos = [...rivales].filter((n) => {
    const o = buscarParticipante(c, n);
    return !!o && delBandoPJ(c, o) !== delBandoPJ(c, atq);
  });
  return Math.floor(5 / Math.max(1, suyos.length));
}

/** Tras cada golpe que le llega: lo que cortan, atrapan o paralizan estas técnicas. */
export function trasInterrumpir(c: Combate, atq: Participante, obj: Participante, t: TecnicaLanzada, r: ResultadoAtaque, perdida: number): string | null {
  if (r.receptor !== obj.nombre || atq === obj) return null;
  const notas: string[] = [];
  const alas = obj.efectos.find((e) => e.nombre === ALAS);
  if (alas && perdida > 0) {
    obj.efectos = obj.efectos.filter((e) => e !== alas);
    notas.push(`El golpe deshace las alas de ${alas.tecnica}: ${obj.nombre} deja de curarse.`);
  }
  if (t.id === HEDDO) {
    const cortadas = obj.mantenidas.filter((m) => m.porTurno > 0 && (m.nivel ?? 0) <= 2 && !m.id.startsWith("INVOCACION:"));
    for (const m of cortadas) {
      desactivarMantenida(obj, m.id);
      obj.cooldowns[m.id] = 1;
    }
    if (cortadas.length) notas.push(`El cabezazo le corta a ${obj.nombre} ${cortadas.map((m) => m.nombre).join(" y ")}: no puede reactivarlo hasta el turno siguiente.`);
  }
  if (t.id === UZU && atributosEnCombate(obj).FUE <= 30) {
    const centro = centroDelArea(c, atq, t, [obj.nombre]);
    if (!centro || !obj.pos || distanciaEntre(centro, obj.pos) < 10) {
      aplicarEfecto(obj, { nombre: "Inmovilización", valor: 1, nivel: null, turnos: 2, origen: t.id, tecnica: t.nombre });
      notas.push(`El vórtice arrastra a ${obj.nombre} y lo deja atrapado 1 turno.`);
    }
  }
  if (t.id === REIZA && perdida > 0 && rayosPara(c, atq, obj, t) > 1) {
    obj.efectos = obj.efectos.filter((e) => !r.efectos.includes(e) || !/^(Brazo|Pierna) incapacitad/.test(e.nombre));
    aplicarEfecto(obj, { nombre: "Parálisis", valor: Math.max(1, obj.cuerpoActual.velocidad), nivel: null, turnos: 2, origen: t.id, tecnica: t.nombre });
    notas.push(`Le dan varios rayos: ${obj.nombre} queda paralizado por completo 1 turno.`);
  }
  return notas.join(" ") || null;
}

// ---- Hōyō No Suzaku ----

const ALAS = "Alas que sanan";
const TURNOS_ALAS = 3;

/** Al curar con ellas: la primera cura ya está dada; quedan las de los dos turnos siguientes. */
export function ponerAlas(o: Participante, t: TecnicaLanzada): string | null {
  if (t.id !== SUZAKU) return null;
  const { pv } = curacionDe(t.efectos, o.cuerpoActual.salud);
  o.efectos = [...o.efectos.filter((e) => e.nombre !== ALAS), { nombre: ALAS, valor: pv, nivel: null, turnos: TURNOS_ALAS, origen: t.id, tecnica: t.nombre }];
  return `Las alas curan ${pv} de Vida más al final de cada uno de los 2 turnos siguientes, salvo que ${o.nombre} reciba daño.`;
}

/** Al cerrar el turno, antes de que baje su cuenta. */
export function alasAlFinal(c: Combate): string[] {
  return c.participantes.flatMap((p) => {
    const e = p.efectos.find((x) => x.nombre === ALAS);
    if (!e || e.turnos === TURNOS_ALAS || estaInconsciente(p)) return [];
    const pv = curar(p, e.valor);
    return pv ? [`Las alas de ${e.tecnica} curan ${pv} de Vida a ${p.nombre} (${p.vida} / ${p.vidaMax}).`] : [];
  });
}
