/**
 * Combate: técnicas de los clanes de NPC con mecánica propia que encajan en los patrones del motor
 * (22-12-2026). Los números salen de su texto en `tecnicas-npc.md`:
 * - Rakanken (RAKA101B): cambia Control de Chakra por Resistencia o Fuerza, y la pasiva Rakan resta 5
 *   a cada Taijutsu. Shishi Gekko (RAKA201E): desvía un Taijutsu si gana en Fuerza (defensa «reflejo»).
 * - Bakuonpa (SUZU101E): empuja hasta sacar de los 15 m y deja menos Resistencia.
 * - Suto Rakki y Houshoku Bakemono (IZUN301E): evade sola la siguiente ofensiva; devora un ninjutsu.
 * - Koya Kahi (NAGA203E): quita Veneno, Quemadura y Sangrado.
 * - Tenrou (TENR102E): el sello daña cada vez que la víctima gasta Chakra. Tenrou Tensei: da la vida
 *   por alguien caído, que se levanta con la mitad de su Vida y el Chakra que le quedaba al usuario.
 * - Butou-Ka (SHII002R): a un solo aliado. Sousai No Ne (SHII203E): anula los genjutsus del campo.
 *
 * Decisiones de Claude: la Resistencia del Rakanken resta a cada golpe, como la de los materiales de
 * Dōka, y la que quita Bakuonpa suma a cada golpe que recibe; Shishi Gekko también desvía Taijutsu de
 * nivel 0; mantener otra técnica no rompe la postura de Suto Rakki, pero lanzar una sí; la Quemadura
 * es la Lesión del motor.
 */
import { esGenjutsu, quitarIlusiones } from "./ilusiones.js";
import type { EfectoCalculado } from "../pasivas.js";
import { aplicarEfecto, estaInconsciente, perderVida, quitarEfecto, RESTA_LESION, type ResultadoAtaque } from "./ataque.js";
import { ILUSION, salirDeIlusion } from "./babas.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { esNinjutsu } from "./comparativas.js";
import { anularIlusiones } from "./cuerpo-ajeno.js";
import { dañoDe } from "./medidores.js";
import { distanciaPlana } from "./posiciones.js";
import { atributosEnCombate, delBandoPJ, ganaComparativa, normal, valorDe } from "./preparar.js";
import { aliadosDeGenbusou } from "./seres.js";
import { modoArmaDe } from "./resistencias.js";
import { desactivarMantenida } from "./tecnicas.js";

export const RAKANKEN = "RAKA101B";
export const SHISHI_GEKKO = "RAKA201E";
const GATO = "IZUN301E";
const TENROU = "TENR102E";
const SOUSAI = "SHII203E";
const NAGAI_KUGI = "IZUN001R";
/** Lo que resta la pasiva Rakan a cada Taijutsu. */
export const PASIVA_RAKAN = 5;

const esForma = (t: Pick<TecnicaLanzada, "id" | "variante">, id: string, v: string) => t.id === id && normal(t.variante ?? "").trim() === normal(v);
/** El nivel del árbol, si la ficha lo dice; si no, el de la propia técnica. */
const nivelDe = (t: TecnicaLanzada) => Math.max(t.nivel, t.nivelArbol ?? 0);

// ---- Rakanken: «[MCCK] a Resistencia» o «a Fuerza», según el nivel del árbol ----

const NIVELES_RAKAN = [
  { nivel: "", valor: 5, turno: 10 },
  { nivel: " 1", valor: 10, turno: 10 },
  { nivel: " 3", valor: 15, turno: 15 },
  { nivel: " 4", valor: 20, turno: 15 },
  { nivel: " 5", valor: 30, turno: 25 },
];
const FORMAS_RAKAN = [
  { nombre: "Armadura", da: "Daño recibido menos" },
  { nombre: "Lanza", da: "Fuerza" },
].flatMap((f) => NIVELES_RAKAN.map((n) => ({ nombre: `${f.nombre}${n.nivel}`, efecto: `${n.valor} de ${f.da} - ${n.valor} de Control de Chakra de menos`, turno: n.turno })));
export const EFECTO_RAKANKEN = FORMAS_RAKAN.map((f) => `${f.efecto} (${f.nombre})`).join(" - ");
export const COSTE_RAKANKEN = FORMAS_RAKAN.map((f) => `25 de Chakra (${f.nombre}) · ${f.turno} de Chakra por turno (${f.nombre})`).join(" · ");

// ---- Al lanzarlas ----

/** Butou-Ka: «un aliado baila siempre al son». El primero que nombre el narrador o, si no, el primero de su bando. */
export function aliadosDeTecnica(c: Combate | undefined, p: Participante, t: TecnicaLanzada, aliados?: Participante[]): Participante[] | undefined {
  // Genbusou Kyoku refuerza a los Doki de quien toca (seres.ts).
  const doki = aliadosDeGenbusou(c, p, t);
  if (doki) return doki;
  if (t.id === NIJI) return [(aliados ?? []).find((x) => x !== p) ?? p];
  if (t.id !== "SHII002R") return aliados;
  const uno = (aliados ?? (c?.participantes ?? []).filter((x) => !x.escapado && delBandoPJ(c!, x) === delBandoPJ(c!, p))).find((x) => x !== p);
  if (!uno) t.efectos = [];
  return uno ? [uno] : undefined;
}

export function lanzarDeClanNPC(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  const notas: string[] = [];
  if (t.id.startsWith("RAKA") && !p.resistencias?.taijutsu) p.resistencias = { ...p.resistencias, taijutsu: PASIVA_RAKAN };
  // «Desde el nivel 3 los golpes blancos causan Sangrado».
  if (t.id === NAGAI_KUGI && nivelDe(t) < 3) t.efectos = t.efectos.filter((e) => !/^de sangrado en golpes blancos$/.test(normal(e.tipo).trim()));
  // Lanzar cualquier otra cosa es un gasto intermedio: la postura se pierde.
  const postura = p.efectos.find((e) => e.nombre === POSTURA_GATO);
  if (postura) {
    p.efectos = p.efectos.filter((e) => e !== postura);
    if (!esForma(t, GATO, "Suto Rakki")) notas.push(`${p.nombre} deja la postura de Suto Rakki al usar ${t.nombre}`);
  }
  if (esForma(t, GATO, "Suto Rakki")) {
    p.efectos.push({ nombre: POSTURA_GATO, valor: (c?.turno ?? 0) + 1, nivel: null, turnos: null, origen: GATO, tecnica: "Suto Rakki" });
    notas.push("Suto Rakki: desde el turno siguiente evade sola la próxima ofensiva, si antes no usa ninguna otra técnica");
  }
  if (t.id === SOUSAI && c) notas.push(...anularGenjutsus(c));
  return notas;
}

function anularGenjutsus(c: Combate): string[] {
  const notas: string[] = [];
  for (const p of c.participantes) {
    notas.push(...quitarIlusiones(p));
    const ilusion = p.efectos.find((e) => e.nombre === ILUSION);
    if (ilusion) notas.push(salirDeIlusion(p) ?? `${p.nombre} sale de ${ilusion.tecnica}`);
    notas.push(...anularIlusiones(p));
    if (p.clones) {
      notas.push(`Se desvanecen los clones ilusorios de ${p.nombre}`);
      delete p.clones;
    }
    for (const m of p.mantenidas.filter((x) => x.genjutsu)) {
      desactivarMantenida(p, m.id);
      notas.push(`${m.nombre} de ${p.nombre} se anula`);
    }
  }
  for (const x of (c.pendientes ?? []).filter((y) => esGenjutsu(y.tecnica))) notas.push(`${x.tecnica.nombre} de ${x.atacante} se anula`);
  if (c.pendientes) c.pendientes = c.pendientes.filter((y) => !esGenjutsu(y.tecnica));
  return notas.length ? notas : ["No hay ningún genjutsu en el campo"];
}

// ---- Suto Rakki ----

export const POSTURA_GATO = "Suto Rakki";
/** La siguiente ofensiva que le llegue falla sola, una vez. */
export function evadeComoGato(c: Combate, obj: Participante, t: TecnicaLanzada): string | null {
  const e = obj.efectos.find((x) => x.nombre === POSTURA_GATO);
  if (!e || c.turno < e.valor) return null;
  obj.efectos = obj.efectos.filter((x) => x !== e);
  return `${obj.nombre} evade ${t.nombre} con la postura de Suto Rakki.`;
}

// ---- Defensa «reflejo»: Shishi Gekko y Houshoku Bakemono ----

const devora = (g: TecnicaLanzada) => (g.id === GATO ? valorDe(g.efectos, /^de dano devorado$/) : 0);

/** ¿Es la reacción de una de estas dos? Undefined si no; si lo es, por qué no vale contra `t` o null. */
export function motivoReflejoNPC(obj: Participante, t: TecnicaLanzada): string | null | undefined {
  const g = obj.ultima;
  if (!g) return undefined;
  if (g.id === SHISHI_GEKKO) {
    const max = nivelDe(g) >= 4 ? 3 : 2;
    if (!/taijutsu/.test(normal(t.naturaleza)) || modoArmaDe(t)) return `Shishi Gekko solo desvía Taijutsu; ${t.nombre} no lo es.`;
    return t.nivel > max ? `${t.nombre} es de nivel ${t.nivel}: el Shishi Gekko de ${obj.nombre} desvía hasta el nivel ${max}.` : null;
  }
  const max = devora(g);
  if (!max) return undefined;
  if (!esNinjutsu(t)) return `Houshoku Bakemono solo devora ninjutsu; ${t.nombre} no lo es.`;
  return dañoDe(t) > max ? `${t.nombre} hace ${dañoDe(t)} de Daño: el Bakeneko de ${obj.nombre} devora hasta ${max}.` : null;
}

/** Null si Shishi Gekko pierde la comparativa de Fuerza: el golpe le llega. */
export function reflejarNPC(atq: Participante, obj: Participante, t: TecnicaLanzada): ResultadoAtaque | null {
  const nada = { daño: 0, receptor: null, efectos: [] };
  if (obj.ultima!.id === SHISHI_GEKKO) {
    const [suya, rival] = [atributosEnCombate(obj).FUE, atributosEnCombate(atq).FUE];
    if (ganaComparativa(suya, rival) !== "atacante") return null;
    return { ...nada, resumen: `${obj.nombre} desvía ${t.nombre} con Shishi Gekko (Fuerza ${suya} contra ${rival}): no le toca.` };
  }
  const mitad = Math.floor(dañoDe(t) / 2);
  obj.efectos = obj.efectos.filter((e) => !(e.bono && e.origen === GATO));
  if (mitad) obj.efectos.push({ nombre: "Bono de Daño", valor: mitad, nivel: null, turnos: null, origen: GATO, bono: "ofensivas", usos: 1, tecnica: "Houshoku Bakemono" });
  return { ...nada, resumen: `El Bakeneko de ${obj.nombre} devora ${t.nombre}: su próxima ofensiva hace +${mitad} de Daño.` };
}

// ---- Bakuonpa ----

/** «Empuje fuera de 15 m»: los metros que le faltan para salir. */
export function empujeHastaFuera(de: Participante, a: Participante, efectos: EfectoCalculado[]): number {
  const fuera = valorDe(efectos, /^de empuje hasta fuera$/);
  return fuera ? Math.max(0, Math.round((fuera - (de.pos && a.pos ? distanciaPlana(de.pos, a.pos) : 0)) * 10) / 10) : 0;
}
export const SIN_RESISTENCIA = "Resistencia perdida";

// ---- Tenrou: el sello hexagonal ----

const SELLO_TENROU = "Sello de Tenrou";
export function marcarConTenrou(obj: Participante, t: TecnicaLanzada, r: ResultadoAtaque): string | null {
  if (!esForma(t, TENROU, "Tenrou") || r.receptor !== obj.nombre) return null;
  const por = nivelDe(t) >= 5 ? 100 : 50;
  obj.efectos = obj.efectos.filter((e) => e.nombre !== SELLO_TENROU);
  aplicarEfecto(obj, { nombre: SELLO_TENROU, valor: por, nivel: null, turnos: 3, origen: TENROU, tecnica: t.nombre });
  return `${obj.nombre} lleva el sello de Tenrou 2 turnos: cada vez que gaste Chakra recibe ${por === 100 ? "todo lo gastado" : "la mitad de lo gastado"} como Daño.`;
}
/** Al pagar Chakra: el Daño del sello. Queda en `selloTenrou` para contarlo al lanzar o al cerrar el turno. */
export function quemarPorChakra(p: Participante, coste: number): void {
  const e = p.efectos.find((x) => x.nombre === SELLO_TENROU);
  const daño = e ? Math.floor((Math.max(0, coste) * e.valor) / 100) : 0;
  if (!daño) return;
  perderVida(p, daño);
  p.selloTenrou = (p.selloTenrou ?? 0) + daño;
}
export function avisoDeTenrou(p: Participante): string[] {
  const daño = p.selloTenrou;
  delete p.selloTenrou;
  return daño ? [`El sello de Tenrou quema a ${p.nombre} por usar Chakra: ${daño} de Daño (${p.vida} / ${p.vidaMax} PV)`] : [];
}

/** Lo que cuesta Tenrou Tensei: sin más Chakra que ese no queda nada que dar. */
export const COSTE_TENSEI = 85;
const esTensei = (id: string, variante?: string) => esForma({ id, ...(variante ? { variante } : {}) }, TENROU, "Tensei");
/** «Con todo el chakra restante del usuario y la mitad de su Salud»; ese Chakra, sin pasar del máximo de quien vuelve. */
export const vidaTrasTensei = (restante: number, o: { vidaMax: number; chakraMax: number }) => ({ vida: Math.max(1, Math.floor(o.vidaMax / 2)), chakra: Math.min(o.chakraMax, restante) });

/** «Alguien caído o muerto hace poco», tocándolo; el primero de `aliados`. */
export function motivoTensei(p: Participante, id: string, variante?: string, aliados?: Participante[]): string | null {
  if (!esTensei(id, variante)) return null;
  const o = aliados?.[0];
  if (!o) return "Di en «aliados» a quién resucita Tenrou Tensei.";
  if (o === p || o.invocador) return "Tenrou Tensei resucita a otra persona.";
  if (o.escapado || !estaInconsciente(o)) return `${o.nombre} no está caído ni muerto: Tenrou Tensei no sirve con él.`;
  if (p.chakra <= COSTE_TENSEI) return `A ${p.nombre} no le quedaría Chakra que dar: tiene ${p.chakra} y Tenrou Tensei cuesta ${COSTE_TENSEI}.`;
  const d = p.pos && o.pos ? distanciaPlana(p.pos, o.pos) : 0;
  return d > 2.05 ? `${o.nombre} está a ${Math.round(d * 10) / 10} m: ${p.nombre} tiene que tocarlo (2 m).` : null;
}
/** Quien la usa muere y el caído se levanta, limpio de lo que lo tumbó. Ya se ha cobrado su Chakra. */
export function resucitarConTensei(p: Participante, t: TecnicaLanzada, aliados?: Participante[]): string[] {
  const o = aliados?.[0];
  if (!o || !esTensei(t.id, t.variante)) return [];
  for (const e of [...o.efectos]) quitarEfecto(o, e);
  o.efectos = [];
  o.atrapado = 0;
  for (const k of Object.keys(o.cuerpoActual) as (keyof typeof o.cuerpoActual)[]) if (o.cuerpoActual[k] <= 0) o.cuerpoActual[k] = o.cuerpo[k];
  Object.assign(o, vidaTrasTensei(p.chakra, o));
  delete o.muerto;
  for (const m of [...p.mantenidas]) desactivarMantenida(p, m.id);
  p.vida = 0;
  p.chakra = 0;
  p.muerto = true;
  return [`${p.nombre} da su vida por ${o.nombre}: ${o.nombre} vuelve con ${o.vida} / ${o.vidaMax} PV y ${o.chakra} / ${o.chakraMax} de Chakra, sin heridas ni efectos, y ${p.nombre} muere`];
}

// ---- Niji Shutsugen ----

const NIJI = "HYOT303E";
const ALTAR = "HYOT302E";
/** «Con el altar en el campo, potencia otro jutsu del usuario o de un aliado a menos de 5 m». */
export function motivoNiji(c: Combate, p: Participante, id: string, aliados?: Participante[]): string | null {
  if (id !== NIJI) return null;
  if (!c.participantes.some((x) => delBandoPJ(c, x) === delBandoPJ(c, p) && x.efectos.some((e) => e.origen === ALTAR))) return "Niji Shutsugen necesita el altar Niji Saidan (HYOT302E) en el campo.";
  const a = (aliados ?? []).find((x) => x !== p);
  if (!a) return null;
  if (delBandoPJ(c, a) !== delBandoPJ(c, p)) return `${a.nombre} no es aliado de ${p.nombre}.`;
  const d = a.pos && p.pos ? distanciaPlana(a.pos, p.pos) : 0;
  return d > 5.05 ? `${a.nombre} está a ${Math.round(d * 10) / 10} m: Niji Shutsugen solo llega a un aliado a menos de 5 m.` : null;
}

// ---- Saibou Haishutsu ----

const SAIBOU = "TENB301E";
const SAIBOU_KYUOIN = "TENB302E";
const SIN_ENERGIA = "Energía vital cedida";
/** Cede 50 PV y 10 de cada estadística (sin bajar de 1) hasta que la recupere con Saibou Kyuoin. */
export function cederEnergia(p: Participante, t: TecnicaLanzada): string[] {
  const previa = p.efectos.find((e) => e.nombre === SIN_ENERGIA);
  if (t.id === SAIBOU_KYUOIN && previa) {
    quitarEfecto(p, previa);
    p.efectos = p.efectos.filter((e) => e !== previa);
    return [`${p.nombre} recupera su energía vital: vuelven sus estadísticas`];
  }
  if (t.id !== SAIBOU) return [];
  perderVida(p, valorDe(t.efectos, /^de vida cedida$/));
  if (previa) return [`${p.nombre} cede su carne: ${p.vida} / ${p.vidaMax} PV`];
  const n = valorDe(t.efectos, /^de estadisticas cedidas$/);
  const aumento = Object.fromEntries(Object.entries(p.cuerpoActual).map(([k, v]) => [k, -Math.max(0, Math.min(n, v - 1))]));
  for (const [k, v] of Object.entries(aumento)) p.cuerpoActual[k as keyof typeof p.cuerpoActual] += v;
  p.efectos.push({ nombre: SIN_ENERGIA, valor: n, nivel: null, turnos: null, origen: t.id, tecnica: t.nombre, aumento });
  return [`${p.nombre} cede su carne: ${p.vida} / ${p.vidaMax} PV y −${n} en cada estadística (sin bajar de 1) hasta que recupere su energía vital con Saibou Kyuoin`];
}
/** Cura a otro que no esté caído. */
export function motivoCuraSaibou(u: Participante, o: Participante): string | null {
  if (u.ultima?.id !== SAIBOU) return null;
  if (u === o) return `${u.ultima.nombre} pasa la carne de ${u.nombre} a otro: no se cura a sí mismo.`;
  if (estaInconsciente(o)) return `${u.ultima.nombre} no sirve con ${o.nombre} caído.`;
  const d = u.pos && o.pos ? distanciaPlana(u.pos, o.pos) : 0;
  return d > 2.05 ? `${o.nombre} está a ${Math.round(d * 10) / 10} m: ${u.nombre} tiene que tocarlo (2 m).` : null;
}
/** «Cierra heridas graves». */
export const cierraGraves = (t: TecnicaLanzada | null | undefined): boolean => t?.id === SAIBOU;

// ---- Koya Kahi ----

/** Muda la piel: fuera Veneno, Quemadura (Lesión) y Sangrado, y lo que restaban. */
export function mudarPiel(p: Participante, efectos: EfectoCalculado[]): string[] {
  if (!valorDe(efectos, /^de muda de piel$/)) return [];
  const fuera = p.efectos.filter((e) => e.nombre === "Sangrado" || e.nombre === "Lesión" || (e.nombre === "Daño por Turno" && e.veneno));
  if (!fuera.length) return [];
  p.efectos = p.efectos.filter((e) => !fuera.includes(e));
  for (const e of fuera) {
    quitarEfecto(p, e);
    if (e.nombre === "Lesión") p.cuerpoActual.velocidad = Math.min(p.cuerpo.velocidad, p.cuerpoActual.velocidad + RESTA_LESION[e.nivel!]);
  }
  if (fuera.some((e) => e.nombre === "Sangrado")) p.cuerpoActual.salud = p.cuerpo.salud;
  return fuera.map((e) => (e.veneno ? "Veneno" : `${e.nombre}${e.nivel ? ` ${e.nivel}` : ""}`));
}
