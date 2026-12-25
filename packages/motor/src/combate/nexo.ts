/**
 * Combate: el nexo de Būdo Ūsureddo (FUUM303E; Ivan, 24-12-2026). Si los hilos dan en el pecho, une los dos
 * corazones: toda la Vida que pierde uno la pierde también el otro mientras el Fūma lo mantenga. Se rompe a más de
 * 20 m, al dejar de mantenerlo o si uno de los dos cae.
 *
 * Decisiones de Claude: los hilos llegan a los mismos 20 m del nexo; cada pérdida pasa una sola vez y sin que la pare
 * ninguna defensa, porque no es un golpe; vale también el Daño por Turno; no hay efecto sobre las curaciones.
 */
import { estaInconsciente, perderVida } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { distanciaEntre } from "./posiciones.js";
import { buscarParticipante } from "./preparar.js";

const BUDO = "FUUM303E";
export const NEXO = "Corazones unidos";
const METROS = 20;

/** Tras un golpe que llega: queda unido a quien la lanza. */
export function unirCorazones(a: Participante, o: Participante, t: TecnicaLanzada, llega: boolean): string | null {
  if (t.id !== BUDO || !llega || a === o) return null;
  o.efectos = [...o.efectos.filter((e) => e.nombre !== NEXO), { nombre: NEXO, valor: 1, nivel: null, turnos: null, origen: BUDO, tecnica: t.nombre, lanzador: a.nombre }];
  delete a.dolorDeNexo;
  delete o.dolorDeNexo;
  return `Los hilos unen el corazón de ${a.nombre} con el de ${o.nombre}: la Vida que pierda uno la pierde también el otro, mientras lo mantenga y no se separen más de ${METROS} m.`;
}

/** Lo que ha perdido uno, hasta que pase al otro. */
export function apuntarNexo(p: Participante, perdida: number): void {
  if (perdida > 0 && (p.mantenidas.some((m) => m.id === BUDO) || p.efectos.some((e) => e.nombre === NEXO))) p.dolorDeNexo = (p.dolorDeNexo ?? 0) + perdida;
}

/** Tras cada ataque y al cerrar el turno: pasa el daño y rompe los nexos que ya no se sostienen. */
export function compartirNexos(c: Combate): string[] {
  const avisos: string[] = [];
  const unidos = c.participantes.flatMap((o) => o.efectos.filter((e) => e.nombre === NEXO).map((e) => ({ o, e, a: buscarParticipante(c, e.lanzador ?? "") })));
  const perdido = new Map(c.participantes.map((p) => [p, p.dolorDeNexo ?? 0]));
  for (const { o, e, a } of unidos) {
    const lejos = !!a?.pos && !!o.pos && distanciaEntre(a.pos, o.pos) > METROS + 0.05;
    const sigue = !!a && a.mantenidas.some((m) => m.id === BUDO) && !lejos;
    if (a && sigue)
      for (const [de, otro] of [[a, o], [o, a]] as const) {
        const n = perdido.get(de) ?? 0;
        if (!n || otro.vida <= 0) continue;
        perderVida(otro, n);
        avisos.push(`${otro.nombre} pierde también ${n} de Vida por ${e.tecnica} (le quedan ${otro.vida}).${otro.vida <= 0 ? ` Cae inconsciente.` : ""}`);
      }
    if (a && sigue && !estaInconsciente(a) && !estaInconsciente(o)) continue;
    o.efectos = o.efectos.filter((x) => x !== e);
    avisos.push(`El nexo entre ${e.lanzador} y ${o.nombre} se rompe${lejos ? `: están a más de ${METROS} m` : ""}.`);
  }
  for (const p of c.participantes) delete p.dolorDeNexo;
  return avisos;
}
