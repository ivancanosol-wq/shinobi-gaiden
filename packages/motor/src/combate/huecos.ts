/**
 * Combate: agujeros, grietas, cráteres y caídas (Ivan, 24-12-2026).
 *
 * - Agujero: ancho y poco hondo. Grieta: larga, estrecha y muy honda. Las dos tienen paredes: se
 *   saltan si caben en el salto (Velocidad/4), se rodean o se baja y se sube por ellas (ruta.ts).
 * - Cráter: «casi una cúpula inversa». Baja en cuesta: se cruza andando y no hay caída; dentro, el
 *   borde tapa. Lo mismo en un agujero o una grieta, que tapan más cuanto más hondos (bordeEntre).
 * - Caídas: 1 de Daño por metro. Es un estado, «Cayendo» (Ivan, 24-12-2026): pasa un turno entero en el aire
 *   con 1 acción y 0 de movimiento, para que pueda usar una técnica que lo libre. Si al acabarlo ya ha llegado abajo,
 *   recibe el daño; si aún cae junto a una pared, en el siguiente se agarra con 1 de movimiento. Vale cualquier técnica que lo saque (volar, las que
 *   quitan daño de caída, o levantar debajo una montaña, columna, muro u otra elevación sólida, suya o de otro). Si no
 *   hace nada y le queda movimiento, el motor lo agarra al cerrar el turno; si no puede, cae. Sustituye a «la caída no tiene daño» (13-12-2026), y vuelven las técnicas que protegían de ella:
 *   los Ryotenbin restan [MCCKx1]; Shichishou, hasta el triple de su salto; Aterrizaje de acero,
 *   además la mitad del resto; Aterrizaje seguro y Caída suave, toda.
 *   Kaen Suishin resta de la altura los metros de impulso.
 * - Las que lanzan hacia arriba (Ivan, 24-12-2026: «las que dicen cuánto suben»; `subidaDe`): Corriente
 *   ascendente, Kanketsusen, Kurēn Rendan y Shōjun Fukku, y Aramijutsu (empujar, posiciones.ts). Las que
 *   solo dicen «por los aires» empujan, y las que ya estrellan a alguien contra el suelo llevan ese golpe en su Daño.
 * - Líquidos: el agua, la lava y el aceite que tocan el borde caen dentro. Un agujero se llena y
 *   queda un pozo de eso; una grieta no se llena nunca: se los traga. En un cráter se juntan en el centro.
 *
 * Decisiones de Claude, aprobadas por Ivan: se caen 5 m por segundo, 15 por turno; sin pared a la que
 * agarrarse (se rompe lo que lo sostenía, lo lanzan hacia arriba), ese movimiento es para caer bien. Un hueco que se abre bajo los pies de alguien lo traga al
 * cerrar el turno: hasta entonces puede salir moviéndose. Un agujero de 2 m de hondo se llena con tantos
 * metros de radio de líquido como mide el suyo; uno más hondo, en proporción. El agua y la lava del lugar
 * lo llenan de una vez. Con Shichishou se cambia una vez el sitio de la caída, hasta lo que se salta y sin gastar movimiento;
 * Arrastre vale con alguien que cae a 2 m o menos, y el Sigilo de Pisada silenciosa dura hasta acabar el turno siguiente.
 * Quien ya está cayendo no sube más con otra de las que lanzan. La lava de un jutsu dura 3 turnos en el pozo y, al endurecerse, lo tapa.
 */
import { romperSiNoPuede } from "./concentrado.js";
import { estaInconsciente, perderVida } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { pegadas } from "./electricidad.js";
import { quemar } from "./lava.js";
import { cambiaLaLuz } from "./medidores.js";
import { movimientosLibres } from "./plan.js";
import { dentroDe, distanciaPlana, motivoNoSeMueve, saltoDe, type ElementoMapa } from "./posiciones.js";
import { buscarParticipante, moverAumento, normal, valorDe } from "./preparar.js";
import { encimaDe, esHueco, huecoEn, paredCercana, type Punto } from "./ruta.js";
import { formulaDe } from "./tecnicas.js";
import { nombreNuevo } from "./terreno.js";
import { apagarSobreAgua } from "./vapor.js";
import { enVuelo } from "./vuelo.js";

const redondo = (n: number) => Math.round(n * 10) / 10 + 0;
const base = (id: string) => id.replace(/:.*$/, "");
const enMetros = (n: number) => String(redondo(n)).replace(".", ",");
const elementosDe = (c: Combate): ElementoMapa[] => c.mapa?.elementos ?? [];

// ---- Caídas ----

/** Cae 5 metros por segundo (aprobado por Ivan): 15 en los 3 segundos de un turno. */
export const METROS_POR_TURNO = 15;

/**
 * Empieza a caer. Este turno baja hasta 15 m, pero nunca llega: el que viene lo pasa entero cayendo.
 * `pared`: por dónde cae y se puede agarrar; `baja`: lo que ya baja este turno. `de`: por qué hueco o de dónde.
 */
export function empezarACaer(c: Combate, p: Participante, caida: { desde: number; suelo: Punto; pared?: Punto; de?: string; baja?: number }): string {
  const { suelo, pared, de } = caida;
  const total = redondo(caida.desde - (suelo.z ?? 0));
  const baja = Math.min(caida.baja ?? METROS_POR_TURNO, Math.max(total / 2, total - 1));
  delete p.sumergido;
  p.pos = { x: redondo((pared ?? suelo).x), y: redondo((pared ?? suelo).y), z: redondo(caida.desde - baja) };
  p.enCaida ??= { acciones: (p.acciones ?? 0) + 1 };
  p.cayendo = { ...(de ? { de } : {}), metros: redondo(baja), suelo, ...(pared ? { pared: true as const } : {}) };
  const pierde = romperSiNoPuede(p);
  return `cae${de ? ` por ${de}` : ""}: ${enMetros(total)} m hasta ${(suelo.z ?? 0) < 0 ? "el fondo" : "el suelo"}. Pasa un turno cayendo, con 1 acción y nada de movimiento, para usar una técnica que lo libre${pared && total - baja > METROS_POR_TURNO ? "; en el siguiente, agarrarse a la pared gasta 1 de movimiento" : ""}${pierde ? `. ${pierde.slice(0, -1)}` : ""}`;
}

/** Se agarra a la pared gastando 1 de movimiento, si no ha llegado ya abajo. Sin pared no hay a qué agarrarse. */
export function librarseDeLaCaida(p: Participante): string | null {
  const k = p.cayendo;
  if (!k?.puede || !p.pos || estaInconsciente(p) || motivoNoSeMueve(p) || movimientosLibres(p) < 1) return null;
  p.defendidos = (p.defendidos ?? 0) + 1;
  delete p.cayendo;
  return `${p.nombre} se agarra a la pared${k.de ? ` de ${k.de}` : ""} tras caer ${enMetros(k.metros)} m, sin hacerse daño (1 de movimiento).`;
}

/** Al cerrar el turno: quien ya puede se agarra con el movimiento que le quede; los demás siguen bajando y, si llegan, se hacen daño. */
export function seguirCayendo(c: Combate): string[] {
  const avisos: string[] = [];
  for (const p of c.participantes) {
    const k = p.cayendo;
    if (!k?.puede && !k?.entero) continue;
    const fondo = k.suelo.z ?? 0;
    // Lo que ha frenado la caída: ha echado a volar o lo han sacado, o el hueco se ha llenado.
    if (!p.pos || p.escapado || enVuelo(p) || (p.pos.z ?? 0) <= fondo + 0.05 || (fondo < 0 && !huecoEn(elementosDe(c), p.pos))) {
      delete p.cayendo;
      continue;
    }
    const seLibra = librarseDeLaCaida(p);
    if (seLibra) {
      avisos.push(seLibra);
      continue;
    }
    const baja = Math.min(METROS_POR_TURNO, redondo(p.pos.z! - fondo));
    const metros = redondo(k.metros + baja);
    if (p.pos.z! - baja > fondo + 0.05) {
      p.pos = { ...p.pos, z: redondo(p.pos.z! - baja) };
      p.cayendo = { ...k, metros };
      avisos.push(`${p.nombre} sigue cayendo${k.de ? ` por ${k.de}` : ""}: lleva ${enMetros(metros)} m.`);
      continue;
    }
    delete p.cayendo;
    p.pos = k.suelo;
    const { daño, nota } = dañoDeCaida(p, metros);
    if (daño) perderVida(p, daño);
    const silencio = pisarEnSilencio(p);
    avisos.push(`${p.nombre} llega ${fondo < 0 ? "al fondo" : "al suelo"} tras caer ${enMetros(metros)} m${k.de ? ` por ${k.de}` : ""}${nota}${daño ? ` (${p.vida} / ${p.vidaMax} PV)` : ""}${silencio}.`);
  }
  return avisos;
}

/**
 * El estado «Cayendo» (Ivan, 24-12-2026), tal como se enseña: cuánto queda y si ya puede agarrarse. No es un
 * efecto suelto: sale de `Participante.cayendo`, que ponen y quitan las reglas de este archivo.
 */
export function textoCayendo(p: Participante): string | null {
  const k = p.cayendo;
  if (!k || !p.pos || p.escapado || enVuelo(p)) return null;
  const fondo = k.suelo.z ?? 0;
  return `Cayendo (${enMetros((p.pos.z ?? 0) - fondo)} m hasta ${fondo < 0 ? "el fondo" : "el suelo"}; ${k.puede ? "ya puede agarrarse" : "1 acción y 0 de movimiento"})`;
}

/** Al empezar el turno: el primero entero lo pasa cayendo, con 1 acción y 0 de movimiento; en el siguiente puede agarrarse, si hay pared. */
export function dejarLibrarse(c: Combate): void {
  for (const p of c.participantes) {
    const k = p.cayendo;
    if (k && (k.entero || k.puede) && k.pared) {
      delete k.entero;
      k.puede = true;
    } else if (k) k.entero = true;
    if (k?.entero) p.enCaida = { acciones: 1 };
    else delete p.enCaida;
  }
}

/** Los que no aguantan a nadie. */
const SIN_CUERPO = /^(agua|viento|fuego|rayo)$/;
/** Lo que se levanta justo debajo de quien cae lo recoge: montaña, columna, muro o cualquier elevación sólida (Ivan, 24-12-2026). */
export function recogeA(c: Combate, e: ElementoMapa): Participante[] {
  if (!e.jutsu || e.tipo !== "obstaculo" || SIN_CUERPO.test(e.aspecto ?? "")) return [];
  const van = c.participantes.filter((q) => q.cayendo && q.pos && !q.escapado && !enVuelo(q) && (dentroDe(q.pos, e, 1) || dentroDe(q.cayendo.suelo, e, 1)));
  e.jutsu.recogidos = van.map((q) => ({ nombre: q.nombre, pos: q.pos!, cayendo: q.cayendo! }));
  for (const q of van) {
    const [mx, my] = e.radio !== undefined ? [0, 0] : [(e.ancho ?? 1) / 2, (e.largo ?? 1) / 2];
    const cerca = (n: number, centro: number, m: number) => redondo(Math.min(centro + m, Math.max(centro - m, n)));
    q.pos = { x: cerca(q.pos!.x, e.x, mx), y: cerca(q.pos!.y, e.y, my), z: e.altura ?? 1 };
    delete q.cayendo;
  }
  return van;
}
export const fraseRecogidos = (van: Participante[], e: ElementoMapa): string => (van.length ? ` ${van.map((q) => q.nombre).join(" y ")} cae encima, a ${enMetros(e.altura ?? 1)} m de alto, sin hacerse daño.` : "");
/** Se cambia de sitio lo que acababa de levantar: los que recogió siguen cayendo. */
export function soltarRecogidos(c: Combate, e: ElementoMapa): void {
  for (const r of e.jutsu?.recogidos ?? []) {
    const q = buscarParticipante(c, r.nombre);
    if (q) Object.assign(q, { pos: r.pos, cayendo: r.cayendo });
  }
  if (e.jutsu) delete e.jutsu.recogidos;
}

/** El daño de caer esos metros, con lo que lo quita. */
export function dañoDeCaida(p: Participante, metros: number): { daño: number; nota: string } {
  let daño = Math.round(metros);
  const a = estaInconsciente(p) && !p.aterriza?.llevado ? undefined : p.aterriza;
  const notas: string[] = [];
  if (a && daño > 0) {
    daño = a.todo ? 0 : Math.max(0, Math.ceil((metros - a.metros) * (a.mitad ? 0.5 : 1)));
    notas.push(`por ${a.por}`);
  }
  if (p.flota && daño > 0) {
    daño = Math.max(0, daño - formulaDe(p, "MCCKx1"));
    notas.push("porque flota un poco");
  }
  return { daño, nota: `${daño ? ` y recibe ${daño} de Daño por la caída` : " sin hacerse daño"}${notas.length ? ` (${notas.join(" y ")})` : ""}` };
}

/** «Ignora el daño de caída», «triplica los metros de caída sin daño»: lo que protege al aterrizar, hasta que se cierre el turno. */
export function prepararAterrizaje(p: Participante, t: TecnicaLanzada, aliados: Participante[] = []): string[] {
  const textos = t.efectos.map((e) => normal(e.tipo)).filter((x) => /caida/.test(x));
  const triple = textos.some((x) => /metros de caida sin dano/.test(x));
  const mitad = textos.some((x) => /la mitad del resto/.test(x));
  const todo = textos.some((x) => /^ignora dano de caida/.test(x.trim()));
  if (!triple && !mitad && !todo) return [];
  const metros = redondo(saltoDe(p) * 3);
  const sigilo = valorDe(t.efectos, /^de sigilo tras caer$/);
  p.aterriza = {
    por: t.nombre,
    metros,
    ...(mitad ? { mitad: true as const } : {}),
    ...(todo ? { todo: true as const } : {}),
    ...(sigilo ? { sigilo } : {}),
    ...(base(t.id) === SHICHISHOU ? { recoloca: { esquiva: valorDe(t.efectos, /^de esquiva al reposicionarse$/) } } : {}),
  };
  const carga = t.efectos.some((e) => /aterrizar y cargar a otra persona/.test(normal(e.tipo))) ? aliados.find((q) => q !== p && q.cayendo && q.pos && p.pos && distanciaPlana(p.pos, q.pos) <= 2) : undefined;
  if (carga) {
    const { recoloca: _, sigilo: __, ...protege } = p.aterriza;
    carga.aterriza = { ...protege, llevado: true };
  }
  return [...(carga ? [`${p.nombre} carga con ${carga.nombre} al caer: lo protege igual`] : []), todo ? `${p.nombre} no recibe daño por caída este turno` : `${p.nombre} cae ${enMetros(metros)} m sin hacerse daño este turno${mitad ? " y la mitad del resto" : ""}`];
}

const SHICHISHOU = "INGT003R";
/** Pisada silenciosa: al llegar al suelo gana Sigilo hasta que acabe el turno siguiente. */
function pisarEnSilencio(p: Participante): string {
  const valor = p.aterriza?.sigilo;
  if (!valor || estaInconsciente(p)) return "";
  const aumento = { sigilo: valor };
  moverAumento(p, aumento, 1);
  p.efectos.push({ nombre: "Pisada silenciosa", valor, nivel: null, turnos: 2, origen: SHICHISHOU, tecnica: "Pisada silenciosa", aumento });
  delete p.aterriza!.sigilo;
  return `, en silencio: +${valor} de Sigilo hasta que acabe el turno siguiente`;
}

/**
 * Shichishou: «puede reposicionarse en el aire si lo han empujado o lanzado». Cambia dónde va a caer, hasta lo que
 * salta, también en el turno en que empieza a caer. Null si no puede; de un hueco no se sale así.
 */
export function recolocarse(c: Combate, p: Participante, hacia: Punto): string | null {
  const [k, r] = [p.cayendo, p.aterriza?.recoloca];
  if (!k || !r || !p.pos || estaInconsciente(p)) return null;
  const d = distanciaPlana(p.pos, hacia);
  const parte = d > 0 ? Math.min(1, saltoDe(p, c) / d) : 0;
  const suelo = encimaDe(elementosDe(c), { x: redondo(p.pos.x + (hacia.x - p.pos.x) * parte), y: redondo(p.pos.y + (hacia.y - p.pos.y) * parte) });
  if ((suelo.z ?? 0) >= (p.pos.z ?? 0) || (p.pos.z ?? 0) < 0 || huecoEn(elementosDe(c), suelo)) return null;
  delete p.aterriza!.recoloca;
  p.pos = { x: suelo.x, y: suelo.y, z: p.pos.z };
  k.suelo = suelo;
  delete k.pared;
  if (p.esquiva && r.esquiva) p.esquiva.potencial += r.esquiva;
  return `${p.nombre} se recoloca en el aire: caerá en (${suelo.x}, ${suelo.y})${p.esquiva && r.esquiva ? `, con +${r.esquiva} de Esquiva` : ""}.`;
}

/** Kaen Suishin: el Enshōka, contra el suelo mientras cae. Los metros de más de su alcance se restan de la altura. */
export function frenarConLlamas(p: Participante, t: TecnicaLanzada): string {
  const deMas = (tipo: string) => /^de metros de rango$/.test(normal(tipo).trim());
  const metros = valorDe(t.efectos, /^de metros de rango$/);
  t.efectos = t.efectos.filter((e) => !deMas(e.tipo));
  if (metros) p.aterriza = p.aterriza ? { ...p.aterriza, metros: redondo(p.aterriza.metros + metros) } : { por: "Kaen Suishin", metros };
  return metros ? `las llamas lo frenan: ${enMetros(metros)} m menos de caída, y el jutsu no gana ese alcance` : "sin mejoras de alcance no lo frena nada";
}

// ---- Las que lanzan hacia arriba ----

/** Cuánto sube a quien golpea, según su texto. `lejos`: a cuántos metros cae si su Efecto no lo dice; `sinEmpuje`: sube en vez de empujar. */
export function subidaDe(p: Participante, t: TecnicaLanzada): { alto: number; lejos?: number; sinEmpuje?: true } | null {
  const corriente = t.efectos.map((e) => /eleva al objetivo hasta (\d+) metros/.exec(normal(e.tipo))).find(Boolean);
  if (corriente) return { alto: Number(corriente[1]), sinEmpuje: true };
  switch (base(t.id)) {
    case "IWASUI": // Kanketsusen; Mujin Meisai no lanza géiseres
      return t.variante ? null : { alto: t.nivel >= 4 ? 10 : 5 };
    case "ORIG001R": // Bachi: «5 metros hacia arriba»
      return { alto: 5 };
    case "TAJU201E": // Kurēn Rendan
      return { alto: 5 };
    case "YOTS101E": // Shōjun Fukku: con el Raiton Chakura Mōdo lo remata en el aire
      return { alto: p.mantenidas.some((m) => m.id === "YOTS101B") ? 10 : 2, lejos: 5 };
    default:
      return null;
  }
}

/** Entra en un hueco por el borde. */
export function caerAlHueco(c: Combate, p: Participante, e: ElementoMapa, en: Punto): string {
  return empezarACaer(c, p, { desde: 0, suelo: { x: redondo(en.x), y: redondo(en.y), z: -e.hondo! }, pared: paredCercana(e, en), de: e.nombre });
}

/** Lo que lo sostenía ya no está: baja a lo que quede. La caída se resuelve con `resolverCaidas`. */
export function dejarCaer(c: Combate, quienes: Participante[]): void {
  for (const q of quienes) {
    const antes = q.pos!.z ?? 0;
    q.pos = encimaDe(elementosDe(c), { x: q.pos!.x, y: q.pos!.y });
    const metros = antes - (q.pos.z ?? 0);
    if (metros > 0.05 && !enVuelo(q)) c.caen = [...(c.caen ?? []), { nombre: q.nombre, metros: redondo(metros) }];
  }
}

/** Los que se han quedado sin lo que los sostenía empiezan a caer. */
export function resolverCaidas(c: Combate): string[] {
  const van = c.caen ?? [];
  delete c.caen;
  return van.flatMap(({ nombre, metros }) => {
    const p = buscarParticipante(c, nombre);
    if (!p?.pos || p.escapado || enVuelo(p)) return [];
    return [`${p.nombre} se queda sin apoyo y ${empezarACaer(c, p, { desde: (p.pos.z ?? 0) + metros, suelo: p.pos })}.`];
  });
}

/** Al cerrar el turno: quien sigue sobre un hueco sin volar, cae. */
export function huecosAlFinal(c: Combate): string[] {
  const avisos = resolverCaidas(c);
  for (const p of c.participantes) {
    if (!p.pos || p.cayendo || p.escapado || enVuelo(p) || Math.abs(p.pos.z ?? 0) > 0.05) continue;
    const e = huecoEn(elementosDe(c), p.pos);
    if (e) avisos.push(`${p.nombre} ${caerAlHueco(c, p, e, p.pos)}.`);
  }
  return avisos;
}

/** «en el fondo de Grieta, a 5 m»; vacío fuera de ellos. */
export function fraseHueco(elementos: ElementoMapa[], p: Punto | undefined): string {
  if (!p?.z || p.z > -0.05) return "";
  const e = huecoEn(elementos, p);
  if (e) return p.z <= -e.hondo! + 0.06 ? `en el fondo de ${e.nombre}, a ${enMetros(-p.z)} m de profundidad` : `agarrado a la pared de ${e.nombre}, ${enMetros(-p.z)} m por debajo del borde`;
  const crater = elementos.find((x) => x.aspecto === "crater" && distanciaPlana(p, x) <= (x.radio ?? 0));
  return crater ? `dentro de ${crater.nombre}, ${enMetros(-p.z)} m por debajo del borde` : "";
}

// ---- Los que abren los jutsus ----

export const MURO = "Muro";
export const AGUJERO = "Agujero";
export const GRIETA = "Grieta";
export const ELEVACION = "Elevación";
const MURALLA = "DOTO001R";
const KOZO = "DOTO103E";
const ENKEI = "DOTO101E";
const KAJUGAN = "IWADOT";
const HONDO_AGUJERO = 2;
const ANCHO_GRIETA = 2;

/** Las formas de esa técnica que abren el suelo o lo levantan (a qué nivel la lanza); la primera es la de siempre. */
export function formasDeHueco(id: string, especialidades: string[], nivel = 0): string[] {
  if (id === MURALLA) return especialidades.includes(KOZO) ? [MURO, AGUJERO, GRIETA] : [];
  return id === KAJUGAN && nivel === 5 ? [ELEVACION, AGUJERO, GRIETA] : [];
}
/** Con esa forma la técnica no da Resistencia: no levanta nada. */
export const esFormaDeHueco = (forma: string | null | undefined): boolean => forma === AGUJERO || forma === GRIETA;

export type MedidasHueco = Pick<ElementoMapa, "radio" | "ancho" | "largo" | "hondo"> & { aspecto: "agujero" | "grieta"; alcance: number };
/** Lo que mide el hueco que abre esa técnica, o null si no abre ninguno. `ancho`: de lado a lado de quien la lanza. */
export function medidasDeHueco(p: Participante, t: TecnicaLanzada): MedidasHueco | null {
  if (!esFormaDeHueco(t.variante)) return null;
  const agujero = t.variante === AGUJERO;
  if (base(t.id) === MURALLA) {
    const metros = Math.min(5, Math.max(1, t.nivel)) * 2;
    const alcance = formulaDe(p, "MCCKx5");
    return agujero
      ? { aspecto: "agujero", radio: (metros / 2) * (p.especialidades?.includes(ENKEI) ? 2 : 1), hondo: HONDO_AGUJERO, alcance }
      : { aspecto: "grieta", ancho: metros, largo: ANCHO_GRIETA, hondo: Math.max(HONDO_AGUJERO, alcance), alcance };
  }
  if (base(t.id) !== KAJUGAN) return null;
  return agujero ? { aspecto: "agujero", radio: 10, hondo: 200, alcance: 250 } : { aspecto: "grieta", ancho: 100, largo: 10, hondo: 200, alcance: 250 };
}

/** Abre el hueco en ese punto, de través a quien lo lanza. */
export function abrirHueco(c: Combate, p: Participante, t: TecnicaLanzada, m: Omit<MedidasHueco, "alcance">, centro: Punto): ElementoMapa {
  const e: ElementoMapa = {
    nombre: nombreNuevo(c, `${m.aspecto === "agujero" ? "Agujero" : "Grieta"} de ${p.nombre}`),
    tipo: "suelo",
    ...deTraves(p, m, centro),
    hondo: m.hondo!,
    aspecto: m.aspecto,
    jutsu: { de: p.nombre, id: t.id, turno: c.turno, nivel: t.nivel, turnos: null },
  };
  c.mapa!.elementos.push(e);
  return e;
}
export function deTraves(p: Participante, m: Pick<ElementoMapa, "radio" | "ancho" | "largo">, centro: Punto): Pick<ElementoMapa, "x" | "y" | "radio" | "ancho" | "largo"> {
  const sitio = { x: redondo(centro.x), y: redondo(centro.y) };
  if (m.radio !== undefined) return { ...sitio, radio: redondo(m.radio) };
  const deLado = !!p.pos && Math.abs(centro.x - p.pos.x) > Math.abs(centro.y - p.pos.y);
  const [ancho, largo] = [Math.max(m.ancho!, m.largo!), Math.min(m.ancho!, m.largo!)];
  return { ...sitio, ancho: deLado ? largo : ancho, largo: deLado ? ancho : largo };
}

export const medidas = (e: Pick<ElementoMapa, "radio" | "ancho" | "largo">): string =>
  e.radio !== undefined ? `${enMetros(e.radio)} m de radio` : `${enMetros(Math.max(e.ancho ?? 1, e.largo ?? 1))} m de largo y ${enMetros(Math.min(e.ancho ?? 1, e.largo ?? 1))} de ancho`;

export function describirHueco(c: Combate, e: ElementoMapa): string {
  const encima = c.participantes.filter((q) => q.pos && !q.escapado && !enVuelo(q) && Math.abs(q.pos.z ?? 0) < 0.06 && huecoEn([e], q.pos)).map((q) => q.nombre);
  return `«${e.nombre}» se abre en (${e.x}, ${e.y}): ${medidas(e)} y ${enMetros(e.hondo!)} m de profundidad${encima.length ? `. Bajo los pies de ${encima.join(", ")}: si no sale de ahí moviéndose, cae al cerrar el turno` : ""}`;
}

// ---- Líquidos ----

type Liquido = "agua" | "lava" | "aceite";
const TURNOS_LAVA = 3;
const radioDe = (e: ElementoMapa) => (e.ancho !== undefined || e.largo !== undefined ? Math.sqrt(((e.ancho ?? 1) * (e.largo ?? 1)) / Math.PI) : (e.radio ?? 0.5));
const liquidoDe = (e: ElementoMapa): Liquido | null => (e.tipo === "agua" ? "agua" : e.tipo === "lava" ? "lava" : e.tipo === "suelo" && e.aspecto === "aceite" ? "aceite" : null);
/** Metros de radio de líquido que caben. */
const cabe = (e: ElementoMapa) => redondo((radioDe(e) * e.hondo!) / HONDO_AGUJERO);
/** El charco de un jutsu que puede caer entero; un río, un lago o la cera, no. */
const seVacia = (e: ElementoMapa) => !!e.jutsu && !e.jutsu.mantenida && e.jutsu.id !== "POZO" && e.radio !== undefined;
const POZO: Record<Liquido, string> = { agua: "Pozo de agua", lava: "Pozo de lava", aceite: "Pozo de aceite" };

/** El agujero pasa a ser un pozo; quien estuviera dentro sube con el líquido. */
function llenar(c: Combate, e: ElementoMapa, de: Liquido, deJutsu: boolean): string {
  const dentro = c.participantes.filter((q) => q.pos && (q.pos.z ?? 0) < 0 && huecoEn([e], q.pos));
  const nombre = e.nombre;
  e.nombre = nombreNuevo(c, POZO[de]);
  e.tipo = de === "aceite" ? "suelo" : de;
  if (de === "aceite") e.aspecto = "aceite";
  else delete e.aspecto;
  delete e.hondo;
  delete e.lleno;
  if (e.jutsu) e.jutsu = { ...e.jutsu, id: "POZO", turnos: null };
  if (de === "lava" && deJutsu) e.jutsu = { de: e.jutsu?.de ?? "", id: "POZO", turno: c.turno, turnos: TURNOS_LAVA };
  for (const q of dentro) q.pos = { x: q.pos!.x, y: q.pos!.y };
  if (de === "lava") cambiaLaLuz(c);
  return `${nombre} se llena: queda ${e.nombre}, ${medidas(e)}${dentro.length ? `, y ${dentro.map((q) => q.nombre).join(", ")} sube con el líquido hasta el borde` : ""}.`;
}

/** Lo que entra de golpe. Con otro líquido dentro, empieza de cero: el agua y la lava se hacen roca. */
function echar(e: ElementoMapa, de: Liquido, metros: number): void {
  e.lleno = { de, metros: redondo((e.lleno?.de === de ? e.lleno.metros : 0) + metros) };
}

/** Al cerrar el turno: el agua, la lava y el aceite que tocan un hueco caen dentro. */
export function liquidosAlFinal(c: Combate): string[] {
  if (!c.mapa) return [];
  const avisos: string[] = [];
  const huecos = c.mapa.elementos.filter((e) => esHueco(e) || (e.aspecto === "crater" && e.hondo));
  for (const h of huecos) {
    const toca = c.mapa.elementos.filter((e) => e !== h && liquidoDe(e) && pegadas(e, h));
    const zonas = (c.zonas ?? []).filter((z) => z.lava).flatMap((z) => (z.sitios ?? []).filter((s) => pegadas({ nombre: "", tipo: "lava", x: s.x, y: s.y, radio: s.radio }, h)).map((s) => ({ z, s })));
    if (h.aspecto === "crater") {
      // Baja al centro.
      for (const e of toca.filter((x) => seVacia(x) && x.radio !== undefined && x.radio < (h.radio ?? 0) && distanciaPlana(x, h) > 0.1)) {
        Object.assign(e, { x: h.x, y: h.y });
        avisos.push(`${e.nombre} baja al centro de ${h.nombre}.`);
      }
      continue;
    }
    // Uno natural lo llena de una vez; a una grieta, nada la llena.
    const natural = h.aspecto === "agujero" ? toca.find((e) => !e.jutsu || !seVacia(e)) : undefined;
    if (natural) {
      avisos.push(llenar(c, h, liquidoDe(natural)!, !!natural.jutsu));
      continue;
    }
    const abajo = c.participantes.filter((q) => q.pos && !q.escapado && (q.pos.z ?? 0) < -0.05 && huecoEn([h], q.pos));
    for (const e of toca.filter(seVacia)) {
      if (h.aspecto === "grieta" && e.radio! > Math.max(h.ancho ?? 1, h.largo ?? 1) / 2) continue; // demasiada: sigue cayendo
      const de = liquidoDe(e)!;
      const cae = h.aspecto === "grieta" ? e.radio! : Math.min(e.radio!, cabe(h) - (h.lleno?.de === de ? h.lleno.metros : 0));
      if (cae <= 0) continue;
      if (e.radio! - cae < 0.3) c.mapa.elementos = c.mapa.elementos.filter((x) => x !== e);
      else e.radio = redondo(e.radio! - cae);
      avisos.push(`${e.nombre} cae en ${h.nombre}${h.aspecto === "grieta" ? ", que se lo traga" : ""}.`);
      if (h.aspecto === "agujero") echar(h, de, cae);
    }
    if (zonas.length) {
      for (const { z, s } of zonas) {
        z.sitios = z.sitios!.filter((x) => x !== s);
        if (h.aspecto === "agujero") echar(h, "lava", s.radio);
        for (const q of abajo) {
          const quema = quemar(c, q, { sitio: h, quemadura: z.quemadura });
          if (quema) avisos.push(quema);
        }
      }
      c.zonas = c.zonas!.filter((z) => !z.lava || z.sitios?.length);
      cambiaLaLuz(c);
      avisos.push(`La lava cae en ${h.nombre}${h.aspecto === "grieta" ? ", que se la traga" : ""}.`);
    }
    if (h.lleno && h.lleno.metros >= cabe(h) - 0.05) avisos.push(llenar(c, h, h.lleno.de, h.lleno.de === "lava"));
    else if (h.lleno && (toca.length || zonas.length)) avisos.push(`${h.nombre} tiene ${enMetros(h.lleno.metros)} de los ${enMetros(cabe(h))} m de ${h.lleno.de} que hacen falta para llenarlo.`);
  }
  const apaga = avisos.length ? apagarSobreAgua(c) : null;
  return apaga ? [...avisos, apaga] : avisos;
}

