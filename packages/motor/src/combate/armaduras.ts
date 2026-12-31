/**
 * Combate: armaduras que se llevan puestas (Ivan, 24-12-2026: «Si» a que paren solas y se gasten).
 *
 * Mientras se mantienen, su Resistencia para el daño antes que la Vida y, si lo para todo, no entran los
 * efectos del golpe. Lo que paran lo pierden; al llegar a 0 se rompen y hay que lanzarlas otra vez. El daño de
 * más «a defensas» o «a armaduras» de una técnica (dañoSi) las gasta también, sin quitar más Vida.
 * Declararlas al recibir el golpe es ponérselas: no se cuentan dos veces.
 *
 * Decisiones de Claude: la que se rompe deja de mantenerse si no hace nada más; el Hoshi No Tate, que se lleva
 * delante, no para lo que llega por la espalda, y el Kame Koura, solo lo que llega por la espalda o por
 * sorpresa; los ninjutsus «sólidos» de los que el humo del Kerumi No Henka recibe la mitad son los de tierra,
 * metal, hielo, madera, hueso, papel o cristal y los proyectiles.
 */
import { perderGordura } from "./gordura.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { esGolpeBlanco, normal, valorDe } from "./preparar.js";
import { cortaOClava, elementoLanzada, esBukijutsu } from "./resistencias.js";
import { desactivarMantenida } from "./tecnicas.js";

export interface Armadura {
  id: string;
  tecnica: string;
  valor: number;
  entera: number;
  /** Lo que recupera al cerrar cada turno. */
  regenera?: number;
  turnos?: number;
  nivel?: number;
  /** Ya ha desviado un Taijutsu este turno. */
  desviado?: true;
}

interface Regla {
  /** Se mantiene; sin ello, dura hasta que la destruyan. */
  suelta?: true;
  /** Al romperse se siguen notando sus otros efectos y se sigue pagando. */
  sigue?: true;
  /** Vuelve entera cada turno si nadie la ha superado (Utsugi). */
  vuelve?: true;
  /** Turnos que dura sin mantenerla. */
  turnos?: number;
  /** Con el primer golpe, aguante o no, desaparece. */
  unGolpe?: true;
  /** Un Taijutsu por turno, de su nivel o menos, no le hace nada. */
  desviaUno?: true;
  /** Solo para esto. */
  para?: (t: TecnicaLanzada, desde: { espalda: boolean; sorpresa: boolean }) => boolean;
  /** Lo que ni la roza. */
  inmune?: (t: TecnicaLanzada, desde: { espalda: boolean; sorpresa: boolean }) => boolean;
  /** Por cuánto se multiplica ese daño. */
  factor?: (t: TecnicaLanzada) => number;
}

const fisico = (t: TecnicaLanzada) => !!t.arma || esBukijutsu(t) || /taijutsu/.test(normal(t.naturaleza));
/** Un arma en la mano o arrojada, sin jutsu ni sello explosivo. */
const armaConvencional = (t: TecnicaLanzada) => !!t.arma && !t.explosivo && normal(t.naturaleza).trim() === "bukijutsu";
const SOLIDO = /doton|koton|hyoton|mokuton|shoton|jiton|yoton/;
const HUMO = "IBUR001R";
const BAIKA = "AKIM002R";
const PITON = "INSE001R";
const KOUTEN = "ARAS002R";

const REGLAS: Record<string, Regla> = {
  KONJ002R: { inmune: (t) => armaConvencional(t) && cortaOClava(t) }, // «ningún arma de filo convencional le hace daño»
  KONJ203E: { sigue: true, inmune: (t) => armaConvencional(t) && cortaOClava(t) },
  TOKA003R: {},
  [HUMO]: { sigue: true, inmune: (t) => fisico(t), factor: (t) => (elementoLanzada(t).includes("fuuton") ? 2 : t.proyectil || SOLIDO.test(elementoLanzada(t)) ? 0.5 : 1) },
  [BAIKA]: {},
  SHOK002R: { para: (_, d) => !d.espalda },
  YANG002R: { sigue: true },
  HOSH001R: { sigue: true, para: fisico }, // «reducen el daño físico que recibe»
  RYOT301E: { sigue: true },
  SPLO003R: { sigue: true, inmune: (t) => armaConvencional(t) || esGolpeBlanco(t) },
  SPSA003R: { sigue: true },
  SPMO003R: { sigue: true },
  INTO001R: { para: (_, d) => d.espalda || d.sorpresa },
  INSA301E: { sigue: true },
  INMO303E: { sigue: true },
  RAKA002R: { vuelve: true },
  RAKA203E: { sigue: true, vuelve: true },
  MAKI103E: { suelta: true },
  // Ivan, 30-12-2026: se quedan puestas hasta que las rompan. Con Nenkin No Yoroi no puede moverse (posiciones.ts).
  KIDO202E: { suelta: true },
  SPBA003R: { suelta: true },
  INAR301E: { suelta: true },
  // Tela Blindada: el paraguas abierto desvía armas convencionales y para el Taijutsu, no por la espalda.
  HIGA002R: { suelta: true, inmune: (t, d) => armaConvencional(t) && !d.espalda, para: (t, d) => /taijutsu/.test(normal(t.naturaleza)) && !d.espalda },
  // Kouten: lo cubre 2 turnos; ni las armas de metal ni un Taijutsu por turno le hacen nada, y el Fuuton la ignora.
  [KOUTEN]: { suelta: true, turnos: 2, desviaUno: true, inmune: armaConvencional, para: (t) => !elementoLanzada(t).includes("fuuton") },
  // Kashikoi Hebi: la pitón grita, la cúpula para lo que pueda y las dos desaparecen.
  [PITON]: { unGolpe: true },
};
const RESISTENCIA = /^de (resistencia( de un taijutsu o ninjutsu| de la cupula)?|fuerza y resistencia)$/;
export const esArmadura = (id: string): boolean => id in REGLAS;

/** Al lanzarla: se la pone, entera. Lanzarla otra vez la rehace. */
export function ponerArmadura(p: Participante, t: TecnicaLanzada, mantiene: boolean): string[] {
  const r = REGLAS[t.id];
  if (!r || (!mantiene && !r.suelta) || (t.id === KOUTEN && !/kouten/.test(normal(t.variante ?? "")))) return [];
  if (t.id === PITON) p.gastadas = [...(p.gastadas ?? []), PITON];
  const otras = (p.armaduras ?? []).filter((x) => x.id !== t.id);
  const valor = Math.min(valorDe(t.efectos, RESISTENCIA), t.resistenciaBaika ?? Infinity);
  p.armaduras = otras;
  if (valor <= 0) return [];
  const regenera = valorDe(t.efectos, /^de resistencia regenerada por turno$/);
  p.armaduras = [...otras, { id: t.id, tecnica: t.nombre, valor, entera: valor, ...(regenera ? { regenera } : {}), ...(r.turnos ? { turnos: r.turnos } : {}), ...(r.desviaUno ? { nivel: t.nivel } : {}) }];
  return [`${t.nombre}: armadura con ${valor} de Resistencia: para sola el daño antes que la Vida y se va gastando; mientras lo pare todo, no entran los efectos`];
}

/** Kashikoi Hebi: «una vez por combate»; con «Segundo grito», dos. */
export function motivoPiton(p: Participante, id: string, mejoras: string[]): string | null {
  if (id !== PITON) return null;
  const veces = (p.gastadas ?? []).filter((x) => x === PITON).length;
  const max = mejoras.some((m) => /segundo grito/i.test(m)) ? 2 : 1;
  return veces >= max ? `${p.nombre} ya ha usado la pitón ${veces > 1 ? "dos veces" : "una vez"} en este combate${max < 2 ? " (con la mejora «Segundo grito», dos)" : ""}.` : null;
}

/** Se la quita sin que se la rompan: las que no se mantienen (Nenkin No Yoroi se desmorona a voluntad). */
export function quitarArmadura(p: Participante, id: string): boolean {
  if (!REGLAS[id]?.suelta || !p.armaduras?.some((x) => x.id === id)) return false;
  p.armaduras = p.armaduras.filter((x) => x.id !== id);
  if (!p.armaduras.length) delete p.armaduras;
  return true;
}

/** ¿Es una armadura que ya lleva puesta? Declararla contra un golpe no es un choque. */
export const llevaPuesta = (p: Participante, t: TecnicaLanzada): boolean => !!p.armaduras?.some((x) => x.id === t.id);

const activa = (p: Participante, x: Armadura) => !!REGLAS[x.id]?.suelta || p.mantenidas.some((m) => m.id === x.id);

/** Lo que paran las que lleva. `extra`: el daño de más a armaduras, que solo las gasta. */
export function pararConArmadura(p: Participante, t: TecnicaLanzada, daño: number, extra: number, desde: { espalda: boolean; sorpresa: boolean }): { daño: number; inmune: boolean; frase: string } | null {
  p.armaduras = (p.armaduras ?? []).filter((x) => activa(p, x));
  if (!p.armaduras.length) delete p.armaduras;
  // La Resistencia del humo se puede acabar; el humo sigue siéndolo.
  const lleva = p.mantenidas.filter((m) => REGLAS[m.id]);
  const inmune = lleva.find((m) => REGLAS[m.id]!.inmune?.(t, desde));
  if (inmune) return { daño: 0, inmune: true, frase: `${t.nombre} no le hace nada a ${p.nombre}: ${inmune.nombre}` };
  const suelta = (p.armaduras ?? []).find((x) => REGLAS[x.id]!.suelta && REGLAS[x.id]!.inmune?.(t, desde));
  if (suelta) return { daño: 0, inmune: true, frase: `${t.nombre} no le hace nada a ${p.nombre}: ${suelta.tecnica}` };
  const desvia = /taijutsu/.test(normal(t.naturaleza)) && (p.armaduras ?? []).find((x) => REGLAS[x.id]!.desviaUno && !x.desviado && t.nivel <= (x.nivel ?? 0));
  if (desvia) {
    desvia.desviado = true;
    return { daño: 0, inmune: true, frase: `${desvia.tecnica} desvía ${t.nombre} con una leve descarga (un Taijutsu por turno)` };
  }
  if (daño <= 0 && extra <= 0) return null;
  const frases: string[] = [];
  for (const m of lleva) {
    const f = REGLAS[m.id]!.factor?.(t) ?? 1;
    if (f !== 1 && daño) {
      daño = Math.floor(daño * f);
      frases.push(`${m.nombre}: ${f > 1 ? "el doble" : "la mitad"} de daño (${daño})`);
    }
  }
  for (const x of [...(p.armaduras ?? [])]) {
    if (REGLAS[x.id]!.para && !REGLAS[x.id]!.para!(t, desde)) continue;
    if (daño + extra <= 0) break;
    const para = Math.min(x.valor, daño);
    const gasta = Math.min(x.valor, daño + extra);
    x.valor -= gasta;
    daño -= para;
    extra -= gasta - para;
    const mas = gasta > para ? ` y pierde ${gasta - para} más por el daño a armaduras` : "";
    frases.push(`${x.tecnica} para ${para} de daño${mas}${x.valor > 0 ? ` (le quedan ${x.valor} de Resistencia)` : " y se rompe"}`);
    if (x.valor <= 0 || REGLAS[x.id]!.unGolpe) romper(p, x);
  }
  if (!frases.length) return null;
  return { daño, inmune: false, frase: `${frases.join("; ")}${daño ? `; pasan ${daño}` : ": no llega al cuerpo"}` };
}

function romper(p: Participante, x: Armadura): void {
  p.armaduras = (p.armaduras ?? []).filter((y) => y !== x);
  if (!p.armaduras.length) delete p.armaduras;
  // Baika: «si el jutsu es superado en daño, termina».
  if (!REGLAS[x.id]!.sigue) {
    perderGordura(p, x.id);
    desactivarMantenida(p, x.id);
  }
}

/** Al cerrar el turno: las que ya no se mantienen se van y las que se rehacen, se rehacen. */
export function armadurasAlFinal(c: Combate): string[] {
  const avisos: string[] = [];
  for (const p of c.participantes) {
    if (!p.armaduras) continue;
    for (const x of p.armaduras) {
      delete x.desviado;
      if (x.turnos !== undefined) x.turnos -= 1;
    }
    p.armaduras = p.armaduras.filter((x) => activa(p, x) && x.turnos !== 0);
    for (const x of p.armaduras) {
      const antes = x.valor;
      x.valor = REGLAS[x.id]!.vuelve ? x.entera : Math.min(x.entera, x.valor + (x.regenera ?? 0));
      if (x.valor > antes) avisos.push(`${x.tecnica} de ${p.nombre} recupera ${x.valor - antes} de Resistencia (${x.valor}).`);
    }
    if (!p.armaduras.length) delete p.armaduras;
  }
  return avisos;
}

/** Para el panel y el narrador. */
export const textoArmaduras = (p: Participante): string[] => (p.armaduras ?? []).filter((x) => activa(p, x)).map((x) => `${x.tecnica} (${x.valor} de Resistencia)`);
