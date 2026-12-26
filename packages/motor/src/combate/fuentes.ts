/**
 * Combate: el agua del campo, por tamaño (Ivan, 23-12-2026: «más que 10 fuentes de agua, yo lo haría
 * por tamaño»). Cada «fuente de agua» de los textos es 1 m de radio de agua en el mapa.
 *
 * - Las crean Bakusui Shōha ([MCCKx1]; el doble con Gekiryū Suiiki), un Suikōsen largo (terreno.ts) y,
 *   con Suigen Kyōka, todo Suiton que no necesite agua. Al caer donde ya hay agua de un jutsu, esta
 *   crece esos metros.
 * - Las aguas que se tocan son una sola y suman sus metros.
 * - Terreno inundado: 10 m o más. Lo pide Suiatsu No Ori. El Suiryūdan pide agua natural o 5 m.
 *
 * Decisiones de Claude: un río o un lago del escenario mide el radio de un círculo con su misma
 * superficie; el agua cae medio paso delante de quien la echa, que queda dentro; el dragón la busca
 * dentro de su Rango base ([MCCKx5]); la «gran escala» del Tate Eboshi son 5 m; en el agua de un jutsu
 * que no sea un lago solo se sumerge uno si está inundado o tiene Suichū Kakure.
 */
import { ESFERA, SUIRO, motivoSuiro } from "./agua.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { pegadas } from "./electricidad.js";
import { dentroDe, distanciaPlana, enAgua, enCueva, type ElementoMapa, type Punto } from "./posiciones.js";
import { elementoLanzada } from "./resistencias.js";
import { formulaDe } from "./tecnicas.js";
import { haciaDonde } from "./terreno.js";
import { enfriarLava } from "./lava.js";
import { apagarSobreAgua } from "./vapor.js";

/** Metros de radio con los que el terreno cuenta como completamente inundado. */
export const INUNDADO = 10;
/** Lo que piden el Suiryūdan y el Tate Eboshi. */
export const AGUA_GRANDE = 5;
/** Agua que ha dejado un jutsu y crece (el lago del Suijin No Mizuumi lleva su propio ID). */
const CHARCO = "FUENTE";
const BAKUSUI = "HOSH003R";
const GEKIRYU = "HOSH301E";
const DRAGON = "TERU002R";
const SUIGEN = "SUIT201E";
const KAKURE = "SUIT103E";
const SUIKOSEN = "SUIT001R";
/** Suiton que ya necesitan agua, o que dejan la suya: Suigen Kyōka no les añade otra. */
const sinCharco = (id: string) => ["SUIT002R", SUIRO, "HOSH002R", ESFERA, DRAGON, BAKUSUI, GEKIRYU, SUIKOSEN].includes(id);

const redondo = (n: number) => Math.round(n * 10) / 10 + 0;
const enMetros = (n: number) => String(redondo(n)).replace(".", ",");
const tiene = (p: Participante, id: string) => !!p.especialidades?.includes(id);
const base = (id: string) => id.replace(/:.*$/, "");
const aguasDe = (c: Combate) => (c.mapa?.elementos ?? []).filter((e) => e.tipo === "agua");

/** Radio de esa agua; si es un rectángulo, el de un círculo con su misma superficie. */
const radioDe = (e: ElementoMapa) => (e.ancho !== undefined || e.largo !== undefined ? Math.sqrt(((e.ancho ?? 1) * (e.largo ?? 1)) / Math.PI) : (e.radio ?? 0.5));

function unidas(c: Combate, e: ElementoMapa): ElementoMapa[] {
  const todas = aguasDe(c);
  const van = [e];
  for (const a of van) for (const o of todas) if (!van.includes(o) && pegadas(a, o)) van.push(o);
  return van;
}
const metrosDe = (c: Combate, e: ElementoMapa) => unidas(c, e).reduce((s, x) => s + radioDe(x), 0);
const campoInundado = (c: Combate, p: Punto) => (c.inundado ?? 0) >= 1 && !enCueva(c, p);

/** Metros de radio del agua en la que está ese punto, contando la que la toca. */
export function tamanoDelAgua(c: Combate, p: Punto | undefined): number {
  if (!p || p.z) return 0;
  if (campoInundado(c, p)) return Infinity;
  return Math.max(0, ...aguasDe(c).filter((e) => dentroDe(p, e, 0.05)).map((e) => metrosDe(c, e)));
}

export const estaInundado = (c: Combate, p: Punto | undefined): boolean => tamanoDelAgua(c, p) >= INUNDADO - 0.05;

/** Para el narrador: cuánto mide el agua en la que está. */
export function medidaDelAgua(c: Combate, p: Punto | undefined): string {
  const m = tamanoDelAgua(c, p);
  return m >= INUNDADO - 0.05 ? ", terreno inundado" : m > 0 ? `, ${enMetros(m)} m de radio` : "";
}

/** Echa agua en ese punto: hace crecer la de un jutsu que ya esté ahí o deja una nueva. */
export function verterAgua(c: Combate | undefined, p: Participante, donde: Punto, metros: number): string[] {
  if (!c?.mapa || metros <= 0) return [];
  const van = aguasDe(c).filter((e) => e.jutsu?.id === CHARCO && distanciaPlana(e, donde) <= (e.radio ?? 0) + metros);
  let e = van.sort((a, b) => b.radio! - a.radio!)[0];
  if (e) e.radio = redondo(e.radio! + metros);
  else {
    const hay = new Set(c.mapa.elementos.map((x) => x.nombre));
    let n = 1;
    while (hay.has(`Agua de ${p.nombre}${n > 1 ? ` ${n}` : ""}`)) n++;
    e = { nombre: `Agua de ${p.nombre}${n > 1 ? ` ${n}` : ""}`, tipo: "agua", x: redondo(donde.x), y: redondo(donde.y), radio: redondo(metros), jutsu: { de: p.nombre, id: CHARCO, turno: c.turno, turnos: null } };
    c.mapa.elementos.push(e);
  }
  const total = metrosDe(c, e);
  const notas = [enfriarLava(c, donde, metros), apagarSobreAgua(c)].flatMap((x) => (x ? [x.replace(/\.$/, "")] : []));
  return [...notas, `${e.nombre}: ${enMetros(e.radio!)} m de radio alrededor de (${e.x}, ${e.y})${total > e.radio! + 0.05 ? `, ${enMetros(total)} m con la que la toca` : ""}${total >= INUNDADO - 0.05 ? "; ahí el terreno está inundado" : ""}`];
}

/** Por qué no puede lanzar esa técnica con el agua que hay y las fuentes que gasta de dentro (Naizai Rensei, manos.ts). */
export function motivoAgua(c: Combate, p: Participante, id: string, dentro = 0): string | null {
  if (!c.mapa || !p.pos) return null;
  // Suiatsu No Ori: sin ninguna fuente en el terreno, la crea desde su boca.
  if (id === SUIRO) return dentro || (tiene(p, ESFERA) && !aguasDe(c).length) ? null : motivoSuiro(c, p, id);
  if (id === ESFERA && tamanoDelAgua(c, p.pos) + dentro < INUNDADO - 0.05)
    return `Suiatsu No Ori necesita el terreno inundado: ${INUNDADO} m de radio de agua donde está ${p.nombre}, y ${enAgua(c, p.pos) ? `la suya mide ${enMetros(tamanoDelAgua(c, p.pos))}` : "no está en el agua"}.`;
  if (id === DRAGON && !campoInundado(c, p.pos)) {
    const alcance = formulaDe(p, "MCCKx5");
    const cerca = aguasDe(c).filter((e) => dentroDe(p.pos!, e, alcance));
    if (!cerca.some((e) => !e.jutsu || metrosDe(c, e) + dentro >= AGUA_GRANDE - 0.05) && dentro < AGUA_GRANDE)
      return `Suiryūdan necesita agua natural (un río, un lago, el mar) o ${AGUA_GRANDE} m de radio de agua de jutsus a ${alcance} m o menos de ${p.nombre}, y ${cerca.length ? `la mayor mide ${enMetros(Math.max(...cerca.map((e) => metrosDe(c, e))))}` : "no la hay"}.`;
  }
  return null;
}

/** Metros de radio de agua que puede gastar (Suiryū No Haha), a su alcance; un río, un lago o el campo inundado no se acaban. */
export function aguaParaGastar(c: Combate, p: Participante): number {
  if (!p.pos) return 0;
  const cerca = aSuAlcance(c, p);
  if (campoInundado(c, p.pos) || cerca.some((e) => !e.jutsu)) return Infinity;
  return cerca.reduce((s, e) => s + radioDe(e), 0);
}
const aSuAlcance = (c: Combate, p: Participante) => aguasDe(c).filter((e) => dentroDe(p.pos!, e, formulaDe(p, "MCCKx5")));

/** Encoge esa agua, empezando por la mayor. Devuelve la coletilla para el resumen. */
export function gastarAgua(c: Combate, p: Participante, metros: number): string {
  if (aguaParaGastar(c, p) === Infinity) return "";
  let quedan = metros;
  for (const e of aSuAlcance(c, p).sort((a, b) => radioDe(b) - radioDe(a))) {
    const quita = Math.min(quedan, radioDe(e));
    if (quita <= 0) break;
    quedan -= quita;
    const queda = redondo(radioDe(e) - quita);
    if (queda <= 0) c.mapa!.elementos = c.mapa!.elementos.filter((x) => x !== e);
    else e.radio = queda;
  }
  return `, que gastan ${enMetros(metros)} m de radio de agua`;
}

/** Al lanzar un Suiton: el agua que deja. */
export function dejarAgua(c: Combate | undefined, p: Participante, t: TecnicaLanzada, mantiene: boolean): string[] {
  if (!c?.mapa || !p.pos) return [];
  const id = base(t.id);
  if (id === SUIRO && tiene(p, ESFERA) && !aguasDe(c).length && !campoInundado(c, p.pos)) return verterAgua(c, p, p.pos, 1);
  if (id === BAKUSUI || id === GEKIRYU) {
    const metros = formulaDe(p, "MCCKx1") * (id === GEKIRYU ? 2 : 1);
    const h = haciaDonde(c, p);
    const l = distanciaPlana(p.pos, h) || 1;
    return verterAgua(c, p, { x: p.pos.x + ((h.x - p.pos.x) / l) * (metros / 2), y: p.pos.y + ((h.y - p.pos.y) / l) * (metros / 2) }, metros);
  }
  if (!tiene(p, SUIGEN) || sinCharco(id) || !elementoLanzada(t).includes("suiton")) return [];
  if (!mantiene) return verterAgua(c, p, p.pos, 1);
  if (!p.charcos?.includes(t.id)) p.charcos = [...(p.charcos ?? []), t.id];
  return [];
}

/** Al cerrar el turno: Suigen Kyōka con los Suiton que ha dejado de mantener. */
export function aguaAlFinal(c: Combate): string[] {
  return c.participantes.flatMap((p) => {
    const van = p.charcos?.filter((id) => !p.mantenidas.some((m) => m.id === id)) ?? [];
    if (!van.length) return [];
    p.charcos = p.charcos!.filter((id) => !van.includes(id));
    if (!p.charcos.length) delete p.charcos;
    return p.pos ? van.flatMap(() => verterAgua(c, p, p.pos!, 1)).map((x) => `${x}.`) : [];
  });
}

/** Un Suikōsen de más de un turno deja una fuente; con Suigen Kyōka, siempre. */
export const dejaFuente = (p: Participante, turnos: number): boolean => turnos >= 2 || tiene(p, SUIGEN);

/** Por qué no puede sumergirse ahí. */
export function motivoSumergirse(c: Combate, p: Participante, donde: Punto): string | null {
  if (!enAgua(c, donde)) return `Ahí no hay agua: ${p.nombre} no se puede sumergir.`;
  const aqui = aguasDe(c).filter((e) => dentroDe(donde, e));
  if (!aqui.length || tiene(p, KAKURE) || aqui.some((e) => e.jutsu?.id !== CHARCO) || estaInundado(c, donde)) return null;
  return `Esa agua es poco profunda para sumergirse: mide ${enMetros(tamanoDelAgua(c, donde))} m de radio y hacen falta ${INUNDADO}.`;
}
