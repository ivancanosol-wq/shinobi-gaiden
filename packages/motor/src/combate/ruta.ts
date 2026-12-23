/**
 * Combate: por dónde se va de un punto a otro (Ivan, 22-12-2026).
 *
 * «Los ninjas caminan por muros y paredes: si quieren atravesar, que hagan esos metros hacia
 * arriba o rodeen; también se pueden subir a una roca o un árbol, a todo, y quedarse encima.»
 *
 * - Un obstáculo no se atraviesa. La ruta es la más corta entre trepar por encima (los metros
 *   de subida y de bajada cuentan como los del suelo) y rodearlo.
 * - Quien acaba dentro de la planta de un obstáculo está encima de él. Si no le llega el
 *   movimiento, se queda agarrado a la pared a la altura a la que llegó y sigue otro turno.
 * - Un hueco que cabe en su salto (Velocidad/4 metros, normas 6.2) se salta sin bajar.
 * - Una montaña o una colina de jutsu no se cruza por encima: hay que rodearla (Ivan, 23-12-2026).
 *   Sí se puede ir hasta arriba, o bajar si ya se está en ella.
 * - Volando se va en línea recta.
 * Es geometría pura, sin el combate: la usa también la app para dibujar la ruta antes de moverse.
 */

/** «z»: metros sobre el suelo (encima de algo o agarrado a su pared). Sin ella, en el suelo. */
export interface Punto {
  x: number;
  y: number;
  z?: number;
}
/** Lo que hace falta de un elemento del mapa para calcular la ruta. */
export interface ElementoRuta {
  nombre: string;
  tipo: string;
  x: number;
  y: number;
  radio?: number;
  ancho?: number;
  largo?: number;
  altura?: number;
  /** De qué está hecho lo que pone un jutsu. */
  aspecto?: string;
}
export interface Ruta {
  /** Todos los metros que se recorren, también los de subir y bajar. */
  metros: number;
  /** Los vértices, con su altura; el primero es la salida. */
  puntos: Required<Punto>[];
}

/** Altura de un obstáculo si el narrador no la dijo (decisión mía). */
export const ALTURA_OBSTACULO = 3;
export const alturaDe = (e: ElementoRuta) => e.altura ?? ALTURA_OBSTACULO;

/** Agarrado a una pared, el cuerpo queda a esta distancia de ella. */
const PEGADO = 0.15;
/** Hasta esta distancia de la planta se considera pegado. */
const CERCA = 0.3;
const HOLGURA = 0.2;
/** Metros de más por cruzar una montaña: siempre sale mejor rodearla. */
const CRUZAR_MONTAÑA = 10000;
const LADOS = 8;
/** Tope de esquinas que se miran al buscar un rodeo. */
const MAX_ESQUINAS = 160;

const redondo = (n: number) => Math.round(n * 10) / 10;
const plana = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y);
const conZ = (p: Punto): Required<Punto> => ({ x: p.x, y: p.y, z: p.z ?? 0 });
const esRect = (e: ElementoRuta) => e.ancho !== undefined || e.largo !== undefined;
const medios = (e: ElementoRuta) => ({ mx: (e.ancho ?? 1) / 2, my: (e.largo ?? 1) / 2 });

/** Metros de un punto a la planta de un elemento: negativos si está dentro. */
export function aPlanta(p: Punto, e: ElementoRuta): number {
  if (!esRect(e)) return plana(p, e) - (e.radio ?? 0.5);
  const { mx, my } = medios(e);
  const dx = Math.abs(p.x - e.x) - mx;
  const dy = Math.abs(p.y - e.y) - my;
  return dx > 0 || dy > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) : Math.max(dx, dy);
}

const obstaculos = (elementos: ElementoRuta[]) => elementos.filter((e) => e.tipo === "obstaculo");

/** Dentro de una cúpula de jutsu: como en una cueva pequeña (Ivan, 23-12-2026). `base`: metros sobre el suelo a los que se levantó. */
export const enCupula = (e: ElementoRuta & { base?: number }, p: Punto): boolean =>
  e.tipo === "cupula" && plana(p, e) < (e.radio ?? 0) && (p.z ?? 0) >= (e.base ?? 0) - 0.06 && (p.z ?? 0) < (e.base ?? 0) + alturaDe(e) - 0.06;

/**
 * Cómo ve las cúpulas quien se mueve: desde fuera son un obstáculo más (se trepan o se rodean);
 * desde dentro, o si es suya, no hay nada que trepar.
 */
export const conCupulas = <T extends ElementoRuta & { base?: number }>(elementos: T[], desde: Punto | undefined, suya: (e: T) => boolean): T[] =>
  elementos.flatMap((e) => (e.tipo !== "cupula" ? [e] : suya(e) || (desde && enCupula(e, desde)) ? [] : [{ ...e, tipo: "obstaculo", altura: (e.base ?? 0) + alturaDe(e) }]));

/** El más alto de los obstáculos cuya planta tiene ese punto. */
function bajo(elementos: ElementoRuta[], p: Punto): ElementoRuta | null {
  let alto: ElementoRuta | null = null;
  for (const e of obstaculos(elementos)) if (aPlanta(p, e) <= 0 && (!alto || alturaDe(e) > alturaDe(alto))) alto = e;
  return alto;
}

/** Ese punto, encima de lo que haya ahí (o en el suelo). */
export function encimaDe(elementos: ElementoRuta[], p: Punto): Punto {
  const e = bajo(elementos, p);
  return e ? { x: p.x, y: p.y, z: alturaDe(e) } : { x: p.x, y: p.y };
}

/** En qué se apoya alguien que no está en el suelo: encima de algo o agarrado a su pared. */
export function apoyoDe(elementos: ElementoRuta[], p: Punto): { elemento: ElementoRuta; encima: boolean } | null {
  const z = p.z ?? 0;
  if (z <= 0) return null;
  const e = bajo(elementos, p);
  if (e && Math.abs(alturaDe(e) - z) < 0.06) return { elemento: e, encima: true };
  const pared = obstaculos(elementos).find((x) => aPlanta(p, x) <= CERCA && alturaDe(x) > z);
  return pared ? { elemento: pared, encima: false } : null;
}

/** Mueve el punto hasta quedar a «d» metros del borde de la planta (d negativo, por dentro). */
function alBorde(p: Punto, e: ElementoRuta, d: number): Punto {
  if (!esRect(e)) {
    const r = Math.max(0, (e.radio ?? 0.5) + d);
    const l = plana(p, e);
    const u = l > 0.001 ? { x: (p.x - e.x) / l, y: (p.y - e.y) / l } : { x: 0, y: -1 };
    return { x: e.x + u.x * r, y: e.y + u.y * r };
  }
  const { mx, my } = medios(e);
  if (d < 0) {
    const lx = Math.max(0, mx + d);
    const ly = Math.max(0, my + d);
    return { x: e.x + Math.max(-lx, Math.min(lx, p.x - e.x)), y: e.y + Math.max(-ly, Math.min(ly, p.y - e.y)) };
  }
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  // Por el lado que tiene más cerca.
  return Math.abs(dx) - mx > Math.abs(dy) - my ? { x: e.x + Math.sign(dx || 1) * (mx + d), y: p.y } : { x: p.x, y: e.y + Math.sign(dy || 1) * (my + d) };
}

/**
 * Deja un punto de una ruta en un sitio donde se puede estar: encima, agarrado a la pared (por
 * fuera de la planta) o en el suelo. Redondea a 0,1 m, como todas las posiciones.
 */
export function asentar(elementos: ElementoRuta[], punto: Punto): Punto {
  let p: Punto = punto;
  const z = punto.z ?? 0;
  const final = (q: Punto, alto: number): Punto => ({ x: redondo(q.x), y: redondo(q.y), ...(alto > 0.05 ? { z: redondo(alto) } : {}) });
  for (let i = 0; i < 4; i++) {
    const e = bajo(elementos, p);
    if (!e) break;
    if (z >= alturaDe(e) - 0.06) return final(aPlanta(p, e) > -0.1 ? alBorde(p, e, -0.1) : p, alturaDe(e));
    p = alBorde(p, e, PEGADO);
  }
  const cerca = obstaculos(elementos).filter((e) => aPlanta(p, e) <= CERCA && alturaDe(e) >= z - 0.06);
  const borde = cerca.find((e) => z > 0 && Math.abs(alturaDe(e) - z) < 0.06);
  if (borde) return final(alBorde(p, borde, -0.1), alturaDe(borde));
  return final(p, cerca.length ? z : 0);
}

/** Tramo del segmento a-b (de 0 a 1) que pasa por la planta. */
function corte(a: Punto, b: Punto, e: ElementoRuta): [number, number] | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = 0;
  let t1 = 1;
  if (!esRect(e)) {
    const fx = a.x - e.x;
    const fy = a.y - e.y;
    const r = e.radio ?? 0.5;
    const A = dx * dx + dy * dy;
    const B = fx * dx + fy * dy;
    const D = B * B - A * (fx * fx + fy * fy - r * r);
    if (A < 1e-9 || D <= 0) return null;
    t0 = Math.max(0, (-B - Math.sqrt(D)) / A);
    t1 = Math.min(1, (-B + Math.sqrt(D)) / A);
  } else {
    const { mx, my } = medios(e);
    for (const [o, d, m] of [[a.x - e.x, dx, mx], [a.y - e.y, dy, my]] as const) {
      if (Math.abs(d) < 1e-9) {
        if (Math.abs(o) >= m) return null;
        continue;
      }
      const u = (-m - o) / d;
      const v = (m - o) / d;
      t0 = Math.max(t0, Math.min(u, v));
      t1 = Math.min(t1, Math.max(u, v));
    }
  }
  return (t1 - t0) * Math.hypot(dx, dy) > 0.01 ? [t0, t1] : null;
}

/** En línea recta, subiendo y bajando por lo que haya en medio. */
function recta(solidos: ElementoRuta[], a: Punto, b: Punto, salto: number): Ruta {
  const A = conZ(a);
  const B = conZ(b);
  const L = plana(A, B);
  const cortes = solidos.flatMap((e) => {
    const t = corte(A, B, e);
    return t ? [{ t, h: alturaDe(e) }] : [];
  });
  const marcas = [...new Set([0, 1, ...cortes.flatMap((x) => x.t)])].sort((x, y) => x - y);
  const pasos: { de: number; a: number; h: number }[] = [];
  for (let i = 1; i < marcas.length; i++) {
    const de = marcas[i - 1]!;
    const hasta = marcas[i]!;
    const medio = (de + hasta) / 2;
    const h = Math.max(0, ...cortes.filter((x) => x.t[0] <= medio && medio <= x.t[1]).map((x) => x.h));
    const antes = pasos[pasos.length - 1];
    if (antes && antes.h === h) antes.a = hasta;
    else pasos.push({ de, a: hasta, h });
  }
  // Huecos que se cruzan sin bajar: el que lo separa de la pared, o el que cabe en su salto.
  pasos.forEach((p, i) => {
    const antes = i ? pasos[i - 1]!.h : A.z;
    const luego = i < pasos.length - 1 ? pasos[i + 1]!.h : B.z;
    const extremo = i === 0 || i === pasos.length - 1;
    if ((p.a - p.de) * L <= (extremo ? CERCA + 0.1 : Math.max(CERCA, salto))) p.h = Math.max(p.h, Math.min(antes, luego));
  });
  const puntos = [A];
  let metros = L + (solidos.some((e) => e.aspecto === "montaña" && corte(A, B, e) && aPlanta(A, e) > 0 && aPlanta(B, e) > 0) ? CRUZAR_MONTAÑA : 0);
  const subir = (x: number, y: number, z: number) => {
    const u = puntos[puntos.length - 1]!;
    if (plana(u, { x, y }) > 1e-6) puntos.push({ x, y, z: u.z });
    if (z !== u.z) {
      metros += Math.abs(z - u.z);
      puntos.push({ x, y, z });
    }
  };
  const en = (t: number) => [A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t] as const;
  for (const p of pasos) subir(...en(p.de), p.h);
  subir(B.x, B.y, B.z);
  return { metros, puntos };
}

/** Puntos por los que se rodea un obstáculo, pegado a él. */
function esquinas(e: ElementoRuta): Punto[] {
  if (esRect(e)) {
    const { mx, my } = medios(e);
    return [-1, 1].flatMap((i) => [-1, 1].map((j) => ({ x: e.x + i * (mx + HOLGURA), y: e.y + j * (my + HOLGURA) })));
  }
  const r = ((e.radio ?? 0.5) + HOLGURA) / Math.cos(Math.PI / LADOS);
  return Array.from({ length: LADOS }, (_, i) => ({ x: e.x + r * Math.cos((2 * Math.PI * i) / LADOS), y: e.y + r * Math.sin((2 * Math.PI * i) / LADOS) }));
}

/** Árboles y rocas: un Gigante los destruye al pasar (Ivan, 23-12-2026). Una pared de roca de más de 10 m, no. */
export const derribable = (e: { nombre: string; tipo: string; ancho?: number; largo?: number }): boolean =>
  e.tipo === "obstaculo" &&
  /^(arbol|arboles|tronco|pino|cerezo|palmera|roble|sauce|bambu|abeto|cipres|roca|rocas|penasco|pedrusco)\b/.test(e.nombre.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()) &&
  Math.max(e.ancho ?? 0, e.largo ?? 0) <= 10;

/** La ruta pasa por encima de su planta (o a menos de medio metro). */
export function tocaRuta(e: ElementoRuta, puntos: Punto[]): boolean {
  return puntos.some((b, i) => {
    const a = puntos[i - 1] ?? b;
    const n = Math.max(1, Math.ceil(plana(a, b) / 0.25));
    return Array.from({ length: n + 1 }, (_, k) => k / n).some((k) => aPlanta({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }, e) <= 0.5);
  });
}

/**
 * La ruta más corta entre dos puntos, por encima de los obstáculos o rodeándolos.
 * salto: metros de hueco que cruza sin bajar (Velocidad/4). vuela: en línea recta.
 */
export function rutaEntre(elementos: ElementoRuta[], desde: Punto, hasta: Punto, opciones: { salto?: number; vuela?: boolean } = {}): Ruta {
  if (opciones.vuela) {
    const puntos = [conZ(desde), conZ(hasta)];
    return { metros: Math.hypot(plana(desde, hasta), puntos[0]!.z - puntos[1]!.z), puntos };
  }
  const salto = opciones.salto ?? 0;
  // Si está dentro de algo (una casa, narrado), sale sin trepar por ello.
  const z = desde.z ?? 0;
  const solidos = obstaculos(elementos).filter((e) => !(aPlanta(desde, e) <= 0 && z < alturaDe(e) - 0.06));
  const directa = recta(solidos, desde, hasta, salto);
  const minimo = plana(desde, hasta) + Math.abs(z - (hasta.z ?? 0));
  if (directa.metros <= minimo + 0.01) return directa;

  // Rodeos: Dijkstra por las esquinas que podrían mejorar la línea recta.
  const nodos = solidos
    .flatMap(esquinas)
    .map((p) => ({ p, d: plana(desde, p) + plana(p, hasta) }))
    .filter((n) => n.d < directa.metros && !solidos.some((e) => aPlanta(n.p, e) <= 0))
    .sort((a, b) => a.d - b.d)
    .slice(0, MAX_ESQUINAS)
    .map((n) => n.p);
  const todos: Punto[] = [desde, ...nodos, hasta];
  const fin = todos.length - 1;
  const coste = todos.map(() => Infinity);
  const previo = todos.map(() => -1);
  const hecho = todos.map(() => false);
  coste[0] = 0;
  for (;;) {
    let i = -1;
    for (let k = 0; k <= fin; k++) if (!hecho[k] && coste[k]! < Infinity && (i < 0 || coste[k]! < coste[i]!)) i = k;
    if (i < 0 || i === fin) break;
    hecho[i] = true;
    for (let k = 1; k <= fin; k++) {
      if (hecho[k] || coste[i]! + plana(todos[i]!, todos[k]!) >= Math.min(coste[k]!, directa.metros)) continue;
      const m = coste[i]! + recta(solidos, todos[i]!, todos[k]!, salto).metros;
      if (m < coste[k]!) {
        coste[k] = m;
        previo[k] = i;
      }
    }
  }
  if (coste[fin]! >= directa.metros - 0.01) return directa;
  const camino = [fin];
  while (previo[camino[0]!]! >= 0) camino.unshift(previo[camino[0]!]!);
  const puntos = [conZ(desde)];
  for (let i = 1; i < camino.length; i++) puntos.push(...recta(solidos, todos[camino[i - 1]!]!, todos[camino[i]!]!, salto).puntos.slice(1));
  return { metros: coste[fin]!, puntos };
}

/** La ruta hasta que se acaban los metros. */
export function recortarRuta(ruta: Ruta, metros: number): Ruta {
  if (metros >= ruta.metros) return ruta;
  const puntos = [ruta.puntos[0]!];
  let queda = Math.max(0, metros);
  for (let i = 1; i < ruta.puntos.length; i++) {
    const a = ruta.puntos[i - 1]!;
    const b = ruta.puntos[i]!;
    const l = Math.hypot(plana(a, b), a.z - b.z);
    if (l < queda) {
      puntos.push(b);
      queda -= l;
      continue;
    }
    const k = l ? queda / l : 0;
    puntos.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });
    break;
  }
  return { metros: Math.max(0, metros), puntos };
}

/** Dónde queda quien hace esa ruta. */
export const finalDeRuta = (elementos: ElementoRuta[], ruta: Ruta): Punto => asentar(elementos, ruta.puntos[ruta.puntos.length - 1]!);

/** Metros que sube y que baja. */
export function desnivel(ruta: Ruta): { sube: number; baja: number } {
  let sube = 0;
  let baja = 0;
  ruta.puntos.forEach((p, i) => {
    const d = i ? p.z - ruta.puntos[i - 1]!.z : 0;
    if (d > 0) sube += d;
    else baja -= d;
  });
  return { sube: redondo(sube), baja: redondo(baja) };
}
