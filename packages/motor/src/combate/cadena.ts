/**
 * Combate: los sellos explosivos estallan en cadena (Ivan, 26-12-2026: «Si detona un sello y hay más al
 * alcance también detonan»; normas 13.11).
 *
 * Vale para los colocados, los pegados a alguien, los de las armas clavadas y los de las trampas, sean de
 * quien sean, y sigue: cada uno enciende a los que tenga en su Radio. Los que alguien lleva guardados no cuentan.
 *
 * Decisiones de Claude: los que están en el mismo sitio (o pegados a la misma persona) son una sola explosión, que
 * suma su Daño y su Lesión sin crecer en Radio; los de otro sitio, otra en ese mismo segundo. Cada sello hace
 * el daño de quien lo puso. También estallan los recién colocados y los que alguien iba a detonar más tarde.
 */
import type { Combate, Participante, Pendiente } from "./base.js";
import type { EfectoCalculado } from "../pasivas.js";
import { estaInconsciente } from "./ataque.js";
import { efectosDeSellos, esGranada, esSello, estallar, leEstalla, llevarPegados, partesDeArma } from "./herramientas.js";
import { distanciaEntre } from "./posiciones.js";
import { buscarParticipante } from "./preparar.js";
import type { Punto } from "./ruta.js";

/** Un sello al que puede llegar la cadena. */
interface Cebado {
  sitio: Punto;
  pegado?: string;
  cuantos: number;
  efectos: EfectoCalculado[];
  /** Quien iba a detonarlo ya ha recibido su explosión al declararlo. */
  declarado?: true;
  quitar: () => void;
}

const radioDe = (efectos: EfectoCalculado[]) => efectos.find((e) => e.tipo === "de Radio")?.valor ?? 0;
const sitioDe = (q: { x: number; y: number; z?: number }): Punto => ({ x: q.x, y: q.y, ...(q.z ? { z: q.z } : {}) });
/** Una sola explosión: se suma todo menos el Radio, que es el mayor. */
function sumar(listas: EfectoCalculado[][]): EfectoCalculado[] {
  const suma: EfectoCalculado[] = [];
  for (const e of listas.flat()) {
    const ya = suma.find((y) => y.tipo === e.tipo);
    if (!ya) suma.push({ ...e });
    else ya.valor = e.tipo === "de Radio" ? Math.max(ya.valor ?? 0, e.valor ?? 0) : (ya.valor ?? 0) + (e.valor ?? 0);
  }
  return suma;
}

function cebados(c: Combate, dueño: Participante, menos?: Pendiente): Cebado[] {
  const de = (nombre: string) => buscarParticipante(c, nombre) ?? dueño;
  const clavadas = (c.clavadas ?? []).flatMap((k): Cebado[] => {
    const { arma, lleva } = partesDeArma(k.nombre);
    const cuantos = [arma, ...lleva].filter(esSello).length;
    if (!cuantos || (k.pegado && buscarParticipante(c, k.pegado)?.escapado)) return [];
    return [{ sitio: sitioDe(k), ...(k.pegado ? { pegado: k.pegado } : {}), cuantos, efectos: efectosDeSellos(de(k.de), cuantos, esGranada(arma) && !k.sinHojas), quitar: () => (c.clavadas = c.clavadas!.filter((y) => y !== k)) }];
  });
  const trampas = (c.trampas ?? []).flatMap((t): Cebado[] => {
    const cosas = (t.lleva ?? "").split(/,| y | con /).map((x) => x.trim());
    const cuantos = cosas.filter(esSello).length;
    return cuantos ? [{ sitio: sitioDe(t), cuantos, efectos: efectosDeSellos(de(t.dueño), cuantos, cosas.some(esGranada)), quitar: () => (c.trampas = c.trampas!.filter((y) => y !== t)) }] : [];
  });
  const declarados = (c.pendientes ?? []).flatMap((x): Cebado[] =>
    x !== menos && x.detona && x.tecnica.centro && !x.pasado && !x.encadenado && !x.resueltoContra.length
      ? [{ sitio: x.tecnica.centro, ...(x.tecnica.pegadoA ? { pegado: x.tecnica.pegadoA } : {}), cuantos: [x.detona.nombre, ...partesDeArma(x.detona.nombre).lleva].filter(esSello).length || 1, efectos: x.tecnica.efectos, declarado: true, quitar: () => (c.pendientes = c.pendientes!.filter((y) => y !== x)) }]
      : [],
  );
  return [...clavadas, ...trampas, ...declarados];
}

/**
 * Acaba de estallar algo con sello en `desde`: estallan los que tenga al alcance, y los que tengan esos. `x`, su
 * explosión si está pendiente contra alguien: se le suman los de su mismo sitio.
 */
export function encadenar(c: Combate, dueño: Participante, desde: { sitio: Punto; radio: number; pegado?: string }, x?: Pendiente, respuesta?: string): string {
  if (x?.encadenado) return "";
  if (x) x.encadenado = true;
  llevarPegados(c);
  let quedan = cebados(c, dueño, x);
  const mismo = (a: { sitio: Punto; pegado?: string }, b: { sitio: Punto; pegado?: string }) => (a.pegado ?? "") === (b.pegado ?? "") && (!!a.pegado || distanciaEntre(a.sitio, b.sitio) <= 0.05);
  const grupos: { sitio: Punto; pegado?: string; van: Cebado[] }[] = [{ sitio: desde.sitio, ...(desde.pegado ? { pegado: desde.pegado } : {}), van: [] }];
  const focos = [{ sitio: desde.sitio, radio: desde.radio }];
  for (let foco = focos.shift(); foco; foco = focos.shift()) {
    const { sitio, radio } = foco;
    const arden = quedan.filter((q) => distanciaEntre(q.sitio, sitio) <= radio + 0.05);
    quedan = quedan.filter((q) => !arden.includes(q));
    for (const q of arden) {
      const g = grupos.find((y) => mismo(y, q));
      if (g) g.van.push(q);
      else grupos.push({ sitio: q.sitio, ...(q.pegado ? { pegado: q.pegado } : {}), van: [q] });
      focos.push({ sitio: q.sitio, radio: radioDe(q.efectos) });
    }
  }
  const van = grupos.filter((g) => g.van.length);
  if (!van.length) return "";
  for (const q of van.flatMap((g) => g.van)) q.quitar();
  const total = van.flatMap((g) => g.van).reduce((s, q) => s + q.cuantos, 0);
  const frases = [`Enciende ${total > 1 ? `otros ${total} sellos que tenía` : "otro sello que tenía"} al alcance.`];
  for (const g of van) {
    const efectos = sumar(g.van.map((q) => q.efectos));
    const cuantos = g.van.reduce((s, q) => s + q.cuantos, 0);
    if (x && g === grupos[0] && x.tecnica.centro && x.tecnica.explosivo && !x.tecnica.explosion) {
      x.tecnica.efectos = sumar([x.tecnica.efectos, efectos]);
      x.tecnica.nombre = `${x.tecnica.nombre} y ${cuantos} más`;
      const radio = radioDe(x.tecnica.efectos);
      const dentro = (p: Participante) => !!p.pos && !p.escapado && !estaInconsciente(p) && distanciaEntre(p.pos, x.tecnica.centro!) <= radio + 0.05;
      x.alcanza = [...new Set([...(x.alcanza ?? []), ...c.participantes.filter((p) => p !== dueño && dentro(p)).map((p) => p.nombre)])];
      // Lo del sello que ha detonado ya lo ha recibido; pegado a otro, lo recibe todo al estallar (alcanzaAlDueño).
      const suyos = g.van.filter((q) => !q.declarado);
      if (!x.tecnica.pegadoA && dentro(dueño) && suyos.length) frases.push(leEstalla(dueño, { ...x.tecnica, efectos: sumar(suyos.map((q) => q.efectos)) }));
      frases.push(`Estallan juntos: ${x.tecnica.efectos.filter((e) => e.tipo === "de Daño").reduce((s, e) => s + (e.valor ?? 0), 0)} de Daño en un solo golpe.`);
    } else frases.push(estallar(c, dueño, g.sitio, { nombre: cuantos > 1 ? `${cuantos} sellos explosivos` : "Sello explosivo", nivel: 0, explosivo: true, efectos, ...(g.pegado ? { pegadoA: g.pegado } : {}) }, respuesta));
  }
  return frases.join(" ");
}

/** Los que estallan en este segundo, ya con cada uno en su sitio (segundos.ts). */
export function encadenarElSegundo(c: Combate, ahora: Pendiente[]): string[] {
  llevarPegados(c);
  return ahora.flatMap((x) => {
    const dueño = buscarParticipante(c, x.atacante);
    const t = x.tecnica;
    // Uno que ya ha encendido otro de este mismo segundo ha dejado de estar.
    // La de un arma que estalla al llegar, al resolverla (ataque.ts).
    if (!dueño || !x.detona || !t.centro || !c.pendientes?.includes(x)) return [];
    return encadenar(c, dueño, { sitio: t.centro, radio: radioDe(t.efectos), ...(t.pegadoA ? { pegado: t.pegadoA } : {}) }, x, x.respuesta) || [];
  });
}
