/**
 * Combate: la arena como terreno (Ivan, 23-12-2026: «en plan agua, tierra… con sus características»).
 *
 * - Hay arena en todos los lugares de Suna y en su desierto (`Mapa.suelo`), en las zonas de arena de
 *   otros lugares (elementos «arena», como los charcos) y donde la deja un jutsu.
 * - Quien no es de Suna se mueve allí una cuarta parte menos; el fuego del suelo solo dura un turno, y
 *   quien usa jutsus de arena (los Jiki y quien sabe Tenkkenro) tiene +5 de Control de Chakra sobre ella.
 * - Tenkkenro a nivel 3 o más: sobre esa arena, los rivales de quien la puso se mueven la mitad.
 * - Tormenta de arena: un clima «que solo puede estar en Suna». Se ve tan mal como en humo denso.
 *
 * - Choetsu (SUNNIN): se deshace en arena y aparece a 10 m como mucho, sin gastar movimiento; ese turno no
 *   le hacen nada las armas ni los golpes blancos.
 *
 * Decisiones de Claude: cuenta el suelo que se pisa al empezar a moverse; no afecta a quien vuela, está
 * subido a algo o va por el agua; una invocación o un guerrero de jutsu es de donde sea su dueño; los dos
 * frenos no se suman, cuenta el mayor; dentro de una cueva no hay tormenta.
 */
import { quitarEfecto } from "./ataque.js";
import type { Combate, Escena, Participante, TecnicaLanzada } from "./base.js";
import { dentroDe, distanciaEntre, enAgua, enCueva, enHielo, motivoNoSeMueve, type ElementoMapa } from "./posiciones.js";
import { buscarParticipante, delBandoPJ, esGolpeBlanco, moverAumento, normal } from "./preparar.js";
import { modoArmaDe } from "./resistencias.js";
import { asentar, type Punto } from "./ruta.js";
import { enVuelo } from "./vuelo.js";

/** Lo que avanza sobre arena quien no es de Suna, y los rivales en la del Tenkkenro. */
const FRENO_ARENA = 0.75;
const FRENO_TENKKENRO = 0.5;
export const BONO_ARENA = 5;
export const TURNOS_FUEGO_EN_ARENA = 1;
export const TENKKENRO = "SUNDOT";
/** Sus dueños usan jutsus de arena: el árbol de los Jiki y el Tenkkenro. */
export const DE_ARENA = ["JIKI101B", TENKKENRO];
const SOBRE_ARENA = "Sobre arena";

const esArena = (e: ElementoMapa) => e.tipo === "arena" || (e.tipo === "suelo" && e.aspecto === "arena");

export function enArena(c: Combate | undefined, p: Punto | undefined): boolean {
  if (!c?.mapa || !p || p.z || enAgua(c, p) || enHielo(c, p)) return false;
  return (c.mapa.suelo === "arena" && !enCueva(c, p)) || c.mapa.elementos.some((e) => esArena(e) && dentroDe(p, e));
}

export function esDe(c: Combate, p: Participante, aldea: "suna" | "kiri"): boolean {
  const dueño = p.invocador ? buscarParticipante(c, p.invocador) : undefined;
  return dueño && dueño !== p ? esDe(c, dueño, aldea) : p.aldea === aldea;
}

/** Por cuánto se multiplica lo que se mueve según la arena que pisa. */
export function frenoDeArena(c: Combate | undefined, p: Participante): number {
  if (!c || !p.pos || enVuelo(p) || !enArena(c, p.pos)) return 1;
  const atrapa = c.mapa!.elementos.some((e) => {
    const de = e.jutsu?.id === TENKKENRO && (e.jutsu.nivel ?? 0) >= 3 && dentroDe(p.pos!, e) ? buscarParticipante(c, e.jutsu.de) : null;
    return !!de && delBandoPJ(c, de) !== delBandoPJ(c, p);
  });
  return atrapa ? FRENO_TENKKENRO : esDe(c, p, "suna") ? 1 : FRENO_ARENA;
}

/** Pone o quita el +5 de Control de Chakra según pise arena o no. */
export function ajustarArena(c: Combate, p: Participante): string[] {
  if (!p.deEscena?.some((x) => DE_ARENA.includes(x.id))) return [];
  const previa = p.efectos.find((e) => e.nombre === SOBRE_ARENA);
  if ((enArena(c, p.pos) && !enVuelo(p)) === !!previa) return [];
  if (previa) {
    quitarEfecto(p, previa);
    p.efectos = p.efectos.filter((e) => e !== previa);
    return [`${p.nombre} deja la arena: pierde los ${BONO_ARENA} de Control de Chakra.`];
  }
  const aumento = { CCK: BONO_ARENA };
  moverAumento(p, aumento, 1);
  p.efectos.push({ nombre: SOBRE_ARENA, valor: BONO_ARENA, nivel: null, turnos: null, origen: "ARENA", tecnica: "Suelo de arena", aumento });
  return [`${p.nombre} sobre arena: +${BONO_ARENA} de Control de Chakra (usa jutsus de arena).`];
}

// ---- Tormenta de arena ----

export const hayTormenta = (c: Combate): boolean => c.escena?.clima === "tormenta de arena";

/** Solo en los lugares de Suna y en su desierto. */
export const motivoTormenta = (c: Combate, escena: Escena): string | null =>
  escena.clima === "tormenta de arena" && c.mapa && c.mapa.suelo !== "arena" ? "La tormenta de arena solo puede darse en los lugares de Suna y en su desierto." : null;

/** Al cambiar de lugar: fuera de Suna se acaba. */
export function amainar(c: Combate): string[] {
  if (!hayTormenta(c) || c.mapa?.suelo === "arena") return [];
  c.escena = { ...c.escena, clima: null };
  return ["Aquí no hay tormenta de arena: solo se da en los lugares de Suna y en su desierto."];
}

// ---- Choetsu ----

const METROS_CHOETSU = 10;
export const esChoetsu = (t: Pick<TecnicaLanzada, "id" | "variante">): boolean => t.id === "SUNNIN" && /choetsu/.test(normal(t.variante ?? ""));

export function hacerseArena(p: Participante, t: TecnicaLanzada): string[] {
  if (!esChoetsu(t)) return [];
  p.enTransito = true;
  return [`${p.nombre} se deshace en arena: este turno no le hacen nada las armas ni los golpes blancos. Reaparece a ${METROS_CHOETSU} m como mucho, donde diga «centro», sin gastar movimiento`];
}

/** `centro`: dónde reaparece. */
export function reaparecer(c: Combate, p: Participante, punto: Punto): { resumen: string } | { motivo: string } {
  if (!c.mapa || !p.pos) return { motivo: "Sin escenario no hay a dónde ir." };
  const no = motivoNoSeMueve(p);
  if (no) return { motivo: no };
  const lejos = distanciaEntre(p.pos, punto);
  if (lejos > METROS_CHOETSU + 0.05) return { motivo: `Con Choetsu reaparece a ${METROS_CHOETSU} m como mucho, y ese punto está a ${Math.round(lejos * 10) / 10} m.` };
  if (c.participantes.some((q) => q !== p && q.pos && !q.escapado && distanciaEntre(q.pos, punto) < 0.5)) return { motivo: "Ahí ya hay alguien: di un punto libre a su lado." };
  p.pos = asentar(c.mapa.elementos, punto);
  delete p.entablado;
  return { resumen: `${p.nombre} reaparece en (${p.pos.x}, ${p.pos.y}).` };
}

export const atraviesaLaArena = (p: Participante, t: TecnicaLanzada): boolean => !!p.enTransito && (!!modoArmaDe(t) || esGolpeBlanco(t));

// ---- Tenkkenro: los treinta y seis muros ----

const MUROS_KANJI = 36;
const LEJOS_KANJI = 90;
const ALTO_KANJI = 10;
export const MURO_KANJI = "Muro de kanji";

/** En círculo, a 90 m de quien lo lanza. */
export const murosDeKanji = (centro: Punto): Pick<ElementoMapa, "nombre" | "tipo" | "x" | "y" | "radio" | "altura" | "aspecto">[] =>
  Array.from({ length: MUROS_KANJI }, (_, i) => {
    const a = (i * 2 * Math.PI) / MUROS_KANJI;
    const en = (n: number) => Math.round(n * 10) / 10;
    return { nombre: `${MURO_KANJI} ${i + 1}`, tipo: "obstaculo", x: en(centro.x + Math.sin(a) * LEJOS_KANJI), y: en(centro.y + Math.cos(a) * LEJOS_KANJI), radio: 2, altura: ALTO_KANJI, aspecto: "arena" };
  });
