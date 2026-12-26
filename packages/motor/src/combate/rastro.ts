/**
 * El rastro de los Ninken (Yoshi No Ko, INUZ002R): «necesita una muestra de olor del objetivo y 2 segundos para
 * memorizarla. Solo un rastro activo por Ninken».
 *
 * - En combate, olerla gasta la acción del Ninken y queda lista 2 segundos después; 1 con Shuryō Mark (INUZ203E) (Ivan,
 *   26-12-2026: «Una acción, listo 2 segundos después»).
 * - «Dejar un rastro implica que si el usuario hace clones, el rastro marca cuál es el verdadero. El portador del rastro
 *   es visible en humo denso, niebla o niebla clara; cualquier modificador de sigilo no se aplica»; «la noche tampoco sirve» (Ivan, 26-12-2026).
 *
 * Decisiones de Claude: vale para el Ninken, para su dueño y para los clones y demás Ninken de este; sin
 * modificadores queda su Sigilo de siempre, y si lo tiene reducido, el reducido; una roca o una tormenta de arena lo tapan igual;
 * con el Ninken inconsciente no hay rastro.
 */
import { gastarAccion } from "./acciones.js";
import { estaInconsciente } from "./ataque.js";
import type { Combate, Participante } from "./base.js";
import { esNinken, ninkenDe } from "./ninken.js";
import { ocultoPara } from "./oculto.js";
import { buscarParticipante, delBandoPJ } from "./preparar.js";
import { SEGUNDOS, segundoDe } from "./segundos.js";
import { reduccionVision, visionDeEscena } from "./tecnicas.js";

const SHURYO = "INUZ203E";

/** El olor que sigue un Ninken. `listo`: segundo del combate en que acaba de memorizarlo. */
export interface Rastro {
  de: string;
  listo: number;
}

/** Segundos del combate, seguidos de un turno a otro. */
const reloj = (turno: number, segundo: number): number => turno * SEGUNDOS + segundo;
const ahora = (c: Combate): number => reloj(c.turno, c.segundo ?? 0);
const listo = (c: Combate, r: Rastro): boolean => ahora(c) >= r.listo;

/** El Ninken de los de `a` que sigue el rastro de `o`, si ya lo ha memorizado. */
export function quienLoRastrea(c: Combate, a: Participante, o: Participante): Participante | undefined {
  const dueño = (a.invocador && buscarParticipante(c, a.invocador)) || a;
  return ninkenDe(c, dueño).find((x) => {
    const r = x.invocacion!.ninken!.rastro;
    return !!r && r.de === o.nombre && listo(c, r) && !x.escapado && !estaInconsciente(x);
  });
}

/** Huele la muestra de `o`: gasta su acción. Si seguía otro rastro, lo pierde. */
export function olfatear(c: Combate, x: Participante, o: Participante): { motivo: string } | { resumen: string } {
  if (!esNinken(x)) return { motivo: `${x.nombre} no es un Ninken: solo un Ninken memoriza un olor.` };
  if (estaInconsciente(x)) return { motivo: `${x.nombre} está inconsciente.` };
  if (o.invocador || delBandoPJ(c, o) === delBandoPJ(c, x)) return { motivo: `${o.nombre} no es un rival con olor propio: el rastro es del original.` };
  const n = x.invocacion!.ninken!;
  if (n.rastro?.de === o.nombre) return { motivo: `${x.nombre} ya ${listo(c, n.rastro) ? "tiene" : "está memorizando"} el rastro de ${o.nombre}.` };
  const no = gastarAccion(x);
  if (no) return { motivo: no };
  const tarda = x.especialidades?.includes(SHURYO) ? 1 : 2;
  const antes = n.rastro?.de;
  const s = Math.max(segundoDe(c, x), c.segundo ?? 0) + tarda;
  n.rastro = { de: o.nombre, listo: reloj(c.turno, s) };
  const cuando = s > SEGUNDOS ? `en el segundo ${s - SEGUNDOS} del turno siguiente` : `en el segundo ${s}`;
  return { resumen: `${x.nombre} huele la muestra de ${o.nombre}: tendrá su rastro ${cuando}.${antes ? ` Pierde el de ${antes}: solo sigue uno.` : ""}` };
}

/** El Sigilo con que se oculta `o` de `a`: con su rastro, sin nada que lo suba (`mas` son los modificadores). */
export const sigiloAnte = (c: Combate, a: Participante, o: Participante, mas = 0): number =>
  quienLoRastrea(c, a, o) ? Math.min(o.cuerpo.sigilo, o.cuerpoActual.sigilo) : o.cuerpoActual.sigilo + mas;

/** Reducción de Visión de `a` al buscar a `o`: con su rastro no cuentan ni el humo, ni la niebla, ni la noche. */
export function visionAnte(c: Combate, a: Participante, o: Participante): number {
  if (!a.visionEscena?.length || !quienLoRastrea(c, a, o)) return reduccionVision(a);
  return reduccionVision(a) - visionDeEscena(a) + visionDeEscena({ ...a, visionEscena: a.visionEscena.filter((v) => !/^niebla|^(humo|noche)$/.test(v)) });
}

/** Lo había perdido de vista en el humo o la niebla y ya tiene su rastro: lo ve. */
export function verPorElRastro(c: Combate): string[] {
  return c.participantes.flatMap((o) => {
    const ven = c.participantes.filter((a) => ocultoPara(a, o)?.humo && quienLoRastrea(c, a, o));
    if (!ven.length) return [];
    for (const a of ven) delete o.ocultoDe![a.nombre];
    if (!Object.keys(o.ocultoDe!).length) {
      delete o.ocultoDe;
      delete o.seRevela;
    }
    if (o.inadvertido?.posicion && ven.some((a) => a.esPJ)) {
      delete o.inadvertido.posicion;
      if (!o.inadvertido.tecnicas?.length) delete o.inadvertido;
    }
    return [`${quienLoRastrea(c, ven[0]!, o)!.nombre} sigue el rastro de ${o.nombre}: ni el humo ni la niebla lo esconden de ${ven.map((a) => a.nombre).join(" ni de ")}.`];
  });
}
