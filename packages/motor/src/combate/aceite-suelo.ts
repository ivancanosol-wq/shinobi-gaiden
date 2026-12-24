/**
 * Combate: el aceite del suelo arde (Ivan, 24-12-2026).
 *
 * - Si a un suelo de aceite (Sukiyu Senkan, SUNSUI) le toca un Katon, un fuego o la lava, se prende
 *   entero: arde 3 turnos «y quema más que un fuego normal».
 * - Senpō: Goemon (SPGA303E) deja «un lago de aceite en llamas que sigue quemando a quien permanezca
 *   dentro»: sale ya ardiendo, con el Radio de la técnica.
 *
 * Son zonas de `Combate.zonas` con `aceite`: queman como las demás, al cerrar el turno, a quien siga
 * dentro (también a quien las prende y a los suyos), alumbran y salen en el mapa como llamas.
 *
 * Decisiones de Claude: quema el doble que el terreno incendiado, [MCCKx2] de quien lo prende; si lo
 * prende la lava o el fuego del escenario, el doble de la lava. En la arena también arde 3 turnos,
 * porque lo que arde es el aceite. Al apagarse, el aceite se ha gastado.
 */
import { radioDeArea } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { pegadas } from "./electricidad.js";
import { QUEMADURA_NATURAL, dondeCaeSinDar } from "./lava.js";
import { esHoguera } from "./luz.js";
import { cambiaLaLuz } from "./medidores.js";
import type { ElementoMapa, Punto } from "./posiciones.js";
import { buscarParticipante, valorDe } from "./preparar.js";
import { elementoLanzada } from "./resistencias.js";
import { formulaDe } from "./tecnicas.js";
import { quitarDelMapa } from "./terreno.js";

export const GOEMON = "SPGA303E";
const TURNOS_ACEITE = 3;
const redondo = (n: number) => Math.round(n * 10) / 10 + 0;

const aceites = (c: Combate): ElementoMapa[] => (c.mapa?.elementos ?? []).filter((e) => e.tipo === "suelo" && e.aspecto === "aceite");
const circulo = (p: Punto, radio: number): ElementoMapa => ({ nombre: "", tipo: "suelo", x: p.x, y: p.y, radio });
const quemaduraDe = (p: Participante | null | undefined) => (p ? formulaDe(p, "MCCKx2") : QUEMADURA_NATURAL * 2);

function arder(c: Combate, de: string, tecnica: string, sitio: { x: number; y: number; radio: number }, quemadura: number): string {
  c.zonas = [...(c.zonas ?? []).filter((z) => !(z.aceite && z.de === de && z.tecnica === tecnica)), { de, tecnica, quemadura, turnos: TURNOS_ACEITE, aceite: true, sitios: [sitio] }];
  cambiaLaLuz(c);
  return `en ${sitio.radio} m alrededor de (${sitio.x}, ${sitio.y}) durante ${TURNOS_ACEITE} turnos: ${quemadura} de Lesión por Quemadura a quien siga dentro al cerrar cada turno.`;
}

/** `quien`: quien lo prende; sin él, el fuego o la lava del escenario. */
function prender(c: Combate, e: ElementoMapa, quien: Participante | null | undefined): string {
  quitarDelMapa(c, [e]);
  return `El aceite de «${e.nombre}» se prende: arde ${arder(c, quien?.nombre ?? e.jutsu?.de ?? "", e.nombre, { x: e.x, y: e.y, radio: e.radio! }, quemaduraDe(quien))}`;
}

/** Donde cae una técnica, haya dado o no: el lago de Goemon y el aceite que prende un Katon. */
export function golpeConFuego(c: Combate, atq: Participante, t: TecnicaLanzada, donde: Punto | undefined): string | null {
  const centro = t.centroUsuario ? atq.pos : (t.centro ?? donde);
  if (!c.mapa || !centro) return null;
  const notas: string[] = [];
  if (t.id === GOEMON && !t.marcado) {
    t.marcado = true;
    const radio = valorDe(t.efectos, /^de radio\b/) || formulaDe(atq, "MCCKx10");
    notas.push(`Queda un lago de aceite en llamas ${arder(c, atq.nombre, t.nombre, { x: redondo(centro.x), y: redondo(centro.y), radio }, quemaduraDe(atq))}`);
  }
  if (elementoLanzada(t).includes("katon")) {
    const fuego = circulo(centro, radioDeArea(t) || 0.5);
    for (const e of aceites(c)) if (pegadas(fuego, e)) notas.push(prender(c, e, atq));
  }
  return notas.join(" ") || null;
}

/** Al cerrar el turno, lo que no ha dado a nadie. */
export const fuegoSinDar = (c: Combate): string[] =>
  (c.pendientes ?? []).flatMap((x) => {
    const a = buscarParticipante(c, x.atacante);
    if (!a?.pos || (x.tecnica.id !== GOEMON && !elementoLanzada(x.tecnica).includes("katon"))) return [];
    return dondeCaeSinDar(c, x, a).flatMap((s) => golpeConFuego(c, a, x.tecnica, s) ?? []);
  });

/** Quién ha puesto el fuego o la lava que toca ese aceite; undefined, si no lo toca nada. */
function loQueToca(c: Combate, e: ElementoMapa): { quien: Participante | null | undefined } | undefined {
  const z = c.zonas?.find((x) => x.sitios?.some((s) => pegadas(circulo(s, s.radio), e)));
  if (z) return { quien: buscarParticipante(c, z.de) };
  const f = c.mapa!.elementos.find((x) => (x.tipo === "lava" || x.aspecto === "fuego" || esHoguera(x)) && pegadas(x, e));
  return f && { quien: f.jutsu ? buscarParticipante(c, f.jutsu.de) : null };
}

/** Al cerrar el turno, antes de que queme nada: el aceite que está tocando llamas o lava, y el que toca a ese. */
export function aceiteAlFinal(c: Combate): string[] {
  const avisos: string[] = [];
  for (;;) {
    const e = aceites(c).find((x) => loQueToca(c, x));
    if (!e) return avisos;
    avisos.push(prender(c, e, loQueToca(c, e)!.quien));
  }
}
