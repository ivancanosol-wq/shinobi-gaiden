/**
 * Combate: posiciones y escenario (decisiones de Ivan, 19-12-2026).
 *
 * Al empezar el combate, Claude coloca a cada uno en un plano en metros (el PJ en 0,0; «y»
 * hacia delante, que es el norte; «x» hacia la derecha, el este) y dibuja el terreno:
 * - Obstáculos (árboles, rocas, muros): cortan la línea recta de lo que va a distancia (no
 *   llega: choca con ellos) y, con su altura y el sol, echan sombra.
 * - Agua (río, lago): se camina por encima; quien se sumerge está bajo el agua (Hoshigaki,
 *   respirar).
 * - Sombras: las que Claude marca (una antorcha, Kagesō) y las que echan los obstáculos con el
 *   sol: hacia el lado contrario, tan largas como su altura de día y el triple al amanecer y al
 *   anochecer; de noche o en una cueva, ninguna. Los cuerpos también (Ivan): 1,7 m de alto si
 *   Claude no dice otra cosa (decisión mía). A oscuras las echa el fuego (luz.ts; Ivan, 23-12-2026). Kōrin las usa para alargar el Kagemane, y el
 *   Kagemane tiene que llegar a la sombra del objetivo, no a sus pies.
 * - Arena: en Suna, todo el suelo; en otros sitios, por zonas (arena.ts; Ivan, 23-12-2026).
 * - Lava: quema a quien la pisa y alumbra (lava.ts; Ivan, 24-12-2026).
 * - Cueva: dentro no hay cielo (Shoku) y se ve como de noche (Reducción de Visión 5).
 * El resto del terreno no tiene números (Ivan: «lo demás sin características»).
 *
 * Alturas (Ivan, 22-12-2026; ruta.ts): los obstáculos no se atraviesan, se trepan (contando esos
 * metros) o se rodean, y uno se queda encima o agarrado a la pared: `pos.z`, metros sobre el suelo.
 * La distancia, el Rango, el cuerpo a cuerpo y la línea de tiro cuentan la altura.
 *
 * Moverse: cada segundo del turno, hasta Velocidad/2 metros (normas 6.2); el jugador elige en
 * cuántos de los 3 segundos se mueve, a la vez que usa técnicas o herramientas.
 *
 * Con las posiciones, el motor sabe solo la distancia y si un golpe llega por la espalda:
 * - Rango: la técnica con «[X] de Rango» (o «de Alcance») en su Efecto, con sus mejoras, no
 *   llega más allá de X metros (Kagemane No Jutsu). El «Radio» de un área lo comprueba resolverAtaque (ataque.ts).
 * - Cuerpo a cuerpo (Taijutsu y armas empuñadas): hay que estar a 2 m o menos (decisión mía),
 *   salvo la técnica que diga su propia distancia (Erubō, 10 m).
 * - Kurēn Rendan (TAJU201E), a menos de 2 m, ventaja de Velocidad; Erubō (YOTS202E), siempre
 *   con ventaja (el movimiento lateral); Suidanha (KONSUI, nivel 3), a menos de 10 m añade
 *   Lesión grave; Kame Koukaku (INTO301E) reduce el daño por la espalda en [MCCKx3] y el
 *   frontal en [MCCKx2]. La espalda: cada uno mira hacia el último al que atacó o hacia el que
 *   fue; si no, hacia el rival más cerca. Por la espalda = desde más de 135° de donde mira.
 * - En vuelo: quien mantiene una técnica con «Velocidad en Vuelo» (alas Kamizuru, Kami No
 *   Tsubasa, Kesshou No Sensen, Fujō de los Ryotenbin). Esa Velocidad (o su Reducción) solo
 *   cuenta entonces; las técnicas «Solo en vuelo» lo piden; los Ryotenbin en el aire tienen
 *   ventaja de Velocidad (RYOT101B).
 * - El Empuje aleja al golpeado esos metros; si lo echa a un agujero o de una altura, cae (huecos.ts).
 */
import { siguenALaReina } from "./reina.js";
import { loQueExploran } from "./insectos-trampa.js";
import { motivoExpandido } from "../nikudan.js";
import { dondeLoCree, moverseOculto } from "./oculto.js";
import { imitarPasos } from "./imitar.js";
import { EN_ILUSION, clavado, motivoClavado, motivoNoSaleDeLaNiebla } from "./ilusiones.js";
import { RYUHA_NO_CHUKEI } from "../armas.js";
import { llevarAgarrados } from "./maniobras.js";
import { colocarNinken, llevarUnidos, motivoUnido } from "./ninken.js";
import { motivoConcentrado } from "./concentrado.js";
import { noLoSorprende } from "./aturdido.js";
import { motivoAlterado } from "./alterados.js";
import { loMuevenOtros, motivoControlado, motivoDePiedra } from "./cuerpo-ajeno.js";
import { motivoLejosDelDueño } from "./seres.js";
import { alcanceDeGoma } from "./materiales.js";
import { alargaElBrazo, bulto } from "./gordura.js";
import { repartoAlAtravesar } from "./aldea.js";
import type { EfectoCalculado } from "../pasivas.js";
import type { Combate, MomentoEscena, Participante, TecnicaLanzada } from "./base.js";
import { metrosDelante, radioDeArea } from "./ataque.js";
import { APLASTADO, PARALIZADO, embisteA } from "./sapos-serpientes.js";
import { alcanceDe } from "../alcances.js";
import { SIN_MOVERSE } from "./pactos.js";
import { alMoverse } from "./gases.js";
import { motivoInmovilizado, paralizadoDelTodo, abrazoDe, buscarParticipante, delBandoPJ, normal, valorDe } from "./preparar.js";
import { ajustarEscena, nieblaDelLugar } from "./medidores.js";
import { aOscuras, esHoguera, sobraEnEscenario, sombrasPorFuego } from "./luz.js";
import { movimientosLibres } from "./plan.js";
import { desactivarMantenida, formulaDe } from "./tecnicas.js";
import { alcanceDeSombra, sombrasDeHilos } from "./camino-sombra.js";
import { motivoHuracan } from "./clima.js";
import { derribarAlPasar, terrenoDe, velocidadDeGigante } from "./gigante.js";
import { velocidadDeLobo } from "./ninken.js";
import { bajoTierra, enVuelo, obstaculoPara, PLATAFORMA, velocidadEnVuelo, ventajaVolando, VOLANDO } from "./vuelo.js";
import { cubiertoPorOla } from "./ola.js";
import { SUIRO, esferaEn } from "./agua.js";
import { perderDeVista } from "./despiste.js";
import { dejarSatetsu } from "./satetsu.js";
import { medidaDelAgua, motivoSumergirse } from "./fuentes.js";
import { elementoLanzada } from "./resistencias.js";
import { alcanceDeZanzo } from "./clones.js";
import { abreElSuelo, columnaBajoVuelo, deAhoraDe, rompible, type Aspecto } from "./terreno.js";
import { cruzar, describirClavada } from "./trayectoria.js";
import { cruzarHilos, cuandoSalta, pisarTrampas } from "./trampas.js";
import { enLava, quemarAlPasar } from "./lava.js";
import { ajustarRyoiki, saltarPorHielo, velocidadEnHielo } from "./yuki.js";
import { dentroDelContorno } from "./electricidad.js";
import { barroEn, frenoDeBarro, hundirseEnBarro } from "./barro.js";
import { momentoEn } from "./cielo.js";
import { MURO_KANJI, amainar, enArena, frenoDeArena } from "./arena.js";
import { caerAlHueco, empezarACaer, fraseHueco, librarseDeLaCaida, recolocarse, resolverCaidas } from "./huecos.js";
import type { Aleatorio } from "../dados.js";
import { alturaDe, bordeEntre, enCupula, apoyoDe, asentar, desnivel, encimaDe, finalDeRuta, huecoEn, recortarRuta, rutaEntre, type Punto, type Ruta, paredCercana } from "./ruta.js";
import { llevarPegados } from "./herramientas.js";
import { soloAlAgarrado } from "./maniobras.js";
import { metrosDeTabla } from "../tablas/momento.js";

export type { Punto } from "./ruta.js";
/** «suelo»: lo que un jutsu deja en el suelo (terreno.ts); ni tapa ni frena. «cupula»: cierra por todos lados a quien está dentro. */
export type TipoElemento = "obstaculo" | "cupula" | "agua" | "arena" | "lava" | "hielo" | "sombra" | "cueva" | "suelo";
export interface ElementoMapa {
  nombre: string;
  tipo: TipoElemento;
  x: number;
  y: number;
  /** Redondo: radio en metros. */
  radio?: number;
  /** Rectángulo centrado en x, y: ancho (este-oeste) y largo (norte-sur), en metros. */
  ancho?: number;
  largo?: number;
  /** Suelo de hielo de una parte del agua: su forma (suelo-hielo.ts; Ivan, 24-12-2026). `radio` la abarca entera. */
  contorno?: Punto[];
  /** Suelo de hielo que era agua: si se derrite, vuelve a serlo. */
  deAgua?: true;
  /** Agua helada por el Kōri No Ryōiki: vuelve a serlo cuando acabe (yuki.ts). */
  deRyoiki?: true;
  /** Obstáculos: altura en metros (para su sombra). */
  altura?: number;
  /** Agujeros, grietas y cráteres: metros hacia abajo (huecos.ts; Ivan, 24-12-2026). */
  hondo?: number;
  /** Agujeros: el líquido que ha caído ya, en metros de radio. */
  lleno?: { de: "agua" | "lava" | "aceite"; metros: number };
  /** Cúpulas: a cuántos metros del suelo se levantó (encima de un tejado). */
  base?: number;
  /** De qué está hecho lo que ha puesto un jutsu (terreno.ts). */
  aspecto?: Aspecto;
  /** Lo ha puesto un jutsu: de quién, cuál, desde qué turno, lo que le queda y, si se puede romper, su Resistencia. */
  jutsu?: { de: string; id: string; turno: number; turnos: number | null; resistencia?: number; entera?: number; mantenida?: true; /** Para entero el primer golpe y se rompe; vuelve entera tras cada golpe; turno en que la han reparado (terreno.ts). */ unGolpe?: true; seRehace?: true; reparada?: number; /** Nivel con que se lanzó (arena.ts). */ nivel?: number; /** Cúpulas: el último ataque declarado antes de levantarla (lo que ya había salido no se para); se cierra sobre un rival. */ tras?: number; encierra?: true; /** Montañas: a quiénes pilló encima al levantarse. */ pillados?: string[]; /** Los que caían y ha recogido (huecos.ts). */ recogidos?: { nombre: string; pos: Punto; cayendo: NonNullable<Participante["cayendo"]> }[] };
}
export type DireccionSol = "norte" | "sur" | "este" | "oeste";
export interface Mapa {
  elementos: ElementoMapa[];
  /** Hacia dónde está el sol (las sombras van al lado contrario). */
  sol?: DireccionSol;
  /** Lugar de la biblioteca (escenarios.ts) y cuántos de los elementos son suyos (van primero). */
  lugar?: string;
  delLugar?: number;
  /** Todo el suelo es de arena: los lugares de Suna y su desierto (arena.ts; Ivan, 23-12-2026). */
  suelo?: "arena";
  /** Kōri No Ryōiki (yuki.ts): todo el suelo es de hielo mientras lo sostengan estos Yuki. */
  helado?: string[];
  /** Un lugar de Kiri: su niebla es clara (medidores.ts, nieblaDelLugar; Ivan, 24-12-2026). */
  deKiri?: true;
  /** Lo que un Gigante ha destruido del lugar (gigante.ts). */
  derribados?: string[];
}

/** Lo que el motor sabe de la posición en un ataque. */
export interface Posicion {
  distancia?: number;
  espalda?: boolean;
}

// ---------------------------------------------------------------------------
// Geometría
// ---------------------------------------------------------------------------

/** Distancia contando la altura de cada uno. */
export const distanciaEntre = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
/** Distancia en el plano, sin la altura. */
export const distanciaPlana = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y);
const redondo = (n: number) => Math.round(n * 10) / 10;

export function dentroDe(p: Punto, e: ElementoMapa, margen = 0): boolean {
  if (e.contorno && margen < 0.1) return dentroDelContorno(p, e.contorno);
  if (e.ancho !== undefined || e.largo !== undefined) {
    return Math.abs(p.x - e.x) <= (e.ancho ?? 1) / 2 + margen && Math.abs(p.y - e.y) <= (e.largo ?? 1) / 2 + margen;
  }
  return distanciaPlana(p, e) <= (e.radio ?? 0.5) + margen;
}

/** Distancia de un punto al segmento a-b (a la altura de a: la sombra de quien está encima de algo). */
function aSegmento(p: Punto, a: Punto, b: Punto): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
  return distanciaEntre(p, { x: a.x + t * dx, y: a.y + t * dy, ...(a.z ? { z: a.z } : {}) });
}

const SOL: Record<DireccionSol, Punto> = { norte: { x: 0, y: 1 }, sur: { x: 0, y: -1 }, este: { x: 1, y: 0 }, oeste: { x: -1, y: 0 } };
const anchoDe = (e: ElementoMapa) => (e.ancho !== undefined || e.largo !== undefined ? Math.max(e.ancho ?? 1, e.largo ?? 1) / 2 : (e.radio ?? 0.5));

export const enCueva = (c: Combate, p: Punto | undefined): boolean => !!p && (c.mapa?.elementos ?? []).some((e) => (e.tipo === "cueva" && dentroDe(p, e)) || (e.aspecto === "roca" && enCupula(e, p)));
/** Sobre el suelo de hielo (suelo-hielo.ts), también el que cubre una parte del agua. */
export const enHielo = (c: Combate, p: Punto | undefined): boolean => !!p && !(p.z ?? 0) && ((!!c.mapa?.helado && !enLava(c, p)) || (c.mapa?.elementos ?? []).some((e) => e.tipo === "hielo" && dentroDe(p, e)));
export const enAgua = (c: Combate, p: Punto | undefined): boolean => !!p && !(p.z ?? 0) && !(enHielo(c, p) && !esferaEn(c, p)) && (((c.inundado ?? 0) >= 1 && !enCueva(c, p)) || (c.mapa?.elementos ?? []).some((e) => e.tipo === "agua" && dentroDe(p, e)) || !!esferaEn(c, p));

/** Altura de un cuerpo si Claude no dice otra (decisión mía). */
export const ALTURA_CUERPO = 1.7;
export interface SombraSol {
  de: string;
  desde: Punto;
  hasta: Punto;
  ancho: number;
  /** La de algo rectangular (muros, casas, montañas): sus cuatro esquinas, con su planta dentro. Entonces `ancho` no cuenta. */
  puntos?: Punto[];
  /** Si es la de un cuerpo, de quién. */
  cuerpo?: string;
}

/** Hacia dónde cae la sombra de algo de 1 m de alto y cuánto mide; null si no hay sol. */
export function direccionDeSombra(c: Combate): Punto | null {
  const m = c.escena?.momento;
  const sol = c.mapa?.sol;
  if (!sol || !m || m === "noche" || m === "sin_cielo") return null;
  const por = m === "dia" ? 1 : 3;
  return { x: -SOL[sol].x * por, y: -SOL[sol].y * por };
}

/** Cúpulas de viento, rayos o chakra: dejan pasar la luz (decisión de Claude). */
const SIN_SOMBRA = new Set<string>(["viento", "rayo", "chakra"]);
/** En una cueva del terreno (una cúpula de roca no se tapa el sol a sí misma). */
const bajoCueva = (c: Combate, p: Punto) => (c.mapa?.elementos ?? []).some((e) => e.tipo === "cueva" && dentroDe(p, e));

/** Dentro de un polígono convexo (el borde cuenta), giren sus esquinas hacia donde giren. */
export function enPoligono(p: Punto, puntos: Punto[]): boolean {
  let signo = 0;
  for (let i = 0; i < puntos.length; i++) {
    const [a, b] = [puntos[i]!, puntos[(i + 1) % puntos.length]!];
    const giro = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
    if (Math.abs(giro) < 1e-6) continue;
    if (signo && Math.sign(giro) !== signo) return false;
    signo = Math.sign(giro);
  }
  return true;
}

/** De un punto a una sombra, en metros (0 o menos: dentro). */
function aSombra(p: Punto, s: SombraSol): number {
  if (!s.puntos) return aSegmento(p, s.desde, s.hasta) - s.ancho;
  if (enPoligono(p, s.puntos)) return p.z ?? 0;
  return Math.min(...s.puntos.map((a, i) => aSegmento(p, a, s.puntos![(i + 1) % s.puntos!.length]!)));
}

/** El contorno de unos puntos, sin los que quedan dentro (cadena de Andrew). */
function contorno(puntos: Punto[]): Punto[] {
  const p = [...puntos].sort((a, b) => a.x - b.x || a.y - b.y);
  const media = (orden: Punto[]) => {
    const res: Punto[] = [];
    for (const q of orden) {
      while (res.length > 1 && (res.at(-1)!.x - res.at(-2)!.x) * (q.y - res.at(-2)!.y) - (res.at(-1)!.y - res.at(-2)!.y) * (q.x - res.at(-2)!.x) <= 1e-9) res.pop();
      res.push(q);
    }
    return res.slice(0, -1);
  };
  return [...media(p), ...media(p.reverse())];
}

/** Las sombras que echa el fuego en la oscuridad (luz.ts; Ivan, 23-12-2026). */
function sombrasDelFuego(c: Combate): SombraSol[] {
  const res: SombraSol[] = [];
  const echa = (de: string, p: Punto, ancho: number, altura: number, planta?: { ancho: number; largo: number }, cuerpo?: string) => {
    for (const { u, metros } of sombrasPorFuego(c, p, altura)) {
      const punta = (m: number) => ({ x: redondo(p.x + u.x * m), y: redondo(p.y + u.y * m) });
      const base = { de, desde: { ...p }, ...(cuerpo ? { cuerpo } : {}) };
      if (!planta) {
        res.push({ ...base, hasta: punta(metros + ancho), ancho });
        continue;
      }
      const [mx, my] = [planta.ancho / 2, planta.largo / 2];
      const esquinas = [[-mx, -my], [mx, -my], [mx, my], [-mx, my]].map(([x, y]) => ({ x: p.x + x!, y: p.y + y! }));
      res.push({ ...base, hasta: punta(metros), ancho, puntos: contorno([...esquinas, ...esquinas.map((q) => ({ x: q.x + u.x * metros, y: q.y + u.y * metros }))]).map((q) => ({ x: redondo(q.x), y: redondo(q.y) })) });
    }
  };
  for (const e of c.mapa?.elementos ?? []) {
    if (e.aspecto === "fuego" || esHoguera(e)) continue;
    const sitio = { x: e.x, y: e.y };
    if (e.tipo === "cupula" && !SIN_SOMBRA.has(e.aspecto ?? "")) echa(e.nombre, sitio, e.radio ?? 1, e.altura ?? e.radio ?? 1);
    if (e.tipo !== "obstaculo" || !e.altura) continue;
    echa(e.nombre, sitio, anchoDe(e), e.altura, e.ancho !== undefined || e.largo !== undefined ? { ancho: e.ancho ?? 1, largo: e.largo ?? 1 } : undefined);
  }
  for (const p of c.participantes) if (p.pos && p.vida > 0 && !p.sumergido) echa(p.nombre, p.pos, 0.3, p.altura ?? ALTURA_CUERPO, undefined, p.nombre);
  return res;
}

/** Las sombras que echan obstáculos y cuerpos con el sol (de día, como su altura; al amanecer y al anochecer, el triple) y, a oscuras, con el fuego. */
export function sombrasDelSol(c: Combate): SombraSol[] {
  const d = direccionDeSombra(c);
  const delFuego = sombrasDelFuego(c);
  if (!d) return delFuego;
  const sombra = (de: string, x: number, y: number, ancho: number, altura: number, cuerpo?: string, z?: number): SombraSol => {
    const cae = (k: number) => k * altura + Math.sign(k) * ancho;
    return { de, desde: { x, y, ...(z ? { z } : {}) }, hasta: { x: redondo(x + cae(d.x)), y: redondo(y + cae(d.y)) }, ancho, ...(cuerpo ? { cuerpo } : {}) };
  };
  // Un rectángulo la echa con su forma: su planta, alargada hacia ese lado lo que mide de alto.
  const deRectangulo = (e: ElementoMapa): SombraSol => {
    const [mx, my] = [(e.ancho ?? 1) / 2, (e.largo ?? 1) / 2];
    const [cx, cy] = [d.x * e.altura!, d.y * e.altura!];
    const [x0, x1, y0, y1] = [e.x - mx + Math.min(0, cx), e.x + mx + Math.max(0, cx), e.y - my + Math.min(0, cy), e.y + my + Math.max(0, cy)].map(redondo) as [number, number, number, number];
    return {
      de: e.nombre,
      desde: { x: e.x, y: e.y },
      hasta: { x: redondo(e.x + cx + Math.sign(d.x) * mx), y: redondo(e.y + cy + Math.sign(d.y) * my) },
      ancho: d.x ? my : mx,
      puntos: [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }],
    };
  };
  // Una cúpula es redonda por arriba: su punta se queda más corta que la de una columna igual de alta.
  const deCupula = (e: ElementoMapa): SombraSol => {
    const r = e.radio ?? 1;
    const largo = Math.hypot(r, Math.hypot(d.x, d.y) * (e.altura ?? r)) - r;
    return { de: e.nombre, desde: { x: e.x, y: e.y, ...(e.base ? { z: e.base } : {}) }, hasta: { x: redondo(e.x + Math.sign(d.x) * largo), y: redondo(e.y + Math.sign(d.y) * largo) }, ancho: r };
  };
  const deObstaculos = (c.mapa?.elementos ?? [])
    .filter((e) => (e.tipo === "obstaculo" ? (e.altura ?? 0) > 0 : e.tipo === "cupula" && !SIN_SOMBRA.has(e.aspecto ?? "")) && !bajoCueva(c, e))
    .map((e) => (e.tipo === "cupula" ? deCupula(e) : e.ancho !== undefined || e.largo !== undefined ? deRectangulo(e) : sombra(e.nombre, e.x, e.y, e.radio ?? 0.5, e.altura ?? 0)));
  const deCuerpos = c.participantes
    .filter((p) => p.pos && p.vida > 0 && !p.sumergido && !enCueva(c, p.pos))
    .map((p) => sombra(p.nombre, p.pos!.x, p.pos!.y, 0.3, p.altura ?? ALTURA_CUERPO, p.nombre, p.pos!.z));
  // Donde Hiru To Yoru hace de noche no hay sol (cielo.ts).
  return [...[...deObstaculos, ...deCuerpos].filter((s) => momentoEn(c, s.desde) !== "noche"), ...delFuego];
}

/** ¿Está ese punto en una sombra (marcada o del sol)? Sin contar la del propio cuerpo. Devuelve su nombre. */
export function sombraEn(c: Combate, p: Punto, sinLaDe?: string): string | null {
  const marcada = (c.mapa?.elementos ?? []).find((e) => e.tipo === "sombra" && dentroDe(p, e, 0.5));
  if (marcada) return marcada.nombre;
  const delSol = sombrasDelSol(c).find((s) => (!s.cuerpo || s.cuerpo !== sinLaDe) && aSombra(p, s) <= 0.5);
  return delSol ? `sombra de ${delSol.de}` : null;
}

/** Dentro de una sombra del terreno (marcada o de un obstáculo), sin contar la de los cuerpos. */
export const enSombraDelTerreno = (c: Combate, p: Punto): boolean =>
  (c.mapa?.elementos ?? []).some((e) => e.tipo === "sombra" && dentroDe(p, e)) || sombrasDelSol(c).some((s) => !s.cuerpo && aSombra(p, s) <= 0);

/** El obstáculo que corta la línea recta entre dos puntos (sin contar el que tenga a uno de ellos dentro o encima, ni los que quedan por debajo de la línea). */
export function obstaculoEntre(c: Combate, a: Punto, b: Punto, sinContar?: (e: ElementoMapa) => boolean): ElementoMapa | null {
  const d = distanciaEntre(a, b);
  if (d < 0.5) return null;
  for (const e of c.mapa?.elementos ?? []) {
    if (e.tipo !== "obstaculo" || sinContar?.(e)) continue;
    // La línea pasa lejos: no hace falta recorrerla.
    const alcanza = e.ancho !== undefined || e.largo !== undefined ? Math.hypot(e.ancho ?? 1, e.largo ?? 1) / 2 : (e.radio ?? 0.5);
    if (aSegmento({ x: e.x, y: e.y }, { x: a.x, y: a.y }, b) > alcanza + 0.01 || dentroDe(a, e) || dentroDe(b, e)) continue;
    for (let s = 0.25; s < d; s += 0.25) {
      const k = s / d;
      const z = (a.z ?? 0) + ((b.z ?? 0) - (a.z ?? 0)) * k;
      if ((z <= 0 || z < alturaDe(e)) && dentroDe({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }, e)) return e;
    }
  }
  // Dentro de un agujero, una grieta o un cráter tapa el borde.
  return bordeEntre(sinContar ? (c.mapa?.elementos ?? []).filter((e) => !sinContar(e)) : (c.mapa?.elementos ?? []), a, b);
}

/** Las cúpulas de jutsu que tienen dentro ese punto. */
export const cupulasDe = (c: Combate, p: Punto | undefined): ElementoMapa[] => (p ? (c.mapa?.elementos ?? []).filter((e) => enCupula(e, p)) : []);

/** La cúpula que separa dos puntos: con uno dentro y otro fuera, o en medio de los dos. Con los dos dentro, no estorba. */
export function cupulaEntre(c: Combate, a: Punto, b: Punto, sinContar?: (e: ElementoMapa) => boolean): ElementoMapa | null {
  const d = distanciaEntre(a, b);
  const pasos = Math.ceil(d / 0.25);
  for (const e of c.mapa?.elementos ?? []) {
    if (e.tipo !== "cupula" || sinContar?.(e)) continue;
    const de = enCupula(e, a);
    const hasta = enCupula(e, b);
    if (de !== hasta) return e;
    if (de) continue;
    for (let i = 1; i < pasos; i++) {
      const k = i / pasos;
      if (enCupula(e, { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: (a.z ?? 0) + ((b.z ?? 0) - (a.z ?? 0)) * k })) return e;
    }
  }
  return null;
}

/** Lo que lanzó quien hizo la cúpula antes de levantarla ya ha salido; lo de después, no sale (Ivan, 23-12-2026). */
export const salioAntes = (c: Combate, e: ElementoMapa, t: TecnicaLanzada): boolean =>
  (c.pendientes ?? []).some((x) => x.tecnica === t && x.atacante === e.jutsu?.de && (x.id ?? Infinity) <= (e.jutsu.tras ?? 0));

/** Los muros y las cúpulas que no paran esa técnica: los muros suyos de ahora mismo, la cúpula que levantó después de lanzarla y, a la embestida de Sanhebi, lo que no es de materia. */
const noLePara = (c: Combate, atq: Participante, t: TecnicaLanzada) => {
  const suyo = deAhoraDe(c, atq.nombre);
  return (e: ElementoMapa): boolean => (e.tipo === "cupula" ? salioAntes(c, e, t) : suyo(e)) || (!!e.jutsu && embisteA(t, e.jutsu.id)) || cubiertoPorOla(t, e);
};

// ---------------------------------------------------------------------------
// Escenario y movimiento
// ---------------------------------------------------------------------------

/** El momento del día para alguien: dentro de una cueva no hay cielo. */
export const momentoDe = (c: Combate | undefined, p: Participante): MomentoEscena | undefined =>
  c && enCueva(c, p.pos) ? "sin_cielo" : c && momentoEn(c, p.pos);
/** Bajo el agua: toda la escena, o él si se ha sumergido. */
export const bajoElAguaDe = (c: Combate | undefined, p: Participante): boolean => !!c?.escena?.bajoElAgua || !!p.sumergido || !!p.esfera || (!!c && !!esferaEn(c, p.pos));

/** Hacia dónde mira: el último al que se dirigió o, si no, el rival más cerca. */
export function miraA(c: Combate, p: Participante): Punto | null {
  if (!p.pos) return null;
  if (p.mira) return p.mira;
  const rivales = c.participantes.filter((x) => x.pos && x !== p && delBandoPJ(c, x) !== delBandoPJ(c, p));
  const cerca = rivales.sort((a, b) => distanciaEntre(p.pos!, a.pos!) - distanciaEntre(p.pos!, b.pos!))[0];
  return cerca?.pos ? { x: cerca.pos.x - p.pos.x, y: cerca.pos.y - p.pos.y } : null;
}

/** Que mire hacia ese punto. */
export function mirarA(p: Participante, a: Punto | undefined): void {
  if (!p.pos || !a || distanciaPlana(p.pos, a) < 0.01) return;
  p.mira = { x: a.x - p.pos.x, y: a.y - p.pos.y };
}

/** Distancia y espalda entre atacante y objetivo, si los dos están en el plano. */
export function posicionEntre(c: Combate, atq: Participante, obj: Participante): Posicion {
  if (!atq.pos || !obj.pos) return {};
  const distancia = redondo(distanciaEntre(atq.pos, obj.pos));
  const m = miraA(c, obj);
  let espalda = false;
  if (m && distancia > 0) {
    const hacia = { x: atq.pos.x - obj.pos.x, y: atq.pos.y - obj.pos.y };
    const cos = (m.x * hacia.x + m.y * hacia.y) / (Math.hypot(m.x, m.y) * Math.hypot(hacia.x, hacia.y));
    espalda = cos < Math.cos((135 * Math.PI) / 180);
  }
  return { distancia, ...(espalda ? { espalda } : {}) };
}

export interface Colocacion {
  nombre: string;
  x: number;
  y: number;
  /** Altura de su cuerpo en metros, si no es 1,7 (Gigante, animal, niño). */
  altura?: number;
  /** Metros sobre el suelo. Sin decirlo, sobre un obstáculo está encima; 0, dentro de él (una casa). */
  alto?: number;
}

/** Coloca a los participantes y, si se pasa, pone el terreno (lo sustituye entero). */
export function prepararEscenario(
  c: Combate,
  datos: { posiciones?: Colocacion[]; elementos?: ElementoMapa[]; sol?: DireccionSol | null; lugar?: { nombre: string; elementos: number }; suelo?: "arena"; /** Kiri: niebla por defecto (Ivan, 23-12-2026). */ niebla?: boolean },
): { motivo: string } | { resumen: string[] } {
  for (const x of datos.posiciones ?? []) if (!buscarParticipante(c, x.nombre)) return { motivo: `«${x.nombre}» no está en el combate.` };
  // Lo que han puesto los jutsus sigue ahí aunque cambie el terreno (terreno.ts).
  // El agua que sigue ahí, sigue helada (suelo-hielo.ts).
  const nuevos = datos.elementos?.filter((e) => !sobraEnEscenario(e)).map((e) => (e.tipo === "agua" && c.mapa?.elementos.some((h) => h.deAgua && !h.contorno && h.nombre === e.nombre && h.x === e.x && h.y === e.y) ? { ...e, tipo: "hielo" as const, deAgua: true as const } : e));
  const trozos = (c.mapa?.elementos ?? []).filter((h) => h.contorno && nuevos?.some((e) => e.tipo === "agua" && h.nombre === `Hielo de ${e.nombre}` && dentroDe(h, e)));
  const mapa: Mapa = { elementos: nuevos ? [...nuevos, ...trozos, ...(c.mapa?.elementos ?? []).filter((e) => e.jutsu)] : (c.mapa?.elementos ?? []), ...(c.mapa?.sol ? { sol: c.mapa.sol } : {}) };
  if (datos.elementos) {
    if (datos.lugar) {
      mapa.lugar = datos.lugar.nombre;
      mapa.delLugar = datos.lugar.elementos;
    }
  } else if (c.mapa?.lugar) {
    mapa.lugar = c.mapa.lugar;
    mapa.delLugar = c.mapa.delLugar;
    if (c.mapa.derribados) mapa.derribados = c.mapa.derribados;
  }
  // El suelo es del sitio: al cambiar el terreno, el que se diga.
  const suelo = datos.suelo ?? (datos.elementos ? undefined : c.mapa?.suelo);
  if (suelo) mapa.suelo = suelo;
  if (c.mapa?.helado) mapa.helado = c.mapa.helado;
  if (datos.sol === null) delete mapa.sol;
  else if (datos.sol) mapa.sol = datos.sol;
  // En Kiri hay niebla al llegar al sitio; si el narrador la levanta después (cambiar_escena), no vuelve sola.
  if (c.mapa && datos.lugar && datos.lugar.nombre !== c.mapa.lugar) dejarSatetsu(c);
  if (datos.niebla && !c.escena?.niebla && (!datos.lugar || datos.lugar.nombre !== c.mapa?.lugar)) c.escena = { ...c.escena, niebla: "niebla_clara" };
  if (datos.niebla || (!datos.elementos && c.mapa?.deKiri)) mapa.deKiri = true;
  c.mapa = mapa;
  // La que ya había marcado el narrador es la misma.
  if (c.escena?.niebla) c.escena = { ...c.escena, niebla: nieblaDelLugar(c, c.escena.niebla) };
  for (const x of datos.posiciones ?? []) {
    const p = buscarParticipante(c, x.nombre)!;
    p.pos = x.alto === undefined ? enElBorde(mapa.elementos, encimaDe(mapa.elementos, { x: x.x, y: x.y })) : x.alto > 0 ? asentar(mapa.elementos, { x: x.x, y: x.y, z: x.alto }) : { x: x.x, y: x.y };
    if (x.altura && x.altura > 0) p.altura = x.altura;
    delete p.mira;
    if (!enAgua(c, p.pos)) delete p.sumergido;
  }
  colocarNinken(c, (datos.posiciones ?? []).map((x) => x.nombre));
  // Si ha cambiado el terreno y ya no tiene dónde apoyarse, está en el suelo.
  if (datos.elementos) for (const p of c.participantes) if (p.pos?.z && !apoyoDe(mapa.elementos, p.pos)) p.pos = p.pos.z < 0 ? asentar(mapa.elementos, p.pos) : { x: p.pos.x, y: p.pos.y };
  const avisos = [...amainar(c), ...ajustarRyoiki(c), ...c.participantes.flatMap((p) => ajustarEscena(c, p))];
  if (datos.elementos?.some(sobraEnEscenario)) avisos.push("En los escenarios no hay hogueras: no se ha puesto. No la narres.");
  return { resumen: [...describirEscenario(c), ...avisos] };
}

/** Nadie empieza dentro de un agujero o una grieta: queda en el borde. */
const enElBorde = (elementos: ElementoMapa[], p: Punto): Punto => (huecoEn(elementos, p) ? asentar(elementos, { x: p.x, y: p.y }) : p);

/** Una nube con la forma de lo que se toca (vapor.ts), por la caja que ocupa. */
export const dondeEsta = (contorno: Punto[]): string => {
  const [xs, ys] = [contorno.map((p) => p.x), contorno.map((p) => p.y)];
  return `donde se tocan, entre (${Math.min(...xs)}, ${Math.min(...ys)}) y (${Math.max(...xs)}, ${Math.max(...ys)})`;
};

/**
 * Lo que el narrador ve del escenario: quién está dónde, a qué distancia del PJ y qué hay.
 * breve (cada turno, para ahorrar): un lugar de la biblioteca va por su nombre y solo con lo
 * que se le añadió, y las sombras del sol no se listan (las mide el motor).
 */
export function describirEscenario(c: Combate, opciones: { breve?: boolean } = {}): string[] {
  if (!c.mapa) return [];
  llevarPegados(c);
  const pj = c.participantes.find((p) => p.esPJ);
  const lineas = c.participantes.map((p) => {
    if (!p.pos) return `${p.nombre}: sin colocar.`;
    const sombra = sombraEn(c, p.pos, p.nombre);
    const sitio = [
      ...cupulasDe(c, p.pos).map((e) => `dentro de ${e.nombre}`),
      (c.mapa?.elementos ?? []).some((e) => e.tipo === "cueva" && dentroDe(p.pos!, e)) ? "en la cueva" : "",
      enArena(c, p.pos) && c.mapa!.suelo !== "arena" ? "sobre arena" : "",
      barroEn(c, p.pos).length && !enVuelo(p) ? "en el barro" : "",
      enHielo(c, p.pos) && !enVuelo(p) ? "sobre el hielo" : "",
      enLava(c, p.pos) && !enVuelo(p) ? "en la lava" : "",
      esferaEn(c, p.pos) ? `sumergido en la ${esferaEn(c, p.pos)!.nombre.replace(/^E/, "e")}` : enAgua(c, p.pos) ? `${p.sumergido ? "sumergido" : "sobre el agua"}${medidaDelAgua(c, p.pos)}` : "",
      sombra ? `en ${sombra}` : "",
      p.cayendo && !enVuelo(p) ? `cayendo${p.cayendo.de ? ` por ${p.cayendo.de}` : ""}, lleva ${p.cayendo.metros} m` : fraseApoyo(c, p.pos),
      enVuelo(p) ? "volando" : "",
    ].filter(Boolean);
    const aPJ = pj?.pos && p !== pj ? `, a ${redondo(distanciaEntre(p.pos, pj.pos))} m de ${pj.nombre}` : "";
    return `${p.nombre}: (${redondo(p.pos.x)}, ${redondo(p.pos.y)})${aPJ}${sitio.length ? ` (${sitio.join(", ")})` : ""}.`;
  });
  const breve = !!opciones.breve;
  const kanji = c.mapa.elementos.filter((e) => e.nombre.startsWith(MURO_KANJI));
  // La lava de un lugar se repite siempre, para que nadie se meta en ella sin querer.
  const lava = breve && c.mapa.lugar ? c.mapa.elementos.slice(0, c.mapa.delLugar ?? 0).filter((e) => e.tipo === "lava") : [];
  const huecos = breve && c.mapa.lugar ? c.mapa.elementos.slice(0, c.mapa.delLugar ?? 0).filter((e) => e.hondo) : [];
  const propios = (breve && c.mapa.lugar ? c.mapa.elementos.slice(c.mapa.delLugar ?? 0) : c.mapa.elementos).filter((e) => !kanji.includes(e));
  const terreno = propios.map(
    (e) =>
      `${e.nombre} (${e.tipo}) en (${e.x}, ${e.y})${e.radio !== undefined ? `, radio ${e.radio}` : ""}${e.ancho !== undefined || e.largo !== undefined ? `, ${e.ancho ?? 1} × ${e.largo ?? 1}` : ""}${e.altura ? `, ${e.altura} m de alto` : ""}${e.hondo ? `, ${e.aspecto}, ${e.hondo} m de profundidad` : ""}${e.jutsu?.resistencia !== undefined ? `, ${e.jutsu.resistencia} de Resistencia` : ""}${e.jutsu?.turnos ? `, ${e.jutsu.turnos} turno${e.jutsu.turnos > 1 ? "s" : ""} más` : ""}`,
  );
  const sombras = (breve ? [] : sombrasDelSol(c)).map((s) => `${s.cuerpo ? "cuerpo de " : ""}${s.de} hasta (${s.hasta.x}, ${s.hasta.y})`);
  if (!breve) sombras.push(...sombrasDeHilos(c).map((s) => `${s.de} de (${redondo(s.desde.x)}, ${redondo(s.desde.y)}) a (${redondo(s.hasta.x)}, ${redondo(s.hasta.y)})`));
  const trampas = (c.trampas ?? []).map(
    (t) => `n.º ${t.id} ${t.nombre} de ${t.dueño} en (${t.x}, ${t.y}), radio ${t.radio}, ${cuandoSalta(t)}${t.vista ? ", a la vista" : ""}`,
  );
  const medidas = (e: ElementoMapa) => (e.radio !== undefined ? `radio ${e.radio}` : `${e.ancho ?? 1} × ${e.largo ?? 1}`);
  return [
    ...lineas,
    ...(lava.length ? [`Lava (quema a quien la pisa o la cruza; rodéala con mover a un punto): ${lava.map((e) => `${e.nombre} en (${e.x}, ${e.y}), ${medidas(e)}`).join("; ")}.`] : []),
    ...(huecos.length ? [`Huecos del suelo (se saltan si caben en Velocidad/4 m, se rodean o se baja por ellos; un Empuje puede tirar a alguien dentro): ${huecos.map((e) => `${e.nombre} en (${e.x}, ${e.y}), ${medidas(e)}, ${e.hondo} m de profundidad`).join("; ")}.`] : []),
    ...(c.mapa.lugar ? [`Lugar: ${c.mapa.lugar}${breve ? " (su terreno lo tiene el motor)" : ""}.`] : []),
    ...(c.mapa.helado ? [`Kōri No Ryōiki de ${c.mapa.helado.join(", ")}: todo el suelo es de hielo (las Velocidades las aplica el motor).`] : []),
    ...(c.mapa.suelo === "arena" ? ["Suelo de arena: a quien no es de Suna le frena (lo aplica el motor)."] : []),
    ...loQueExploran(c),
    ...(kanji.length ? [`${kanji.length} muros con kanji de 10 m de alto, a 90 m alrededor de quien lanzó Tenkkenro.`] : []),
    ...(breve && c.mapa.sol ? [`Sol al ${c.mapa.sol}: las sombras las mide el motor.`] : []),
    ...(c.mapa.derribados?.length ? [`Destruido: ${c.mapa.derribados.join(", ")}.`] : []),
    ...(terreno.length ? [`Terreno${breve && c.mapa.lugar ? " añadido" : ""}: ${terreno.join("; ")}.`] : []),
    ...(sombras.length ? [`Sombras${c.mapa.sol && direccionDeSombra(c) ? ` del sol (${c.mapa.sol})` : " del fuego"}: ${sombras.join("; ")}.`] : []),
    ...(c.clavadas?.length ? [`Armas clavadas o en el suelo (herramienta: detonar, tirar_hilo, soltar_hilo, coger_hilo o recoger, con su número): ${c.clavadas.map((k) => `n.º ${k.id} ${describirClavada(k)}${k.hiloVisto === false ? " (con un hilo que el PJ no ha visto: no lo cuentes)" : ""}`).join("; ")}.`] : []),
    ...(c.zonas ?? []).filter((z) => z.sitios?.length).map((z) => `${z.lava ? "Lava" : z.aceite ? "Aceite en llamas" : "En llamas"} (${z.tecnica}, ${z.turnos} turno${z.turnos > 1 ? "s" : ""} más): ${z.sitios!.map((s) => `${s.radio} m alrededor de (${redondo(s.x)}, ${redondo(s.y)})${s.huecos ? `, apagado por el agua en ${s.huecos.length} sitio${s.huecos.length > 1 ? "s" : ""}: ${s.huecos.map((h) => (h.puntos ? "la franja que ha barrido" : `(${redondo(h.x)}, ${redondo(h.y)})`)).join(", ")}` : ""}`).join("; ")}.`),
    ...(c.nubes ?? []).filter((n) => n.centro).map((n) => `${n.tecnica}: ${n.tipo === "humo" ? "humo" : n.tipo === "niebla_clara" ? "niebla clara" : "niebla densa"} ${n.contorno ? dondeEsta(n.contorno) : `en ${n.radio} m alrededor de (${n.centro!.x}, ${n.centro!.y})`}${n.turnos === null ? "" : `, ${n.turnos} turno${n.turnos > 1 ? "s" : ""} más`}.`),
    ...(trampas.length ? [`Trampas (solo tú las ves todas): ${trampas.join("; ")}.`] : []),
  ];
}

/** «subido a Roca 1, a 3 m de alto» o «agarrado a Muralla oeste, a 7 m de alto»; vacío en el suelo. */
export function fraseApoyo(c: Combate, p: Punto | undefined): string {
  if (p?.z && p.z < 0) return fraseHueco(c.mapa?.elementos ?? [], p);
  const a = p ? apoyoDe(c.mapa?.elementos ?? [], p) : null;
  return a ? `${a.encima ? "subido a" : "agarrado a"} ${a.elemento.nombre}, a ${redondo(p!.z!)} m de alto` : p?.z ? `a ${redondo(p.z)} m de alto` : "";
}

/** Metros de hueco que salta sin bajar: Velocidad/4 (normas 6.2); con el Kōri Shunpō, lo que corre en un segundo (yuki.ts). */
export const saltoDe = (p: Participante, c?: Combate) => (p.shunpo !== undefined ? metrosPorSegundo(p, c) : Math.max(0, p.cuerpoActual.velocidad) / 4);

/** La ruta de alguien hasta un punto: trepando o rodeando, la más corta (ruta.ts). */
export const rutaDe = (c: Combate, p: Participante, hasta: Punto): Ruta =>
  rutaEntre(terrenoDe(c, p), p.pos!, hasta, { salto: saltoDe(p, c), vuela: enVuelo(p) });

/** « trepando 10 m», « bajando 3 m», « rodeando lo que hay en medio»; vacío si va recto y llano. */
function comoVa(ruta: Ruta): string {
  const { sube, baja } = desnivel(ruta);
  const fin = ruta.puntos[ruta.puntos.length - 1]!;
  const rodea = ruta.metros - sube - baja > distanciaPlana(ruta.puntos[0]!, fin) + 0.1;
  const partes = [sube ? `trepando ${sube} m` : "", baja ? `bajando ${baja} m` : "", rodea ? "rodeando lo que hay en medio" : ""].filter(Boolean);
  return partes.length ? `, ${partes.join(", ")}` : "";
}

/** Metros que se mueve en un segundo: Velocidad/2 (normas 6.2); con el combate, según la arena o el barro que pise y lo que corra por el hielo (arena.ts, barro.ts, yuki.ts). */
export const metrosPorSegundo = (p: Participante, c?: Combate) => Math.min(frenoDeArena(c, p), frenoDeBarro(c, p)) * metrosEnFirme(p) + velocidadEnHielo(c, p) / 2;
const metrosEnFirme = (p: Participante) =>
  p.invocacion?.metros ?? Math.max(0, velocidadDeGigante(p) ?? velocidadDeLobo(p) ?? p.efectos.find((e) => e.nombre === VOLANDO && e.origen === PLATAFORMA)?.valor ?? p.cuerpoActual.velocidad) / 2;

const porElSuelo = (c: Combate, p: Participante) => (frenoDeBarro(c, p) < 1 && frenoDeBarro(c, p) <= frenoDeArena(c, p) ? ", frenado por el barro" : frenoDeArena(c, p) < 1 ? ", frenado por la arena" : velocidadEnHielo(c, p) ? `, +${velocidadEnHielo(c, p)} por el hielo` : "");

/**
 * Mover a alguien: hacia otro (se queda a 1 m), lejos de otro, o a un punto. Gasta los
 * segundos que diga (de los 3 del turno) y avanza como mucho Velocidad/2 por segundo.
 * Lo que hay en medio se trepa o se rodea, lo que sea más corto (Ivan, 22-12-2026). «hacia» vale
 * también con un obstáculo del mapa: se sube a él, o hasta donde llegue por su pared.
 */
export function mover(
  c: Combate,
  nombre: string,
  datos: { hacia?: string; alejarse_de?: string; punto?: Punto; metros?: number; segundos: number; sumergirse?: boolean },
  rng?: Aleatorio,
): { motivo: string } | { resumen: string } {
  const p = buscarParticipante(c, nombre);
  if (!p) return { motivo: `«${nombre}» no está en el combate.` };
  if (!p.pos) return { motivo: `${p.nombre} no está colocado: primero escenario.` };
  // Shichishou: cambia dónde va a caer, sin gastar movimiento.
  if (p.cayendo && p.aterriza?.recoloca) {
    const q = datos.punto ?? buscarParticipante(c, datos.hacia ?? datos.alejarse_de ?? "")?.pos;
    const va = q && recolocarse(c, p, datos.alejarse_de && !datos.punto ? { x: 2 * p.pos.x - q.x, y: 2 * p.pos.y - q.y } : q);
    if (va) return { resumen: va };
  }
  // A quien mueve otro (Shihai No Enshuu, Sunekosuri) no le frena estar inmóvil o caído.
  const quieto = loMuevenOtros(p) ? null : motivoNoSeMueve(p) ?? motivoUnido(p) ?? motivoHuracan(c, p);
  if (quieto) return { motivo: quieto };
  const seg = Math.floor(datos.segundos);
  // Cayendo, lo primero es agarrarse (huecos.ts); si luego no llega a donde quería, no ha gastado nada.
  if (p.cayendo && !enVuelo(p) && !loMuevenOtros(p)) {
    const antes = { pos: p.pos, cayendo: p.cayendo, defendidos: p.defendidos };
    const seLibra = librarseDeLaCaida(p);
    if (!seLibra) return { motivo: `${p.nombre} está cayendo y no le queda movimiento para agarrarse.` };
    const r = mover(c, nombre, datos, rng);
    if ("resumen" in r) return { resumen: `${seLibra} ${r.resumen}` };
    Object.assign(p, antes);
    return r;
  }
  const libres = movimientosLibres(p);
  if (seg < 1 || seg > libres) return { motivo: `A ${p.nombre} le quedan ${libres} de ${p.aturdido ? "su única acción de movimiento del turno, porque está aturdido" : "las 3 acciones de movimiento del turno"} (moverse un segundo, esquivar y bloquear gastan 1 cada una${p.segundosPerdidos ? `; sigue inmovilizado ${p.segundosPerdidos} s` : ""}).` };
  const max = redondo(seg * metrosPorSegundo(p, c));
  const otro = datos.hacia ?? datos.alejarse_de;
  // Hacia quien no ha descubierto, va adonde lo vio (oculto.ts).
  const quien = otro ? buscarParticipante(c, otro) : null;
  const ref = quien && { nombre: quien.nombre, pos: dondeLoCree(p, quien) };
  const cosa = datos.hacia && !ref ? obstaculoLlamado(c, datos.hacia, p.pos) : null;
  if (otro && !ref?.pos && !cosa) return { motivo: `«${otro}» no está colocado en el combate.` };
  const elementos = terrenoDe(c, p);
  let ruta: Ruta;
  if (datos.punto) {
    ruta = rutaDe(c, p, datos.punto.z ? asentar(elementos, datos.punto) : encimaDe(elementos, datos.punto));
  } else if (cosa) {
    ruta = recortarRuta(rutaDe(c, p, encimaDe(elementos, { x: cosa.x, y: cosa.y })), datos.metros !== undefined ? Math.min(datos.metros, max) : max);
  } else if (ref?.pos) {
    const d = distanciaEntre(p.pos, ref.pos);
    const ux = d ? (ref.pos.x - p.pos.x) / d : 1;
    const uy = d ? (ref.pos.y - p.pos.y) / d : 0;
    const signo = datos.hacia ? 1 : -1;
    const metros = datos.metros ?? max;
    if (metros > max + 0.05) return { motivo: `${p.nombre} se mueve ${redondo(metrosPorSegundo(p, c))} m por segundo (Velocidad ${p.cuerpoActual.velocidad} / 2${porElSuelo(c, p)}): en ${seg} s llega a ${max} m, no a ${redondo(metros)}.` };
    if (datos.hacia) {
      const entera = rutaDe(c, p, ref.pos);
      ruta = recortarRuta(entera, Math.min(metros, Math.max(0, entera.metros - 1)));
    } else ruta = recortarRuta(rutaDe(c, p, encimaDe(elementos, { x: p.pos.x + signo * ux * metros, y: p.pos.y + signo * uy * metros })), metros);
  } else return { motivo: "Di hacia quién (hacia), de quién se aleja (alejarse_de) o a qué punto." };
  const metros = ruta.metros;
  if (metros > max + 0.05) {
    return { motivo: `${p.nombre} se mueve ${redondo(metrosPorSegundo(p, c))} m por segundo (Velocidad ${p.cuerpoActual.velocidad} / 2${porElSuelo(c, p)}): en ${seg} s llega a ${max} m, no a ${redondo(metros)}${comoVa(ruta)}.` };
  }
  const queda = finalDeRuta(elementos, ruta);
  const poca = datos.sumergirse ? motivoSumergirse(c, p, queda) : null;
  if (poca) return { motivo: poca };
  // Una cúpula cierra por todos lados: solo pasa quien la hizo. La que se echa sobre un rival acaba de cerrarse al terminar el turno.
  const cierra = cupulasDe(c, p.pos).find((e) => e.jutsu?.de !== p.nombre && !(e.jutsu?.encierra && e.jutsu.turno === c.turno) && [...ruta.puntos, queda].some((q) => !enCupula(e, q)));
  if (cierra) return { motivo: `${p.nombre} está dentro de ${cierra.nombre}: para salir tiene que romperla (objetivo «${cierra.nombre}», le quedan ${cierra.jutsu?.resistencia} de Resistencia).` };
  const niebla = loMuevenOtros(p) ? null : motivoNoSaleDeLaNiebla(c, p, queda);
  if (niebla) return { motivo: niebla };
  const lejos = motivoLejosDelDueño(c, p, queda);
  if (lejos) return { motivo: lejos };
  const desde = p.pos;
  p.pos = queda;
  llevarUnidos(c, p);
  const lleva = llevarAgarrados(c, p, desde);
  p.segundosMovidos = (p.segundosMovidos ?? 0) + seg;
  p.metrosMovidos = redondo((p.metrosMovidos ?? 0) + metros);
  if (ref?.pos && datos.hacia) mirarA(p, ref.pos);
  if (datos.sumergirse) p.sumergido = true;
  else if (datos.sumergirse === false || !enAgua(c, p.pos)) delete p.sumergido;
  const seLeVe = loMuevenOtros(p) ? null : moverseOculto(c, p);
  const pj = c.participantes.find((x) => x.esPJ);
  const aPJ = pj?.pos && pj !== p ? ` (a ${redondo(distanciaEntre(p.pos, pj.pos))} m de ${pj.nombre})` : "";
  // Tentai Kage va con quien la lanza: al moverse alguien, cambia quién queda dentro.
  alMoverse(c);
  if (c.auras?.length) for (const q of c.participantes) ajustarEscena(c, q);
  else if (p.deEscena || c.nubes?.some((n) => n.centro) || aOscuras(c, p.pos) || aOscuras(c, desde)) ajustarEscena(c, p);
  const derriba = [derribarAlPasar(c, p, ruta.puntos), ...resolverCaidas(c)].filter(Boolean).join(" ");
  // Trampas de rivales que pisa (trampas.ts); volando, pasa por encima.
  const alCruzar = enVuelo(p) || bajoTierra(p) ? [] : cruzarHilos(c, p, ruta.puntos, rng);
  const saltos = enVuelo(p) || bajoTierra(p) ? [] : [...alCruzar, ...pisarTrampas(c, p, desde, rng)];
  // Proyectiles y franjas que cruza por el camino (Ivan, 22-12-2026).
  const cruza = cruzar(c, p, alCruzar.some((s) => !s.vista) ? hastaElHilo(ruta.puntos, p.pos) : ruta.puntos);
  const quema = quemarAlPasar(c, p, ruta.puntos.length > 1 ? hastaElHilo(ruta.puntos, p.pos) : ruta.puntos);
  const seHunde = hundirseEnBarro(c, p);
  // «Mientras permanece inmóvil» (Kakuremino): al moverse se pierde.
  const pierde = p.mantenidas.filter((m) => (m.efectos ?? []).some((e) => /mientras permanece inmovil/.test(normal(e.tipo))));
  for (const m of pierde) desactivarMantenida(p, m.id);
  // Normas 13.5: si se alejan más de lo que el otro avanza en un segundo (y del cuerpo a cuerpo),
  // el entablado se rompe y los dos pasan 1 turno sin poder entablar (Ivan, 20-12-2026).
  const porHielo = saltarPorHielo(c, p, desde, metros);
  let rompe = "";
  const pareja = p.entablado ? buscarParticipante(c, p.entablado) : null;
  if (pareja?.pos && distanciaEntre(p.pos, pareja.pos) > Math.max(2, metrosPorSegundo(pareja, c)) + 0.05) {
    for (const x of [p, pareja]) {
      x.entablado = null;
      x.ventajaEntablado = false;
      x.agarradoPor = null;
      x.cooldowns["ENTABLAR"] = 2;
    }
    rompe = ` Se rompe el entablado con ${pareja.nombre}: 1 turno sin poder entablar.`;
  }
  const llega = { ...p.pos };
  const imitan = imitarPasos(c, p, desde, rng);
  // Entre el humo o tras un obstáculo, los clones delatados vuelven a engañar (despiste.ts).
  const pierden = perderDeVista(c);
  return {
    resumen: `${p.nombre} se mueve hasta (${llega.x}, ${llega.y})${aPJ}${p.sumergido ? ", sumergido" : ""}, ${redondo(metros)} m en ${seg} s${comoVa(ruta)}.${fraseApoyo(c, llega) ? ` Queda ${fraseApoyo(c, llega)}.` : ""} Le quedan ${movimientosLibres(p)} s de movimiento este turno.${lleva}${pierde.length ? ` Al moverse deshace ${pierde.map((m) => m.nombre).join(", ")} (solo vale quieto).` : ""}${derriba ? ` ${derriba}` : ""}${saltos.length ? ` ${saltos.map((s) => s.resumen).join(" ")}` : ""}${cruza.length ? ` ${cruza.join(" ")}` : ""}${quema ? ` ${quema}` : ""}${seHunde ? ` ${seHunde}` : ""}${porHielo ? ` ${porHielo}` : ""}${rompe}${seLeVe ? ` ${seLeVe}` : ""}${pierden.length ? ` ${pierden.join(" ")}` : ""}${imitan.length ? ` ${imitan.join(" ")}` : ""}`,
  };
}

/** La ruta cortada donde lo ha parado un hilo. */
function hastaElHilo(puntos: Punto[], en: Punto): Punto[] {
  const i = puntos.findIndex((b, k) => {
    const a = puntos[k - 1];
    return !!a && distanciaEntre(a, en) + distanciaEntre(en, b) <= distanciaEntre(a, b) + 0.2;
  });
  return i < 0 ? puntos : [...puntos.slice(0, i), en];
}

/** El obstáculo con ese nombre; si varios empiezan así («Árbol»), el más cercano. */
export function obstaculoLlamado(c: Combate, nombre: string, desde: Punto): ElementoMapa | null {
  const n = normal(nombre).trim();
  const todos = [...(c.mapa?.elementos ?? []), ...(c.porLevantar ?? []).map((x) => x.elemento)].filter((e) => e.tipo === "obstaculo");
  return (
    todos.find((e) => normal(e.nombre) === n) ??
    todos.filter((e) => normal(e.nombre).startsWith(`${n} `)).sort((a, b) => distanciaPlana(a, desde) - distanciaPlana(b, desde))[0] ??
    null
  );
}

// ---------------------------------------------------------------------------
// Técnicas que dejan quieto (Ivan, 19-12-2026: «las técnicas que inmovilicen o requieran
// estar quieto se deberían aplicar»). A quien las sufre ya lo para el motor (Inmovilización,
// un control que le gana, el Abrazo; la Parálisis le baja la Velocidad). Aquí, a
// quien las usa, según su texto.
// ---------------------------------------------------------------------------

/** Mientras las mantiene no se mueve (hasta: solo hasta ese nivel). */
export const QUIETO_MIENTRAS_MANTIENE: Record<string, { hasta?: number }> = {
  AKIZ002R: {}, // Kyōdai Enketsu: «los dos deben quedarse inmóviles»
  TERU002R: {}, // Suiryūdan: «mientras lo controla debe quedarse completamente inmóvil»
  TERU203E: { hasta: 0 }, // Suiryū No Haha: con algún dragón mediano (dragones.ts)
  FUUT003R: {}, // Tatsumaki: «mientras está activo, el usuario no puede desplazarse»
  SUIT301E: {}, // Suirō: «el usuario no puede moverse ni retirar la mano»
  YIN001R: {}, // Sōtaishiki: «el usuario también queda con Velocidad 0 mientras lo mantiene»
  MAKI202E: {}, // Nanoshibari: «el usuario debe mantener el último sello»
  SHOK202E: {}, // Seikan Bakunen: «debe permanecer quieto manteniendo el último sello»
  AMAG303E: {}, // Jubokko: «debe permanecer inmóvil»
  SPBA302E: {}, // Senpō: Satsujin Namekuji: «debe permanecer quieto dentro del área»
  RAKA002R: {}, // Utsugi: «posición estática»
  GENMEI: { hasta: 2 }, // Meisai Gakure: «queda inmóvil» (nivel 3, a paso lento; 4, se mueve)
};

/** El turno en que las usa ya no se mueve más (antes, sí). */
export const QUIETO_AL_USARLA: Record<string, { hasta?: number; salvo?: string; texto: string }> = {
  NARA101B: { salvo: "NARA101E", texto: "mientras la sombra se desplaza no puede moverse de su sitio (Junbi lo evita)" },
  AKIZ001R: { texto: "el hermano que impulsa no puede desplazarse durante la ejecución" },
  ARAS302E: { texto: "dispara sin moverse del sitio" },
  AMAG003R: { texto: "debe permanecer inmóvil y concentrado al menos 1 turno" },
  MIRO303E: { texto: "el sellado se hace quieto y concentrado" },
  GENHAR: { hasta: 3, texto: "el usuario no puede moverse (hasta el nivel 4)" },
};

const quietaPorVariante = (nombre: string) => /karorisora/i.test(nombre); // Kyahakugai: «el usuario debe quedarse inmóvil»

/** Por qué no puede moverse ahora (inmovilizado, atrapado, una técnica suya), o null. */
export function motivoNoSeMueve(p: Participante): string | null {
  if (p.efectos.some((e) => e.nombre === "Inmovilización") || abrazoDe(p)) return `${p.nombre} está atrapado o inmovilizado: no se puede mover.`;
  const enIlusion = motivoClavado(p);
  if (enIlusion) return enIlusion;
  const piedra = motivoDePiedra(p) ?? motivoAlterado(p);
  if (piedra) return piedra;
  if (p.forcejea) return `${p.nombre} está empujando en un choque de jutsus: no se puede mover hasta que acabe (normas 13.7).`;
  const sin = p.efectos.find((e) => e.nombre === SIN_MOVERSE);
  if (sin) return `${p.nombre} no puede moverse todavía (${sin.tecnica}), aunque sí atacar.`;
  if (paralizadoDelTodo(p) || p.efectos.some((e) => e.nombre === APLASTADO || e.nombre === PARALIZADO)) return motivoInmovilizado(p);
  if (p.efectos.some((e) => e.nombre === "Encerrado")) return `${p.nombre} está encerrado en la carne: no se puede mover hasta romperla.`;
  if (p.cayendo && !p.cayendo.puede && !enVuelo(p)) return `${p.nombre} está cayendo: no se puede mover${p.cayendo.pared ? " hasta el turno siguiente, en el que puede agarrarse" : ""}. Con su acción puede usar una técnica que lo libre.`;
  if (p.agarradoPor) return `${p.nombre} está agarrado por ${p.agarradoPor} (Agarre del entablado): no se puede alejar.`;
  const rigida = p.armaduras?.find((x) => x.id === "KIDO202E");
  if (rigida) return `${p.nombre} no puede moverse con ${rigida.tecnica}: es un bloque duro. Puede quitársela (desactivar_tecnica).`;
  return motivoQuieto(p);
}

/** Atrapado o inmovilizado por otro: puede intentar liberarse (resistir_control con liberandose). */
export const puedeLiberarse = (p: Participante): boolean =>
  !p.agarradoPor && (p.efectos.some((e) => e.nombre === "Inmovilización") || !!clavado(p) || !!abrazoDe(p) || p.efectos.some((e) => e.nombre === EN_ILUSION && !!motivoDePiedra(p))) && !motivoQuieto(p) && !motivoAlterado(p);

/** Si una técnica suya no le deja moverse, el motivo. */
export function motivoQuieto(p: Participante): string | null {
  if (p.concentrado) return motivoConcentrado(p);
  if (p.invocacion?.clon?.medita) return `${p.nombre} medita y no se mueve (Bunshin Meisō).`;
  const expandido = motivoExpandido(p);
  if (expandido) return expandido;
  if (p.quieto) return `${p.nombre} no puede moverse este turno: ${p.quieto}.`;
  const m = p.mantenidas.find((x) => {
    const r = QUIETO_MIENTRAS_MANTIENE[x.id];
    return (r && !x.como && (r.hasta === undefined || (x.nivel ?? 0) <= r.hasta)) || quietaPorVariante(x.nombre);
  });
  return m ? `${p.nombre} mantiene ${m.nombre}, que no le deja moverse: tiene que deshacerla antes (desactivar_tecnica).` : null;
}

/** Al usar una técnica que deja quieto: ya no se mueve en lo que queda de turno. */
export function quedarseQuieto(p: Participante, t: TecnicaLanzada): string[] {
  const r = QUIETO_AL_USARLA[t.id];
  if (!r || (r.hasta !== undefined && t.nivel > r.hasta) || (r.salvo && (p.especialidades ?? []).includes(r.salvo))) return [];
  p.quieto = `${t.nombre}: ${r.texto}`;
  return [`${p.nombre} no se mueve en lo que queda de turno (${r.texto})`];
}

/**
 * El jugador mueve a su PJ tocando el mapa (Ivan, 20-12-2026: «que solo te permita mover en
 * el rango que pueda moverse»). Los segundos salen de la distancia (Velocidad/2 por segundo);
 * si no llega con los que le quedan, no se mueve. Lo demás, como `mover` (trampas, quieto).
 */
export function moverPJ(c: Combate, punto: Punto, rng?: Aleatorio): { motivo: string } | { resumen: string } {
  const p = c.participantes.find((x) => x.esPJ);
  if (!p?.pos) return { motivo: "Tu personaje no está colocado en el escenario." };
  if (p.vida <= 0) return { motivo: "Estás inconsciente." };
  const manda = motivoControlado(p);
  if (manda) return { motivo: manda };
  // Atrapado: el destino queda para cuando se libere este turno (Ivan, 20-12-2026).
  const siSeLibera = puedeLiberarse(p);
  const porSegundo = metrosPorSegundo(p, c);
  const quedan = movimientosLibres(p) - (p.cayendo ? 1 : 0);
  const elementos = terrenoDe(c, p);
  const destino = punto.z ? asentar(elementos, punto) : encimaDe(elementos, punto);
  const ruta = rutaDe(c, p, destino);
  const d = ruta.metros;
  if (d < 0.1) return { motivo: "Ya estás ahí." };
  const segundos = porSegundo > 0 ? Math.ceil(d / porSegundo - 1e-9) : Infinity;
  if (segundos > quedan) return { motivo: `Este turno llegas a ${redondo(quedan * porSegundo)} m como mucho${comoVa(ruta) ? ` y hasta ahí hay ${redondo(d)}${comoVa(ruta)}` : ""}.` };
  if (siSeLibera) {
    c.destinoPJ = { x: redondo(destino.x), y: redondo(destino.y), ...(destino.z ? { z: destino.z } : {}) };
    const resumen = `Si se libera este turno, ${p.nombre} quiere ir a (${c.destinoPJ.x}, ${c.destinoPJ.y}): el motor lo moverá solo al liberarse.`;
    c.movidoPJ = [...(c.movidoPJ ?? []).filter((l) => !l.startsWith("Si se libera")), resumen];
    return { resumen };
  }
  const r = mover(c, p.nombre, { punto: { x: redondo(destino.x), y: redondo(destino.y), ...(destino.z ? { z: destino.z } : {}) }, segundos }, rng);
  if ("resumen" in r) c.movidoPJ = [...(c.movidoPJ ?? []), r.resumen];
  return r;
}

/** Al liberarse el PJ: si eligió destino en el mapa, va allí (si aún le llega). */
export function alLiberarse(c: Combate, p: Participante, rng?: Aleatorio): string | null {
  if (!p.esPJ || !c.destinoPJ) return null;
  const destino = c.destinoPJ;
  delete c.destinoPJ;
  c.movidoPJ = (c.movidoPJ ?? []).filter((l) => !l.startsWith("Si se libera"));
  const r = moverPJ(c, destino, rng);
  return "resumen" in r ? r.resumen : `No llega a moverse: ${r.motivo}`;
}

/**
 * Tai Atari (JINS002R; Ivan, 20-12-2026): «1/3 de la Velocidad como Daño adicional» en un
 * golpe blanco encadenado con un sprint previo de al menos 15 m. El motor exige los 15 m
 * recorridos este turno y deja el bono para el siguiente Taijutsu del usuario, ese turno.
 */
export const TAI_ATARI = /1\/3 de la velocidad como da(n|ñ)o adicional/i;
export const SPRINT_TAI_ATARI = 15;
export function motivoTaiAtari(p: Participante): string | null {
  const m = p.metrosMovidos ?? 0;
  return m >= SPRINT_TAI_ATARI ? null : `${p.nombre} solo ha recorrido ${m} m este turno: Tai Atari necesita un sprint previo de al menos ${SPRINT_TAI_ATARI} m (que se mueva antes).`;
}
export function cargarTaiAtari(p: Participante, id: string, tecnica: string): string {
  const valor = Math.floor(p.cuerpoActual.velocidad / 3);
  p.efectos = [...p.efectos.filter((e) => !(e.bono && e.origen === id)), { nombre: "Bono de Daño", valor, nivel: null, turnos: 1, origen: id, bono: "taijutsu", tecnica, usos: 1 }];
  return `${tecnica}: +${valor} de Daño (1/3 de su Velocidad) a su siguiente golpe blanco este turno.`;
}

/**
 * Empuje: aleja al golpeado X metros de quien le golpea, en línea recta. Si choca con algo
 * sólido (un obstáculo del mapa: muro, árbol, roca), se para delante y recibe de daño los
 * metros que le faltaban (Ivan, 21-12-2026). Si llega a un agujero o una grieta, o sale de donde
 * estaba subido, cae: 1 de Daño por metro, salvo que se agarre (Ivan, 24-12-2026; huecos.ts). Un
 * empuje hacia arriba (Aramijutsu, FUUT301E) lo levanta esos metros y lo deja caer.
 * Devuelve la frase, o null si no hay Empuje.
 */
export function empujar(c: Combate, atq: Participante, obj: Participante, metros: number, arriba = false): { frase: string; daño: number; /** Se ha estrellado contra algo. */ contra?: true } | null {
  if (metros <= 0) return null;
  if (arriba && !enVuelo(obj)) {
    const { suelo, desde } = obj.cayendo ? { suelo: obj.cayendo.suelo, desde: obj.pos?.z ?? 0 } : { suelo: obj.pos, desde: obj.pos?.z ?? 0 };
    if (!suelo) return { frase: `lo lanza ${metros} metros hacia arriba`, daño: 0 };
    return { frase: `lo lanza ${metros} metros hacia arriba y ${empezarACaer(c, obj, { desde: desde + metros, suelo, baja: 0 })}`, daño: 0 };
  }
  // Sin escenario, lo narra Claude con los metros.
  if (!atq.pos || !obj.pos) return { frase: `lo empuja ${metros} metros`, daño: 0 };
  const d = distanciaPlana(atq.pos, obj.pos);
  const ux = d ? (obj.pos.x - atq.pos.x) / d : 0;
  const uy = d ? (obj.pos.y - atq.pos.y) / d : 1;
  const desde = obj.pos;
  // Los obstáculos en los que ya estaba (un árbol al que se subió) no lo paran.
  // A quien vuela, sí: el empuje lo estampa igual (Ivan, 23-12-2026).
  const solidos = (c.mapa?.elementos ?? []).filter((e) => e.tipo === "obstaculo" && !dentroDe(desde, e) && alturaDe(e) > (desde.z ?? 0));
  const dentroAlSalir = cupulasDe(c, desde);
  const cupulas = (c.mapa?.elementos ?? []).filter((e) => e.tipo === "cupula");
  const PASO = 0.1;
  let hecho = 0;
  let contra: Pick<ElementoMapa, "nombre"> | undefined;
  const elementos = c.mapa?.elementos ?? [];
  const vuela = enVuelo(obj);
  // Desde dentro de un hueco lo paran sus paredes; a ras de suelo, el primero que pille se lo traga.
  const dentro = (desde.z ?? 0) < -0.05 ? huecoEn(elementos, desde) : null;
  const subido = (desde.z ?? 0) > 0.05 ? (apoyoDe(elementos, desde)?.elemento as ElementoMapa | undefined) : undefined;
  let borde = desde;
  let hueco: ElementoMapa | null = null;
  while (hecho < metros) {
    const s = Math.min(metros, hecho + PASO);
    const ahi = { x: desde.x + ux * s, y: desde.y + uy * s };
    contra = solidos.find((e) => dentroDe(ahi, e)) ?? cupulas.find((e) => enCupula(e, { ...ahi, z: desde.z }) !== dentroAlSalir.includes(e));
    if (!contra && dentro && !dentroDe(ahi, dentro)) contra = { nombre: `la pared de ${dentro.nombre}` };
    if (contra) break;
    hecho = s;
    if (subido && dentroDe(ahi, subido, 0.2)) borde = ahi;
    hueco = vuela || dentro || subido ? null : huecoEn(elementos, ahi);
    if (hueco) break;
  }
  // Si lo saca de donde estaba subido, cae a lo que haya debajo.
  const queda = { x: redondo(desde.x + ux * hecho), y: redondo(desde.y + uy * hecho) };
  let caida = "";
  if (hueco) {
    caida = ` y ${caerAlHueco(c, obj, hueco, queda)}`;
  } else {
    obj.pos = vuela ? queda : encimaDe(elementos, queda);
    const cae = redondo((desde.z ?? 0) - (obj.pos.z ?? 0));
    // Lo que baja rodando por la cuesta de un cráter no es una caída.
    if (obj.cayendo && !vuela) {
      // Ya caía: sigue, un poco más allá.
      obj.cayendo.suelo = obj.pos;
      obj.pos = { ...queda, z: Math.max(desde.z ?? 0, obj.pos.z ?? 0) };
    } else if (cae > 0 && (subido || dentro)) {
      const pared = subido ? asentar(elementos, { ...borde, z: Math.max(0.1, desde.z! - cae / 2) }) : paredCercana(dentro!, queda);
      caida = ` y ${empezarACaer(c, obj, { desde: desde.z ?? 0, suelo: obj.pos, pared, de: (subido ?? dentro)!.nombre })}`;
    }
  }
  const quema = quemarAlPasar(c, obj, [desde, ...((desde.z ?? 0) > 0 ? [{ ...queda, z: desde.z }] : []), obj.pos!]);
  const lava = quema ? `. ${quema.replace(/\.$/, "")}` : "";
  if (!contra) return { frase: `lo empuja ${hueco ? redondo(hecho) : metros} metros${caida}${lava}`, daño: 0 };
  const daño = Math.round(metros - hecho);
  return { frase: `lo empuja ${redondo(hecho)} metros contra ${contra.nombre}${daño ? `, que le hace ${daño} de daño (los metros que le faltaban)` : ""}${caida}${lava}`, daño, contra: true };
}

// ---------------------------------------------------------------------------
// Vuelo
// ---------------------------------------------------------------------------

export { enVuelo, velocidadEnVuelo };

/** Requisitos de posición de la ficha de la técnica («Solo en vuelo»). */
export function motivoRequisito(p: Participante, requisito: string | undefined, nombre: string): string | null {
  if (requisito && /solo en vuelo/i.test(requisito) && !enVuelo(p)) {
    return `${nombre} solo se puede usar en vuelo y ${p.nombre} no está volando (necesita mantener una técnica de vuelo).`;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Lo que cambia en un ataque
// ---------------------------------------------------------------------------

/** Técnicas con su propia distancia para usarse (cuerpo a cuerpo con carga). */
const DISTANCIA_MAXIMA: Record<string, number> = { YOTS202E: 10, YOTS301E: 10, YOTS302E: 3, JINS202E: 5, TAJU203E: 20, SUIT301E: 2 };
/** Cuerpo a cuerpo: a 2 m o menos (decisión mía). */
export const ALCANCE_CUERPO = 2;

/** Metros que alcanza la técnica: su «de Rango» o «de Alcance» (y «Rango Extra»), con mejoras. 0 si no lo dice. */
export const rangoDe = (t: TecnicaLanzada): number => valorDe(t.efectos, /^de (rango|alcance)( maximo| extra)?$/);

export const esCuerpoACuerpo = (t: TecnicaLanzada) => /taijutsu/.test(normal(t.naturaleza)) || t.arma === "empuñada";

/**
 * Por dónde dobla una sombra Nara al rodear un obstáculo (Ivan, 22-12-2026), o null si sigue recta porque
 * el obstáculo echa sombra y se une a ella. Va por su lado más corto, pegada a él (decisión de Claude).
 */
export function puntoDeRodeo(c: Combate, a: Punto, b: Punto, o: ElementoMapa): Punto | null {
  if (sombrasDelSol(c).some((x) => !x.cuerpo && x.de === o.nombre)) return null;
  if ((c.mapa?.elementos ?? []).some((e) => e.tipo === "sombra" && dentroDe(o, e, anchoDe(o)))) return null;
  const d = distanciaEntre(a, b);
  if (d < 0.5) return null;
  const n = { x: -(b.y - a.y) / d, y: (b.x - a.x) / d };
  const lado = anchoDe(o) + 0.5;
  const por = (k: number) => ({ x: o.x + n.x * lado * k, y: o.y + n.y * lado * k });
  const metros = (w: Punto) => distanciaEntre(a, w) + distanciaEntre(w, b);
  return metros(por(1)) <= metros(por(-1)) ? por(1) : por(-1);
}

/** Bubun Baika: sus Taijutsus llegan más allá de los 2 metros de un golpe, 1 por punto de Gordura y lo de sus mejoras de Rango (gordura.ts). */
const alcanceDeBubun = (p: Participante, t: TecnicaLanzada): number => {
  const m = /taijutsu/.test(normal(t.naturaleza)) ? alargaElBrazo(p) : 0;
  return m ? ALCANCE_CUERPO + m : 0;
};

/** Golpes que no dicen «Taijutsu» (alcances.ts). */
const esGolpe = (t: TecnicaLanzada) => rangoDe(t) > 0 && !!alcanceDe(t.id)?.cuerpo;

/** El Raiden No Jutsu «solo daña a quien esté en contacto con la superficie». */
const RAIDEN = "RAIT002R";
/** Quien vuela o cae no toca el suelo; a quien está dentro de él solo le llega lo que lo mueve (Ivan, 24-12-2026). */
function fueraDelSuelo(atq: Participante, obj: Participante, t: TecnicaLanzada): string | null {
  if (atq === obj) return null;
  const id = t.id.replace(/:.*$/, "");
  if (id === RAIDEN && (enVuelo(obj) || obj.cayendo)) return `${t.nombre} corre por el suelo y no alcanza a ${obj.nombre}, que ${enVuelo(obj) ? "vuela" : "está en el aire"}.`;
  if (!bajoTierra(obj) || bajoTierra(atq) || id === RAIDEN || elementoLanzada(t).includes("doton") || abreElSuelo(t)) return null;
  return `${t.nombre} no alcanza a ${obj.nombre}, que está bajo tierra: ahí solo llega lo que mueve el suelo por dentro (Doton, Raiden, lo que lo abre).`;
}

/** Si no llega: la frase de por qué (más lejos que su Rango o su alcance, o un obstáculo en medio). */
export function noLlega(c: Combate, atq: Participante, obj: Participante, t: TecnicaLanzada, pos: Posicion): string | null {
  if (obj.invocacion?.ninken?.fundido) return `${obj.nombre} está fundido con ${obj.invocador}: el objetivo es ${obj.invocador}.`;
  const deCamino = soloAlAgarrado(c, atq, obj, t) ?? fueraDelSuelo(atq, obj, t);
  if (deCamino) return deCamino;
  if (pos.distancia === undefined || !atq.pos || !obj.pos || t.suelta) return null;
  // Ha cruzado su línea o su zona: le llega, esté donde esté ahora.
  if ((c.pendientes ?? []).some((p) => p.tecnica === t && (p.cruzan?.includes(obj.nombre) || t.tiro?.cono?.some((l) => l.cruzan?.includes(obj.nombre))))) return null;
  // Un proyectil se mide desde donde salió, aunque quien lo lanzó se haya movido.
  if (t.tiro) {
    atq = { ...atq, pos: t.tiro.desde };
    pos = { ...pos, distancia: redondo(distanciaEntre(t.tiro.desde, obj.pos)) };
  }
  if (!atq.pos || pos.distancia === undefined) return null;
  // Un Akimichi agrandado sobresale: se cuenta desde su borde (gordura.ts).
  const ancho = bulto(obj) + (t.tiro ? 0 : bulto(atq));
  const distancia = ancho ? redondo(Math.max(0, pos.distancia - ancho)) : pos.distancia;
  pos = { ...pos, distancia };
  if (columnaBajoVuelo(t) && enVuelo(obj)) return `${t.nombre} no alcanza a ${obj.nombre}, que vuela: la columna mide ${rangoDe(t)} m y tiene que superar los 10.`;
  const pasa = noLePara(c, atq, t);
  const cupula = cupulaEntre(c, atq.pos, obj.pos, pasa);
  const tapa = (e: ElementoMapa | null) => (e ? `${t.nombre} no llega a ${obj.nombre}: ${e.nombre} se interpone en la línea.` : null);
  if (siguenALaReina(c, atq, obj, t)) return tapa(cupula);
  // Raitoningu Sutorēto: con el Raiton Chakura Mōdo se desplaza desde 5 metros.
  const max = t.id === "YOTS201E" && atq.mantenidas.some((m) => m.id === "YOTS101B") ? 5 : DISTANCIA_MAXIMA[t.id];
  if (max !== undefined) return distancia > max ? `${t.nombre} solo llega a ${max} metros y ${obj.nombre} está a ${distancia}.` : tapa(cupula);
  if (esCuerpoACuerpo(t) && !t.taladro && !(t.id === RYUHA_NO_CHUKEI && (t.centroUsuario || t.centro))) {
    // Dōka, Gomu: sus golpes se estiran 5 o 10 m (materiales.ts).
    if (distancia > alcanceDeZanzo(atq) + Math.max(metrosDeTabla(t.id) ?? ALCANCE_CUERPO, alcanceDeGoma(atq), alcanceDeBubun(atq, t)) + (t.alcanceArma ?? 0)) return `${t.nombre} es cuerpo a cuerpo y ${obj.nombre} está a ${distancia} m: primero hay que acercarse (mover).`;
    // Los muros de jutsu también paran los golpes (terreno.ts).
    const muro = enVuelo(atq) ? null : obstaculoEntre(c, atq.pos, obj.pos, (e) => !rompible(e) || pasa(e));
    return tapa(muro ?? cupula);
  }
  // Las sombras Nara van a la sombra del objetivo por las del mapa, y solo gastan Rango fuera de ellas (camino-sombra.ts).
  const nara = t.id.startsWith("NARA") ? alcanceDeSombra(c, atq, obj, t) : null;
  const r = nara?.rango ?? rangoDe(t);
  const o = obstaculoPara(c, t, atq.pos, obj.pos, pasa);
  // Un área llega a su centro (`centro`, o el primer objetivo) con su Rango y, desde ahí, a quien pille su Radio.
  const primero = (c.pendientes ?? []).find((p) => p.tecnica === t)?.resueltoContra[0];
  // Con varias áreas, la que le cae más cerca.
  const cerca = t.centros && obj.pos ? [...t.centros].sort((x, y) => distanciaEntre(x, obj.pos!) - distanciaEntre(y, obj.pos!))[0] : undefined;
  const centro = cerca ?? t.centro ?? (primero && primero !== obj.nombre ? buscarParticipante(c, primero)?.pos : null);
  const hasta = nara ? nara.camino.metros : t.forma ? (t.forma.atras ? Math.abs(metrosDelante(atq.pos, obj.pos, centro)) : metrosDelante(atq.pos, obj.pos, centro)) : distancia;
  const caida = !t.centroUsuario && radioDeArea(t) > 0 && !!centro && distanciaEntre(atq.pos, centro) <= r + 0.05;
  if (r > 0 && hasta > r && hasta <= r + alcanceDeZanzo(atq) && esGolpe(t)) return tapa(o ?? cupula);
  if (r > 0 && hasta > r && !caida && esGolpe(t)) return `${t.nombre} es cuerpo a cuerpo (${r} m) y ${obj.nombre} está a ${hasta} m: primero hay que acercarse (mover).`;
  if (r > 0 && hasta > r && !caida) {
    const { rodea, por } = nara?.camino ?? { rodea: [], por: [] };
    const donde = nara ? `su sombra está a ${hasta} metros${por.length ? ` fuera de las sombras, pasando por ${por.join(" y ")}` : ""}${rodea.length ? `, rodeando ${rodea.join(" y ")},` : ""}` : `está a ${hasta} metros`;
    return `${t.nombre} no alcanza a ${obj.nombre}: ${donde} y su Rango es de ${r}${nara?.korin ? " con Kōrin" : ""}.`;
  }
  // Kōtei No Ikari «atraviesa personas y obstáculos» (aldea.ts).
  // A una cúpula, cerrada por todos lados, tampoco entra una sombra.
  return repartoAlAtravesar(t) ? null : tapa((nara ? null : o) ?? cupula);
}

/** Ventaja de Velocidad por la posición (normas 13.8): en la Esquiva, cuesta 1 más. */
export function ventajaPorPosicion(atq: Participante, t: TecnicaLanzada, pos: Posicion): string | null {
  if (t.id === "YOTS202E") return "Erubō: carga lateral";
  if (t.id === "TAJU201E" && pos.distancia !== undefined && pos.distancia < 2) return "Kurēn Rendan a menos de 2 m";
  if (atq.flota && enVuelo(atq)) return "Ryotenbin en el aire";
  const alas = ventajaVolando(atq, t);
  if (alas) return `${alas}: volando`;
  return null;
}

/** Efectos que añade la distancia (Suidanha a menos de 10 m: Lesión grave = Lesión crítica, normas 14). */
export function efectosPorPosicion(t: TecnicaLanzada, pos: Posicion, daño: number): EfectoCalculado[] {
  if (t.id === "KONSUI" && t.nivel === 3 && pos.distancia !== undefined && pos.distancia < 10) return [{ valor: Math.max(23, daño), tipo: "de Lesión" }];
  return [];
}

/**
 * Sigilo de frente o por la espalda (Ivan, 20-12-2026): lo que cambia el Sigilo de quien se
 * oculta según por dónde le ve el que busca, con la última técnica que ha lanzado.
 * - «[X] de Sigilo al usarlo de frente» (Uso De Herramientas, BUKI003R): solo de frente.
 * - Kaze No Kage (FUUT103E) con el Reppūshō (FUUT001R): [MDES-6] de Sigilo para la Ejecución, si le ven de frente.
 * - Reikyori Mizudeppō (HOZU301E) con el Mizudeppō (HOZU003R) a quemarropa (lo que cubre en un
 *   segundo): [MDESx1] de Sigilo contra quien está desprevenido o le da la espalda.
 * De frente = el que busca no le da la espalda (más de 135° de donde mira). Sin escenario, nada.
 */
export function sigiloPorPosicion(c: Combate, oculto: Participante, busca: Participante): { valor: number; notas: string[] } {
  const t = oculto.ultima;
  const armas = t?.sigiloDeMas ?? 0;
  const deArmas = armas ? [`lo que suman sus armas: +${armas}`] : [];
  if (!t || !c.mapa || !oculto.pos || !busca.pos) return { valor: armas, notas: deArmas };
  const pos = posicionEntre(c, oculto, busca);
  const espalda = !!pos.espalda;
  const notas: string[] = deArmas;
  let valor = armas;
  const sumar = (v: number, nota: string) => {
    if (!v) return;
    valor += v;
    notas.push(`${nota}: ${v > 0 ? "+" : ""}${v}`);
  };
  // Las mejoras de Sigilo de Uso De Herramientas cuentan de frente y por la espalda.
  if (t.id === "BUKI003R") sumar(t.efectos.reduce((s, e) => s + (normal(e.tipo) === "de sigilo" ? (e.valor ?? 0) : 0), 0), `mejoras de ${t.nombre}`);
  if (!espalda) {
    for (const e of t.efectos) if (e.valor !== null && /^de sigilo al usarlo de frente$/.test(normal(e.tipo))) sumar(e.valor, `${t.nombre} de frente`);
    if (t.id === "FUUT001R" && (oculto.especialidades ?? []).includes("FUUT103E")) sumar(formulaDe(oculto, "MDES-6"), "Kaze No Kage: le ven ejecutarlo de frente");
  }
  const desprevenido = busca.sorpresa?.de === oculto.nombre && !noLoSorprende(busca, t);
  if (t.id === "HOZU003R" && (oculto.especialidades ?? []).includes("HOZU301E") && (espalda || desprevenido) && (pos.distancia ?? Infinity) <= metrosPorSegundo(oculto, c)) {
    sumar(formulaDe(oculto, "MDESx1"), `Reikyori Mizudeppō ${espalda ? "por la espalda" : "contra un desprevenido"}`);
  }
  return { valor, notas };
}

/** Kame Koukaku (INTO301E): reduce el daño por la espalda en [MCCKx3] y el frontal en [MCCKx2]. */
export function caparazon(p: Participante, espalda: boolean): number {
  if (!p.mantenidas.some((m) => m.id === "INTO301E")) return 0;
  return formulaDe(p, espalda ? "[MCCKx3]" : "[MCCKx2]");
}

/** Al lanzar Kōrin, el Nara guarda su Rango para el Kagemane de este turno. */
export function apuntarKorin(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (t.id !== "NARA001R" || !c) return [];
  // Kagesō (NARA102E): conecta los nodos usando varias veces el Kōrin: sus Rangos se suman ese turno.
  const sigue = (p.especialidades ?? []).includes("NARA102E") && p.korin?.turno === c.turno;
  p.korin = { rango: rangoDe(t) + (sigue ? p.korin!.rango : 0), turno: c.turno };
  return [`Kōrin: el Kagemane llega ${p.korin.rango} m más este turno si empieza en una sombra del mapa o toca una (las mide el motor).`];
}

/**
 * Tsubun / Fuyashi (ICHI301E; Ivan, 20-12-2026): la palabra cambia un jutsu ya lanzado que
 * aún no se ha resuelto, de nivel igual o menor que el de la palabra. Tsubun (contra el jutsu
 * de un rival, como reacción) le quita [MCCKx1] de Daño y de Rango (el Rango, solo si tiene
 * 10 m o más); Fuyashi (al jutsu propio o de un aliado) le suma lo mismo. «sobre» es quien
 * lanzó ese jutsu.
 */
export function palabraIchigi(c: Combate, usuario: Participante, sobre: string): { resumen: string } | { motivo: string } {
  const t = usuario.ultima;
  if (!t || t.id !== "ICHI301E") return { motivo: `${usuario.nombre} tiene que lanzar antes Tsubun / Fuyashi (ICHI301E) con su variante.` };
  const texto = t.efectos.map((e) => e.tipo).join(" ");
  // La variante: por el signo de su efecto («−… (Tsubun)», «+… (Fuyashi)») o por su nombre entre paréntesis.
  const tsubun = /^\s*[−-]/.test(texto) || (!/^\s*\+/.test(texto) && /\(tsubun\)/i.test(t.nombre));
  if (!tsubun && !/^\s*\+/.test(texto) && !/\(fuyashi\)/i.test(t.nombre)) return { motivo: "Di la variante (Tsubun o Fuyashi) al lanzar ICHI301E." };
  const otro = buscarParticipante(c, sobre);
  if (!otro) return { motivo: `«${sobre}» no está en el combate.` };
  const pend = [...(c.pendientes ?? [])].reverse().find((x) => x.atacante === otro.nombre && x !== undefined);
  const jutsu = pend?.tecnica ?? (otro !== usuario ? otro.ultima : undefined);
  if (!jutsu || jutsu.id === "ICHI301E") return { motivo: `${otro.nombre} no tiene ningún jutsu lanzado sin resolver.` };
  if (jutsu.nivel > t.nivel) return { motivo: `${jutsu.nombre} es de nivel ${jutsu.nivel}: ${tsubun ? "Tsubun" : "Fuyashi"} de nivel ${t.nivel} solo cambia jutsus de nivel ${t.nivel} o menor.` };
  const x = formulaDe(usuario, "MCCKx1") * (tsubun ? -1 : 1);
  const cambios: string[] = [];
  const nuevos = [...jutsu.efectos];
  const daño = jutsu.efectos.filter((e) => e.valor !== null && /^de dano$/.test(normal(e.tipo).trim())).reduce((s, e) => s + e.valor!, 0);
  if (daño > 0) {
    const real = Math.max(-daño, x);
    nuevos.push({ tipo: "de Daño", valor: real } as never);
    cambios.push(`${real > 0 ? "+" : ""}${real} de Daño`);
  }
  const rango = rangoDe(jutsu);
  if (rango >= 10 || (!tsubun && rango > 0)) {
    const real = Math.max(-rango, x);
    nuevos.push({ tipo: "de Rango", valor: real } as never);
    cambios.push(`${real > 0 ? "+" : ""}${real} de Rango`);
  }
  if (!cambios.length) return { resumen: `${tsubun ? "Tsubun" : "Fuyashi"} no cambia nada de ${jutsu.nombre} (sin Daño ni Rango que tocar).` };
  jutsu.efectos = nuevos;
  if (otro.ultima && otro.ultima !== jutsu && otro.ultima.id === jutsu.id) otro.ultima.efectos = nuevos;
  return { resumen: `${tsubun ? "Tsubun" : "Fuyashi"} de ${usuario.nombre} sobre ${jutsu.nombre} de ${otro.nombre}: ${cambios.join(" y ")}.` };
}
