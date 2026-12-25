/**
 * Combate: técnicas de los clanes de NPC que mandan en el cuerpo o la mente de otro (Ivan,
 * 22-12-2026: «está bien todo»). Los números salen de su texto en `tecnicas-npc.md`.
 * - Nitari Ishi (NAGA301E): ilusión. Piernas, torso e inmovilizado del todo; se rompe con un golpe que
 *   le haga más daño que la Inteligencia del lanzador, o liberándose.
 * - Aikou Ishi (NAGA302E): petrifica de verdad. Piernas, torso, brazos y estatua. Acaba si cae el lanzador
 *   o al romper la estatua con [CCKx1] de daño, que no hiere a quien está dentro.
 * - Hebi Aikyou (NAGA103E): control mental de 2 turnos. Quien controla decide; gasta las acciones y el
 *   Chakra de la víctima y nunca va contra su vida.
 * - Shihai No Enshuu (KUJA301E): mueve el cuerpo de quien no puede moverse y ya ha tocado un jutsu Kujaku.
 * - Neko Iki: Sunekosuri (IZUN302E): posee a quien tenga menos Inteligencia; sale con un golpe de [CCKx1].
 * - Genjutsu, Kioku (SHII103E): la víctima olvida una técnica mientras se mantenga.
 * - Hebikimo (NAGA201E): cada serpiente quita 2 turnos 1 acción (brazo) o 1 de movimiento (pierna).
 * - Kai Denpa (SUZU302E): la víctima siente el daño que recibe el usuario. No pierde Vida; si lo sentido
 *   llega a la que tiene, cae inconsciente.
 * - Koshi Tandan (EMAK302E): un turno dibujando y sella a su presa en el lienzo (agarres.ts).
 *
 * Decisiones de Claude: el turno en que llega cuenta como de piernas y el siguiente también, entero; con el torso
 * petrificado solo se lanzan técnicas que no sean de cuerpo ni de armas; la onda de Aikou Ishi,
 * más lenta, cuesta 1 menos de esquivar y tampoco se bloquea; la estatua y el sellado cuentan como
 * caídos para acabar el combate; de Shihai No Enshuu se sale como de un control físico.
 */
import { salirPorDaño } from "./ilusiones.js";
import { compartirNexos } from "./nexo.js";
import { MORPHEO, SHINKAN, callar, dormir, ganaSinComparar, motivoAlterado, motivoVozOSueño } from "./alterados.js";
import { calcularFormula } from "../pasivas.js";
import { aplicarEfecto, estaInconsciente, type ResultadoAtaque } from "./ataque.js";
import type { TipoResistencia } from "./comparativas.js";
import type { Combate, EfectoActivo, Participante, TecnicaLanzada } from "./base.js";
import { atributosEnCombate, buscarParticipante, motivoInmovilizado, normal, valorDe } from "./preparar.js";
import { CONCIENCIA, alVolverEnSi, caerEnSusEfectos } from "./confusion.js";
import { limpiarSinCausa } from "./sangre.js";
import { AGOTADO, margenMental, motivoFutatsu, segundaMente } from "./liberarse.js";
import { SIN_ALIENTO, SUIRO, encerrarEnAgua } from "./agua.js";

const NITARI = "NAGA301E";
export const AIKOU = "NAGA302E";
const HEBI = "NAGA103E";
const SHIHAI = "KUJA301E";
export const SUNEKOSURI = "IZUN302E";
export const KIOKU = "SHII103E";
export const KAI_DENPA = "SUZU302E";
export const KOSHI_TANDAN = "EMAK302E";

export const PETRIFICADO = "Petrificación";
export const CONTROL_MENTAL = "Control Mental";
export const MARIONETA = "Marioneta";
export const POSESION = "Posesión";
export const AMNESIA = "Amnesia";
export const DOLOR = "Dolor ajeno";
export const BRAZO = "Brazo incapacitado";
export const PIERNA = "Pierna incapacitada";
const TURNOS_CONTROL = 2;

/**
 * Pánico (Onitsuki, ONIK203E) y Decaimiento (Senritsu: Menor, SHIJ301E): genjutsus en los que la
 * víctima no puede atacar, pero sí defenderse, también chocando (23-12-2026). Decisión de Claude:
 * los turnos del Decaimiento cuentan enteros desde el siguiente, como los de Hebi Aikyou.
 */
const ONITSUKI = "ONIK203E";
const MENOR = "SHIJ301E";
export const PANICO = "Pánico";
export const DECAIMIENTO = "Decaimiento";
/** Kiriri Kyōsatsu: al revelarse, Confusión según la diferencia de Sigilo. No queda pendiente: también puede atacar. */
const KIRIRI = "TERU103E";

/** Shinkan y Senritsu: Morpheo (alterados.ts). */
const VOZ_Y_SUEÑO = ["ICHI002R", "SHIJ302E"];
const CONTROLES = [NITARI, HEBI, SHIHAI, SUNEKOSURI, KIOKU, KAI_DENPA, ONITSUKI, MENOR, "SUIT301E", ...VOZ_Y_SUEÑO];
const ILUSIONES = [NITARI, KAI_DENPA, ONITSUKI, MENOR, "SHIJ302E"];
/** Va contra alguien aunque no haga daño: se resiste con resistir_control. */
export const esControl = (t: Pick<TecnicaLanzada, "id">): boolean => CONTROLES.includes(t.id);
/**
 * Controles que no hacen daño y que resistir_control resuelve con la comparativa de siempre: Kagemane, Agarre,
 * Sōtaishiki, Genmongan, Kanshō Tomoe y Shintenshin. Ocupan su segundo y hay que resolverlos, como un ataque.
 */
const SUJETAN = ["NARA101B", "TAIJ003R", "YIN001R", "YIN002R", "UCHI002R", "YAMA101B"];
export const sujeta = (t: Pick<TecnicaLanzada, "id">): boolean => SUJETAN.includes(t.id);
/** Lo que se enfrenta con resistir_control, si quien la llama no dice cuál. */
export const seResiste = (t: TecnicaLanzada): boolean => esControl(t) || sujeta(t);
export const motivoSoloControl = (t: TecnicaLanzada | undefined): string | null =>
  t && esControl(t) ? `${t.nombre} no es un golpe: resuélvela con resistir_control (tipo ${ILUSIONES.includes(t.id) ? "ilusion" : t.id === SHIHAI || t.id === SUIRO ? "control_fisico" : "control_mental"}).` : null;

const de = (p: Participante, nombre: string) => p.efectos.find((e) => e.nombre === nombre);
const quitar = (p: Participante, e: EfectoActivo) => (p.efectos = p.efectos.filter((x) => x !== e));

// ---- Lo que no deja hacer ----

const FASES = ["", "las piernas", "las piernas y el torso", "las piernas, el torso y los brazos", "todo el cuerpo: es una estatua"];
const ILUSORIAS = ["", "las piernas", "las piernas y el torso", "todo el cuerpo"];
const parte = (e: EfectoActivo) => (e.origen === NITARI ? ILUSORIAS : FASES)[e.valor]!;
const ultimaFase = (e: EfectoActivo) => (e.origen === NITARI ? 3 : 4);

/** Con el torso petrificado aún puede lanzar técnicas que no sean de cuerpo ni de armas. */
export const soloTecnicas = (p: Participante): boolean => de(p, PETRIFICADO)?.valor === 2 && !motivoAlterado(p);

/** Por qué no puede actuar (motivoInmovilizado). Sin `naturaleza`, pregunta por moverse o defenderse. */
export function motivoCuerpoAjeno(p: Participante, naturaleza?: string): string | null {
  const e = de(p, PETRIFICADO);
  if (e && e.valor >= 2) {
    if (e.valor === 2 && naturaleza !== undefined && !/taijutsu|bukijutsu/.test(normal(naturaleza))) return null;
    const sale = e.origen === NITARI ? `Es una ilusión: puede intentar liberarse (resistir_control, ilusion, liberandose) o salir con un golpe de más de ${e.vida} de Daño.` : `Se libra si cae ${e.lanzador}${e.valor >= 4 ? ` o si le rompen la piedra con ${e.vida} de daño` : ""}.`;
    return `${p.nombre} tiene ${e.origen === NITARI ? "la sensación de tener " : ""}de piedra ${parte(e)} (${e.tecnica}): ${e.valor === 2 ? "solo puede lanzar técnicas que no sean de Taijutsu ni de armas" : "no puede moverse ni actuar"}. ${sale}`;
  }
  const m = de(p, MARIONETA);
  return m ? `${m.lanzador} mueve el cuerpo de ${p.nombre} como una marioneta (${m.tecnica}): no puede actuar; solo intentar liberarse con resistir_control (control_fisico, liberandose).` : motivoFutatsu(p);
}

/** Las piernas de piedra no se mueven ni esquivan. */
export function motivoDePiedra(p: Participante): string | null {
  const e = de(p, PETRIFICADO);
  return e ? `${p.nombre} tiene de piedra ${parte(e)} (${e.tecnica}): no puede moverse ni esquivar.` : null;
}

/** Quien lo mueve puede hacerlo aunque él no pueda (Shihai No Enshuu y Sunekosuri con un cuerpo caído). */
export const loMuevenOtros = (p: Participante): boolean => !!de(p, MARIONETA) || !!de(p, POSESION);

/** Quién decide por él, si está bajo control: el jugador no elige entonces nada de su PJ. */
export function motivoControlado(p: Participante): string | null {
  const e = de(p, CONTROL_MENTAL) ?? de(p, MARIONETA) ?? de(p, POSESION);
  return e ? `${e.lanzador} controla a ${p.nombre} (${e.tecnica}): decide lo que hace.` : null;
}
/** «Nunca contra su vida». */
export const motivoContraSuVida = (a: Participante, o: Participante): string | null =>
  a === o && motivoControlado(a) ? `Quien controla a ${a.nombre} no puede hacer que atente contra su propia vida.` : null;

const cuantos = (p: Participante, nombre: string) => Math.min(2, p.efectos.filter((e) => e.nombre === nombre).reduce((n, e) => n + e.valor, 0));
export const brazosPerdidos = (p: Participante): number => cuantos(p, BRAZO);
export const piernasPerdidas = (p: Participante): number => cuantos(p, PIERNA);

/** Con Pánico o Decaimiento no lanza ofensivas, salvo como reacción para chocar con lo que le viene. */
export function motivoNoAtaca(p: Participante, ofensiva: boolean, reaccion = false): string | null {
  const e = ofensiva && !reaccion ? (de(p, PANICO) ?? de(p, DECAIMIENTO)) : undefined;
  const agotado = de(p, AGOTADO);
  if (ofensiva && agotado) return `${p.nombre} está agotado tras ${agotado.tecnica}: este turno solo puede moverse o defenderse.`;
  if (ofensiva && de(p, SIN_ALIENTO)) return `${p.nombre} recupera el aliento tras el Suirō: este turno solo puede moverse o defenderse.`;
  return e ? `${p.nombre} está bajo ${e.tecnica} (${e.nombre}): no puede atacar, solo defenderse, también chocando con un ataque que le venga (reaccion), o liberarse de la ilusión con resistir_control (ilusion, liberandose).` : null;
}

/** Kioku: la técnica olvidada. */
export function motivoOlvidada(p: Participante, id: string): string | null {
  const e = p.efectos.find((x) => x.nombre === AMNESIA && x.olvida === id.toUpperCase());
  return e ? `${p.nombre} no recuerda cómo se hace esa técnica (${e.tecnica} de ${e.lanzador}), mientras ${e.lanzador} la mantenga.` : null;
}

/** Fusionado con Sunekosuri «no puede atacar ni interactuar con los vivos». */
export const motivoEspiritu = (p: Participante, t: TecnicaLanzada | undefined | null): string | null =>
  t && t.id !== SUNEKOSURI && p.mantenidas.some((m) => m.id === SUNEKOSURI) ? `${p.nombre} está fusionado con Sunekosuri: no puede atacar ni tocar a los vivos hasta que lo deje.` : null;

// ---- Al resistir (resistir_control) ----

/** Lo que hace falta para que valga contra este, o null. */
export function motivoControl(a: Participante, o: Participante, t: TecnicaLanzada | null): string | null {
  if (t && VOZ_Y_SUEÑO.includes(t.id)) return motivoVozOSueño(a, o, t);
  if (t?.id !== SHIHAI) return null;
  if (!o.kujaku) return `${t.nombre} solo mueve a quien ya ha tocado un jutsu Kujaku, y a ${o.nombre} no le ha tocado ninguno.`;
  const quieto = estaInconsciente(o) || o.efectos.some((e) => e.nombre === "Parálisis") || !!motivoInmovilizado(o);
  return quieto ? null : `${t.nombre} solo mueve a quien está paralizado, inconsciente o inmovilizado, y ${o.nombre} no lo está.`;
}

/** Sin comparativa, quién gana: Shihai No Enshuu ya exige que no pueda moverse; Sunekosuri entra en un cuerpo inconsciente. */
export const sinComparar = (o: Participante, t: TecnicaLanzada | null): "atacante" | "defensor" | null => (t?.id === SHIHAI || (t?.id === SUNEKOSURI && estaInconsciente(o)) ? "atacante" : ganaSinComparar(o, t));
/** «Si supera su Inteligencia». */
export const comparaInteligencia = (t: TecnicaLanzada | null): boolean => t?.id === SUNEKOSURI;

/** Ha perdido la comparativa: lo que le pasa. No toca `atrapado` salvo en la que inmoviliza. */
export function caerBajoControl(a: Participante, o: Participante, t: TecnicaLanzada | null, tipo?: TipoResistencia): string | null {
  if (t?.id === KIRIRI) {
    const mas = a.cuerpoActual.sigilo - o.cuerpoActual.sigilo;
    const nivel = mas >= 20 ? "crítico" : mas > 0 ? "medio" : "básico";
    o.atrapado = 0;
    aplicarEfecto(o, { nombre: "Confusión", valor: 1, nivel, turnos: null, origen: t.id, tecnica: t.nombre });
    return `El terror deja a ${o.nombre} con Confusión de nivel ${nivel}: Sigilo ${o.cuerpoActual.sigilo}; recupera 1 por turno.`;
  }
  if (!t || !esControl(t)) return tipo && tipo !== "control_fisico" ? caerEnSusEfectos(a, o, t, tipo === "ilusion") : null;
  const atr = atributosEnCombate(a);
  const base = { nivel: null, turnos: null, origen: t.id, tecnica: t.nombre, lanzador: a.nombre };
  const poner = (e: Pick<EfectoActivo, "nombre" | "valor"> & Partial<EfectoActivo>) => {
    o.efectos = [...o.efectos.filter((x) => !(x.nombre === e.nombre && x.origen === t.id)), { ...base, ...e }];
  };
  if (![NITARI, ONITSUKI, MENOR].includes(t.id)) o.atrapado = 0;
  switch (t.id) {
    case SHINKAN:
      return callar(a, o, t);
    case MORPHEO:
      return dormir(a, o, t);
    case SUIRO:
      return encerrarEnAgua(a, o, t);
    case NITARI:
      if (de(o, PETRIFICADO)) return null;
      poner({ nombre: PETRIFICADO, valor: 1, de: a.nombre, vida: atr.INT, reciente: true });
      return `${o.nombre} siente que las piernas se le hacen de piedra: no puede moverse ni esquivar. El turno que viene, igual; después el torso y después todo el cuerpo. Sale con un golpe que le haga más de ${atr.INT} de Daño o liberándose de la ilusión.`;
    case HEBI: {
      const mente = segundaMente(a, o, t, margenMental(a, o), TURNOS_CONTROL + 1);
      if (mente) return mente;
      poner({ nombre: CONTROL_MENTAL, valor: 1, turnos: TURNOS_CONTROL + 1 });
      return `${a.nombre} controla a ${o.nombre} este turno y los 2 siguientes: decide lo que hace, con las acciones y el Chakra de ${o.nombre}, y nunca contra su vida. No puede liberarse antes.`;
    }
    case SHIHAI:
      poner({ nombre: MARIONETA, valor: 1, de: a.nombre });
      return `${a.nombre} mueve el cuerpo de ${o.nombre} (mover), pero no puede hacerle atacar ni usar técnicas, mientras lo mantenga.`;
    case SUNEKOSURI: {
      poner({ nombre: POSESION, valor: 1, de: a.nombre, vida: atr.CCK });
      const caido = estaInconsciente(o) ? ` ${o.nombre} está inconsciente: solo puede moverlo.` : ` Decide lo que hace, con sus acciones y su Chakra, y nunca contra su vida.`;
      return `Sunekosuri posee a ${o.nombre}.${caido} Un golpe de ${atr.CCK} de Daño o más expulsa al espíritu.`;
    }
    case KIOKU:
      if (!t.variante) return null;
      poner({ nombre: AMNESIA, valor: 1, de: a.nombre, olvida: t.variante.toUpperCase() });
      return `${o.nombre} olvida la técnica ${t.variante.toUpperCase()} mientras ${a.nombre} siga tocando.`;
    case ONITSUKI: {
      poner({ nombre: PANICO, valor: 1, de: a.nombre });
      const lento = valorDe(t.efectos, /^de reduccion de velocidad$/);
      if (lento) aplicarEfecto(o, { ...base, nombre: "Reducción de Velocidad", valor: lento, de: a.nombre, mientras: PANICO });
      return `${o.nombre} entra en pánico: solo puede atacar para defenderse, no puede huir de ${a.nombre}${lento ? ` y pierde ${lento} de Velocidad` : ""}, mientras ${a.nombre} lo mantenga o hasta que se libere.`;
    }
    case MENOR: {
      const turnos = Math.max(1, valorDe(t.efectos, /^de turnos de decaimiento$/));
      poner({ nombre: DECAIMIENTO, valor: 1, turnos: turnos + 1, de: a.nombre });
      return `${o.nombre} se siente decaído: no puede atacar, pero sí esquivar y defenderse, este turno y los ${turnos} siguientes, mientras ${a.nombre} siga tocando o hasta que se libere.`;
    }
    default:
      poner({ nombre: DOLOR, valor: 0, de: a.nombre });
      return `${o.nombre} siente desde ahora cada daño que reciba ${a.nombre}, sin perder Vida: si lo sentido llega a la Vida que le queda, cae inconsciente.`;
  }
}

/** De estas no se sale luchando. */
export function motivoNoSeLibera(o: Participante): string | null {
  const e = de(o, CONTROL_MENTAL);
  if (e) return `${o.nombre} no es consciente de que lo controlan: no puede liberarse de ${e.tecnica}; dura 2 turnos.`;
  const p = de(o, POSESION);
  if (p) return `${o.nombre} no puede echar a Sunekosuri solo: hace falta un golpe de ${p.vida} de Daño o más, o que ${p.lanzador} lo deje.`;
  const s = de(o, PETRIFICADO);
  return s?.origen === AIKOU ? `La piedra de ${s.tecnica} es de verdad: ${o.nombre} no puede liberarse solo.` : null;
}

/** Se libera de `a`: fuera lo que duraba mientras siguiera en la ilusión o en el control. */
export function soltarDe(a: Participante, o: Participante): string | null {
  const suyos = o.efectos.filter((e) => e.lanzador === a.nombre && [PETRIFICADO, MARIONETA, AMNESIA, DOLOR, PANICO, DECAIMIENTO, CONCIENCIA].includes(e.nombre) && e.origen !== AIKOU);
  if (!suyos.length) return null;
  o.efectos = o.efectos.filter((e) => !suyos.includes(e));
  limpiarSinCausa(o);
  const vuelve = suyos.map((e) => alVolverEnSi(o, e)).filter(Boolean).map((x) => ` ${x}`).join("");
  return `${o.nombre} se libra de ${suyos.map((e) => e.tecnica).join(", ")}.${vuelve}`;
}
/** La piedra de Aikou Ishi, rota desde fuera: sale ileso. */
export function romperPiedra(p: Participante): void {
  p.efectos = p.efectos.filter((e) => !(e.nombre === PETRIFICADO && e.origen === AIKOU));
}
/** Los que son ilusiones, para lo que anula genjutsus (Sousai No Ne). */
export function anularIlusiones(p: Participante): string[] {
  const suyos = p.efectos.filter((e) => [NITARI, HEBI, KIOKU, KAI_DENPA, ONITSUKI, MENOR].includes(e.origen ?? "") && !e.mientras);
  if (!suyos.length) return [];
  p.efectos = p.efectos.filter((e) => !suyos.includes(e));
  limpiarSinCausa(p);
  p.atrapado = 0;
  return suyos.map((e) => `${p.nombre} se libra de ${e.tecnica}`);
}

// ---- Tras un golpe ----

/** La onda de Aikou Ishi y el golpe que rompe una ilusión o echa a un espíritu. */
export function golpeEnCuerpoAjeno(atq: Participante, obj: Participante, t: TecnicaLanzada, r: ResultadoAtaque, perdida: number): string | null {
  const frases: string[] = [];
  if (r.receptor === obj.nombre) {
    if (t.id.includes("KUJA")) obj.kujaku = true;
    const e = r.efectos.find((x) => x.nombre === PETRIFICADO);
    if (e && obj.efectos.includes(e)) {
      Object.assign(e, { origen: t.id, tecnica: t.nombre, lanzador: atq.nombre, vida: calcularFormula("CCKx1", atributosEnCombate(atq)) ?? 0, reciente: true });
      frases.push(`A ${obj.nombre} se le vuelven de piedra las piernas: no puede moverse ni esquivar. En 2 turnos el torso, después los brazos y después entero. Se libra si cae ${atq.nombre}.`);
    }
  }
  frases.push(salirPorDaño(obj, perdida) ?? "");
  if (perdida > 0) {
    const ilusion = obj.efectos.find((x) => x.nombre === PETRIFICADO && x.origen === NITARI);
    if (ilusion && perdida > (ilusion.vida ?? 0)) {
      quitar(obj, ilusion);
      obj.atrapado = 0;
      frases.push(`El dolor saca a ${obj.nombre} de ${ilusion.tecnica}: vuelve a moverse.`);
    }
    const poseido = de(obj, POSESION);
    if (poseido && perdida >= (poseido.vida ?? 0)) {
      quitar(obj, poseido);
      frases.push(`El golpe expulsa a Sunekosuri del cuerpo de ${obj.nombre}.`);
    }
  }
  return frases.length ? frases.join(" ") : null;
}

/** Aikou Ishi ya completa: lo que se golpea es la piedra. */
export const estatuaDe = (p: Participante): EfectoActivo | undefined => p.efectos.find((e) => e.nombre === PETRIFICADO && e.origen === AIKOU && e.valor >= 4);
export const selladoEnLienzo = (p: Participante): EfectoActivo | undefined => p.efectos.find((e) => e.nombre === "Inmovilización" && e.origen === KOSHI_TANDAN);
/** Ni lucha ni le pueden dar: cuenta como caído para acabar el combate. */
export const fueraPorSello = (p: Participante): boolean => !!estatuaDe(p) || !!selladoEnLienzo(p);

/** Contra la onda de Aikou Ishi solo vale esquivar; al sellado en el lienzo no le llega nada. */
export function motivoContraPiedra(o: Participante, t: TecnicaLanzada | null | undefined, defensa: string): string | null {
  if (defensa === "fuera_de_alcance") return null;
  if (t?.id === AIKOU && (defensa === "choque" || defensa === "bloqueo")) return `${t.nombre} no se puede chocar ni bloquear: petrifica a quien toca. Solo vale esquivarla o apartarse.`;
  const s = selladoEnLienzo(o);
  return s ? `${o.nombre} está sellado en el lienzo de ${s.lanzador}: nada le llega. Para liberarlo, objetivo «presa de ${s.lanzador}».` : null;
}

// ---- Kai Denpa: el dolor compartido ----

/** Lo que pierde quien la mantiene lo sienten sus víctimas (compartirDolor). */
export function apuntarDolor(p: Participante, perdida: number): void {
  if (perdida > 0 && p.mantenidas.some((m) => m.id === KAI_DENPA)) p.dolor = (p.dolor ?? 0) + perdida;
}
export function compartirDolor(c: Combate): string[] {
  const avisos: string[] = [];
  for (const p of c.participantes) {
    const n = p.dolor;
    if (!n) continue;
    delete p.dolor;
    for (const o of c.participantes) {
      const e = o.efectos.find((x) => x.nombre === DOLOR && x.de === p.nombre);
      if (!e || estaInconsciente(o)) continue;
      e.valor += n;
      if (e.valor < o.vida) avisos.push(`${o.nombre} siente ${n} de Daño ilusorio por ${e.tecnica} (lleva ${e.valor}; con ${o.vida} cae inconsciente). No pierde Vida.`);
      else {
        o.efectos = [...o.efectos.filter((x) => x !== e), { nombre: "Inconsciencia", valor: 1, nivel: null, turnos: null, origen: KAI_DENPA, tecnica: e.tecnica }];
        avisos.push(`${o.nombre} siente ${n} de Daño ilusorio por ${e.tecnica}: ya son ${e.valor}, todo lo que aguanta. Cae inconsciente, sin perder Vida.`);
      }
    }
  }
  return avisos;
}

/** Tras cada ataque y al cerrar el turno: la piedra de Aikou Ishi se deshace si cae quien la hizo. */
export function soltarPiedra(c: Combate): string[] {
  const avisos: string[] = [];
  for (const p of c.participantes) {
    const e = p.efectos.find((x) => x.nombre === PETRIFICADO && x.origen === AIKOU);
    const quien = e ? buscarParticipante(c, e.lanzador ?? "") : undefined;
    if (!e || (quien && !estaInconsciente(quien))) continue;
    romperPiedra(p);
    avisos.push(`Al caer ${e.lanzador}, ${p.nombre} deja de ser de piedra.`);
  }
  return avisos;
}

/** Al cerrar el turno: avanza la piedra. */
export function cuerpoAjenoAlFinal(c: Combate): string[] {
  const avisos = [...compartirNexos(c), ...compartirDolor(c), ...soltarPiedra(c)];
  for (const p of c.participantes) {
    const e = de(p, PETRIFICADO);
    if (!e) continue;
    if (e.reciente) delete e.reciente;
    else if (e.valor < ultimaFase(e)) {
      e.valor += 1;
      avisos.push(`${p.nombre} ${e.origen === NITARI ? "cree tener" : "tiene"} de piedra ${parte(e)} (${e.tecnica}).`);
    }
  }
  return avisos;
}
