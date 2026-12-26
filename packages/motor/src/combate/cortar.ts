/**
 * Combate: un arma arrojada contra un hilo o un sello explosivo (Ivan, 26-12-2026; normas 13.11).
 *
 * - Apuntada a un hilo, lo deja inutilizado: el de una trampa ya no la hace saltar y el de un arma
 *   clavada ya no tira de ella.
 * - Apuntada a un sello explosivo colocado, en un arma clavada o en una trampa, hace que no explote. El
 *   que llega volando no se anula: se desvía y cae listo para detonarlo (armas-turno.ts).
 *
 * Decisiones de Claude: vale cualquier arma arrojadiza, de una en una; es un Ataque Arrojadizo normal
 * (1 acción, su Rango y su línea) que acaba en el hilo o el sello, y si alguien está en medio va contra
 * él. Hay que haberlo descubierto. Ocurre al acabar su segundo: lo que salta o estalla antes o en ese
 * mismo segundo, lo hace igual; una detonación de un segundo posterior ya no sale.
 */
import type { ArmaClavada, Combate, Participante, Pendiente, TecnicaLanzada } from "./base.js";
import { manoDelHilo } from "./camino-sombra.js";
import { conLoAtado, esHilo, esSello, llevarPegados, partesDeArma } from "./herramientas.js";
import { distanciaEntre } from "./posiciones.js";
import { buscarParticipante, delBandoPJ } from "./preparar.js";
import type { Punto } from "./ruta.js";
import { apuntar, cuantosProyectiles, finDeTiro } from "./trayectoria.js";

/** «hilo 3», «sello 3», «hilo de trampa 2» o «sello de trampa 2». */
export function leerCorte(texto: string): NonNullable<TecnicaLanzada["corta"]> | null {
  const m = /^(hilo|sello)(?: explosivo| met[aá]lico)?( de(?: la)? trampa)?(?: n\.?\s?º)? (\d+)$/i.exec(texto.trim());
  return m ? { que: m[1]!.toLowerCase() as "hilo" | "sello", id: Number(m[3]), ...(m[2] ? { trampa: true as const } : {}) } : null;
}

const cosasDe = (lleva: string | undefined) => (lleva ?? "").split(/,| y | con /).map((x) => x.trim()).filter(Boolean);
const llevaSello = (nombre: string) => { const { arma, lleva } = partesDeArma(nombre); return [arma, ...lleva].some(esSello); };
const comoSeLlama = (x: { que: string; id: number; trampa?: true }) => `${x.que === "hilo" ? "el hilo" : "el sello explosivo"}${x.trampa ? " de la trampa" : x.que === "hilo" ? " del arma" : ""} n.º ${x.id}`;
/** Una detonación ya declarada que aún no ha estallado. */
const detonacionDe = (c: Combate, id: number, despuesDe: number): Pendiente | undefined => (c.pendientes ?? []).find((x) => x.detona?.id === id && !x.pasado && !x.resueltoContra.length && (x.segundo ?? 1) > despuesDe);

/** El punto de una línea más cercano a otro, vistos desde arriba. */
function masCerca(a: Punto, b: Punto, p: Punto): Punto {
  const v = { x: b.x - a.x, y: b.y - a.y };
  const l = v.x ** 2 + v.y ** 2;
  const k = l ? Math.max(0, Math.min(1, ((p.x - a.x) * v.x + (p.y - a.y) * v.y) / l)) : 0;
  const r = (n: number) => Math.round(n * 10) / 10 + 0;
  return { x: r(a.x + v.x * k), y: r(a.y + v.y * k), ...(a.z || b.z ? { z: r((a.z ?? 0) + ((b.z ?? 0) - (a.z ?? 0)) * k) } : {}) };
}

/** Dónde está lo que quiere cortar o anular, o por qué no puede apuntarle. */
export function sitioDelCorte(c: Combate, p: Participante, x: NonNullable<TecnicaLanzada["corta"]>, segundo: number): { motivo: string } | { punto: Punto } {
  if (!p.pos) return { motivo: `${p.nombre} no está colocado: primero escenario.` };
  const suBando = (n: string) => { const o = buscarParticipante(c, n); return !!o && delBandoPJ(c, o) === delBandoPJ(c, p); };
  const sinVer = { motivo: `${p.nombre} no ha descubierto ${comoSeLlama(x)}: no puede apuntarle (normas 13.11).` };
  if (x.trampa) {
    const t = (c.trampas ?? []).find((y) => y.id === x.id);
    if (!t) return { motivo: `No hay ninguna trampa n.º ${x.id}.` };
    if (!t.vista && !suBando(t.dueño)) return sinVer;
    if (x.que === "sello") return cosasDe(t.lleva).some(esSello) ? { punto: { x: t.x, y: t.y, ...(t.z ? { z: t.z } : {}) } } : { motivo: `${t.nombre} no lleva sello explosivo.` };
    return t.hilo ? { punto: masCerca(t.hilo.desde, t.hilo.hasta, p.pos) } : { motivo: `${t.nombre} no tiene hilo tendido.` };
  }
  llevarPegados(c);
  const k = (c.clavadas ?? []).find((y) => y.id === x.id);
  if (x.que === "sello") {
    const sitio = k ?? detonacionDe(c, x.id, segundo)?.detona;
    if (!sitio) return { motivo: `El sello n.º ${x.id} no está o estalla antes de que le llegue en el segundo ${segundo}.` };
    return llevaSello(sitio.nombre) ? { punto: { x: sitio.x, y: sitio.y } } : { motivo: `${sitio.nombre} no lleva sello explosivo.` };
  }
  if (!k || !partesDeArma(k.nombre).lleva.some(esHilo)) return { motivo: `No hay ningún arma clavada con hilo con el n.º ${x.id}.` };
  // El Sigilo del hilo de un rival solo se tira contra el PJ (descubrirHilo).
  if (delBandoPJ(c, p) && !suBando(k.de) && !k.hiloVisto) return sinVer;
  return { punto: masCerca(k, manoDelHilo(c, k) ?? k, p.pos) };
}

/** Apunta ahí lo que acaba de arrojar: acaba en el hilo o el sello. */
export function apuntarACortar(c: Combate, p: Participante, corta: NonNullable<TecnicaLanzada["corta"]>): { motivo: string } | { resumen: string } {
  const t = p.ultima;
  const x = (c.pendientes ?? []).find((y) => y.tecnica === t);
  if (!t || !x || t.arma !== "arrojadiza" || cuantosProyectiles(t) > 1) return { motivo: "A un hilo o a un sello se le arroja una sola arma (Ataque Arrojadizo)." };
  const segundo = x.segundo ?? 1;
  const sitio = sitioDelCorte(c, p, corta, segundo);
  if ("motivo" in sitio) return sitio;
  // Con el hilo encima, un paso al lado: hace falta una dirección.
  const punto = distanciaEntre(p.pos!, sitio.punto) < 0.3 ? { ...sitio.punto, x: sitio.punto.x + 0.3 } : sitio.punto;
  t.corta = { ...corta };
  apuntar(p, t, punto);
  const llega = distanciaEntre(finDeTiro(c, t), punto) <= 0.6;
  return { resumen: `${t.nombre} va contra ${comoSeLlama(corta)}, en (${punto.x}, ${punto.y})${llega ? `: el motor lo inutiliza al acabar el segundo ${segundo}, si nadie lo para antes. No hace daño a quien esté junto a él` : ", pero no llega: se queda corto o algo lo tapa"}.` };
}

const sinEso = (nombre: string, es: (n: string) => boolean): string | null => {
  const { arma, lleva } = partesDeArma(nombre);
  return es(arma) ? null : conLoAtado(arma, lleva.filter((h) => !es(h)));
};

function inutilizar(c: Combate, x: Pendiente): string | null {
  const corta = x.tecnica.corta!;
  const que = `${x.tecnica.nombre} de ${x.atacante}`;
  if (corta.trampa) {
    const t = (c.trampas ?? []).find((y) => y.id === corta.id);
    if (!t) return null;
    const queda = corta.que === "sello" ? cosasDe(t.lleva).filter((n) => !esSello(n)).join(" y ") : "";
    if (queda) t.lleva = queda;
    else c.trampas = c.trampas!.filter((y) => y !== t);
    return corta.que === "hilo" ? `${que} corta el hilo de ${t.nombre} (n.º ${t.id}): ya no salta.` : `${que} da en el sello de ${t.nombre} (n.º ${t.id}): no explota${queda ? "" : ", y la trampa queda inutilizada"}.`;
  }
  const k = (c.clavadas ?? []).find((y) => y.id === corta.id);
  if (corta.que === "hilo") {
    if (!k || !partesDeArma(k.nombre).lleva.some(esHilo)) return null;
    k.nombre = sinEso(k.nombre, esHilo)!;
    delete k.suelto;
    delete k.golpe;
    delete k.hiloVisto;
    return `${que} corta el hilo de ${k.nombre} (n.º ${k.id}) de ${k.de}: ya no puede tirar de él.`;
  }
  const detona = k ? undefined : detonacionDe(c, corta.id, x.segundo ?? 1);
  const arma: ArmaClavada | undefined = k ?? detona?.detona;
  if (!arma || !llevaSello(arma.nombre)) return null;
  const queda = sinEso(arma.nombre, esSello);
  if (detona) c.pendientes = c.pendientes!.filter((y) => y !== detona);
  c.clavadas = (c.clavadas ?? []).filter((y) => y !== k);
  if (queda) c.clavadas.push({ ...arma, nombre: queda });
  return `${que} da en el sello explosivo n.º ${arma.id} de ${arma.de}: no explota${detona ? ", aunque iba a detonarlo" : ""}.`;
}

/** Al acabar cada segundo (todos, al cerrar el turno): lo que ha llegado a su hilo o su sello. */
export function cortar(c: Combate, antesDe = Infinity): string[] {
  const frases: string[] = [];
  for (const x of [...(c.pendientes ?? [])]) {
    const t = x.tecnica;
    if (!t.corta || t.corta.hecho || (x.segundo ?? 1) >= antesDe) continue;
    t.corta.hecho = true;
    if (!t.tiro || t.parado || distanciaEntre(finDeTiro(c, t), t.tiro.hacia) > 0.6) continue;
    const frase = inutilizar(c, x);
    if (frase) frases.push(frase);
  }
  return frases;
}
