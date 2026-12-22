/**
 * La sombra Nara extendida en el mapa (Ivan, 22-12-2026: «el Kagemane se extiende como un
 * rectángulo», y por las sombras va con ellas): una franja desde el Nara hasta la sombra del
 * objetivo, como mucho hasta su Rango, en los tramos sin sombra. Si rodea un obstáculo (posiciones.ts), se dobla por el mismo lado. Solo es dibujo:
 * la sombra sigue atrapando a un único objetivo.
 */
import { estaInconsciente, objetivoDe } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { distanciaEntre, enSombraDelTerreno, extremoDeSombra, obstaculoEntre, puntoDeRodeo, rangoDe, rangoKorin, type Punto } from "./posiciones.js";
import { buscarParticipante } from "./preparar.js";

/** Metros de ancho de la sombra extendida: el de un cuerpo (decisión de Claude; las normas no lo dicen). */
export const ANCHO_SOMBRA = 1;

const KAGEMANE = "NARA101B";
/** Las que extienden la sombra: Kagemane, Kuro Kagemane y Kage Nui. */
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

/** Los tramos del camino que van fuera de las sombras del terreno (cada 0,25 m; las esquinas se conservan). */
function tramosFuera(c: Combate, camino: Punto[]): Punto[][] {
  const tramos: Punto[][] = [];
  let tramo: Punto[] = [];
  const cerrar = () => {
    if (tramo.length > 1 && tramo.some((p) => distanciaEntre(p, tramo[0]!) >= 0.5)) tramos.push(tramo);
    tramo = [];
  };
  for (let i = 1; i < camino.length; i++) {
    const a = camino[i - 1]!;
    const b = camino[i]!;
    const d = distanciaEntre(a, b);
    if (d < 0.05) continue;
    const n = Math.ceil(d / 0.25);
    let fin: Punto | null = null;
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const p = { x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n };
      if (enSombraDelTerreno(c, p)) {
        if (fin) tramo.push(fin);
        fin = null;
        cerrar();
      } else if (!tramo.length) tramo.push(p);
      else fin = p;
    }
    if (fin) tramo.push(fin);
  }
  cerrar();
  return tramos;
}

/**
 * La sombra de un Nara hasta un objetivo: por las sombras del terreno va con ellas (ya se ven en
 * el mapa) y fuera de ellas se extiende como un rectángulo (Ivan, 22-12-2026). Una franja por tramo.
 */
export function franjasDeSombra(c: Combate, nara: Participante, obj: Participante, t?: TecnicaLanzada): Punto[][] {
  if (!nara.pos || !obj.pos) return [];
  const fin = extremoDeSombra(c, nara.pos, obj);
  const o = obstaculoEntre(c, nara.pos, obj.pos);
  const via = o ? puntoDeRodeo(c, nara.pos, obj.pos, o) : null;
  const camino = via ? [nara.pos, via, fin] : [nara.pos, fin];
  const rango = t ? rangoDe(t) : 0;
  const hasta = rango > 0 ? recortar(camino, rango + (rangoKorin(c, nara, t!)?.valor ?? 0)) : camino;
  return tramosFuera(c, hasta).map((x) => contorno(x, ANCHO_SOMBRA));
}

/** Tras la comparativa de un Kagemane: el objetivo queda unido a la sombra o se suelta. */
export function unirSombra(nara: Participante, obj: Participante, gana: boolean): void {
  if (gana && nara.ultima && extiendeSombra(nara.ultima)) obj.enSombraDe = nara.nombre;
  else if (!gana && obj.enSombraDe === nara.nombre) delete obj.enSombraDe;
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
