/**
 * Combate: el Insecto Explorador de los Aburame (Kansen To Michibiki, ABUR003R, forma «Explorador»; Ivan, 27-12-2026).
 *
 * - Va a una zona a su Rango ([MDESx10]) y [MCCKx1] m de Radio; sin decir dónde, a donde vio por última vez al rival que
 *   no encuentra o al más cercano (`centro` la cambia, `mandarExplorador`).
 * - Mira al acabar ese turno (`mirarConExplorador`), vuelve en el siguiente y lo cuenta 2 segundos después, en el
 *   segundo 3 (`informar`). Lo escondido de esa zona queda a la vista sin tirar Sigilo: rivales, trampas e hilos. De un
 *   rival que ya se ha ido solo se sabe dónde estaba.
 * - Solo hay uno: hasta que lo cuenta, no se manda otra vez. No ocupa enjambre.
 */
import { estaInconsciente } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { descubrir, dondeLoCree, ocultoPara } from "./oculto.js";
import { distanciaEntre, type Punto } from "./posiciones.js";
import { buscarParticipante, delBandoPJ, valorDe } from "./preparar.js";

const MICHIBIKI = "ABUR003R";
const EXPLORADOR = "Explorador";

export interface Explorador {
  sitio: Punto;
  radio: number;
  rango: number;
  /** El turno en que salió. */
  turno: number;
  /** Lo que vio al llegar: quién estaba y dónde. */
  vio?: { nombre: string; en: Punto }[];
}

const manda = (t: TecnicaLanzada) => t.id === MICHIBIKI && t.variante === EXPLORADOR;
const rivalesDe = (c: Combate, p: Participante) => c.participantes.filter((q) => q.pos && !q.escapado && delBandoPJ(c, q) !== delBandoPJ(c, p));
const redondo = (n: number) => Math.round(n * 10) / 10;
const texto = (q: Punto) => `(${redondo(q.x)}, ${redondo(q.y)})`;

/** Antes de pagar. */
export const motivoExplorador = (p: Participante, id: string, variante?: string | null): string | null =>
  id === MICHIBIKI && variante === EXPLORADOR && p.explorador ? `El Insecto Explorador de ${p.nombre} aún no ha vuelto: solo tiene uno.` : null;

/** Al lanzarla: sale hacia la zona. */
export function soltarExplorador(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (!c || !manda(t) || !p.pos) return [];
  const rango = valorDe(t.efectos, /^de rango( maximo)?$/);
  const cerca = rivalesDe(c, p)
    .filter((q) => !estaInconsciente(q))
    .map((q) => ({ en: dondeLoCree(p, q)!, oculto: !!ocultoPara(p, q) }))
    .filter((x) => distanciaEntre(p.pos!, x.en) <= rango + 0.05)
    .sort((a, b) => Number(b.oculto) - Number(a.oculto) || distanciaEntre(p.pos!, a.en) - distanciaEntre(p.pos!, b.en))[0]?.en;
  p.explorador = { sitio: { ...(cerca ?? p.pos) }, radio: valorDe(t.efectos, /^de radio$/), rango, turno: c.turno };
  return [frase(p, t)];
}
const frase = (p: Participante, t: TecnicaLanzada): string =>
  `${t.nombre}: el Insecto Explorador de ${p.nombre} va a ${texto(p.explorador!.sitio)} y mirará ${p.explorador!.radio} m a la redonda. Vuelve el turno que viene y lo cuenta en el segundo 3.`;

/** `centro` en usar_tecnica: a qué zona va. */
export function mandarExplorador(p: Participante, t: TecnicaLanzada, punto: Punto): { resumen: string } | { motivo: string } | null {
  const x = p.explorador;
  if (!manda(t) || !x) return null;
  if (p.pos && distanciaEntre(p.pos, punto) > x.rango + 0.05) return { motivo: `El Insecto Explorador llega a ${x.rango} m y ese punto está a ${redondo(distanciaEntre(p.pos, punto))} m.` };
  x.sitio = { ...punto };
  return { resumen: frase(p, t) };
}

/** Al cerrar el turno en que salió: ve lo que hay. */
export function mirarConExplorador(c: Combate): void {
  for (const p of c.participantes) {
    const x = p.explorador;
    if (x && !x.vio) x.vio = rivalesDe(c, p).filter((q) => distanciaEntre(q.pos!, x.sitio) <= x.radio + 0.05).map((q) => ({ nombre: q.nombre, en: { ...q.pos! } }));
  }
}

/** En el segundo 3 del turno siguiente (o al cerrarlo, si no va por segundos): cuenta lo que vio. */
export function informar(c: Combate): string[] {
  return c.participantes.flatMap((p) => {
    const x = p.explorador;
    if (!x?.vio || x.turno >= c.turno) return [];
    delete p.explorador;
    if (p.escapado || estaInconsciente(p)) return [];
    const enZona = (q: Punto) => distanciaEntre(q, x.sitio) <= x.radio + 0.05;
    const nota: string[] = [];
    for (const { nombre, en } of x.vio) {
      const q = buscarParticipante(c, nombre);
      if (!q?.pos || q.escapado) continue;
      const suyo = q.ocultoDe?.[p.nombre];
      if (enZona(q.pos)) {
        nota.push(`${nombre} está en ${texto(q.pos)}${suyo ? ": ya no está oculto" : ""}`);
        descubrir(q);
      } else if (suyo) {
        suyo.visto = { ...en };
        nota.push(`${nombre} estaba en ${texto(en)}, pero ya se ha ido`);
      }
    }
    const ajeno = (de: string) => {
      const d = buscarParticipante(c, de);
      return !!d && delBandoPJ(c, d) !== delBandoPJ(c, p);
    };
    for (const t of c.trampas ?? []) {
      if (t.vista || !ajeno(t.dueño) || !(distanciaEntre(t, x.sitio) <= x.radio + t.radio + 0.05 || (t.hilo && (enZona(t.hilo.desde) || enZona(t.hilo.hasta))))) continue;
      t.vista = true;
      nota.push(`hay una trampa en ${texto(t)} (${t.nombre})`);
    }
    for (const k of c.clavadas ?? []) {
      if (k.hiloVisto !== false || !ajeno(k.de) || !enZona(k)) continue;
      k.hiloVisto = true;
      nota.push(`${k.nombre} en ${texto(k)} lleva un hilo`);
    }
    return [`El Insecto Explorador de ${p.nombre} vuelve de ${texto(x.sitio)}: ${nota.length ? `${nota.join("; ")}.` : "no hay nada escondido."}`];
  });
}
