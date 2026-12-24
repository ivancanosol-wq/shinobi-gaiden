/**
 * Combate: copias que luchan (Ivan, 24-12-2026), cada una con los números de su texto.
 *
 * - Mizukagami (KIRSUI, desde el nivel 3): una copia de agua de quien refleje el espejo, en el bando de
 *   quien lo levanta. Atributos, el 50 % de los suyos (70 % desde el nivel 4); desde el nivel 4, 110 de Vida; a
 *   nivel 5, además, los jutsus que haya mostrado en el combate. Refleja a quien diga `aliados` o, si no, al
 *   rival más cercano.
 * - Bunretsu (IWANIN): el usuario se divide en dos cuerpos con la mitad de la Vida y del Chakra y −5 en las
 *   estadísticas de cuerpo. «Cualquiera es el original»: no despista a nadie, aturdido no se deshace y, si cae
 *   uno, sigue el otro. Al juntarse (invocacion «desinvocar», o al acabar el combate) suma lo que les quede.
 *
 * Decisiones de Claude, con la regla general de los clones donde el texto calla: 1 acción y 3 de movimiento;
 * la copia de agua, −3 de cuerpo, el 20 % del Chakra (y de la Vida a nivel 3) y los taijutsus y defensas de
 * academia; dura hasta que la destruyen. El segundo cuerpo tiene los atributos y las técnicas del original.
 */
import type { Atributos, Cuerpo } from "../atributos.js";
import { estaInconsciente } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { rivalCercano } from "./ceniza.js";
import { SOLIDOS } from "./clones.js";
import { ID_INVOCACION, quitarInvocacion } from "./invocaciones.js";
import { MOVIMIENTOS } from "./plan.js";
import { buscarParticipante, delBandoPJ, normal, nuevoParticipante } from "./preparar.js";
import { creaSeres, sitioJunto } from "./seres.js";
import { desactivarMantenida } from "./tecnicas.js";

const MIZUKAGAMI = "KIRSUI";
export const BUNRETSU = "IWANIN";
const BASICAS = ["TAIJ001R", "TAIJ002R", "TAIJ003R", "DEFE001R", "DEFE002R", "DEFE003R"];
const PARTE = 0.2;
const VIDA_COPIA = 110;
const MENOS_CUERPO_COPIA = 3;
const MENOS_CUERPO_BUNRETSU = 5;

const esBunretsu = (id: string, variante: string | null | undefined): boolean => id === BUNRETSU && normal(variante ?? "").trim() === "bunretsu";
const esEspejo = (t: Pick<TecnicaLanzada, "id" | "nivel" | "variante">): boolean => t.id === MIZUKAGAMI && t.nivel >= 3 && !t.variante;

/** Lo que alguien ha enseñado en este combate. */
export function apuntarMostrada(p: Participante, t: TecnicaLanzada): void {
  if (/^[A-Z]{4}\d{3}[A-Z]$|^[A-Z]{6}$/.test(t.id) && !p.mostrados?.includes(t.id)) p.mostrados = [...(p.mostrados ?? []), t.id];
}
/** Una copia no hace más copias, clones ni seres; y nadie copia invocaciones ni Senjutsu. */
const copiable = (id: string): boolean => !SOLIDOS[id] && !creaSeres(id) && ![MIZUKAGAMI, BUNRETSU, "GENBUN"].includes(id) && !/^(IN[A-Z]{2}|SENJ|SP[A-Z]{2})\d/.test(id);

/** Lo que piden antes de lanzarlas, o null. */
export function motivoCopias(p: Participante, id: string, variante?: string | null): string | null {
  if (!esBunretsu(id, variante)) return null;
  if (p.invocador) return "Un clon no puede usar esa técnica.";
  return p.partido ? `${p.nombre} ya está dividido en dos cuerpos (Bunretsu).` : null;
}

export function crearCopias(c: Combate | undefined, p: Participante, t: TecnicaLanzada, aliados?: Participante[]): string[] {
  if (!c) return [];
  return esEspejo(t) ? reflejarCopia(c, p, t, aliados) : esBunretsu(t.id, t.variante) ? dividir(c, p, t) : [];
}

function libre(c: Combate, base: string): string {
  for (let n = 1; ; n++) {
    const nombre = n > 1 ? `${base} (${n})` : base;
    if (!buscarParticipante(c, nombre)) return nombre;
  }
}

function entrar(c: Combate, p: Participante, x: Participante): void {
  x.invocador = p.nombre;
  const pos = sitioJunto(c, p, c.participantes.filter((q) => q.invocador === p.nombre).length);
  if (pos) x.pos = pos;
  p.mantenidas.push({ id: ID_INVOCACION(x.nombre), nombre: `Copia: ${x.nombre}`, porTurno: 0 });
  c.participantes.push(x);
}

const porCada = <T extends object>(o: T, f: (n: number) => number): T => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "number" ? Math.max(1, Math.floor(f(v) + 1e-9)) : v])) as T;

// ---- Mizukagami ----

function reflejarCopia(c: Combate, p: Participante, t: TecnicaLanzada, aliados?: Participante[]): string[] {
  const de = aliados?.[0] ?? rivalCercano(c, p) ?? c.participantes.find((q) => !q.escapado && !estaInconsciente(q) && delBandoPJ(c, q) !== delBandoPJ(c, p));
  t.efectos = [];
  if (!de) return [`${t.nombre}: no hay a quién reflejar`];
  const parte = t.nivel >= 4 ? 0.7 : 0.5;
  const x = nuevoParticipante({ nombre: libre(c, `Copia de agua de ${de.nombre}`), atributos: porCada<Atributos>(de.atributos, (n) => n * parte), cuerpo: porCada<Cuerpo>(de.cuerpo, (n) => n - MENOS_CUERPO_COPIA) });
  x.vida = x.vidaMax = t.nivel >= 4 ? VIDA_COPIA : Math.max(1, Math.floor(de.vidaMax * PARTE));
  x.chakra = x.chakraMax = Math.max(1, Math.floor(de.chakraMax * PARTE));
  const mostrados = t.nivel >= 5 ? (de.mostrados ?? []).filter((id) => copiable(id) && !BASICAS.includes(id)) : [];
  x.invocacion = { familia: t.nombre, tamano: null, arboles: [], acciones: 1, tecnicas: [...BASICAS, ...mostrados], ser: { id: t.id, clase: "Copia de agua", mantenida: false } };
  entrar(c, p, x);
  return [`${t.nombre}: ${x.nombre} sale del espejo y lucha por ${p.nombre}: ${x.vida} PV, ${x.chakra} de Chakra y el ${parte * 100} % de los atributos de ${de.nombre}. Tiene 1 acción y ${MOVIMIENTOS} de movimiento por turno: tecnica_npc con su nombre en «npc» y ${x.invocacion.tecnicas!.join(", ")}`];
}

// ---- Bunretsu ----

function dividir(c: Combate, p: Participante, t: TecnicaLanzada): string[] {
  t.efectos = [];
  if (motivoCopias(p, t.id, t.variante)) return [];
  const x = nuevoParticipante({ nombre: libre(c, `Segundo cuerpo de ${p.nombre}`), atributos: { ...p.atributos }, cuerpo: { ...p.cuerpo } });
  const menos = Object.fromEntries(Object.entries(p.cuerpo).map(([k, v]) => [k, Math.min(MENOS_CUERPO_BUNRETSU, Math.max(0, v - 1))])) as unknown as Cuerpo;
  p.partido = { vidaMax: p.vidaMax, chakraMax: p.chakraMax, menos };
  // Lo que es por ser quien es, y las heridas y venenos que ya llevaba: los dos.
  for (const k of ["especialidades", "rasgos", "primerElemento", "resistencias", "aldea", "pacto", "rango", "conKaton", "conFuuton", "pisaLava", "kaigan"] as const) if (p[k] !== undefined) Object.assign(x, { [k]: structuredClone(p[k]) });
  x.efectos = structuredClone(p.efectos.filter((e) => !e.de && !p.mantenidas.some((m) => m.id === e.origen)));
  x.vidaMax = Math.max(1, Math.floor(p.vidaMax / 2));
  x.chakraMax = Math.max(1, Math.floor(p.chakraMax / 2));
  x.vida = Math.floor(p.vida / 2);
  x.chakra = Math.floor(p.chakra / 2);
  p.vidaMax -= x.vidaMax;
  p.chakraMax -= x.chakraMax;
  p.vida -= x.vida;
  p.chakra -= x.chakra;
  const sinBono = p.mantenidas.map((m) => m.aumento ?? {});
  for (const k of Object.keys(menos) as (keyof Cuerpo)[]) {
    p.cuerpo[k] -= menos[k];
    p.cuerpoActual[k] = Math.max(0, p.cuerpoActual[k] - menos[k]);
    x.cuerpo[k] = p.cuerpo[k];
    // Lo que le den las técnicas que mantiene el otro cuerpo no lo tiene este.
    x.cuerpoActual[k] = Math.max(0, p.cuerpoActual[k] - sinBono.reduce((s, a) => s + ((a as Partial<Cuerpo>)[k] ?? 0), 0));
  }
  x.invocacion = { familia: t.variante ?? t.nombre, tamano: null, arboles: [], acciones: 1, clon: { id: BUNRETSU } };
  entrar(c, p, x);
  return [`${p.nombre} se divide en dos cuerpos, y cualquiera es el original: ${p.vida} y ${x.vida} PV, ${p.chakra} y ${x.chakra} de Chakra, −${MENOS_CUERPO_BUNRETSU} en las estadísticas de cuerpo. ${x.nombre} tiene 1 acción y ${MOVIMIENTOS} de movimiento por turno (tecnica_npc con su nombre en «npc»); se juntan con invocacion «desinvocar»`];
}

/** Deja de estar dividido: recupera sus máximos y sus estadísticas de cuerpo. */
function enUno(p: Participante): void {
  const antes = p.partido;
  if (!antes) return;
  delete p.partido;
  p.vidaMax = antes.vidaMax;
  p.chakraMax = antes.chakraMax;
  for (const k of Object.keys(antes.menos) as (keyof Cuerpo)[]) {
    p.cuerpo[k] += antes.menos[k];
    p.cuerpoActual[k] += antes.menos[k];
  }
}

/** Al irse el segundo cuerpo (quitarInvocacion). */
export function juntarCuerpos(x: Participante, p: Participante | undefined): string | null {
  if (x.invocacion?.clon?.id !== BUNRETSU || !p?.partido) return null;
  enUno(p);
  if (estaInconsciente(x)) return `${p.nombre} se queda con un solo cuerpo (${p.vida} / ${p.vidaMax} PV).`;
  p.vida = Math.min(p.vidaMax, p.vida + x.vida);
  p.chakra = Math.min(p.chakraMax, p.chakra + x.chakra);
  return `${p.nombre} junta sus dos cuerpos (${p.vida} / ${p.vidaMax} PV, ${p.chakra} / ${p.chakraMax} de Chakra).`;
}

/** Al acabar el combate vuelve a ser uno. */
export function juntarTodos(c: Combate): void {
  relevarCuerpo(c);
  for (const x of c.participantes.filter((q) => q.invocacion?.clon?.id === BUNRETSU)) quitarInvocacion(c, x);
}

const DEL_CUERPO = ["pos", "vida", "chakra", "cuerpoActual", "efectos", "escudo", "escudoElemental", "cooldowns", "acciones", "segundosMovidos", "metrosMovidos", "aturdido", "concentrado", "entablado", "agarradoPor", "cayendo", "quieto", "atrapado", "sinAire", "tamano"] as const;

/** Si cae el primero y el segundo sigue en pie, él es quien queda. */
export function relevarCuerpo(c: Combate): string[] {
  return c.participantes.flatMap((p) => {
    const x = p.partido && !p.muerto && estaInconsciente(p) ? c.participantes.find((q) => q.invocador === p.nombre && q.invocacion?.clon?.id === BUNRETSU) : undefined;
    if (!x || estaInconsciente(x)) return [];
    const suya = ID_INVOCACION(x.nombre);
    for (const m of p.mantenidas.filter((y) => !y.id.startsWith("INVOCACION:"))) desactivarMantenida(p, m.id);
    p.mantenidas = [...p.mantenidas.filter((m) => m.id !== suya), ...x.mantenidas];
    const campos = p as unknown as Record<string, unknown>;
    for (const k of DEL_CUERPO) {
      if (x[k] === undefined) delete campos[k];
      else campos[k] = x[k];
    }
    // Lo que mantenía o agarraba el segundo cuerpo, ahora a su nombre.
    for (const q of c.participantes) {
      for (const e of q.efectos) if (e.de === x.nombre) e.de = p.nombre;
      if (q.entablado === x.nombre) q.entablado = p.nombre;
    }
    enUno(p);
    c.participantes = c.participantes.filter((q) => q !== x);
    return [`Cae uno de los dos cuerpos de ${p.nombre} y sigue el otro (${p.vida} / ${p.vidaMax} PV, ${p.chakra} / ${p.chakraMax} de Chakra).`];
  });
}
