/**
 * Los clones despistan (Ivan, 24-12-2026: «si pensamos en puro rol es como algo que despista»; eligió
 * «Tirada para distinguirte»). Quien tiene delante a alguien con clones, sólidos o ilusorios, tira una
 * vez por turno como para descubrir (13.6): 1d20 + Sigilo contra el Sigilo del original. Cada tirada
 * ganada delata a uno de los clones, al azar, y ya no le vuelve a engañar («que solo se vayan delatando
 * conforme pasan las tiradas de sigilo»). Su ataque va al azar contra el original o uno de los clones que
 * aún no se han delatado; cuando no queda ninguno, sabe quién es.
 *
 * - Sharingan: los distingue todos siempre (su texto). El Byakugan no los distingue (Ivan, 18-12-2026):
 *   tira como los demás, sin lo que resta al Sigilo.
 * - Sumi Bunshin: «quien detecte su chakra hace un choque de Control de Chakra para hallar al verdadero».
 *   Lo detecta quien mantenga algo sensorial (lo que resta Sigilo); si gana, los distingue todos.
 * - De un NPC, el motor sortea a quién va el ataque al declararlo (`TecnicaLanzada.blanco`): solo uno al
 *   que le llegue, si su Rango lo dice.
 * - Al jugador no se le dice cuál es el verdadero de un rival: elige él en el mapa, donde todos se llaman
 *   igual y salen con la Vida del original (`nombreALaVista`). Lo que sí se sortea es si da a una ilusión,
 *   que no está en el mapa.
 * - Si al original no se le ve (Hide, un obstáculo, la bruma) y a un clon sí, ese pasa por él: solo cuentan
 *   los que están a la vista («los npcs le tratarán como al original»; Ivan, 24-12-2026).
 *
 * El Ninken transformado en copia de su dueño (INUZ102E) despista igual (Ivan, 25-12-2026); delatado, se ve que es el
 * Ninken. Fundido o caído, no.
 *
 * Si se les pierde de vista, vuelven a engañar (`perderDeVista`; Ivan, 25-12-2026: «si los clones entran en una nube de
 * humo o algo que impida la visión, al salir se reinicie»). Tiene que perderse de vista el clon delatado y, a la vez y
 * cerca, el original u otro sin delatar; mientras no se les vea, tampoco se les puede delatar.
 *
 * Zanzo Bunshin y Gōsuto Daibu no van con tirada: clones.ts.
 *
 * Decisiones de Claude: un área no se despista con las ilusiones (están junto a él); entablado con el
 * original, no hay duda; al sacar clones, un rival se cruza con uno cercano. Tapan el humo y la niebla densa con sitio
 * (no los que llenan todo el campo, de los que no se sale, ni la niebla clara), un obstáculo, la bruma y ocultarse.
 */
import { llevaReinaDe } from "./reina.js";
import { ocultoPara } from "./oculto.js";
import { estaInconsciente, radioDeArea, rectaSiApunta } from "./ataque.js";
import { ventajaAlDescubrir } from "./aturdido.js";
import type { Combate, Participante, Pendiente, TecnicaLanzada } from "./base.js";
import { clonesDe as solidosDe, distingueReplicas, objetivoClon, SHARINGAN, sinTirada, ZANZO } from "./clones.js";
import { BUNRETSU } from "./copias.js";
import { motivoNoLoVe } from "./clima.js";
import { tiradaSigilo } from "./comparativas.js";
import { esOla } from "./ola.js";
import { quienLoRastrea, quienLoSigue } from "./rastro.js";
import { distanciaEntre, obstaculoEntre, rangoDe } from "./posiciones.js";
import { dondeLoEspera, porSegundos } from "./segundos.js";
import { DOJUTSU_VEN, enNube } from "./tecnicas.js";
import { atributosEnCombate, buscarParticipante, delBandoPJ, ganaComparativa, reduccionDeteccion } from "./preparar.js";
import { reduccionVision } from "./tecnicas.js";
import { tirarDado } from "../dados.js";
import type { Punto } from "./ruta.js";

/** A quién va un ataque contra alguien con clones. `ve`: distingue al original. */
export interface Blanco {
  nombre: string;
  /** El original. */
  de: string;
  ve?: true;
  /** Una ilusión del Bunshin No Jutsu: se resuelve con «clon de X». */
  ilusorio?: true;
  nota: string;
}

const SUMI = "EMAK202E";
const BYAKUGAN = ["HYUG101B", "HYUG102B"];
/** Hasta dónde se cruza el original con un clon suyo. */
const SE_CRUZAN = 10;

/** El segundo cuerpo de Bunretsu no engaña: «cualquiera es el original». */
const clonesDe = (c: Combate, o: Participante) => [...solidosDe(c, o).filter((x) => x.invocacion!.clon!.id !== BUNRETSU), ...c.participantes.filter((x) => x.invocador === o.nombre && esNinkenCopia(x) && !estaInconsciente(x))];
const esNinkenCopia = (p: Participante): boolean => !!p.invocacion?.ninken?.copia && !p.invocacion.ninken.fundido;
/** Se ve igual que su dueño: un clon sólido o su Ninken transformado. */
const esReplica = (p: Participante): boolean => !!p.invocacion?.clon || esNinkenCopia(p);

const controlaJugador = (c: Combate, p: Participante) => p.esPJ || !!(p.invocador && buscarParticipante(c, p.invocador)?.esPJ);
/** El original de ese clon, o él mismo. */
export const originalDe = (c: Combate, p: Participante): Participante => (esReplica(p) && p.invocador && buscarParticipante(c, p.invocador)) || p;
export const despista = (c: Combate, o: Participante): boolean => !!o.clones?.cantidad || clonesDe(c, o).length > 0;
const rivales = (c: Combate, a: Participante, o: Participante) => delBandoPJ(c, a) !== delBandoPJ(c, o);
/** Va contra uno: ni proyectil, ni área, ni cono, ni explosión. */
const aUnSolo = (t: TecnicaLanzada) => !t.tiro && !t.forma && !t.explosion && radioDeArea(t) <= 0;
const alrededor = (t: TecnicaLanzada) => !!t.centroUsuario || !!t.ola || esOla(t);

/** Lo que alguien sabe de los clones de otro. */
export interface Delatados {
  /** Turno de la última tirada. */
  turno: number;
  /** Los clones sólidos que ya no le engañan, por su nombre. */
  clones: string[];
  /** Cuántas ilusiones ya no le engañan. */
  ilusiones: number;
  nota: string;
}

/** Yoshi No Ko: «el rastro marca cuál es el verdadero» (Ivan, 26-12-2026). */
const porElRastro = (c: Combate, a: Participante, o: Participante): string | null => {
  const reina = llevaReinaDe(c, a, o);
  if (reina) return `El verdadero ${o.nombre} lleva encima el Insecto Reina de ${reina.nombre}: sus clones no engañan a ${a.nombre}.`;
  const x = quienLoRastrea(c, a, o);
  return x ? `${x.nombre} sigue el rastro del verdadero ${o.nombre}: sus clones no engañan a ${a.nombre}.` : null;
};
/** Los distingue sin tirar: por qué, o null. */
const seguro = (c: Combate, a: Participante, o: Participante): string | null => porElRastro(c, a, o) ??
  (distingueReplicas(a, o, reduccionDeteccion(a, c.turno, o)) ? `${a.nombre} distingue al verdadero ${o.nombre} de sus réplicas de niebla.` : a.mantenidas.some((m) => SHARINGAN.includes(m.id)) ? `${a.nombre} distingue al verdadero ${o.nombre} con el Sharingan.` : a.entablado === o.nombre ? `${a.nombre} tiene entablado al verdadero ${o.nombre}.` : null);

/** ¿`a` tiene a la vista a `x`? Al jugador, lo que sale en su mapa. */
export function aLaVista(c: Combate, a: Participante, x: Participante): boolean {
  if (rivales(c, a, x) && !delBandoPJ(c, x) && x.inadvertido?.posicion) return false;
  if (ocultoPara(a, x)) return false;
  if (controlaJugador(c, a) || !a.pos || !x.pos) return true;
  if (motivoNoLoVe(c, a, x)) return false;
  return a.mantenidas.some((m) => BYAKUGAN.includes(m.id)) || !obstaculoEntre(c, a.pos, x.pos);
}

/** El humo o la niebla densa de un sitio, en medio o con uno de los dos dentro, si `a` no ve a través. */
function nubeEntre(c: Combate, a: Participante, x: Participante): boolean {
  if (!a.pos || !x.pos || quienLoSigue(c, a, x)) return false;
  const ve = new Set<string>([...(a.veEn ?? []), ...a.mantenidas.flatMap((m) => DOJUTSU_VEN[m.id.replace(/:.*$/, "")] ?? [])]);
  const nubes = (c.nubes ?? []).filter((n) => {
    const de = buscarParticipante(c, n.de);
    return (n.centro || n.contorno) && n.tipo !== "niebla_clara" && !ve.has(n.tipo) && !(n.libraBando && de && delBandoPJ(c, de) === delBandoPJ(c, a));
  });
  if (!nubes.length) return false;
  const [p, q] = [a.pos, x.pos];
  const pasos = Math.max(1, Math.ceil(distanciaEntre(p, q) / 0.5));
  return Array.from({ length: pasos + 1 }, (_, i) => i / pasos).some((k) => {
    const pos = { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, z: (p.z ?? 0) + ((q.z ?? 0) - (p.z ?? 0)) * k };
    return nubes.some((n) => enNube(n, { ...x, pos }));
  });
}
/** `a` no puede seguir a `x` con la vista. También para el jugador, aunque su mapa lo enseñe. */
export function tapado(c: Combate, a: Participante, x: Participante): boolean {
  if (!aLaVista(c, a, x) || nubeEntre(c, a, x)) return true;
  if (!a.pos || !x.pos) return false;
  return !!motivoNoLoVe(c, a, x) || (!a.mantenidas.some((m) => BYAKUGAN.includes(m.id)) && !!obstaculoEntre(c, a.pos, x.pos));
}

/** Los clones sólidos y las ilusiones de `o` que todavía engañan a `a`. */
export function sinDelatar(c: Combate, a: Participante, o: Participante): { solidos: Participante[]; ilusiones: number } {
  if (seguro(c, a, o)) return { solidos: [], ilusiones: 0 };
  const d = a.despiste?.[o.nombre];
  return { solidos: clonesDe(c, o).filter((x) => !d?.clones.includes(x.nombre)), ilusiones: Math.max(0, (o.clones?.cantidad ?? 0) - (d?.ilusiones ?? 0)) };
}

/** ¿Sabe quién es el original? Una tirada por turno contra cada uno: si la gana, delata a un clon. */
export function distinguir(c: Combate, a: Participante, o: Participante): { ve: boolean; nota: string } {
  const sin = seguro(c, a, o);
  if (sin) return { ve: true, nota: sin };
  const quedan = () => {
    const q = sinDelatar(c, a, o);
    return q.solidos.length + q.ilusiones;
  };
  const antes = a.despiste?.[o.nombre];
  if (!quedan()) return { ve: true, nota: `${a.nombre} ya sabe cuál es el verdadero ${o.nombre}.` };
  if (antes?.turno === c.turno) return { ve: false, nota: antes.nota };
  const detecta = reduccionDeteccion(a, c.turno, o);
  // Solo se delata a quien se ve; las ilusiones van con el original.
  const todos = sinDelatar(c, a, o);
  const solidos = todos.solidos.filter((x) => !tapado(c, a, x));
  const ilusiones = !tapado(c, a, o) && !sinTirada(o) ? todos.ilusiones : 0;
  if (!solidos.length && !ilusiones && sinTirada(o)) return { ve: false, nota: `${a.nombre} no distingue al verdadero ${o.nombre} de sus ${o.clones!.id === ZANZO ? "imágenes residuales" : "réplicas de niebla"}.` };
  if (!solidos.length && !ilusiones) return { ve: false, nota: tapado(c, a, o) ? `${a.nombre} no ve ni a ${o.nombre} ni a sus clones: no puede distinguirlos.` : `${a.nombre} no tiene a la vista ningún clon de ${o.nombre}.` };
  const sabe: Delatados = { turno: c.turno, clones: antes?.clones ?? [], ilusiones: antes?.ilusiones ?? 0, nota: "" };
  a.despiste = { ...a.despiste, [o.nombre]: sabe };
  let hecho: string;
  let cuenta: string;
  if (detecta > 0 && !o.clones && solidos.every((x) => x.invocacion!.clon?.id === SUMI)) {
    const [suyo, contra] = [atributosEnCombate(a).CCK, atributosEnCombate(o).CCK];
    const gana = ganaComparativa(suyo, contra) === "atacante";
    if (gana) sabe.clones = [...sabe.clones, ...solidos.map((x) => x.nombre)];
    hecho = gana ? `halla al verdadero ${o.nombre}` : `no distingue al verdadero ${o.nombre} de sus clones`;
    cuenta = `Control de Chakra ${suyo} contra ${contra}`;
  } else {
    const resta = a.mantenidas.some((m) => BYAKUGAN.includes(m.id)) ? 0 : detecta;
    const r = tiradaSigilo(o.cuerpoActual.sigilo, resta, undefined, Math.max(0, a.cuerpoActual.sigilo - reduccionVision(a)) + ventajaAlDescubrir(a, false).valor);
    cuenta = `${r.dadoBusca} + ${r.sigiloBusca}${r.criticoBusca ? " + 5" : ""} = ${r.busca} contra ${r.dadoOculto} + ${r.sigilo}${r.criticoOculto ? " + 5" : ""} = ${r.oculto}`;
    if (r.detectada) {
      const n = solidos.length + ilusiones;
      const x = n > 1 ? solidos[tirarDado(n) - 1] : solidos[0];
      if (x) sabe.clones = [...sabe.clones, x.nombre];
      else sabe.ilusiones += 1;
      hecho = `delata a ${x?.nombre ?? `una ilusión de ${o.nombre}`}${quedan() ? "" : ` y ya sabe cuál es el verdadero ${o.nombre}`}`;
    } else hecho = `no distingue al verdadero ${o.nombre} de sus clones`;
  }
  sabe.nota = `${a.nombre} ${hecho} (${cuenta}).`;
  return { ve: !quedan(), nota: sabe.nota };
}

/** Clones nuevos: nadie los ha descubierto todavía. */
export function olvidarClones(c: Combate, o: Participante, nuevos: string[] | "ilusiones"): void {
  for (const p of c.participantes) {
    const d = p.despiste?.[o.nombre];
    if (!d) continue;
    if (nuevos === "ilusiones") d.ilusiones = 0;
    else d.clones = d.clones.filter((n) => !nuevos.includes(n));
  }
}

/**
 * Quien pierde de vista a la vez al original (o a un clon que aún le engaña) y a uno que ya había delatado, y están
 * cerca, deja de saber cuál es cuál. Las ilusiones van con el original. Si es el PJ, el rival y sus clones se cruzan.
 */
export function perderDeVista(c: Combate, cruzarse = false): string[] {
  return c.participantes.flatMap((a) =>
    Object.entries(a.despiste ?? {}).flatMap(([nombre, d]) => {
      const o = buscarParticipante(c, nombre);
      if (!o || (!d.clones.length && !d.ilusiones) || a.escapado || estaInconsciente(a) || o.escapado || estaInconsciente(o) || !rivales(c, a, o) || seguro(c, a, o)) return [];
      const noVe = [o, ...clonesDe(c, o)].filter((x) => tapado(c, a, x));
      const vuelven = noVe.filter((x) => d.clones.includes(x.nombre) && noVe.some((y) => y !== x && !d.clones.includes(y.nombre) && (!x.pos || !y.pos || distanciaEntre(x.pos, y.pos) <= SE_CRUZAN)));
      const ilusiones = !!d.ilusiones && !!o.clones?.cantidad && noVe.includes(o);
      if (!vuelven.length && !ilusiones) return [];
      d.clones = d.clones.filter((n) => !vuelven.some((x) => x.nombre === n));
      if (ilusiones) d.ilusiones = 0;
      // Solo al cerrar el turno: antes hay ataques en el aire que ya van a un sitio.
      if (a.esPJ && cruzarse && vuelven.length && noVe.includes(o)) mezclarse(c, o, noVe);
      return [`${a.nombre} pierde de vista a ${o.nombre} y a sus clones: ya no sabe cuál es cuál, y los que había delatado vuelven a despistarle.`];
    }),
  );
}

const enPie = (c: Combate, b: Blanco) => {
  const p = buscarParticipante(c, b.ilusorio ? b.de : b.nombre);
  return !!p && !p.escapado && !estaInconsciente(p) && (!b.ilusorio || !!p.clones?.cantidad);
};

/** Contra quién va `t`, que apunta a `o` o a un clon suyo. Se sortea una vez por ataque. */
function elegirBlanco(c: Combate, a: Participante, t: TecnicaLanzada, o: Participante): Blanco {
  const de = originalDe(c, o);
  // A propósito, contra un clon que ya ha descubierto.
  if (o !== de && !sinDelatar(c, a, de).solidos.includes(o)) return (t.blanco = { nombre: o.nombre, de: de.nombre, ve: true, nota: `${a.nombre} sabe que ${o.nombre} es un clon.` });
  // Zanzo Bunshin: «al atacar a uno, el usuario decide si ha golpeado a él o a una proyección».
  if (o === de && de.clones?.id === ZANZO && a.entablado !== de.nombre && (aUnSolo(t) || t.tiro)) {
    return (t.blanco = { nombre: `clon de ${de.nombre}`, de: de.nombre, ilusorio: true, nota: `${de.nombre} hace que ${a.nombre} golpee una de sus imágenes residuales (Zanzo Bunshin).` });
  }
  const antes = t.blanco;
  if (antes?.de === de.nombre && !antes.ve && enPie(c, antes)) return antes;
  const d = distinguir(c, a, de);
  const { solidos, ilusiones: falsas } = sinDelatar(c, a, de);
  // Sabe quién es, o va a propósito contra un clon que ya ha descubierto.
  if (d.ve || (o !== de && !solidos.includes(o))) return (t.blanco = { nombre: o.nombre, de: de.nombre, ve: true, nota: d.nota });
  // El jugador ya ha elegido a cuál apunta; un NPC no sabe a cuál.
  const posibles = controlaJugador(c, a) ? [o] : [de, ...solidos].filter((x) => !x.escapado && !estaInconsciente(x));
  const seVen = posibles.filter((x) => aLaVista(c, a, x));
  const cuerpos = seVen.length ? seVen : posibles;
  const rango = rangoDe(t);
  // Donde estarán cuando les llegue, si ha visto declarar su carrera (segundos.ts).
  const donde = (x: Participante) => (porSegundos(c) ? dondeLoEspera(c, a, x) : x.pos);
  const llega = cuerpos.filter((x) => !rango || !a.pos || !x.pos || distanciaEntre(a.pos, donde(x)!) <= rango + 0.05);
  const entre = llega.length ? llega : cuerpos;
  const ilusiones = (aUnSolo(t) || t.tiro) && (cuerpos.includes(de) || controlaJugador(c, a)) ? falsas : 0;
  const n = entre.length + ilusiones;
  const toca = n > 1 ? entre[tirarDado(n) - 1] : entre[0];
  const nombre = toca?.nombre ?? `clon de ${de.nombre}`;
  return (t.blanco = { nombre, de: de.nombre, ...(toca ? {} : { ilusorio: true as const }), nota: `${d.nota} ${t.nombre} va contra ${nombre}.` });
}

/** Una ilusión no está en el mapa: el ataque no lleva línea ni punto. */
function alAire(t: TecnicaLanzada): void {
  delete t.tiro;
  delete t.centro;
}

/** Al declararse, si solo hay un rival posible y tiene clones: a quién va. */
export function blancoAlDeclarar(c: Combate, a: Participante, t: TecnicaLanzada): Blanco | null {
  if (alrededor(t)) return null;
  const hay = c.participantes.filter((p) => !esReplica(p) && !p.escapado && !estaInconsciente(p) && rivales(c, a, p));
  const o = hay[0];
  if (!o || hay.length > 1 || !despista(c, o) || (controlaJugador(c, a) && clonesDe(c, o).length)) return null;
  return elegirBlanco(c, a, t, o);
}

/** `centro` nombra (o señala) a alguien con clones: a quién va de verdad. Con `centro` vacío, no hay punto que fijar. */
export function blancoDelCentro(c: Combate, a: Participante, centro: string): { centro: string; nota?: string } {
  const t = a.ultima;
  if (!t || alrededor(t) || centro.includes(";") || !(c.pendientes ?? []).some((x) => x.tecnica === t)) return { centro };
  const m = /^\s*\(?\s*(-?\d+(?:[.,]\d+)?)\s*[,;]\s*(-?\d+(?:[.,]\d+)?)\s*\)?\s*$/.exec(centro);
  const punto: Punto | null = m ? { x: Number(m[1]!.replace(",", ".")), y: Number(m[2]!.replace(",", ".")) } : null;
  const lejos = (p: Participante) => Math.hypot(p.pos!.x - punto!.x, p.pos!.y - punto!.y);
  const ilusion = objetivoClon(centro);
  const o = punto
    ? c.participantes.filter((p) => p.pos && !p.escapado && rivales(c, a, p) && lejos(p) <= 1).sort((p, q) => lejos(p) - lejos(q))[0]
    : (buscarParticipante(c, centro.trim()) ?? (ilusion ? buscarParticipante(c, ilusion) : undefined));
  if (!o || !rivales(c, a, o) || !despista(c, originalDe(c, o)) || (controlaJugador(c, a) && !originalDe(c, o).clones)) {
    delete t.blanco;
    return { centro };
  }
  const b = elegirBlanco(c, a, t, o);
  if (b.ilusorio) {
    alAire(t);
    return { centro: "", nota: b.nota };
  }
  if (aUnSolo(t) && !rectaSiApunta(t)) return { centro: "", nota: b.nota };
  return { centro: b.nombre === o.nombre ? centro : b.nombre, nota: b.nota };
}

/** Por qué ese ataque no se resuelve contra ese objetivo, o null. */
export function motivoBlanco(c: Combate, a: Participante, objetivo: string, x: Pick<Pendiente, "tecnica" | "resueltoContra"> | undefined, defensa = "ninguna"): string | null {
  const t = x?.tecnica;
  if (!t || x.resueltoContra.length || alrededor(t) || !aUnSolo(t)) return null;
  const ilusion = buscarParticipante(c, objetivo) ? null : objetivoClon(objetivo);
  const o = buscarParticipante(c, ilusion ?? objetivo);
  if (!o || !rivales(c, a, o)) return null;
  const de = originalDe(c, o);
  // Con Zanzo Bunshin, quien se defiende es que ha elegido ser él.
  if (de.clones?.id === ZANZO && !ilusion && defensa !== "ninguna") return null;
  if (!despista(c, de) || (controlaJugador(c, a) && !de.clones)) return null;
  const b = elegirBlanco(c, a, t, o);
  if (b.ve || (b.ilusorio ? !!ilusion : !ilusion && b.nombre === o.nombre)) return null;
  return `${b.nota} Resuélvelo contra él (resolver_ataque con objetivo «${b.nombre}»).`;
}

/** No va contra el PJ: el atacante ha tomado a un clon por él. */
export const seHaDespistado = (x: Pick<Pendiente, "tecnica">, p: Participante): boolean => {
  const b = x.tecnica.blanco;
  return !!b && !b.ve && b.nombre !== p.nombre && aUnSolo(x.tecnica);
};
/** Contra quién va, para el narrador. */
export const textoBlanco = (x: Pick<Pendiente, "tecnica" | "resueltoContra">): string => {
  const b = x.tecnica.blanco;
  return b && !b.ve && !x.resueltoContra.length && aUnSolo(x.tecnica) ? ` contra ${b.nombre}` : "";
};

// ---- Lo que ve el jugador ----

const engana = (c: Combate, p: Participante): boolean | null => {
  const pj = c.participantes.find((x) => x.esPJ);
  return esReplica(p) && pj && !delBandoPJ(c, p) ? sinDelatar(c, pj, originalDe(c, p)).solidos.includes(p) : null;
};
/** Clon de un rival que el PJ toma por el original. */
export const enganaAlPJ = (c: Combate, p: Participante): boolean => engana(c, p) === true;
/** Clon de un rival que el PJ sabe que lo es. */
export const clonDescubierto = (c: Combate, p: Participante): boolean => !!p.invocacion?.clon && engana(c, p) === false;
/** Mientras no se delaten, todos se llaman como el original; después, «Clon de Ren», «Clon 2 de Ren»… */
export function nombreALaVista(c: Combate, p: Participante): string {
  const e = engana(c, p);
  if (e === null || (!e && !p.invocacion?.clon)) return p.nombre;
  const de = originalDe(c, p).nombre;
  const n = Number(/ (\d+)$/.exec(p.nombre)?.[1] ?? 2) - 1;
  return e ? de : `Clon${n > 1 ? ` ${n}` : ""} de ${de}`;
}
export function textoALaVista(c: Combate, texto: string): string {
  return c.participantes
    .filter((p) => engana(c, p) !== null)
    .sort((p, q) => q.nombre.length - p.nombre.length)
    .reduce((s, p) => s.split(new RegExp(`${p.nombre.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\d)`)).join(nombreALaVista(c, p)), texto);
}
/**
 * Con clones que el PJ no distingue de él: cuántos tiene a la vista, él incluido. 0 si solo ve a uno y
 * aún no ha descubierto a ninguno: no sabe que hay clones.
 */
export function igualesALaVista(c: Combate, o: Participante): number {
  const pj = c.participantes.find((p) => p.esPJ);
  if (!pj || esReplica(o) || delBandoPJ(c, o)) return 0;
  const n = [o, ...clonesDe(c, o).filter((x) => enganaAlPJ(c, x))].filter((x) => aLaVista(c, pj, x)).length;
  return n > 1 ? n : 0;
}

/** Para el narrador: a quiénes no distingue el jugador, cómo ve a los delatados y a qué clones del PJ toman por él los NPC. */
export function avisoDeClones(c: Combate): string[] {
  const deRivales = c.participantes.flatMap((o) => {
    const suyos = delBandoPJ(c, o) ? [] : clonesDe(c, o);
    const delatados = suyos.filter((x) => !enganaAlPJ(c, x)).map((x) => (x.invocacion?.clon ? `${x.nombre} («${nombreALaVista(c, x)}» para él)` : `${x.nombre}, el Ninken transformado`));
    return [
      ...(suyos.some((x) => enganaAlPJ(c, x)) ? [`El PJ no distingue al verdadero ${o.nombre} de los clones que aún no se han delatado: al narrar, llámalos a todos ${o.nombre}, di dónde está cada uno y no insinúes cuál es. Si solo ve a uno, ese habla y actúa como si fuera ${o.nombre}, y no digas que hay clones. A cuál ataca lo dice el jugador (o el punto que ha tocado en el mapa); si no lo dice, al azar.`] : []),
      ...(delatados.length ? [`El PJ ya sabe que son clones: ${delatados.join(", ")}.`] : []),
    ];
  });
  const engañados = c.participantes
    .filter((a) => !delBandoPJ(c, a) && !a.invocador && !a.escapado && !estaInconsciente(a))
    .flatMap((a) => c.participantes.filter((o) => delBandoPJ(c, o) && !esReplica(o)).map((o) => ({ a, o, solidos: sinDelatar(c, a, o).solidos })))
    .filter((x) => x.solidos.length)
    .map(({ a, o, solidos }) => `Para ${a.nombre}, ${solidos.map((x) => x.nombre).join(" y ")} ${solidos.length > 1 ? "pueden ser" : "puede ser"} ${o.nombre}: que lo trate como al original (le habla, le responde, le ataca)${aLaVista(c, a, o) ? "" : `, y no sabe dónde está el de verdad`}.${solidos.some(esNinkenCopia) ? " El Ninken transformado no habla." : ""}`);
  return [...deRivales, ...engañados];
}

/** El original y un clon cambian de sitio: a la vista, nadie sabe quién es quién. */
export function mezclarse(c: Combate, o: Participante, entre?: Participante[]): void {
  if (!o.pos || o.entablado || o.agarradoPor || o.cayendo || o.quieto) return;
  const cerca = clonesDe(c, o).filter((x) => (!entre || entre.includes(x)) && x.pos && !x.quieto && !x.entablado && !x.agarradoPor && !x.cayendo && distanciaEntre(x.pos, o.pos!) <= SE_CRUZAN);
  const x = cerca.length ? [null, ...cerca][tirarDado(cerca.length + 1) - 1] : null;
  if (x) [o.pos, x.pos] = [x.pos!, o.pos];
}

/** Al empezar el turno, el PJ intenta descubrir a un clon de cada rival que los tenga. Si falla, no se dice nada: puede no saber que los hay. */
export function despisteDelTurno(c: Combate): string[] {
  const pj = c.participantes.find((p) => p.esPJ);
  if (!pj || pj.escapado || estaInconsciente(pj)) return [];
  return c.participantes
    .filter((o) => !o.escapado && !estaInconsciente(o) && rivales(c, pj, o) && despista(c, o))
    .flatMap((o) => {
      const cuantos = () => {
        const q = sinDelatar(c, pj, o);
        return q.solidos.length + q.ilusiones;
      };
      const antes = cuantos();
      const d = distinguir(c, pj, o);
      return cuantos() < antes ? [d.nota] : [];
    });
}
