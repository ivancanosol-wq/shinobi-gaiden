/**
 * Combate: por dónde pasa lo que se lanza en línea recta (Ivan, 22-12-2026).
 *
 * - Siempre se apunta a un punto, nunca a una persona, «porque aún se puede mover»: al declararse
 *   queda fijado desde dónde sale y hacia dónde va, y sigue recto hasta su Rango.
 * - Un proyectil es un ataque contra cualquiera que esté en su línea o que la cruce al moverse,
 *   del bando que sea: cada uno reacciona, del más cercano al más lejano. Alcanza a quien esté a
 *   menos de 1 metro de la línea (DEFE001R: se esquiva moviéndose al menos 1 metro fuera de ella).
 *   Se para en el primero al que da, que lo bloquea o que lo choca; si lo esquivan, sigue
 *   (decisión de Claude).
 * - Quien atraviesa un área en línea recta que aún no se ha resuelto recibe su daño, aunque
 *   acabe fuera de ella.
 */
import { estaInconsciente, metrosDelante, objetivoDe, RADIO_DE_AREA, vaEnRecta } from "./ataque.js";
import type { Combate, Participante, Pendiente, TecnicaLanzada } from "./base.js";
import { distanciaEntre, obstaculoEntre, rangoDe } from "./posiciones.js";
import { buscarParticipante, valorDe } from "./preparar.js";
import type { Punto } from "./ruta.js";

/** Menos de 1 metro, con margen para los redondeos del mapa. */
export const MARGEN_PROYECTIL = 0.95;

/** Metros hacia delante y hacia un lado de un punto respecto a una línea que pasa por otros dos. */
export function respectoALinea(desde: Punto, hacia: Punto, p: Punto): { delante: number; aparte: number } {
  const v = [hacia.x - desde.x, hacia.y - desde.y, (hacia.z ?? 0) - (desde.z ?? 0)] as const;
  const w = [p.x - desde.x, p.y - desde.y, (p.z ?? 0) - (desde.z ?? 0)] as const;
  const l = Math.hypot(...v);
  if (l < 0.1) return { delante: 0, aparte: Math.hypot(...w) };
  const delante = (v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / l;
  return { delante, aparte: Math.sqrt(Math.max(0, w[0] ** 2 + w[1] ** 2 + w[2] ** 2 - delante ** 2)) };
}
/** Un proyectil hacia ese punto pasa a menos de 1 metro de `p`. La usa también la app. */
export function enLinea(desde: Punto, hacia: Punto, p: Punto, largo = Infinity): boolean {
  const { delante, aparte } = respectoALinea(desde, hacia, p);
  return delante > 0.1 && delante <= largo + 0.05 && aparte < MARGEN_PROYECTIL;
}

/**
 * Manda varios, cada uno a donde quiera (Hōenka: «[X] de Proyectiles»): solo van todos en la misma
 * línea si se dice el punto, y no se paran en el primero al que dan.
 */
export const variosProyectiles = (t: TecnicaLanzada): boolean => (t.golpes ?? 1) > 1 || cuantosProyectiles(t) > 1;
export const cuantosProyectiles = (t: TecnicaLanzada): number => valorDe(t.efectos, /^de proyectiles$/);

/** Fija hacia dónde va lo que acaba de lanzar en recta: un punto, no una persona. */
export function apuntar(p: Participante, t: TecnicaLanzada, hacia: Punto): void {
  if (p.pos && distanciaEntre(p.pos, hacia) >= 0.1) t.tiro = { desde: { ...p.pos }, hacia: { ...hacia } };
}
/** Al declararse sin decir a qué punto: donde está ahora su único rival posible. */
export function apuntarAlDeclarar(c: Combate, p: Participante, t: TecnicaLanzada): void {
  const o = p.pos && ((vaEnRecta(t) && !variosProyectiles(t) && !t.tiro) || (t.forma && !t.centro)) ? objetivoDe(c, p, []) : null;
  if (!o?.pos) return;
  if (t.forma) t.centro = { ...o.pos };
  else apuntar(p, t, o.pos);
}

const largoDe = (t: TecnicaLanzada) => rangoDe(t) || Infinity;

/** Está en la línea del proyectil (o la ha cruzado), sin nada en medio que lo tape. */
export function enTrayectoria(c: Combate, x: Pick<Pendiente, "tecnica" | "cruzan">, o: Participante): boolean {
  if (x.cruzan?.includes(o.nombre)) return true;
  const tiro = x.tecnica.tiro;
  return !!tiro && !!o.pos && enLinea(tiro.desde, tiro.hacia, o.pos, largoDe(x.tecnica)) && !obstaculoEntre(c, tiro.desde, o.pos);
}

/** Los que tienen un proyectil encima y aún no han reaccionado, del más cercano al más lejano. */
export function enSuCamino(c: Combate, x: Pendiente): Participante[] {
  const tiro = x.tecnica.tiro;
  if (!tiro || x.tecnica.parado) return [];
  const delante = (p: Participante) => respectoALinea(tiro.desde, tiro.hacia, p.pos!).delante;
  return c.participantes
    .filter((p) => p.pos && p.nombre !== x.atacante && !p.escapado && !estaInconsciente(p) && !x.resueltoContra.includes(p.nombre) && enTrayectoria(c, x, p))
    .sort((a, b) => delante(a) - delante(b));
}

/** Resolver un proyectil contra alguien: por qué no toca (motivo), que no le da (falla) o null. */
export function motivoTrayectoria(c: Combate, x: Pendiente, o: Participante): { motivo: string } | { falla: string } | null {
  const t = x.tecnica;
  if (!t.tiro || !o.pos || x.resueltoContra.includes(o.nombre)) return null;
  if (t.parado) return { motivo: `${t.nombre} ya se ha parado en ${t.parado}: no llega a ${o.nombre}.` };
  const camino = enSuCamino(c, x);
  const primero = camino[0];
  // En la línea pero lejos o tapado: lo cuenta noLlega.
  if (!camino.includes(o) && enLinea(t.tiro.desde, t.tiro.hacia, o.pos)) return null;
  if (primero && primero !== o) {
    const que = camino.includes(o) ? "antes pasa por" : `${o.nombre} no está en su trayectoria; en ella está`;
    return { motivo: `${t.nombre} va en línea recta: ${que} ${primero.nombre}. Resuélvelo primero contra ${primero.nombre}, con su reacción.` };
  }
  if (primero) return null;
  return { falla: `${t.nombre} va hacia (${t.tiro.hacia.x}, ${t.tiro.hacia.y}) y no pasa por donde está ${o.nombre}: no le da.` };
}

/** Hasta dónde llega dibujado: su Rango, o el más lejano que haya delante, o lo que lo tape. */
export function finDeTiro(c: Combate, t: TecnicaLanzada): Punto {
  const { desde, hacia } = t.tiro!;
  const l = distanciaEntre(desde, hacia);
  const lejos = Math.max(l, ...c.participantes.map((p) => (p.pos ? respectoALinea(desde, hacia, p.pos).delante : 0)));
  const largo = rangoDe(t) || lejos;
  const en = (d: number): Punto => ({ x: desde.x + ((hacia.x - desde.x) * d) / l, y: desde.y + ((hacia.y - desde.y) * d) / l, z: Math.max(0, (desde.z ?? 0) + (((hacia.z ?? 0) - (desde.z ?? 0)) * d) / l) });
  let d = largo;
  for (let k = 0.5; k < largo; k += 0.5) {
    if (!obstaculoEntre(c, desde, en(k))) continue;
    d = k;
    break;
  }
  const r = (n: number) => Math.round(n * 10) / 10 + 0;
  const f = en(d);
  return { x: r(f.x), y: r(f.y) };
}

/** Un punto está en la franja de un área en línea recta. */
function enFranja(a: Participante, t: TecnicaLanzada, p: Punto): boolean {
  if (!t.forma?.linea || !t.centro || !a.pos) return false;
  const { delante, aparte } = respectoALinea(a.pos, t.centro, p);
  const largo = rangoDe(t) || valorDe(t.efectos, RADIO_DE_AREA) || Infinity;
  // Aian Tēru barre también hacia atrás.
  return (delante > 0 || !!t.forma.atras) && aparte <= t.forma.linea / 2 + 0.05 && Math.abs(metrosDelante(a.pos, p, t.centro)) <= largo + 0.05;
}

/**
 * Al moverse: lo que cruza por el camino. Queda apuntado en el ataque, que hay que resolver
 * también contra él. Quien ya estaba en la línea y se aparta, no la cruza.
 */
export function cruzar(c: Combate, p: Participante, ruta: Punto[]): string[] {
  const camino: Punto[] = [];
  for (let i = 1; i < ruta.length; i++) {
    const [a, b] = [ruta[i - 1]!, ruta[i]!];
    const n = Math.max(1, Math.ceil(distanciaEntre(a, b) / 0.25));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) camino.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n, z: (a.z ?? 0) + (((b.z ?? 0) - (a.z ?? 0)) * k) / n });
  }
  const frases: string[] = [];
  for (const x of c.pendientes ?? []) {
    const a = buscarParticipante(c, x.atacante);
    const t = x.tecnica;
    if (!a || a === p || x.resueltoContra.length || x.cruzan?.includes(p.nombre)) continue;
    const pasa = (q: Punto) => (t.tiro ? enLinea(t.tiro.desde, t.tiro.hacia, q, largoDe(t)) && !obstaculoEntre(c, t.tiro.desde, q) : enFranja(a, t, q));
    if (!camino.length || pasa(camino[0]!) || !camino.some(pasa)) continue;
    x.cruzan = [...(x.cruzan ?? []), p.nombre];
    frases.push(
      t.tiro
        ? `Cruza la trayectoria de ${t.nombre} (${t.id}) de ${a.nombre}: es un ataque contra ${p.nombre} y tiene que reaccionar.`
        : `Atraviesa la zona de ${t.nombre} (${t.id}) de ${a.nombre}: recibe su daño (resolver_ataque contra ${p.nombre}; no puede esquivarlo).`,
    );
  }
  return frases;
}

/** Contra quién falta resolverlo todavía, aunque ya se haya resuelto contra otro. */
export function faltanEnCamino(c: Combate, x: Pendiente): string[] {
  const cruzan = (x.cruzan ?? []).filter((n) => !x.resueltoContra.includes(n) && !x.tecnica.parado);
  return [...new Set([...(x.resueltoContra.length ? enSuCamino(c, x).map((p) => p.nombre) : []), ...cruzan])];
}

/** Para el narrador: hacia dónde va y a quién pilla. */
export function describirTrayectoria(c: Combate, x: Pendiente): string {
  const tiro = x.tecnica.tiro;
  if (!tiro) return x.cruzan?.length ? ` (lo atraviesan ${x.cruzan.join(", ")})` : "";
  const camino = enSuCamino(c, x).map((p) => p.nombre);
  return ` hacia (${tiro.hacia.x}, ${tiro.hacia.y}), en línea recta: ${camino.length ? `en su camino, por orden, ${camino.join(", ")}` : "ahora no pilla a nadie"}`;
}
