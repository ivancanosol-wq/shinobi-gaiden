/**
 * Combate: el Insecto Reina de los Aburame (Kansen To Michibiki, ABUR003R, forma «Reina»; Ivan, 27-12-2026).
 *
 * - Se pone a mano, a 2 m: en el suelo, en un objeto o sobre alguien (`ponerReina`). A un rival, con una tirada de Sigilo:
 *   si la gana, la lleva sin saberlo; si la pierde, se da cuenta y no se la pone.
 * - Lo que rastrea vale lo mismo que el rastro de un Ninken (Ivan, 27-12-2026; rastro.ts), y como va encima de él,
 *   también delata cuál es el verdadero entre sus clones. Mientras siga a su Rango ([MDESx10]).
 * - Los enjambres que se manden contra quien la lleva llegan hasta ese Rango y lo siguen aunque se mueva, se cubra o se
 *   esconda (`siguenALaReina`): solo le vale esquivar, bloquear o chocar. Una cúpula cerrada sí los para.
 * - Con Kōsatsu No Hime (ABUR301E) vuela con un enjambre de escolta (Ivan, 27-12-2026: «Sí, a 20 m y con Sigilo»): se posa a
 *   20 m con la misma tirada, se la puede volver a mover y no recibe daño. La escolta queda ocupada (`Reina.escolta`).
 * - Aguanta fuera [MCCKx1] turnos; después sus enjambres la devuelven (`reinasAlFinal`).
 * - La mata, como a los enjambres pegados, un ataque de área que haga daño y le dé a quien la lleva (`matarReina`): no
 *   hay otra en toda la misión (`Participante.sinReina`).
 */
import type { Aleatorio } from "../dados.js";
import { estaInconsciente } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { tiradaSigilo } from "./comparativas.js";
import { loNotaDentro } from "./explorador.js";
import { KOSATSU } from "../kikaichu.js";
import { contarPegados, motivoEnjambres } from "./kikaichu.js";
import { dondeLoCree } from "./oculto.js";
import { distanciaEntre, type Punto } from "./posiciones.js";
import { buscarParticipante, delBandoPJ, normal, valorDe } from "./preparar.js";
import { alcanceConRinkaichu } from "./rinkaichu.js";
import { reduccionVision } from "./tecnicas.js";

const MICHIBIKI = "ABUR003R";
export const REINA = "Reina";
/** Hasta dónde llega con la mano, y volando con su escolta. */
const A_MANO = 2;
const VOLANDO = 20;
const vuela = (p: Participante): boolean => !!p.especialidades?.includes(KOSATSU);
export const alcanceDeReina = (p: Participante): number => (vuela(p) ? VOLANDO : A_MANO);
const comoVa = (p: Participante): string => (vuela(p) ? `vuela a ${VOLANDO} m como mucho` : `se pone a mano, a ${A_MANO} m como mucho`);

export interface Reina {
  /** Sobre quién va, o dónde está. Ninguno: aún en su mano. */
  sobre?: string;
  sitio?: Punto;
  rango: number;
  /** Fue volando: un enjambre va con ella. */
  escolta?: true;
  /** Turnos fuera que le quedan. */
  turnos: number;
}

export const esReina = (t: Pick<TecnicaLanzada, "id" | "variante">): boolean => t.id === MICHIBIKI && t.variante === REINA;
const redondo = (n: number) => Math.round(n * 10) / 10;

/** Quien está en ese punto, o a quien nombra. */
const quienEsta = (c: Combate, p: Participante, punto: Punto): Participante | undefined =>
  c.participantes.filter((q) => q !== p && q.pos && !q.escapado && distanciaEntre(q.pos, punto) <= 0.7).sort((a, b) => distanciaEntre(a.pos!, punto) - distanciaEntre(b.pos!, punto))[0];

/** Antes de pagar. `punto`: dónde la quiere poner, si lo ha dicho. */
export function motivoReina(p: Participante, id: string, variante?: string | null, punto?: Punto): string | null {
  if (id !== MICHIBIKI || variante !== REINA) return null;
  if (p.sinReina) return `El Insecto Reina de ${p.nombre} ha muerto: no hay otro en toda la misión.`;
  if (p.reina && !vuela(p)) return `El Insecto Reina de ${p.nombre} ya está fuera: solo tiene uno.`;
  const d = p.pos && punto ? distanciaEntre(p.pos, punto) : 0;
  if (d > alcanceDeReina(p) + 0.05) return `El Insecto Reina ${comoVa(p)}, y eso está a ${redondo(d)} m: acércate antes.`;
  return d > A_MANO + 0.05 && !p.reina?.escolta ? motivoEnjambres(p, 1) : null;
}

/** Al lanzarla la tiene en la mano; dónde la pone, con `ponerReina`. */
export function sacarReina(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (!c || !esReina(t) || !p.pos) return [];
  // «Turno extra», una mejora que se puede llevar hasta tres veces.
  const extra = t.efectos.reduce((s, e) => s + (/^(de )?turnos? extra$/.test(normal(e.tipo).trim()) ? (e.valor ?? 0) : 0), 0);
  p.reina = { rango: alcanceConRinkaichu(p, valorDe(t.efectos, /^de rango( maximo)?$/)), turnos: valorDe(t.efectos, /^de turnos fuera del cuerpo$/) + extra };
  contarPegados(c);
  return [];
}

/** Si no ha dicho dónde: el rival que tenga al lado, o el suelo que pisa. */
export function sitioDeReina(c: Combate, p: Participante): string | null {
  if (!p.reina || p.reina.sobre || p.reina.sitio || !p.pos) return null;
  const q = c.participantes
    .filter((x) => x.pos && !x.escapado && !estaInconsciente(x) && delBandoPJ(c, x) !== delBandoPJ(c, p) && distanciaEntre(p.pos!, x.pos) <= alcanceDeReina(p) + 0.05)
    .sort((a, b) => distanciaEntre(p.pos!, a.pos!) - distanciaEntre(p.pos!, b.pos!))[0];
  return q ? q.nombre : `${p.pos.x}, ${p.pos.y}`;
}

/** `centro` en usar_tecnica: dónde la pone. */
export function ponerReina(c: Combate, p: Participante, t: TecnicaLanzada, punto: Punto, rng?: Aleatorio): { resumen: string } | { motivo: string } | null {
  const r = p.reina;
  if (!esReina(t) || !r) return null;
  if (r.sobre || r.sitio) return { motivo: `El Insecto Reina de ${p.nombre} ya está puesto.` };
  const lejos = p.pos ? distanciaEntre(p.pos, punto) : 0;
  if (lejos > alcanceDeReina(p) + 0.05) {
    delete p.reina;
    return { motivo: `El Insecto Reina ${comoVa(p)}: ${p.nombre} no llega y se la queda.` };
  }
  if (lejos > A_MANO + 0.05) {
    r.escolta = true;
    contarPegados(c);
  }
  const q = quienEsta(c, p, punto);
  if (!q) {
    r.sitio = { ...punto };
    return { resumen: `${p.nombre} deja el Insecto Reina en (${redondo(punto.x)}, ${redondo(punto.y)}), ${r.turnos} turnos.` };
  }
  if (delBandoPJ(c, q) !== delBandoPJ(c, p) && !estaInconsciente(q)) {
    const s = tiradaSigilo(p.cuerpoActual.sigilo, loNotaDentro(q), rng, Math.max(0, q.cuerpoActual.sigilo - reduccionVision(q)));
    const cuenta = `Sigilo ${s.oculto} contra ${s.busca}`;
    if (s.detectada) {
      delete p.reina;
      contarPegados(c);
      return { resumen: `${q.nombre} se da cuenta (${cuenta}): ${p.nombre} no le pone el Insecto Reina y se la queda.` };
    }
    r.sobre = q.nombre;
    return { resumen: `${p.nombre} le pone el Insecto Reina a ${q.nombre} sin que lo note (${cuenta}), ${r.turnos} turnos.${q.esPJ ? " No se lo digas al jugador." : ""}` };
  }
  r.sobre = q.nombre;
  return { resumen: `${p.nombre} le pone el Insecto Reina a ${q.nombre}, ${r.turnos} turnos.` };
}

/** El Aburame, si `o` lleva encima la Reina de `a` (o la de su dueño, si es un clon suyo) y sigue a su Rango. */
export function llevaReinaDe(c: Combate, a: Participante, o: Participante): Participante | undefined {
  const p = (a.invocador && buscarParticipante(c, a.invocador)) || a;
  return p.reina?.sobre === o.nombre && !p.escapado && !estaInconsciente(p) && (!p.pos || !o.pos || distanciaEntre(p.pos, o.pos) <= p.reina.rango + 0.05) ? p : undefined;
}

/** Los enjambres que `a` manda contra quien lleva su Reina van detrás de ella: ni moverse ni cubrirse le libra (Ivan, 27-12-2026). */
export const siguenALaReina = (c: Combate, a: Participante, o: Participante, t: TecnicaLanzada): boolean => !!t.enjambres && !t.tiro && !!llevaReinaDe(c, a, o);

/** Quien lleva la Reina de `p`, si es a él a quien manda los enjambres apuntando a `punto`. */
export function portadorDeReina(c: Combate, p: Participante, t: TecnicaLanzada, punto: Punto): Participante | null {
  const o = t.enjambres && p.reina?.sobre ? buscarParticipante(c, p.reina.sobre) : null;
  return o?.pos && llevaReinaDe(c, p, o) && Math.min(distanciaEntre(o.pos, punto), distanciaEntre(dondeLoCree(p, o)!, punto)) <= 1 ? o : null;
}

/** Al cerrar el turno: las que ya no aguantan más fuera, vuelven. */
export function reinasAlFinal(c: Combate): string[] {
  return c.participantes.flatMap((p) => {
    if (!p.reina) return [];
    p.reina.turnos -= 1;
    const cae = p.reina.sobre ? buscarParticipante(c, p.reina.sobre) : null;
    if (p.reina.turnos > 0 && (p.reina.sitio || (cae && !cae.escapado))) return [];
    delete p.reina;
    contarPegados(c);
    return [`El Insecto Reina de ${p.nombre} no aguanta más fuera: un enjambre la devuelve con él.`];
  });
}

/** Un ataque de área que hace daño le ha dado a quien la lleva. */
export function matarReina(c: Combate, obj: Participante): string | null {
  const de = c.participantes.filter((p) => p.reina?.sobre === obj.nombre && !vuela(p));
  for (const p of de) {
    delete p.reina;
    p.sinReina = true;
  }
  return de.length ? `Muere el Insecto Reina de ${de.map((p) => p.nombre).join(" y el de ")} que llevaba ${obj.nombre}: no hay otro en toda la misión.` : null;
}

/** Dónde está cada Reina puesta, para el mapa. */
export const reinasEnMapa = (c: Combate): { de: Participante; en: Punto }[] =>
  c.participantes.flatMap((p) => {
    const o = p.reina?.sobre ? buscarParticipante(c, p.reina.sobre) : null;
    const en = o ? (llevaReinaDe(c, p, o) ? o.pos : dondeLoCree(p, o)) : p.reina?.sitio;
    return en ? [{ de: p, en }] : [];
  });
