/**
 * Por dónde avanza la sombra de un Nara (normas 13.13). Ivan, 22-12-2026: «el Nara puede usar
 * cualquier sombra del mapa para alargarse; el Rango que da la técnica es lo que se puede
 * estirar esa sombra fuera de las sombras que ya hay». Dentro de una sombra avanza gratis;
 * entre dos sombras gasta los metros que las separan. El motor busca el camino que menos gasta.
 * Las sombras son las marcadas, las de obstáculos y cuerpos con el sol y las de los hilos.
 */
import type { ArmaClavada, Combate, Participante, TecnicaLanzada } from "./base.js";
import { esHilo, largoDelHilo, partesDeArma } from "./herramientas.js";
import { direccionDeSombra, distanciaEntre, distanciaPlana, enCueva, enPoligono, obstaculoEntre, puntoDeRodeo, rangoDe, sombrasDelSol, type Punto, type SombraSol } from "./posiciones.js";
import { buscarParticipante } from "./preparar.js";

/** Altura de un hilo tendido entre dos puntos y de la mano que sujeta uno (decisión de Claude). */
const ALTURA_HILO = 0.3;
const ALTURA_MANO = 1;
/** Media anchura de la sombra de un hilo (decisión de Claude). */
const ANCHO_HILO = 0.05;
/** Los pies de alguien tocan una sombra a esta distancia (como en `sombraEn`). */
const MARGEN_PIES = 0.5;

export interface SombraHilo extends SombraSol {
  /** Número de la trampa cuyo hilo la echa. */
  trampa?: number;
  /** De quién es el arma clavada, si el hilo es de una. */
  dueño?: string;
  /** El hilo de un rival que el PJ ha descubierto. */
  visto?: boolean;
}

/** Dónde está la otra punta del hilo de un arma clavada: en la mano de su dueño o donde la soltó; null si no lleva hilo o ya no llega. */
export function manoDelHilo(c: Combate, k: ArmaClavada): Punto | null {
  if (k.suelto) return k.suelto;
  const p = buscarParticipante(c, k.de);
  if (!p?.pos || p.vida <= 0 || !partesDeArma(k.nombre).lleva.some(esHilo)) return null;
  return distanciaEntre(p.pos, k) > largoDelHilo(p) + 0.05 ? null : p.pos;
}

/** Las sombras de los hilos con el sol: los tendidos de las trampas y los que unen un arma clavada con la mano de su dueño (Ivan, 22-12-2026). */
export function sombrasDeHilos(c: Combate): SombraHilo[] {
  const d = direccionDeSombra(c);
  if (!d) return [];
  const caida = (p: Punto, alto: number): Punto => ({ x: p.x + d.x * alto, y: p.y + d.y * alto, ...(p.z ? { z: p.z } : {}) });
  const deTrampas = (c.trampas ?? [])
    .filter((t) => t.hilo && !enCueva(c, t.hilo.desde) && !enCueva(c, t.hilo.hasta))
    .map((t) => ({ de: `hilo de ${t.nombre}`, desde: caida(t.hilo!.desde, ALTURA_HILO), hasta: caida(t.hilo!.hasta, ALTURA_HILO), ancho: ANCHO_HILO, trampa: t.id }));
  const deArmas = (c.clavadas ?? []).flatMap((k) => {
    const mano = manoDelHilo(c, k);
    if (!mano || enCueva(c, mano) || enCueva(c, k)) return [];
    return [{ de: `hilo de ${k.nombre} de ${k.de}`, desde: caida(mano, k.suelto ? ALTURA_HILO : ALTURA_MANO), hasta: { x: k.x, y: k.y }, ancho: ANCHO_HILO, dueño: k.de, visto: !!k.hiloVisto }];
  });
  return [...deTrampas, ...deArmas];
}

/** Una sombra, o los pies de alguien: puntos (1, un segmento o un rectángulo) engordados con `radio`. */
interface Forma {
  nombre: string;
  puntos: Punto[];
  radio: number;
  /** Los pies del Nara, los del objetivo o un punto del suelo. */
  pies?: true;
  /** Ni del propio Nara ni del objetivo: la que hace falta para el Kōrin. */
  externa?: true;
}

function formas(c: Combate, nara: Participante, obj?: string): Forma[] {
  const deSol = [...sombrasDelSol(c), ...sombrasDeHilos(c)].map((s): Forma => ({
    nombre: `sombra de ${s.de}`,
    puntos: s.puntos ?? [s.desde, { ...s.hasta, ...(s.desde.z ? { z: s.desde.z } : {}) }],
    radio: s.puntos ? 0 : s.ancho,
    ...("cuerpo" in s && s.cuerpo && (s.cuerpo === nara.nombre || s.cuerpo === obj) ? {} : { externa: true as const }),
  }));
  const marcadas = (c.mapa?.elementos ?? [])
    .filter((e) => e.tipo === "sombra")
    .map((e): Forma => {
      if (e.ancho === undefined && e.largo === undefined) return { nombre: e.nombre, puntos: [{ x: e.x, y: e.y }], radio: e.radio ?? 0.5, externa: true };
      const [w, h] = [(e.ancho ?? 1) / 2, (e.largo ?? 1) / 2];
      return { nombre: e.nombre, puntos: [{ x: e.x - w, y: e.y - h }, { x: e.x + w, y: e.y - h }, { x: e.x + w, y: e.y + h }, { x: e.x - w, y: e.y + h }], radio: 0, externa: true };
    });
  return [...marcadas, ...deSol];
}

const lados = (p: Punto[]): [Punto, Punto][] => (p.length < 3 ? [[p[0]!, p[p.length - 1]!]] : p.map((a, i) => [a, p[(i + 1) % p.length]!]));

const dentro = (p: Punto, f: Forma) => f.puntos.length > 2 && enPoligono(p, f.puntos);

function enSegmento(p: Punto, a: Punto, b: Punto): Punto {
  const v = { x: b.x - a.x, y: b.y - a.y };
  const l = v.x * v.x + v.y * v.y;
  const k = l ? Math.max(0, Math.min(1, ((p.x - a.x) * v.x + (p.y - a.y) * v.y) / l)) : 0;
  return { x: a.x + v.x * k, y: a.y + v.y * k };
}

function seCortan([a, b]: [Punto, Punto], [p, q]: [Punto, Punto]): boolean {
  const giro = (o: Punto, u: Punto, v: Punto) => (u.x - o.x) * (v.y - o.y) - (u.y - o.y) * (v.x - o.x);
  return giro(a, b, p) * giro(a, b, q) < 0 && giro(p, q, a) * giro(p, q, b) < 0;
}

/** De una sombra a otra: por dónde sale, por dónde entra y los metros que las separan. */
function entre(f: Forma, g: Forma): { a: Punto; b: Punto; metros: number } {
  const zf = f.puntos[0]!.z ?? 0;
  const zg = g.puntos[0]!.z ?? 0;
  const alto = (p: Punto, z: number): Punto => ({ x: p.x, y: p.y, ...(z ? { z } : {}) });
  let a = f.puntos[0]!;
  let b = g.puntos[0]!;
  let d = dentro(a, g) || dentro(b, f) ? 0 : Infinity;
  for (const l of lados(f.puntos)) {
    for (const m of lados(g.puntos)) {
      if (d === 0) break;
      if (seCortan(l, m)) {
        d = 0;
        break;
      }
      for (const [p, q] of [[l[0], enSegmento(l[0], ...m)], [l[1], enSegmento(l[1], ...m)], [enSegmento(m[0], ...l), m[0]], [enSegmento(m[1], ...l), m[1]]] as [Punto, Punto][]) {
        const x = distanciaPlana(p, q);
        if (x < d) [a, b, d] = [p, q, x];
      }
    }
  }
  const hueco = d - f.radio - g.radio;
  const pisa = (f.pies || g.pies) && !(f.pies && g.pies) ? MARGEN_PIES : 0;
  if (hueco <= pisa) return { a: alto(a, zf), b: alto(a, zg), metros: Math.abs(zf - zg) };
  const v = { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
  const sale = alto({ x: a.x + v.x * f.radio, y: a.y + v.y * f.radio }, zf);
  const entra = alto({ x: b.x - v.x * g.radio, y: b.y - v.y * g.radio }, zg);
  return { a: sale, b: entra, metros: distanciaEntre(sale, entra) };
}

export interface CaminoDeSombra {
  /** Metros que se estira fuera de las sombras: lo que gasta de Rango. */
  metros: number;
  /** Los tramos fuera de las sombras, en orden (con el punto por donde rodea un obstáculo). */
  tramos: Punto[][];
  /** Sombras por las que pasa, sin la suya ni la del objetivo. */
  por: string[];
  /** Obstáculos sin sombra que rodea. */
  rodea: string[];
  /** Lo que ha gastado al tocar la primera de esas sombras. */
  hastaLaPrimera: number;
}

/**
 * El camino que menos Rango gasta desde el Nara hasta la sombra de `obj` (o sus pies, si no
 * tiene) o hasta un punto. Con `porSombra`, el mejor de los que pasan por alguna sombra
 * externa; null si no hay ninguna.
 */
export function caminoDeSombra(c: Combate, nara: Participante, obj: Participante | Punto, porSombra = false): CaminoDeSombra | null {
  const nombre = "nombre" in obj ? obj.nombre : undefined;
  const destino = "nombre" in obj ? obj.pos : obj;
  if (!nara.pos || !destino) return null;
  const todas = formas(c, nara, nombre);
  const suya = nombre === undefined ? undefined : todas.find((f) => !f.externa && f.nombre === `sombra de ${nombre}`);
  const fin: Forma = suya ?? { nombre: "", puntos: [destino], radio: 0, pies: true };
  const nodos: Forma[] = [{ nombre: "", puntos: [nara.pos], radio: 0, pies: true }, fin, ...todas.filter((f) => f !== suya)];
  // Dijkstra. Con `porSombra` cada nodo va dos veces: sin haber pasado por una sombra externa (0) y después (1).
  const n = nodos.length;
  const gasto = new Array<number>(n * 2).fill(Infinity);
  const viene: ({ de: number; tramo: Punto[]; rodea?: string } | undefined)[] = [];
  const hecho = new Set<number>();
  const meta = porSombra ? n + 1 : 1;
  gasto[0] = 0;
  for (;;) {
    let u = -1;
    for (let i = 0; i < n * 2; i++) if (!hecho.has(i) && gasto[i]! < Infinity && (u < 0 || gasto[i]! < gasto[u]!)) u = i;
    if (u < 0) return null;
    if (u === meta) break;
    hecho.add(u);
    for (let j = 1; j < n; j++) {
      if (j === u % n) continue;
      const v = porSombra && (u >= n || nodos[j]!.externa) ? j + n : j;
      if (hecho.has(v)) continue;
      const e = entre(nodos[u % n]!, nodos[j]!);
      const tope = Math.min(gasto[v]!, gasto[meta]!);
      if (gasto[u]! + e.metros >= tope) continue;
      // Un obstáculo sin sombra se rodea por su lado más corto, y esos metros cuentan.
      const o = e.metros < 0.5 ? null : obstaculoEntre(c, e.a, e.b);
      const w = o ? puntoDeRodeo(c, e.a, e.b, o) : null;
      const total = gasto[u]! + (w ? Math.max(e.metros, distanciaEntre(e.a, w) + distanciaEntre(w, e.b)) : e.metros);
      if (total >= tope) continue;
      gasto[v] = total;
      viene[v] = { de: u, tramo: e.metros > 0.05 ? (w ? [e.a, w, e.b] : [e.a, e.b]) : [], ...(w ? { rodea: o!.nombre } : {}) };
    }
  }
  const pasos: number[] = [];
  for (let v = meta; v !== 0; v = viene[v]!.de) pasos.unshift(v);
  const externas = pasos.filter((v) => nodos[v % n]!.externa);
  return {
    metros: Math.round(gasto[meta]! * 10) / 10,
    tramos: pasos.map((v) => viene[v]!.tramo).filter((t) => t.length),
    por: externas.map((v) => nodos[v % n]!.nombre),
    rodea: pasos.flatMap((v) => viene[v]!.rodea ?? []),
    hastaLaPrimera: externas.length ? gasto[externas[0]!]! : Infinity,
  };
}

/**
 * Hasta dónde se estira la técnica y por dónde. El Kōrin (NARA001R) de este turno suma su Rango
 * si la sombra empieza en una sombra externa o llega a tocar una con el suyo. `unido`: el Rango y el
 * Kōrin con los que ya tiene atrapado a `obj` (sombras.ts).
 */
export function alcanceDeSombra(c: Combate, nara: Participante, obj: Participante | Punto, t: TecnicaLanzada | null, unido?: { rango: number; korin: number }): { rango: number; camino: CaminoDeSombra; korin: number } | null {
  const camino = caminoDeSombra(c, nara, obj);
  if (!camino) return null;
  const rango = unido?.rango ?? (t ? rangoDe(t) : 0);
  const extra = Math.max(unido?.korin ?? 0, t?.id !== "NARA001R" && nara.korin?.turno === c.turno ? nara.korin.rango : 0);
  if (extra && (camino.metros > rango || !rango)) {
    const con = camino.por.length ? camino : caminoDeSombra(c, nara, obj, true);
    if (con && con.hastaLaPrimera <= rango + 0.05 && con.metros <= rango + extra) return { rango: rango + extra, camino: con, korin: extra };
    if (camino.hastaLaPrimera <= rango + 0.05) return { rango: rango + extra, camino, korin: extra };
  }
  return { rango, camino, korin: 0 };
}
