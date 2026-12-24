/**
 * Combate: la nube de polvo del Shinshoku (IWAFUU, Fuuton de Iwa; Ivan, 24-12-2026): desde el nivel 3
 * «nubla la visión» y desde el 4 «nadie ve nada; 3 turnos». Es humo denso con su sitio: Reducción de
 * Visión 10 a quien esté dentro, también a los suyos.
 *
 * Decisiones de Claude: 10 m de radio a nivel 4 (su texto), 5 a nivel 3 y 15 a nivel 5 («mayor»), los tres
 * con 3 turnos; se levanta delante de quien lo lanza, hacia el rival más cercano, o en `centro`.
 */
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { rivalCercano } from "./ceniza.js";
import { ajustarEscena } from "./medidores.js";
import type { Punto } from "./ruta.js";
import { ponerNube } from "./tecnicas.js";

const SHINSHOKU = "IWAFUU";
const RADIOS: Record<number, number> = { 3: 5, 4: 10, 5: 15 };
const TURNOS_POLVO = 3;

const radioDePolvo = (t: TecnicaLanzada): number => (t.id === SHINSHOKU && !t.variante ? (RADIOS[t.nivel] ?? 0) : 0);

/** Empieza medio metro por delante de él, así que nunca lo tapa. */
function delante(de: Punto, hacia: Punto | undefined, radio: number): Punto {
  const d = hacia ? Math.hypot(hacia.x - de.x, hacia.y - de.y) : 0;
  const [x, y] = d ? [(hacia!.x - de.x) / d, (hacia!.y - de.y) / d] : [0, 1];
  const redondo = (n: number) => Math.round(n * 10) / 10;
  return { x: redondo(de.x + x * (radio + 0.5)), y: redondo(de.y + y * (radio + 0.5)) };
}

export const esDePolvo = (t: TecnicaLanzada): boolean => radioDePolvo(t) > 0;

export function levantarPolvo(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  const radio = radioDePolvo(t);
  if (!c || !radio) return [];
  // La nueva sustituye a la suya anterior.
  c.nubes = (c.nubes ?? []).filter((n) => !(n.origen === SHINSHOKU && n.de === p.nombre));
  const sitio = c.mapa && p.pos ? { centro: delante(p.pos, rivalCercano(c, p)?.pos, radio), radio } : {};
  return ponerNube(c, p, { tipo: "humo", tecnica: t.nombre, origen: SHINSHOKU, turnos: TURNOS_POLVO, nivel: t.nivel, ...sitio });
}

/** `centro` en usar_tecnica. Null si no es una nube de polvo. */
export function moverPolvo(c: Combate, p: Participante, t: TecnicaLanzada, punto: Punto): { resumen: string } | null {
  const n = radioDePolvo(t) ? (c.nubes ?? []).find((x) => x.origen === SHINSHOKU && x.de === p.nombre && x.centro) : undefined;
  if (!n) return null;
  n.centro = { x: punto.x, y: punto.y };
  for (const q of c.participantes) ajustarEscena(c, q);
  return { resumen: `La nube de polvo de ${t.nombre} se levanta en (${punto.x}, ${punto.y}), ${n.radio} m de radio.` };
}
