/**
 * Combate: la lava como terreno (Ivan, 24-12-2026: «es como una mezcla entre fuego y tierra»).
 *
 * - Hay lava en el escenario (elementos «lava», como los ríos) y la dejan los jutsus Kazan que la
 *   sacan del suelo o la derraman (`DEJAN_LAVA`): son zonas de `Combate.zonas` con `lava`.
 * - Del fuego: a quien la pisa le quita un 10 % de su Vida máxima y le deja Lesión por Quemadura, una
 *   vez por turno, al entrar, al cruzarla o al cerrar el turno dentro. A oscuras alumbra 5 m (luz.ts).
 * - De la tierra: la de un jutsu se endurece sola a los turnos que dure, y antes si le cae un Suiton
 *   o agua. Sobre agua no llega a quedarse.
 * - Kinobori No Waza a nivel 3: «en la lava solo sufre quemaduras por la cercanía»: por 5 de Chakra
 *   la pisa sin perder Vida, solo con la Quemadura.
 * - Hielo y lava (Ivan, 24-12-2026: «crean 1 turno de niebla en la zona por turno interactuado», «por
 *   motor»): por cada turno en que se tocan, niebla el turno siguiente.
 * - Los Kazan ganan 5 de Control de Chakra junto a la lava (Ivan, 24-12-2026), como los Jiki con la arena.
 *
 * Decisiones de Claude: «junto a la lava» es a 5 m o menos, hasta donde llega su luz, la pisen o no.
 * No le hace nada a quien vuela, está subido a algo o lleva la armadura de lava
 * (Shakugaikōken); a los demás sí, también a quien la lanza y a los suyos. La Quemadura es la de quien
 * la lanza ([MCCKx1], como un Katon) y, en la del escenario, una Lesión media. La de un jutsu dura 3
 * turnos, como el terreno incendiado, y la de los globos del Yōgan Gurōbu, uno («tras unos segundos, se
 * solidifican»). La del escenario no se enfría. La niebla ocupa 5 m alrededor de donde se tocan; se
 * tocan un muro o una cúpula de hielo y la lava, una técnica Hyōton que cae en la lava, una de lava
 * contra el hielo y las dos al chocar.
 */
import { centroDelArea, efectosAlCuerpo, quitarEfecto, recibir } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { pegadas } from "./electricidad.js";
import { quienGasta } from "./invocaciones.js";
import { cambiaLaLuz } from "./medidores.js";
import { dentroDe, distanciaPlana, enAgua, type ElementoMapa, type Punto } from "./posiciones.js";
import { buscarParticipante, moverAumento, valorDe } from "./preparar.js";
import { elementoLanzada } from "./resistencias.js";
import { chakraDisponible, pagarChakra } from "./senjutsu.js";
import { formulaDe } from "./tecnicas.js";
import { finDeTiro, finesDeCono } from "./trayectoria.js";
import { enVuelo } from "./vuelo.js";

/** Parte de la Vida máxima que quita. */
const PARTE_DE_VIDA = 10;
/** Quemadura de la lava del escenario: Lesión media (normas 14). */
export const QUEMADURA_NATURAL = 15;
const TURNOS_LAVA = 3;
/** Kinobori No Waza a nivel 3. */
export const NIVEL_KINOBORI = 3;
const CHAKRA_KINOBORI = 5;
const ARMADURA = "KAZA303E";
export const RADIO_VAPOR = 5;
export const VAPOR = "HIELO_Y_LAVA";

interface DejaLava {
  radio: number;
  turnos?: number;
  /** El terreno se funde también desde quien la lanza hasta donde estalla. */
  reguero?: true;
  /** Cada proyectil deja la suya. */
  porGolpe?: true;
}
const DEJAN_LAVA: Record<string, DejaLava> = {
  // Shakuryūhōgan: «el terreno se funde levemente» hasta el objetivo y ahí hay «una pequeña erupción».
  KAZA003R: { radio: 1, reguero: true },
  // Yōgan Gurōbu: globos que revientan y se solidifican tras unos segundos.
  KAZA203E: { radio: 1, turnos: 1, porGolpe: true },
  // Funka No Hashira: «en un radio de 3 metros».
  KAZA301E: { radio: 3 },
  // Yōkai No Jutsu: «cubre un radio de 2 metros al caer».
  KAZA302E: { radio: 2 },
};
/** Las que llevan lava aunque no la dejen en el suelo. */
const CON_LAVA = [...Object.keys(DEJAN_LAVA), "KAZA002R", "KAZA202E", ARMADURA];

const base = (id: string) => id.replace(/:.*$/, "");
const redondo = (n: number) => Math.round(n * 10) / 10 + 0;

type Forma = Pick<ElementoMapa, "x" | "y" | "radio" | "ancho" | "largo">;
interface Lava {
  sitio: ElementoMapa;
  quemadura: number;
}
/** Toda la del campo: la del escenario y la de los jutsus. */
function lavasDe(c: Combate): Lava[] {
  return [
    ...(c.mapa?.elementos ?? []).filter((e) => e.tipo === "lava").map((sitio) => ({ sitio, quemadura: QUEMADURA_NATURAL })),
    ...(c.zonas ?? []).filter((z) => z.lava).flatMap((z) => (z.sitios ?? []).map((s) => ({ sitio: { nombre: z.tecnica, tipo: "lava" as const, ...s }, quemadura: z.quemadura }))),
  ];
}

const pisa = (p: Punto, e: Forma) => !(p.z ?? 0) && dentroDe(p, e as ElementoMapa);

/** La ruta, a trozos cortos. */
function pasos(ruta: Punto[]): Punto[] {
  return ruta.slice(1).flatMap((b, i) => {
    const a = ruta[i]!;
    const n = Math.max(1, Math.ceil(distanciaPlana(a, b) / 0.25));
    return Array.from({ length: n + 1 }, (_, k) => ({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n, z: (a.z ?? 0) + (((b.z ?? 0) - (a.z ?? 0)) * k) / n }));
  });
}

/** El primer sitio en que esa ruta entra en la lava (salir de la que ya se pisa no cuenta). También para la app, con el mapa del panel. */
export function entraEnLava<T extends Forma>(lavas: T[], ruta: Punto[]): T | null {
  let fuera = false;
  for (const q of pasos(ruta)) {
    const en = lavas.find((e) => pisa(q, e));
    if (en && fuera) return en;
    if (!en) fuera = true;
  }
  return null;
}

export const enLava = (c: Combate, p: Punto | undefined): boolean => !!p && lavasDe(c).some((l) => pisa(p, l.sitio));

function quemar(c: Combate, p: Participante, lava: Lava): string | null {
  if (p.quemadoEnLava === c.turno || p.escapado || enVuelo(p) || p.mantenidas.some((m) => base(m.id) === ARMADURA)) return null;
  p.quemadoEnLava = c.turno;
  const paga = quienGasta(c, p);
  const pies = !!p.pisaLava && chakraDisponible(paga) >= CHAKRA_KINOBORI;
  if (pies) pagarChakra(paga, CHAKRA_KINOBORI);
  const yaA0 = p.vida <= 0;
  const daño = pies ? 0 : Math.max(1, Math.round(p.vidaMax / PARTE_DE_VIDA));
  recibir(p, daño, efectosAlCuerpo([{ valor: lava.quemadura, tipo: "de Lesión por Quemadura" }], "LAVA"));
  if (yaA0 && daño) return `${p.nombre} estaba a 0 PV y sigue en la lava: muere (normas 13.2${p.esPJ ? "; muerte_del_pj" : ""}).`;
  return pies
    ? `${p.nombre} pisa la lava con el Kinobori No Waza (${CHAKRA_KINOBORI} de Chakra): solo la Quemadura, ${lava.quemadura} de Lesión.`
    : `${p.nombre} se quema en la lava: ${daño} de Daño (${p.vida} / ${p.vidaMax} PV) y ${lava.quemadura} de Lesión por Quemadura.`;
}

/** Al moverse o si lo empujan: la que cruza por el camino. */
export function quemarAlPasar(c: Combate, p: Participante, ruta: Punto[]): string | null {
  const todas = lavasDe(c);
  if (!todas.length || enVuelo(p)) return null;
  const sitio = entraEnLava(todas.map((l) => l.sitio), ruta);
  return sitio && quemar(c, p, todas.find((l) => l.sitio === sitio)!);
}

/** Al cerrar el turno: quien sigue dentro y no se ha quemado ya este turno. */
export function lavaAlFinal(c: Combate): string[] {
  const todas = lavasDe(c);
  if (!todas.length) return [];
  return c.participantes.flatMap((p) => {
    const l = p.pos && todas.find((x) => pisa(p.pos!, x.sitio));
    const nota = l ? quemar(c, p, l) : null;
    return nota ? [nota] : [];
  });
}

// ---- Los Kazan ----

export const BONO_LAVA = 5;
/** A cuántos metros del borde cuenta como «junto a la lava»: hasta donde llega su luz. */
export const CERCA_DE_LAVA = 5;
const KAZAN = "KAZA101B";
const JUNTO_A_LAVA = "Junto a la lava";

/** Pone o quita el +5 de Control de Chakra de los Kazan según tengan lava cerca. */
export function ajustarLava(c: Combate, p: Participante): string[] {
  if (!p.deEscena?.some((x) => x.id === KAZAN)) return [];
  const cerca = !!p.pos && lavasDe(c).some((l) => dentroDe(p.pos!, l.sitio, CERCA_DE_LAVA));
  const previa = p.efectos.find((e) => e.nombre === JUNTO_A_LAVA);
  if (cerca === !!previa) return [];
  if (previa) {
    quitarEfecto(p, previa);
    p.efectos = p.efectos.filter((e) => e !== previa);
    return [`${p.nombre} ya no tiene lava cerca: pierde los ${BONO_LAVA} de Control de Chakra.`];
  }
  const aumento = { CCK: BONO_LAVA };
  moverAumento(p, aumento, 1);
  p.efectos.push({ nombre: JUNTO_A_LAVA, valor: BONO_LAVA, nivel: null, turnos: null, origen: "LAVA", tecnica: "Lava cercana", aumento });
  return [`${p.nombre} junto a la lava: +${BONO_LAVA} de Control de Chakra (es Kazan).`];
}

// ---- La que dejan los jutsus ----

/** Donde cae la técnica, haya dado o no. */
export function dejarLava(c: Combate, atq: Participante, t: TecnicaLanzada, donde: Punto | undefined): string | null {
  const d = DEJAN_LAVA[base(t.id)];
  if (!d || !c.mapa || (t.marcado && !d.porGolpe)) return null;
  const centro = d.porGolpe ? donde : (t.centro ?? donde);
  if (!centro) return null;
  t.marcado = true;
  const sitios = [{ x: redondo(centro.x), y: redondo(centro.y), radio: d.radio }];
  if (d.reguero && atq.pos) {
    const l = distanciaPlana(atq.pos, centro);
    for (let m = 1.5; m < l - d.radio; m += 0.9) sitios.push({ x: redondo(atq.pos.x + ((centro.x - atq.pos.x) * m) / l), y: redondo(atq.pos.y + ((centro.y - atq.pos.y) * m) / l), radio: 0.6 });
  }
  const secos = sitios.filter((s) => !enAgua(c, s));
  if (!secos.length) return `La lava de ${t.nombre} se endurece al tocar el agua.`;
  const turnos = d.turnos ?? TURNOS_LAVA;
  const quemadura = formulaDe(atq, "MCCKx1");
  const previa = c.zonas?.find((z) => z.lava && z.de === atq.nombre && z.tecnica === t.nombre && z.turno === c.turno);
  if (previa) previa.sitios = [...previa.sitios!.filter((s) => !secos.some((x) => x.x === s.x && x.y === s.y)), ...secos];
  else c.zonas = [...(c.zonas ?? []), { de: atq.nombre, tecnica: t.nombre, quemadura, turnos, lava: true, turno: c.turno, sitios: secos }];
  cambiaLaLuz(c);
  return `Queda lava en ${String(d.radio).replace(".", ",")} m alrededor de (${sitios[0]!.x}, ${sitios[0]!.y})${secos.length > 1 && d.reguero ? ` y un reguero desde ${atq.nombre}` : ""} durante ${turnos} turno${turnos > 1 ? "s" : ""}: quema a quien la pise.`;
}

/** Un Suiton o agua que cae ahí: la de los jutsus se hace roca. */
export function enfriarLava(c: Combate, donde: Punto, radio: number): string | null {
  let n = 0;
  for (const z of c.zonas ?? []) {
    if (!z.lava) continue;
    const quedan = z.sitios!.filter((s) => distanciaPlana(s, donde) > s.radio + radio);
    n += z.sitios!.length - quedan.length;
    z.sitios = quedan;
  }
  if (!n) return null;
  c.zonas = c.zonas!.filter((z) => !z.lava || z.sitios!.length);
  cambiaLaLuz(c);
  return "El agua enfría la lava, que se hace roca.";
}

const esSuiton = (t: TecnicaLanzada) => elementoLanzada(t).includes("suiton");
const esHielo = (t: TecnicaLanzada) => elementoLanzada(t).includes("hyoton");
const esDeLava = (t: TecnicaLanzada) => CON_LAVA.includes(base(t.id));
const radioDe = (t: TecnicaLanzada) => Math.max(1, valorDe(t.efectos, /^de radio\b/));

/** Tras resolverse un golpe: lava que deja o enfría y vapor si es hielo. `respuesta`: con lo que ha chocado. */
export function golpeConLava(c: Combate, atq: Participante, t: TecnicaLanzada, donde: Punto | undefined, respuesta: TecnicaLanzada | null): string | null {
  const centro = t.centroUsuario ? atq.pos : (t.centro ?? donde);
  if (!c.mapa || !centro) return null;
  if (respuesta && ((esDeLava(t) && esHielo(respuesta)) || (esHielo(t) && esDeLava(respuesta)))) apuntarVapor(c, centro, atq.nombre);
  if (esHielo(t) && lavasDe(c).some((l) => pegadas({ ...enPunto(centro), radio: radioDe(t) }, l.sitio))) apuntarVapor(c, centro, atq.nombre);
  if (esSuiton(t)) return enfriarLava(c, centro, radioDe(t));
  return dejarLava(c, atq, t, donde);
}
const enPunto = (p: Punto): ElementoMapa => ({ nombre: "", tipo: "suelo", x: p.x, y: p.y, radio: 0.5 });

/** Dónde cae, al cerrar el turno, una técnica que no ha dado a nadie. `porGolpe`: cada proyectil en su sitio. */
export function dondeCaeSinDar(c: Combate, x: NonNullable<Combate["pendientes"]>[number], a: Participante, porGolpe = false): Punto[] {
  const t = x.tecnica;
  if (x.alcanza) return [];
  if (t.tiro?.cono) return finesDeCono(c, t);
  if (t.tiro) return t.parado ? [] : [porGolpe ? finDeTiro(c, t) : t.tiro.hacia];
  if (x.resueltoContra.length) return [];
  const area = centroDelArea(c, a, t, x.resueltoContra) ?? t.centro;
  return area ? [area] : [];
}

/** Al cerrar el turno, lo que no ha dado a nadie: cae donde se apuntó. */
export function lavaSinDar(c: Combate): string[] {
  return (c.pendientes ?? []).flatMap((x) => {
    const a = buscarParticipante(c, x.atacante);
    const t = x.tecnica;
    if (!a?.pos || (!DEJAN_LAVA[base(t.id)] && !esSuiton(t) && !esHielo(t))) return [];
    if (t.marcado && !DEJAN_LAVA[base(t.id)]?.porGolpe) return [];
    return [...new Set(dondeCaeSinDar(c, x, a, !!DEJAN_LAVA[base(t.id)]?.porGolpe).flatMap((s) => golpeConLava(c, a, t, s, null) ?? []))];
  });
}

// ---- Hielo y lava ----

/** Se han tocado este turno: la niebla sale al cerrarlo. */
function apuntarVapor(c: Combate, p: Punto, de: string): void {
  c.vapor = [...(c.vapor ?? []), { x: redondo(p.x), y: redondo(p.y), de }];
}

/** Una técnica de lava que golpea un muro o una cúpula de hielo. */
export function fundirHielo(c: Combate, t: TecnicaLanzada, e: ElementoMapa): void {
  if (e.aspecto === "hielo" && esDeLava(t)) apuntarVapor(c, e, e.jutsu?.de ?? "");
}

/** Antes de que se vaya nada del mapa: el hielo que está tocando lava. */
export function hieloEnLava(c: Combate): void {
  const lavas = lavasDe(c);
  if (!lavas.length) return;
  for (const e of c.mapa!.elementos) if (e.aspecto === "hielo" && lavas.some((l) => pegadas(e, l.sitio))) apuntarVapor(c, e, e.jutsu?.de ?? "");
}

/** Después de gastar las nubes: un turno de niebla en cada sitio donde se han tocado. */
export function vaporAlFinal(c: Combate): string[] {
  const van = c.vapor ?? [];
  delete c.vapor;
  const avisos: string[] = [];
  const nuevas: { x: number; y: number }[] = [];
  for (const { de, ...s } of van) {
    // Lo mismo tocado varias veces en el turno cuenta una.
    if (nuevas.some((n) => distanciaPlana(n, s) < RADIO_VAPOR)) continue;
    nuevas.push(s);
    const quien = buscarParticipante(c, de)?.nombre ?? c.participantes[0]!.nombre;
    c.nubes = [...(c.nubes ?? []), { tipo: "niebla", tecnica: "Vapor del hielo y la lava", origen: VAPOR, de: quien, turnos: 1, centro: s, radio: RADIO_VAPOR }];
    avisos.push(`El hielo y la lava levantan niebla en ${RADIO_VAPOR} m alrededor de (${s.x}, ${s.y}), 1 turno.`);
  }
  return avisos;
}
