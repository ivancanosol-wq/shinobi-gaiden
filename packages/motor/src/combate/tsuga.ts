/**
 * Combate: el avance del Tsūga y el Gatsūga (INUZ003R; Ivan, 26-12-2026).
 *
 * - Avanza en línea recta «todo lo que corres en el turno»: la mitad de su Velocidad por cada segundo que le quede, y
 *   gasta el movimiento de todos ellos. Ese turno ya no se mueve ni esquiva.
 * - Golpea a todo el que pille en su línea, una vez a cada uno: no se para en el primero, como un proyectil.
 * - Mientras dura, solo jutsus del clan.
 * - Si su Ninken no rastrea al objetivo, el nivel baja [6-MDES] (mínimo 1), solo para que lo esquiven; con Sōretsu Gatsūga
 *   (INUZ303E), no.
 *
 * Decisiones de Claude: los golpes llegan en el segundo en que lo lanza y al pasar ese segundo está al final de la línea; se
 * para delante del primer obstáculo del escenario; ni él ni sus Ninken se golpean entre sí; en el Gatsūga, el Ninken acaba a su lado.
 */
import { estaInconsciente } from "./ataque.js";
import type { Combate, Participante, Pendiente, TecnicaLanzada } from "./base.js";
import { esNinken, llevarAlLado, TSUGA } from "./ninken.js";
import { movimientosLibres } from "./plan.js";
import { distanciaEntre, metrosPorSegundo, motivoNoSeMueve, mover } from "./posiciones.js";
import { buscarParticipante, modDe } from "./preparar.js";
import { quienLoRastrea } from "./rastro.js";
import { porSegundos, SEGUNDOS, segundoDe } from "./segundos.js";
import { finDeTiro } from "./trayectoria.js";

const SORETSU = "INUZ303E";
const redondo = (n: number) => Math.round(n * 10) / 10 + 0;

/** Los segundos que le quedan para avanzar si lo lanza en `s`: los de antes ya los ha andado o los tiene declarados. */
function segundosDeAvance(c: Combate, p: Participante, s: number): number {
  const antes = (c.movimientos ?? []).filter((m) => m.quien === p.nombre && m.segundo < s).length;
  return Math.max(0, Math.min(porSegundos(c) ? SEGUNDOS + 1 - s : SEGUNDOS, movimientosLibres(p) - antes));
}
/** Metros que avanzaría lanzándolo ahora. `mas`: la Velocidad que da la propia técnica. */
export const avanceDeTsuga = (c: Combate, p: Participante, mas = 0, s = (p.acciones ?? 0) + 1): number =>
  redondo(segundosDeAvance(c, p, s) * metrosPorSegundo({ ...p, cuerpoActual: { ...p.cuerpoActual, velocidad: p.cuerpoActual.velocidad + mas } }, c));

/** Por qué no puede avanzar, o null. */
export function motivoTsuga(c: Combate, p: Participante, id: string): string | null {
  if (id !== TSUGA || !p.pos) return null;
  return motivoNoSeMueve(p) ?? (segundosDeAvance(c, p, (p.acciones ?? 0) + 1) < 1 ? `A ${p.nombre} no le queda movimiento este turno, y el Tsūga avanza corriendo.` : null);
}

/** Al declararlo: cuánto avanza, y gasta ese movimiento. */
export function arrancarTsuga(c: Combate, p: Participante, t: TecnicaLanzada): void {
  if (t.id !== TSUGA || !p.pos) return;
  const s = segundoDe(c, p);
  const segundos = segundosDeAvance(c, p, s);
  t.taladro = { segundos };
  t.efectos.push({ valor: redondo(segundos * metrosPorSegundo(p, c)), tipo: "de Rango" });
  p.segundosMovidos = (p.segundosMovidos ?? 0) + segundos;
  c.movimientos = (c.movimientos ?? []).filter((m) => m.quien !== p.nombre || m.segundo < s);
  if (!c.movimientos.length) delete c.movimientos;
}

/** Ya ha golpeado: queda donde acaba su línea, con lo que se cruce por el camino (hilos, trampas, lava…). */
export function llegarConTsuga(c: Combate, x: Pendiente): string[] {
  const { taladro, tiro, nombre, conNinken } = x.tecnica;
  if (!taladro || taladro.llegado) return [];
  taladro.llegado = true;
  const p = buscarParticipante(c, x.atacante);
  if (!p?.pos || !tiro || p.escapado || estaInconsciente(p)) return [];
  const { desde } = tiro;
  const fin = finDeTiro(c, x.tecnica);
  const largo = distanciaEntre(desde, fin);
  // El movimiento ya está gastado: mover lo vuelve a contar.
  p.segundosMovidos = Math.max(0, (p.segundosMovidos ?? 0) - taladro.segundos);
  const antes = p.segundosMovidos;
  let frase = "";
  // Un poco antes de lo que lo para, y un Ninken, sin pasarse de lo que puede separarse de su dueño.
  for (let m = largo - 0.3; m > 0.5 && !frase; m -= 1) {
    const punto = { x: redondo(desde.x + ((fin.x - desde.x) * m) / largo), y: redondo(desde.y + ((fin.y - desde.y) * m) / largo) };
    const r = mover(c, p.nombre, { punto, segundos: taladro.segundos });
    if ("resumen" in r) frase = `${nombre}: ${r.resumen}`;
    else if (motivoNoSeMueve(p)) frase = `${nombre} se corta: ${r.motivo}`;
  }
  p.segundosMovidos = antes + taladro.segundos;
  if (conNinken) llevarAlLado(c, p);
  return frase ? [frase] : [];
}

/** Lo gasta mientras lo mantiene: «no puede usar jutsus que no sean del clan». */
export const motivoGirando = (p: Participante, id: string): string | null =>
  p.mantenidas.some((m) => m.id === TSUGA) && !id.startsWith("INUZ") ? `${p.nombre} gira en pleno Tsūga: mientras lo mantenga solo puede usar jutsus del clan Inuzuka. Para otro, antes tiene que dejarlo.` : null;

/** «Si no, el nivel del jutsu se reduce según la Destreza (mínimo nivel 1), solo a efectos de que el oponente la esquive.» */
export function menosNivelDeTsuga(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada): number {
  if (t.id !== TSUGA || a.especialidades?.includes(SORETSU) || quienLoRastrea(c, a, o)) return 0;
  const dueño = (esNinken(a) && buscarParticipante(c, a.invocador!)) || a;
  return Math.max(0, Math.min(t.nivel - 1, 6 - modDe(dueño.atributos, "DES")));
}
