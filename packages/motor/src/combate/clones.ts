/**
 * Clones ilusorios del Bunshin No Jutsu (GENBUN; Ivan, 18-12-2026: «el Sharingan ve si los clones
 * son falsos», «acotado a lo que he dicho»). El motor solo cuenta cuántos tiene cada uno:
 * - al lanzar el Bunshin, los de su nivel («2 clones», «5 clones»…), que sustituyen a los anteriores;
 * - si quien ataca no distingue al original, el motor sortea a quién va (despiste.ts); contra una ilusión se
 *   resuelve con `resolver_ataque` y objetivo «clon de X»: el clon se desvanece y,
 *   si el Bunshin lo dice («[MINTx1] de Confusión a quien ataque a uno de ellos»), el atacante sufre
 *   esa Confusión; el ataque se gasta;
 * - con el Sharingan activo no se ataca a un clon por error (su texto: «distingue los clones del
 *   original»): el golpe va al original. El Byakugan no los distingue (Ivan, 18-12-2026).
 * Ni Vida ni posición: no son participantes.
 *
 * Clones sólidos (Ivan, 24-12-2026), los de `SOLIDOS`: cada uno es un participante, en el mapa y en el
 * bando de su dueño, con una acción y 3 de movimiento por turno, se mueva o no el original. Vida y
 * Chakra: el 20 % de los de su dueño; atributos, los suyos −5; cuerpo, −3; las mismas técnicas. Se
 * deshacen a 0 de Vida o de Chakra, inconscientes o aturdidos, y con su dueño inconsciente (o sin Chakra).
 * Concentrados ganan Chakra para él (concentrado.ts) y despistan a quien lo ataca (despiste.ts). Lo que diga su técnica va por delante:
 * - de humo, papel: cualquier golpe los deshace; solo técnicas de su clan (también el de arena y el de aves);
 * - de arena: su Vida es su Resistencia; de pelo: aguanta dos golpes físicos, que no le quitan Vida, y
 *   [MCCKx2] de daño de jutsus; de aves: los únicos que regeneran su propio Chakra;
 * - de barro (Kage Bunshin): se rehace una vez, y lo que hace el barro a quien lo deshace; al desaparecer
 *   deja 1 m de niebla densa un turno; de veneno: explota en 3 m;
 * - Zanzo Bunshin (JINS203E) y Gōsuto Daibu (OTEN201E; Ivan, 24-12-2026): dos imágenes mientras se mantienen,
 *   con su propia regla. En Zanzo elige el usuario si el golpe le da a él o a una imagen, que no desaparece, y
 *   nada los distingue; las réplicas de niebla solo las distinguen los dōjutsus y lo sensorial, sin tirada.
 * - Iryo Kage Bushin: reparten la Vida y el Chakra entre todos, y al tocar corroen y se deshacen.
 */
import { motivoTecnicaDeNinken } from "./ninken.js";
import { efectosAlCuerpo, estaInconsciente, recibir, type ResultadoAtaque } from "./ataque.js";
import { accionesLibres } from "./acciones.js";
import { ATURDIDO } from "./aturdido.js";
import { conPendiente, type Combate, type Participante, type TecnicaLanzada } from "./base.js";
import { concentrarse } from "./concentrado.js";
import { distinguir, mezclarse, olvidarClones } from "./despiste.js";
import { ID_INVOCACION, quitarInvocacion } from "./invocaciones.js";
import { MOVIMIENTOS } from "./plan.js";
import { distanciaEntre, esCuerpoACuerpo } from "./posiciones.js";
import { atributosEnCombate, buscarParticipante, delBandoPJ, modDe, normal, nuevoParticipante, reduccionDeteccion, valorDe } from "./preparar.js";
import { brazosPerdidos } from "./cuerpo-ajeno.js";
import { modoArmaDe } from "./resistencias.js";
import { CLON_DE_ARENA } from "./satetsu.js";
import { sitioJunto } from "./seres.js";
import { desactivarMantenida, ponerNube } from "./tecnicas.js";
import { BUNRETSU, relevarCuerpo } from "./copias.js";
import type { DatosInvocacion } from "../invocaciones.js";

export const CLONES_ILUSORIOS = ["GENBUN"];
/** Iryo Kage Bushin. */
export const CLON_CORROSIVO = "INBA102E";
const CLON_DE_AVES = "INAV102E";
/** En las ventanas del turno, el toque de un clon corrosivo. */
export const TOQUE_DE_CLON = "TOQUE:CLON";

export const ZANZO = "JINS203E";
const GOSUTO = "OTEN201E";
/** «Máximo de 2 bunshin»; Gōsuto Daibu no dice cuántas, y van las mismas (decisión de Claude). */
const IMAGENES = 2;
/** Zanzo: «no pueden alejarse más de 10 metros entre sí» y los golpes salen de cualquiera. */
export const alcanceDeZanzo = (p: Participante): number => (p.clones?.id === ZANZO ? 10 : 0);
/** Los que no se distinguen con una tirada. */
export const sinTirada = (p: Participante): boolean => p.clones?.id === ZANZO || p.clones?.id === GOSUTO;
export const DOJUTSUS = /^(UCHI|HYUG|HEIZ)10[12]B$|^(CHIN|MIRO)101B$/;
export const distingueReplicas = (a: Participante, o: Participante, detecta: number): boolean => o.clones?.id === GOSUTO && (detecta > 0 || a.mantenidas.some((m) => DOJUTSUS.test(m.id)));
/** Lanzar un jutsu pide las dos manos (normas 13.1; Ōgata No Kiryū lo recuerda): con un brazo inutilizado, ninguno de los elementos (Ivan, 25-12-2026). */
const sinManos = (p: Participante, t: { id: string }): string | null =>
  !(p.miembros && p.miembros > 1) && brazosPerdidos(p) > 0 && /^(KATO|SUIT|FUUT|DOTO|RAIT)/.test(t.id) ? `${p.nombre} tiene un brazo inutilizado y lanzar ese jutsu pide las dos manos (normas 13.1).` : null;
/** Por qué no puede hacer los sellos de esa técnica, o null. Zanzo: «no puede ejecutar técnicas que requieran sellos». Taijutsu, armas, defensa básica y las de su clan, sí (decisión de Claude). */
export const motivoSellos = (p: Participante, t: { id: string; naturaleza: string }): string | null =>
  p.clones?.id === ZANZO && !/^(JINS|TAIJ|BUKI|DEFE)/.test(t.id) && !/taijutsu|bukijutsu/.test(normal(t.naturaleza)) ? `Mientras mantiene Zanzo Bunshin, ${p.nombre} no puede hacer sellos: solo Taijutsu, Bukijutsu, defensa y técnicas Jinsoku.` : sinManos(p, t);
/** Al dejar de mantenerlas. */
export function borrarImagenes(p: Participante, id: string): void {
  if (p.clones?.id === id) delete p.clones;
}

interface Solido {
  /** Cuántos salen al lanzarla. */
  cuantos: (t: TecnicaLanzada) => number;
  /** Cuántos puede tener a la vez. */
  maximo?: (t: TecnicaLanzada) => number;
  /** Solo con esta variante; sin ella, solo sin variante. */
  variante?: string;
  /** Solo hace técnicas cuyo ID empiece así. */
  solo?: { de: RegExp; cuales: string };
  /** Cualquier golpe con daño lo deshace. */
  fragil?: true;
}
const porUso = (t: TecnicaLanzada) => Math.max(1, t.golpes ?? t.unidades ?? 1);
const deBarro = (t: TecnicaLanzada) => (t.nivel >= 5 ? 5 : t.nivel >= 3 ? 3 : 1);
const uno = () => 1;
export const SOLIDOS: Record<string, Solido> = {
  KONDOT: { cuantos: deBarro, maximo: deBarro }, // Doton: Kage Bunshin
  IBUR301E: { cuantos: porUso, fragil: true, solo: { de: /^IBUR/, cuales: "del clan Iburi" } }, // Kerumi No Bunshin
  ORIG201E: { cuantos: uno, fragil: true, solo: { de: /^ORIG/, cuales: "del clan Origami" } }, // Origami Bunshin
  JIKI201E: { cuantos: uno, maximo: uno, solo: { de: /^JIKI/, cuales: "del clan Jiki" } }, // Sabaku Bunshin
  INAV102E: { cuantos: porUso, maximo: () => 2, solo: { de: /^INAV/, cuales: "del pacto de las aves" } }, // Tori Bunshin
  INSA103E: { cuantos: uno, maximo: uno }, // Doku Bunshin
  INMO102E: { cuantos: uno, maximo: uno }, // Hari Bunshin
  INBA102E: { cuantos: porUso, maximo: () => 2 }, // Iryo Kage Bushin
  EMAK202E: { cuantos: uno, variante: "sumi bunshin" }, // Sumi Bunshin
};
/** «No lo pueden usar los clones» y el Gakki de los Shijin, que «no se duplica con los clones». */
const SIN_CLONES = /^(INAV303E|SHIJ)/;

export const SHARINGAN = ["UCHI101B", "UCHI102B"];

// ---- Ilusorios ----

/** ¿Esa técnica saca clones sólidos? */
export const sacaClones = (t: Pick<TecnicaLanzada, "id" | "variante">): boolean => !!SOLIDOS[t.id] && normal(t.variante ?? "").trim() === (SOLIDOS[t.id]!.variante ?? "");

/** Lanzar un Bunshin: apunta sus clones ilusorios, o saca al campo los sólidos. */
export function crearClones(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  const s = SOLIDOS[t.id];
  if (s) return c && sacaClones(t) ? sacarClones(c, p, t, s) : [];
  if (t.id === ZANZO || t.id === GOSUTO) {
    if (c) olvidarClones(c, p, "ilusiones");
    p.clones = { tecnica: t.nombre, cantidad: IMAGENES, id: t.id };
    return [
      t.id === ZANZO
        ? `${p.nombre} se reparte en 3 imágenes: cuando atacan a una, él decide si es la de verdad. El motor cuenta que no, salvo que se defienda; las áreas sí le dan. Sus golpes salen de cualquiera, hasta 10 m`
        : `${p.nombre} tiene ${IMAGENES} réplicas de niebla: solo las distinguen los dōjutsus y las técnicas sensoriales. No hacen daño`,
    ];
  }
  if (!CLONES_ILUSORIOS.includes(t.id.replace(/:.*$/, ""))) return [];
  const texto = t.efectos.map((e) => (e.valor !== null ? `${e.valor} ${e.tipo}` : e.tipo)).join(" - ");
  const cantidad = Number(/(\d+)\s+clones\b/i.exec(texto)?.[1] ?? 0);
  if (!cantidad) return [];
  const confusion = Number(/(\d+)\s+de\s+confusi[oó]n\s+a\s+quien\s+ataque/i.exec(texto)?.[1] ?? 0);
  if (c) olvidarClones(c, p, "ilusiones");
  p.clones = { tecnica: t.nombre, cantidad, ...(confusion ? { confusion } : {}) };
  return [`${p.nombre} tiene ${cantidad} clones ilusorios (${t.nombre}): quien no los distinga puede atacar a uno (el motor dice a quién va; si es a una ilusión, resolver_ataque con objetivo «clon de ${p.nombre}»).`];
}

/** «clon de X» o «clones de X» como objetivo. */
export const objetivoClon = (nombre: string) => /^clon(?:es)?\s+de\s+(.+)$/i.exec(nombre.trim())?.[1]?.trim() ?? null;

export function atacarClon(
  c: Combate,
  nombreAtacante: string,
  nombreDueño: string,
  opciones: { tecnica?: string; respuesta?: string },
): ResultadoAtaque | { motivo: string } {
  const a = buscarParticipante(c, nombreAtacante);
  const o = buscarParticipante(c, nombreDueño);
  if (!a || !o) return { motivo: `No encuentro a ${a ? nombreDueño : nombreAtacante} en el combate.` };
  if (!o.clones?.cantidad) return { motivo: `${o.nombre} no tiene clones.` };
  if (o.clones.id === ZANZO) {
    return conPendiente(c, a, o, opciones, () => ({
      resumen: `${a.nombre} golpea${a.ultima ? ` con ${a.ultima.nombre}` : ""} una imagen residual de ${o.nombre}: la atraviesa y sigue ahí.`,
      daño: 0,
      receptor: null,
      efectos: [],
    }) as ResultadoAtaque);
  }
  if (o.clones.id === GOSUTO ? distingueReplicas(a, o, reduccionDeteccion(a, c.turno, o)) : a.mantenidas.some((m) => SHARINGAN.includes(m.id))) {
    if (o.clones.id === GOSUTO) return { motivo: `${a.nombre} distingue las réplicas de niebla: resuelve el ataque contra ${o.nombre}.` };
    return { motivo: `${a.nombre} tiene el Sharingan activo y distingue los clones del original: resuelve el ataque contra ${o.nombre}.` };
  }
  return conPendiente(c, a, o, opciones, () => {
    const t = a.ultima;
    o.clones!.cantidad -= 1;
    const quedan = o.clones!.cantidad;
    const confusion = o.clones!.confusion ?? 0;
    if (quedan <= 0) {
      const id = o.clones!.id;
      delete o.clones;
      if (id) desactivarMantenida(o, id);
    }
    const efectos = confusion ? efectosAlCuerpo([{ valor: confusion, tipo: "de Confusión" }], "clon") : [];
    const r = efectos.length ? recibir(a, 0, efectos) : { efectos: [] };
    return {
      resumen: `${a.nombre} ataca a un clon de ${o.nombre}${t ? ` con ${t.nombre}` : ""}: se desvanece${confusion ? ` y ${a.nombre} queda confuso (${confusion} de Confusión)` : ""}. ${quedan > 0 ? `Le quedan ${quedan}.` : "No le quedan clones."}`,
      daño: 0,
      receptor: efectos.length ? a.nombre : null,
      ...r,
    } as ResultadoAtaque;
  });
}

// ---- Sólidos ----

const PARTE = 0.2;
const MENOS_ATRIBUTOS = 5;
const MENOS_CUERPO = 3;

/** Los clones sólidos que tiene en pie, de una técnica o de todas. */
export const clonesDe = (c: Combate, p: Participante, id?: string): Participante[] => c.participantes.filter((x) => x.invocador === p.nombre && x.invocacion?.clon && (!id || x.invocacion.clon.id === id));
/** Los que aún tienen su acción. */
export const clonesLibres = (c: Combate, p: Participante): Participante[] => (estaInconsciente(p) ? [] : clonesDe(c, p).filter((x) => !x.concentrado && !x.invocacion!.clon!.medita && accionesLibres(x) > 0));

/** «clon de X» también vale para un clon sólido: el primero. */
export function conClonSolido(c: Combate, nombre: string): string {
  const dueño = buscarParticipante(c, nombre) ? null : objetivoClon(nombre);
  const o = dueño ? buscarParticipante(c, dueño) : undefined;
  return (o && !o.clones && clonesDe(c, o)[0]?.nombre) || nombre;
}

/** A los de un rival no se les llama clones: el mapa no dice cuál es el de verdad. */
function nombreDeClon(c: Combate, p: Participante): string {
  for (let n = 1; ; n++) {
    const nombre = delBandoPJ(c, p) ? `Clon${n > 1 ? ` ${n}` : ""} de ${p.nombre}` : `${p.nombre} ${n + 1}`;
    if (!buscarParticipante(c, nombre)) return nombre;
  }
}

function menos<T extends object>(o: T, n: number): T {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "number" ? Math.max(1, v - n) : v])) as T;
}

/** Lo que pasa donde se deshace. */
function alDeshacerse(p: Participante, t: TecnicaLanzada): NonNullable<DatosInvocacion["clon"]>["alDeshacerse"] {
  const atr = atributosEnCombate(p);
  const m = modDe(atr, "CCK");
  // [MCCKx2] de Reducción de Velocidad desde el nivel 2, [CCK/2] de Daño desde el 4 y, a nivel 5, 10 m de barro.
  if (t.id === "KONDOT" && t.nivel >= 2) {
    const efectos = [...(t.nivel >= 4 ? [{ valor: Math.floor(atr.CCK / 2), tipo: "de Daño" }] : []), { valor: 2 * m, tipo: "de Reducción de Velocidad" }];
    return { que: "el barro", efectos, ...(t.nivel >= 5 ? { radio: 10 } : {}) };
  }
  if (t.id === "INSA103E") return { que: "la onda de veneno", efectos: [{ valor: m, tipo: "de Daño por Turno 4 turnos" }], radio: 3, atodos: true };
  if (t.id === CLON_CORROSIVO) return { que: "su baba corrosiva", efectos: t.efectos.filter((e) => /^de dano$/.test(normal(e.tipo).trim())) };
  return undefined;
}

export function sacarClones(c: Combate, p: Participante, t: TecnicaLanzada, s: Solido): string[] {
  const maximo = s.maximo?.(t) ?? Infinity;
  const cuantos = Math.min(s.cuantos(t), maximo);
  // Si no caben, se van los más antiguos.
  const antes = clonesDe(c, p, t.id);
  for (const x of antes.slice(0, Math.max(0, antes.length + cuantos - maximo))) quitarInvocacion(c, x);
  const deja = alDeshacerse(p, t);
  const m = modDe(atributosEnCombate(p), "CCK");
  const nuevos: Participante[] = [];
  for (let i = 0; i < cuantos; i++) {
    const nombre = nombreDeClon(c, p);
    const x = nuevoParticipante({
      nombre,
      atributos: menos(p.atributos, MENOS_ATRIBUTOS),
      cuerpo: menos(p.cuerpo, MENOS_CUERPO),
      ...(p.especialidades ? { especialidades: p.especialidades } : {}),
      ...(p.rasgos ? { rasgos: p.rasgos } : {}),
      ...(p.primerElemento ? { primerElemento: p.primerElemento } : {}),
    });
    const parte = t.id === CLON_CORROSIVO ? 1 / (cuantos + 1) : PARTE;
    const trozo = (n: number) => Math.max(1, Math.floor(n * parte + 1e-9));
    x.vida = x.vidaMax = s.fragil ? 1 : t.id === CLON_DE_ARENA ? Math.max(1, valorDe(t.efectos, /^de resistencia( del clon)?$/)) : t.id === "INMO102E" ? 2 * m : trozo(p.vidaMax);
    x.chakra = x.chakraMax = trozo(p.chakraMax);
    // Lo que tiene por ser quien es: resistencias, aldea, pacto, contraataques de su jutsu base…
    for (const k of ["resistencias", "aldea", "pacto", "rango", "conKaton", "conFuuton", "pisaLava", "kaigan"] as const) if (p[k] !== undefined) Object.assign(x, { [k]: structuredClone(p[k]) });
    x.efectos = structuredClone(p.efectos.filter((e) => (e.bono || e.nombre === "Contraataque") && e.turnos === null && !e.de && !p.mantenidas.some((y) => y.id === e.origen)));
    if (p.recursos) x.recursos = Object.fromEntries(Object.entries(p.recursos).map(([k, r]) => [k, { ...r, valor: trozo(r.valor), max: trozo(r.max) }])) as typeof p.recursos;
    x.invocador = p.nombre;
    x.invocacion = {
      familia: t.nombre,
      tamano: null,
      arboles: [],
      acciones: 1,
      ...(s.fragil ? { porGolpes: true as const } : {}),
      ...(t.id === CLON_CORROSIVO ? { hasta: 40, golpe: deja!.efectos.map((e) => ({ ...e })) } : {}),
      clon: { id: t.id, ...(t.id === "KONDOT" ? { rehace: 1 } : {}), ...(t.id === "INMO102E" ? { golpes: 2 } : {}), ...(deja ? { alDeshacerse: deja } : {}) },
    };
    const pos = sitioJunto(c, p, clonesDe(c, p).length);
    if (pos) x.pos = pos;
    p.mantenidas.push({ id: ID_INVOCACION(nombre), nombre: `Clon: ${nombre}`, porTurno: 0 });
    c.participantes.push(x);
    nuevos.push(x);
  }
  // Los de un rival se mezclan con él, y el PJ intenta distinguirlo (despiste.ts).
  const pj = c.participantes.find((q) => q.esPJ);
  olvidarClones(c, p, nuevos.map((x) => x.nombre));
  const visto = pj && !delBandoPJ(c, p) ? distinguir(c, pj, p) : null;
  if (visto && !visto.ve) mezclarse(c, p);
  // Ya no es un ataque: lo que hace va en cada clon.
  t.efectos = [];
  delete t.golpes;
  delete t.mejoraDaño;
  const x = nuevos[0]!;
  const vida = s.fragil ? "cualquier golpe los deshace" : t.id === "INMO102E" ? `aguanta 2 golpes físicos y ${x.vida} de daño de jutsus` : `${x.vida} PV`;
  return [
    `${t.nombre}: ${nuevos.map((n) => n.nombre).join(", ")} (${vida}, ${x.chakra} de Chakra). Cada clon tiene 1 acción y ${MOVIMIENTOS} de movimiento por turno${p.esPJ ? ", y hace lo que diga el jugador" : ""}: tecnica_npc con su nombre en «npc», mover, o concentrarse para dar Chakra a ${p.nombre}${s.solo ? `. Solo usa técnicas ${s.solo.cuales}` : ""}${t.id === CLON_CORROSIVO ? ". Al tocar corroe y se deshace: invocacion «atacar»" : ""}`,
    ...(visto ? [visto.nota] : []),
  ];
}

/** Por qué ese clon no puede lanzar esa técnica, o null. */
export function motivoTecnicaDeClon(x: Participante, id: string): string | null {
  const k = x.invocacion?.clon;
  if (!k) return motivoTecnicaDeNinken(x, id);
  if (k.medita) return `${x.nombre} solo reúne chakra natural (Bunshin Meisō).`;
  const solo = SOLIDOS[k.id]?.solo;
  if (solo && !solo.de.test(id)) return `${x.nombre} es un clon de ${x.invocacion!.familia}: solo usa técnicas ${solo.cuales}.`;
  return SIN_CLONES.test(id) || SOLIDOS[id] ? "Un clon no puede usar esa técnica." : null;
}

/** «Los clones regeneran Chakra» solo lo dice el Tori Bunshin; los demás lo ganan para su dueño, concentrados. */
export const motivoClonNoRegenera = (p: Participante): string | null =>
  p.invocacion?.clon && p.invocacion.clon.id !== CLON_DE_AVES ? `${p.nombre} es un clon: no regenera su Chakra; concentrado (concentrarse), lo gana para ${p.invocador}.` : null;

/** Manda clones a concentrarse por él, los que tengan su acción. */
export function concentrarClones(c: Combate, p: Participante, cuantos: number): { motivo: string } | { resumen: string } {
  const libres = clonesLibres(c, p);
  if (!Number.isInteger(cuantos) || cuantos < 1 || cuantos > libres.length) return { motivo: `Clones de ${p.nombre} que pueden concentrarse ahora: ${libres.length}${p.clones ? " (los ilusorios solo engañan)" : ""}.` };
  const hecho: string[] = [];
  for (const x of libres.slice(0, cuantos)) {
    const r = concentrarse(x, 1);
    if ("motivo" in r) return { motivo: [...hecho, r.motivo].join(" ") };
    hecho.push(r.resumen);
  }
  return { resumen: hecho.join(" ") };
}

/** Hari Bunshin: un golpe físico no le quita Vida; aguanta dos. Devuelve el daño que entra. */
export function golpeAlClon(p: Participante, t: TecnicaLanzada, daño: number): number {
  const k = p.invocacion?.clon;
  if (k?.golpes === undefined || daño <= 0 || !(modoArmaDe(t) || esCuerpoACuerpo(t))) return daño;
  k.golpes -= 1;
  return k.golpes < 0 ? Math.max(daño, p.vida) : 0;
}

/** El clon corrosivo que toca (o choca) se deshace; si lo esquivan o lo bloquean, sigue en pie. */
export function gastarClon(atq: Participante, obj: Participante, t: TecnicaLanzada, defensa: string, r: Pick<ResultadoAtaque, "receptor">): void {
  if (atq.invocacion?.clon?.id !== CLON_CORROSIVO || !/^GOLPE:/.test(t.id) || !(r.receptor === obj.nombre || defensa === "choque")) return;
  delete atq.invocacion.clon.alDeshacerse; // ya ha caído sobre quien ha tocado
  atq.vida = 0;
}

/** ¿Se deshace? A 0 de Vida o de Chakra, inconsciente o aturdido. */
const cae = (p: Participante): boolean => !!p.invocacion?.clon && (estaInconsciente(p) || p.invocacion.clon.id !== BUNRETSU) && (estaInconsciente(p) || !!p.aturdido || p.efectos.some((e) => e.nombre === ATURDIDO));

/** Se deshace, con lo que deje su técnica. `por`: quién lo ha golpeado y con qué. */
export function deshacerClon(c: Combate, x: Participante, por?: { a: Participante; t: TecnicaLanzada }): string | null {
  if (!cae(x) || !c.participantes.includes(x)) return null;
  const k = x.invocacion!.clon!;
  const dueño = x.invocador ? buscarParticipante(c, x.invocador) : undefined;
  const notas: string[] = [];
  const d = k.alDeshacerse;
  if (d) {
    const toca = (q: Participante) => q !== x && q !== dueño && !q.escapado && (d.atodos || delBandoPJ(c, q) !== delBandoPJ(c, x));
    const cerca = d.radio && x.pos ? c.participantes.filter((q) => toca(q) && q.pos && distanciaEntre(q.pos, x.pos!) <= d.radio! + 0.05) : por && por.a !== dueño && esCuerpoACuerpo(por.t) ? [por.a] : [];
    const daño = valorDe(d.efectos, /^de dano$/);
    const tecnica: TecnicaLanzada = { id: k.id, nombre: x.invocacion!.familia, naturaleza: "Ninjutsu", nivel: 1, efectos: d.efectos };
    for (const q of cerca) {
      const vida = q.vida;
      recibir(q, daño, efectosAlCuerpo(d.efectos, k.id), tecnica);
      notas.push(`A ${q.nombre} le alcanza ${d.que}: ${[...(daño ? [`${vida - q.vida} de daño (${q.vida} / ${q.vidaMax} PV)`] : []), ...d.efectos.filter((e) => !/^de dano$/.test(normal(e.tipo).trim())).map((e) => `${e.valor} ${e.tipo}`)].join(", ")}.`);
    }
  }
  if (k.rehace && dueño && !estaInconsciente(dueño)) {
    k.rehace -= 1;
    x.vida = x.vidaMax;
    x.chakra = x.chakraMax;
    x.cuerpoActual = { ...x.cuerpo };
    x.efectos = x.efectos.filter((e) => e.bono || e.nombre === "Contraataque");
    delete x.aturdido;
    delete x.concentrado;
    return [`${x.nombre} se deshace en barro y se rehace, por única vez (${x.vida} PV).`, ...notas].join(" ");
  }
  const entrega = quitarInvocacion(c, x);
  if (entrega) notas.push(entrega);
  if (DEJA_NUBE.includes(k.id) && x.pos) notas.push(`Deja una nube de niebla densa donde estaba (${RADIO_NUBE} m), hasta el final del turno siguiente.`);
  return [k.id === BUNRETSU ? `${x.nombre} cae.` : `${x.nombre} se deshace.`, ...notas].join(" ");
}

/** «Crea una nube solo en su posición de niebla densa, 1 turno» (Ivan, 24-12-2026): el Kage Bunshin. */
const DEJA_NUBE = ["KONDOT", "SENJ201E"];
const RADIO_NUBE = 1;
/** Al desaparecer un clon, la nube que deja: hasta el final del turno siguiente. */
export function nubeDeClon(c: Combate, x: Participante): void {
  const id = x.invocacion?.clon?.id;
  const dueño = x.invocador ? buscarParticipante(c, x.invocador) : undefined;
  if (!id || !DEJA_NUBE.includes(id) || !x.pos || !dueño) return;
  ponerNube(c, dueño, { tipo: "niebla", tecnica: "Kage Bunshin", origen: id, turnos: 2, centro: { ...x.pos }, radio: RADIO_NUBE });
}

/** Los que ya no se sostienen. */
export const clonesCaidos = (c: Combate): string[] => [...relevarCuerpo(c), ...c.participantes.filter(cae).flatMap((x) => deshacerClon(c, x) ?? [])];
