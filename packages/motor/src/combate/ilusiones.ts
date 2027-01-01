/**
 * Combate: los genjutsus (Ivan, 25-12-2026: «Sí, arréglalo todo», «cada turno el motor tira todo para resistir», «Tira dado»).
 *
 * - Una ilusión no se esquiva, bloquea ni choca: o se resiste o entra entera, con su daño y sus efectos.
 * - Se resiste con dado, también la primera vez: 1d20 + Control de Chakra + bonos contra 1d20 +
 *   Inteligencia + bonos de quien la lanza; en empate, resiste.
 * - Al cerrar cada turno el motor repite la tirada solo, sin gastar acción, con +10 por cada turno dentro.
 * - Cada ilusión deja una marca (EN_ILUSION) en su víctima. Los efectos que pone llevan su clave
 *   (`ilusion`) y se van con ella: al resistir, si la dejan de mantener, si cae o huye quien la lanzó o con el Sousai No Ne.
 * - Solo dejan sin moverse las que lo dicen (ABSORBEN). Los controles físicos y mentales no llevan
 *   dado y soltarse sigue costando una acción (13.8).
 *
 * Decisiones de Claude: un 20 suma +5, como en el Sigilo; Sangrado, Lesión e Infección no se van al
 * salir; las instantáneas que dejan quieto duran este turno y el siguiente; Meishō Meikō suma
 * [MINTx1] a quien la lanza; Hoshi Kai suma los +10 del Instinto de Supervivencia a esa tirada y resta
 * su Tenketsu hasta el final del turno; el ataque de Yūkei No Jutsu sorprende por lo que ganó la ilusión.
 */
import type { Atributos } from "../atributos.js";
import { esCritico, tirarDado, type Aleatorio } from "../dados.js";
import { calcularFormula } from "../pasivas.js";
import { devolverSigilo } from "./alterados.js";
import { aplicarEfecto, estaInconsciente, quitarEfecto, recibir } from "./ataque.js";
import { ILUSION, caerEnIlusion, salirDeIlusion } from "./babas.js";
import type { Combate, EfectoActivo, Participante, TecnicaLanzada } from "./base.js";
import { cansarseAlLiberarse, motivoFutatsu } from "./liberarse.js";
import { alLiberarse, mejorasDeResistencia, type TipoResistencia } from "./comparativas.js";
import { desconcentrarAlGolpear, romperSiNoPuede } from "./concentrado.js";
import { caerBajoControl, esControl, golpeEnCuerpoAjeno } from "./cuerpo-ajeno.js";
import { SIN_SALIDA } from "./efectos-texto.js";
import { dañoDe } from "./medidores.js";
import { distanciaEntre, type Punto } from "./posiciones.js";
import { atributosEnCombate, buscarParticipante, ganaComparativa, normal, valorDe } from "./preparar.js";
import { limpiarSinCausa } from "./sangre.js";
import { desactivarMantenida } from "./tecnicas.js";
import { daEstado, hastaElTurno, toca } from "../tablas/momento.js";

export const EN_ILUSION = "En una ilusión";
/** No se mueve ni esquiva, pero sí actúa y bloquea. */
export const ABSORTO = "Absorto";
export const CONTROL_FISICO = "Control físico";
export const BAJO_CONTROL = "Bajo control mental";
const CAMPO = "Campo contra genjutsus";

const SEKAI = "YIN101E";
const MAHI = "YIN102E";
const TORIKO = "YIN103E";
const SASAYAKI = "YIN201E";
const NANORI = "YIN202E";
const MEMAI = "YIN203E";
const HENGE = "YIN003R";
const GENKEI = "YIN301E";
const YUKEI = "YIN302E";
const IATSU = "YIN303E";
const MEIKO = "UCHI101E";
const SOUTAISHIKI = "YIN001R";
const GENMONGAN = "YIN002R";
const KAI = "RESI303E";
const RESISTENCIA_ILUSORIA = "RESI003R";
const HOGO = "MAKI102E";
const YUGEN = "KODO101E";
const KOTARO = "KODO001R";
const RINSHO = "SPGA301E";
const KARASU = "INAV203E";
const CORO = "INGA303E";
const GOMON = "KIRGEN";

// ---- Cuáles lo son ----

/** Las que son genjutsu por su texto, aunque su naturaleza diga «Especialidad» o «Yin». */
const ILUSIONES = new Set([
  "UCHI001R", GENKEI, "CHIN301E", "CHIN302E", "CHIN303E", "SHIJ301E", "SHIJ302E", "SHOK103E", "ONIK203E",
  "NAGA101E", "NAGA102E", "NAGA301E", "SUZU302E", "SHII102E",
  "INGA302E", CORO, "INBA301E", "INGT002R", "INGT201E", "INAR202E", "INLO202E", "INLO203E", KARASU, "INOS203E", "INSA303E", "INTO102E", "INMO203E",
  "KONGEN", "SUNGEN", "KIRGEN", "IWAGEN", "KUMGEN",
]);
/** Genjutsus que van por control mental, y el que los anula todos. */
const APARTE = new Set(["SHII103E", "NAGA103E", "SHII203E"]);
type Lanzada = Pick<TecnicaLanzada, "id" | "naturaleza"> & Pick<Partial<TecnicaLanzada>, "variante" | "como" | "sostiene">;

/** Se resiste con la tirada: ni esquiva, ni bloqueo, ni choque. */
export function esIlusion(t: Lanzada | null | undefined): boolean {
  if (!t) return false;
  const id = t.id.replace(/:.*$/, "");
  if (APARTE.has(id)) return false;
  const forma = normal(t.variante ?? "");
  if (id === RINSHO) return /gama rinsho/.test(forma);
  if (id === "SHII101B") return !/kanri/.test(forma);
  if (id === IATSU) return t.sostiene === HENGE;
  if (t.como && t.como !== YUGEN) return true;
  return ILUSIONES.has(id) || (/genjutsu/.test(normal(t.naturaleza)) && !SE_SUMAN.includes(id));
}
/** También las de control mental: lo que pide concentración y lo que anula el Sousai No Ne. */
export const esGenjutsu = (t: Lanzada): boolean => esIlusion(t) || t.id === "SHII103E" || t.id === "NAGA103E";

export const motivoSoloResistir = (t: TecnicaLanzada | null | undefined, o: Participante): string | null =>
  esIlusion(t) ? `${t!.nombre} es una ilusión: no se esquiva, se bloquea ni choca. ${o.nombre} la resiste o le entra entera: resistir_control (tipo ilusion), y el motor pone su daño y sus efectos (normas 13.8).` : null;

// ---- La tirada ----

export interface Dados {
  atacante: number;
  defensor: number;
}
const conDado = (dado: number, valor: number) => dado + valor + (esCritico(dado) ? 5 : 0);

/** 1d20 en cada lado; un 20 suma +5 (como el Sigilo, 13.6). En empate gana quien resiste. */
export function conDados<R extends { atacante: number; defensor: number; gana: "atacante" | "defensor" }>(r: R, rng?: Aleatorio): R & { dados: Dados } {
  const dados = { atacante: tirarDado(20, rng), defensor: tirarDado(20, rng) };
  const [atacante, defensor] = [conDado(dados.atacante, r.atacante), conDado(dados.defensor, r.defensor)];
  return { ...r, atacante, defensor, gana: ganaComparativa(atacante, defensor), dados };
}

/** Instinto De Supervivencia (RESI101B, base de un árbol de academia: lo tiene todo ninja): ve venir un ataque de verdad y quien lo tiene atrapado pierde Inteligencia. */
export const menosPorInstinto = (o: Participante): number => (o.alerta && !o.invocacion && !marcas(o).some((m) => m.doble) ? Math.max(0, calcularFormula("MINTx5", atributosEnCombate(o)) ?? 0) : 0);
/** Un ataque con daño que no lo sorprende, mientras está bajo un jutsu Yin. */
export function avisarInstinto(o: Participante, atacante: string, t: TecnicaLanzada | null | undefined): void {
  if (t && dañoDe(t) > 0 && !esIlusion(t) && o.sorpresa?.de !== atacante && (marcas(o).length || bajoControl(o))) o.alerta = true;
}

/** Hoshi Kai: lo que suma a la siguiente tirada contra una ilusión. */
export function gastarKai(p: Participante): number {
  const n = p.kai ?? 0;
  delete p.kai;
  return n;
}

/** Vuelve a tirar contra una ilusión en la que ya está. `quien`: el que le aplica el Kai, con su Control de Chakra. */
function tirarOtraVez(a: Participante, o: Participante, m: EfectoActivo, voluntario: boolean, rng?: Aleatorio, quien: Participante = o) {
  const turnos = m.valor;
  const [atrapado, atr] = [o.atrapado, atributosEnCombate(a).INT];
  o.atrapado = turnos; // Gōryū y las demás ventajas suben por turno dentro
  const mas = alLiberarse(o, "CCK");
  o.atrapado = atrapado;
  const atacante = Math.max(0, (m.dificultad?.propia || atr) - menosPorInstinto(o)) + (m.dificultad?.mas ?? 0);
  const defensor = atributosEnCombate(quien).CCK + 10 * turnos + mas + (voluntario ? mejorasDeResistencia(quien, "CCK") + gastarKai(quien) : 0);
  const r = conDados({ atacante, defensor, gana: "defensor" as "atacante" | "defensor" }, rng);
  // Meisō No Toriko: además tiene que romper su Control Mental, Destreza contra Inteligencia.
  if (m.doble && r.gana === "defensor") {
    const [i, d] = [atacante, atributosEnCombate(o).DES + 10 * turnos];
    if (ganaComparativa(i, d) === "atacante") return { ...r, gana: "atacante" as const, mente: { atacante: i, defensor: d } };
  }
  return r;
}
const cuenta = (r: { atacante: number; defensor: number; dados: Dados; mente?: { atacante: number; defensor: number } }) =>
  `${r.defensor} (dado ${r.dados.defensor}) contra ${r.atacante} (dado ${r.dados.atacante})${r.mente ? `, pero no rompe el Control Mental (Destreza ${r.mente.defensor} contra ${r.mente.atacante})` : ""}`;

// ---- La marca ----

const clave = (id: string, a: Participante) => `${id}|${a.nombre}`;
export const marcas = (p: Participante): EfectoActivo[] => p.efectos.filter((e) => e.nombre === EN_ILUSION);
export const marcaDe = (o: Participante, a: Participante): EfectoActivo | undefined => marcas(o).find((m) => m.lanzador === a.nombre);
const suyos = (o: Participante, m: EfectoActivo) => o.efectos.filter((e) => e !== m && e.ilusion === m.ilusion);
/** Lo que es del cuerpo de verdad o cuenta desde que sale: no se va con la ilusión. */
const SE_QUEDAN = ["Sangrado", "Lesión", "Infección", "Desvelado", "Chakra de más (%)", "Mareo"];

/** Fuera la ilusión, con lo que hacía. `cerrando`: el turno en curso ya se ha cobrado. */
export function quitarIlusion(o: Participante, m: EfectoActivo, cerrando = false): string {
  const van = suyos(o, m);
  const cola = van.some((e) => e.nombre === ILUSION) ? salirDeIlusion(o, cerrando) : null;
  for (const e of van) if (e.nombre !== ILUSION) quitarEfecto(o, e);
  o.efectos = o.efectos.filter((e) => e !== m && !van.includes(e));
  devolverSigilo(o, van);
  limpiarSinCausa(o);
  for (const e of m.secuelas ?? []) aplicarEfecto(o, { ...e, turnos: e.turnos === null ? null : e.turnos + (cerrando ? 0 : 1) });
  const deja = m.secuelas?.length ? ` Al salir sufre ${m.secuelas.map((e) => `${e.nombre} ${e.valor}`).join(" y ")}.` : "";
  return [cola, deja].filter(Boolean).join(" ").trim();
}
/** Las de `a`, o todas. */
export const quitarIlusiones = (o: Participante, de?: string): string[] =>
  marcas(o).filter((m) => !de || m.lanzador === de).map((m) => [`${o.nombre} sale de ${m.tecnica}.`, quitarIlusion(o, m)].filter(Boolean).join(" "));

const mantiene = (a: Participante, id: string | undefined) => a.mantenidas.some((m) => m.id === id);

/** Sigue en pie: quien la lanzó aguanta, la mantiene si se mantiene y aún hace algo. */
function sigue(c: Combate, o: Participante, m: EfectoActivo): boolean {
  const a = buscarParticipante(c, m.lanzador ?? "");
  if (!a || a.escapado || estaInconsciente(a) || (m.turnos !== null && m.turnos <= 0)) return false;
  if (m.origen === YUGEN) return !!nubeDe(c, o, m);
  if (m.de && !mantiene(a, m.origen)) return false;
  if (m.origen === CORO && a.pos && o.pos) {
    const radio = valorDe(a.mantenidas.find((x) => x.id === CORO)?.efectos ?? [], /^de radio$/);
    if (radio && distanciaEntre(a.pos, o.pos) > radio + 0.05) return false;
  }
  return !m.conEfectos || suyos(o, m).some((e) => e.turnos === null || e.turnos > 0);
}
/** Al dejar de mantenerla, al caer quien la lanzó y al cerrar el turno. */
export function soltarIlusiones(c: Combate, cerrando = false): string[] {
  for (const o of c.participantes) o.efectos = o.efectos.filter((e) => !((e.nombre === CONTROL_FISICO || e.nombre === BAJO_CONTROL) && e.de && !mantiene(buscarParticipante(c, e.de) ?? o, e.origen)));
  return c.participantes.flatMap((o) =>
    marcas(o).filter((m) => !sigue(c, o, m)).map((m) => [`${o.nombre} sale de ${m.tecnica}: ya no hace efecto.`, quitarIlusion(o, m, cerrando)].filter(Boolean).join(" ")),
  );
}

// ---- Caer en ella ----

/** «No puede moverse del sitio»: por qué técnica y a qué niveles o con qué variante. */
const ABSORBEN: Record<string, (t: TecnicaLanzada) => boolean> = {
  KONGEN: (t) => t.nivel >= 4 && !t.variante,
  CHIN303E: () => true,
  INOS203E: () => true,
  INSA303E: () => true,
  SHII102E: () => true,
  [SOUTAISHIKI]: (t) => t.como === SEKAI,
};
/** La Reducción de Velocidad que solo llega al salir, y sus turnos. */
const AL_SALIR: Record<string, { turnos: number; si?: RegExp }> = { INSA303E: { turnos: 2 }, CHIN303E: { turnos: 1, si: /kouhai/ } };

/** Ha perdido la tirada: el daño, los efectos y la marca. Null si ya la sufría por este mismo lanzamiento. */
export function caerEnLaIlusion(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada, margen = 0): string | null {
  if (t.sufrida?.includes(o.nombre)) return null;
  const id = t.sostiene ?? t.id;
  const suya = clave(id, a);
  const previa = marcas(o).find((m) => m.ilusion === suya);
  if (previa) quitarIlusion(o, { ...previa, secuelas: undefined });
  if (previa) o.efectos = o.efectos.filter((e) => !(e.nombre === EN_ILUSION && e.ilusion === suya));
  const seMantiene = mantiene(a, id);
  const frases: (string | null)[] = [golpeDeIlusion(c, a, o, t)];
  const alSalir = AL_SALIR[id];
  const guarda = alSalir && (!alSalir.si || alSalir.si.test(normal(t.variante ?? ""))) ? t.efectos.filter((e) => e.valor && /^de (reduccion de )?velocidad$/.test(normal(e.tipo).trim())) : [];
  const antes = new Set(o.efectos);
  // El freno del coro de sapos dura lo que se siga dentro: sigue() mira la distancia.
  const efectos = t.efectos.filter((e) => !guarda.includes(e)).map((e) => ({ ...e, tipo: e.tipo.replace(/^(de Reducción de Velocidad) mientras estén dentro\.?$/i, "$1") }));
  const cae = { ...t, efectos };
  frases.push(caerBajoControl(a, o, cae, "ilusion"), caerEnIlusion(a, o, cae));
  t.sufrida = [...new Set([...(t.sufrida ?? []), o.nombre])];
  if (ABSORBEN[id]?.(t)) {
    o.efectos.push({ nombre: ABSORTO, valor: 1, nivel: null, turnos: seMantiene ? null : 2, origen: id, tecnica: t.nombre, lanzador: a.nombre, ...(seMantiene ? { de: a.nombre } : {}) });
    frases.push(`${o.nombre} no puede moverse del sitio ni esquivar, pero sí actuar.`);
  }
  // Gōmon O Otosu a nivel 5: del cuello hacia abajo.
  if (id === GOMON && t.nivel >= 5 && /gomon/.test(normal(t.variante ?? ""))) aplicarEfecto(o, { nombre: "Inmovilización", valor: 1, nivel: null, turnos: 2, origen: id, tecnica: t.nombre });
  if (id === RINSHO && o.mantenidas.length) {
    frases.push(`La prisión corta lo que mantenía ${o.nombre}: ${o.mantenidas.map((m) => m.nombre).join(", ")}.`);
    for (const m of [...o.mantenidas]) desactivarMantenida(o, m.id);
  }
  // Senritsu: Morpheo duerme y ya está: de ahí se sale por un golpe o al acabar.
  if (id === "SHIJ302E") return frases.filter(Boolean).join(" ") || null;
  const nuevos = o.efectos.filter((e) => !antes.has(e) && !SE_QUEDAN.includes(e.nombre) && !(id === "CHIN301E" && e.nombre === "Reducción de Velocidad"));
  for (const e of nuevos) {
    e.ilusion = suya;
    e.tecnica ??= t.nombre;
    // La que devuelve Gyakuten No Kagami no la mantiene nadie.
    if (e.de === a.nombre && !seMantiene) {
      delete e.de;
      e.turnos ??= 2;
    }
  }
  const secuelas = guarda.map((e): EfectoActivo => ({ nombre: "Reducción de Velocidad", valor: e.valor!, nivel: null, turnos: alSalir!.turnos, origen: id, tecnica: t.nombre }));
  if (nuevos.length || seMantiene || secuelas.length) {
    o.efectos.push({
      nombre: EN_ILUSION, valor: 0, nivel: null, turnos: id === KARASU ? 3 : null, origen: id, tecnica: t.nombre, lanzador: a.nombre, ilusion: suya, reciente: true,
      dificultad: { propia: valorDe(t.efectos, /^de inteligencia para comparativa$/), mas: valorDe(t.efectos, /^de comparativa$/) + (t.dificultad ?? 0) },
      ...(seMantiene ? { de: a.nombre } : {}),
      ...(nuevos.length ? { conEfectos: true as const } : {}),
      ...(secuelas.length ? { secuelas } : {}),
      ...(t.doble ? { doble: true as const } : {}),
      ...(t.mareo ? { mareo: t.mareo } : {}),
    });
    frases.push(`Al cerrar cada turno el motor vuelve a tirar por ${o.nombre} para salir de ${t.nombre}.`);
  }
  if (t.yukei) {
    o.sorpresa = { de: a.nombre, valor: Math.max(1, margen) };
    frases.push(`Yūkei No Jutsu: ${a.nombre} se funde con la ilusión y su próximo ataque de este turno contra ${o.nombre} es sigiloso: no puede defenderse de él.`);
  }
  frases.push(romperSiNoPuede(o));
  return frases.filter(Boolean).join(" ") || null;
}

/** El daño entra entero: en la mente no hay barreras ni armaduras. */
function golpeDeIlusion(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada): string | null {
  const menos = a.efectos.filter((e) => e.nombre === "Reducción de Daño").reduce((s, e) => s + e.valor, 0);
  const bruto = dañoDe(t) > 0 ? Math.max(0, dañoDe(t) - menos) : 0;
  const daño = a.tamano === "diminuto" ? Math.floor(bruto / 2) : bruto;
  if (!daño) return null;
  const [antes, escudo] = [o.vida, o.escudo];
  delete o.escudo;
  const r = recibir(o, daño, [], undefined, false, true);
  if (escudo !== undefined) o.escudo = escudo;
  const total = { receptor: o.nombre, daño, resumen: "", ...r, efectos: [] };
  return [
    `${o.nombre} sufre ${daño + (r.critico ?? 0)} de Daño${r.critico ? ` (¡crítico!, ${r.critico} de más)` : ""} (${r.vidaReceptor} PV)${r.muerte ? `; estaba a 0 PV y muere${o.esPJ ? " (muerte_del_pj)" : ""}` : r.inconsciente ? ": cae inconsciente" : ""}.`,
    desconcentrarAlGolpear(c, a, o, t, total, antes - o.vida),
    golpeEnCuerpoAjeno(a, o, t, total, antes - o.vida),
  ].filter(Boolean).join(" ");
}

/** Magen: Shinkarasu: «sale si recibe daño directo». */
export function salirPorDaño(o: Participante, perdida: number): string | null {
  const m = perdida > 0 ? marcas(o).find((x) => x.origen === KARASU) : undefined;
  if (!m) return null;
  quitarIlusion(o, m);
  return `El golpe saca a ${o.nombre} de ${m.tecnica}.`;
}

// ---- Salir ----

export const motivoSinIlusion = (a: Participante, o: Participante): string | null => {
  const m = marcaDe(o, a);
  if (!m) return `${o.nombre} no está en ninguna ilusión de ${a.nombre}.`;
  return sinSalida(o, m) ? `${o.nombre} no puede salir por sí mismo de ${m.tecnica}.` : null;
};
const sinSalida = (o: Participante, m: EfectoActivo) => o.efectos.some((e) => e.nombre === SIN_SALIDA && (!e.ilusion || e.ilusion === m.ilusion));

/** Gasta una acción en intentarlo ya, con sus mejoras de Resistencia Ilusoria. */
export function intentarSalir(a: Participante, o: Participante, rng?: Aleatorio) {
  const m = marcaDe(o, a)!;
  const r = tirarOtraVez(a, o, m, true, rng);
  const sale = r.gana === "defensor" ? [`${o.nombre} sale de ${m.tecnica}.`, quitarIlusion(o, m), cansarseAlLiberarse(o, "ilusion")].filter(Boolean).join(" ") : null;
  return { ...r, tecnica: m.tecnica!, sale };
}

/** Al cerrar el turno: vuelve a tirar por cada ilusión, con +10 por turno dentro. La del turno en que cae ya se ha tirado. */
export function ilusionesAlFinal(c: Combate, rng?: Aleatorio): string[] {
  const avisos = soltarIlusiones(c, true);
  for (const o of c.participantes) {
    for (const m of marcas(o)) {
      if (m.mareo) marear(o, m.mareo);
      const a = buscarParticipante(c, m.lanzador!)!;
      if (m.reciente) {
        delete m.reciente;
        m.valor = 1;
        continue;
      }
      if (o.escapado || estaInconsciente(o) || sinSalida(o, m)) {
        m.valor += 1;
        continue;
      }
      const r = tirarOtraVez(a, o, m, false, rng);
      if (r.gana === "defensor") {
        const g = m.origen === YUGEN ? nubeDe(c, o, m) : undefined;
        if (g) g.libres = [...(g.libres ?? []), o.nombre];
        avisos.push([`${o.nombre} resiste ${m.tecnica} y sale de la ilusión: ${cuenta(r)}.`, quitarIlusion(o, m, true), cansarseAlLiberarse(o, "ilusion")].filter(Boolean).join(" "));
      } else {
        m.valor += 1;
        avisos.push(`${o.nombre} sigue en ${m.tecnica}: ${cuenta(r)}. El turno que viene suma ${10 * m.valor}.`);
      }
    }
    for (const e of o.efectos) if (e.nombre === BAJO_CONTROL && e.mareo) marear(o, e.mareo);
    delete o.alerta;
    delete o.kai;
  }
  return [...avisos, ...nieblaAlFinal(c, rng)];
}

/** Memai No Kokuin: 1 de Mareo más por turno, el resto del combate. */
function marear(o: Participante, valor: number): void {
  const e = o.efectos.find((x) => x.nombre === "Mareo" && x.origen === MEMAI);
  if (!e) return aplicarEfecto(o, { nombre: "Mareo", valor, nivel: null, turnos: null, origen: MEMAI, tecnica: "Memai No Kokuin" });
  e.valor += valor;
  o.cuerpoActual.sigilo = Math.max(0, o.cuerpoActual.sigilo - valor);
}

// ---- Controles físicos y mentales ----

/** Shintenshin No Jutsu: el Yamanaka ocupa el cuerpo. */
const OCUPAN = /^YAMA/;
/** Bajo el control: mientras se mantenga; si no, este turno y el siguiente. */
export function ponerControl(a: Participante, o: Participante, t: TecnicaLanzada | null, tipo: TipoResistencia): void {
  if (!t || tipo === "ilusion" || esControl(t) || t.id === "TERU103E") return;
  // El Agarre, lo que diga su tabla.
  const fila = t.id === "TAIJ003R" ? toca(t.id, "Inmovilización", { momento: "Al ganar", entablado: !!a.entablado, golpe: { id: t.id } }) : undefined;
  if (fila === null) return;
  const nombre = fila ? daEstado(fila) : tipo === "control_fisico" ? CONTROL_FISICO : BAJO_CONTROL;
  if (!nombre) return;
  const hasta = fila && hastaElTurno(fila, 0);
  const seMantiene = fila ? hasta === null : mantiene(a, t.id);
  o.efectos = o.efectos.filter((e) => !(e.nombre === nombre && e.origen === t.id && e.lanzador === a.nombre));
  o.efectos.push({ nombre, valor: 1, nivel: null, turnos: seMantiene ? null : typeof hasta === "number" ? hasta + 1 : 2, origen: t.id, tecnica: t.nombre, lanzador: a.nombre, ...(seMantiene ? { de: a.nombre } : {}), ...(t.mareo ? { mareo: t.mareo } : {}), ...(t.doble ? { doble: true as const } : {}) });
}
export const bajoControl = (p: Participante): boolean => p.efectos.some((e) => e.nombre === CONTROL_FISICO || e.nombre === BAJO_CONTROL);
/** Las piernas no le responden: absorto en una ilusión o bajo un control del cuerpo. */
export const clavado = (p: Participante): EfectoActivo | undefined =>
  p.efectos.find((e) => e.nombre === ABSORTO || e.nombre === CONTROL_FISICO || (e.nombre === BAJO_CONTROL && OCUPAN.test(e.origen ?? "")));
export function motivoClavado(p: Participante): string | null {
  const e = clavado(p);
  return e ? `${p.nombre} está atrapado en ${e.tecnica}: no se puede mover.` : motivoFutatsu(p);
}
/** Meisō No Toriko sobre el Sōtaishiki: tras romper el control físico, también el mental. */
export function mentalPendiente(a: Participante, o: Participante, alAtributo: keyof Atributos = "DES"): string | null {
  const e = o.efectos.find((x) => x.nombre === CONTROL_FISICO && x.lanzador === a.nombre && x.doble);
  if (!e) return null;
  const [i, d] = [atributosEnCombate(a).INT, atributosEnCombate(o)[alAtributo] + 10 * o.atrapado];
  return ganaComparativa(i, d) === "atacante" ? `${o.nombre} rompe el control físico, pero no el Control Mental de Meisō No Toriko (Destreza ${d} contra ${i}): sigue atrapado.` : null;
}
/** Turnos enteros retenido: +10 por cada uno al soltarse (13.8). */
export function contarAtrapados(c: Combate): void {
  for (const p of c.participantes) p.atrapado = bajoControl(p) || p.efectos.some((e) => e.nombre === "Inmovilización" || e.nombre === "Abrazo" || e.nombre === "Marioneta" || e.nombre === "Ugoki") ? p.atrapado + 1 : 0;
}

// ---- Las que se suman a otra ----

const SE_SUMAN = [MAHI, NANORI, MEMAI, IATSU, MEIKO];
const valeCon = (id: string, m: { origen?: string; como?: string }): boolean =>
  id === MEMAI ? m.origen === GENMONGAN : id === IATSU ? m.origen === GENKEI || m.origen === HENGE : true;
const pendientesDe = (c: Combate, p: Participante, id: string) =>
  (c.pendientes ?? []).filter((x) => x.atacante === p.nombre && !x.resueltoContra.length && (esIlusion(x.tecnica) || (id === MEMAI && x.tecnica.id === GENMONGAN)) && valeCon(id, { origen: x.tecnica.sostiene ?? x.tecnica.id }));
const victimasDe = (c: Combate, p: Participante, id: string) =>
  c.participantes.flatMap((o) => o.efectos.filter((e) => e.lanzador === p.nombre && (e.nombre === EN_ILUSION || (id === MEMAI && e.nombre === BAJO_CONTROL)) && valeCon(id, e)).map((m) => ({ o, m })));

/** Por qué no puede sumarla ahora, o null. */
export function motivoSumar(c: Combate, p: Participante, id: string): string | null {
  if (!SE_SUMAN.includes(id) || pendientesDe(c, p, id).length || victimasDe(c, p, id).length || (id === IATSU && mantiene(p, HENGE))) return null;
  if (id === MEMAI && p.ultima?.id === GENMONGAN) return null;
  const que = id === MEMAI ? "al Genmongan (YIN002R) o a Sasayaki No Mure" : id === IATSU ? "al Henge Yin (YIN003R) o a Genkei No Shiki (YIN301E)" : "a una ilusión suya";
  return `Esa especialidad se suma ${que}: ${p.nombre} tiene que lanzarla antes, o tener a alguien dentro.`;
}

/** Al lanzarlas: a la ilusión que aún no se ha resuelto o, si no hay, a quienes ya estén dentro. */
export function sumarALaIlusion(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (!c || !SE_SUMAN.includes(t.id)) return [];
  const mint = calcularFormula("MINTx1", atributosEnCombate(p)) ?? 0;
  const [pend] = pendientesDe(c, p, t.id).slice(-1);
  const recien = t.id === MEMAI && !pend && p.ultima?.id === GENMONGAN && !victimasDe(c, p, t.id).length ? p.ultima : undefined;
  const a = pend?.tecnica ?? recien;
  if (a) {
    if (t.id === MEIKO) a.dificultad = (a.dificultad ?? 0) + mint;
    else if (t.id === MEMAI) a.mareo = Math.max(1, valorDe(t.efectos, /^de mareo$/));
    else a.efectos.push(...t.efectos);
    t.efectos = [];
    return [`${t.nombre} se suma a ${a.nombre}: quien caiga en ella ${t.id === MEIKO ? `lo tendrá más difícil para salir (+${mint})` : "sufrirá también su efecto"}`];
  }
  const dentro = victimasDe(c, p, t.id);
  if (t.id === IATSU && !dentro.length) {
    t.sostiene = HENGE;
    return [`${t.nombre}: cada uno que la mire la resiste como una ilusión (resistir_control), y dura lo que el Henge`];
  }
  for (const { o, m } of dentro) {
    if (t.id === MEIKO) m.dificultad = { propia: m.dificultad?.propia ?? 0, mas: (m.dificultad?.mas ?? 0) + mint };
    else if (t.id === MEMAI) m.mareo = Math.max(1, valorDe(t.efectos, /^de mareo$/));
    else {
      const antes = new Set(o.efectos);
      caerBajoControl(p, o, { ...t, sufrida: [] }, "ilusion");
      for (const e of o.efectos) if (!antes.has(e)) Object.assign(e, { ilusion: m.ilusion, tecnica: t.nombre });
      if (!m.de) m.conEfectos = true;
    }
  }
  t.efectos = [];
  return [`${t.nombre} se suma a la ilusión de ${dentro.map((x) => x.o.nombre).join(", ")}`];
}

/** Lo que cambia la técnica al declarar con ella una especialidad sin coste (`con`). */
export function declararIlusion(p: Participante, t: TecnicaLanzada, id: string): string | null {
  switch (id) {
    case SEKAI:
    case SASAYAKI:
      t.como = id;
      return id === SEKAI ? "sale como ilusión, a distancia y sigilosa: el objetivo no puede moverse mientras la mantenga, y el usuario sí" : "sale como ilusión, sin contacto visual ni preguntas, a distancia y sigilosa";
    case YUGEN:
      t.como = id;
      return "quien siga dentro de la nube al cerrar el turno la resiste como una ilusión o no puede salir de ella";
    case TORIKO:
      t.doble = true;
      return "la víctima no nota que está inmovilizada: para salir tiene que romper también un Control Mental (Destreza)";
    case YUKEI:
      t.yukei = true;
      return "si cae en ella, el próximo ataque del usuario contra él será sigiloso";
    case KAI: {
      p.kai = 10;
      const menos = Math.min(Math.max(0, calcularFormula("MCCK-7", atributosEnCombate(p)) ?? 0), p.cuerpoActual.tenketsu - 1);
      if (menos > 0) aplicarEfecto(p, { nombre: "Reducción de Tenketsu", valor: menos, nivel: null, turnos: 1, origen: KAI, tecnica: "Hoshi Kai" });
      return `+10 en su próxima tirada contra una ilusión${menos > 0 ? ` y ${menos} de Tenketsu menos este turno` : ""}`;
    }
    default:
      return null;
  }
}

/** Con el Hoshi Kai, tocar a otro lo saca: tira quien lo aplica. */
export function kaiAOtros(c: Combate | undefined, p: Participante, t: TecnicaLanzada, aliados?: Participante[], rng?: Aleatorio): string[] {
  if (!c || t.id !== RESISTENCIA_ILUSORIA || !p.kai || !aliados?.length) return [];
  return aliados.flatMap((o) => {
    if (o === p) return [];
    if (p.pos && o.pos && distanciaEntre(p.pos, o.pos) > 2.05) return [`Hoshi Kai: ${o.nombre} está a más de 2 m y ${p.nombre} tiene que tocarlo`];
    const m = marcas(o).find((x) => !sinSalida(o, x));
    const a = m && buscarParticipante(c, m.lanzador!);
    if (!m || !a) return [`Hoshi Kai: ${o.nombre} no está en ninguna ilusión de la que se le pueda sacar`];
    const previa = p.ultima;
    p.ultima = t;
    const r = tirarOtraVez(a, o, m, true, rng, p);
    p.ultima = previa;
    return [r.gana === "defensor" ? [`Hoshi Kai: ${p.nombre} saca a ${o.nombre} de ${m.tecnica}: ${cuenta(r)}`, quitarIlusion(o, m)].filter(Boolean).join(". ") : `Hoshi Kai: ${o.nombre} sigue en ${m.tecnica}: ${cuenta(r)}`];
  });
}

// ---- Genso Tekina Hogo: el campo que las neutraliza ----

/** El pergamino gira a su alrededor 4 turnos, si no pierde la concentración. */
export function abrirCampo(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (t.id !== HOGO) return [];
  const radio = Math.max(20, valorDe(t.efectos, /^de radio$/));
  p.efectos = [...p.efectos.filter((e) => e.nombre !== CAMPO), { nombre: CAMPO, valor: radio, nivel: null, turnos: 4, origen: HOGO, tecnica: t.nombre }];
  const salen = (c?.participantes ?? []).flatMap((o) => marcas(o).filter((m) => campoSobre(c!, o, nivelDe(c!, m))).map((m) => [`${o.nombre} sale de ${m.tecnica}`, quitarIlusion(o, m)].filter(Boolean).join(". ")));
  return [`${t.nombre}: ${radio} m a su alrededor durante 4 turnos sin genjutsus de nivel 2 o menos, mientras no pierda la concentración`, ...salen];
}
const nivelDe = (c: Combate, m: EfectoActivo) => buscarParticipante(c, m.lanzador ?? "")?.mantenidas.find((x) => x.id === m.origen)?.nivel ?? 99;
const campoSobre = (c: Combate, o: Participante, nivel: number): Participante | undefined =>
  nivel > 2 ? undefined : c.participantes.find((p) => p.efectos.some((e) => e.nombre === CAMPO && (p === o || (!!p.pos && !!o.pos && distanciaEntre(p.pos, o.pos) <= e.valor + 0.05))));
export const motivoCampo = (c: Combate, o: Participante, t: TecnicaLanzada): string | null => {
  const p = esGenjutsu(t) ? campoSobre(c, o, t.nivel) : undefined;
  return p ? `El pergamino de ${p.nombre} (Genso Tekina Hogo) neutraliza ${t.nombre}: a ${o.nombre} no le hace nada.` : null;
};
export function cerrarCampo(p: Participante): boolean {
  const antes = p.efectos.length;
  p.efectos = p.efectos.filter((e) => e.nombre !== CAMPO);
  return p.efectos.length < antes;
}

// ---- Yūgen No Kiri: la niebla de la que no quiere salir ----

const nubeDe = (c: Combate, o: Participante, m: EfectoActivo) =>
  (c.gases ?? []).find((g) => g.origen === KOTARO && g.mente && g.de === m.lanzador && !!o.pos && distanciaEntre(o.pos, g) <= g.radio + 0.05);

function nieblaAlFinal(c: Combate, rng?: Aleatorio): string[] {
  return (c.gases ?? []).flatMap((g) => {
    const a = g.mente ? buscarParticipante(c, g.de) : undefined;
    if (!a || estaInconsciente(a)) return [];
    return Object.keys(g.dentro).flatMap((n) => {
      const o = buscarParticipante(c, n);
      if (!o || estaInconsciente(o) || g.libres?.includes(n) || marcas(o).some((m) => m.ilusion === clave(YUGEN, a))) return [];
      const r = conDados({ atacante: atributosEnCombate(a).INT, defensor: atributosEnCombate(o).CCK, gana: "defensor" as "atacante" | "defensor" }, rng);
      if (r.gana === "defensor") {
        g.libres = [...(g.libres ?? []), n];
        return [`${n} resiste el veneno alucinógeno de Yūgen No Kiri: ${cuenta(r)}.`];
      }
      o.efectos.push({ nombre: EN_ILUSION, valor: 1, nivel: null, turnos: null, origen: YUGEN, tecnica: "Yūgen No Kiri", lanzador: a.nombre, ilusion: clave(YUGEN, a) });
      return [`${n} cae en Yūgen No Kiri: ${cuenta(r)}. Puede moverse, atacar y defenderse, pero no quiere salir de la nube.`];
    });
  });
}
/** Al moverse: su mente rechaza salir de la nube. */
export function motivoNoSaleDeLaNiebla(c: Combate, p: Participante, hasta: Punto): string | null {
  const m = marcas(p).find((x) => x.origen === YUGEN);
  const g = m && nubeDe(c, p, m);
  return g && distanciaEntre(hasta, g) > g.radio + 0.05 ? `La mente de ${p.nombre} rechaza salir de la nube (Yūgen No Kiri) mientras siga activa o hasta que la resista.` : null;
}

/** Quien está atrapado no se vuelve contra quien lo controla (normas 14). */
export function motivoContraQuienControla(a: Participante, o: Participante): string | null {
  const e = a.efectos.find((x) => x.nombre === BAJO_CONTROL && x.lanzador === o.nombre && OCUPAN.test(x.origen ?? ""));
  return e ? `${a.nombre} está bajo ${e.tecnica} de ${o.nombre}: no puede atacarle hasta liberarse.` : null;
}
