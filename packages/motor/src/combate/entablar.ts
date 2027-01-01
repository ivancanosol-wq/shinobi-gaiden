/** Combate: entablar (parte de combate.ts, dividido por mecánica el 19-12-2026). */
import type { ModoArma } from "../armas.js";
import { TECNICAS_QUE_CORTAN, VARIANTE_QUE_CORTA } from "../cortes.js";
import { calcularChakra, calcularVida, modificador, type Atributos, type Cuerpo } from "../atributos.js";
import { tirarDado, type Aleatorio } from "../dados.js";
import { calcularFormula, efectosDe, type Atr, type EfectoCalculado } from "../pasivas.js";
import { reglaEspecialidad, type CondicionEsp, type ReglaEspecialidad } from "../especialidades.js";
import type { DatosInvocacion, InvocacionCalculada, FichaJefe } from "../invocaciones.js";
import { conCritico, efectosAlCuerpo, estaInconsciente, recibir, type ResultadoAtaque } from "./ataque.js";
import { type Combate, type Participante, type TecnicaLanzada } from "./base.js";
import { infectar } from "./rinkaichu.js";
import { motivoBlanco } from "./despiste.js";
import { dañoDe } from "./medidores.js";
import { motivoNoEntabla } from "./ninken.js";
import { atributosEnCombate, buscarParticipante, modDe, valorDe } from "./preparar.js";
import { ENTABLADO } from "../tablas/entablado.js";
import { comoEfecto } from "../tablas/lector.js";
import { aQuien, conMatiz, daEstado, esPasivaDeTabla, formulaDeFila, metrosMinimos, toca } from "../tablas/momento.js";
import { AGARRE, ENTABLAR, ICHI_NI, KENSEI, SEKKO, UCHI, UKE, ZUTSU, darSigilo, pararConUke } from "./maniobras.js";
import { desactivarMantenida } from "./tecnicas.js";
import { derribarAlPasar, terrenoDe } from "./gigante.js";
import { finalDeRuta, recortarRuta } from "./ruta.js";
import { cupulaEntre, distanciaEntre, metrosPorSegundo, rutaDe } from "./posiciones.js";

const redondo = (n: number) => Math.round(n * 10) / 10;
// ---------------------------------------------------------------------------
// Entablar Taijutsu (normas 13.5)
// ---------------------------------------------------------------------------

/** Golpe Rápido, Golpe Fuerte y Agarre: lo que hacen aquí sale del estado Entablado (tablas/entablado.ts). */
export const MANIOBRAS = ENTABLADO.golpes.map((g) => g.id);
export const NOMBRE_MANIOBRA: Record<string, string> = Object.fromEntries(ENTABLADO.golpes.map((g) => [g.id, g.nombre]));
/** Piedra, papel o tijera: Golpe Rápido vence a Agarre, Agarre a Golpe Fuerte y Golpe Fuerte a Golpe Rápido. */
export const VENCE_A: Record<string, string> = Object.fromEntries(ENTABLADO.golpes.map((g) => [g.id, ENTABLADO.golpes.find((x) => x.nombre === g.venceA)!.id]));
export const COOLDOWN_ENTABLAR = "ENTABLAR";

/**
 * Resuelve un intercambio de Entablar Taijutsu (normas 13.5) con la última
 * maniobra de cada uno (usar_tecnica o tecnica_npc con Golpe Rápido, Golpe
 * Fuerte o Agarre, con sus mejoras). Comparativa de la técnica + extra (otras
 * técnicas que la suben); quien vence en el piedra, papel o tijera suma
 * [MFUEx1], y también quien ganó el anterior con Agarre. Con la misma maniobra,
 * Golpe Rápido y Golpe Fuerte comparan el daño (tecnicas-academia.md) y Agarre
 * la Fuerza. Empate: se anulan. Quien gana aplica su Taijutsu sin
 * esquiva ni bloqueo, salvo con Uke Nagashi (maniobras.ts). Las maniobras no gastan cooldown mientras dura.
 */
export function entablarTaijutsu(
  c: Combate,
  nombreA: string,
  nombreB: string,
  extra: { a?: number; b?: number } = {},
): (ResultadoAtaque & { comparativas: Record<string, number> }) | { motivo: string } {
  const a = buscarParticipante(c, nombreA);
  const b = buscarParticipante(c, nombreB);
  if (!a) return { motivo: `«${nombreA}» no está en el combate.` };
  if (!b) return { motivo: `«${nombreB}» no está en el combate.` };
  if (a === b) return { motivo: "Hacen falta dos participantes distintos." };
  for (const p of [a, b]) {
    if (estaInconsciente(p)) return { motivo: `${p.nombre} está inconsciente.` };
    const no = motivoNoEntabla(p);
    if (no) return { motivo: no };
    if (!p.ultima || !MANIOBRAS.includes(p.ultima.id)) return { motivo: `${p.nombre} tiene que usar antes Golpe Rápido, Golpe Fuerte o Agarre (TAIJ001R, TAIJ002R, TAIJ003R).` };
    if (p.cooldowns[COOLDOWN_ENTABLAR]) return { motivo: `${p.nombre} rompió un entablado y no puede entablar hasta el turno siguiente (normas 13.5).` };
    if (p.entablado && p.entablado.toLowerCase() !== (p === a ? b : a).nombre.toLowerCase()) return { motivo: `${p.nombre} ya tiene entablado el Taijutsu con ${p.entablado}.` };
  }
  const entabla = toca(ENTABLAR, "Entablar", { momento: "Al cruzarse", entablado: !!a.entablado });
  if (!entabla || daEstado(entabla) !== "Entablado") return { motivo: "Esos dos golpes no entablan Taijutsu (su tabla)." };
  const pend = (c.pendientes ?? []).find((x) => x.atacante === a.nombre && x.tecnica === a.ultima);
  const otro = a.entablado ? null : motivoBlanco(c, a, b.nombre, pend);
  if (otro) return { motivo: otro };
  if ((a.tamano === "gigante") !== (b.tamano === "gigante")) return { motivo: "Un Gigante solo puede Entablar Taijutsu con otro Gigante (normas 14)." };
  // Distancia (normas 13.5; Ivan, 20-12-2026): se mide al resolver, después de que el otro
  // haya reaccionado (alejarse con lo que le quede de movimiento). Alcance: lo que «a», quien
  // entabla, avanza en un segundo (Velocidad/2), y como poco el cuerpo a cuerpo (2 m).
  let acerca = "";
  if (c.mapa && a.pos && b.pos) {
    const d = distanciaEntre(a.pos, b.pos);
    const avanza = toca(ENTABLAR, "Avanzar", { momento: "Al cruzarse", entablado: !!a.entablado });
    const alcance = Math.max(metrosMinimos(ENTABLAR), avanza ? metrosPorSegundo(a, c) : 0);
    if (d > alcance + 0.05) return { motivo: `${b.nombre} está a ${redondo(d)} m de ${a.nombre}: fuera de su alcance para entablar (${redondo(alcance)} m, Velocidad/2; normas 13.5).` };
    const cupula = cupulaEntre(c, a.pos, b.pos);
    if (cupula) return { motivo: `${cupula.nombre} separa a ${a.nombre} de ${b.nombre}: no pueden entablar.` };
    if (d > 2) {
      // Lo que hay en medio se trepa o se rodea (Ivan, 22-12-2026).
      const ruta = rutaDe(c, a, b.pos);
      if (ruta.metros > alcance + 0.05) return { motivo: `Hasta ${b.nombre} hay ${redondo(ruta.metros)} m trepando o rodeando: fuera del alcance de ${a.nombre} para entablar (${redondo(alcance)} m, Velocidad/2; normas 13.5).` };
      const hasta = recortarRuta(ruta, ruta.metros - 1);
      a.pos = finalDeRuta(terrenoDe(c, a), hasta);
      const derriba = derribarAlPasar(c, a, hasta.puntos);
      acerca = `${a.nombre} se lanza sobre ${b.nombre} (${redondo(ruta.metros - 1)} m) y entablan. ${derriba ? `${derriba} ` : ""}`;
    }
  }
  const ta = a.ultima!;
  const tb = b.ultima!;
  const daño = (p: Participante, t: TecnicaLanzada) => (p.tamano === "diminuto" ? Math.floor(dañoDe(t) / 2) : dañoDe(t));
  const suma = (p: Participante, f: string) => calcularFormula(f, atributosEnCombate(p)) ?? 0;
  // Uke Nagashi (Ivan, 1-1-2027: «Paras y luego golpeas»): primero para el golpe del otro y después su
  // Golpe Rápido se compara contra él con su ventaja. Si no lo para entero, no hay ventaja: se compara como siempre.
  const para = (p: Participante, suya: TecnicaLanzada, o: Participante, t: TecnicaLanzada) => (t.finta ? null : pararConUke(c, p, suya, t, daño(o, t), true));
  const paraA = para(a, ta, b, tb);
  const paraB = para(b, tb, a, ta);
  const paradas = [paraA, paraB].filter((x) => x !== null).map((x) => `${x.frase}. `).join("");
  // Su ventaja, solo «Al defenderse».
  const deUke = (p: Participante) => {
    const f = toca(UKE, "a su comparativa", { momento: "Al defenderse", entablado: true });
    return f && conMatiz(f, "En Golpe Rápido encadenado") && f["¿Hasta cuándo?"] === "Siguiente comparativa" ? suma(p, formulaDeFila(f)) : 0;
  };
  const comp = (p: Participante, t: TecnicaLanzada, parado: boolean) => valorDe(t.efectos, /^de comparativa en entablar taijutsu$/) - (t.uke && !parado ? deUke(p) : 0);
  const misma = ta.id === tb.id;
  // Con el mismo golpe no cuentan las mejoras de comparativa; la ventaja de Uke Nagashi, sí.
  const igual = (p: Participante, t: TecnicaLanzada, parado: boolean) =>
    t.id === AGARRE ? atributosEnCombate(p).FUE + valorDe(t.efectos, /^de fuerza$/) : daño(p, t) + (parado ? deUke(p) : 0);
  let va = misma ? igual(a, ta, !!paraA) : comp(a, ta, !!paraA) + (extra.a ?? 0);
  let vb = misma ? igual(b, tb, !!paraB) : comp(b, tb, !!paraB) + (extra.b ?? 0);
  if (VENCE_A[ta.id] === tb.id) va += suma(a, ENTABLADO.ventaja);
  if (VENCE_A[tb.id] === ta.id) vb += suma(b, ENTABLADO.ventaja);
  const ventajaA = !!a.ventajaEntablado;
  const ventajaB = !!b.ventajaEntablado;
  if (a.ventajaEntablado) va += suma(a, ENTABLADO.ventaja);
  if (b.ventajaEntablado) vb += suma(b, ENTABLADO.ventaja);
  for (const p of [a, b]) {
    p.ventajaEntablado = false;
    p.agarradoPor = null;
    // Empieza un entablado: los sellos de otro ya no valen, y su Agarre de dentro no se mantiene.
    if (!p.entablado) delete p.sellos;
    if (p.ultima!.id === AGARRE) desactivarMantenida(p, AGARRE);
    delete p.cadena;
    for (const id of MANIOBRAS) delete p.cooldowns[id];
  }
  a.entablado = b.nombre;
  b.entablado = a.nombre;
  const comparativas = { [a.nombre]: va, [b.nombre]: vb };
  const texto = `${paradas}${paradas ? "Contraataque: " : ""}${a.nombre}, ${NOMBRE_MANIOBRA[ta.id]} (${va}), contra ${b.nombre}, ${NOMBRE_MANIOBRA[tb.id]} (${vb})`;
  if (va === vb) return { resumen: `${acerca}${texto}: empatan y se anulan.`, daño: 0, receptor: null, efectos: [], comparativas };
  const [gana, pierde, t] = va > vb ? [a, b, ta] : [b, a, tb];
  const suya = gana === a ? tb : ta;
  // El golpe que gana ya estaba parado: no llega. Si los dos pararon, lo que llega es el contraataque.
  if ((gana === a ? paraB : paraA) && !(gana === a ? paraA : paraB)) return { resumen: `${acerca}${texto}: el contraataque no entra, y el golpe de ${gana.nombre} ya estaba parado.`, daño: 0, receptor: null, efectos: [], comparativas };
  // Parar le deja contraatacar si su tabla encadena ahí el Golpe Rápido.
  if ((gana === a ? paraA : paraB) && !toca(UKE, "Encadenar Golpe Rápido", { momento: "Al defenderse", entablado: true })) return { resumen: `${acerca}${texto}: ${gana.nombre} para el golpe y no contraataca.`, daño: 0, receptor: null, efectos: [], comparativas };
  if (t.finta) {
    const f = toca(KENSEI, "Sumar efectos de Golpe sigiloso", { momento: "Al ganar", entablado: true, golpe: { id: t.id } });
    if (f) darSigilo(aQuien(f, gana, pierde), pierde, f, "Kensei No Mōi", c.turno);
    const rompe = toca(KENSEI, "Quitar Entablado", { momento: "Al ganar", entablado: true, golpe: { id: t.id } });
    const solo = rompe && !conMatiz(rompe, "Opcional") ? romperEntablado(c, gana.nombre) : null;
    return { resumen: `${acerca}${texto}: gana ${gana.nombre}, pero era una finta (Kensei No Mōi): no hace daño${f ? " y su acción inmediata es sigilosa" : ""}.${solo && "resumen" in solo ? ` ${solo.resumen}` : rompe ? " Si quiere, puede romper ahora el entablado (accion «romper»)." : ""}`, daño: 0, receptor: null, efectos: [], comparativas };
  }
  const uke = (gana === a ? paraB : paraA) ? null : pararConUke(c, pierde, suya, t, daño(gana, t));
  const d = uke ? uke.daño : daño(gana, t);
  // Kansetsu Uchi (TAIJ203E): su Golpe Fuerte ganado con ventaja y limpio causa además Lesión.
  const conVentaja = VENCE_A[t.id] === (gana === a ? tb : ta).id || (gana === a ? ventajaA : ventajaB);
  const filaUchi = gana.especialidades?.includes(UCHI) && esPasivaDeTabla(UCHI) ? toca(UCHI, "Lesión", { momento: uke ? "Al dar" : ["Al dar", "Al dar limpio"], entablado: true, ventaja: conVentaja, golpe: { id: t.id } }) : null;
  const extraEsp = filaUchi ? efectosDe(comoEfecto(filaUchi)!, atributosEnCombate(gana), t.nivel) : [];
  // Zutsū Uchi solo vale fuera del entablado: si el golpe acaba en uno, no marea.
  const efectos = efectosAlCuerpo([...(t.cabeza && !toca(ZUTSU, "Mareo", { momento: ["Al dar", "Al dar limpio"], entablado: true, golpe: { id: t.id } }) ? t.efectos.filter((e) => !/mareo/i.test(e.tipo)) : t.efectos), ...extraEsp], t.id);
  if (t.id === "TAIJ003R") {
    // Sekkō Inyō: un sello en vez de la ventaja.
    const suFila = t.sello || gana.especialidades?.includes(SEKKO) ? toca(SEKKO, "Acumular de Sellos", { momento: "Al ganar", entablado: true, golpe: { id: t.id } }) : null;
    const sello = suFila && (t.sello || !conMatiz(suFila, "Opcional")) ? suFila : null;
    if (sello) gana.sellos = (gana.sellos ?? 0) + suma(gana, formulaDeFila(sello));
    if (!sello || !conMatiz(sello, "En lugar de Ventaja en comparativa")) gana.ventajaEntablado = true;
    pierde.agarradoPor = gana.nombre;
    pierde.agarradoHasta = c.turno + 1;
  }
  if (toca(ICHI_NI, "Encadenar Golpe Fuerte", { momento: "Al ganar", entablado: true, golpe: { id: t.id } })) gana.trasRapido = pierde.nombre;
  const res = conCritico({
    resumen: `${acerca}${texto}: gana ${gana.nombre}${uke ? `; ${uke.frase}` : d ? ` y hace ${d} de daño` : ""}${t.id === "TAIJ003R" ? `; tiene agarrado a ${pierde.nombre} (${t.sello && !gana.ventajaEntablado ? `Sekkō Inyō: ${gana.sellos} sello${gana.sellos! > 1 ? "s" : ""}, sin la ventaja` : "ventaja en la siguiente maniobra"}; no puede romper el entablado hasta que acabe el turno siguiente)` : ""}.`,
    daño: d,
    receptor: pierde.nombre,
    comparativas,
    ...recibir(pierde, d, efectos, undefined, false, true),
  });
  // Rinkaichū: entran también con los golpes del Taijutsu entablado.
  const entran = infectar(c, gana, pierde, t, d);
  return entran ? { ...res, resumen: `${res.resumen} ${entran}` } : res;
}

/** Normas 13.5: si se alejan, el entablado se rompe y los dos tienen 1 turno de cooldown. Con Ichi-Ni (`soloEsteTurno`; Ivan, 1-1-2027), al siguiente ya pueden. */
export function romperEntablado(c: Combate, nombre: string, soloEsteTurno = false): { resumen: string } | { motivo: string } {
  const p = buscarParticipante(c, nombre);
  if (!p) return { motivo: `«${nombre}» no está en el combate.` };
  if (!p.entablado) return { motivo: `${p.nombre} no tiene entablado el Taijutsu.` };
  if (p.agarradoPor) return { motivo: `${p.nombre} está agarrado por ${p.agarradoPor}: no puede romper el entablado (Agarre).` };
  const otro = buscarParticipante(c, p.entablado);
  for (const x of [p, otro]) {
    if (!x) continue;
    x.entablado = null;
    x.ventajaEntablado = false;
    x.agarradoPor = null;
    x.cooldowns[COOLDOWN_ENTABLAR] = 1 + (soloEsteTurno ? 0 : ENTABLADO.cooldown); // lo que queda de este turno y, al alejarse, el siguiente
  }
  return { resumen: `Se rompe el entablado entre ${p.nombre}${otro ? ` y ${otro.nombre}` : ""}: ${soloEsteTurno ? "no pueden volver a entablar este turno" : "1 turno sin poder entablar"}.` };
}
