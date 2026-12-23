/**
 * Combate: jutsus que cambian el terreno (Ivan, 23-12-2026: «aplica eso al mapa»).
 *
 * - Muros: se levantan delante de quien los lanza, hacia donde mira (con `centro`, donde diga, dentro
 *   de su alcance), con las medidas de su texto. Desde ese momento son un obstáculo más del mapa: no
 *   chocan, tapan (Ivan, 23-12-2026); también se trepan o se rodean y dan sombra. El ataque que
 *   tiene uno en medio le hace su daño al muro y, si lo rompe, sigue con lo que le sobra. También se atacan aposta: objetivo, el nombre del muro.
 * - Suelos: agua, llamas, lodo, aceite, arena, hilos y cráteres, cada uno con su sitio.
 * - Llamas que se quedan (Enryūka y el Gōryūka que incendia el terreno): queman a quien esté dentro
 *   al cerrar el turno, según su posición.
 *
 * Decisiones de Claude: un muro sin duración en su texto dura hasta que lo rompan (el de agua, solo
 * ese turno); el terreno incendiado por el Gōryūka arde 3 turnos; las llamas de Enryūka ocupan el
 * área de la técnica o, si no la tiene, 2 m alrededor de a quien alcanzan; el lago del Suijin No
 * Mizuumi crece su Radio cada turno; una fuente de agua pequeña mide 1 m de radio.
 */
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { conPendiente } from "./base.js";
import { radioDeArea, type ResultadoAtaque } from "./ataque.js";
import { dañoDe, resistenciaDe } from "./medidores.js";
import { ALCANCE_CUERPO, dentroDe, distanciaPlana, miraA, noLlega, posicionEntre, type ElementoMapa } from "./posiciones.js";
import { buscarParticipante, dañoSi, delBandoPJ, normal, valorDe } from "./preparar.js";
import { elementoLanzada } from "./resistencias.js";
import { apoyoDe, encimaDe, type Punto } from "./ruta.js";
import { esEmbestida } from "./sapos-serpientes.js";
import { formulaDe } from "./tecnicas.js";

/** De qué está hecho: la app lo pinta según esto (mapa-skin.ts). */
export type Aspecto =
  | "roca" | "hielo" | "acero" | "goma" | "cera" | "papel" | "hilos" | "rayo" | "baba" | "serpientes" | "montaña"
  | "agua" | "fuego" | "lodo" | "aceite" | "arena" | "telaraña" | "flores" | "crater" | "carne" | "humo" | "niebla" | "aura";

interface DatosMuro {
  aspecto: Aspecto;
  /** Metros de frente, de alto y de grosor. */
  ancho: number | ((t: TecnicaLanzada, p: Participante) => number);
  alto: number;
  grueso?: number;
  /** A cuántos metros se puede levantar; sin él, justo delante. */
  alcance?: number | ((p: Participante) => number);
  turnos?: number;
  resistencia?: string;
  /** Recupera por turno la mitad de lo que ha perdido. */
  regenera?: true;
  vale?: (t: TecnicaLanzada) => boolean;
}

const tiene = (p: Participante, id: string) => !!p.especialidades?.includes(id);
const MUROS: Record<string, DatosMuro> = {
  // Doryūheki: 2 m de alto y de 1 a 5 de ancho según su nivel; Kōzō Sōzō, a distancia y el doble de ancho.
  DOTO001R: { aspecto: "roca", ancho: (t, p) => Math.min(5, Math.max(1, t.nivel)) * (tiene(p, "DOTO103E") ? 2 : 1), alto: 2, alcance: (p) => (tiene(p, "DOTO103E") ? formulaDe(p, "MCCKx5") : 1) },
  YUKI001R: { aspecto: "hielo", ancho: 1, alto: 2, regenera: true },
  HYOT002R: { aspecto: "hielo", ancho: 2, alto: 2 },
  KAMI002R: { aspecto: "cera", ancho: 2, alto: 2 },
  KAZA102E: { aspecto: "goma", ancho: 10, alto: 4, alcance: 10 },
  KONJ202E: { aspecto: "acero", ancho: 10, alto: 5, alcance: 10 },
  ORIG002R: { aspecto: "papel", ancho: 5, alto: 5, alcance: 5 },
  FUUM003R: { aspecto: "hilos", ancho: 1, alto: 2 },
  HYOU001R: { aspecto: "rayo", ancho: 3, alto: 2, turnos: 3 },
  INBA003R: { aspecto: "baba", ancho: (t) => (t.efectos.some((e) => /mide 4 m de ancho/.test(normal(e.tipo))) ? 4 : 1), alto: 2 },
  INSE301E: { aspecto: "serpientes", ancho: 5, alto: 3, resistencia: "MCCKx2" },
  // Mizukagami a nivel 2: «muro de agua de 5x20 m», con la Resistencia del de nivel 1.
  KIRSUI: { aspecto: "agua", ancho: 20, alto: 5, turnos: 1, resistencia: "CCK/2", vale: (t) => t.nivel === 2 && !t.variante },
  // Enkatsu Jiban: la montaña que divide el campo; el túnel no es un obstáculo.
  TENR302E: { aspecto: "montaña", ancho: 100, alto: 20, grueso: 10, alcance: 100, vale: (t) => !/tunel/.test(normal(t.variante ?? "")) },
};

interface DatosSuelo {
  aspecto: Aspecto;
  /** Metros de radio; sin decirlo, el Radio de su Efecto. */
  radio?: number | ((t: TecnicaLanzada) => number);
  /** Metros por delante de quien la lanza (si no, él es el centro). */
  delante?: number;
  turnos?: number;
  vale?: (t: TecnicaLanzada) => boolean;
}
const deNivel = (metros: Record<number, number>) => (t: TecnicaLanzada) => (t.variante ? 0 : (metros[t.nivel] ?? 0));

/** Al lanzarla, alrededor de quien la lanza. */
const SUELOS_AL_LANZAR: Record<string, DatosSuelo> = {
  FUUM201E: { aspecto: "hilos" },
  KIDO303E: { aspecto: "telaraña", vale: (t) => !/akuma/.test(normal(t.variante ?? "")) },
  KAMI203E: { aspecto: "cera" },
  AMAG203E: { aspecto: "flores" },
  DOTO301E: { aspecto: "lodo", radio: 2, delante: 2 },
  SUNDOT: { aspecto: "arena", radio: deNivel({ 2: 10, 3: 30 }) },
  SUNSUI: { aspecto: "aceite", radio: deNivel({ 3: 30, 4: 60, 5: 100 }) },
};

/** Al caer: donde da el golpe. */
const SUELOS_AL_CAER: Record<string, DatosSuelo> = {
  YOTS203E: { aspecto: "crater" },
  TOKA203E: { aspecto: "crater", vale: (t) => !/presa/.test(normal(t.variante ?? "")) },
  TAJU203E: { aspecto: "crater" },
  ARAS303E: { aspecto: "crater" },
  KONDOT: { aspecto: "lodo", radio: (t) => (t.variante === "Yomi Numa" ? 25 : 0) },
};

/** Gōryūka: «incendia el terreno en 8 m», «incendia 15 m de radio», «un mar de llamas de 10 m de radio». */
const INCENDIA: Record<string, (t: TecnicaLanzada) => number> = {
  KONKAT: (t) => (t.variante ? (t.variante === "Gōka Messhitsu" ? 10 : 0) : ({ 4: 8, 5: 15 }[t.nivel] ?? 0)),
};
const TURNOS_INCENDIO = 3;
const RADIO_FUENTE = 1;
export const RADIO_LLAMAS = 2;
const MURALLA = "DOTO001R";
const SUIKOSEN = "SUIT001R";
const LAGO = "SUIT101E";

const base = (id: string) => id.replace(/:.*$/, "");
const redondo = (n: number) => Math.round(n * 10) / 10 + 0;
const metros = (v: number | ((p: Participante) => number) | undefined, p: Participante) => (typeof v === "function" ? v(p) : v);
const enMetros = (n: number) => String(redondo(n)).replace(".", ",");

const jutsus = (c: Combate) => (c.mapa?.elementos ?? []).filter((e) => e.jutsu);
/** Lo que uno lanzó antes de levantar su propio muro ya ha salido: ese turno no le estorba. */
export const deAhoraDe = (c: Combate, nombre: string) => (e: ElementoMapa): boolean => e.jutsu?.de === nombre && e.jutsu.turno === c.turno;
/** Un muro de jutsu que se puede romper. */
export const rompible = (e: ElementoMapa): boolean => e.jutsu?.resistencia !== undefined;

function nombreNuevo(c: Combate, nombre: string): string {
  const hay = new Set((c.mapa?.elementos ?? []).map((e) => e.nombre));
  let n = 1;
  while (hay.has(n > 1 ? `${nombre} ${n}` : nombre)) n++;
  return n > 1 ? `${nombre} ${n}` : nombre;
}

/** Quita elementos del mapa; quien estuviera encima o agarrado baja a lo que quede. */
export function quitarDelMapa(c: Combate, van: ElementoMapa[]): void {
  if (!c.mapa || !van.length) return;
  const caen = c.participantes.filter((q) => q.pos?.z && van.some((e) => apoyoDe([e], q.pos!)));
  c.mapa.elementos = c.mapa.elementos.filter((e) => !van.includes(e));
  for (const q of caen) q.pos = encimaDe(c.mapa.elementos, { x: q.pos!.x, y: q.pos!.y });
}

// ---- Muros ----

/** Dónde queda: pegado a quien lo lanza y de cara a donde mira, o de través en el punto elegido. */
function colocar(c: Combate, p: Participante, d: DatosMuro, ancho: number, hacia: Punto, enPunto: boolean): Pick<ElementoMapa, "x" | "y" | "ancho" | "largo"> {
  const v = { x: hacia.x - p.pos!.x, y: hacia.y - p.pos!.y };
  const l = Math.hypot(v.x, v.y) || 1;
  const u = { x: v.x / l, y: v.y / l };
  // No aplasta al rival que tenga delante: se hace más fino o se queda entre los dos.
  const rival = Math.min(Infinity, ...c.participantes.filter((q) => q !== p && q.pos && !q.escapado && delBandoPJ(c, q) !== delBandoPJ(c, p)).map((q) => (q.pos!.x - p.pos!.x) * u.x + (q.pos!.y - p.pos!.y) * u.y).filter((m) => m > 0));
  const grueso = enPunto ? (d.grueso ?? 0.5) : Math.max(0.3, Math.min(d.grueso ?? 0.5, rival - 1.2));
  const lejos = enPunto ? l : Math.min(0.75 + grueso / 2, Math.max(0.3, rival / 2));
  const deLado = Math.abs(u.x) > Math.abs(u.y);
  return { x: redondo(p.pos!.x + u.x * lejos), y: redondo(p.pos!.y + u.y * lejos), ancho: deLado ? grueso : ancho, largo: deLado ? ancho : grueso };
}

/** De cara al ataque que le viene o, si no hay ninguno, a donde mira. */
const haciaDonde = (c: Combate, p: Participante): Punto => {
  const viene = (c.pendientes ?? []).map((x) => ({ x, a: buscarParticipante(c, x.atacante) })).find(({ x, a }) => a?.pos && delBandoPJ(c, a) !== delBandoPJ(c, p) && !x.resueltoContra.includes(p.nombre));
  const desde = viene && (viene.x.tecnica.tiro?.desde ?? viene.a!.pos!);
  if (desde && distanciaPlana(desde, p.pos!) > 0.1) return { x: desde.x, y: desde.y };
  const m = miraA(c, p) ?? { x: 0, y: 1 };
  return { x: p.pos!.x + m.x, y: p.pos!.y + m.y };
};

function levantarMuro(c: Combate, p: Participante, t: TecnicaLanzada, mantiene: boolean): string[] {
  const d = MUROS[base(t.id)];
  if (!d || (d.vale && !d.vale(t)) || !c.mapa || !p.pos) return [];
  const resistencia = resistenciaDe(t) || (d.resistencia ? formulaDe(p, d.resistencia) : 0);
  if (resistencia <= 0) return [];
  // Lo que se mantiene no se duplica; de lo demás puede haber varios.
  if (mantiene) quitarDelMapa(c, jutsus(c).filter((e) => e.jutsu!.de === p.nombre && e.jutsu!.id === t.id));
  // Kōri No Tate: [MCCKx1] estructuras a la vez; con una más, se va la primera.
  const max = valorDe(t.efectos, /^de estructuras simultaneas$/);
  const suyos = jutsus(c).filter((e) => e.jutsu!.de === p.nombre && e.jutsu!.id === t.id);
  if (max > 0 && suyos.length >= max) quitarDelMapa(c, suyos.slice(0, suyos.length - max + 1));
  const ancho = typeof d.ancho === "function" ? d.ancho(t, p) : d.ancho;
  const e: ElementoMapa = {
    nombre: nombreNuevo(c, `${t.nombre} de ${p.nombre}`),
    tipo: "obstaculo",
    ...colocar(c, p, d, ancho, haciaDonde(c, p), false),
    altura: d.alto,
    aspecto: d.aspecto,
    jutsu: { de: p.nombre, id: t.id, turno: c.turno, turnos: d.turnos ?? null, resistencia, entera: resistencia, ...(mantiene ? { mantenida: true as const } : {}) },
  };
  c.mapa.elementos.push(e);
  t.enMapa = true;
  return [`${t.nombre}: queda en el mapa, en (${e.x}, ${e.y}), ${enMetros(ancho)} m de ancho y ${d.alto} de alto, ${resistencia} de Resistencia${d.turnos ? `, ${d.turnos} turno${d.turnos > 1 ? "s" : ""}` : ""} (nombre: «${e.nombre}»)`];
}

/** Lo último que ha puesto en el mapa con esa técnica, este turno. */
const suyoDeAhora = (c: Combate, p: Participante, t: TecnicaLanzada) => jutsus(c).filter((e) => e.jutsu!.de === p.nombre && e.jutsu!.id === t.id && e.jutsu!.turno === c.turno).at(-1);
export const ponTerreno = (c: Combate, p: Participante, t: TecnicaLanzada): boolean => !!suyoDeAhora(c, p, t);

/** `centro` en usar_tecnica: el muro o el suelo va ahí, si llega. */
export function moverTerreno(c: Combate, p: Participante, t: TecnicaLanzada, punto: Punto): { resumen: string } | { motivo: string } | null {
  const e = suyoDeAhora(c, p, t);
  if (!e || !p.pos) return null;
  const lejos = distanciaPlana(p.pos, punto);
  const d = MUROS[base(t.id)];
  if (!d) {
    const s = SUELOS_AL_LANZAR[base(t.id)];
    if (s && !s.delante) return null;
    if (s && lejos > ALCANCE_CUERPO + 2 + 0.05) return { motivo: `${t.nombre} sale justo delante de ${p.nombre}: ese punto está a ${enMetros(lejos)} m.` };
    Object.assign(e, { x: punto.x, y: punto.y });
    return { resumen: `${e.nombre} queda en (${e.x}, ${e.y}).` };
  }
  if (lejos < 0.1) return { motivo: `${t.nombre} no puede levantarse encima de ${p.nombre}: di otro punto.` };
  const alcance = metros(d.alcance, p) ?? 1;
  // Los que salen pegados al usuario: el punto dice hacia dónde.
  if (alcance > 1 && lejos > alcance + 0.05) return { motivo: `${t.nombre} se levanta a ${enMetros(alcance)} m como mucho y ese punto está a ${enMetros(lejos)} m de ${p.nombre}.` };
  const ancho = Math.max(e.ancho!, e.largo!);
  Object.assign(e, colocar(c, p, d, ancho, punto, alcance > 1));
  return { resumen: `${e.nombre} se levanta en (${e.x}, ${e.y}), de cara a (${punto.x}, ${punto.y}).` };
}

/** Lo que le hace esa técnica: el daño «a defensas» cuenta, la cera sufre el doble con Katon y la embestida de Sanhebi rompe el doble. */
const dañoAlMuro = (e: ElementoMapa, t: TecnicaLanzada) => (dañoDe(t) + dañoSi(t, "defensa")) * (e.aspecto === "cera" && elementoLanzada(t) === "katon" ? 2 : 1) * (esEmbestida(t) ? 2 : 1);

function gastar(c: Combate, e: ElementoMapa, daño: number): string {
  const j = e.jutsu!;
  j.resistencia = Math.max(0, j.resistencia! - daño);
  if (j.resistencia > 0) return `a ${e.nombre} le quedan ${j.resistencia} de Resistencia`;
  quitarDelMapa(c, [e]);
  return `${e.nombre} se rompe`;
}

/** El muro de jutsu en pie que para a esa técnica antes de llegar a él. */
function muroEnMedio(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada): ElementoMapa | null {
  const lejos = noLlega(c, a, o, t, posicionEntre(c, a, o));
  return (lejos && jutsus(c).find((e) => e.jutsu!.resistencia !== undefined && lejos.endsWith(`: ${e.nombre} se interpone en la línea.`))) || null;
}

/**
 * Antes de llegar al rival, la técnica choca contra los muros que tenga en medio: una vez contra
 * cada uno, aunque vaya contra varios. Devuelve lo que se gasta en ellos y cómo deshacerlo si al
 * final el golpe no se resuelve.
 */
export function chocarConMuros(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada): { gastado: number; frase: string; deshacer: () => void } | null {
  if (!c.mapa || a === o || !jutsus(c).some((e) => e.jutsu!.resistencia !== undefined)) return null;
  const antes = { elementos: c.mapa.elementos, alturas: c.participantes.map((q) => q.pos), contra: t.contraMuros };
  const resistencias = jutsus(c).map((e) => [e, e.jutsu!.resistencia] as const);
  const frases: string[] = [];
  // Lo que se dejó en los muros que ya ha roto; los que lo han parado siguen en pie.
  const enPie = new Set(c.mapa.elementos.map((e) => e.nombre));
  let gastado = Object.entries(t.contraMuros ?? {}).reduce((s, [n, v]) => s + (enPie.has(n) ? 0 : v), 0);
  for (let i = 0; i < 8; i++) {
    const e = muroEnMedio(c, a, o, t);
    if (!e || t.contraMuros?.[e.nombre] !== undefined) break;
    const entero = dañoAlMuro(e, t);
    if (entero <= 0) break;
    // La parte del daño que ya se han llevado los muros de antes no llega a este.
    const daño = Math.max(0, entero - gastado);
    const quita = Math.min(daño, e.jutsu!.resistencia!);
    t.contraMuros = { ...t.contraMuros, [e.nombre]: quita };
    gastado += quita;
    frases.push(`${t.nombre} choca contra ${e.nombre} con ${daño} de daño: ${gastar(c, e, daño)}.`);
  }
  if (!frases.length && !gastado) return null;
  return {
    gastado,
    frase: frases.join(" "),
    deshacer: () => {
      c.mapa!.elementos = antes.elementos;
      c.participantes.forEach((q, i) => (q.pos = antes.alturas[i]));
      for (const [e, r] of resistencias) if (r !== undefined) e.jutsu!.resistencia = r;
      if (antes.contra) t.contraMuros = antes.contra;
      else delete t.contraMuros;
    },
  };
}

/** Objetivo: un muro por su nombre, o «muro de X» (el último que levantó). */
export function objetivoMuro(c: Combate, nombre: string): ElementoMapa | null {
  if (buscarParticipante(c, nombre)) return null;
  const n = normal(nombre).trim();
  const muros = jutsus(c).filter((e) => e.jutsu!.resistencia !== undefined);
  const de = /^(?:el\s+)?muro\s+de\s+(.+)$/.exec(n)?.[1];
  return muros.find((e) => normal(e.nombre) === n) ?? (de ? muros.filter((e) => normal(e.jutsu!.de) === de).at(-1) : undefined) ?? null;
}

export function atacarMuro(c: Combate, nombreAtacante: string, e: ElementoMapa, opciones: { tecnica?: string; respuesta?: string }): ResultadoAtaque | { motivo: string } {
  const a = buscarParticipante(c, nombreAtacante);
  if (!a) return { motivo: `«${nombreAtacante}» no está en el combate.` };
  // El punto del muro que tiene más cerca hace de objetivo para medir.
  const rx = (e.ancho ?? 1) / 2;
  const ry = (e.largo ?? 1) / 2;
  const cerca = a.pos ? { x: Math.max(e.x - rx, Math.min(e.x + rx, a.pos.x)), y: Math.max(e.y - ry, Math.min(e.y + ry, a.pos.y)) } : { x: e.x, y: e.y };
  const blanco: Participante = { ...a, nombre: e.nombre, esPJ: false, pos: cerca, mira: undefined };
  return conPendiente<ResultadoAtaque>(c, a, blanco, opciones, () => {
    const t = a.ultima;
    if (!t) return { motivo: `${a.nombre} no ha lanzado ninguna técnica: primero usar_tecnica o tecnica_npc.` };
    if (t.contraMuros?.[e.nombre] !== undefined) return { motivo: `${t.nombre} ya ha golpeado ${e.nombre}.` };
    const nada = { daño: 0, receptor: null, efectos: [] };
    const lejos = a.pos ? noLlega(c, a, blanco, t, { distancia: redondo(distanciaPlana(a.pos, cerca)) }) : null;
    if (lejos) return { resumen: lejos, ...nada };
    const daño = dañoAlMuro(e, t);
    if (daño <= 0) return { motivo: `${t.nombre} no hace Daño: no le quita Resistencia a ${e.nombre}.` };
    t.contraMuros = { ...t.contraMuros, [e.nombre]: Math.min(daño, e.jutsu!.resistencia!) };
    return { resumen: `${t.nombre} golpea ${e.nombre} con ${daño} de daño: ${gastar(c, e, daño)}.`, ...nada };
  });
}

/** Terremotos y técnicas contra el hielo: a los muros en pie de los demás, en ese radio. */
export function sacudirMuros(c: Combate, p: Participante, radio: number, daño: number, soloHielo = false): string[] {
  return jutsus(c)
    .filter((e) => e.jutsu!.resistencia !== undefined && e.jutsu!.de !== p.nombre && (!soloHielo || (e.aspecto === "hielo" && e.jutsu!.resistencia! <= daño)) && (!p.pos || distanciaPlana(p.pos, e) <= radio + 0.05))
    .map((e) => gastar(c, e, daño));
}

/** Doyō Saisei (DOTO102E): con las manos en su muralla le devuelve la Resistencia del Rocoso, sin pasar de la que tenía. */
function repararMuralla(c: Combate, p: Participante): string[] {
  const e = p.pos && jutsus(c).find((x) => x.jutsu!.de === p.nombre && x.jutsu!.id === MURALLA && dentroDe(p.pos!, x, ALCANCE_CUERPO));
  if (!e) return [`Doyō Saisei: ${p.nombre} no tiene a mano ninguna muralla suya`];
  const j = e.jutsu!;
  j.resistencia = Math.min(j.entera!, j.resistencia! + formulaDe(p, "CCK/2"));
  return [`Doyō Saisei: ${e.nombre} vuelve a tener ${j.resistencia} de Resistencia (de ${j.entera})`];
}

// ---- Suelos ----

function ponerSuelo(c: Combate, p: Participante, t: TecnicaLanzada, d: DatosSuelo, centro: Punto, mantiene: boolean): string | null {
  if (!c.mapa || (d.vale && !d.vale(t))) return null;
  const radio = (typeof d.radio === "function" ? d.radio(t) : d.radio) ?? (radioDeArea(t) || t.efectos.reduce((s, e) => Math.max(s, /^de radio\b/.test(normal(e.tipo).trim()) ? (e.valor ?? 0) : 0), 0));
  if (radio <= 0) return null;
  if (d.aspecto !== "crater") quitarDelMapa(c, jutsus(c).filter((e) => e.jutsu!.de === p.nombre && e.jutsu!.id === t.id));
  const nombre = nombreNuevo(c, `${d.aspecto === "crater" ? "Cráter de " : ""}${t.variante && d.aspecto === "lodo" ? t.variante : t.nombre} de ${p.nombre}`);
  c.mapa.elementos.push({ nombre, tipo: "suelo", x: redondo(centro.x), y: redondo(centro.y), radio, aspecto: d.aspecto, jutsu: { de: p.nombre, id: t.id, turno: c.turno, turnos: d.turnos ?? null, ...(mantiene ? { mantenida: true as const } : {}) } });
  return `${nombre}: ${radio} m de radio en el mapa, alrededor de (${redondo(centro.x)}, ${redondo(centro.y)})`;
}

/** Al lanzar una técnica: levanta su muro, cubre su suelo o repara la muralla. */
export function cambiarTerreno(c: Combate | undefined, p: Participante, t: TecnicaLanzada, mantiene: boolean, con: string[]): string[] {
  if (!c?.mapa || !p.pos) return [];
  const id = base(t.id);
  if (id === "DOTO102E") return repararMuralla(c, p);
  if (id === SUIKOSEN && mantiene) p.chorro = { desde: c.turno, ...(con.includes(LAGO) ? { lago: true as const } : {}) };
  else if (id === SUIKOSEN && con.includes(LAGO)) p.chorro = { desde: c.turno, lago: true };
  const d = SUELOS_AL_LANZAR[id];
  if (!d) return levantarMuro(c, p, t, mantiene);
  const h = haciaDonde(c, p);
  const l = distanciaPlana(p.pos, h) || 1;
  const m = d.delante ?? 0;
  const nota = ponerSuelo(c, p, t, d, { x: p.pos.x + ((h.x - p.pos.x) / l) * m, y: p.pos.y + ((h.y - p.pos.y) / l) * m }, mantiene);
  return nota ? [nota] : [];
}

/** Al caer el golpe: cráteres, pantanos y terreno incendiado, una vez por técnica. */
export function marcarTerreno(c: Combate, atq: Participante, t: TecnicaLanzada, donde: Punto | undefined): string | null {
  const centro = t.centroUsuario ? atq.pos : (t.centro ?? donde);
  if (t.marcado || !c.mapa || !centro) return null;
  const fuego = INCENDIA[base(t.id)]?.(t) ?? 0;
  const d = SUELOS_AL_CAER[base(t.id)];
  if (!fuego && !d) return null;
  t.marcado = true;
  if (fuego) return incendiar(c, atq, t, centro, fuego);
  const nota = ponerSuelo(c, atq, t, d!, centro, false);
  return nota ? `${nota}.` : null;
}

function incendiar(c: Combate, atq: Participante, t: TecnicaLanzada, centro: Punto, radio: number): string | null {
  const quemadura = t.efectos.filter((e) => e.valor !== null && /\bquemadura\b/.test(normal(e.tipo))).reduce((s, e) => s + e.valor!, 0) || formulaDe(atq, "MCCKx1");
  c.zonas = [...(c.zonas ?? []).filter((z) => !(z.de === atq.nombre && z.tecnica === t.nombre)), { de: atq.nombre, tecnica: t.nombre, quemadura, turnos: TURNOS_INCENDIO, sitios: [{ x: redondo(centro.x), y: redondo(centro.y), radio }] }];
  return `El terreno arde en ${radio} m alrededor de (${redondo(centro.x)}, ${redondo(centro.y)}) durante ${TURNOS_INCENDIO} turnos: ${quemadura} de Lesión por Quemadura a quien siga dentro al cerrar cada turno.`;
}

/** Enryūka: dónde se quedan las llamas de esa técnica al alcanzar a alguien. */
export function sitioDeLlamas(t: TecnicaLanzada, atq: Participante, obj: Participante | undefined): { x: number; y: number; radio: number } | null {
  const radio = radioDeArea(t);
  const centro = radio > 0 ? (t.centroUsuario ? atq.pos : (t.centro ?? obj?.pos)) : obj?.pos;
  return centro ? { x: centro.x, y: centro.y, radio: radio || RADIO_LLAMAS } : null;
}

/** Quiénes están en las llamas: con escenario, según dónde estén; sin él, los que apuntó el motor. */
export function enLasLlamas(c: Combate, z: NonNullable<Combate["zonas"]>[number]): string[] {
  if (!z.sitios?.length) return z.dentro ?? [];
  return c.participantes.filter((q) => (q.pos ? !(q.pos.z ?? 0) && !q.escapado && z.sitios!.some((s) => distanciaPlana(s, q.pos!) <= s.radio + 0.05) : (z.dentro ?? []).includes(q.nombre))).map((q) => q.nombre);
}

/** Al cerrar el turno: se va lo que ya no se mantiene o se acaba, el hielo se rehace y crece el lago. */
export function terrenoAlFinal(c: Combate): string[] {
  if (!c.mapa) return [];
  const avisos: string[] = [];
  const van: ElementoMapa[] = [];
  for (const e of jutsus(c)) {
    const j = e.jutsu!;
    if (j.turnos !== null) j.turnos -= 1;
    if ((j.turnos !== null && j.turnos <= 0) || (j.mantenida && !buscarParticipante(c, j.de)?.mantenidas.some((m) => m.id === j.id))) {
      van.push(e);
      avisos.push(`Desaparece ${e.nombre}.`);
    } else if (MUROS[base(j.id)]?.regenera && j.turno < c.turno && j.resistencia! < j.entera!) {
      j.resistencia = Math.min(j.entera!, j.resistencia! + Math.ceil((j.entera! - j.resistencia!) / 2));
      avisos.push(`${e.nombre} se rehace: ${j.resistencia} de Resistencia.`);
    }
  }
  quitarDelMapa(c, van);
  for (const p of c.participantes) avisos.push(...aguaDelSuikosen(c, p));
  return avisos;
}

/** Suikōsen: el lago del Suijin No Mizuumi mientras lo mantiene y la fuente que deja al terminar. */
function aguaDelSuikosen(c: Combate, p: Participante): string[] {
  const k = p.chorro;
  if (!k || !p.pos || !c.mapa) return [];
  const turnos = c.turno - k.desde;
  const sigue = p.mantenidas.some((m) => m.id === SUIKOSEN);
  const nombre = `${k.lago ? "Lago" : "Fuente"} de ${p.nombre}`;
  const e = c.mapa.elementos.find((x) => x.jutsu?.id === LAGO && x.jutsu.de === p.nombre && x.nombre === nombre);
  const poner = (radio: number) => {
    if (e) e.radio = Math.max(e.radio ?? 0, radio);
    else c.mapa!.elementos.push({ nombre, tipo: "agua", x: redondo(p.pos!.x), y: redondo(p.pos!.y), radio, jutsu: { de: p.nombre, id: LAGO, turno: c.turno, turnos: null } });
  };
  if (sigue) {
    if (!k.lago || turnos < 1) return [];
    const radio = formulaDe(p, "MCCKx10") * turnos;
    poner(radio);
    return [`El lago de ${p.nombre} cubre ya ${radio} m a su alrededor.`];
  }
  delete p.chorro;
  if (e || (!k.lago && turnos < 2)) return [];
  poner(RADIO_FUENTE);
  return [`El agua de ${p.nombre} deja una fuente en (${redondo(p.pos.x)}, ${redondo(p.pos.y)}).`];
}
