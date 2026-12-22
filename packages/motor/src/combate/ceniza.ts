/**
 * Combate: la ceniza de los Sarutobi (Katon: Haisekishō, SARU002R; Ivan, 22-12-2026).
 *
 * - Al lanzarla no hace daño: deja delante del Sarutobi una nube de ceniza de su Radio, 2 turnos. Es
 *   humo denso con sitio (tecnicas.ts): Reducción de Visión 10 a quien esté dentro y no vea a través.
 * - «Tapa por completo la visión»: a quien está dentro o detrás no le descubre nadie que no vea a
 *   través del humo si se oculta, y sus mejoras de Sigilo se le suman a la tirada.
 * - «Cualquier chispa que la toque la detona»: un Katon o una explosión (sello explosivo) que pase por
 *   ella, sea de quien sea, aunque no le dé a nadie; o el chasquido de dientes del Sarutobi que tenga
 *   Katon. Explota en toda su zona contra todos los que estén dentro, con su Daño y su Quemadura.
 * - «Cuenta como sigilosa»: cada uno tira Sigilo contra el del Sarutobi, como con una trampa; quien
 *   no la ve venir tiene la diferencia menos de Esquiva contra ella.
 *
 * Decisiones de Claude: «frente a sí» es que la nube empieza como mucho donde está él (si se pide más
 * lejos, se queda en ese borde); el chasquido gasta 1 acción, como detonar un sello, y puede hacerse
 * desde el mismo turno; la chispa de un Raiton no la enciende. Si es un tiro que no da a nadie, estalla
 * al empezar el turno siguiente. Sin escenario no hay dónde ponerla: humo en todo el campo, como antes.
 */
import { gastarAccion } from "./acciones.js";
import { estaInconsciente, radioDeArea } from "./ataque.js";
import { pasaPorZona } from "./babas.js";
import type { Combate, Nube, Participante, TecnicaLanzada } from "./base.js";
import { marcarSorpresa, tiradaSigilo } from "./comparativas.js";
import { estallar } from "./herramientas.js";
import { ajustarEscena } from "./medidores.js";
import { distanciaEntre, type Punto } from "./posiciones.js";
import { buscarParticipante, delBandoPJ, normal, reduccionDeteccion, valorDe } from "./preparar.js";
import { elementoLanzada } from "./resistencias.js";
import { DOJUTSU_VEN, enNube, ponerNube, reduccionVision } from "./tecnicas.js";
import { respectoALinea } from "./trayectoria.js";

export const CENIZA = "SARU002R";
const TURNOS_CENIZA = 2;
const SIGILO = /^de sigilo$/;
const redondo = (n: number) => Math.round(n * 10) / 10 + 0;

type Ceniza = Nube & Required<Pick<Nube, "centro" | "radio" | "carga">>;
const cenizas = (c: Combate) => (c.nubes ?? []).filter((n): n is Ceniza => !!n.carga && !!n.centro);

/** El centro, sin que la nube deje de empezar donde está él. */
function delanteDe(p: Participante, hacia: Punto, radio: number): Punto {
  const d = distanciaEntre(p.pos!, hacia);
  const max = radio + 0.5; // medio metro de margen: él queda fuera, justo detrás
  if (d <= max) return { x: hacia.x, y: hacia.y };
  return { x: redondo(p.pos!.x + ((hacia.x - p.pos!.x) * max) / d), y: redondo(p.pos!.y + ((hacia.y - p.pos!.y) * max) / d) };
}

/** Al lanzarla: la nube, hacia el rival más cercano (con `centro`, hacia donde diga). Su Daño y sus efectos esperan dentro. */
export function crearCeniza(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  const radio = radioDeArea(t);
  if (!c || t.id !== CENIZA || !p.pos || radio <= 0) return [];
  const rival = c.participantes
    .filter((q) => q.pos && !q.escapado && !estaInconsciente(q) && delBandoPJ(c, q) !== delBandoPJ(c, p))
    .sort((a, b) => distanciaEntre(a.pos!, p.pos!) - distanciaEntre(b.pos!, p.pos!))[0];
  const centro = rival ? delanteDe(p, rival.pos!, radio) : { x: p.pos.x, y: redondo(p.pos.y + radio + 0.5) };
  const carga = { nivel: t.nivel, efectos: t.efectos.filter((e) => !SIGILO.test(normal(e.tipo).trim())).map((e) => ({ ...e })), sigilo: valorDe(t.efectos, SIGILO) };
  t.efectos = t.efectos.filter((e) => /^de (radio|sigilo)$/.test(normal(e.tipo).trim()));
  // Una sola a la vez: la nueva sustituye a la suya anterior.
  c.nubes = (c.nubes ?? []).filter((n) => !(n.carga && n.de === p.nombre));
  const avisos = ponerNube(c, p, { tipo: "humo", tecnica: t.nombre, origen: t.id, turnos: TURNOS_CENIZA, nivel: t.nivel, centro, radio, carga });
  return [
    ...avisos,
    `La ceniza no hace daño al lanzarla. Tapa a quien esté dentro o detrás. Un Katon o una explosión que la toque la detona${p.conKaton ? `, o ${p.nombre} con un chasquido de dientes (herramienta «chasquido», 1 acción)` : ""}`,
  ];
}

/** `centro` en usar_tecnica: hacia dónde la pone. Null si no es la ceniza. */
export function moverCeniza(c: Combate, p: Participante, t: TecnicaLanzada, punto: Punto): { resumen: string } | null {
  const n = t.id === CENIZA && p.pos ? cenizas(c).find((x) => x.de === p.nombre) : undefined;
  if (!n) return null;
  n.centro = delanteDe(p, punto, n.radio);
  for (const q of c.participantes) ajustarEscena(c, q);
  const dentro = c.participantes.filter((q) => q.pos && !q.escapado && enNube(n, q)).map((q) => q.nombre);
  const corta = distanciaEntre(n.centro, punto) > 0.1 ? " (sale delante de él: no llega más lejos)" : "";
  return { resumen: `${t.nombre} queda en (${n.centro.x}, ${n.centro.y})${corta}, ${n.radio} m de Radio: dentro ${dentro.length ? dentro.join(", ") : "nadie"}.` };
}

const veHumo = (p: Participante) => !!p.veEn?.includes("humo") || p.mantenidas.some((m) => DOJUTSU_VEN[m.id.replace(/:.*$/, "")]?.includes("humo"));

/** La ceniza que hay entre los dos (o con uno de ellos dentro), si quien busca no ve a través. */
function cenizaEntre(c: Combate, busca: Participante, oculto: Participante): Ceniza | undefined {
  if (!busca.pos || !oculto.pos || veHumo(busca)) return undefined;
  const d = distanciaEntre(busca.pos, oculto.pos);
  return cenizas(c).find((n) => {
    if (enNube(n, busca) || enNube(n, oculto)) return true;
    const { delante, aparte } = respectoALinea(busca.pos!, oculto.pos!, n.centro);
    return delante > 0 && delante < d && aparte <= n.radio;
  });
}
/** Por qué la ceniza no le deja ver a quien se oculta, y lo que suma a su Sigilo; o null. */
export function tapadoPorCeniza(c: Combate, busca: Participante, oculto: Participante): { motivo: string; sigilo: number } | null {
  const n = cenizaEntre(c, busca, oculto);
  return n ? { motivo: `La ceniza de ${n.de} tapa a ${oculto.nombre}: ${busca.nombre} no le ve.`, sigilo: n.carga.sigilo } : null;
}

/** Explota toda la nube: queda pendiente contra cada uno de los que están dentro. */
function detonar(c: Combate, n: Ceniza, respuesta?: string): string {
  c.nubes = (c.nubes ?? []).filter((x) => x !== n);
  for (const q of c.participantes) ajustarEscena(c, q);
  const de = buscarParticipante(c, n.de);
  if (!de) return "";
  const resumen = estallar(c, de, n.centro, { id: CENIZA, naturaleza: "Katon", nombre: `Explosión de ${n.tecnica}`, nivel: n.carga.nivel, efectos: n.carga.efectos }, respuesta);
  const x = c.pendientes?.at(-1);
  const noLaVen: string[] = [];
  for (const nombre of x?.atacante === de.nombre && x.tecnica.id === CENIZA ? (x.alcanza ?? []) : []) {
    const v = buscarParticipante(c, nombre)!;
    const r = tiradaSigilo(de.cuerpoActual.sigilo + n.carga.sigilo, reduccionDeteccion(v, c.turno), undefined, Math.max(0, v.cuerpoActual.sigilo - reduccionVision(v)));
    if (r.detectada) continue;
    const margen = Math.max(1, r.oculto - r.busca);
    marcarSorpresa(c, de.nombre, v.nombre, margen);
    noLaVen.push(`${v.nombre} no la ve venir: −${margen} a su Esquiva.`);
  }
  return [resumen, ...noLaVen].join(" ");
}

/** El chasquido de dientes del Sarutobi con Katon. */
export const puedeChasquear = (c: Combate, p: Participante): boolean => !!p.conKaton && !estaInconsciente(p) && cenizas(c).some((n) => n.de === p.nombre);
export function chasquido(c: Combate, p: Participante, respuesta?: string): { motivo: string } | { resumen: string } {
  const n = cenizas(c).find((x) => x.de === p.nombre);
  if (!n) return { motivo: `${p.nombre} no tiene ninguna nube de ceniza en el campo.` };
  if (!p.conKaton) return { motivo: `${p.nombre} no tiene el elemento Katon: necesita otra chispa que toque la ceniza (un Katon de otro o un sello explosivo).` };
  if (estaInconsciente(p)) return { motivo: `${p.nombre} está inconsciente.` };
  const no = gastarAccion(p);
  if (no) return { motivo: no };
  return { resumen: `${p.nombre} chasquea los dientes y enciende la ceniza. ${detonar(c, n, respuesta)}` };
}

/** Enciende: un Katon o algo que explota. */
const esChispa = (t: TecnicaLanzada) => !!t.explosivo || elementoLanzada(t).includes("katon");

/** Tras resolver un ataque: si él o la técnica con la que lo chocan es una chispa y pasa por la ceniza, explota. */
export function encenderCenizas(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada | null | undefined, choque: boolean, alcanza: boolean, respuesta?: string): string | null {
  if (!cenizas(c).length) return null;
  const suya = choque ? (o.reaccion ?? o.ultima) : null;
  const toca = (n: Ceniza) => {
    const zona = { x: n.centro.x, y: n.centro.y, radio: n.radio };
    return (!!t && esChispa(t) && pasaPorZona(c, zona, a, o, t, alcanza)) || (!!suya && esChispa(suya) && pasaPorZona(c, zona, o, a, suya, true));
  };
  return cenizas(c).filter(toca).map((n) => `La ceniza se enciende. ${detonar(c, n, respuesta)}`).join(" ") || null;
}

/** Algo que explota en un punto y alcanza la ceniza, aunque no pille a nadie. */
export function explosionEnCeniza(c: Combate, punto: Punto, radio: number, respuesta?: string): string {
  return cenizas(c)
    .filter((n) => distanciaEntre(n.centro, punto) <= radio + n.radio + 0.05)
    .map((n) => ` La ceniza de ${n.de} se enciende. ${detonar(c, n, respuesta)}`)
    .join("");
}

/** Al cerrar el turno: las que ha tocado un Katon que no iba contra nadie. Salen del campo y estallan al empezar el siguiente. */
export function cenizasPrendidas(c: Combate): Ceniza[] {
  const van = cenizas(c).filter((n) =>
    (c.pendientes ?? []).some((x) => {
      const a = buscarParticipante(c, x.atacante);
      return !!a && !x.resueltoContra.length && esChispa(x.tecnica) && pasaPorZona(c, { x: n.centro.x, y: n.centro.y, radio: n.radio }, a, undefined, x.tecnica, false);
    }),
  );
  if (van.length) c.nubes = (c.nubes ?? []).filter((n) => !van.includes(n as Ceniza));
  return van;
}
export const estallarPrendidas = (c: Combate, van: Ceniza[], respuesta?: string): string[] => van.map((n) => `El fuego alcanza la ceniza de ${n.de}. ${detonar(c, n, respuesta)}`);
