/**
 * Baika No Jutsu: Nikudan Sensha (AKIM002R; Ivan, 26-12-2026), un jutsu con dos partes.
 *
 * - Baika: expande el cuerpo. Tiene Resistencia (armaduras.ts), no se desplaza y no puede usar manos ni piernas: ni
 *   golpes, ni armas, ni sellos, ni bloquear. Con Shintai Kanri (AKIM203E) conserva manos y piernas, sin desplazarse.
 * - Nikudan Sensha: rueda en línea recta, «como el Tsūga» (Ivan; el avance, en tsuga.ts), y golpea a todos los de su línea. La
 *   Gordura invertida suma 1 de Velocidad por punto y ensancha la línea lo que el cuerpo (gordura.ts).
 * - Quien lo bloquea recibe además un segundo impacto, con la mitad del daño, que el Bloqueo no para (Ivan).
 * - Empuja a quien golpea 1 metro por punto de Gordura, y 1 como poco (Ivan). Solo lo resiste quien bloquea todo el daño y tiene
 *   al menos tanta Velocidad como él (`resisteElEmpuje`).
 * - Si frenan el giro (un Bloqueo que aguanta, un muro, un empate, un obstáculo) vuelve al Baika; si lo superan en un choque,
 *   termina y pierde la Gordura (gorduraTrasChoque).
 *
 * Decisiones de Claude: rodar sin estar en el Baika gasta 2 acciones (expandirse y rodar), y 1 con Shintai Kanri («en el
 * mismo instante»); pasar de una parte a la otra no se vuelve a pagar, y lleva las mismas mejoras y la misma Gordura; al volver
 * al Baika tiene la Resistencia que le quedaba; rodando no se usan manos ni piernas ni con Shintai Kanri, pero sí se puede esquivar.
 */
import type { Participante, TecnicaLanzada } from "./base.js";
import { ID_ESQUIVA } from "./base.js";
import { accionesMaximas } from "./acciones.js";
import { ponerArmadura } from "./armaduras.js";
import { ID_CHOQUE } from "./choque.js";
import { esPalma } from "./gigante.js";
import { llevaSellos } from "./manos.js";
import { ganaComparativa, moverAumento } from "./preparar.js";
import { BAIKA, NIKUDAN, RODAR, enBaika, esParte, rodando } from "../nikudan.js";

const SHINTAI = "AKIM203E";

type Mantenida = Participante["mantenidas"][number];
const rueda = (forma: string | null | undefined) => esParte(forma, RODAR);
const suya = (p: Participante): Mantenida | undefined => p.mantenidas.find((m) => m.id === NIKUDAN);
/** Es la parte de rodar, y no la palma del Chō Harite. */
export const esRodar = (p: Participante, t: { id: string; variante?: string | null }): boolean => t.id === NIKUDAN && rueda(t.variante) && !esPalma(p, t);

/** Sigue con el mismo jutsu (rodar otra vez o cambiar de parte): no se paga de nuevo. Rehacer el Baika, sí. */
export const mismoNikudan = (p: Participante | undefined, id: string, variante?: string | null): boolean =>
  !!p && id === NIKUDAN && !esPalma(p, { id }) && !!variante && (rodando(p) || (enBaika(p) && rueda(variante)));

/** Rodar sin haberse expandido antes: una acción de más. */
export const seExpandeAntes = (p: Participante, t: { id: string; variante?: string | null }): boolean => esRodar(p, t) && !suya(p) && !p.especialidades?.includes(SHINTAI);

/** Por qué no le quedan acciones para expandirse y rodar, o null. */
export const motivoExpandirse = (p: Participante, t: { id: string; variante?: string | null }): string | null =>
  seExpandeAntes(p, t) && accionesMaximas(p) - (p.acciones ?? 0) < 2 ? `${p.nombre} gasta 2 acciones en rodar sin estar en el Baika: expandirse y girar (con Shintai Kanri, 1). No le quedan.` : null;

/** La Velocidad que le da la Gordura al rodar, si aún no la tiene puesta. */
export const velocidadAlRodar = (p: Participante, t: TecnicaLanzada): number => (esRodar(p, t) ? (t.gordura ?? t.gorduraLibre ?? 0) - (rodando(p) ? (suya(p)!.aumento?.velocidad ?? 0) : 0) : 0);

const copia = (x: Pick<TecnicaLanzada, "efectos" | "nivel" | "mejoraDaño">) => ({ nivel: x.nivel, efectos: x.efectos.map((e) => ({ ...e })), ...(x.mejoraDaño ? { mejoraDaño: x.mejoraDaño } : {}) });
/** «Convierte la resistencia en daño», y al revés. */
const comoParte = (efectos: TecnicaLanzada["efectos"], rodar: boolean) =>
  efectos.map((e) => ({ ...e, tipo: rodar ? e.tipo.replace(/^de Resistencia$/i, "de Daño") : e.tipo.replace(/^de Daño$/i, "de Resistencia") }));

/** Lo primero al lanzarlo: si ya lo mantenía, sigue como salió. Devuelve lo que guarda la mantenida. */
export function retomarNikudan(p: Participante, t: TecnicaLanzada): Mantenida["lanzada"] {
  if (t.id !== NIKUDAN || esPalma(p, t) || !t.variante) return undefined;
  const m = suya(p);
  if (!m?.lanzada || !mismoNikudan(p, t.id, t.variante)) {
    const lanzada = copia(t);
    if (rueda(t.variante)) alRodar(t);
    return lanzada;
  }
  delete t.mejoraDaño;
  Object.assign(t, copia(m.lanzada), { efectos: comoParte(m.lanzada.efectos, rueda(t.variante)) });
  // La Gordura sigue metida en el jutsu: no vuelve ni se aparta otra vez.
  if (m.gordura) t.gordura = m.gordura;
  if (m.gorduraLibre) t.gorduraLibre = m.gorduraLibre;
  delete m.gordura;
  if (rueda(t.variante)) alRodar(t);
  const queda = enBaika(p) ? (p.armaduras?.find((x) => x.id === NIKUDAN)?.valor ?? m.resistencia) : m.resistencia;
  if (queda !== undefined) t.resistenciaBaika = queda;
  return m.lanzada;
}
function alRodar(t: TecnicaLanzada): void {
  const n = t.gordura ?? t.gorduraLibre ?? 0;
  if (n) t.efectos.push({ valor: n, tipo: "de Velocidad" });
  t.efectos.push({ valor: Math.max(1, n), tipo: "de Empuje" });
}

/** Le frenan el giro: vuelve a la forma del Baika, con la Resistencia que le quedaba, hasta que lo deshaga. */
export function volverAlBaika(p: Participante): string | null {
  const m = suya(p);
  if (!m?.lanzada || !rodando(p)) return null;
  moverAumento(p, m.aumento, -1);
  delete m.aumento;
  m.forma = BAIKA;
  m.efectos = comoParte(m.lanzada.efectos, false);
  ponerArmadura(p, { id: m.id, nombre: m.nombre, naturaleza: "Yang", nivel: m.lanzada.nivel, efectos: m.efectos, ...(m.resistencia !== undefined ? { resistenciaBaika: m.resistencia } : {}) }, true);
  return `Le han frenado el giro: ${p.nombre} vuelve a la forma del Baika.`;
}

/** «El empuje solo se resiste tras bloquear el 100 % del daño y enfrentando su propia Velocidad a la del Akimichi»; empate, quien resiste (normas 13.8). */
export const resisteElEmpuje = (akimichi: Participante, o: Participante): boolean => ganaComparativa(akimichi.cuerpoActual.velocidad, o.cuerpoActual.velocidad) === "defensor";

/** Lo que no puede usar con el cuerpo hecho una bola, o null. */
export function motivoSinCuerpo(p: Participante, id: string): string | null {
  const gira = rodando(p);
  if (id === NIKUDAN || !(gira || enBaika(p)) || (!gira && p.especialidades?.includes(SHINTAI))) return null;
  const conElCuerpo = /^(TAIJ|BUKI|AKIM001R|AKIM003R)/.test(id) || (/^DEFE/.test(id) && id !== ID_CHOQUE && !(gira && id === ID_ESQUIVA)) || llevaSellos({ id });
  if (!conElCuerpo) return null;
  return `${p.nombre} ${gira ? "rueda en pleno Nikudan Sensha" : "está expandido en el Baika"} y no puede usar manos ni piernas: ni golpes, ni armas, ni sellos${gira ? "" : ", ni defensas con el cuerpo (con Shintai Kanri, sí)"}. Antes tiene que deshacerlo.`;
}
/** El mismo, sin que el Baika le estorbe: para ver si puede rodar. */
export const sinBaika = (p: Participante): Participante => (enBaika(p) ? { ...p, mantenidas: p.mantenidas.filter((m) => m.id !== NIKUDAN) } : p);
