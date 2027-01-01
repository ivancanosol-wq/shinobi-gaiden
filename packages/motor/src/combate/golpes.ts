/**
 * Golpe Rápido y Golpe Fuerte fuera del entablado (tecnicas-academia.md; normas 13.4 y 13.7; Ivan, 24-12-2026).
 *
 * - Golpe Rápido como reacción a un jutsu a distancia: si llega a quien lo lanza, el jutsu se
 *   cancela para todos y él recibe el golpe. No vale contra lo que ya estaba en marcha.
 *   Hacen lo mismo las técnicas que interrumpen (interrumpir.ts; Ivan, 25-12-2026).
 * - Golpe Fuerte que da sin que lo paren: el siguiente ataque contra ese rival es sigiloso, con
 *   su tirada (13.6). Dura hasta el final del turno siguiente.
 *
 * Decisiones de Claude: si el rival está lejos, el Golpe Rápido no hace nada; las
 * armas arrojadas no son un jutsu; atacar antes a otro pierde el sigilo del Golpe Fuerte.
 */
import { buscarParticipante } from "./preparar.js";
import { loNotaDentro } from "./explorador.js";
import { sigiloAnte, visionAnte } from "./rastro.js";
import { resolverUltima, type Defensa, type ResultadoAtaque } from "./ataque.js";
import { juntosCon } from "./segundos.js";
import { darSigilo } from "./maniobras.js";
import { esOfensiva } from "../turnos.js";
import { ventajaAlDescubrir } from "./aturdido.js";
import { aQuien, toca, valeContraCategorias } from "../tablas/momento.js";
import { conPendiente, type Combate, type Participante, type Pendiente, type TecnicaLanzada } from "./base.js";
import { motivoNoLoVe } from "./clima.js";
import { busquedaExtra, marcarSorpresa, tiradaSigilo } from "./comparativas.js";
import { sigiloDelHumo } from "./herramientas.js";
import { KAGE_SHURIKEN } from "../armas.js";
import { esCuerpoACuerpo, noLlega, posicionEntre, sigiloPorPosicion } from "./posiciones.js";
import { reduccionDeteccion } from "./preparar.js";
import { chocaComoNinjutsu } from "./choque.js";
import { interrumpe, sePrepara } from "./interrumpir.js";
import { dañoDe } from "./medidores.js";
import { modoArmaDe } from "./resistencias.js";

export const GOLPE_RAPIDO = "TAIJ001R";
export const GOLPE_FUERTE = "TAIJ002R";

/** Un jutsu a distancia recién lanzado: ni golpes, ni armas, ni algo que ya estaba en marcha. */
function seCancela(c: Combate, a: Participante, t: TecnicaLanzada): boolean {
  if (esCuerpoACuerpo(t) || modoArmaDe(t) || t.suelta || t.ola || t.dragon) return false;
  const m = a.mantenidas.find((x) => x.id === t.id);
  return !m || (m.desde ?? c.turno) >= c.turno;
}

/**
 * Con lo que se corta ese jutsu: un Golpe Rápido, una técnica que interrumpe (interrumpir.ts) o, si
 * aún se prepara, un golpe o un arma que le rompa la concentración.
 */
function corta(c: Combate, a: Participante, t: TecnicaLanzada, suya: TecnicaLanzada): "siempre" | "si lo desconcentra" | null {
  if (suya.choque && chocaComoNinjutsu(suya)) return null;
  const fila = suya.id !== GOLPE_RAPIDO ? null : toca("Cortar un jutsu", "Interrumpir", { momento: ["En respuesta", "Al dar"], entablado: false, golpe: { id: suya.id } });
  const golpe = !!fila && valeContraCategorias(fila, [/genjutsu/i.test(t.naturaleza) ? "Genjutsu" : /taijutsu|bukijutsu/i.test(t.naturaleza) ? "Taijutsu" : "Ninjutsu", esCuerpoACuerpo(t) ? "Melee" : "Rango"]);
  if ((golpe || interrumpe(suya)) && seCancela(c, a, t)) return "siempre";
  // El Tsūga o el Nikudan Sensha, aunque ya girara de antes (Ivan, 29-12-2026).
  if (interrumpe(suya) && t.taladro) return "siempre";
  return sePrepara(t) && (interrumpe(suya) || (dañoDe(suya) > 0 && !chocaComoNinjutsu(suya))) ? "si lo desconcentra" : null;
}

/** «o» responde con un Golpe Rápido u otra que corta al jutsu «p» de «a». null si no es el caso: fuera de alcance no hace nada y el jutsu llega (choque.ts). */
export function cancelarConGolpeRapido(
  c: Combate,
  a: Participante,
  o: Participante,
  p: Pendiente,
  opciones: { tecnica?: string; respuesta?: string },
): ResultadoAtaque | { motivo: string } | null {
  const suya = o.reaccion ?? o.ultima;
  const t = p.tecnica;
  const como = suya && corta(c, a, t, suya);
  if (!suya || !como || p.resueltoContra.length || noLlega(c, o, a, suya, posicionEntre(c, o, a))) return null;
  const r = conPendiente(c, a, o, opciones, () => {
    const previa = o.ultima;
    o.ultima = suya;
    try {
      return resolverUltima(c, o.nombre, a.nombre, "ninguna");
    } finally {
      o.ultima = previa;
    }
  });
  if ("motivo" in r) return r;
  if (r.receptor !== a.nombre) {
    // No le da: el jutsu le llega igual (resolverAtaque lo enfrenta sin defensa).
    p.resueltoContra = p.resueltoContra.filter((n) => n !== o.nombre);
    return { ...r, resumen: `${suya.id === GOLPE_RAPIDO ? "El Golpe Rápido" : suya.nombre} de ${o.nombre} no da a ${a.nombre}. ${r.resumen}`, falla: true };
  }
  if (como === "si lo desconcentra" && c.pendientes?.includes(p)) {
    p.resueltoContra = p.resueltoContra.filter((n) => n !== o.nombre);
    return { ...r, resumen: `${r.resumen} ${a.nombre} aguanta la concentración y ${t.nombre} sale.`, falla: true };
  }
  c.pendientes = (c.pendientes ?? []).filter((x) => x !== p);
  a.mantenidas = a.mantenidas.filter((m) => m.id !== t.id);
  return { ...r, resumen: `${o.nombre} golpea a ${a.nombre} antes de que salga ${t.nombre}: el jutsu se cancela para todos. ${r.resumen}` };
}

/** Un Golpe Fuerte que ha dado sin que lo paren. */
export function trasGolpeFuerte(c: Combate, atq: Participante, obj: Participante, t: TecnicaLanzada, defensa: Defensa, perdida: number): string | null {
  if (t.id !== GOLPE_FUERTE || atq === obj) return null;
  const f = toca(GOLPE_FUERTE, "Sumar efectos de Golpe sigiloso", { momento: defensa === "ninguna" && perdida > 0 ? ["Al dar", "Al dar limpio"] : "Al dar", entablado: !!atq.entablado, golpe: { id: t.id } });
  if (!f) return null;
  darSigilo(aQuien(f, atq, obj), obj, f, "Golpe Fuerte", c.turno);
  return `${obj.nombre} pierde de vista a ${atq.nombre} un instante: su siguiente ataque contra ${obj.nombre} es sigiloso (el motor tira el Sigilo solo).`;
}

/** Antes de resolver el siguiente ataque de quien dio un Golpe Fuerte: la tirada de Sigilo contra Sigilo. */
export function sigiloTrasGolpeFuerte(c: Combate, atq: Participante, obj: Participante, defensa: Defensa): string | null {
  const g = atq.trasGolpeFuerte;
  if (!g || defensa === "fuera_de_alcance") return null;
  delete atq.trasGolpeFuerte;
  // Si ya se había ocultado con un Hide, vale esa tirada.
  if ((g.contra && g.contra !== obj.nombre) || c.turno > g.hasta || obj.sorpresa?.de === atq.nombre) return null;
  return tirarSinVerse(c, atq, obj, "Tras el Golpe Fuerte");
}

/** Kage Shuriken: el segundo lanzamiento va oculto en la sombra del primero. */
export function sigiloDeKageShuriken(c: Combate, atq: Participante, obj: Participante, t: TecnicaLanzada, defensa: Defensa): string | null {
  if (t.id !== KAGE_SHURIKEN || defensa === "fuera_de_alcance" || obj.sorpresa?.de === atq.nombre || atq === obj || t.vistaPor?.includes(obj.nombre)) return null;
  t.vistaPor = [...(t.vistaPor ?? []), obj.nombre];
  return tirarSinVerse(c, atq, obj, "Oculto en la sombra del primer lanzamiento");
}

/** Ichi-Ni, o el ataque que sigue a una finta o a un Kawarimi (maniobras.ts). */
export function sigiloDeManiobra(c: Combate, atq: Participante, obj: Participante, t: TecnicaLanzada, defensa: Defensa): string | null {
  if (!t.sigilosa || defensa === "fuera_de_alcance" || obj.sorpresa?.de === atq.nombre || atq === obj || t.vistaPor?.includes(obj.nombre) || (t.soloContra && t.soloContra !== obj.nombre)) return null;
  t.vistaPor = [...(t.vistaPor ?? []), obj.nombre];
  return tirarSinVerse(c, atq, obj, t.sigilosa, t.sigiloDeMas);
}

/**
 * Kawamawari (DEFE103E): «si su contraataque ocurre en el mismo instante en que evade, es sigiloso».
 * El mismo instante es el mismo segundo, y el contraataque, lo que lanza contra quien le atacaba.
 */
export function sigiloDeKawamawari(c: Combate, atq: Participante, obj: Participante, t: TecnicaLanzada, defensa: Defensa): string | null {
  if (defensa === "fuera_de_alcance" || !esOfensiva(t) || obj.sorpresa?.de === atq.nombre || t.vistaPor?.includes(obj.nombre)) return null;
  const x = c.pendientes?.find((y) => y.tecnica === t);
  if (!x || !juntosCon(c, x).some((y) => y.atacante === obj.nombre && y.evadidoEnElSitio?.includes(atq.nombre))) return null;
  t.vistaPor = [...(t.vistaPor ?? []), obj.nombre];
  return tirarSinVerse(c, atq, obj, "Kawamawari");
}

/** La tirada de Sigilo de lo que va oculto sin un Hide, una vez por rival. */
export const sigiloDelGolpe = (c: Combate, atq: Participante, obj: Participante, t: TecnicaLanzada, defensa: Defensa): string | null =>
  sigiloDeManiobra(c, atq, obj, t, defensa) ?? sigiloDeKawamawari(c, atq, obj, t, defensa) ?? sigiloTrasGolpeFuerte(c, atq, obj, defensa) ?? sigiloDeKageShuriken(c, atq, obj, t, defensa);

/** La misma, antes de que el objetivo pague su defensa: si no lo ve venir, no la gasta. */
export function sigiloSinHide(c: Combate, x: Pendiente, obj: Participante): string | null {
  const atq = buscarParticipante(c, x.atacante);
  if (!atq) return null;
  const previa = atq.ultima;
  atq.ultima = x.tecnica;
  try {
    return sigiloDelGolpe(c, atq, obj, x.tecnica, "ninguna");
  } finally {
    atq.ultima = previa;
  }
}

/** Un Agarre, o cualquier control, también es «el siguiente ataque» tras un Golpe Fuerte: gasta su sigilo (Ivan, 1-1-2027). */
export function gastarSigiloDelGolpeFuerte(atq: Participante, obj: Participante): void {
  const g = atq.trasGolpeFuerte;
  if (g && (!g.contra || g.contra === obj.nombre)) delete atq.trasGolpeFuerte;
}

function tirarSinVerse(c: Combate, atq: Participante, obj: Participante, como: string, deMas = 0): string {
  const r = tiradaSigilo(
    sigiloAnte(c, obj, atq, deMas + sigiloPorPosicion(c, atq, obj).valor + sigiloDelHumo(c, atq)),
    reduccionDeteccion(obj, c.turno, atq) + loNotaDentro(obj),
    undefined,
    Math.max(0, obj.cuerpoActual.sigilo - visionAnte(c, obj, atq)) + ventajaAlDescubrir(obj, true, { c, o: atq }).valor,
  );
  const visto = !motivoNoLoVe(c, obj, atq) && (r.detectada || busquedaExtra(obj, c.turno, r.oculto, r.sigiloBusca).detectada);
  if (!visto) marcarSorpresa(c, atq.nombre, obj.nombre, Math.max(1, r.oculto - r.busca));
  return `${como}, ${atq.nombre} ataca sin que se le vea venir: Sigilo ${r.oculto} contra ${r.busca}, ${visto ? `${obj.nombre} lo ve` : `${obj.nombre} no lo ve y no puede defenderse de ese golpe`}.`;
}
