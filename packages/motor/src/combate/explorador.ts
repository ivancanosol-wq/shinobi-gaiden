/**
 * Combate: el Insecto Explorador de los Aburame (Kansen To Michibiki, ABUR003R, forma «Explorador»; Ivan, 27-12-2026).
 *
 * - Va a una zona a su Rango ([MDESx10]) y [MCCKx1] m de Radio; sin decir dónde, a donde vio por última vez al rival que
 *   no encuentra o al más cercano (`centro` la cambia, `mandarExplorador`).
 * - Cada «Zona extra» le deja mirar otra en el mismo viaje: un punto por zona, separados por «;».
 * - Mira al acabar ese turno (`mirarConExplorador`), vuelve en el siguiente y lo cuenta 2 segundos después, en el
 *   segundo 3 (`informar`). Lo escondido de esa zona queda a la vista sin tirar Sigilo: rivales, trampas e hilos. De un
 *   rival que ya se ha ido solo se sabe dónde estaba.
 * - Con Kōsatsu No Hime (ABUR301E) hace la ida y la vuelta en el mismo turno y lo cuenta al acabarlo. O se queda dentro del
 *   cuerpo (forma «Dentro del cuerpo», 30 de Chakra una sola vez; Ivan, 27-12-2026): ocupa un enjambre y resta [MDESx1]
 *   al Sigilo de lo que se haga a escondidas contra él (`loNotaDentro`), hasta que lo manda fuera o acaba el combate.
 * - Solo hay uno: hasta que lo cuenta, no se manda otra vez. No ocupa enjambre.
 */
import { estaInconsciente } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { descubrir, dondeLoCree, ocultoPara } from "./oculto.js";
import { distanciaEntre, type Punto } from "./posiciones.js";
import { KOSATSU } from "../kikaichu.js";
import { contarPegados, motivoEnjambres } from "./kikaichu.js";
import { alcanceConRinkaichu } from "./rinkaichu.js";
import { formulaDe } from "./tecnicas.js";
import { buscarParticipante, delBandoPJ, normal, valorDe } from "./preparar.js";

const MICHIBIKI = "ABUR003R";
const EXPLORADOR = "Explorador";
export const DENTRO = "Dentro del cuerpo";
/** Las formas que le suma su especialidad. */
export const formasDeExplorador = (id: string, especialidades: string[]): string[] => (id === MICHIBIKI && especialidades.includes(KOSATSU) ? [DENTRO] : []);

export interface Explorador {
  /** Una por zona, hasta `zonas`. */
  sitios: Punto[];
  zonas: number;
  radio: number;
  rango: number;
  /** El turno en que salió. */
  turno: number;
  /** Kōsatsu No Hime: vuelve en el mismo turno. */
  rapido?: true;
  /** Lo que vio al llegar: quién estaba y dónde. */
  vio?: { nombre: string; en: Punto }[];
}

const manda = (t: TecnicaLanzada) => t.id === MICHIBIKI && t.variante === EXPLORADOR;
const rivalesDe = (c: Combate, p: Participante) => c.participantes.filter((q) => q.pos && !q.escapado && delBandoPJ(c, q) !== delBandoPJ(c, p));
const redondo = (n: number) => Math.round(n * 10) / 10;
const texto = (q: Punto) => `(${redondo(q.x)}, ${redondo(q.y)})`;

/** Antes de pagar. */
export function motivoExplorador(p: Participante, id: string, variante?: string | null): string | null {
  if (id !== MICHIBIKI || (variante !== EXPLORADOR && variante !== DENTRO)) return null;
  if (p.explorador) return `El Insecto Explorador de ${p.nombre} aún no ha vuelto: solo tiene uno.`;
  if (variante === EXPLORADOR) return null;
  return p.exploradorDentro ? `El Insecto Explorador de ${p.nombre} ya está dentro de su cuerpo.` : motivoEnjambres(p, 1);
}

/** Lo que resta al Sigilo de una acción a escondidas contra `p`, con el Explorador dentro del cuerpo. */
export const loNotaDentro = (p: Participante): number => (p.exploradorDentro ? formulaDe(p, "[MDESx1]") : 0);

/** Al lanzarla: sale hacia la zona. */
export function soltarExplorador(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (c && t.id === MICHIBIKI && t.variante === DENTRO) {
    p.exploradorDentro = true;
    contarPegados(c);
    return [`El Insecto Explorador de ${p.nombre} se queda dentro de su cuerpo: ocupa un enjambre y resta ${loNotaDentro(p)} al Sigilo de lo que hagan a escondidas contra él.`];
  }
  if (!c || !manda(t) || !p.pos) return [];
  if (p.exploradorDentro) {
    delete p.exploradorDentro;
    contarPegados(c);
  }
  const rango = alcanceConRinkaichu(p, valorDe(t.efectos, /^de rango( maximo)?$/));
  const cerca = rivalesDe(c, p)
    .filter((q) => !estaInconsciente(q))
    .map((q) => ({ en: dondeLoCree(p, q)!, oculto: !!ocultoPara(p, q) }))
    .filter((x) => distanciaEntre(p.pos!, x.en) <= rango + 0.05)
    .sort((a, b) => Number(b.oculto) - Number(a.oculto) || distanciaEntre(p.pos!, a.en) - distanciaEntre(p.pos!, b.en))[0]?.en;
  p.explorador = { sitios: [{ ...(cerca ?? p.pos) }], zonas: zonasDe(t), radio: valorDe(t.efectos, /^de radio$/), rango, turno: c.turno, ...(p.especialidades?.includes(KOSATSU) ? { rapido: true as const } : {}) };
  return [frase(p, t)];
}
/** Cuántas mira: una, y otra por cada «Zona extra». */
export const zonasDe = (t: Pick<TecnicaLanzada, "efectos">): number => 1 + t.efectos.reduce((s, e) => s + (/^(de )?zonas? extra$/.test(normal(e.tipo).trim()) ? (e.valor ?? 0) : 0), 0);
const frase = (p: Participante, t: TecnicaLanzada): string =>
  `${t.nombre}: el Insecto Explorador de ${p.nombre} va a ${p.explorador!.sitios.map(texto).join(" y a ")} y mirará ${p.explorador!.radio} m a la redonda. ${p.explorador!.rapido ? "Vuelve y lo cuenta al acabar este turno" : "Vuelve el turno que viene y lo cuenta en el segundo 3"}.`;

/** `centro` en usar_tecnica: a qué zona va, o a cuáles. `donde`: el punto que dice cada uno. */
export function mandarExplorador(p: Participante, t: TecnicaLanzada, centro: string, donde: (x: string) => Punto | undefined): { resumen: string } | { motivo: string } | null {
  const x = p.explorador;
  if (!manda(t) || !x) return null;
  const partes = centro.split(";").map((y) => y.trim()).filter(Boolean);
  if (partes.length > x.zonas) return { motivo: `${t.nombre}: ${partes.length} zonas, y puede mirar ${x.zonas} (una más por cada «Zona extra»).` };
  const sitios: Punto[] = [];
  for (const parte of partes) {
    const punto = donde(parte);
    if (!punto) return { motivo: `No sé dónde está «${parte}»: di un personaje del combate o un punto «x, y».` };
    if (p.pos && distanciaEntre(p.pos, punto) > x.rango + 0.05) return { motivo: `El Insecto Explorador llega a ${x.rango} m y ese punto está a ${redondo(distanciaEntre(p.pos, punto))} m.` };
    sitios.push({ ...punto });
  }
  if (sitios.length) x.sitios = sitios;
  return { resumen: frase(p, t) };
}

/** Al cerrar el turno en que salió: ve lo que hay. */
export function mirarConExplorador(c: Combate): void {
  for (const p of c.participantes) {
    const x = p.explorador;
    if (x && !x.vio) x.vio = rivalesDe(c, p).filter((q) => x.sitios.some((z) => distanciaEntre(q.pos!, z) <= x.radio + 0.05)).map((q) => ({ nombre: q.nombre, en: { ...q.pos! } }));
  }
}

/** En el segundo 3 del turno siguiente (o al cerrarlo, si no va por segundos; con Kōsatsu No Hime, al cerrar el mismo): cuenta lo que vio. */
export function informar(c: Combate): string[] {
  return c.participantes.flatMap((p) => {
    const x = p.explorador;
    if (!x?.vio || (x.turno >= c.turno && !x.rapido)) return [];
    delete p.explorador;
    if (p.escapado || estaInconsciente(p)) return [];
    const enZona = (q: Punto, mas = 0) => x.sitios.some((z) => distanciaEntre(q, z) <= x.radio + mas + 0.05);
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
      if (t.vista || !ajeno(t.dueño) || !(enZona(t, t.radio) || (t.hilo && (enZona(t.hilo.desde) || enZona(t.hilo.hasta))))) continue;
      t.vista = true;
      nota.push(`hay una trampa en ${texto(t)} (${t.nombre})`);
    }
    for (const k of c.clavadas ?? []) {
      if (k.hiloVisto !== false || !ajeno(k.de) || !enZona(k)) continue;
      k.hiloVisto = true;
      nota.push(`${k.nombre} en ${texto(k)} lleva un hilo`);
    }
    return [`El Insecto Explorador de ${p.nombre} vuelve de ${x.sitios.map(texto).join(" y ")}: ${nota.length ? `${nota.join("; ")}.` : "no hay nada escondido."}`];
  });
}
