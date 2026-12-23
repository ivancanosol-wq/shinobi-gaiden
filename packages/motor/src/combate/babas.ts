/**
 * Combate: babas y nubes de las babosas (Ivan, 22-12-2026: «Vale» a las propuestas).
 *
 * - Sansei Ame (INBA201E): una nube que llueve baba inflamable 3 turnos y deja charcos 2 más. Cualquier
 *   Katon que la toque la enciende: [CCK/2] a todos los que estén dentro, sean de quien sean, y se gasta.
 * - Jūyōna Kenshutsu (INBA202E): quien esté dentro al cerrar el turno, si respira, queda envenenado
 *   hasta que lo cure una técnica sanadora; con el 20 % de Vida o menos, inconsciente. Su texto no dice
 *   cuánto dura la nube: 3 turnos, como Sansei Ame (decisión de Claude).
 * - Fushoku-Sei Suraimu (INBA203E): el golpe y, al acabar el turno siguiente, otra vez lo mismo, salvo
 *   que se limpie antes con agua, un Suiton o un Fuuton (huir_o_respirar «limpiar_baba»).
 * - Doku Mizumi (INSA002R) con «Nube persistente»: quien siga dentro al cerrar el turno siguiente se
 *   vuelve a quemar, sea de quien sea (22-12-2026).
 * - Mugon No Namekuji (INBA301E): mientras siga en la ilusión, daño al cerrar cada turno; al salir,
 *   menos Velocidad 2 turnos.
 * - Iryo Kage Bushin (INBA102E): cada clon que toca a alguien le hace su daño y se deshace; los que
 *   quedan pueden atacar los turnos siguientes. Quien destruye uno de cerca también lo toca (clones.ts).
 */
import { COSTE_EXTRA } from "./clima.js";
import { declararSinAccion } from "./aldea.js";
import { dañoDe } from "./medidores.js";
import { aplicarEfecto, dibujoDe, efectosAlCuerpo, estaInconsciente, perderVida, radioDeArea, recibir, type Defensa, type ResultadoAtaque } from "./ataque.js";
import { controlaJugador, type Combate, type EfectoActivo, type Participante, type TecnicaLanzada } from "./base.js";
import { bajoElAguaDe, distanciaEntre, enAgua, type Punto } from "./posiciones.js";
import { delBandoPJ, normal, valorDe } from "./preparar.js";
import { conResistencias, elementoLanzada } from "./resistencias.js";
import { finesDeCono } from "./trayectoria.js";

const JUYONA = "INBA202E";
const FUSHOKU = "INBA203E";
export const CLON_CORROSIVO = "INBA102E";
export const ILUSION = "Ilusión de la babosa";
const TURNOS_NUBE = 3;
const TURNOS_CHARCOS = 2;
/** Jūyōna Kenshutsu: «3 m de alto». */
const ALTO_GAS = 3;

/** «La nube dura 2 turnos» (Doku Mizumi con Nube persistente). */
const PERSISTE = /^la nube dura (\d+) turnos$/;
const ENCENDIDA = /^de dano a todos si se enciende$/;
const TOXINA = /^de toxina por turno a quien la respire$/;
/** Magen: Jinrō (INLO203E; Ivan, 22-12-2026): «al terminar, el enemigo sale dañado y sin fuerzas». */
const PESADILLA = [/^de vida perdida en la ilusion$/, /^de chakra perdido en la ilusion$/] as const;
const ILUSORIO = /^de dano ilusorio por turno$/;

/** Una nube de baba en el campo: la inflamable (con sus charcos) o la tóxica. */
export interface Baba {
  tipo: "inflamable" | "toxica" | "corrosiva";
  /** Corrosiva (Doku Mizumi): Velocidad que quita y sus turnos; el turno en que cae ya ha dado con el golpe. */
  frena?: { valor: number; turnos: number };
  nueva?: boolean;
  de: string;
  tecnica: string;
  origen: string;
  x: number;
  y: number;
  radio: number;
  valor: number;
  /** Turnos que le quedan, con los de los charcos. */
  turnos: number;
}

const esCharco = (b: Baba) => b.tipo === "inflamable" && b.turnos <= TURNOS_CHARCOS;
export const nombreDeBaba = (b: Baba) => (esCharco(b) ? `Charcos de ${b.tecnica}` : b.tecnica);
const dentroDe = (c: Combate, b: Baba) => c.participantes.filter((q) => q.pos && !q.escapado && distanciaEntre(q.pos, b) <= b.radio + 0.05);

/** Al lanzarla: la nube, sobre el rival más cercano (con `centro`, donde diga). */
export function crearBaba(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  const fuego = valorDe(t.efectos, ENCENDIDA);
  const persiste = Number(t.efectos.map((e) => PERSISTE.exec(normal(e.tipo).trim())?.[1]).find((x) => x) ?? 0);
  const valor = fuego || valorDe(t.efectos, TOXINA) || (persiste ? dañoDe(t) : 0);
  if (!c || !valor) return [];
  if (!p.pos) return [`${t.nombre}: sin escenario el motor no sabe dónde está la nube; primero escenario.`];
  const rivales = c.participantes.filter((q) => q.pos && !q.escapado && !estaInconsciente(q) && delBandoPJ(c, q) !== delBandoPJ(c, p));
  const cerca = rivales.sort((a, b) => distanciaEntre(a.pos!, p.pos!) - distanciaEntre(b.pos!, p.pos!))[0];
  const rango = valorDe(t.efectos, /^de rango$/);
  const donde = cerca && (!rango || distanciaEntre(cerca.pos!, p.pos) <= rango + 0.05) ? cerca.pos! : p.pos;
  const lento = persiste ? efectosAlCuerpo(t.efectos, t.id).find((e) => e.nombre === "Reducción de Velocidad") : undefined;
  const b: Baba = { ...(persiste ? { nueva: true, ...(lento ? { frena: { valor: lento.valor, turnos: lento.turnos ?? 2 } } : {}) } : {}), tipo: fuego ? "inflamable" : persiste ? "corrosiva" : "toxica", de: p.nombre, tecnica: t.nombre, origen: t.id, x: donde.x, y: donde.y, radio: radioDeArea(t), valor, turnos: fuego ? TURNOS_NUBE + TURNOS_CHARCOS : persiste || TURNOS_NUBE };
  c.babas = [...(c.babas ?? []).filter((x) => !(x.de === p.nombre && x.origen === t.id)), b];
  const sitio = `una nube de ${b.radio} m alrededor de (${b.x}, ${b.y}) (con centro, donde diga)`;
  if (persiste) return [`${t.nombre}: ${sitio} que dura ${persiste} turnos; quien siga dentro al cerrar el siguiente vuelve a quemarse (${valor} de Daño${lento ? ` y −${lento.valor} de Velocidad` : ""})`];
  return [
    fuego
      ? `${t.nombre}: ${sitio}, ${TURNOS_NUBE} turnos y ${TURNOS_CHARCOS} más en charcos; cualquier Katon que la toque la enciende: ${valor} de Daño a todos los que estén dentro`
      : `${t.nombre}: ${sitio}, ${TURNOS_NUBE} turnos; quien esté dentro al cerrar el turno sin aguantar la respiración queda envenenado, ${valor} por turno, hasta que lo cure una técnica sanadora`,
  ];
}

/** `centro` en usar_tecnica. */
export function moverBaba(c: Combate, p: Participante, t: TecnicaLanzada, punto: Punto): void {
  const b = (c.babas ?? []).find((x) => x.de === p.nombre && x.origen === t.id);
  if (b) Object.assign(b, { x: punto.x, y: punto.y });
}

/** Metros de un punto a un segmento, en el plano. */
function aSegmento(q: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }): number {
  const v = { x: b.x - a.x, y: b.y - a.y };
  const l2 = v.x * v.x + v.y * v.y;
  const k = l2 ? Math.max(0, Math.min(1, ((q.x - a.x) * v.x + (q.y - a.y) * v.y) / l2)) : 0;
  return Math.hypot(q.x - a.x - v.x * k, q.y - a.y - v.y * k);
}

/** ¿Pasa este jutsu por esa zona? Por su área, por su línea o, si llega a `o`, por el camino hasta él. */
export function pasaPorZona(c: Combate, b: { x: number; y: number; radio: number }, a: Participante, o: Participante | undefined, t: TecnicaLanzada, llega: boolean): boolean {
  const cerca = (x: { x: number; y: number }, y: { x: number; y: number }) => aSegmento(b, x, y) <= b.radio + 0.05;
  if (t.tiro) return t.tiro.cono ? finesDeCono(c, t).some((f) => cerca(t.tiro!.desde, f)) : cerca(t.tiro.desde, finDe(c, a, t) ?? t.tiro.hacia);
  const radio = radioDeArea(t);
  if (radio > 0) {
    const centros = t.centros ?? [t.centroUsuario ? a.pos : (t.centro ?? o?.pos)];
    return centros.some((q) => q && distanciaEntre(q, b) <= radio + b.radio + 0.05);
  }
  return llega && !!a.pos && !!o?.pos && cerca(a.pos, o.pos);
}
function finDe(c: Combate, a: Participante, t: TecnicaLanzada): { x: number; y: number } | null {
  const d = dibujoDe(c, a, t, []);
  return d && "hasta" in d ? d.hasta : null;
}

/** Tras resolver un ataque: si él o su choque es un Katon y toca una nube inflamable, estalla. */
export function encenderBabas(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada | null | undefined, defensa: Defensa): string | null {
  if (!c.babas?.some((b) => b.tipo === "inflamable")) return null;
  const choque = defensa === "choque" ? (o.reaccion ?? o.ultima) : null;
  const fuegos = [
    ...(t && elementoLanzada(t).includes("katon") ? [{ a, o, t }] : []),
    ...(choque && elementoLanzada(choque).includes("katon") ? [{ a: o, o: a, t: choque }] : []),
  ];
  const frases: string[] = [];
  for (const b of [...c.babas]) {
    const f = b.tipo === "inflamable" ? fuegos.find((x) => pasaPorZona(c, b, x.a, x.o, x.t, x.t !== t || defensa !== "fuera_de_alcance")) : undefined;
    if (!f) continue;
    c.babas = c.babas.filter((x) => x !== b);
    const partes = dentroDe(c, b).map((q) => {
      const r = recibir(q, b.valor, []);
      return `${q.nombre} ${b.valor} (${r.vidaReceptor} PV)${r.muerte ? ` y, como estaba a 0 PV, muere${q.esPJ ? " (muerte_del_pj)" : ""}` : ""}`;
    });
    frases.push(`${f.t.nombre} enciende ${esCharco(b) ? "los charcos" : "la nube"} de ${b.tecnica}: ${partes.length ? partes.join(", ") : "no había nadie dentro"}.`);
  }
  return frases.length ? frases.join(" ") : null;
}

/** Al cerrar el turno, antes de cobrar los venenos: envenena a quien respira dentro y gasta las nubes. */
export function babasAlFinal(c: Combate): string[] {
  const avisos: string[] = [];
  for (const b of c.babas ?? []) {
    if (b.tipo === "toxica")
      for (const q of dentroDe(c, b).filter((x) => (x.pos!.z ?? 0) <= ALTO_GAS)) {
        const aguanta = q.sinAire !== undefined && q.sinAire !== null;
        if (aguanta || toxinaDe(q)) continue;
        const veneno: EfectoActivo = { nombre: "Daño por Turno", valor: b.valor, nivel: null, turnos: null, origen: b.origen, tecnica: b.tecnica, veneno: true };
        const llega = conResistencias(q, [veneno], { nombre: b.tecnica });
        for (const e of llega) aplicarEfecto(q, e);
        if (llega.length) avisos.push(`${q.nombre} respira el gas de ${b.tecnica}: envenenado hasta que lo cure una técnica sanadora; con el 20 % de Vida o menos cae inconsciente.`);
      }
    if (b.tipo === "corrosiva" && !b.nueva)
      for (const q of dentroDe(c, b)) {
        // Sus turnos cuentan desde el siguiente: este mismo cierre gasta uno.
        const lento: EfectoActivo[] = b.frena ? [{ nombre: "Reducción de Velocidad", valor: b.frena.valor, nivel: null, turnos: b.frena.turnos + 1, origen: b.origen, tecnica: b.tecnica }] : [];
        const r = recibir(q, b.valor, conResistencias(q, lento, { nombre: b.tecnica }));
        avisos.push(`${q.nombre} sigue en la nube de ${b.tecnica}: ${b.valor} de Daño${b.frena ? ` y −${b.frena.valor} de Velocidad` : ""} (${r.vidaReceptor} PV)${r.muerte ? ` y, como estaba a 0 PV, muere${q.esPJ ? " (muerte_del_pj)" : ""}` : ""}.`);
      }
    delete b.nueva;
    b.turnos -= 1;
    if (b.turnos <= 0) avisos.push(`${b.tipo !== "inflamable" ? `La nube de ${b.tecnica} se disipa` : `Los charcos de ${b.tecnica} se secan`}.`);
    else if (b.tipo === "inflamable" && b.turnos === TURNOS_CHARCOS) avisos.push(`Deja de llover la baba de ${b.tecnica}: quedan charcos inflamables ${TURNOS_CHARCOS} turnos.`);
  }
  if (c.babas) c.babas = c.babas.filter((b) => b.turnos > 0);
  return avisos;
}

// ---- Jūyōna: la toxina ----

const toxinaDe = (p: Participante) => p.efectos.find((e) => e.nombre === "Daño por Turno" && e.origen === JUYONA);
/** «Queda inconsciente al bajar al 20 % de Vida o menos». */
export const desmayadoPorToxina = (p: Participante): boolean => !!toxinaDe(p) && p.vida <= p.vidaMax * 0.2;
/** Una técnica sanadora la extrae. */
export function curarToxina(p: Participante): boolean {
  const e = toxinaDe(p);
  if (e) p.efectos = p.efectos.filter((x) => x !== e);
  return !!e;
}

// ---- Fushoku-Sei: limpiarse la baba ----

/** Suiton o Fuuton lanzado este turno: sirve para limpiar la baba corrosiva. */
export function apuntarLimpieza(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (c && /suiton|fuuton/.test(elementoLanzada(t))) p.limpia = c.turno;
  return [];
}

export function limpiarBaba(c: Combate, p: Participante): { resumen: string } | { motivo: string } {
  const e = p.efectos.find((x) => x.nombre === "Daño por Turno" && x.origen === FUSHOKU);
  if (!e) return { motivo: `${p.nombre} no lleva encima baba corrosiva.` };
  const agua = enAgua(c, p.pos) || bajoElAguaDe(c, p);
  const quien = c.participantes.find((q) => q.limpia === c.turno && delBandoPJ(c, q) === delBandoPJ(c, p));
  if (!agua && !quien) return { motivo: `Para limpiarse la baba, ${p.nombre} tiene que estar en agua del escenario, o él o alguien de su bando lanzar este turno un Suiton o un Fuuton.` };
  p.efectos = p.efectos.filter((x) => x !== e);
  return { resumen: `${p.nombre} se limpia la baba corrosiva ${agua ? "en el agua" : `con el jutsu de ${quien!.nombre}`}: no le daña más.` };
}

// ---- Mugon No Namekuji: la ilusión ----

export const esIlusionDeBabosa = (t: TecnicaLanzada) => valorDe(t.efectos, ILUSORIO) > 0 || valorDe(t.efectos, PESADILLA[0]) > 0;

/** Ha perdido la comparativa de ilusión (resistir_control): cae en ella mientras la mantengan. */
export function caerEnIlusion(a: Participante, o: Participante, t: TecnicaLanzada | null): string | null {
  const vida = t ? valorDe(t.efectos, PESADILLA[0]) : 0;
  if (t && vida) {
    const r = recibir(o, vida, []);
    const chakra = Math.min(o.chakra, valorDe(t.efectos, PESADILLA[1]));
    o.chakra -= chakra;
    return `${o.nombre} sale de ${t.nombre} con ${vida} de Daño (${r.vidaReceptor} PV) y ${chakra} de Chakra menos (${o.chakra} / ${o.chakraMax})${r.muerte ? `; estaba a 0 PV y muere${o.esPJ ? " (muerte_del_pj)" : ""}` : estaInconsciente(o) ? ": cae inconsciente" : ""}.`;
  }
  const daño = t ? valorDe(t.efectos, ILUSORIO) : 0;
  if (!t || !daño || o.efectos.some((e) => e.nombre === ILUSION && e.de === a.nombre)) return null;
  const coste = valorDe(t.efectos, /^de coste de chakra en la ilusion$/);
  if (coste) o.efectos.push({ nombre: COSTE_EXTRA, valor: coste, nivel: null, turnos: null, origen: t.id, tecnica: t.nombre, de: a.nombre, mientras: ILUSION });
  o.efectos.push({ nombre: ILUSION, valor: daño, nivel: null, turnos: null, origen: t.id, tecnica: t.nombre, de: a.nombre, alSalir: valorDe(t.efectos, /^de velocidad perdida al salir$/) });
  return `${o.nombre} ${coste ? "cae en" : "siente la lluvia ácida de"} ${t.nombre}: ${daño} de Daño al cerrar cada turno${coste ? ` y sus técnicas cuestan ${coste} de Chakra más` : ""} mientras siga en la ilusión.`;
}

/** Al salir pierde Velocidad 2 turnos enteros. `cerrando`: el turno en curso ya se ha cobrado. */
export function salirDeIlusion(p: Participante, cerrando = false): string | null {
  const e = p.efectos.find((x) => x.nombre === ILUSION);
  if (!e) return null;
  p.efectos = p.efectos.filter((x) => x !== e && x.mientras !== ILUSION);
  if (!e.alSalir) return null;
  aplicarEfecto(p, { nombre: "Reducción de Velocidad", valor: e.alSalir, nivel: null, turnos: cerrando ? 2 : 3, origen: e.origen, tecnica: e.tecnica });
  return `${p.nombre} sale de ${e.tecnica}: −${e.alSalir} de Velocidad 2 turnos.`;
}

/** Al cerrar el turno: el dolor de quien sigue dentro. */
export function ilusionAlFinal(p: Participante): string[] {
  const e = p.efectos.find((x) => x.nombre === ILUSION);
  if (!e || p.vida <= 0) return [];
  perderVida(p, e.valor);
  return [`${p.nombre} sigue en ${e.tecnica}: ${e.valor} de Daño (${p.vida} / ${p.vidaMax} PV).`];
}

// ---- Iryo Kage Bushin: clones que corroen ----

/** Cada clon ataca una vez por turno; el que ya no está, no. */
export function motivoClones(p: Participante, t: TecnicaLanzada | null | undefined): string | null {
  if (t?.id !== CLON_CORROSIVO) return null;
  if (!p.clones?.corrosivo || p.clones.cantidad <= 0) return `A ${p.nombre} no le quedan clones de ${t.nombre}.`;
  const dados = Object.values(t.golpesDados ?? {}).reduce((s, n) => s + n, 0);
  return dados >= (t.golpes ?? 1) ? `Los clones de ${p.nombre} ya han atacado este turno.` : null;
}

/** El clon que toca (o choca) se deshace; si lo esquivan o no llega, sigue en pie. */
export function gastarClon(p: Participante, obj: Participante, t: TecnicaLanzada, defensa: Defensa, r: ResultadoAtaque): string | null {
  if (t.id !== CLON_CORROSIVO || !p.clones?.corrosivo || !(r.receptor === obj.nombre || defensa === "choque")) return null;
  p.clones.cantidad -= 1;
  const quedan = p.clones.cantidad;
  if (quedan <= 0) delete p.clones;
  return `El clon se deshace; ${quedan > 0 ? `le queda ${quedan}` : "no le quedan más"}.`;
}

/** Al empezar un turno: los clones que siguen en pie pueden atacar, sin gastar acción. */
export function clonesDelTurno(c: Combate, respuesta?: string): string[] {
  const avisos: string[] = [];
  for (const p of c.participantes) {
    const k = p.clones;
    if (!k?.corrosivo || !k.barro) continue;
    if (p.escapado || estaInconsciente(p)) {
      delete p.clones;
      continue;
    }
    const suyo = controlaJugador(c, p);
    declararSinAccion(c, p, { ...k.barro, efectos: k.barro.efectos.map((e) => ({ ...e })), golpes: k.cantidad }, respuesta, suyo);
    avisos.push(`${p.nombre} tiene ${k.cantidad} clon${k.cantidad > 1 ? "es" : ""} de ${k.tecnica} en pie: ${suyo ? "si los manda atacar" : "atacan"}, resolver_ataque con tecnica «${CLON_CORROSIVO}», una vez por clon, sin gastar acción${suyo ? "" : " («fuera_de_alcance» si no van a por nadie)"}.`);
  }
  return avisos;
}

/** Son un ataque de este catálogo aunque su daño no vaya en un golpe. */
export const esOfensivaDeBabosa = (t: TecnicaLanzada) => esIlusionDeBabosa(t) || t.efectos.some((e) => e.valor !== null && /^de corrosion el turno siguiente$/.test(normal(e.tipo).trim()));
