/**
 * El rastro de los Ninken (Yoshi No Ko, INUZ002R): «necesita una muestra de olor del objetivo y 2 segundos para
 * memorizarla. Solo un rastro activo por Ninken».
 *
 * - En combate, olerla gasta la acción del Ninken y queda lista 2 segundos después; 1 con Shuryō Mark (INUZ203E) (Ivan,
 *   26-12-2026: «Una acción, listo 2 segundos después»).
 * - La muestra: tener al rival, o un arma suya, a 2 m, o haberlo mordido (Ivan, 26-12-2026: «Basta con acercarse al rival»); o la
 *   ropa, la sangre o un objeto suyo que lleve encima, que lo dice el narrador. Fuera de combate no gasta nada.
 * - «Dejar un rastro implica que si el usuario hace clones, el rastro marca cuál es el verdadero. El portador del rastro
 *   es visible en humo denso, niebla o niebla clara; cualquier modificador de sigilo no se aplica»; «la noche tampoco sirve» (Ivan, 26-12-2026).
 *
 * Decisiones de Claude: vale para el Ninken, para su dueño y para los clones y demás Ninken de este; sin
 * modificadores queda su Sigilo de siempre, y si lo tiene reducido, el reducido; una roca o una tormenta de arena lo tapan igual;
 * con el Ninken inconsciente no hay rastro.
 */
import { llevaReinaDe } from "./reina.js";
import { gastarAccion } from "./acciones.js";
import { OLER_ALFA, tieneAlfa } from "./alfa.js";
import { estaInconsciente } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { loDetectanInsectos } from "./insectos-trampa.js";
import { esNinken, ninkenDe } from "./ninken.js";
import { distanciaEntre } from "./posiciones.js";
import { ocultoPara } from "./oculto.js";
import { buscarParticipante, delBandoPJ, modDe } from "./preparar.js";
import { SEGUNDOS, segundoDe } from "./segundos.js";
import { reduccionVision, visionDeEscena } from "./tecnicas.js";

const SHURYO = "INUZ203E";
/** Hasta dónde huele a alguien o un arma suya. */
const OLER = 2;
/** En las ventanas del turno, como una técnica más de su Ninken: «OLFATEAR:Ren». */
export const idDeOlfatear = (rival: string): string => `OLFATEAR:${rival}`;

/** Marcar con Shuryō Mark, en las ventanas: como oler, pero a todos los que alcance. */
export const ID_MARCAR = "OLFATEAR:*";

/** El olor que sigue un Ninken. `listo`: segundo del combate en que acaba de memorizarlo. */
export interface Rastro {
  de: string;
  listo: number;
}

/** Segundos del combate, seguidos de un turno a otro. */
const reloj = (turno: number, segundo: number): number => turno * SEGUNDOS + segundo;
const ahora = (c: Combate): number => reloj(c.turno, c.segundo ?? 0);
const listo = (c: Combate, r: Rastro): boolean => ahora(c) >= r.listo;

/** Los Ninken de `a`, o los de su dueño, que siguen en pie. */
const ninkenEnPie = (c: Combate, a: Participante): Participante[] => ninkenDe(c, (a.invocador && buscarParticipante(c, a.invocador)) || a).filter((x) => !x.escapado && !estaInconsciente(x));

/** El Ninken de los de `a` que sigue el rastro de `o`, si ya lo ha memorizado. */
export function quienLoRastrea(c: Combate, a: Participante, o: Participante): Participante | undefined {
  return ninkenEnPie(c, a).find((x) => {
    const { rastro: r, marcados } = x.invocacion!.ninken!;
    // La marca de Shuryō Mark también es un rastro, y desde el momento (Ivan, 26-12-2026: «Sí, la marca es un rastro»).
    return !!marcados?.includes(o.nombre) || (!!r && r.de === o.nombre && listo(c, r));
  });
}

/**
 * Quién le dice a `a` dónde está `o`: su Ninken («Akamaru sigue») o los insectos del Jumon No Kansatsu
 * (insectos-trampa.ts) o su Reina (reina.ts). Para ver y para el Sigilo; al verdadero entre sus clones lo distinguen el
 * Ninken y la Reina, que va encima de él.
 */
export function quienLoSigue(c: Combate, a: Participante, o: Participante): string | undefined {
  const ninken = quienLoRastrea(c, a, o);
  if (ninken) return `${ninken.nombre} sigue`;
  const de = llevaReinaDe(c, a, o) ?? loDetectanInsectos(c, a, o);
  return de && `Los insectos de ${de.nombre} siguen`;
}

/** Ha mordido o arañado a `o`: ya tiene con qué memorizar su olor. */
export function guardarOlor(a: Participante, o: Participante, daño: number): void {
  const n = a.invocacion?.ninken;
  if (n && daño > 0 && !o.invocador && !n.mordidos?.includes(o.nombre)) n.mordidos = [...(n.mordidos ?? []), o.nombre];
}

/** Por qué no tiene de dónde sacar el olor de `o`, o null. */
function motivoSinMuestra(c: Combate, x: Participante, o: Participante): string | null {
  if (!x.pos || !o.pos || x.invocacion!.ninken!.mordidos?.includes(o.nombre)) return null;
  const hasta = tieneAlfa(x, "rastreo") ? OLER_ALFA : OLER;
  if (distanciaEntre(x.pos, o.pos) <= hasta + 0.05 || (c.clavadas ?? []).some((k) => k.de === o.nombre && distanciaEntre(x.pos!, k) <= hasta + 0.05)) return null;
  return `${x.nombre} no tiene una muestra de olor de ${o.nombre}: acércalo a ${hasta} m de él o de un arma que haya lanzado (mover).`;
}

/** Rivales a la vista cuyo olor puede memorizar ahora ese Ninken. */
export const puedeOlfatear = (c: Combate, x: Participante): Participante[] =>
  c.participantes.filter((o) => !o.invocador && !o.escapado && !estaInconsciente(o) && delBandoPJ(c, o) !== delBandoPJ(c, x) && x.invocacion?.ninken?.rastro?.de !== o.nombre && !marcado(c, x, o));

/** Huele la muestra de `o`: gasta su acción. `lleva`: una muestra que ya tiene encima. Si seguía otro rastro, lo pierde. */
export function olfatear(c: Combate, x: Participante, o: Participante, lleva?: string): { motivo: string } | { resumen: string } {
  if (!esNinken(x)) return { motivo: `${x.nombre} no es un Ninken: solo un Ninken memoriza un olor.` };
  if (estaInconsciente(x)) return { motivo: `${x.nombre} está inconsciente.` };
  if (o.invocador || delBandoPJ(c, o) === delBandoPJ(c, x)) return { motivo: `${o.nombre} no es un rival con olor propio: el rastro es del original.` };
  const n = x.invocacion!.ninken!;
  if (n.rastro?.de === o.nombre) return { motivo: `${x.nombre} ya ${listo(c, n.rastro) ? "tiene" : "está memorizando"} el rastro de ${o.nombre}.` };
  const no = (lleva ? null : motivoSinMuestra(c, x, o)) ?? gastarAccion(x);
  if (no) return { motivo: no };
  const tarda = x.especialidades?.includes(SHURYO) ? 1 : 2;
  const antes = n.rastro?.de;
  const s = Math.max(segundoDe(c, x), c.segundo ?? 0) + tarda;
  n.rastro = { de: o.nombre, listo: reloj(c.turno, s) };
  const cuando = s > SEGUNDOS ? `en el segundo ${s - SEGUNDOS} del turno siguiente` : `en el segundo ${s}`;
  return { resumen: `${x.nombre} huele ${lleva ? `${lleva} de ${o.nombre}` : `a ${o.nombre}`}: tendrá su rastro ${cuando}.${antes ? ` Pierde el de ${antes}: solo sigue uno.` : ""}` };
}

/** ¿Lo tiene marcado alguno de los Ninken de `a` (o de su dueño)? */
export const marcado = (c: Combate, a: Participante, o: Participante): boolean => ninkenEnPie(c, a).some((x) => x.invocacion!.ninken!.marcados?.includes(o.nombre));

/** Radio de la marca: [MDESx5] m alrededor del Ninken. */
export const radioDeMarca = (c: Combate, x: Participante): number => 5 * modDe((buscarParticipante(c, x.invocador!) ?? x).atributos, "DES");

/**
 * A quiénes marcaría ahora, del más cercano al más lejano y sin pasar de los que caben: [MDESx1] a la vez entre todos los
 * Ninken de un mismo dueño. No marca a quien no ve (oculto.ts). Los que caen o huyen dejan sitio (decisiones de Claude).
 */
export function porMarcar(c: Combate, x: Participante): Participante[] {
  if (!esNinken(x) || !x.especialidades?.includes(SHURYO)) return [];
  const rivales = c.participantes.filter((o) => !o.invocador && !o.escapado && !estaInconsciente(o) && delBandoPJ(c, o) !== delBandoPJ(c, x));
  const libres = modDe(buscarParticipante(c, x.invocador!)!.atributos, "DES") - rivales.filter((o) => marcado(c, x, o)).length;
  const lejos = (o: Participante) => (x.pos && o.pos ? distanciaEntre(x.pos, o.pos) : 0);
  return rivales
    .filter((o) => !marcado(c, x, o) && !ocultoPara(x, o) && lejos(o) <= radioDeMarca(c, x) + 0.05)
    .sort((a, b) => lejos(a) - lejos(b))
    .slice(0, Math.max(0, libres));
}

/** Shuryō Mark: «con una acción marca a los que estén en el radio de la técnica» (Ivan, 26-12-2026); la acción es del Ninken. */
export function marcar(c: Combate, x: Participante): { motivo: string } | { resumen: string } {
  if (!esNinken(x)) return { motivo: `${x.nombre} no es un Ninken: marca el Ninken.` };
  if (!x.especialidades?.includes(SHURYO)) return { motivo: `Marcar a distancia es de Shuryō Mark (${SHURYO}): el dueño de ${x.nombre} no la tiene.` };
  if (estaInconsciente(x)) return { motivo: `${x.nombre} está inconsciente.` };
  const les = porMarcar(c, x);
  if (!les.length) return { motivo: `${x.nombre} no tiene a quién marcar: ningún rival nuevo a la vista a ${radioDeMarca(c, x)} m o menos, o ya lleva todos los que puede a la vez.` };
  const no = gastarAccion(x);
  if (no) return { motivo: no };
  const n = x.invocacion!.ninken!;
  n.marcados = [...(n.marcados ?? []), ...les.map((o) => o.nombre)];
  return { resumen: `${x.nombre} marca a ${les.map((o) => o.nombre).join(", ")} (Shuryō Mark).` };
}

/**
 * Shuryō Mark: [MDESx1] de Daño más contra quien esté marcado o rastreado, en «los ataques relacionados con el Ninken»: los
 * suyos y los que hacen juntos, que son los Taijutsu de su dueño unido o fundido con él y el Gatsūga (Ivan, 26-12-2026:
 * «Los suyos y los que hacéis juntos»).
 */
export function dañoDeShuryo(c: Combate, atq: Participante, obj: Participante, t: TecnicaLanzada): number {
  const dueño = esNinken(atq) ? buscarParticipante(c, atq.invocador!) : atq;
  if (!dueño?.especialidades?.includes(SHURYO) || !quienLoRastrea(c, atq, obj)) return 0;
  const juntos = () => ninkenDe(c, atq).some((x) => !estaInconsciente(x) && (x.invocacion!.ninken!.unido || x.invocacion!.ninken!.fundido));
  return esNinken(atq) || t.conNinken || (/^(TAIJ|INUZ)/.test(t.id) && juntos()) ? modDe(dueño.atributos, "DES") : 0;
}

/**
 * Shuryō Mark: «registra el olor de todas las personas con las que trata fuera de combate, lo que le da ventaja en
 * sigilo». Contra quien se esconde, se mueve a escondidas o se mete en humo, y no contra disfraces, que el motor no
 * conoce (Ivan, 26-12-2026): [MDESx1] a la tirada para descubrirlo del Ninken y de su dueño.
 */
export function olorConocido(c: Combate, a: Participante, o: Participante): number {
  const dueño = (a.invocador && buscarParticipante(c, a.invocador)) || a;
  return dueño.especialidades?.includes(SHURYO) && ninkenEnPie(c, a).some((x) => x.invocacion!.ninken!.conoce?.includes(o.nombre)) ? modDe(dueño.atributos, "DES") : 0;
}
/** Al empezar el combate: a quiénes conoce ya su dueño. */
export function recordarOlores(x: Participante, conocidos: string[]): void {
  if (x.invocacion?.ninken && x.especialidades?.includes(SHURYO) && conocidos.length) x.invocacion.ninken.conoce = [...conocidos];
}

/** El Sigilo con que se oculta `o` de `a`: con su rastro, sin nada que lo suba (`mas` son los modificadores). */
export const sigiloAnte = (c: Combate, a: Participante, o: Participante, mas = 0): number =>
  quienLoSigue(c, a, o) ? Math.min(o.cuerpo.sigilo, o.cuerpoActual.sigilo) : o.cuerpoActual.sigilo + mas;

/** Reducción de Visión de `a` al buscar a `o`: con su rastro no cuentan ni el humo, ni la niebla, ni la noche. */
export function visionAnte(c: Combate, a: Participante, o: Participante): number {
  if (!a.visionEscena?.length || !quienLoSigue(c, a, o)) return reduccionVision(a);
  return reduccionVision(a) - visionDeEscena(a) + visionDeEscena({ ...a, visionEscena: a.visionEscena.filter((v) => !/^niebla|^(humo|noche)$/.test(v)) });
}

/** Lo había perdido de vista en el humo o la niebla y ya tiene su rastro: lo ve. */
export function verPorElRastro(c: Combate): string[] {
  return c.participantes.flatMap((o) => {
    const ven = c.participantes.filter((a) => ocultoPara(a, o)?.humo && quienLoSigue(c, a, o));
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
    return [`${quienLoSigue(c, ven[0]!, o)} el rastro de ${o.nombre}: ni el humo ni la niebla lo esconden de ${ven.map((a) => a.nombre).join(" ni de ")}.`];
  });
}

/** Para después del combate: a quién sigue cada Ninken. «Dura la misión en que se obtuvo.» */
export const rastrosDelCombate = (c: Combate): Record<string, string> =>
  Object.fromEntries(c.participantes.flatMap((x) => (x.invocacion?.ninken?.rastro ? [[x.nombre, x.invocacion.ninken.rastro.de]] : [])));
/** Y a quiénes tiene marcados. */
export const marcasDelCombate = (c: Combate): Record<string, string[]> =>
  Object.fromEntries(c.participantes.flatMap((x) => (x.invocacion?.ninken?.marcados?.length ? [[x.nombre, x.invocacion.ninken.marcados]] : [])));
/** Al empezar otro combate de la misión: el que ya tenía. */
export function recuperarRastro(x: Participante, de: string | undefined, marcados?: string[]): void {
  if (marcados?.length && x.invocacion?.ninken) x.invocacion.ninken.marcados = [...marcados];
  if (de && x.invocacion?.ninken) x.invocacion.ninken.rastro = { de, listo: 0 };
}
