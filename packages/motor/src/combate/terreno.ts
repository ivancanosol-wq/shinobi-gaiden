/**
 * Combate: jutsus que cambian el terreno (Ivan, 23-12-2026: «aplica eso al mapa»).
 *
 * - Muros: se levantan delante de quien los lanza, hacia donde mira (con `centro`, donde diga, dentro
 *   de su alcance), con las medidas de su texto. Desde ese momento son un obstáculo más del mapa: no
 *   chocan, tapan (Ivan, 23-12-2026); también se trepan o se rodean y dan sombra. El ataque que
 *   tiene uno en medio le hace su daño al muro y, si lo rompe, sigue con lo que le sobra. También se atacan aposta: objetivo, el nombre del muro.
 * - Cúpulas: cierran por todos lados, con quien esté dentro (Ivan, 23-12-2026: «es como una mini
 *   cueva»). Lo que va de fuera adentro, o al revés, le hace su daño a la cúpula, como a un muro.
 * - Columnas (Ganchūrō): «son como árboles pero más altas y resistentes» (Ivan, 23-12-2026); y la
 *   colina del Tsuchi No Oka, un obstáculo sin Resistencia al que se puede quedar subido.
 * - Suelos: agua, llamas, lodo, aceite, arena, hilos y cráteres, cada uno con su sitio.
 * - Agujeros y grietas (huecos.ts): el Doryūheki con Kōzō Sōzō, el Kajūgan a nivel 5 y Keshimakuga Hara.
 * - Llamas que se quedan (Enryūka y el Gōryūka que incendia el terreno): queman a quien esté dentro
 *   al cerrar el turno, según su posición.
 *
 * Decisiones de Claude: un muro sin duración en su texto dura hasta que lo rompan (el de agua, solo
 * ese turno); el terreno incendiado por el Gōryūka arde 3 turnos; las llamas de Enryūka ocupan el
 * área de la técnica o, si no la tiene, 2 m alrededor de a quien alcanzan; el lago del Suijin No
 * Mizuumi crece su Radio cada turno; una fuente de agua pequeña mide 1 m de radio.
 * Cúpulas: 2 m la de hielo y 1,5 la del cascabel, que no dicen su medida; se encogen para dejar fuera
 * al rival que esté pegado; quien la hace entra y sale de la suya; sus ataques, no (Ivan,
 * 23-12-2026), salvo lo que lanzó antes de levantarla; la de viento dura un turno, como el agua; la de cadenas acaba de cerrarse al
 * terminar el turno: hasta entonces se puede salir. La colina mide 3 m de fondo; la columna, 1 m de
 * radio y de alto lo que su Rango. (24-12-2026) Kerumi No Keimusho encierra a 30 m como mucho y al momento; la puerta
 * del Kimon sale a su lado; Kaiten devuelve lo que le sobra de Resistencia a quien la golpea de cerca; los osos de
 * Ichigun Keibi llegan a los 50 m al cerrar el turno; Yukinadare es hielo; Kumo Tate y Kaiten cuestan lo que el
 * Shikan Bakudan y el Hakke No Jutsu, de los que salen.
 */
import { TENKKENRO, TURNOS_FUEGO_EN_ARENA, enArena, murosDeKanji } from "./arena.js";
import { derribar } from "./gigante.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { conPendiente } from "./base.js";
import { efectosAlCuerpo, estaInconsciente, objetivoDe, perderVida, radioDeArea, recibir, type ResultadoAtaque } from "./ataque.js";
import { cambiaLaLuz, dañoDe, resistenciaDe } from "./medidores.js";
import { ALCANCE_CUERPO, dentroDe, esCuerpoACuerpo, distanciaEntre, distanciaPlana, empujar, miraA, motivoNoSeMueve, noLlega, obstaculoEntre, rangoDe, posicionEntre, type ElementoMapa } from "./posiciones.js";
import { OLA } from "./satetsu.js";
import { puntosDeVision } from "./comparativas.js";
import { buscarParticipante, dañoSi, delBandoPJ, motivoNoActua, normal, valorDe } from "./preparar.js";
import { elementoLanzada } from "./resistencias.js";
import { apoyoDe, asentar, derribable, enCupula, encimaDe, type Punto } from "./ruta.js";
import { esEmbestida } from "./sapos-serpientes.js";
import { dejaFuente, verterAgua } from "./fuentes.js";
import { bajoTierra, enVuelo } from "./vuelo.js";
import { fundirHielo } from "./lava.js";
import { apagarSobreAgua, arde, dondeDa, vaporEnMuro } from "./vapor.js";
import { formulaDe, rocosoDe } from "./tecnicas.js";
import { SORDO } from "./alterados.js";
import { dejarAturdido } from "./aturdido.js";
import { esShikan, estallarShikan } from "./gases.js";
import { materialDe } from "./materiales.js";
import { ELEVACION, abrirHueco, deTraves, dejarCaer, describirHueco, medidasDeHueco, fraseRecogidos, recogeA, soltarRecogidos } from "./huecos.js";

/** De qué está hecho: la app lo pinta según esto (mapa-skin.ts). */
export type Aspecto =
  | "roca" | "hielo" | "acero" | "goma" | "cera" | "papel" | "hilos" | "rayo" | "baba" | "serpientes" | "montaña"
  | "chakra" | "viento"
  | "agua" | "fuego" | "lava" | "lodo" | "aceite" | "arena" | "telaraña" | "flores" | "crater" | "agujero" | "grieta" | "carne" | "humo" | "niebla" | "aura";

interface DatosMuro {
  aspecto: Aspecto | ((p: Participante) => Aspecto);
  /** Metros de frente, de alto y de grosor. */
  ancho: number | ((t: TecnicaLanzada, p: Participante) => number);
  alto: number | ((t: TecnicaLanzada) => number);
  grueso?: number;
  /** A cuántos metros se puede levantar; sin él, justo delante. */
  alcance?: number | ((p: Participante) => number);
  turnos?: number;
  resistencia?: string;
  /** Recupera por turno la mitad de lo que ha perdido. */
  regenera?: true;
  /** Para entero el primer golpe, sea cual sea, y con eso se rompe. */
  unGolpe?: true;
  vale?: (t: TecnicaLanzada) => boolean;
}

const esVariante = (t: TecnicaLanzada, cual: RegExp) => cual.test(normal(`${t.variante ?? ""} ${t.nombre}`));
const tiene = (p: Participante, id: string) => !!p.especialidades?.includes(id);
/** El muro de tierra (Doryūheki) es el modelo de los que no dicen sus medidas (Ivan, 23-12-2026). */
const ALTO_DE_TIERRA = 2;
const anchoDeTierra = (t: TecnicaLanzada) => Math.min(5, Math.max(1, t.nivel));

const OTAKEBI = "SUZU201E";
const KUMO_TATE = "HEIZ203E";
const KAITEN = "HYUG101E";
const KADATE = "TENR101E";
const OSOS = "INOS103E";
/** De qué es lo que levanta Kakusei Seikaku, según el material activo. */
const DE_DOKA: Record<string, Aspecto> = { Kami: "papel", Moku: "roca", Sekkai: "roca", Gomu: "goma", Tetsu: "acero", Kongou: "acero" };

const MUROS: Record<string, DatosMuro> = {
  // Doryūheki: 2 m de alto y de 1 a 5 de ancho según su nivel; Kōzō Sōzō, a distancia y el doble de ancho.
  DOTO001R: { aspecto: "roca", ancho: (t, p) => anchoDeTierra(t) * (tiene(p, "DOTO103E") ? 2 : 1), alto: ALTO_DE_TIERRA, alcance: (p) => (tiene(p, "DOTO103E") ? formulaDe(p, "MCCKx5") : 1) },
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
  // A nivel 1, el Suijinchū, que no dice sus medidas: las del muro de tierra (Ivan, 23-12-2026).
  KIRSUI: { aspecto: "agua", ancho: (t) => (t.nivel === 2 ? 20 : anchoDeTierra(t)), alto: (t) => (t.nivel === 2 ? 5 : ALTO_DE_TIERRA), turnos: 1, resistencia: "CCK/2", vale: (t) => t.nivel <= 2 && !t.variante },
  // Senbon Yoroi: «muro de viento casi invisible», sin medidas: las del muro de tierra (Ivan).
  KIRFUU: { aspecto: "viento", ancho: anchoDeTierra, alto: ALTO_DE_TIERRA, resistencia: "CCKx1,5", vale: (t) => esVariante(t, /senbon yoroi/) },
  // Sabaku No Yoroi en forma de escudo: el de tierra, de arena metálica (Ivan, 23-12-2026).
  JIKI002R: { aspecto: "arena", ancho: anchoDeTierra, alto: ALTO_DE_TIERRA, vale: (t) => esVariante(t, /escudo/) },
  // Kimon: «una puerta demoníaca de 1 metro de ancho y 2 de alto», a su lado; los espíritus, a su alrededor.
  ONIK202E: { aspecto: "roca", ancho: 1, alto: 2, resistencia: "CCKx1" },
  // Reizāmaku: «una barrera de 2 metros de alto y 3 de ancho» o un cubo (en CUPULAS).
  ARAS002R: { aspecto: "rayo", ancho: 3, alto: 2, vale: (t) => esVariante(t, /barrera/) },
  // Kumo Tate: niebla comprimida «en un punto» adonde llega el Shikan Bakudan; sin medidas, las del muro de tierra.
  [KUMO_TATE]: { aspecto: "niebla", ancho: 2, alto: ALTO_DE_TIERRA, alcance: (p) => formulaDe(p, "MCCKx5"), resistencia: "CCKx1", unGolpe: true },
  // Yukinadare, Otakebi y el muro de Kakusei Seikaku: «un muro», sin medidas; las del de tierra.
  OTEN202E: { aspecto: "hielo", ancho: anchoDeTierra, alto: ALTO_DE_TIERRA, vale: (t) => esVariante(t, /muro/) },
  [OTAKEBI]: { aspecto: "viento", ancho: anchoDeTierra, alto: ALTO_DE_TIERRA },
  DOKA301E: { aspecto: (p) => DE_DOKA[materialDe(p)?.nombre ?? ""] ?? "roca", ancho: anchoDeTierra, alto: ALTO_DE_TIERRA, alcance: 50, vale: (t) => esVariante(t, /muro/) },
  // Enkatsu Jiban: la montaña que divide el campo; el túnel no es un obstáculo.
  TENR302E: { aspecto: "montaña", ancho: 100, alto: 20, grueso: 10, alcance: 100, vale: (t) => !/tunel/.test(normal(t.variante ?? "")) },
};

/**
 * Hakkeshō Kaiten (Ivan, 25-12-2026: que el Jūken lo alargue y lo refuerce): dura 1 segundo más por cada punto de
 * visión sobre el usuario, y el efecto del Jūken ([MDESx1], con sus niveles de efecto) se suma a su Resistencia.
 * Decisiones de Claude: al girar lleva sobre sí todos los puntos que no haya gastado en buscar ese turno; como el
 * motor va por turnos de 3 segundos, cada tramo de 3 empezado es un turno entero.
 */
const SEGUNDOS = 3;
function turnosDelKaiten(c: Combate, p: Participante): number {
  return Math.ceil((1 + puntosDeVision(p, c.turno)) / SEGUNDOS);
}
function juukenEnKaiten(t: TecnicaLanzada, p: Participante): number {
  return formulaDe(p, "MDESx1") + valorDe(t.efectos, /^de nivel de efecto del juken$/);
}

interface DatosCupula {
  aspecto: Aspecto | ((p: Participante) => Aspecto);
  radio: number | ((t: TecnicaLanzada, p: Participante) => number);
  /** Sin decirla, media esfera: su Radio (2 m como poco). */
  alto?: number;
  /** Si no la dice su Efecto con «de Resistencia». */
  resistencia?: string;
  /** A cuántos metros; sin él, siempre alrededor de quien la lanza. */
  alcance?: number | ((p: Participante) => number);
  turnos?: number | ((c: Combate, p: Participante) => number);
  /** Resistencia que se suma a la suya. */
  mas?: (t: TecnicaLanzada, p: Participante) => number;
  /** Va alrededor de un rival, que se queda dentro. */
  encierra?: true;
  /** Se cierra al momento: no da tiempo a salir. */
  cercado?: true;
  /** No se encoge para dejar fuera a un rival. */
  fija?: true;
  /** Metros que empuja a los rivales que pille al salir. */
  empuja?: number;
  /** El empujón no hace daño aunque choquen. */
  sinDaño?: true;
  /** Vuelve entera tras cada golpe que no la rompa. */
  seRehace?: true;
  vale?: (t: TecnicaLanzada) => boolean;
}
const HURACAN = "SUNRAI";
/** Metros a los que acaba el muro de osos de Ichigun Keibi. */
const FIN_DE_LOS_OSOS = 50;
/** Chillidos del Souran Hora: dentro de su domo no se oye. */
const SOURAN = "SPMU303E";
const SHOHEKI = "SPBA303E";
const DE_ROCA: DatosCupula = { aspecto: "roca", radio: (_t, p) => formulaDe(p, "MCCKx1"), alcance: (p) => (tiene(p, "DOTO103E") ? formulaDe(p, "MCCKx5") : 0) };
const CUPULAS: Record<string, DatosCupula> = {
  // Tentogomi: «muralla de fuego que se cierra en esfera de 3 m»; a cuántos metros, como la Suchīrudōmu (decisión de Claude).
  KIRKAT: { aspecto: "fuego", radio: 1.5, alto: 3, alcance: 10, encierra: true, resistencia: "CCKx2", vale: (t) => esVariante(t, /tentogomi/) },
  // Gomudama: «esfera hueca de 2 metros de diámetro», alrededor suyo o de algo «a menos de 5 metros».
  KAZA103E: { aspecto: "goma", radio: 1, alcance: 5 },
  // Bogo: «alrededor del usuario o hasta a 10 m»; el radio, el de las barreras de los Miroku (decisión de Claude).
  KUJA002R: { aspecto: "chakra", radio: 1.5, alcance: 10 },
  // Hyōgan Dōmu: «con una resistencia igual al daño del Kōri No Hakai».
  YUKI302E: { aspecto: "hielo", radio: 2, resistencia: "CCKx1" },
  MIRO002R: { aspecto: "chakra", radio: 1.5, alcance: 10 },
  MIRO202E: { aspecto: "chakra", radio: 1.5, resistencia: "CCKx2", alcance: 10 },
  TATS203E: { aspecto: "viento", radio: (_t, p) => Math.min(5, formulaDe(p, "MCCKx1")), turnos: 1, empuja: 5 },
  // Suchīrudōmu: 4 m de diámetro y 3 de alto, alrededor del objetivo.
  KONJ302E: { aspecto: "acero", radio: 2, alto: 3, alcance: 10, encierra: true },
  // Kerumi No Keimusho: la capa de la nube del Kerumi No Jutsu ([MCCKx5] m), con quien esté dentro; se lanza desde fuera.
  IBUR202E: { aspecto: "humo", radio: (_t, p) => formulaDe(p, "MCCKx5"), resistencia: "CCKx1", alcance: 30, encierra: true, cercado: true },
  // Reizāmaku en «un cubo de 2x2 que se cierra tras dos segundos».
  ARAS002R: { aspecto: "rayo", radio: 1, alto: 2, vale: (t) => esVariante(t, /cubo/) },
  // Hakkeshō Kaiten: gira lo que dura el turno y se rehace tras cada golpe.
  [KAITEN]: { aspecto: "chakra", radio: 2, turnos: turnosDelKaiten, mas: juukenEnKaiten, seRehace: true },
  // Kadate: «esfera de 1 m de radio»; quien se acerca se quema.
  [KADATE]: { aspecto: "fuego", radio: 1, alto: 2, turnos: 1, vale: (t) => esVariante(t, /kadate/) },
  // Nanairo Bogyo: columna alrededor de él y de «hasta 2 personas pegadas».
  HYOT203E: { aspecto: "chakra", radio: 1.5, alto: 3 },
  // Kongō Rōheki: una prisión de bastones, sin medidas: como la de acero de los Konjiki.
  SPMO303E: { aspecto: "acero", radio: 2, alto: 3, resistencia: "CCKx2", vale: (t) => esVariante(t, /roheki/) },
  // Kyūkyoku No Shōheki: la barrera une 4 babosas a 50 m.
  [SHOHEKI]: { aspecto: "baba", radio: 50, alto: 50, fija: true, vale: (t) => !esVariante(t, /reparar/) },
  // Souran Hora: «un domo de tierra de 125 metros de radio».
  [SOURAN]: { aspecto: "roca", radio: 125, resistencia: "CCKx2", fija: true },
  // Ichigun Keibi: empieza alrededor del usuario; al cerrar el turno llega a los 50 m (correrOsos).
  [OSOS]: { aspecto: "chakra", radio: 3, alto: 3, turnos: 1, resistencia: "MCCKx4", empuja: 3, sinDaño: true },
  // Las de Kakusei Seikaku, en los 50 m del terreno.
  DOKA301E: { aspecto: (p) => DE_DOKA[materialDe(p)?.nombre ?? ""] ?? "roca", radio: 2, alcance: 50, vale: (t) => esVariante(t, /cupula/) },
  // Sabaku No Yoroi en forma de cúpula: como la del Doton.
  JIKI002R: { aspecto: "arena", radio: (_t, p) => formulaDe(p, "MCCKx1"), vale: (t) => esVariante(t, /cupula/) },
  // Idaina Rainu Hariken: cúpula de 10 m a nivel 3 y de 20 m a nivel 4; a nivel 5 estalla.
  SUNRAI: { aspecto: "rayo", radio: (t) => (t.nivel === 3 ? 10 : 20), resistencia: "CCKx1", fija: true, vale: (t) => (t.nivel === 3 || t.nivel === 4) && !/muchi/.test(normal(t.variante ?? "")) },
};

interface DatosSuelo {
  aspecto: Aspecto;
  /** Metros de radio; sin decirlo, el Radio de su Efecto. */
  radio?: number | ((t: TecnicaLanzada) => number);
  /** Metros por delante de quien la lanza (si no, él es el centro). */
  delante?: number;
  turnos?: number;
  /** Cráteres: metros en el centro. */
  hondo?: number | ((t: TecnicaLanzada) => number);
  /** En vez de un círculo, una grieta. */
  grieta?: { ancho: number; largo: number; hondo: number };
  vale?: (t: TecnicaLanzada) => boolean;
}
/** El del Erupción de los Yotsuki: «2 m de profundidad». Vale para los que no lo dicen. */
const HONDO_CRATER = 2;
const deNivel = (metros: Record<number, number>) => (t: TecnicaLanzada) => (t.variante ? 0 : (metros[t.nivel] ?? 0));

/** Al lanzarla, alrededor de quien la lanza. */
const SUELOS_AL_LANZAR: Record<string, DatosSuelo> = {
  FUUM201E: { aspecto: "hilos" },
  KIDO303E: { aspecto: "telaraña", vale: (t) => !/akuma/.test(normal(t.variante ?? "")) },
  KAMI203E: { aspecto: "cera" },
  AMAG203E: { aspecto: "flores" },
  DOTO301E: { aspecto: "lodo", radio: 2, delante: 2 },
  SUNDOT: { aspecto: "arena", radio: deNivel({ 2: 10, 3: 30, 4: 90, 5: 100 }) },
  SUNSUI: { aspecto: "aceite", radio: deNivel({ 3: 30, 4: 60, 5: 100 }) },
};

/** Al caer: donde da el golpe. */
const SUELOS_AL_CAER: Record<string, DatosSuelo> = {
  YOTS203E: { aspecto: "crater" },
  TOKA203E: { aspecto: "crater", vale: (t) => !/presa/.test(normal(t.variante ?? "")) },
  TAJU203E: { aspecto: "crater" },
  ARAS303E: { aspecto: "crater" },
  // Sanpō Fūin: «dejando un agujero triangular», de 6 m de lado: lo que ocupa, en redondo.
  INMO202E: { aspecto: "crater", radio: 2.2 },
  // Rasengan a nivel 4: «deja un cráter», sin medidas.
  KONNIN: { aspecto: "crater", radio: (t) => (t.nivel === 4 && !t.variante ? 2.5 : 0) },
  // Chōyaku Kuchiku-Kan: «cráter de 1 m», «de 2 m» y «de 2,5 m», de radio.
  KUMTAI: { aspecto: "crater", radio: deNivel({ 3: 1, 4: 2, 5: 2.5 }), hondo: deNivel({ 3: 0.5, 4: 1, 5: 1.2 }) },
  // Keshimakuga Hara: «grieta ígnea bajo el objetivo».
  KONKAT: { aspecto: "grieta", grieta: { ancho: 10, largo: 1.5, hondo: 5 }, vale: (t) => t.variante === "Keshimakuga Hara" },
  KONDOT: { aspecto: "lodo", radio: (t) => (t.variante === "Yomi Numa" ? 25 : 0) },
};

/** Deja un cráter o una grieta. */
export function abreElSuelo(t: TecnicaLanzada): boolean {
  const d = SUELOS_AL_CAER[base(t.id)];
  if (!d || !["crater", "grieta"].includes(d.aspecto) || (d.vale && !d.vale(t))) return false;
  return typeof d.radio !== "function" || d.radio(t) > 0;
}

/** Gōryūka: «incendia el terreno en 8 m», «incendia 15 m de radio», «un mar de llamas de 10 m de radio». */
const INCENDIA: Record<string, (t: TecnicaLanzada) => number> = {
  KONKAT: (t) => (t.variante ? (t.variante === "Gōka Messhitsu" ? 10 : 0) : ({ 4: 8, 5: 15 }[t.nivel] ?? 0)),
};
const TURNOS_INCENDIO = 3;
const RADIO_FUENTE = 1;
const RADIO_OLA = 15;
export const RADIO_LLAMAS = 2;
const MURALLA = "DOTO001R";
const SUIKOSEN = "SUIT001R";
const LAGO = "SUIT101E";
const DOMO = "DOTO101E";
const COLUMNA = "DOTO002R";
const COLINA = "DOTO202E";
const FONDO_COLINA = 3;
/** La columna del Ganchūrō solo alcanza a quien vuela si supera estos metros (Ivan, 23-12-2026). */
const ALTURA_DE_VUELO = 10;
/** Mide de alto lo que su Rango. */
export const columnaBajoVuelo = (t: TecnicaLanzada): boolean => t.id === COLUMNA && rangoDe(t) <= ALTURA_DE_VUELO;

const base = (id: string) => id.replace(/:.*$/, "");
const redondo = (n: number) => Math.round(n * 10) / 10 + 0;
const metros = (v: number | ((p: Participante) => number) | undefined, p: Participante) => (typeof v === "function" ? v(p) : v);
const enMetros = (n: number) => String(redondo(n)).replace(".", ",");

const jutsus = (c: Combate) => (c.mapa?.elementos ?? []).filter((e) => e.jutsu);
/** Lo que uno lanzó antes de levantar su propio muro ya ha salido: ese turno no le estorba. */
export const deAhoraDe = (c: Combate, nombre: string) => (e: ElementoMapa): boolean => e.jutsu?.de === nombre && e.jutsu.turno === c.turno;
/** Un muro de jutsu que se puede romper. */
export const rompible = (e: ElementoMapa): boolean => e.jutsu?.resistencia !== undefined;

export function nombreNuevo(c: Combate, nombre: string): string {
  const hay = new Set([...(c.mapa?.elementos ?? []), ...(c.porLevantar ?? []).map((x) => x.elemento)].map((e) => e.nombre));
  let n = 1;
  while (hay.has(n > 1 ? `${nombre} ${n}` : nombre)) n++;
  return n > 1 ? `${nombre} ${n}` : nombre;
}

/** Quita elementos del mapa; quien estuviera encima o agarrado cae a lo que quede (huecos.ts). */
export function quitarDelMapa(c: Combate, van: ElementoMapa[]): void {
  if (!c.mapa || !van.length) return;
  const caen = c.participantes.filter((q) => q.pos?.z && q.pos.z > 0 && van.some((e) => apoyoDe([e.tipo === "cupula" ? { ...e, tipo: "obstaculo" } : e], q.pos!)));
  c.mapa.elementos = c.mapa.elementos.filter((e) => !van.includes(e));
  dejarCaer(c, caen);
  if (van.some((e) => e.aspecto === "fuego")) cambiaLaLuz(c);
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
export const haciaDonde = (c: Combate, p: Participante): Punto => {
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
  const aspecto = typeof d.aspecto === "function" ? d.aspecto(p) : d.aspecto;
  // Lo que se mantiene no se duplica; de lo demás puede haber varios.
  if (mantiene) quitarDelMapa(c, jutsus(c).filter((e) => e.jutsu!.de === p.nombre && e.jutsu!.id === t.id && e.tipo === "obstaculo"));
  // Kōri No Tate: [MCCKx1] estructuras a la vez; con una más, se va la primera.
  const max = valorDe(t.efectos, /^de estructuras simultaneas$/);
  const suyos = jutsus(c).filter((e) => e.jutsu!.de === p.nombre && e.jutsu!.id === t.id);
  if (max > 0 && suyos.length >= max) quitarDelMapa(c, suyos.slice(0, suyos.length - max + 1));
  const ancho = typeof d.ancho === "function" ? d.ancho(t, p) : d.ancho;
  const alto = typeof d.alto === "function" ? d.alto(t) : d.alto;
  const e: ElementoMapa = {
    nombre: nombreNuevo(c, `${t.nombre} de ${p.nombre}`),
    tipo: "obstaculo",
    ...colocar(c, p, d, ancho, haciaDonde(c, p), false),
    // Quien cae la levanta debajo de sí.
    ...(p.cayendo ? { x: redondo(p.pos.x), y: redondo(p.pos.y) } : {}),
    altura: alto,
    aspecto,
    jutsu: { de: p.nombre, id: t.id, turno: c.turno, turnos: d.turnos ?? null, resistencia, entera: resistencia, ...(mantiene ? { mantenida: true as const } : {}), ...(d.unGolpe ? { unGolpe: true as const } : {}) },
  };
  if (d.aspecto === "montaña") {
    t.enMapa = true;
    return [`${t.nombre}: ${asentarMontaña(c, p, e, d, null).resumen} Mide ${enMetros(ancho)} m de ancho y ${alto} de alto; ${resistencia} de Resistencia`];
  }
  c.mapa.elementos.push(e);
  const recoge = fraseRecogidos(recogeA(c, e), e);
  if (e.aspecto === "fuego") cambiaLaLuz(c);
  t.enMapa = true;
  return [`${t.nombre}: queda en el mapa, en (${e.x}, ${e.y}), ${enMetros(ancho)} m de ancho y ${alto} de alto, ${resistencia} de Resistencia${d.turnos ? `, ${d.turnos} turno${d.turnos > 1 ? "s" : ""}` : ""} (nombre: «${e.nombre}»)${recoge}`];
}

/**
 * Un muro corta el paso desde su segundo (Ivan, 29-12-2026): el que se declara para uno que aún no toca se guarda y no
 * estorba a los de antes. `antes`: lo que ya había en el mapa. Las montañas y lo que ya sostiene a alguien se quedan puestos.
 */
export function guardarHastaSuSegundo(c: Combate, p: Participante, antes: ElementoMapa[], segundo: number): string | null {
  if (!c.iniciativas || !c.mapa || segundo <= (c.segundo ?? 0) + 1) return null;
  const van = jutsus(c).filter((e) => !antes.includes(e) && e.jutsu!.de === p.nombre && e.tipo === "obstaculo" && e.aspecto !== "montaña" && !e.jutsu!.recogidos?.length && !c.participantes.some((q) => q.pos && dentroDe(q.pos, e)));
  if (!van.length) return null;
  c.mapa.elementos = c.mapa.elementos.filter((e) => !van.includes(e));
  c.porLevantar = [...(c.porLevantar ?? []), ...van.map((elemento) => ({ segundo, elemento }))];
  return `${van.map((e) => e.nombre).join(", ")}: se levanta en el segundo ${segundo}; antes no estorba.`;
}
/** Los que tocan en ese segundo. El de quien ya no puede actuar no llega a salir. */
export function levantarLosDelSegundo(c: Combate, s: number): string[] {
  const van = (c.porLevantar ?? []).filter((x) => x.segundo <= s);
  if (!van.length) return [];
  const quedan = c.porLevantar!.filter((x) => x.segundo > s);
  if (quedan.length) c.porLevantar = quedan;
  else delete c.porLevantar;
  return van.map(({ elemento: e }) => {
    const p = buscarParticipante(c, e.jutsu!.de);
    const no = !p || estaInconsciente(p) || p.escapado || !!motivoNoActua(p) || (e.jutsu!.mantenida && !p.mantenidas.some((m) => m.id === e.jutsu!.id));
    if (no || !c.mapa) return `${e.nombre} no llega a levantarse.`;
    c.mapa.elementos.push(e);
    // Quien se ha puesto ahí mientras tanto queda encima.
    for (const q of c.participantes) if (q.pos && !(q.pos.z ?? 0) && dentroDe(q.pos, e)) q.pos = encimaDe(c.mapa.elementos, q.pos);
    if (e.aspecto === "fuego") cambiaLaLuz(c);
    return `Se levanta ${e.nombre}.`;
  });
}

// ---- Cúpulas ----

/** Alrededor de ese punto. Encoge si hay un rival pegado: se queda fuera. */
function rodear(c: Combate, p: Participante, d: DatosCupula, radio: number, centro: Punto): Pick<ElementoMapa, "x" | "y" | "radio" | "altura" | "base"> {
  const cerca = d.encierra || d.fija ? Infinity : Math.min(...c.participantes.filter((q) => q.pos && !q.escapado && delBandoPJ(c, q) !== delBandoPJ(c, p)).map((q) => distanciaEntre(q.pos!, centro)));
  const r = redondo(Math.max(0.6, Math.min(radio, cerca - 0.3)));
  return { x: redondo(centro.x), y: redondo(centro.y), radio: r, altura: d.alto ?? Math.max(2, r), base: centro.z ?? 0 };
}

function levantarCupula(c: Combate, p: Participante, t: TecnicaLanzada, mantiene: boolean, d: DatosCupula, aliado: Participante | undefined): string[] {
  const suya = resistenciaDe(t) || (d.resistencia ? formulaDe(p, d.resistencia) : 0);
  const resistencia = suya > 0 ? suya + (d.mas?.(t, p) ?? 0) : 0;
  const turnos = (typeof d.turnos === "function" ? d.turnos(c, p) : d.turnos) ?? null;
  const radio = typeof d.radio === "function" ? d.radio(t, p) : d.radio;
  if (!c.mapa || !p.pos || resistencia <= 0 || radio <= 0) return [];
  const notas: string[] = [];
  const alcance = metros(d.alcance, p) ?? 0;
  const rivales = c.participantes.filter((q) => q.pos && !q.escapado && delBandoPJ(c, q) !== delBandoPJ(c, p)).sort((a, b) => distanciaEntre(p.pos!, a.pos!) - distanciaEntre(p.pos!, b.pos!));
  const suyo = d.encierra ? rivales[0] : aliado;
  const centro = suyo?.pos && distanciaEntre(p.pos, suyo.pos) <= alcance + 0.05 ? suyo.pos : p.pos;
  if (d.encierra && centro === p.pos) return [`${t.nombre}: no hay ningún rival a ${alcance} m`];
  if (d.empuja)
    for (const q of rivales.filter((x) => distanciaEntre(p.pos!, x.pos!) <= radio + 0.05)) {
      const e = empujar(c, p, q, d.empuja);
      if (e?.daño && !d.sinDaño) perderVida(q, e.daño);
      if (e) notas.push(`${t.nombre}: a ${q.nombre} ${d.sinDaño ? sinGolpe(e.frase) : e.frase}`);
    }
  if (mantiene || d.fija) quitarDelMapa(c, jutsus(c).filter((e) => e.tipo === "cupula" && e.jutsu!.de === p.nombre && e.jutsu!.id === t.id));
  const e: ElementoMapa = {
    nombre: nombreNuevo(c, `${d === DE_ROCA ? "Cúpula" : t.nombre} de ${p.nombre}`),
    tipo: "cupula",
    ...rodear(c, p, d, radio, centro),
    aspecto: typeof d.aspecto === "function" ? d.aspecto(p) : d.aspecto,
    jutsu: { de: p.nombre, id: t.id, turno: c.turno, turnos, resistencia, entera: resistencia, ...(mantiene ? { mantenida: true as const } : {}), tras: c.ultimoAtaque ?? 0, ...(d.encierra && !d.cercado ? { encierra: true as const } : {}), ...(d.seRehace ? { seRehace: true as const } : {}) },
  };
  c.mapa.elementos.push(e);
  if (e.aspecto === "fuego") cambiaLaLuz(c);
  t.enMapa = true;
  if (t.id === SOURAN) notas.push(...ensordecerDomos(c));
  return [...notas, `${describirCupula(c, e)}${turnos && turnos > 1 ? `. Dura ${turnos} turnos` : ""}`];
}

const describirCupula = (c: Combate, e: ElementoMapa): string => {
  const dentro = c.participantes.filter((q) => q.pos && !q.escapado && enCupula(e, q.pos)).map((q) => q.nombre);
  return `«${e.nombre}»: cúpula de ${enMetros(e.radio!)} m de radio alrededor de (${e.x}, ${e.y}), ${e.jutsu!.resistencia} de Resistencia; dentro: ${dentro.join(", ") || "nadie"}${e.jutsu!.encierra ? ". Acaba de cerrarse al terminar el turno: hasta entonces se puede salir moviéndose" : ""}`;
};

const cupulaDe = (t: TecnicaLanzada, con: string[]): DatosCupula | undefined => {
  const d = base(t.id) === MURALLA ? (con.includes(DOMO) ? DE_ROCA : undefined) : CUPULAS[base(t.id)];
  return d && (!d.vale || d.vale(t)) ? d : undefined;
};

function moverCupula(c: Combate, p: Participante, t: TecnicaLanzada, e: ElementoMapa, punto: Punto): { resumen: string } | { motivo: string } {
  const d = base(t.id) === MURALLA ? DE_ROCA : CUPULAS[base(t.id)]!;
  const alcance = metros(d.alcance, p) ?? 0;
  const lejos = distanciaEntre(p.pos!, punto);
  if (lejos > alcance + 0.05) return { motivo: alcance ? `${t.nombre} se levanta a ${enMetros(alcance)} m como mucho y ese punto está a ${enMetros(lejos)} m de ${p.nombre}.` : `${t.nombre} se levanta siempre alrededor de ${p.nombre}.` };
  Object.assign(e, rodear(c, p, d, typeof d.radio === "function" ? d.radio(t, p) : d.radio, punto));
  return { resumen: `${describirCupula(c, e)}.` };
}

// ---- Columna y colina (Ganchūrō) ----

/** Tsuchi No Oka: de ancho y de alto lo que el Rango del Ganchūrō, delante de él; con `centro` en sí mismo, él queda encima. */
function levantarColina(c: Combate, p: Participante, t: TecnicaLanzada): string[] {
  const lado = rangoDe(t);
  t.efectos = t.efectos.filter((e) => /^de rango$/.test(normal(e.tipo).trim()));
  t.marcado = true;
  if (!c.mapa || lado <= 0) return [];
  const e: ElementoMapa = {
    nombre: nombreNuevo(c, `Colina de ${p.nombre}`),
    tipo: "obstaculo",
    x: 0,
    y: 0,
    altura: lado,
    aspecto: "montaña",
    jutsu: { de: p.nombre, id: t.id, turno: c.turno, turnos: null },
  };
  const { resumen } = asentarMontaña(c, p, e, { aspecto: "montaña", ancho: lado, alto: lado, grueso: FONDO_COLINA }, null);
  t.enMapa = true;
  return [`Tsuchi No Oka: ${resumen} Mide ${enMetros(lado)} m de ancho y de alto; no tiene Resistencia ni hace daño`];
}

/** Chidōkaku (Kajūgan a nivel 5): «elevaciones de hasta 200 m». Se queda subido o, con `centro`, la levanta donde diga. */
const ELEVACION_CHIDOKAKU: DatosMuro = { aspecto: "montaña", ancho: 50, alto: 200, grueso: 20, alcance: 250 };
function levantarElevacion(c: Combate, p: Participante, t: TecnicaLanzada): string[] {
  const d = ELEVACION_CHIDOKAKU;
  const e: ElementoMapa = { nombre: nombreNuevo(c, `Montaña de ${p.nombre}`), tipo: "obstaculo", x: 0, y: 0, altura: 200, aspecto: "montaña", jutsu: { de: p.nombre, id: t.id, turno: c.turno, turnos: null } };
  const { resumen } = asentarMontaña(c, p, e, d, null);
  t.efectos = [];
  t.enMapa = true;
  return [`${t.nombre}: ${resumen} Mide 50 m de ancho, 20 de fondo y 200 de alto`];
}

/**
 * Una montaña o colina sale debajo de quien la lanza (Ivan, 23-12-2026) o, con `centro`, donde diga.
 * A quien pille lo sube; de esos, su dueño coloca a los suyos con `colocarEnMontaña`.
 */
function asentarMontaña(c: Combate, p: Participante, e: ElementoMapa, d: DatosMuro, punto: Punto | null, enPunto = false): { resumen: string } {
  // Al cambiarla de sitio no cae nadie: aún se está levantando.
  if (c.mapa!.elementos.includes(e)) {
    soltarRecogidos(c, e);
    const caian = c.caen;
    quitarDelMapa(c, [e]);
    if (caian) c.caen = caian;
    else delete c.caen;
  }
  const debajo = !punto || distanciaPlana(p.pos!, punto) < 0.1;
  Object.assign(e, colocar(c, p, d, typeof d.ancho === "number" ? d.ancho : 0, debajo ? haciaDonde(c, p) : punto, !debajo && enPunto), debajo ? { x: redondo(p.pos!.x), y: redondo(p.pos!.y) } : {});
  c.mapa!.elementos.push(e);
  const recoge = recogeA(c, e);
  const pilla = c.participantes.filter((q) => q.pos && !q.escapado && !enVuelo(q) && (recoge.includes(q) || (dentroDe(q.pos, e) && (q.pos.z ?? 0) < e.altura!)));
  for (const q of pilla) q.pos = { x: q.pos!.x, y: q.pos!.y, z: e.altura! };
  e.jutsu!.pillados = pilla.map((q) => q.nombre);
  const suyos = pilla.filter((q) => delBandoPJ(c, q) === delBandoPJ(c, p)).map((q) => q.nombre);
  return { resumen: `«${e.nombre}» se levanta en (${e.x}, ${e.y})${pilla.length ? `; deja encima, a ${enMetros(e.altura!)} m de alto, a ${pilla.map((q) => q.nombre).join(", ")}` : ""}.${suyos.length ? ` ${p.nombre} elige dónde quedan ${suyos.join(", ")} (en_montana: encima, detrás o delante).` : ""}` };
}

/**
 * Quien levanta la montaña elige dónde quedan los suyos a los que ha pillado, él incluido (Ivan,
 * 23-12-2026): «Ren: detrás; Aiko: encima». Encima, detrás (el lado contrario al rival más cercano)
 * o delante, cada uno en el sitio más próximo a donde estaba. No gasta acción ni movimientos.
 */
export function colocarEnMontaña(c: Combate, p: Participante, quienes: string): { resumen: string } | { motivo: string } {
  const e = p.ultima && suyoDeAhora(c, p, p.ultima);
  if (!e || e.aspecto !== "montaña") return { motivo: `${p.nombre} no acaba de levantar ninguna montaña o colina en el mapa.` };
  const rival = c.participantes
    .filter((q) => q.pos && !q.escapado && delBandoPJ(c, q) !== delBandoPJ(c, p))
    .sort((a, b) => distanciaPlana(a.pos!, e) - distanciaPlana(b.pos!, e))[0];
  const deLado = e.ancho! < e.largo!;
  /** De qué lado de la montaña está un punto: 1 o −1. */
  const lado = (x: Punto) => ((deLado ? x.x - e.x : x.y - e.y) >= 0 ? 1 : -1);
  const enemigo = lado(rival?.pos ?? haciaDonde(c, p));
  const hechos: string[] = [];
  const fallos: string[] = [];
  for (const parte of quienes.split(";").map((x) => x.trim()).filter(Boolean)) {
    const [nombre = "", sitio = ""] = parte.split(":").map((x) => x.trim());
    const donde = normal(sitio);
    const q = buscarParticipante(c, nombre);
    if (!q?.pos || q.escapado) fallos.push(`«${nombre}» no está en el combate`);
    else if (delBandoPJ(c, q) !== delBandoPJ(c, p)) fallos.push(`${q.nombre} no es de su bando`);
    else if (!/^(encima|detras|delante)$/.test(donde)) fallos.push(`${q.nombre}: di «encima», «detrás» o «delante»`);
    else if (!e.jutsu!.pillados?.includes(q.nombre)) fallos.push(`a ${q.nombre} no le ha pillado la montaña: se queda donde estaba`);
    else if (q.entablado || motivoNoSeMueve(q)) fallos.push(motivoNoSeMueve(q) ?? `${q.nombre} está en un entablado: antes tiene que separarse`);
    else {
      // El sitio más cercano a donde estaba, sin salirse de la montaña.
      const mx = Math.max(0, e.ancho! / 2 - 0.3);
      const my = Math.max(0, e.largo! / 2 - 0.3);
      const x = Math.max(-mx, Math.min(mx, q.pos.x - e.x));
      const y = Math.max(-my, Math.min(my, q.pos.y - e.y));
      const l = (donde === "delante" ? enemigo : -enemigo) * ((deLado ? e.ancho! : e.largo!) / 2 + 0.7);
      q.pos = asentar(c.mapa!.elementos, donde === "encima" ? { x: e.x + x, y: e.y + y, z: e.altura! } : deLado ? { x: e.x + l, y: e.y + y } : { x: e.x + x, y: e.y + l });
      hechos.push(`${q.nombre}, ${sitio.toLowerCase()} (${q.pos.x}, ${q.pos.y}${q.pos.z ? `, a ${enMetros(q.pos.z)} m de alto` : ""})`);
    }
  }
  const no = fallos.length ? `No se colocan: ${fallos.join("; ")}.` : "";
  return hechos.length ? { resumen: `${e.nombre}: ${hechos.join("; ")}.${no ? ` ${no}` : ""}` } : { motivo: no || "Di a quién y dónde: «Ren: detrás; Aiko: encima»." };
}

/** El Ganchūrō deja su columna al final de su recorrido, delante de a quien ha golpeado o donde se acaba su Rango. */
function dejarColumna(c: Combate, p: Participante, t: TecnicaLanzada, obj: Participante | null): string | null {
  const desde = t.tiro?.desde ?? p.pos;
  if (t.marcado || !c.mapa || !desde) return null;
  const rival = objetivoDe(c, p, []);
  const mira = miraA(c, p) ?? { x: 0, y: 1 };
  const hacia = obj?.pos ?? t.tiro?.hacia ?? t.centro ?? rival?.pos ?? { x: desde.x + mira.x, y: desde.y + mira.y };
  const l = distanciaPlana(desde, hacia);
  // Quien cae puede levantarla debajo de sí.
  const debajo = !obj && !!p.cayendo && !!p.pos && distanciaPlana(p.pos, t.centro ?? hacia) < 1.5;
  if (l < 0.1 && !debajo) return null;
  t.marcado = true;
  const en = (d: number): Punto => ({ x: desde.x + ((hacia.x - desde.x) * d) / (l || 1), y: desde.y + ((hacia.y - desde.y) * d) / (l || 1) });
  let radio = 1;
  let d: number;
  if (obj) {
    radio = Math.max(0.3, Math.min(1, (l - 1) / 2));
    d = Math.max(l / 2, l - radio - 0.5);
  } else if (debajo) d = 0;
  else {
    // Hasta su Rango, o hasta lo que lo pare.
    d = Math.max(1.5, rangoDe(t) || l);
    while (d > 1.5 && obstaculoEntre(c, desde, en(d + 0.5))) d -= 0.5;
    const hueco = Math.min(...c.participantes.filter((q) => q.pos && !q.escapado).map((q) => distanciaPlana(q.pos!, en(d))));
    radio = Math.max(0.3, Math.min(1, hueco - 0.3));
  }
  const resistencia = formulaDe(p, "CCK/2") + rocosoDe(p, t);
  const altura = Math.max(2, rangoDe(t));
  const e: ElementoMapa = {
    nombre: nombreNuevo(c, `Columna de ${p.nombre}`),
    tipo: "obstaculo",
    ...(debajo ? { x: redondo(p.pos!.x), y: redondo(p.pos!.y) } : { x: redondo(en(d).x), y: redondo(en(d).y) }),
    radio: redondo(radio),
    altura,
    aspecto: "roca",
    jutsu: { de: p.nombre, id: t.id, turno: c.turno, turnos: null, resistencia, entera: resistencia },
  };
  c.mapa.elementos.push(e);
  return `Queda en pie «${e.nombre}» en (${e.x}, ${e.y}): ${enMetros(altura)} m de alto y ${resistencia} de Resistencia.${fraseRecogidos(recogeA(c, e), e)}`;
}

/** Ryūsa Bakuryū: los 30 m que ha arrasado quedan cubiertos de arena, haya dado o no. */
function dejarArena(c: Combate, p: Participante, t: TecnicaLanzada): string | null {
  if (t.marcado || !p.pos) return null;
  t.marcado = true;
  const hacia = t.centro ?? objetivoDe(c, p, [])?.pos ?? haciaDonde(c, p);
  const l = distanciaPlana(p.pos, hacia) || 1;
  const en = (n: "x" | "y") => p.pos![n] + ((hacia[n] - p.pos![n]) / l) * RADIO_OLA;
  const nota = ponerSuelo(c, p, t, { aspecto: "arena", radio: RADIO_OLA }, { x: en("x"), y: en("y") }, false);
  return nota && `${nota}.`;
}

/** Al cerrar el turno: las que no han golpeado a nadie, y la arena de la ola de los Jiki. */
export const columnasAlFinal = (c: Combate): string[] =>
  (c.pendientes ?? []).flatMap((x) => {
    const jiki = x.tecnica.id === OLA ? buscarParticipante(c, x.atacante) : null;
    const arena = jiki ? dejarArena(c, jiki, x.tecnica) : null;
    if (arena) return [arena];
    // La esfera de niebla que no ha dado a nadie estalla donde iba.
    const heizu = esShikan(x.tecnica) && !x.tecnica.marcado ? buscarParticipante(c, x.atacante) : null;
    const va = heizu?.pos && (x.tecnica.tiro?.hacia ?? x.tecnica.centro ?? objetivoDe(c, heizu, [])?.pos);
    if (heizu && va) {
      x.tecnica.marcado = true;
      return estallarShikan(c, heizu, va, x.tecnica.nombre).map((n) => `${n}.`);
    }
    const p = x.tecnica.id === COLUMNA ? buscarParticipante(c, x.atacante) : null;
    const nota = p ? dejarColumna(c, p, x.tecnica, null) : null;
    return nota ? [nota] : [];
  });

/** Lo último que ha puesto en el mapa con esa técnica, este turno. */
const suyoDeAhora = (c: Combate, p: Participante, t: TecnicaLanzada) => jutsus(c).filter((e) => e.jutsu!.de === p.nombre && e.jutsu!.id === t.id && e.jutsu!.turno === c.turno).at(-1);
export const ponTerreno = (c: Combate, p: Participante, t: TecnicaLanzada): boolean => !!suyoDeAhora(c, p, t);

/** `centro` en usar_tecnica: el muro o el suelo va ahí, si llega. */
export function moverTerreno(c: Combate, p: Participante, t: TecnicaLanzada, punto: Punto): { resumen: string } | { motivo: string } | null {
  const e = suyoDeAhora(c, p, t);
  if (!e || !p.pos) return null;
  if (e.tipo === "cupula") return moverCupula(c, p, t, e, punto);
  if (base(t.id) === COLUMNA) return asentarMontaña(c, p, e, { aspecto: "montaña", ancho: e.altura!, alto: e.altura!, grueso: FONDO_COLINA }, punto);
  const lejos = distanciaPlana(p.pos, punto);
  const h = medidasDeHueco(p, t);
  if (h) {
    if (lejos > h.alcance + 0.05) return { motivo: `${t.nombre} abre el suelo a ${enMetros(h.alcance)} m como mucho y ese punto está a ${enMetros(lejos)} m de ${p.nombre}.` };
    Object.assign(e, deTraves(p, h, punto));
    return { resumen: `${describirHueco(c, e)}.` };
  }
  const d = base(t.id) === "IWADOT" ? ELEVACION_CHIDOKAKU : MUROS[base(t.id)];
  if (!d) {
    const s = SUELOS_AL_LANZAR[base(t.id)];
    if (s && !s.delante) return null;
    if (s && lejos > ALCANCE_CUERPO + 2 + 0.05) return { motivo: `${t.nombre} sale justo delante de ${p.nombre}: ese punto está a ${enMetros(lejos)} m.` };
    Object.assign(e, { x: punto.x, y: punto.y });
    return { resumen: `${e.nombre} queda en (${e.x}, ${e.y}).` };
  }
  if (lejos < 0.1 && !p.cayendo && !e.jutsu!.recogidos?.some((r) => r.nombre === p.nombre) && d.aspecto !== "montaña") return { motivo: `${t.nombre} no puede levantarse encima de ${p.nombre}: di otro punto.` };
  const alcance = metros(d.alcance, p) ?? 1;
  // Los que salen pegados al usuario: el punto dice hacia dónde.
  if (alcance > 1 && lejos > alcance + 0.05) return { motivo: `${t.nombre} se levanta a ${enMetros(alcance)} m como mucho y ese punto está a ${enMetros(lejos)} m de ${p.nombre}.` };
  if (d.aspecto === "montaña") return asentarMontaña(c, p, e, d, punto, true);
  const ancho = Math.max(e.ancho!, e.largo!);
  const debajo = lejos < 0.1 && !!e.jutsu!.recogidos;
  soltarRecogidos(c, e);
  Object.assign(e, debajo ? { x: redondo(p.pos.x), y: redondo(p.pos.y) } : colocar(c, p, d, ancho, punto, alcance > 1));
  return { resumen: `${e.nombre} se levanta en (${e.x}, ${e.y}), de cara a (${punto.x}, ${punto.y}).${fraseRecogidos(recogeA(c, e), e)}` };
}

const sinGolpe = (frase: string) => frase.replace(/[^.;]*\bde daño\b[^.;]*/g, "").trim();

/** Ichigun Keibi: al cerrar el turno, los osos corren hasta los 50 m y se llevan por delante a los rivales. Empujan, no dañan. */
function correrOsos(c: Combate, e: ElementoMapa): string[] {
  const p = buscarParticipante(c, e.jutsu!.de);
  if (!p) return [];
  const centro = { ...p, pos: { x: e.x, y: e.y } };
  return c.participantes
    .filter((q) => q.pos && !q.escapado && !enVuelo(q) && !bajoTierra(q) && (q.pos.z ?? 0) < e.altura! && delBandoPJ(c, q) !== delBandoPJ(c, p) && distanciaPlana(q.pos, e) < FIN_DE_LOS_OSOS)
    .sort((a, b) => distanciaPlana(b.pos!, e) - distanciaPlana(a.pos!, e))
    .map((q) => {
      empujar(c, centro, q, redondo(FIN_DE_LOS_OSOS - distanciaPlana(q.pos!, e)));
      return `Los osos de ${e.nombre} se llevan por delante a ${q.nombre} hasta (${redondo(q.pos!.x)}, ${redondo(q.pos!.y)}), sin hacerle daño.`;
    });
}

/** Souran Hora: con los chillidos, dentro del domo no se oye. A las invocaciones de quien lo levanta no les afecta. */
export function ensordecerDomos(c: Combate): string[] {
  const domos = jutsus(c).filter((e) => e.jutsu!.id === SOURAN);
  const nuevos: string[] = [];
  for (const q of c.participantes) {
    const dentro = domos.find((e) => q.pos && !q.escapado && enCupula(e, q.pos) && q.invocador !== e.jutsu!.de);
    const previa = q.efectos.find((e) => e.origen === SOURAN);
    if (dentro && !previa) {
      q.efectos.push({ nombre: SORDO, valor: 1, nivel: null, turnos: null, origen: SOURAN, tecnica: dentro.nombre });
      nuevos.push(q.nombre);
    } else if (!dentro && previa) q.efectos = q.efectos.filter((e) => e !== previa);
  }
  return nuevos.length ? [`con los chillidos de los murciélagos no oyen: ${nuevos.join(", ")}`] : [];
}

/** Se repara en cualquier turno: no espera cooldown. */
export const seRepara = (id: string): boolean => id === SHOHEKI;
/** Kyūkyoku No Shōheki: 40 de Chakra y vuelve a estar entera, una vez por turno. */
export function motivoReparar(c: Combate | undefined, p: Participante, id: string, variante?: string): string | null {
  if (id !== SHOHEKI || !/reparar/.test(normal(variante ?? ""))) return null;
  const e = c && jutsus(c).find((x) => x.jutsu!.id === SHOHEKI && x.jutsu!.de === p.nombre);
  if (!e) return `${p.nombre} no tiene en pie la barrera de Kyūkyoku No Shōheki: no hay nada que reparar.`;
  return e.jutsu!.reparada === c!.turno ? `${p.nombre} ya ha reparado la barrera este turno (una vez por turno).` : null;
}
function repararBarrera(c: Combate, p: Participante): string[] {
  const e = jutsus(c).find((x) => x.jutsu!.id === SHOHEKI && x.jutsu!.de === p.nombre);
  if (!e) return [];
  Object.assign(e.jutsu!, { resistencia: e.jutsu!.entera, reparada: c.turno });
  return [`${e.nombre} vuelve a tener ${e.jutsu!.entera} de Resistencia`];
}

/** Lo que le pasa a quien golpea ciertos muros: los tres solo responden a quien los toca. */
function alTocarMuro(c: Combate, a: Participante, e: Pick<ElementoMapa, "nombre" | "jutsu">, t: TecnicaLanzada, quedaba: number, daño: number): string {
  if (!esCuerpoACuerpo(t)) return "";
  const id = e.jutsu!.id;
  if (id === OTAKEBI) return ` El muro de sonido retumba. ${dejarAturdido(a, 1, { id, nombre: e.nombre })}`;
  const dueño = buscarParticipante(c, e.jutsu!.de);
  if (id === KADATE && dueño) {
    const quema = formulaDe(dueño, "MCCKx1");
    recibir(a, 0, efectosAlCuerpo([{ valor: quema, tipo: "de Lesión por Quemadura" }], e.nombre));
    return ` ${a.nombre} se quema al tocarla: ${quema} de Lesión por Quemadura.`;
  }
  // Kaiten: el daño que sobra del enfrentamiento, para quien choca contra ella.
  const sobra = quedaba - daño;
  if (id !== KAITEN || sobra <= 0) return "";
  perderVida(a, sobra);
  return ` La rotación le devuelve a ${a.nombre} ${sobra} de daño (${a.vida} / ${a.vidaMax} PV).`;
}

/** Lo que le hace esa técnica: el daño «a defensas» cuenta, la cera sufre el doble con Katon y la embestida de Sanhebi rompe el doble. */
const dañoAlMuro = (e: ElementoMapa, t: TecnicaLanzada) => (dañoDe(t) + dañoSi(t, "defensa")) * (e.aspecto === "cera" && elementoLanzada(t) === "katon" ? 2 : 1) * (esEmbestida(t) ? 2 : 1);

export const golpearMuro = (c: Combate, e: ElementoMapa, daño: number): string => gastar(c, e, daño);
function gastar(c: Combate, e: ElementoMapa, daño: number): string {
  const j = e.jutsu!;
  if (j.unGolpe) {
    quitarDelMapa(c, [e]);
    const p = buscarParticipante(c, j.de);
    const nube = p ? estallarShikan(c, p, { x: e.x, y: e.y }, e.nombre) : [];
    return `${e.nombre} lo para entero y estalla${nube.length ? `; ${nube.join(". ")}` : ""}`;
  }
  j.resistencia = Math.max(0, j.resistencia! - daño);
  if (j.resistencia > 0 && j.seRehace) {
    j.resistencia = j.entera!;
    return `${e.nombre} aguanta y se rehace: ${j.resistencia} de Resistencia`;
  }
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
export function chocarConMuros(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada): { gastado: number; frase: string; deshacer: () => void; tocar: () => string } | null {
  if (!c.mapa || a === o || !jutsus(c).some((e) => e.jutsu!.resistencia !== undefined)) return null;
  const antes = { elementos: c.mapa.elementos, alturas: c.participantes.map((q) => q.pos), nubes: c.nubes, contra: t.contraMuros, vapor: c.vapor, caen: c.caen };
  const resistencias = jutsus(c).map((e) => [e, e.jutsu!.resistencia] as const);
  const frases: string[] = [];
  const tocados: (() => string)[] = [];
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
    const quedaba = e.jutsu!.resistencia!;
    const quita = e.jutsu!.unGolpe ? daño : Math.min(daño, quedaba);
    tocados.push(() => alTocarMuro(c, a, e, t, quedaba, daño));
    t.contraMuros = { ...t.contraMuros, [e.nombre]: quita };
    gastado += quita;
    const da = dondeDa(e, a.pos, o.pos);
    fundirHielo(c, t, e, da);
    vaporEnMuro(c, t, e, da);
    frases.push(`${t.nombre} choca contra ${e.nombre} con ${daño} de daño: ${gastar(c, e, daño)}.`);
  }
  if (!frases.length && !gastado) return null;
  return {
    gastado,
    frase: frases.join(" "),
    tocar: () => tocados.map((f) => f()).join(""),
    deshacer: () => {
      c.mapa!.elementos = antes.elementos;
      if (antes.nubes) c.nubes = antes.nubes;
      else delete c.nubes;
      c.participantes.forEach((q, i) => (q.pos = antes.alturas[i]));
      for (const [e, r] of resistencias) if (r !== undefined) e.jutsu!.resistencia = r;
      if (antes.caen) c.caen = antes.caen;
      else delete c.caen;
      if (antes.vapor) c.vapor = antes.vapor;
      else delete c.vapor;
      if (antes.contra) t.contraMuros = antes.contra;
      else delete t.contraMuros;
    },
  };
}

/**
 * Tsūga (tsuga.ts): los muros de jutsu que encuentra en su línea sin nadie detrás contra quien resolverlo. Si los rompe, sigue
 * con lo que le sobra; si no, se queda ante él.
 */
export function embestirMuros(c: Combate, a: Participante, t: TecnicaLanzada, delante: () => ElementoMapa | undefined): string[] {
  const frases: string[] = [];
  for (let i = 0; i < 8; i++) {
    const e = delante();
    if (!e?.jutsu || !rompible(e) || t.contraMuros?.[e.nombre] !== undefined) break;
    const enPie = new Set(c.mapa!.elementos.map((x) => x.nombre));
    const daño = Math.max(0, dañoAlMuro(e, t) - Object.entries(t.contraMuros ?? {}).reduce((s, [n, v]) => s + (enPie.has(n) ? 0 : v), 0));
    if (daño <= 0) break;
    const quedaba = e.jutsu.resistencia!;
    t.contraMuros = { ...t.contraMuros, [e.nombre]: e.jutsu.unGolpe ? daño : Math.min(daño, quedaba) };
    frases.push(`${t.nombre} choca contra ${e.nombre} con ${daño} de daño: ${gastar(c, e, daño)}.${alTocarMuro(c, a, e, t, quedaba, daño)}`);
  }
  return frases;
}

/** Objetivo: un muro por su nombre, o «muro de X» (el último que levantó). */
export function objetivoMuro(c: Combate, nombre: string): ElementoMapa | null {
  if (buscarParticipante(c, nombre)) return null;
  const n = normal(nombre).trim();
  const muros = jutsus(c).filter((e) => e.jutsu!.resistencia !== undefined);
  const de = /^(?:el\s+)?muro\s+de\s+(.+)$/.exec(n)?.[1];
  return muros.find((e) => normal(e.nombre) === n) ?? (de ? muros.filter((e) => normal(e.jutsu!.de) === de).at(-1) : undefined) ?? null;
}

/** El punto de algo redondo que tiene más cerca, por el lado de quien ataca (dentro o fuera de la cúpula). */
function alBordeDe(e: ElementoMapa, p: Punto): Punto {
  const l = distanciaPlana(p, e);
  const r = e.radio! + (l < e.radio! ? -0.05 : 0.05);
  const u = l > 0.01 ? { x: (p.x - e.x) / l, y: (p.y - e.y) / l } : { x: 0, y: 1 };
  return { x: e.x + u.x * r, y: e.y + u.y * r, ...(p.z ? { z: p.z } : {}) };
}

export function atacarMuro(c: Combate, nombreAtacante: string, e: ElementoMapa, opciones: { tecnica?: string; respuesta?: string }): ResultadoAtaque | { motivo: string } {
  const a = buscarParticipante(c, nombreAtacante);
  if (!a) return { motivo: `«${nombreAtacante}» no está en el combate.` };
  // El punto del muro que tiene más cerca hace de objetivo para medir.
  const rx = (e.ancho ?? 1) / 2;
  const ry = (e.largo ?? 1) / 2;
  const cerca = a.pos && e.radio !== undefined ? alBordeDe(e, a.pos) : a.pos ? { x: Math.max(e.x - rx, Math.min(e.x + rx, a.pos.x)), y: Math.max(e.y - ry, Math.min(e.y + ry, a.pos.y)) } : { x: e.x, y: e.y };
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
    fundirHielo(c, t, e, cerca);
    vaporEnMuro(c, t, e, cerca);
    const quedaba = e.jutsu!.resistencia!;
    const queda = gastar(c, e, daño);
    return { resumen: `${t.nombre} golpea ${e.nombre} con ${daño} de daño: ${queda}.${alTocarMuro(c, a, e, t, quedaba, daño)}`, ...nada };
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
  if (d.grieta) return describirHueco(c, abrirHueco(c, p, t, { aspecto: "grieta", ...d.grieta }, centro));
  const radio = (typeof d.radio === "function" ? d.radio(t) : d.radio) ?? (radioDeArea(t) || t.efectos.reduce((s, e) => Math.max(s, /^de radio\b/.test(normal(e.tipo).trim()) ? (e.valor ?? 0) : 0), 0));
  if (radio <= 0) return null;
  if (d.aspecto !== "crater") quitarDelMapa(c, jutsus(c).filter((e) => e.jutsu!.de === p.nombre && e.jutsu!.id === t.id));
  const hondo = d.aspecto === "crater" ? ((typeof d.hondo === "function" ? d.hondo(t) : d.hondo) ?? HONDO_CRATER) : 0;
  const nombre = nombreNuevo(c, `${d.aspecto === "crater" ? "Cráter de " : ""}${t.variante && d.aspecto === "lodo" ? t.variante : t.nombre} de ${p.nombre}`);
  c.mapa.elementos.push({ nombre, tipo: "suelo", x: redondo(centro.x), y: redondo(centro.y), radio, ...(hondo ? { hondo } : {}), aspecto: d.aspecto, jutsu: { de: p.nombre, id: t.id, turno: c.turno, nivel: t.nivel, turnos: d.turnos ?? null, ...(mantiene ? { mantenida: true as const } : {}) } });
  return `${nombre}: ${radio} m de radio en el mapa, alrededor de (${redondo(centro.x)}, ${redondo(centro.y)})`;
}

/** Al lanzar una técnica: levanta su muro, cubre su suelo o repara la muralla. */
export function cambiarTerreno(c: Combate | undefined, p: Participante, t: TecnicaLanzada, mantiene: boolean, con: string[], aliados: Participante[] = []): string[] {
  if (!c?.mapa || !p.pos) return [];
  const id = base(t.id);
  // El pulso de nivel 5 del Rainu Hariken es la cúpula, que estalla.
  if (id === HURACAN && t.nivel === 5) quitarDelMapa(c, jutsus(c).filter((e) => e.jutsu!.de === p.nombre && e.jutsu!.id === t.id));
  if (id === COLUMNA) return con.includes(COLINA) ? levantarColina(c, p, t) : [];
  const hueco = medidasDeHueco(p, t);
  if (hueco) {
    // No levanta nada: ni Resistencia ni daño.
    t.efectos = [];
    t.enMapa = true;
    const h = haciaDonde(c, p);
    const l = distanciaPlana(p.pos, h) || 1;
    // Sin `centro`, delante de él y sin pillarlo.
    const m = Math.min(hueco.alcance, (hueco.radio ?? hueco.largo! / 2) + 1);
    return [`${t.nombre}: ${describirHueco(c, abrirHueco(c, p, t, hueco, { x: p.pos.x + ((h.x - p.pos.x) / l) * m, y: p.pos.y + ((h.y - p.pos.y) / l) * m }))}`];
  }
  if (id === "IWADOT" && t.variante === ELEVACION) return levantarElevacion(c, p, t);
  const cupula = cupulaDe(t, con);
  if (cupula) return levantarCupula(c, p, t, mantiene, cupula, aliados.find((q) => q !== p));
  if (id === "DOTO102E") return repararMuralla(c, p);
  if (id === SHOHEKI) return repararBarrera(c, p);
  if (id === SUIKOSEN && mantiene) p.chorro = { desde: c.turno, ...(con.includes(LAGO) ? { lago: true as const } : {}) };
  else if (id === SUIKOSEN && con.includes(LAGO)) p.chorro = { desde: c.turno, lago: true };
  if (id === TENKKENRO && t.nivel === 4 && !t.variante) return pulverizar(c, p, t);
  const d = SUELOS_AL_LANZAR[id];
  if (!d) return levantarMuro(c, p, t, mantiene);
  const h = haciaDonde(c, p);
  const l = distanciaPlana(p.pos, h) || 1;
  const m = d.delante ?? 0;
  const nota = ponerSuelo(c, p, t, d, { x: p.pos.x + ((h.x - p.pos.x) / l) * m, y: p.pos.y + ((h.y - p.pos.y) / l) * m }, mantiene);
  return nota ? [nota] : [];
}

/** Tenkkenro: los 36 muros con kanji y todo lo de dentro, hecho arena. */
function pulverizar(c: Combate, p: Participante, t: TecnicaLanzada): string[] {
  const nota = ponerSuelo(c, p, t, SUELOS_AL_LANZAR[TENKKENRO]!, p.pos!, false);
  const radio = SUELOS_AL_LANZAR[TENKKENRO]!.radio as (t: TecnicaLanzada) => number;
  const caen = c.mapa!.elementos.filter((e) => derribable(e) && distanciaPlana(e, p.pos!) <= radio(t));
  const n = caen.length ? derribar(c, caen) : null;
  for (const m of murosDeKanji(p.pos!)) c.mapa!.elementos.push({ ...m, jutsu: { de: p.nombre, id: t.id, turno: c.turno, nivel: t.nivel, turnos: null } });
  return [`${t.nombre}: 36 muros con kanji de 10 m de alto, a 90 m alrededor de ${p.nombre}; todo lo de dentro es arena${n ? `. ${n}` : ""}`, ...(nota ? [nota] : [])];
}

/** Al caer el golpe: cráteres, pantanos y terreno incendiado, una vez por técnica. */
export function marcarTerreno(c: Combate, atq: Participante, t: TecnicaLanzada, donde: Punto | undefined, obj: Participante): string | null {
  if (t.id === COLUMNA) return dejarColumna(c, atq, t, obj);
  const centro = t.centroUsuario ? atq.pos : (t.centro ?? donde);
  if (esShikan(t) && !t.marcado && donde) {
    t.marcado = true;
    return `${estallarShikan(c, atq, donde, t.nombre).join(". ")}.`;
  }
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
  const turnos = enArena(c, { x: centro.x, y: centro.y }) ? TURNOS_FUEGO_EN_ARENA : TURNOS_INCENDIO;
  c.zonas = [...(c.zonas ?? []).filter((z) => !(z.de === atq.nombre && z.tecnica === t.nombre)), { de: atq.nombre, tecnica: t.nombre, quemadura, turnos, sitios: [{ x: redondo(centro.x), y: redondo(centro.y), radio }] }];
  cambiaLaLuz(c);
  const agua = apagarSobreAgua(c);
  if (agua && !c.zonas.some((z) => z.de === atq.nombre && z.tecnica === t.nombre)) return `${t.nombre} cae entera en el agua: el suelo no llega a arder.`;
  return `${agua ? `${agua} ` : ""}El terreno arde en ${radio} m alrededor de (${redondo(centro.x)}, ${redondo(centro.y)}) durante ${turnos} turno${turnos > 1 ? "s" : ""}${turnos < TURNOS_INCENDIO ? " (en la arena no hay qué quemar)" : ""}: ${quemadura} de Lesión por Quemadura a quien siga dentro al cerrar cada turno.`;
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
  return c.participantes.filter((q) => (q.pos ? !(q.pos.z ?? 0) && !q.escapado && !bajoTierra(q) && z.sitios!.some((s) => arde(s, q.pos!)) : (z.dentro ?? []).includes(q.nombre))).map((q) => q.nombre);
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
      if (j.id === OSOS) avisos.push(...correrOsos(c, e));
      avisos.push(`Desaparece ${e.nombre}.`);
    } else if (MUROS[base(j.id)]?.regenera && j.turno < c.turno && j.resistencia! < j.entera!) {
      j.resistencia = Math.min(j.entera!, j.resistencia! + Math.ceil((j.entera! - j.resistencia!) / 2));
      avisos.push(`${e.nombre} se rehace: ${j.resistencia} de Resistencia.`);
    }
  }
  quitarDelMapa(c, van);
  ensordecerDomos(c);
  for (const p of c.participantes) avisos.push(...aguaDelSuikosen(c, p));
  return avisos;
}

/** Suikōsen: el lago del Suijin No Mizuumi mientras lo mantiene y la fuente que deja al terminar. */
function aguaDelSuikosen(c: Combate, p: Participante): string[] {
  const k = p.chorro;
  if (!k || !p.pos || !c.mapa) return [];
  const turnos = c.turno - k.desde;
  const sigue = p.mantenidas.some((m) => m.id === SUIKOSEN);
  const nombre = `Lago de ${p.nombre}`;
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
  if (e || (!k.lago && !dejaFuente(p, turnos))) return [];
  return verterAgua(c, p, p.pos, RADIO_FUENTE).map((x) => `${x}.`);
}
