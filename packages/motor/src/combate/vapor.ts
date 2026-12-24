/**
 * Combate: el agua y el fuego, y la niebla que levantan dos elementos al tocarse (Ivan, 24-12-2026).
 *
 * - Hielo y lava (lava.ts): niebla densa, como la de los jutsus, en 5 m.
 * - Agua y fuego: niebla clara («niebla clara pero solo agua y fuego y natural de Kiri»), también con lo
 *   que ya está en el mapa («también para las cosas del mapa»), en 2,5 m («en un radio la mitad que la lava»).
 * - «El agua apaga el suelo ardiendo donde toque»: un Suiton, un río, un charco, una esfera o un muro de
 *   agua y la gran ola. Lo que no toca sigue ardiendo (`huecos` de cada sitio).
 * - Un Katon y un Suiton que se encuentran siguen siendo un choque (13.7); además levantan la niebla.
 *
 * Decisiones de Claude: la niebla dura 1 turno por turno de contacto, como la del hielo y la lava. También
 * sale si un Katon da en el agua o en un muro de agua, o un Suiton en uno de fuego. Un Suiton moja su Radio
 * (1 m si no tiene) o lo que cubre su cono o su franja. La niebla tiene la forma
 * de lo que se toca («solo en la zona donde interactúan») y llega esos metros más allá; si es un punto, un círculo. La lava no cuenta como fuego, ni la lluvia o el suelo mojado como agua.
 */
import { centroDelArea, dibujoDe, radioDeArea } from "./ataque.js";
import type { Combate, Hueco, Pendiente, SitioEnLlamas, TecnicaLanzada } from "./base.js";
import { aguasDelCampo, cercaDe, contactosCon, dentroDelContorno, inundado } from "./electricidad.js";
import { cambiaLaLuz } from "./medidores.js";
import { dentroDe, distanciaPlana, dondeEsta, enAgua, enCueva, type ElementoMapa, type Punto } from "./posiciones.js";
import { buscarParticipante, normal, valorDe } from "./preparar.js";
import { elementoLanzada } from "./resistencias.js";

/** La del hielo y la lava. */
export const RADIO_VAPOR = 5;
/** La del agua y el fuego. */
export const RADIO_VAPOR_CLARO = RADIO_VAPOR / 2;
const redondo = (n: number) => Math.round(n * 10) / 10 + 0;

/** Se han tocado este turno: la niebla sale al cerrarlo. */
export function apuntarVapor(c: Combate, donde: Punto | Punto[], de: string, clara = false): void {
  const zona = Array.isArray(donde) ? envolver(donde) : [donde];
  if (!zona.length) return;
  const medio = mediaDe(zona);
  c.vapor = [...(c.vapor ?? []), { x: redondo(medio.x), y: redondo(medio.y), de, ...(zona.length > 1 ? { zona: zona.map((p) => ({ x: redondo(p.x), y: redondo(p.y) })) } : {}), ...(clara ? { clara: true as const } : {}) }];
}

/** El centro de la caja que ocupan. */
export function mediaDe(g: Punto[]): Punto {
  const [xs, ys] = [g.map((p) => p.x), g.map((p) => p.y)];
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
}
/** El contorno convexo de unos puntos. */
export function envolver(puntos: Punto[]): Punto[] {
  const p = [...puntos].sort((a, b) => a.x - b.x || a.y - b.y).filter((q, i, l) => !i || q.x !== l[i - 1]!.x || q.y !== l[i - 1]!.y);
  if (p.length < 3) return p;
  const lado = (van: Punto[]) => {
    const r: Punto[] = [];
    for (const q of van) {
      for (let a = r.at(-2), b = r.at(-1); a && b && (b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x) <= 1e-9; a = r.at(-2), b = r.at(-1)) r.pop();
      r.push(q);
    }
    return r.slice(0, -1);
  };
  return [...lado(p), ...lado([...p].reverse())];
}
/** Ese contorno, esos metros más allá por todos los lados. */
export const crecer = (zona: Punto[], m: number): Punto[] =>
  envolver(zona.flatMap((p) => Array.from({ length: 24 }, (_, i) => ({ x: redondo(p.x + m * Math.cos((i * Math.PI) / 12)), y: redondo(p.y + m * Math.sin((i * Math.PI) / 12)) }))));

/** Donde se tocan un hielo y una lava, o cualquier otra pareja del mapa. */
export function solape(a: ElementoMapa, b: ElementoMapa): Punto[] {
  const caja = (e: ElementoMapa, k: "x" | "y") => ((k === "x" ? e.ancho : e.largo) ?? (e.radio !== undefined ? 2 * e.radio : 1)) / 2;
  const [x0, x1] = [Math.max(a.x - caja(a, "x"), b.x - caja(b, "x")), Math.min(a.x + caja(a, "x"), b.x + caja(b, "x"))];
  const [y0, y1] = [Math.max(a.y - caja(a, "y"), b.y - caja(b, "y")), Math.min(a.y + caja(a, "y"), b.y + caja(b, "y"))];
  const dentro = x0 > x1 || y0 > y1 ? [] : repartidos(x0, x1, y0, y1).filter((p) => dentroDe(p, a) && dentroDe(p, b));
  return dentro.length ? dentro : [cercaDe(a, b)]; // solo se rozan
}
/** El primer punto de un muro por el que pasa un golpe. */
export function dondeDa(e: ElementoMapa, desde: Punto | undefined, hacia: Punto | undefined): Punto {
  if (!desde) return e;
  if (hacia) for (let i = 0; i <= 200; i++) {
    const p = { x: desde.x + ((hacia.x - desde.x) * i) / 200, y: desde.y + ((hacia.y - desde.y) * i) / 200 };
    if (dentroDe(p, e)) return p;
  }
  return cercaDe(e, desde);
}

const deElemento = (t: TecnicaLanzada, elemento: string) => elementoLanzada(t).includes(elemento) && !/genjutsu/.test(normal(t.naturaleza));
export const esDeFuego = (t: TecnicaLanzada): boolean => deElemento(t, "katon");
export const esDeAgua = (t: TecnicaLanzada): boolean => deElemento(t, "suiton");

// ---- El suelo ardiendo ----

export const enHueco = (p: Punto, h: Hueco): boolean => (h.puntos ? dentroDelContorno(p, h.puntos) : dentroDe(p, h as ElementoMapa));
/** Ese punto del suelo sigue ardiendo. */
export const arde = (s: SitioEnLlamas, p: Punto): boolean => distanciaPlana(s, p) <= s.radio + 0.05 && !s.huecos?.some((h) => enHueco(p, h));
const llamasDe = (c: Combate) => (c.zonas ?? []).filter((z) => !z.lava).flatMap((z) => z.sitios ?? []);
export const enFuego = (c: Combate, p: Punto): boolean => !(p.z ?? 0) && llamasDe(c).some((s) => arde(s, p));

/** Puntos repartidos por la caja que comparten las llamas y el agua. */
function rejilla(s: SitioEnLlamas, h: Hueco): Punto[] {
  const xs = h.puntos?.map((p) => p.x) ?? [h.x - (h.ancho ?? 2 * (h.radio ?? 0.5)) / 2, h.x + (h.ancho ?? 2 * (h.radio ?? 0.5)) / 2];
  const ys = h.puntos?.map((p) => p.y) ?? [h.y - (h.largo ?? 2 * (h.radio ?? 0.5)) / 2, h.y + (h.largo ?? 2 * (h.radio ?? 0.5)) / 2];
  const [x0, x1] = [Math.max(s.x - s.radio, Math.min(...xs)), Math.min(s.x + s.radio, Math.max(...xs))];
  const [y0, y1] = [Math.max(s.y - s.radio, Math.min(...ys)), Math.min(s.y + s.radio, Math.max(...ys))];
  if (x0 > x1 || y0 > y1) return [];
  return repartidos(x0, x1, y0, y1);
}
export function repartidos(x0: number, x1: number, y0: number, y1: number): Punto[] {
  const N = 24;
  return Array.from({ length: (N + 1) ** 2 }, (_, i) => ({ x: x0 + ((x1 - x0) * (i % (N + 1))) / N, y: y0 + ((y1 - y0) * Math.floor(i / (N + 1))) / N }));
}

/** El agua cae ahí: lo que toca deja de arder y levanta niebla clara. */
export function apagarSuelo(c: Combate, h: Hueco, de: string): boolean {
  let toca = false;
  const { x, y, radio, ancho, largo, puntos } = h;
  const hueco: Hueco = { x: redondo(x), y: redondo(y), ...(puntos ? { puntos } : ancho !== undefined || largo !== undefined ? { ancho: ancho ?? 1, largo: largo ?? 1 } : { radio: radio ?? 0.5 }) };
  for (const z of c.zonas ?? []) {
    if (z.lava || !z.sitios?.length) continue;
    z.sitios = z.sitios.flatMap((s) => {
      const moja = rejilla(s, hueco).filter((p) => arde(s, p) && enHueco(p, hueco));
      if (!moja.length) return [s];
      toca = true;
      apuntarVapor(c, moja, de, true);
      const queda: SitioEnLlamas = { ...s, huecos: [...(s.huecos ?? []), hueco] };
      return rejilla(s, s).some((p) => arde(queda, p)) ? [queda] : [];
    });
    if (!z.sitios.length) z.turnos = 0;
  }
  if (!toca) return false;
  c.zonas = c.zonas!.filter((z) => z.turnos > 0);
  cambiaLaLuz(c);
  return true;
}

const APAGA = "El agua apaga el suelo que ardía donde lo toca.";

const aguasDe = (c: Combate): ElementoMapa[] => [...aguasDelCampo(c), ...(c.mapa?.elementos ?? []).filter((e) => e.tipo !== "agua" && e.aspecto === "agua")];

/** El suelo que arde sobre el agua del mapa, al ponerse cualquiera de los dos. */
export function apagarSobreAgua(c: Combate): string | null {
  if (!c.mapa || !llamasDe(c).length) return null;
  let toca = false;
  if (inundado(c)) for (const s of llamasDe(c)) if (!enCueva(c, s)) toca = apagarSuelo(c, { x: s.x, y: s.y, radio: s.radio + 0.1 }, "") || toca;
  for (const a of aguasDe(c)) toca = apagarSuelo(c, a, "") || toca;
  return toca ? APAGA : null;
}

/** Lo que cubre un Suiton (o un Hyōton) donde ha dado; [] si aún no ha caído. De uno sin área, solo lo que ha tocado de lo que se mira (`en`). */
export function huella(c: Combate, x: Pendiente, que: { ya: Punto[] | undefined; en: (p: Punto) => boolean }): Hueco[] {
  const t = x.tecnica;
  const a = buscarParticipante(c, x.atacante);
  if (!a?.pos) return [];
  if (t.ola) {
    const { desde, hacia, ancho, hecho, avance } = t.ola;
    if (!hacia) return [{ x: desde.x, y: desde.y, radio: hecho + avance }];
    const punto = (d: number, m: number) => ({ x: desde.x + hacia.x * d - hacia.y * m, y: desde.y + hacia.y * d + hacia.x * m });
    const m = ancho! / 2;
    return [{ ...punto(hecho, 0), puntos: [punto(hecho, m), punto(hecho + avance, m), punto(hecho + avance, -m), punto(hecho, -m)] }];
  }
  if (x.alcanza) return [];
  if (!t.tiro && t.forma) {
    const d = dibujoDe(c, a, t, x.resueltoContra);
    return d && "puntos" in d ? [{ ...a.pos, puntos: d.puntos }] : [];
  }
  const radio = Math.max(1, valorDe(t.efectos, /^de radio\b/));
  if (!t.tiro && radioDeArea(t) > 0) {
    const centro = centroDelArea(c, a, t, x.resueltoContra);
    return centro ? ((t.centros ?? [centro]) as Punto[]).filter((p) => !(p.z ?? 0)).map((p) => ({ x: p.x, y: p.y, radio })) : [];
  }
  return contactosCon(c, x, { ...que, sitios: [], campo: false }).map((p) => ({ x: p.x, y: p.y, radio }));
}

/** Un Suiton que ya ha caído apaga lo que moja. */
export function apagarConSuiton(c: Combate, x: Pendiente): string | null {
  if (!c.mapa || !esDeAgua(x.tecnica) || !llamasDe(c).length) return null;
  let toca = false;
  for (const h of huella(c, x, { ya: x.tocaFuego, en: (p) => enFuego(c, p) })) toca = apagarSuelo(c, h, x.atacante) || toca;
  return toca ? APAGA : null;
}

// ---- El vapor ----

/** Por dónde ha tocado un Katon el agua del mapa: una zona por cada río, lago o charco, o un punto por proyectil. */
function toques(c: Combate, x: Pendiente): Punto[][] {
  if (!esDeFuego(x.tecnica) || x.alcanza) return [];
  const aguas = aguasDelCampo(c);
  if (!aguas.length && !inundado(c)) return [];
  const quedan = new Set(contactosCon(c, x, { ya: x.tocaAgua, sitios: aguas, campo: inundado(c), en: (p) => enAgua(c, p), entero: true }));
  const suelto = !!x.tocaAgua || !!x.tecnica.tiro || (!x.tecnica.forma && !radioDeArea(x.tecnica));
  return [...aguas, null].flatMap((e) => {
    const g = [...quedan].filter((p) => !e || dentroDe(p, e, 0.05)); // sin ninguna: el campo inundado
    for (const p of g) quedan.delete(p);
    return suelto ? g.map((p) => [p]) : g.length ? [g] : [];
  });
}

/** Al cerrar el turno, antes de que queme nada: el agua y el fuego que se tocan. */
export function aguaYFuego(c: Combate): string[] {
  if (!c.mapa) return [];
  const apagan = [...(c.pendientes ?? []).map((x) => apagarConSuiton(c, x)), apagarSobreAgua(c)];
  for (const x of c.pendientes ?? []) for (const p of toques(c, x)) apuntarVapor(c, p, x.atacante, true);
  return apagan.some(Boolean) ? [APAGA] : [];
}

/** Un Katon y un Suiton que chocan. */
export function vaporAlChocar(c: Combate, t: TecnicaLanzada, otra: TecnicaLanzada | null, donde: Punto | undefined, de: string): void {
  if (c.mapa && donde && otra && ((esDeFuego(t) && esDeAgua(otra)) || (esDeAgua(t) && esDeFuego(otra)))) apuntarVapor(c, donde, de, true);
}

/** Un Katon contra un muro de agua o un Suiton contra uno de fuego. */
export function vaporEnMuro(c: Combate, t: TecnicaLanzada, e: ElementoMapa, donde: Punto): void {
  if ((e.aspecto === "agua" && esDeFuego(t)) || (e.aspecto === "fuego" && esDeAgua(t))) apuntarVapor(c, donde, e.jutsu?.de ?? "", true);
}

/** Después de gastar las nubes: un turno de niebla en cada sitio donde se han tocado. */
export function vaporAlFinal(c: Combate): string[] {
  const van = c.vapor ?? [];
  delete c.vapor;
  const avisos: string[] = [];
  const nuevas: { clara?: true; contorno: Punto[] }[] = [];
  for (const { de, ...s } of van) {
    const radio = s.clara ? RADIO_VAPOR_CLARO : RADIO_VAPOR;
    // Lo mismo tocado varias veces en el turno cuenta una.
    const zona = s.zona ?? [{ x: s.x, y: s.y }];
    if (nuevas.some((n) => n.clara === s.clara && zona.every((p) => dentroDelContorno(p, n.contorno)))) continue;
    const contorno = crecer(zona, radio);
    nuevas.push({ ...(s.clara ? { clara: true } : {}), contorno });
    const centro = { x: s.x, y: s.y };
    const hasta = s.zona ? redondo(Math.max(...contorno.map((p) => distanciaPlana(p, centro)))) : radio;
    const quien = buscarParticipante(c, de)?.nombre ?? c.participantes[0]!.nombre;
    const [entre, origen] = s.clara ? ["agua y el fuego", "AGUA_Y_FUEGO"] : ["hielo y la lava", "HIELO_Y_LAVA"];
    c.nubes = [...(c.nubes ?? []), { tipo: s.clara ? "niebla_clara" : "niebla", tecnica: `Vapor del ${entre}`, origen, de: quien, turnos: 1, centro, radio: hasta, ...(s.zona ? { contorno, alto: radio } : {}) }];
    avisos.push(`El ${entre} levantan niebla ${s.clara ? "clara" : "densa"} ${s.zona ? `${dondeEsta(contorno)}` : `en ${String(radio).replace(".", ",")} m alrededor de (${s.x}, ${s.y})`}, 1 turno.`);
  }
  return avisos;
}
