/**
 * Combate: esferas de agua (Ivan, 23-12-2026: «sí, añádelo»). Los números salen de su texto.
 *
 * - Suiatsu No Ori (HOSH302E, Hoshigaki): una esfera que va con quien la lanza mientras la mantenga,
 *   con el Rango del Bakusui Shōha ([MCCKx5] y sus mejoras). No tapa ni frena a nadie: lo de dentro
 *   es agua (también para el Raiton) y cuenta como sumergido.
 * - Suirō (SUIT301E, Suiton): la cárcel de agua. Solo sobre una fuente de agua y al alcance de la mano.
 *   Es un control físico: encierra, cambia el Empuje por Presión en Parálisis y ahoga (1 de Infección
 *   por turno; al llegar a su Salud, pierde la conciencia). Se rompe si quien la mantiene cae, la deja
 *   o se separa.
 *
 * Decisiones de Claude: el Rango de la esfera es su Radio; vale la fuente de agua de cualquiera de los
 * dos; de la cárcel se sale como de todo control físico (13.8: Fuerza contra Inteligencia, +10 por
 * turno) o rompiéndola desde fuera con lo que aguanta el Mizu Dōmu, [CCK/2] y sus mejoras de
 * Resistencia (y el Suichū Teikō); si no atrapa a nadie, se deshace al cerrar el turno.
 */
import { soltarIlusiones } from "./ilusiones.js";
import { ajustarNinken } from "./ninken.js";
import { AGARRES, comoSeSuelta, presaDe } from "./agarres.js";
import { aplicarEfecto, estaInconsciente, liberar } from "./ataque.js";
import type { Combate, EfectoActivo, Participante, TecnicaLanzada } from "./base.js";
import { ajustarEscena, resistenciaDe } from "./medidores.js";
import { ALCANCE_CUERPO, distanciaEntre, enAgua, rangoDe, type ElementoMapa, type Punto } from "./posiciones.js";
import { buscarParticipante, delBandoPJ, normal } from "./preparar.js";
import { soltarPrisiones } from "./satetsu.js";
import { desactivarMantenida, formulaDe } from "./tecnicas.js";

export const ESFERA = "HOSH302E";
export const SUIRO = "SUIT301E";
const TEIKO = "SUIT302E";
/** Al salir de la cárcel medio ahogado: un turno sin atacar. */
export const SIN_ALIENTO = "Sin aliento";
/** Metros de la burbuja del Suirō alrededor de su presa, para dibujarla. */
const RADIO_CARCEL = 1;

const aMano = (a: Participante, o: Participante) => !a.pos || !o.pos || distanciaEntre(a.pos, o.pos) <= ALCANCE_CUERPO + 0.05;

// ---- Suiatsu No Ori ----

/** Las esferas en pie, como agua del mapa alrededor de quien las lleva. */
export const esferasDeAgua = (c: Combate): (ElementoMapa & { de: string })[] =>
  c.participantes.flatMap((p) => (p.esfera && p.pos && !p.escapado && !estaInconsciente(p) ? [{ nombre: `Esfera de agua de ${p.nombre}`, tipo: "agua" as const, aspecto: "agua" as const, x: p.pos.x, y: p.pos.y, radio: p.esfera, de: p.nombre }] : []));

/** La esfera en la que está ese punto, contando la altura. */
export const esferaEn = (c: Combate, p: Punto | undefined) =>
  p && esferasDeAgua(c).find((e) => distanciaEntre(p, buscarParticipante(c, e.de)!.pos!) <= e.radio! + 0.05);

export function crearEsfera(c: Combate | undefined, p: Participante, t: TecnicaLanzada, mantiene: boolean): string[] {
  if (t.id !== ESFERA || !mantiene) return [];
  p.esfera = rangoDe(t);
  if (!c) return [];
  const avisos = c.participantes.flatMap((q) => ajustarEscena(c, q));
  const dentro = c.participantes.filter((q) => q !== p && q.pos && !q.escapado && esferaEn(c, q.pos)).map((q) => q.nombre);
  return [`${t.nombre}: esfera de agua de ${p.esfera} m de radio que se mueve con ${p.nombre} mientras la mantenga. Quien está dentro cuenta como sumergido: ${[p.nombre, ...dentro].join(", ")}`, ...avisos];
}

// ---- Suirō ----

export function motivoSuiro(c: Combate, p: Participante, id: string): string | null {
  if (id !== SUIRO || !c.mapa || !p.pos) return null;
  const cerca = c.participantes.filter((q) => q === p || (q.pos && !q.escapado && delBandoPJ(c, q) !== delBandoPJ(c, p) && aMano(p, q)));
  return cerca.some((q) => enAgua(c, q.pos)) ? null : `Suirō solo se hace sobre una fuente de agua, y ni ${p.nombre} ni un rival a ${ALCANCE_CUERPO} m están en ella.`;
}

/** La cárcel que lo encierra. */
export const carcelDe = (p: Participante): EfectoActivo | undefined => {
  const e = presaDe(p);
  return e?.origen === SUIRO ? e : undefined;
};

/** Ha perdido la comparativa: queda dentro de la burbuja. */
export function encerrarEnAgua(a: Participante, o: Participante, t: TecnicaLanzada): string {
  if (presaDe(o)) liberar(o);
  const vida = formulaDe(a, AGARRES[SUIRO]!.resistencia!) + resistenciaDe(t) + (a.especialidades?.includes(TEIKO) ? formulaDe(a, "MCCKx10") : 0);
  const e: EfectoActivo = { nombre: "Inmovilización", valor: 0, nivel: null, turnos: null, origen: SUIRO, tecnica: t.nombre, lanzador: a.nombre, compara: AGARRES[SUIRO]!.atacante, vida };
  o.efectos.push(e);
  // Todo Suiton empuja [MCCKx1] por Presión si no trae otro Empuje (normas 12).
  const presion = t.efectos.reduce((s, x) => s + (/^de empuje( por presion)?$/.test(normal(x.tipo).trim()) ? (x.valor ?? 0) : 0), 0) || formulaDe(a, "MCCKx1");
  if (presion > 0) aplicarEfecto(o, { nombre: "Parálisis", valor: presion, nivel: null, turnos: null, origen: SUIRO, tecnica: t.nombre, mientras: "Inmovilización" });
  return `${o.nombre} queda encerrado en una burbuja de agua${presion > 0 ? ` y pierde ${presion} de Velocidad` : ""}: no puede moverse y se ahoga (1 de Infección por turno; con ${o.cuerpo.salud} pierde la conciencia). ${comoSeSuelta(e)} ${a.nombre} no puede moverse ni retirar la mano.`;
}

/** Al salir (lo llama `liberar`): con más Infección que la mitad de su Salud, un turno entero para recuperarse. */
export function salirDelAgua(p: Participante): void {
  const inf = p.efectos.find((e) => e.nombre === "Infección")?.valor ?? 0;
  if (!carcelDe(p) || inf <= p.cuerpo.salud / 2) return;
  p.efectos = p.efectos.filter((e) => e.nombre !== SIN_ALIENTO);
  p.efectos.push({ nombre: SIN_ALIENTO, valor: 1, nivel: null, turnos: 2, origen: SUIRO, tecnica: "Suirō" });
}

/** Libera a quien ya nadie sostiene: quien lo encerró ha caído, la ha dejado o se ha separado. */
export function soltarCarceles(c: Combate): string[] {
  return c.participantes.flatMap((o) => {
    const e = carcelDe(o);
    const a = e && buscarParticipante(c, e.lanzador ?? "");
    if (!e || (a && !a.escapado && !estaInconsciente(a) && a.mantenidas.some((m) => m.id === SUIRO) && aMano(a, o))) return [];
    liberar(o);
    return [`La burbuja del ${e.tecnica} se deshace: ${o.nombre} queda libre.`];
  });
}

/** Al dejar de mantener una técnica: se van sus burbujas y lo que daba estar dentro. */
export const trasDesactivar = (c: Combate): string[] => [...ajustarNinken(c), ...soltarIlusiones(c), ...soltarCarceles(c), ...soltarPrisiones(c), ...c.participantes.flatMap((p) => ajustarEscena(c, p))];

/** Al cerrar el turno, antes de cobrar lo mantenido: la burbuja sin nadie dentro se deshace. */
export function carcelesVacias(c: Combate): string[] {
  const avisos = soltarCarceles(c);
  for (const p of c.participantes)
    if (p.mantenidas.some((m) => m.id === SUIRO) && !c.participantes.some((o) => carcelDe(o)?.lanzador === p.nombre)) {
      desactivarMantenida(p, SUIRO);
      avisos.push(`El Suirō de ${p.nombre} no tiene a nadie dentro: se deshace.`);
    }
  return avisos;
}

/** Al cerrar el turno: el atrapado se ahoga un poco más. */
export function ahogarAlFinal(c: Combate): string[] {
  const avisos = soltarCarceles(c);
  // Lo que se suelta aquí ya no pasa por la cuenta de este turno.
  if (avisos.length) for (const p of c.participantes) for (const e of p.efectos) if (e.nombre === SIN_ALIENTO && e.turnos === 2) e.turnos = 1;
  for (const p of c.participantes) {
    if (!carcelDe(p) || estaInconsciente(p)) continue;
    // La Infección que ya tenía sube sola 1 por turno (normas 14).
    if (!p.efectos.some((e) => e.nombre === "Infección")) aplicarEfecto(p, { nombre: "Infección", valor: 1, nivel: null, turnos: null, origen: SUIRO, tecnica: "Suirō" });
    const n = p.efectos.find((e) => e.nombre === "Infección")!.valor;
    if (n >= p.cuerpo.salud) {
      p.efectos.push({ nombre: "Inconsciencia", valor: 1, nivel: null, turnos: null, origen: SUIRO, tecnica: "Suirō" });
      avisos.push(`${p.nombre} se ahoga en el Suirō y pierde la conciencia.`);
    } else avisos.push(`${p.nombre} se ahoga en el Suirō: ${n} de Infección (con ${p.cuerpo.salud} pierde la conciencia).`);
  }
  return avisos;
}

/** Lo que el mapa dibuja: las esferas y las cárceles. */
export function burbujasDe(c: Combate): { nombre: string; x: number; y: number; radio: number; de: string }[] {
  return [
    ...esferasDeAgua(c).map(({ nombre, x, y, radio, de }) => ({ nombre, x, y, radio: radio!, de })),
    ...c.participantes.flatMap((p) => {
      const e = p.escapado ? undefined : carcelDe(p);
      return e && p.pos ? [{ nombre: `${e.tecnica} de ${e.lanzador}`, x: p.pos.x, y: p.pos.y, radio: RADIO_CARCEL, de: e.lanzador! }] : [];
    }),
  ];
}
