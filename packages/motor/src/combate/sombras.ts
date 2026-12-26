/**
 * La sombra Nara extendida en el mapa (Ivan, 22-12-2026: «el Kagemane se extiende como un
 * rectángulo», y por las sombras va con ellas): una franja por cada tramo sin
 * sombra del camino que mide el motor (camino-sombra.ts), como mucho hasta su Rango. Solo es
 * dibujo: la sombra sigue atrapando a un único objetivo.
 */
import { estaInconsciente, objetivoDe } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { imitaA } from "./imitar.js";
import { alcanceDeSombra, caminoDeSombra } from "./camino-sombra.js";
import { bajoControl } from "./ilusiones.js";
import { distanciaEntre, rangoDe, type Punto } from "./posiciones.js";
import { buscarParticipante, valorDe } from "./preparar.js";
import { desactivarMantenida } from "./tecnicas.js";

/** Metros de ancho de la sombra extendida: el de un cuerpo (decisión de Claude; las normas no lo dicen). */
export const ANCHO_SOMBRA = 1;

const KAGEMANE = "NARA101B";
/** Las que atrapan: Kagemane y Kuro Kagemane. */
const DE_SOMBRA = new Set([KAGEMANE, "NARA201E"]);
/** Las que extienden la sombra: esas dos y Kage Nui. */
const EXTIENDEN = new Set([KAGEMANE, "NARA201E", "NARA003R"]);
export const extiendeSombra = (t: TecnicaLanzada): boolean => EXTIENDEN.has(t.id);

/** Los primeros `max` metros de un camino. */
function recortar(camino: Punto[], max: number): Punto[] {
  const res = [camino[0]!];
  let quedan = max;
  for (let i = 1; i < camino.length; i++) {
    const a = camino[i - 1]!;
    const b = camino[i]!;
    const d = distanciaEntre(a, b);
    if (d >= quedan) return [...res, { x: a.x + ((b.x - a.x) * quedan) / d, y: a.y + ((b.y - a.y) * quedan) / d }];
    res.push(b);
    quedan -= d;
  }
  return res;
}

const metrosDe = (camino: Punto[]) => camino.slice(1).reduce((m, p, i) => m + distanciaEntre(camino[i]!, p), 0);

/** Contorno de una franja que sigue un camino, con las esquinas a inglete. */
function contorno(camino: Punto[], ancho: number): Punto[] {
  const normal = (a: Punto, b: Punto) => {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    return { x: -(b.y - a.y) / d, y: (b.x - a.x) / d };
  };
  const lado = (k: number) =>
    camino.map((p, i) => {
      const antes = i > 0 ? normal(camino[i - 1]!, p) : null;
      const despues = i < camino.length - 1 ? normal(p, camino[i + 1]!) : null;
      const n = antes && despues ? { x: antes.x + despues.x, y: antes.y + despues.y } : (antes ?? despues)!;
      // Inglete: la bisectriz, alargada para que la franja no se estreche en la esquina.
      const m = antes && despues ? 2 / (n.x * n.x + n.y * n.y) : 1;
      const r = (v: number) => Math.round(v * 10) / 10 + 0;
      return { x: r(p.x + (n.x * m * k * ancho) / 2), y: r(p.y + (n.y * m * k * ancho) / 2) };
    });
  return [...lado(1), ...lado(-1).reverse()];
}

/**
 * La sombra de un Nara hasta un objetivo: por las sombras del terreno va con ellas (ya se ven en
 * el mapa) y fuera de ellas se extiende como un rectángulo (Ivan, 22-12-2026). Una franja por tramo.
 */
export function franjasDeSombra(c: Combate, nara: Participante, obj: Participante, t?: TecnicaLanzada): Punto[][] {
  if (!nara.pos || !obj.pos) return [];
  const alcance = t ? alcanceDeSombra(c, nara, obj, t) : null;
  const camino = alcance?.camino ?? caminoDeSombra(c, nara, obj);
  let quedan = alcance?.rango || Infinity;
  const franjas: Punto[][] = [];
  for (const tramo of camino?.tramos ?? []) {
    if (quedan < 0.5) break;
    const largo = metrosDe(tramo);
    if (largo >= 0.5) franjas.push(contorno(recortar(tramo, quedan), ANCHO_SOMBRA));
    quedan -= largo;
  }
  return franjas;
}

/** Tras la comparativa de un Kagemane: el objetivo queda unido a la sombra o se suelta. */
export function unirSombra(c: Combate, nara: Participante, obj: Participante, gana: boolean, t = nara.ultima): void {
  if (gana && t && extiendeSombra(t)) {
    obj.enSombraDe = nara.nombre;
    obj.rangoDeSombra = { rango: rangoDe(t), korin: nara.korin?.turno === c.turno ? nara.korin.rango : 0 };
  } else if (!gana && obj.enSombraDe === nara.nombre) {
    delete obj.enSombraDe;
    delete obj.rangoDeSombra;
  }
}

/**
 * La sombra suelta a quien queda más lejos de lo que puede estirarse (Ivan, 26-12-2026): se mide como al
 * lanzarla, por el camino que menos gasta. Al acabar cada segundo y al cerrar el turno, también si lo que
 * cambia son las sombras del mapa.
 *
 * Decisión de Claude: el Kōrin con el que lo atrapó, o el que lance después, sigue contando mientras la
 * sombra toque alguna del mapa.
 */
export function soltarPorRango(c: Combate): string[] {
  const sueltos = c.participantes.flatMap((obj) => {
    const nombre = imitaA(obj);
    const nara = nombre && !obj.escapado ? buscarParticipante(c, nombre) : null;
    if (!nara?.pos || !obj.pos) return [];
    // En los combates de antes no se guardaba: el del Kagemane que mantiene.
    const unido = (obj.enSombraDe === nara.nombre && obj.rangoDeSombra) || { rango: valorDe(nara.mantenidas.find((m) => m.id === KAGEMANE)?.efectos ?? [], /^de (rango|alcance)$/), korin: 0 };
    if (!unido.rango) return [];
    if (nara.korin?.turno === c.turno) unido.korin = Math.max(unido.korin, nara.korin.rango);
    const a = alcanceDeSombra(c, nara, obj, null, unido);
    if (!a || a.camino.metros <= a.rango + 0.05) return [];
    // Para `recogerSombras`: lo tenía, por si es el último.
    const m = nara.mantenidas.find((x) => x.id === KAGEMANE);
    if (m) m.atrapo = true;
    obj.efectos = obj.efectos.filter((e) => !(e.nombre === "Control físico" && e.lanzador === nara.nombre && DE_SOMBRA.has(e.origen ?? "")));
    delete obj.enSombraDe;
    delete obj.rangoDeSombra;
    if (!bajoControl(obj)) obj.atrapado = 0;
    return [`La sombra de ${nara.nombre} suelta a ${obj.nombre}: necesita ${a.camino.metros} m de Rango y tiene ${a.rango}.`];
  });
  return sueltos.length ? [...sueltos, ...recogerSombras(c)] : [];
}

/** Quién sigue unido a una sombra: mientras el Nara mantenga el Kagemane y siga en pie. */
export function unidosPorSombra(c: Combate): { nara: Participante; obj: Participante }[] {
  return c.participantes.flatMap((obj) => {
    const nara = obj.enSombraDe && !obj.escapado ? buscarParticipante(c, obj.enSombraDe) : null;
    return nara && !nara.escapado && !estaInconsciente(nara) && nara.mantenidas.some((m) => m.id === KAGEMANE) ? [{ nara, obj }] : [];
  });
}

/** Kagemane recién lanzado que aún no tiene a nadie (no hace daño, así que no queda en `pendientes`): hacia quién va. */
export function sombraExtendiendose(c: Combate, nara: Participante): { obj: Participante; t: TecnicaLanzada } | null {
  const t = nara.ultima;
  if (!t || !extiendeSombra(t) || nara.escapado || estaInconsciente(nara)) return null;
  if (!nara.mantenidas.some((m) => m.id === t.id && m.desde === c.turno)) return null;
  if (nara.inadvertido?.tecnicas?.includes(t.id) || (c.pendientes ?? []).some((p) => p.tecnica === t)) return null;
  if (c.participantes.some((p) => p.enSombraDe === nara.nombre)) return null;
  const obj = objetivoDe(c, nara, []);
  return obj ? { obj, t } : null;
}

/** Las manos de sombra, que solo aprietan a quien está atrapado: Kage Kubishibari y Kuroi Teashi. */
const MANOS = ["NARA002R", "NARA203E"];
/**
 * El Kagemane se acaba solo cuando se suelta el último atrapado (Ivan, 26-12-2026): deja de cobrar su mantenimiento.
 * Se mira tras cada control y al acabar el turno, antes de cobrar.
 *
 * Decisiones de Claude: el que no ha llegado a atrapar a nadie sigue extendido; no se acaba mientras otra de sus
 * sombras esté por resolver ni con el Kage Nui activo, que usa la misma sombra; con Kageshibari (NARA202E) aguanta
 * el turno más que dice su texto; y con él se van las manos de sombra.
 */
export function recogerSombras(c: Combate): string[] {
  return c.participantes.flatMap((nara) => {
    const m = nara.mantenidas.find((x) => x.id === KAGEMANE);
    if (!m) return [];
    if (c.participantes.some((p) => !p.escapado && (imitaA(p) === nara.nombre || p.enSombraDe === nara.nombre))) {
      m.atrapo = true;
      delete m.suelta;
      return [];
    }
    if (!m.atrapo || nara.mantenidas.some((x) => x.id === "NARA003R")) return [];
    if ((c.pendientes ?? []).some((x) => x.atacante === nara.nombre && !x.pasado && !x.resueltoContra.length && extiendeSombra(x.tecnica))) return [];
    if (nara.especialidades?.includes("NARA202E")) {
      m.suelta ??= c.turno;
      if (m.suelta >= c.turno) return [];
    }
    for (const id of [KAGEMANE, ...MANOS]) desactivarMantenida(nara, id);
    return [`${nara.nombre} ya no tiene a nadie en su sombra: ${m.nombre} se acaba.`];
  });
}
