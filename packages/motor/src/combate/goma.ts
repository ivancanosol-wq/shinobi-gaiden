/**
 * Combate: Koujin con el material Gomu (DOKA103E; Ivan, 22-12-2026: «sí»). «Refleja el 50% del
 * Taijutsu recibido»: hasta el final del turno, de cada golpe de Taijutsu que le llega al cuerpo,
 * quien la usa recibe la mitad y el atacante la otra mitad (el punto impar, para quien la usa).
 */
import { recibir } from "./ataque.js";
import type { Participante, TecnicaLanzada } from "./base.js";
import { normal } from "./preparar.js";

const REFLEJO = /^de taijutsu reflejado$/;
export const GOMA = "Reflejo de goma";

export function hacerseGoma(p: Participante, t: TecnicaLanzada): string[] {
  const e = t.efectos.find((x) => x.valor && REFLEJO.test(normal(x.tipo).trim()));
  if (!e) return [];
  p.efectos = [...p.efectos.filter((x) => x.nombre !== GOMA), { nombre: GOMA, valor: e.valor!, nivel: null, turnos: 1, origen: t.id, tecnica: t.nombre }];
  return [`${t.nombre}: hasta el final del turno, el ${e.valor} % del Taijutsu que le llegue vuelve a quien le golpea`];
}

/** Si lo que lanza es solo esa defensa: no choca con el golpe, lo recibe y lo refleja. */
export const esGoma = (t: TecnicaLanzada) => t.efectos.some((x) => REFLEJO.test(normal(x.tipo).trim()));

/** Lo que vuelve al atacante de un golpe que llega al cuerpo. */
export function reflejoDeGoma(p: Participante, t: TecnicaLanzada | undefined, daño: number): number {
  if (!t || daño <= 0 || !/taijutsu/.test(normal(t.naturaleza))) return 0;
  const e = p.efectos.find((x) => x.nombre === GOMA);
  return e ? Math.floor((daño * e.valor) / 100) : 0;
}

/** Se lo devuelve a quien golpea, tras el golpe. */
export function devolverGoma(atq: Participante, obj: Participante): string | null {
  const n = obj.reflejado ?? 0;
  delete obj.reflejado;
  if (!n) return null;
  recibir(atq, n, []);
  return `El cuerpo de goma de ${obj.nombre} devuelve ${n} de daño a ${atq.nombre} (${atq.vida} / ${atq.vidaMax} PV).`;
}
