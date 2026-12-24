/**
 * Combate: Fūinjutsu: Sanpō Fūin (INMO202E), el sellado de tres del pacto de los monos (Ivan, 24-12-2026).
 *
 * «Sellado con dos clones o dos conocedores». Los otros dos pueden ser clones sólidos de quien lo lanza, de
 * cualquier técnica y mezclados (el Hari Bunshin sigue siendo uno), o aliados a los que un maestro les haya
 * enseñado el pacto de los monos. Los tres, a 6 m unos de otros como mucho; cada uno gasta 1 acción y su Chakra.
 *
 * Decisiones de Claude: sin decir quiénes en `aliados`, van primero los clones y luego los aliados que lo
 * conozcan; «con clones, el coste baja 25»: cada clon paga 20, y quien lo lanza también si los dos son clones.
 */
import { accionesLibres, gastarAccion } from "./acciones.js";
import { estaInconsciente } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { clonesDe, motivoTecnicaDeClon } from "./clones.js";
import { distanciaPlana } from "./posiciones.js";
import { delBandoPJ, motivoInmovilizado, normal } from "./preparar.js";
import { pagarChakra } from "./senjutsu.js";

export const SANPO = "INMO202E";
const LADO = 6;
const POR_PERSONA = 45;
const MENOS_CON_CLONES = 25;

/** Es el titular del pacto o se lo han enseñado. */
const conoce = (p: Participante): boolean => !!p.conoceMonos || /\bmonos?\b|\bsaru\b/.test(normal(p.pacto ?? ""));
/** Lo que la ficha de un NPC dice de haber aprendido el pacto de los monos. */
export const conoceMonosEnFicha = (ficha: unknown): boolean => /pacto[^"]{0,60}\b(monos?|saru)\b|sanpo fuin/.test(normal(JSON.stringify(ficha ?? {})));

const juntos = (p: Participante, q: Participante): boolean => !p.pos || !q.pos || distanciaPlana(p.pos, q.pos) <= LADO + 0.05;
const esSuyo = (p: Participante, x: Participante): boolean => !!x.invocacion?.clon && x.invocador === p.nombre;

/** Los otros dos, o por qué no los hay. */
function trio(c: Combate, p: Participante, aliados?: Participante[]): Participante[] | { motivo: string } {
  const dichos = (aliados ?? []).filter((x) => x !== p);
  const sirve = (x: Participante): string | null =>
    delBandoPJ(c, x) !== delBandoPJ(c, p)
      ? `${x.nombre} no es de su bando`
      : !esSuyo(p, x) && (x.invocador || !conoce(x))
        ? `${x.nombre} no conoce el pacto de los monos: se lo tiene que haber enseñado un maestro que lo conozca`
        : esSuyo(p, x) && motivoTecnicaDeClon(x, SANPO)
          ? motivoTecnicaDeClon(x, SANPO)!.replace(/\.$/, "")
          : estaInconsciente(x) || x.escapado || x.concentrado || motivoInmovilizado(x) || accionesLibres(x) < 1
            ? `${x.nombre} no puede actuar ahora`
            : !juntos(p, x)
              ? `${x.nombre} está a más de ${LADO} m de ${p.nombre}`
              : null;
  for (const x of dichos) {
    const no = sirve(x);
    if (no) return { motivo: `Sanpō Fūin: ${no}.` };
  }
  const posibles = [...new Set([...dichos, ...clonesDe(c, p), ...c.participantes.filter((x) => x !== p && !x.invocador)])].filter((x) => !sirve(x));
  for (const x of posibles) for (const y of posibles.slice(posibles.indexOf(x) + 1)) if (juntos(x, y)) return [x, y];
  return { motivo: `Sanpō Fūin lo hacen tres, a ${LADO} m unos de otros como mucho y con 1 acción libre cada uno: ${p.nombre} y otros dos, que pueden ser clones sólidos suyos de cualquier técnica o aliados que hayan aprendido el pacto de los monos.` };
}

export function motivoSanpo(c: Combate, p: Participante, id: string, aliados?: Participante[]): string | null {
  if (id !== SANPO) return null;
  if (p.invocacion?.clon) return `Sanpō Fūin lo dirige ${p.invocador}: ${p.nombre} es uno de los tres.`;
  const r = trio(c, p, aliados);
  return "motivo" in r ? r.motivo : null;
}

/** Con dos clones, quien lo lanza paga 25 menos. */
export function costeDeSanpo(c: Combate | null | undefined, p: Participante | null | undefined, id: string, coste: number, aliados?: Participante[]): number {
  if (id !== SANPO || !c || !p) return coste;
  const r = trio(c, p, aliados);
  return !("motivo" in r) && r.every((x) => esSuyo(p, x)) ? Math.max(0, coste - MENOS_CON_CLONES) : coste;
}

/** Al lanzarlo: los otros dos ponen su acción y su Chakra. */
export function lanzarSanpo(c: Combate | undefined, p: Participante, t: TecnicaLanzada, aliados?: Participante[]): string[] {
  if (!c || t.id !== SANPO) return [];
  const r = trio(c, p, aliados);
  if ("motivo" in r) return [];
  return [
    `Lo hacen con ${p.nombre}: ${r
      .map((x) => {
        const paga = esSuyo(p, x) ? POR_PERSONA - MENOS_CON_CLONES : POR_PERSONA;
        gastarAccion(x);
        pagarChakra(x, paga);
        return `${x.nombre} (1 acción y ${paga} de Chakra)`;
      })
      .join(" y ")}`,
  ];
}
