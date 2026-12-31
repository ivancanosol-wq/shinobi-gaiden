/**
 * Combate: agarres de los clanes de NPC (Ivan, 22-12-2026: «sí hay agarres»). Es la Inmovilización
 * [X] de siempre (normas 13.8 y 14: +10 por turno atrapado y X para quien lo retiene), con la
 * comparativa que dice cada técnica:
 * - Ichidan Damu (NAGA002R): Fuerza contra Fuerza +10; desde nivel 3 asfixia, −10 a Fuerza.
 * - Nagai Ude (TENB002R) y Kara Hasamu sosteniendo la presa (TOKA002R): Fuerza contra Fuerza.
 * - Supotto Denki (DOKA201E): Fuerza contra Control de Chakra +10 (+20 con Moku); con Kongou no se
 *   puede liberar, pero la estructura se rompe.
 * - Kubire (KUJA201E): Fuerza contra Control de Chakra; también se rompe desde fuera. El daño por
 *   turno dura lo que el agarre.
 * - Kakusei Seikaku (DOKA301E, atrapar): Fuerza contra Control de Chakra +20.
 * - Yukinadare (OTEN202E, encerrar): solo rompiendo la nieve.
 * - Koshi Tandan (EMAK302E): solo rompiendo el lienzo. Kamu (KUJA003R) e Iwazaru (SHII301E): Fuerza
 *   contra Control de Chakra; se sueltan solos a los 2 turnos (seres.ts).
 * - Suirō (SUIT301E, agua.ts): Fuerza contra Inteligencia; también se rompe desde fuera.
 * - Sabaku Kyū (JIKI301E) y la ola que sepulta (JIKI302E; satetsu.ts): Fuerza contra Control de Chakra;
 *   la prisión también se rompe.
 * - Nanoshibari (MAKI202E): Fuerza contra Control de Chakra (Ivan, 25-12-2026).
 * - Supaidāshiruku (INAR003R), Kurosutorappu (INAR302E) y Gomurōpu para atrapar (KAZA001R): Fuerza contra
 *   Control de Chakra −15, −15 y −10; Kurosutorappu suelta sola a los 3 turnos (Ivan, 30-12-2026).
 * - Shinjūzanshu (DOTO303E), declarada con el Moguragakure: Fuerza contra la Resistencia del Rocoso, que
 *   también se rompe a golpes (Ivan, 24-12-2026).
 * Lo que se puede romper lleva su Resistencia en `vida`: objetivo «presa de X».
 */
import { SIN_SALIDA } from "./efectos-texto.js";
import { motivoAlterado } from "./alterados.js";
import { calcularFormula } from "../pasivas.js";
import { conPendiente, type Combate, type EfectoActivo, type Participante, type TecnicaLanzada } from "./base.js";
import { aplicarEfecto, liberar, type ResultadoAtaque } from "./ataque.js";
import { PETRIFICADO, motivoNoSeLibera, romperPiedra } from "./cuerpo-ajeno.js";
import { materialDe } from "./materiales.js";
import { dañoDe } from "./medidores.js";
import { desactivarMantenida } from "./tecnicas.js";
import { noLlega, posicionEntre } from "./posiciones.js";
import { atributosEnCombate, buscarParticipante, valorDe } from "./preparar.js";
import { MOGURA } from "./vuelo.js";

interface Agarre {
  /** Atributo de quien agarra; sin él, no hay comparativa: solo se rompe. */
  atacante?: "FUE" | "CCK" | "INT";
  /** Resistencia de lo que lo retiene, si se puede romper a golpes. */
  resistencia?: string;
  /** «Con fuerza bruta»: su Fuerza contra esa Resistencia. */
  bruta?: true;
}
export const AGARRES: Record<string, Agarre> = {
  // Kōshoku No Sōjutsu: un arma grande que lo deja clavado (armas-turno.ts).
  BUKI203E: { atacante: "FUE" },
  NAGA002R: { atacante: "FUE" },
  TENB002R: { atacante: "FUE" },
  TOKA002R: { atacante: "FUE" }, // Kara Hasamu, si sostiene la presa
  DOKA201E: { atacante: "CCK" },
  DOKA301E: { atacante: "CCK" },
  KUJA201E: { atacante: "CCK", resistencia: "CCKx1" },
  OTEN202E: { resistencia: "CCKx1" },
  // Koshi Tandan (cuerpo-ajeno.ts): sellado en el lienzo; solo desde fuera.
  EMAK302E: { resistencia: "CCKx1" },
  // Kamu de la bestia Kujaku e Iwazaru (seres.ts): dos turnos como mucho.
  "SER:KUJA003R:KAMU": { atacante: "CCK" },
  SHII301E: { atacante: "CCK" },
  // La red y la seda de las arañas y la goma de los Kazan (Ivan, 30-12-2026: «Agarre ya es inmovilizar»).
  INAR003R: { atacante: "CCK" },
  INAR302E: { atacante: "CCK" },
  KAZA001R: { atacante: "CCK" },
  // Nanoshibari: la tela lo momifica; el Chakra que le drena dura lo mismo.
  MAKI202E: { atacante: "CCK" },
  // Suirō (agua.ts): control físico sin comparativa propia, la de las normas (13.8).
  // Sabaku Kyū y Ryūsa Bakuryū (satetsu.ts).
  JIKI301E: { atacante: "CCK" },
  JIKI302E: { atacante: "CCK" },
  SUIT301E: { atacante: "INT", resistencia: "CCK/2" },
  // Moguragakure con Shinjūzanshu (DOTO303E): enterrado hasta el cuello, con la Resistencia del Rocoso.
  [MOGURA]: { resistencia: "CCK/2", bruta: true },
};

export const presaDe = (p: Participante): EfectoActivo | undefined => p.efectos.find((e) => e.nombre === "Inmovilización" && !!e.origen && !!AGARRES[e.origen]);

/** Tras el golpe: quién lo tiene, con qué se suelta y qué más le hace. */
export function apresar(atq: Participante, obj: Participante, t: TecnicaLanzada, r: ResultadoAtaque): string | null {
  const a = AGARRES[t.id];
  const e = a && r.receptor === obj.nombre ? obj.efectos.find((x) => x.nombre === "Inmovilización" && r.efectos.includes(x)) : undefined;
  if (!a || !e) return null;
  obj.efectos = obj.efectos.filter((x) => x === e || !(x.nombre === "Inmovilización" && x.origen === t.id));
  const kongou = t.id === "DOKA201E" && materialDe(atq)?.nombre === "Kongou";
  e.origen = t.id;
  e.tecnica = t.nombre;
  e.lanzador = atq.nombre;
  e.compara = kongou ? undefined : a.atacante;
  if (a.bruta) e.bruta = true;
  if (t.id === MOGURA) {
    // Sale a la superficie y él se queda dentro: ya no depende de que siga bajo tierra.
    delete e.de;
    e.tecnica = "Shinjūzanshu";
    desactivarMantenida(atq, t.id);
  }
  const formula = kongou ? "CCKx1" : a.resistencia;
  if (formula) e.vida = calcularFormula(formula, atributosEnCombate(atq)) ?? 0;
  // Sabaku Kyū: la Resistencia de la Prisión, con sus mejoras.
  const prision = valorDe(t.efectos, /^de resistencia de la prision$/);
  if (prision) e.vida = prision;
  // El daño por turno de Kubire y el de Kakusei Seikaku con Kongou duran mientras siga atrapado.
  for (const x of obj.efectos)
    if ((t.id === "KUJA201E" || t.id === "DOKA301E") && x.nombre === "Daño por Turno" && x.origen === t.id) {
      x.turnos = null;
      x.mientras = "Inmovilización";
    }
  if (t.id === "MAKI202E") for (const x of obj.efectos) if (x.nombre === "Chakra drenado" && r.efectos.includes(x)) x.mientras = "Inmovilización";
  if (e.turnos !== null) for (const x of obj.efectos) if (x.nombre === "Daño por Turno" && r.efectos.includes(x)) x.mientras = "Inmovilización";
  const asfixia = t.id === "NAGA002R" && t.nivel >= 3;
  if (asfixia) {
    obj.efectos = obj.efectos.filter((x) => !(x.nombre === "Reducción de Fuerza" && x.origen === t.id));
    aplicarEfecto(obj, { nombre: "Reducción de Fuerza", valor: 10, nivel: null, turnos: null, origen: t.id, tecnica: t.nombre, mientras: "Inmovilización" });
  }
  return `${obj.nombre} queda apresado por ${e.tecnica}${asfixia ? " y se asfixia: −10 de Fuerza" : ""}. ${comoSeSuelta(e)}`;
}

export function comoSeSuelta(e: EfectoActivo): string {
  const lucha = e.bruta ? `se suelta con resistir_control y liberandose (control físico) si su Fuerza llega a ${e.vida}` : e.compara ? `se suelta con resistir_control y liberandose (control físico): su Fuerza contra ${e.compara === "FUE" ? "la Fuerza" : e.compara === "INT" ? "la Inteligencia" : "el Control de Chakra"} de ${e.lanzador}${e.valor ? ` ${e.valor > 0 ? "+" : "−"}${Math.abs(e.valor)}` : ""}, y él +10 por turno atrapado` : "";
  const rompe = e.vida !== undefined ? `${lucha ? "o " : ""}lo sueltan rompiendo lo que lo retiene (objetivo «presa de ${e.lanzador}», ${e.vida} de Resistencia)` : "";
  const s = [lucha, rompe].filter(Boolean).join(", ");
  return `${s[0]!.toUpperCase()}${s.slice(1)}.`;
}

/** Por qué no vale este intento de liberarse, o null. */
export function motivoLiberarse(a: Participante, o: Participante): string | null {
  const parado = motivoAlterado(o);
  if (parado) return parado;
  const e = presaDe(o);
  const sin = o.efectos.find((x) => x.nombre === SIN_SALIDA);
  if (!e && sin) return `${o.nombre} no puede salir por sí mismo del genjutsu de ${a.nombre}: le quedan ${sin.turnos} turnos.`;
  if (!e) return motivoNoSeLibera(o);
  if (e.lanzador !== a.nombre) return `A ${o.nombre} lo tiene apresado ${e.lanzador}: pásalo como atacante.`;
  return e.compara || e.bruta ? null : `${o.nombre} no puede liberarse solo de ${e.tecnica}. ${comoSeSuelta(e)}`;
}

/** «presa de Ren»: por quien agarra o por quien está atrapado. */
export function objetivoPresa(c: Combate, nombre: string): { dentro: Participante; presa: EfectoActivo } | null {
  const de = /^(?:la\s+)?presa\s+de\s+(.+)$/i.exec(nombre.trim())?.[1]?.trim().toLowerCase();
  if (!de || buscarParticipante(c, nombre)) return null;
  for (const p of c.participantes) {
    const presa = presaDe(p);
    if (presa?.vida !== undefined && (presa.lanzador?.toLowerCase() === de || p.nombre.toLowerCase() === de)) return { dentro: p, presa };
  }
  return null;
}

/** Atacar lo que lo retiene desde fuera: a 0 de Resistencia, queda libre. */
export function atacarPresa(
  c: Combate,
  nombreAtacante: string,
  x: { dentro: Participante; presa: EfectoActivo },
  opciones: { tecnica?: string; respuesta?: string },
): ResultadoAtaque | { motivo: string } {
  const a = buscarParticipante(c, nombreAtacante);
  if (!a) return { motivo: `«${nombreAtacante}» no está en el combate.` };
  return conPendiente<ResultadoAtaque>(c, a, x.dentro, opciones, () => {
    const t = a.ultima;
    if (!t) return { motivo: `${a.nombre} no ha lanzado ninguna técnica: primero usar_tecnica o tecnica_npc.` };
    const nada = { daño: 0, receptor: null, efectos: [] };
    const lejos = noLlega(c, a, x.dentro, t, posicionEntre(c, a, x.dentro));
    if (lejos) return { resumen: lejos, ...nada };
    const clave = `presa de ${x.presa.lanzador}`;
    const dados = t.golpesDados?.[clave] ?? 0;
    if (dados >= (t.golpes ?? 1)) return { motivo: `${t.nombre} ya la ha golpeado.` };
    t.golpesDados = { ...t.golpesDados, [clave]: dados + 1 };
    const daño = dañoDe(t);
    x.presa.vida = Math.max(0, x.presa.vida! - daño);
    const rota = x.presa.vida <= 0;
    if (rota && x.presa.nombre === PETRIFICADO) romperPiedra(x.dentro);
    else if (rota) liberar(x.dentro);
    return { resumen: `${t.nombre} golpea lo que retiene a ${x.dentro.nombre} (${x.presa.tecnica}) con ${daño} de daño: ${rota ? "se rompe y queda libre" : `le quedan ${x.presa.vida} de Resistencia`}.`, ...nada };
  });
}
