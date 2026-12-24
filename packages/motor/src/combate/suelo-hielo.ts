/**
 * Combate: el suelo de hielo (Ivan, 24-12-2026: «el hielo puede congelar cuerpos de agua si los toca.
 * Suelo de hielo»). Es un terreno del mapa (elementos «hielo»), del lugar o de un agua congelada.
 *
 * - Congelan el agua un Hyōton que cae en ella y, al cerrar el turno, los muros y las cúpulas de hielo de
 *   un jutsu que la tocan.
 * - Un agua de hasta 10 m de radio se congela entera; de una mayor, un río largo, el mar o el campo
 *   inundado, solo la zona que se toca y 2,5 m más allá, como la niebla del agua y el fuego (vapor.ts).
 * - Ya no es agua: se anda por encima, no moja, no sirve para un Suiton ni lleva el Raiton. Quien estaba
 *   sumergido sale encima.
 * - Quien lo pisa se mueve una cuarta parte menos. A los Yuki y a los de Yukigakure no los frena, y tienen
 *   +5 de Control de Chakra sobre él, como los de Suna y los Jiki con la arena.
 * - Un Katon, unas llamas o la lava que lo tocan lo derriten y vuelve a ser agua.
 *
 * Decisiones de Claude: no se deshace solo; el hielo del lugar ni se derrite ni congela el agua de su lado;
 * las esferas y los muros de agua no se congelan; cuenta el suelo que se pisa al empezar a moverse, y no
 * afecta a quien vuela o está subido a algo.
 */
import { quitarEfecto, radioDeArea } from "./ataque.js";
import type { Combate, Hueco, Participante, Pendiente, TecnicaLanzada } from "./base.js";
import { contactosCon, dentroDelContorno, inundado, pegadas } from "./electricidad.js";
import { CONTROL_DE_NIEVE } from "./hielo.js";
import { ajustarEscena } from "./medidores.js";
import { dentroDe, distanciaPlana, enAgua, enCueva, enHielo, type ElementoMapa, type Punto } from "./posiciones.js";
import { moverAumento } from "./preparar.js";
import { elementoLanzada } from "./resistencias.js";
import { RADIO_VAPOR_CLARO, crecer, enFuego, enHueco, envolver, esDeFuego, huella, mediaDe, repartidos, solape } from "./vapor.js";
import { enVuelo } from "./vuelo.js";

/** Lo que avanza sobre hielo quien no es de hielo. */
const FRENO_HIELO = 0.75;
export const BONO_HIELO = 5;
/** Hasta este radio, un agua se congela entera. */
export const AGUA_QUE_SE_HIELA = 10;
const YUKI = "YUKI101B";
const SOBRE_HIELO = "Sobre hielo";
const redondo = (n: number) => Math.round(n * 10) / 10 + 0;

export const esDeHielo = (t: TecnicaLanzada): boolean => elementoLanzada(t).includes("hyoton");
const suelos = (c: Combate) => (c.mapa?.elementos ?? []).filter((e) => e.tipo === "hielo");
const pisaHielo = (c: Combate, p: Participante) => enHielo(c, p.pos) && !enVuelo(p);

// ---- Quien lo pisa ----

export function frenoDeHielo(c: Combate | undefined, p: Participante): number {
  if (!c || !pisaHielo(c, p) || p.deEscena?.some((x) => x.id === YUKI || x.id === CONTROL_DE_NIEVE)) return 1;
  return FRENO_HIELO;
}

/** Pone o quita el +5 de Control de Chakra de los Yuki. El de Yukigakure ya lo da su terreno húmedo (hielo.ts). */
export function ajustarHielo(c: Combate, p: Participante): string[] {
  if (!p.deEscena?.some((x) => x.id === YUKI)) return [];
  const previa = p.efectos.find((e) => e.nombre === SOBRE_HIELO);
  if (pisaHielo(c, p) === !!previa) return [];
  if (previa) {
    quitarEfecto(p, previa);
    p.efectos = p.efectos.filter((e) => e !== previa);
    return [`${p.nombre} deja el hielo: pierde los ${BONO_HIELO} de Control de Chakra.`];
  }
  const aumento = { CCK: BONO_HIELO };
  moverAumento(p, aumento, 1);
  p.efectos.push({ nombre: SOBRE_HIELO, valor: BONO_HIELO, nivel: null, turnos: null, origen: "HIELO", tecnica: "Suelo de hielo", aumento });
  return [`${p.nombre} sobre el hielo: +${BONO_HIELO} de Control de Chakra (es Yuki).`];
}

// ---- Congelar ----

const seHielaEntera = (e: ElementoMapa) => (e.ancho !== undefined || e.largo !== undefined ? Math.max(e.ancho ?? 1, e.largo ?? 1) / 2 : (e.radio ?? 0.5)) <= AGUA_QUE_SE_HIELA;

/** Los puntos de una forma, por su caja. */
function puntosDe(h: Hueco): Punto[] {
  const [rx, ry] = [(h.ancho ?? 2 * (h.radio ?? 0.5)) / 2, (h.largo ?? 2 * (h.radio ?? 0.5)) / 2];
  const xs = h.puntos?.map((p) => p.x) ?? [h.x - rx, h.x + rx];
  const ys = h.puntos?.map((p) => p.y) ?? [h.y - ry, h.y + ry];
  return repartidos(Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)).filter((p) => enHueco(p, h));
}

/** Pone hielo en la parte del agua que queda a esos metros de lo que se ha tocado. `agua` null: el campo inundado. */
function helarZona(c: Combate, agua: ElementoMapa | null, toca: Punto[]): boolean {
  const zona = crecer(envolver(toca), RADIO_VAPOR_CLARO);
  const moja = puntosDe({ x: 0, y: 0, puntos: zona }).filter((p) => (agua ? dentroDe(p, agua, 0.01) : !enCueva(c, p)));
  if (!moja.some((p) => !enHielo(c, p))) return false;
  const contorno = envolver(moja).map((p) => ({ x: redondo(p.x), y: redondo(p.y) }));
  if (contorno.length < 3) return false;
  const centro = mediaDe(contorno);
  c.mapa!.elementos = c.mapa!.elementos.filter((e) => !(e.deAgua && e.contorno?.every((p) => dentroDelContorno(p, contorno))));
  c.mapa!.elementos.push({ nombre: `Hielo${agua ? ` de ${agua.nombre}` : ""}`, tipo: "hielo", x: redondo(centro.x), y: redondo(centro.y), radio: redondo(Math.max(...contorno.map((p) => distanciaPlana(p, centro)))), contorno, deAgua: true });
  return true;
}

/** El hielo cae ahí: congela el agua que toca. Devuelve los nombres. */
function congelar(c: Combate, h: Hueco): string[] {
  const toca = puntosDe(h);
  const van: string[] = [];
  for (const e of c.mapa!.elementos.filter((x) => x.tipo === "agua")) {
    const dentro = toca.filter((p) => dentroDe(p, e));
    // Más pequeña que la separación entre los puntos.
    if (!dentro.length && enHueco(e, h)) dentro.push({ x: e.x, y: e.y });
    if (!dentro.length) continue;
    if (seHielaEntera(e)) {
      e.tipo = "hielo";
      e.deAgua = true;
    } else if (!helarZona(c, e, dentro)) continue;
    van.push(e.nombre);
  }
  if (inundado(c) && helarZona(c, null, toca.filter((p) => !enCueva(c, p)))) van.push("El campo inundado");
  return van;
}

/** El suelo ha cambiado: nadie sigue bajo el hielo, y se ajusta lo que da el agua o el hielo. */
function trasCambiar(c: Combate): string[] {
  for (const p of c.participantes) if (p.sumergido && !enAgua(c, p.pos)) delete p.sumergido;
  return c.participantes.flatMap((p) => ajustarEscena(c, p));
}
const seCongela = (c: Combate, van: string[]): string[] => (van.length ? [`${[...new Set(van)].join(", ")}: el hielo congela el agua que toca y deja suelo de hielo.`, ...trasCambiar(c)] : []);

// ---- Derretir ----

function derretir(c: Combate, van: ElementoMapa[]): string[] {
  const suyos = van.filter((e) => e.deAgua);
  if (!suyos.length) return [];
  // Un trozo se quita y debajo sigue el agua; lo congelado entero vuelve a serlo.
  c.mapa!.elementos = c.mapa!.elementos.filter((e) => !(e.contorno && suyos.includes(e)));
  for (const e of suyos) {
    e.tipo = "agua";
    delete e.deAgua;
  }
  return ["El calor derrite el suelo de hielo, que vuelve a ser agua.", ...trasCambiar(c)];
}

// ---- Cuándo ----

/** Un Hyōton o un Katon que ya ha caído. Cada uno cuenta una vez, aunque dé a varios. */
export function hieloYAgua(c: Combate, x: Pendiente): string | null {
  if (!c.mapa || x.tocoHielo) return null;
  const t = x.tecnica;
  let notas: string[] = [];
  if (esDeHielo(t)) notas = seCongela(c, huella(c, x, { ya: x.tocaAgua, en: (p) => enAgua(c, p) }).flatMap((h) => congelar(c, h)));
  else if (esDeFuego(t) && !x.alcanza && suelos(c).some((e) => e.deAgua)) {
    const toca = contactosCon(c, x, { ya: x.tocaHielo, sitios: suelos(c), campo: false, en: (p) => enHielo(c, p), ...(radioDeArea(t) > 0 ? { entero: true as const } : {}) });
    notas = derretir(c, suelos(c).filter((e) => toca.some((p) => dentroDe(p, e))));
  }
  if (!notas.length) return null;
  x.tocoHielo = true;
  return notas.join(" ");
}

/** Al cerrar el turno: lo que no ha dado a nadie, los muros y cúpulas de hielo en el agua, y las llamas y la lava en el hielo. */
export function hieloAlFinal(c: Combate): string[] {
  if (!c.mapa) return [];
  const notas = (c.pendientes ?? []).flatMap((x) => hieloYAgua(c, x) ?? []);
  const toca = c.mapa.elementos.filter((e) => e.jutsu && e.aspecto === "hielo");
  const aguas = c.mapa.elementos.filter((e) => e.tipo === "agua");
  // Los que solo rozan la orilla también: 10 cm más por cada lado.
  const forma = ({ x, y, radio, ancho, largo }: ElementoMapa): Hueco => ({ x, y, ...(ancho !== undefined || largo !== undefined ? { ancho: (ancho ?? 1) + 0.2, largo: (largo ?? 1) + 0.2 } : { radio: (radio ?? 0.5) + 0.1 }) });
  notas.push(...seCongela(c, toca.filter((e) => inundado(c) || aguas.some((a) => pegadas(e, a))).flatMap((e) => congelar(c, forma(e)))));
  return notas;
}

/** Después de que el hielo y la lava levanten su niebla (lava.ts). */
export function calorEnHielo(c: Combate): string[] {
  const hielos = suelos(c).filter((e) => e.deAgua);
  if (!hielos.length) return [];
  const lavas: ElementoMapa[] = [...c.mapa!.elementos.filter((e) => e.tipo === "lava"), ...(c.zonas ?? []).filter((z) => z.lava).flatMap((z) => (z.sitios ?? []).map((s) => ({ nombre: z.tecnica, tipo: "lava" as const, ...s })))];
  const llamas = (c.zonas ?? []).filter((z) => !z.lava).flatMap((z) => z.sitios ?? []);
  return derretir(
    c,
    hielos.filter((e) => tocaLava(e, lavas) || llamas.some((s) => solape(e, { nombre: "", tipo: "suelo", x: s.x, y: s.y, radio: s.radio }).some((p) => dentroDe(p, e) && enFuego(c, p)))),
  );
}
/** Un trozo con contorno, solo si se pisan de verdad; lo demás, también si se rozan. */
export const tocaLava = (e: ElementoMapa, lavas: ElementoMapa[]): boolean => lavas.some((l) => pegadas(e, l) && (!e.contorno || solape(e, l).some((p) => dentroDe(p, e) && dentroDe(p, l))));
