/**
 * El atrapado en el Kagemane solo imita al Nara (Ivan, 25-12-2026; NARA101B: «obligado a imitar los
 * movimientos del usuario»).
 *
 * - No hace nada por su cuenta: ni actúa, ni se mueve, ni se defiende. Solo puede gastar acciones en
 *   liberarse. Lo que hubiera declarado para los segundos siguientes se pierde.
 * - Copia el gesto del cuerpo, visto de frente: si el Nara avanza, avanza hacia él; si da un paso a su
 *   derecha, lo da a la suya. En el mapa es el desplazamiento contrario. Si algo le corta el paso (una
 *   pared, un árbol), se queda contra ello y el Nara sigue.
 * - Una esquiva también se copia: lo aparta de lo que le llegue en ese segundo, salvo que el terreno
 *   se lo impida. Por eso, en cada segundo, lo del Nara se resuelve lo último.
 * - Si el Nara arroja un arma o da un golpe y él puede hacer lo mismo (lleva un arma en la mano), lo
 *   hace a la vez, en la dirección contraria. Los jutsus, que piden Chakra y sellos, no los copia.
 *
 * Decisiones de Claude: copiar no gasta sus acciones ni su movimiento; recorre los mismos metros que el
 * Nara aunque sea más lento; no pasa a menos de 1 m de nadie; si no ve un agujero, cae en él; con el
 * Kawamawari, que esquiva sin moverse del sitio, el atrapado también se libra; lo copiado se puede
 * esquivar aunque se haya declarado antes, porque el Nara sabe lo que viene.
 */
import type { Aleatorio } from "../dados.js";
import { estaInconsciente, radioDeArea } from "./ataque.js";
import type { Combate, Participante, Pendiente, TecnicaLanzada } from "./base.js";
import { alMoverse } from "./gases.js";
import { resolverCaidas } from "./huecos.js";
import { ajustarEscena } from "./medidores.js";
import { distanciaEntre, distanciaPlana, empujar } from "./posiciones.js";
import { buscarParticipante, normal } from "./preparar.js";
import type { Punto } from "./ruta.js";
import { cruzarHilos, pisarTrampas } from "./trampas.js";
import { apuntar, cruzar } from "./trayectoria.js";
import { bajoTierra, enVuelo } from "./vuelo.js";

/** Kagemane No Jutsu y Kuro Kagemane («funciona como un Kagemane No Jutsu normal»). */
const SOMBRAS = ["NARA101B", "NARA201E"];
const HUECO = 1;

/** El nombre del Nara al que imita, o null. */
export const imitaA = (p: Participante): string | null =>
  p.efectos.find((e) => e.nombre === "Control físico" && SOMBRAS.includes(e.origen ?? ""))?.lanzador ?? null;

export function motivoImita(p: Participante): string | null {
  const nara = p.imitando === undefined ? imitaA(p) : null;
  return nara
    ? `${p.nombre} está atrapado en la sombra de ${nara}: solo imita sus movimientos, no hace nada por su cuenta. Puede intentar liberarse (resistir_control, control_fisico, liberandose). Si ${nara} arroja un arma o golpea y ${p.nombre} puede hacer lo mismo, lánzaselo con la misma técnica: sale en el mismo segundo y no gasta acción.`
    : null;
}

const imitadores = (c: Combate, nara: Participante): Participante[] => c.participantes.filter((p) => p !== nara && !p.escapado && imitaA(p) === nara.nombre);
export const tieneImitadores = (c: Combate, nombre: string): boolean => c.participantes.some((p) => !p.escapado && imitaA(p) === nombre);

// ---- Pasos ----

/** Tras moverse el Nara, a pie o esquivando: los suyos dan los mismos pasos, vistos de frente. */
export function imitarPasos(c: Combate, nara: Participante, desde: Punto, rng?: Aleatorio): string[] {
  if (!nara.pos) return [];
  const [dx, dy] = [desde.x - nara.pos.x, desde.y - nara.pos.y];
  const metros = Math.hypot(dx, dy);
  if (metros < 0.05) return [];
  return imitadores(c, nara).flatMap((p) => {
    if (!p.pos || p.cayendo) return [];
    const antes = { ...p.pos };
    const u = { x: dx / metros, y: dy / metros };
    const libre = hastaAlguien(c, p, antes, u, metros);
    // El camino, los huecos, la lava y lo que lo para, como un Empuje sin golpe.
    const r = libre > 0.05 ? empujar(c, { ...p, pos: { x: antes.x - u.x, y: antes.y - u.y } }, p, libre) : null;
    const hecho = distanciaPlana(antes, p.pos);
    const tope = r?.contra ? "algo le corta el paso" : libre < metros - 0.05 ? "hay alguien en medio" : "";
    const frase = `${p.nombre} imita a ${nara.nombre}${hecho < 0.05 ? ", pero no puede dar el paso" : ` y va a (${p.pos.x}, ${p.pos.y})`}${tope ? `: ${tope}${hecho < 0.05 ? "" : ` a los ${Math.round(hecho * 10) / 10} m`}` : ""}.${p.cayendo ? ` Y ${r!.frase.split(" y ").slice(1).join(" y ")}.` : ""}`;
    if (hecho < 0.05) return [frase];
    p.metrosMovidos = Math.round(((p.metrosMovidos ?? 0) + hecho) * 10) / 10;
    alMoverse(c);
    ajustarEscena(c, p);
    const camino = [antes, { ...p.pos }];
    const caidas = resolverCaidas(c);
    const saltos = enVuelo(p) || bajoTierra(p) ? [] : [...cruzarHilos(c, p, camino, rng), ...pisarTrampas(c, p, antes, rng)];
    return [frase, ...caidas, ...saltos.map((s) => s.resumen), ...cruzar(c, p, camino)];
  });
}

/** Cuántos metros da antes de quedarse a 1 m de alguien. */
function hastaAlguien(c: Combate, p: Participante, desde: Punto, u: { x: number; y: number }, metros: number): number {
  const otros = c.participantes.filter((q) => q !== p && q.pos && !q.escapado && !estaInconsciente(q) && !enVuelo(q) && !bajoTierra(q));
  for (let s = 0.1; s <= metros + 0.001; s += 0.1) {
    const ahi = { x: desde.x + u.x * s, y: desde.y + u.y * s };
    if (otros.some((q) => distanciaPlana(ahi, q.pos!) < Math.min(HUECO, distanciaPlana(desde, q.pos!)) - 0.01)) return Math.max(0, Math.round((s - 0.1) * 10) / 10);
  }
  return metros;
}

// ---- Esquivas ----

const deEsteSegundo = (c: Combate): Pendiente[] => (c.pendientes ?? []).filter((x) => !x.pasado && (x.segundo ?? 1) === (c.segundo ?? 1));

/** El Nara se aparta de un ataque: a quien lo ha podido copiar ya no le pilla donde estaba. */
export function esquivarConLosSuyos<T>(c: Combate, nara: Participante, apartarse: () => T): T {
  const antes = imitadores(c, nara).map((p) => ({ p, pos: p.pos && { ...p.pos } }));
  const r = apartarse();
  for (const { p, pos } of antes) {
    if (!pos || !p.pos || distanciaEntre(pos, p.pos) < 0.95) continue;
    for (const x of deEsteSegundo(c)) if (x.estaban) delete x.estaban[p.nombre];
  }
  return r;
}

/** Kawamawari: esquiva sin moverse del sitio, y los suyos también. */
export function esquivarEnElSitioConLosSuyos(c: Combate, nara: Participante): string {
  return imitadores(c, nara)
    .flatMap((p) => {
      const suyos = deEsteSegundo(c).filter((x) => x.atacante !== p.nombre && !x.resueltoContra.includes(p.nombre) && !radioDeArea(x.tecnica) && !x.tecnica.forma);
      for (const x of suyos) x.libra = [...(x.libra ?? []), p.nombre];
      return suyos.length ? [`${p.nombre} copia el giro: lo que le llega en este segundo tampoco le da.`] : [];
    })
    .join(" ");
}

// ---- Gestos: arrojar un arma o golpear ----

const esGesto = (t: TecnicaLanzada): boolean => /taijutsu|bukijutsu/.test(normal(t.naturaleza ?? ""));
const sinCopiar = (c: Combate, p: Participante, x: Pendiente): boolean => !(c.pendientes ?? []).some((y) => y.atacante === p.nombre && y.imita === x.id);

/** El gesto del Nara que `p` puede copiar con esa técnica; con `segundo`, solo el de ese segundo. */
export function gestoQueImita(c: Combate, p: Participante, id: string, segundo?: number): Pendiente | null {
  const nara = imitaA(p);
  return (nara && (c.pendientes ?? []).find((x) => x.atacante === nara && x.tecnica.id === id && !x.pasado && !x.sola && esGesto(x.tecnica) && (!segundo || (x.segundo ?? 1) === segundo) && sinCopiar(c, p, x))) || null;
}

/** Lo que ya tenía declarado en el mismo segundo que ese gesto sale como copia. */
export function pasaACopia(c: Combate, p: Participante, x: Pendiente): boolean {
  const gesto = x.imita === undefined ? gestoQueImita(c, p, x.tecnica.id, x.segundo ?? 1) : null;
  if (gesto) x.imita = gesto.id;
  return x.imita !== undefined;
}

/** Lo que arroja el que imita sale hacia el lado contrario que lo del Nara. */
export function apuntarCopias(c: Combate): void {
  for (const x of c.pendientes ?? []) {
    if (x.imita === undefined || x.pasado || x.resueltoContra.length || !x.tecnica.tiro) continue;
    const p = buscarParticipante(c, x.atacante);
    const tiro = c.pendientes!.find((y) => y.id === x.imita)?.tecnica.tiro;
    if (!p?.pos || !tiro) continue;
    apuntar(p, x.tecnica, { x: p.pos.x - (tiro.hacia.x - tiro.desde.x), y: p.pos.y - (tiro.hacia.y - tiro.desde.y) }, tiro.aPersona);
  }
}

/** Lo que falta por copiar, para que el narrador lo lance. */
export function avisoDeCopia(c: Combate, nara: Participante): string {
  const gestos = (c.pendientes ?? []).filter((x) => x.atacante === nara.nombre && !x.pasado && !x.sola && !x.resueltoContra.length && esGesto(x.tecnica));
  return imitadores(c, nara)
    .flatMap((p) => gestos.filter((x) => sinCopiar(c, p, x)).map((x) => `${p.nombre} imita a ${nara.nombre}: si ${x.tecnica.arrojadas?.length ? "lleva en la mano un arma que arrojar" : "puede hacer lo mismo"}, lánzaselo con ${x.tecnica.nombre} (${x.tecnica.id}) antes de resolver el de ${nara.nombre}; sale en el mismo segundo y no le gasta acción.`))
    .join(" ");
}
