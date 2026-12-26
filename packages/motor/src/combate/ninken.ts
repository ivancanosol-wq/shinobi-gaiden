/**
 * Combate: el Ninken de los Inuzuka (INUZ101B; Ivan, 24-12-2026). Está en el combate desde el principio, junto a
 * su dueño y en su bando, con ficha propia en el mapa, su acción y su movimiento: 50 % de la Vida y 80 % del
 * Chakra del Inuzuka (Ivan, 26-12-2026), atributos −5 y cuerpo −3, menos la Velocidad: la de su dueño más [MDESx1] (objetos.md; Ivan, 26-12-2026). Si cae, queda fuera de combate, pero ni desaparece ni muere.
 *
 * - No se separa más de [MDESx5] m de su dueño; con Enshō Tsūga (INUZ301E), [MDESx10]. Si el dueño cae, va donde quiera.
 * - Solo técnicas del clan, Taijutsu y defensa; con Ninken Jūjin Bunshin (INUZ102E), también Bukijutsu.
 * - Su tamaño sale de la Destreza de su dueño más su modificador (objetos.md; el modificador que da esa suma): pequeño (hasta 2), Golpe Rápido y Esquiva; mediano (3),
 *   además Golpe Fuerte y Choque; grande (4 o más), además Agarre y Bloqueo (se suman: Ivan, 26-12-2026). De Taijutsu y
 *   Defensivo, solo los jutsus básicos, sin especialidades, y no entabla Taijutsu.
 * - Muerde y da zarpazos: cada Taijutsu suyo que haga daño añade [MDESx1] de Sangrado, el de su dueño (Ivan, 26-12-2026).
 * - Tras un golpe con daño queda desestabilizado: no hace Taijutsu hasta que pase un turno entero; del clan y defensas, sí.
 * - El Inuzuka y él son una unidad: su bando no cae hasta que caen los dos.
 * - INUZ102E lo transforma en una copia de su dueño, tocándolo; INUZ103E los funde en un lobo Gigante (Santōrō, con
 *   tres copias: él y dos más). Shikyaku No Jutsu (INUZ001R): su dueño lucha como él
 *   (Velocidad, Sangrado y solo lo que puede usar un Ninken, más Bukijutsu), y sus mejoras valen para los dos.
 * - Kirisaku No Inuzuka (INUZ101E; Ivan, 26-12-2026): el Shikyaku es pasivo. Cambiar de postura gasta 1 acción, una vez por
 *   turno, y nada de Chakra salvo las mejoras; en la humana conserva el Sangrado. Activándolo de la forma normal, [MFUEx1] más.
 * - Yoshi No Ko (INUZ002R): unidos, el Ninken va con su dueño, que gana [MDESx1] de Velocidad con uno mediano, [MDESx2]
 *   con uno grande y nada con uno pequeño, y a sus Taijutsu el Daño y el Sangrado del Ninken (Ivan, 26-12-2026).
 * - Tsūga / Gatsūga (INUZ003R): el daño es su Velocidad más su Nivel de Sangrado; en el Gatsūga se suman los del
 *   Ninken y cuesta el doble. Con Enshō Tsūga puede hacer el Tsūga él solo.
 *
 * Decisiones de Claude: en un Gatsūga gasta también la acción del Ninken; los dos llevan el Sangrado de las mejoras; el
 * lobo de Sōtōrō hace siempre Gatsūga; fundido no está en el mapa y al separarse aparece junto a su dueño; transformado
 * despista como un clon (Ivan, 25-12-2026; despiste.ts), y si cae recupera su forma; el PJ ve en el mapa a su copia como a sus clones.
 */
import { chakraDisponible, pagarChakra } from "./senjutsu.js";
import { modificador, type Atributos, type Cuerpo } from "../atributos.js";
import { ID_ALFA, tieneAlfa, type MejoraAlfa } from "./alfa.js";
import { accionesLibres, gastarAccion } from "./acciones.js";
import { estaInconsciente } from "./ataque.js";
import { ID_BLOQUEO, type Combate, type EfectoActivo, type Participante, type TecnicaLanzada } from "./base.js";
import { clonesDe } from "./clones.js";
import { distinguir, mezclarse, olvidarClones } from "./despiste.js";
import { dañoDe } from "./medidores.js";
import { distanciaEntre } from "./posiciones.js";
import { buscarParticipante, CAMBIO_TAMANO, delBandoPJ, modDe, normal, nuevoParticipante, valorDe } from "./preparar.js";
import { sitioJunto } from "./seres.js";
import { desactivarMantenida } from "./tecnicas.js";

export const NINKEN = "INUZ101B";
export const SHIKYAKU = "INUZ001R";
const KIRISAKU = "INUZ101E";
const COPIA = "INUZ102E";
const SOTORO = "INUZ103E";
const YOSHI = "INUZ002R";
export const TSUGA = "INUZ003R";
const IKUSEI = "INUZ202E";
const ENSHO = "INUZ301E";
export const DESESTABILIZADO = "Desestabilizado";
const PARTE_VIDA = 0.5;
const PARTE_CHAKRA = 0.8;
const MENOS_ATRIBUTOS = 5;
const MENOS_CUERPO = 3;
/** Tocarlo: lo que se alcanza cuerpo a cuerpo. */
const TOCAR = 2;

const menos = <T extends object>(o: T, n: number): T => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "number" ? Math.max(1, v - n) : v])) as T;

export type TamanoDeNinken = "pequeño" | "mediano" | "grande";
const TAMANOS: TamanoDeNinken[] = ["pequeño", "mediano", "grande"];
/** objetos.md: pequeño (1–2), mediano (3), grande (4–5), según el modificador de la Destreza de su dueño más [MDESx1] (Ivan, 26-12-2026). */
export function tamanoDeNinken(des: number): TamanoDeNinken {
  const mdes = modificador(des + modificador(des));
  return mdes >= 4 ? "grande" : mdes === 3 ? "mediano" : "pequeño";
}
/** Desde qué tamaño puede con cada uno; lo de los pequeños, siempre. */
const DESDE_TAMANO: Record<string, TamanoDeNinken> = { TAIJ002R: "mediano", DEFE003R: "mediano", TAIJ003R: "grande", [ID_BLOQUEO]: "grande" };
/** Le falta tamaño para eso, o null. Los combates de antes no lo llevan apuntado: puede con todo. */
export function motivoTamanoDeNinken(x: Participante, id: string): string | null {
  const [tiene, pide] = [x.invocacion?.ninken?.tamano, DESDE_TAMANO[id]];
  return tiene && pide && TAMANOS.indexOf(tiene) < TAMANOS.indexOf(pide) ? `${x.nombre} es un Ninken ${tiene}: para eso tiene que ser ${pide} (desde ${pide === "grande" ? 72 : 48} de Destreza de ${x.invocador}).` : null;
}
/** Una especialidad de Taijutsu o de Defensivo: él solo hace los jutsus básicos. */
const DE_ACADEMIA = /^(TAIJ|DEFE)\d+E$/;

/** Los números de su ficha, que salen de los de su dueño: suben con él. */
export function numerosDeNinken(d: { atributos: Atributos; cuerpo: Cuerpo; vidaMax: number; chakraMax: number }): { atributos: Atributos; cuerpo: Cuerpo; vidaMax: number; chakraMax: number; tamano: TamanoDeNinken } {
  const parte = (n: number, k: number) => Math.max(1, Math.floor(n * k + 1e-9));
  return { atributos: menos(d.atributos, MENOS_ATRIBUTOS), cuerpo: { ...menos(d.cuerpo, MENOS_CUERPO), velocidad: d.cuerpo.velocidad + modDe(d.atributos, "DES") }, vidaMax: parte(d.vidaMax, PARTE_VIDA), chakraMax: parte(d.chakraMax, PARTE_CHAKRA), tamano: tamanoDeNinken(d.atributos.DES) };
}

/** Cuántos puede llevar: uno o, con Ninken Ikusei (INUZ202E), tantos como su modificador de Destreza. */
export const maximoDeNinken = (atributos: Atributos, especialidades: string[] = []): number => (especialidades.includes(IKUSEI) ? Math.max(1, modDe(atributos, "DES")) : 1);

export const esNinken = (p: Participante | undefined): boolean => !!p?.invocacion?.ninken;
export const ninkenDe = (c: Combate, p: Participante): Participante[] => c.participantes.filter((x) => x.invocador === p.nombre && x.invocacion?.ninken);
const duenoDe = (c: Combate | undefined, x: Participante): Participante | undefined => (c && x.invocador ? buscarParticipante(c, x.invocador) : undefined);
const enPie = (x: Participante) => !x.escapado && !estaInconsciente(x) && !x.invocacion?.ninken?.fundido;
/** Formas del clan: lo que dan va a los golpes, no son un ataque contra nadie. */
export const esFormaInuzuka = (id: string): boolean => [SHIKYAKU, COPIA, SOTORO, YOSHI].includes(id);
/** Los que aún tienen su acción. */
export const ninkenLibres = (c: Combate, p: Participante): Participante[] => ninkenDe(c, p).filter((x) => enPie(x) && !x.concentrado && accionesLibres(x) > 0);
/** Clones y Ninken luchan con lo que sabe y lleva su dueño. */
export const luchaConLoDeSuDueno = (p: Participante | undefined): boolean => !!p?.invocacion?.clon || esNinken(p);

/** Su cuerpo con la mejora de Alfa: solo cambia con la de Velocidad. */
export const conAlfa = (cuerpo: Cuerpo, alfa: MejoraAlfa | undefined, mod: number): Cuerpo => (alfa === "velocidad" ? { ...cuerpo, velocidad: cuerpo.velocidad + mod } : cuerpo);

/** Al empezar el combate: entran con él. */
export function sacarNinken(c: Combate, p: Participante, nombres: (string | { nombre: string; alfa?: MejoraAlfa })[]): Participante[] {
  const n = numerosDeNinken(p);
  return nombres.map((quien, i) => {
    const { nombre: pedido, alfa: suya } = typeof quien === "string" ? { nombre: quien, alfa: undefined } : quien;
    const alfa = p.especialidades?.includes(ID_ALFA) ? suya : undefined;
    let nombre = pedido;
    for (let k = 2; buscarParticipante(c, nombre); k++) nombre = `${pedido} ${k}`;
    const x = nuevoParticipante({ nombre, atributos: n.atributos, cuerpo: conAlfa(n.cuerpo, alfa, modDe(p.atributos, "DES")), ...(p.especialidades ? { especialidades: p.especialidades.filter((e) => !DE_ACADEMIA.test(e)) } : {}) });
    x.vida = x.vidaMax = n.vidaMax;
    x.chakra = x.chakraMax = n.chakraMax;
    for (const k of ["aldea", "resistencias"] as const) if (p[k] !== undefined) Object.assign(x, { [k]: structuredClone(p[k]) });
    x.invocador = p.nombre;
    x.invocacion = { familia: "Ninken", tamano: null, arboles: [], acciones: 1, ninken: { tamano: n.tamano, ...(alfa ? { alfa } : {}) }, hasta: modDe(p.atributos, "DES") * (p.especialidades?.includes(ENSHO) ? 10 : 5) };
    const pos = sitioJunto(c, p, i);
    if (pos) x.pos = pos;
    c.participantes.push(x);
    return x;
  });
}

/** Al colocar el escenario: quien no tenga sitio, junto a su dueño. `dichos`, los que el narrador ha colocado. */
export function colocarNinken(c: Combate, dichos: string[]): void {
  const dicho = (p: Participante) => dichos.some((n) => buscarParticipante(c, n) === p);
  for (const p of c.participantes.filter((x) => x.pos && !x.invocador))
    ninkenDe(c, p).forEach((x, i) => {
      if (x.invocacion!.ninken!.fundido || dicho(x) || (x.pos && !dicho(p))) return;
      const pos = sitioJunto(c, p, i);
      if (pos) x.pos = pos;
    });
}

/** Por qué no puede lanzar esa técnica, o null. */
export function motivoTecnicaDeNinken(x: Participante, id: string): string | null {
  if (!esNinken(x)) return null;
  if (x.invocacion!.ninken!.fundido) return `${x.nombre} está fundido con ${x.invocador}: actúan como uno solo.`;
  if ([SHIKYAKU, COPIA, SOTORO, NINKEN, YOSHI].includes(id)) return `Esa técnica la hace ${x.invocador}, no ${x.nombre}.`;
  if (id === TSUGA && !x.especialidades?.includes(ENSHO)) return `${x.nombre} solo inicia el Tsūga con Enshō Tsūga (INUZ301E).`;
  if (/^TAIJ/.test(id) && x.efectos.some((e) => e.nombre === DESESTABILIZADO)) return `${x.nombre} está desestabilizado por el golpe que ha recibido: no puede hacer Taijutsu durante un turno completo, aunque sí defenderse o usar jutsus del clan.`;
  if (DE_ACADEMIA.test(id)) return `${x.nombre} solo hace los jutsus básicos de Taijutsu y Defensivo, sin especialidades.`;
  if (id === "TAIJ101B") return motivoNoEntabla(x);
  const pequeño = motivoTamanoDeNinken(x, id);
  if (pequeño) return pequeño;
  if (/^(INUZ|TAIJ|DEFE)/.test(id) || (/^BUKI/.test(id) && x.especialidades?.includes(COPIA))) return null;
  return `${x.nombre} solo usa técnicas del clan Inuzuka, Taijutsu y defensa${/^BUKI/.test(id) ? "; para el Bukijutsu hace falta Ninken Jūjin Bunshin (INUZ102E)" : ""}.`;
}

/** Un golpe que le quita Vida lo desestabiliza lo que queda de turno y el siguiente. */
export function desestabilizar(p: Participante, daño: number): void {
  if (!esNinken(p) || daño <= 0 || tieneAlfa(p, "aguante")) return;
  const e: EfectoActivo = { nombre: DESESTABILIZADO, valor: 1, nivel: null, turnos: 2, origen: NINKEN, tecnica: "Inu No Nakama" };
  p.efectos = [...p.efectos.filter((x) => x.nombre !== DESESTABILIZADO), e];
}

// ---- Transformarse y fundirse ----

const aMano = (p: Participante, x: Participante) => !p.pos || !x.pos || distanciaEntre(p.pos, x.pos) <= TOCAR + 0.05;
const esSantoro = (v: string | null | undefined) => /santoro/.test(normal(v ?? ""));
const esGatsuga = (v: string | null | undefined) => /gatsuga/.test(normal(v ?? ""));
/** Con quién haría el Gatsūga. Si lo inicia un Ninken (Enshō Tsūga), con otro suelto del mismo dueño, que queda libre. */
export const conAccion = (c: Combate, p: Participante): Participante | undefined => {
  const dueño = esNinken(p) ? duenoDe(c, p) : undefined;
  return (dueño ? ninkenLibres(c, dueño).filter((x) => x !== p && !x.invocacion!.ninken!.unido) : conSuNinken(c, p))[0];
};
/** Garōga Kaidō (INUZ302E): su Tsūga golpea un área en línea y admite a un tercero. */
export const GAROGA = "INUZ302E";
/** Sōretsu Gatsūga (INUZ303E): cada uno por su línea, y «sin límite fijo de Ninken». */
export const SORETSU = "INUZ303E";
const CUANTOS = ["tres", "cuatro", "cinco", "seis", "siete", "ocho"];
/** Cuántos participan según la forma: «Tsūga», uno; «Gatsūga», dos; «Gatsūga de cuatro», cuatro. */
export const participantesDe = (v: string | null | undefined): number => (!esGatsuga(v) ? 1 : CUANTOS.findIndex((x) => normal(v ?? "").endsWith(` de ${x}`)) + 3);
export const gatsugaDe = (n: number): string => (n <= 1 ? "Tsūga" : n === 2 ? "Gatsūga" : `Gatsūga de ${CUANTOS[n - 3]}`);
/** «Separados, sin límite; juntos, tres» (Ivan, 26-12-2026): por una sola línea, dos o, con Garōga, tres. */
export const maximoJuntos = (p: Participante): number => (p.especialidades?.includes(GAROGA) ? 3 : 2);
export const maximoDeGatsuga = (p: Participante): number => (p.especialidades?.includes(SORETSU) ? CUANTOS.length + 2 : maximoJuntos(p));
/** Quiénes van con él en el Tsūga: nadie, uno o, con Garōga o Sōretsu, más. Fundidos van todos los que forman el lobo. */
export function losQueEmbisten(c: Combate, p: Participante, variante?: string | null): Participante[] {
  const fundidos = vaFundido(c, p);
  if (fundidos) return conSuNinken(c, p).filter((x) => x.invocacion!.ninken!.fundido).slice(0, maximoJuntos(p) - 1);
  const cuantos = Math.min(participantesDe(variante), maximoDeGatsuga(p)) - 1;
  const dueño = esNinken(p) ? duenoDe(c, p) : undefined;
  return (dueño ? ninkenLibres(c, dueño).filter((x) => x !== p && !x.invocacion!.ninken!.unido) : conSuNinken(c, p)).slice(0, cuantos);
}
/** «2 metros de radio en solitario y 2 más por cada participante; fundidos, 3 por integrante» (en Santōrō son tres). */
export function radioDeGaroga(c: Combate, p: Participante, otros: number): number | undefined {
  if (!p.especialidades?.includes(GAROGA)) return undefined;
  if (!vaFundido(c, p)) return 2 * Math.min(3, 1 + otros);
  return 3 * (p.mantenidas.some((m) => m.id === SOTORO && esSantoro(m.forma)) ? 3 : 2);
}
const conSuNinken = (c: Combate, p: Participante) => ninkenDe(c, p).filter((x) => (enPie(x) && accionesLibres(x) > 0) || (x.invocacion!.ninken!.fundido && !estaInconsciente(x)));

/** «Cada uno paga lo suyo» (Ivan, 26-12-2026): los Ninken que ponen su parte del Chakra del Gatsūga. Fundidos, son uno solo. */
export const pagaAMedias = (c: Combate, p: Participante, id: string, variante?: string | null): Participante[] => (id === TSUGA && !vaFundido(c, p) ? losQueEmbisten(c, p, variante) : []);
/** Lo que pone cada uno de los `otros`; el resto, quien lo inicia. */
export const parteDelGatsuga = (chakra: number, otros: number): number => (otros ? Math.floor(chakra / (otros + 1)) : 0);
/** El Chakra que cuesta mantener una técnica este turno. Un Gatsūga lo pagan todos: false si falta uno o a alguno no le llega. */
export function pagarTurno(c: Combate, p: Participante, paga: Participante, m: Participante["mantenidas"][number]): boolean {
  const otros = (m.medias ?? []).map((n) => buscarParticipante(c, n));
  const suyo = parteDelGatsuga(m.porTurno, otros.length);
  const resto = m.porTurno - suyo * otros.length;
  if (chakraDisponible(paga) < resto || otros.some((x) => !x || !enPie(x) || x.chakra < suyo)) return false;
  pagarChakra(paga, resto);
  for (const x of otros) pagarChakra(x!, suyo);
  return true;
}

/** Lo que piden sus técnicas de su Ninken antes de lanzarlas, o null. */
export function motivoNinken(c: Combate, p: Participante, id: string, variante?: unknown): string | null {
  const v = typeof variante === "string" ? variante : "";
  const son = id === TSUGA ? participantesDe(v) : 0;
  if (son > 2) {
    if (son > maximoDeGatsuga(p)) return son > 3 ? "Solo Sōretsu Gatsūga (INUZ303E) admite a más de tres en el Gatsūga." : "Solo Garōga Kaidō (INUZ302E) o Sōretsu Gatsūga (INUZ303E) admiten a un tercero en el Gatsūga.";
    if (losQueEmbisten(c, p, v).length < son - 1) return `Para el ${gatsugaDe(son)} hacen falta otros ${son - 1} Ninken sueltos, en pie y con su acción libre.`;
  }
  if (id === TSUGA && esGatsuga(v)) return conAccion(c, p) ? null : esNinken(p) ? `No hay otro Ninken de ${p.invocador} suelto, en pie y con su acción libre: ${p.nombre} solo puede hacer Tsūga.` : `${p.nombre} no tiene a ningún Ninken en pie y con su acción libre: el Gatsūga es de los dos. Sin él, Tsūga.`;
  if (id === SHIKYAKU) return motivoPostura(c, p, v);
  if (id === SOTORO && p.entablado) return `${p.nombre} tiene entablado el Taijutsu con ${p.entablado}: antes tiene que romperlo.`;
  if (id !== COPIA && id !== SOTORO && id !== YOSHI) return null;
  const x = ninkenDe(c, p).filter(enPie);
  if (!x.length) return `${p.nombre} no tiene a ningún Ninken en pie en el combate.`;
  if (!x.some((y) => aMano(p, y))) return `${p.nombre} tiene que tocar a ${x.map((y) => y.nombre).join(" o a ")}: acércalos a ${TOCAR} m (mover).`;
  if (id === YOSHI) return null;
  if (id === COPIA) return x.some((y) => aMano(p, y) && !y.invocacion!.ninken!.copia) ? null : `${x.map((y) => y.nombre).join(" y ")} ya está transformado en una copia de ${p.nombre}.`;
  // «Debe transformarse antes»: un paso aparte, con su acción y su Chakra (Ivan, 26-12-2026).
  const copias = x.filter((y) => y.invocacion!.ninken!.copia);
  if (!copias.some((y) => aMano(p, y))) return `Antes de fundirse, ${p.nombre} tiene que transformar a su Ninken en una copia suya, tocándolo (Ninken Jūjin Bunshin, ${COPIA}: 1 acción y 20 de Chakra; esta especialidad se lo permite aunque no tenga esa).`;
  if (esSantoro(v) && copias.length + clonesDe(c, p).length < 2) return "Santōrō exige tres copias en el campo: el usuario, su Ninken y otra más (otro Ninken o un clon).";
  return null;
}

/** Al lanzarlas: transforma o funde a los suyos. */
export function usarNinken(c: Combate | undefined, p: Participante, t: TecnicaLanzada, aliados?: Participante[]): string[] {
  if (!c || (t.id !== COPIA && t.id !== SOTORO)) return [];
  const cerca = ninkenDe(c, p).filter((x) => enPie(x) && aMano(p, x));
  const copias = (l: Participante[]) => l.filter((x) => x.invocacion!.ninken!.copia);
  const sinCopiar = cerca.filter((x) => !x.invocacion!.ninken!.copia);
  const van = t.id === SOTORO ? (esSantoro(t.variante) ? copias(ninkenDe(c, p).filter(enPie)).slice(0, 2) : copias(cerca).slice(0, 1)) : [sinCopiar.find((x) => aliados?.includes(x)) ?? sinCopiar[0]].filter((x): x is Participante => !!x);
  if (!van.length) return [];
  for (const x of van) {
    if (t.id === COPIA) x.invocacion!.ninken!.copia = true;
    else {
      x.invocacion!.ninken!.fundido = true;
      delete x.invocacion!.ninken!.copia;
      delete x.pos;
    }
  }
  if (t.id === SOTORO) cobrarGiro(p, true);
  // Fundidos ya no son una copia: esa transformación deja de mantenerse y de cobrarse.
  if (t.id === SOTORO && !copias(ninkenDe(c, p)).length) desactivarMantenida(p, COPIA);
  // Como un clon: hay que distinguirlo de su dueño (despiste.ts).
  if (t.id === COPIA) {
    const pj = c.participantes.find((q) => q.esPJ);
    olvidarClones(c, p, van.map((x) => x.nombre));
    if (pj && !delBandoPJ(c, p) && !distinguir(c, pj, p).ve) mezclarse(c, p);
  }
  const quienes = van.map((x) => x.nombre).join(" y ");
  return [t.id === COPIA ? `${quienes} se transforma en una copia exacta de ${p.nombre}` : `${quienes} se funde con ${p.nombre}: son una sola criatura mientras la mantenga`];
}

/** El que se une a él: el Alfa si lo tiene a mano; si no, el primero (todos son del mismo tamaño: sale de su Destreza). */
const paraUnirse = (c: Combate, p: Participante) => {
  const cerca = ninkenDe(c, p).filter((x) => enPie(x) && aMano(p, x));
  return cerca.find((x) => x.invocacion!.ninken!.alfa) ?? cerca[0];
};

/**
 * Yoshi No Ko: «el pequeño va posado sobre el usuario y usa la Velocidad base de este; el mediano, con la Velocidad del
 * usuario más el bono normal; el grande puede montarse, con su bono mejorado»: [MDESx0], [MDESx1] y [MDESx2] sobre la
 * del dueño (Ivan, 26-12-2026). No es un ataque: su Daño va a los Taijutsu, no a las armas.
 */
export function prepararYoshi(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  const x = c && t.id === YOSHI ? paraUnirse(c, p) : undefined;
  if (!x) return [];
  const n = x.invocacion!.ninken!;
  n.unido = true;
  t.efectos = t.efectos.filter((e) => !/en ninken grande/i.test(e.tipo)).map((e) => ({ ...e, tipo: e.tipo.replace(/^de Daño$/i, "de Daño a Taijutsu") }));
  delete t.mejoraDaño;
  const veces = n.tamano === "grande" ? 2 : n.tamano === "mediano" ? 1 : 0;
  // Unidos, la mejora del Alfa le sirve también a su dueño (Ivan, 26-12-2026).
  const valor = modDe(p.atributos, "DES") * (veces + (tieneAlfa(x, "velocidad") ? 1 : 0));
  if (valor) t.efectos.push({ valor, tipo: "de Velocidad" });
  llevarUnidos(c!, p);
  const como = veces === 2 ? `${p.nombre} monta a ${x.nombre}` : veces ? `${x.nombre} corre al lado de ${p.nombre}` : `${x.nombre} va posado sobre ${p.nombre}`;
  return [`${como}: van juntos mientras la mantenga${valor ? `, con +${valor} de Velocidad` : ""}`];
}

/** Unidos, donde va el dueño va su Ninken. */
export function llevarUnidos(c: Combate, p: Participante): void {
  ninkenDe(c, p).forEach((x, i) => {
    if (!x.invocacion!.ninken!.unido || !p.pos || (x.pos && aMano(p, x))) return;
    const pos = sitioJunto(c, p, i);
    if (pos) x.pos = pos;
  });
}
/** Tras el Gatsūga acaban juntos. */
/** Los que han embestido con él acaban a su lado; los demás se quedan donde estaban. */
export function llevarAlLado(c: Combate, p: Participante, con: string[]): void {
  con.forEach((n, i) => {
    const x = buscarParticipante(c, n);
    const pos = x && enPie(x) && x.pos && sitioJunto(c, p, i);
    if (pos) x.pos = pos;
  });
}
/** Unido no se mueve por su cuenta, o null. */
export const motivoUnido = (x: Participante): string | null => (x.invocacion?.ninken?.unido ? `${x.nombre} va unido a ${x.invocador} (Yoshi No Ko): se mueve con ${x.invocador}.` : null);

/** Va fundido con su Ninken en Sōtōrō o Santōrō: su Tsūga es siempre un Gatsūga y cuesta como un Tsūga (Ivan, 26-12-2026). */
export const vaFundido = (c: Combate | undefined, p: Participante | undefined): boolean => !!c && !!p && !esNinken(p) && ninkenDe(c, p).some((x) => x.invocacion!.ninken!.fundido);
/** Si se funden o se separan en plena embestida: como Gatsūga, 15 de Chakra por turno fundidos y 30 separados. */
function cobrarGiro(p: Participante, fundido: boolean, con?: string): void {
  const m = p.mantenidas.find((x) => x.id === TSUGA);
  if (!m || (!fundido && !esGatsuga(m.forma))) return;
  m.forma = "Gatsūga";
  if (m.porTurno) m.porTurno = fundido ? 15 : 30;
  if (!con) delete m.medias;
  else m.medias ??= [con];
}

/** Al dejar de mantenerlas (o caer su dueño): vuelve a su forma, junto a él si estaban fundidos. */
export function ajustarNinken(c: Combate): string[] {
  const notas: string[] = [];
  for (const x of c.participantes.filter(esNinken)) {
    const n = x.invocacion!.ninken!;
    const p = duenoDe(c, x);
    const sigue = (id: string) => !!p && !estaInconsciente(p) && p.mantenidas.some((m) => m.id === id);
    if (n.copia && (!sigue(COPIA) || estaInconsciente(x))) {
      delete n.copia;
      notas.push(`${x.nombre} recupera su forma.`);
    }
    // Si cae el Ninken, ya no hay con quién ir unido: deja de pagarse.
    if (n.unido && (!sigue(YOSHI) || estaInconsciente(x) || n.fundido)) {
      delete n.unido;
      if (p) desactivarMantenida(p, YOSHI);
      notas.push(`${x.nombre} deja de ir unido a ${x.invocador}.`);
    } else if (n.unido && p) llevarUnidos(c, p);
    if (n.fundido && !sigue(SOTORO)) {
      delete n.fundido;
      if (p) cobrarGiro(p, false, x.nombre);
      const pos = p && sitioJunto(c, p, ninkenDe(c, p).indexOf(x));
      if (pos) x.pos = pos;
      notas.push(`${x.nombre} se separa de ${x.invocador} y queda a su lado.`);
    }
  }
  return notas;
}

// ---- Mordiscos, Shikyaku y Tsūga ----

/** Kirisaku No Inuzuka: el Shikyaku de siempre, o solo cambiar de postura. */
export const SHIKYAKU_ACTIVO = "Shikyaku activo";
export const POSTURA_ANIMAL = "Postura a cuatro patas";
export const POSTURA_HUMANA = "Postura humana";
export const formasDeShikyaku = (id: string, especialidades: readonly string[] = []): string[] => (id === SHIKYAKU && especialidades.includes(KIRISAKU) ? [SHIKYAKU_ACTIVO, POSTURA_ANIMAL, POSTURA_HUMANA] : []);
/** La postura a cuatro patas de Kirisaku: se mantiene sin pagar. */
export const esPosturaAnimal = (id: string, forma: string | null | undefined): boolean => id === SHIKYAKU && forma === POSTURA_ANIMAL;
/** El cooldown del Shikyaku activado de la forma normal, que no impide cambiar de postura. */
const ENFRIANDO = `${SHIKYAKU}:activo`;

function motivoPostura(c: Combate, p: Participante, v: string): string | null {
  const baja = v !== POSTURA_HUMANA;
  if (baja && p.entablado) return `${p.nombre} tiene entablado el Taijutsu con ${p.entablado}: a cuatro patas no puede seguir; antes tiene que romperlo.`;
  if (!p.especialidades?.includes(KIRISAKU)) return null;
  const abajo = aCuatroPatas(p);
  if (v === POSTURA_HUMANA && !abajo) return `${p.nombre} ya está en postura humana.`;
  if (v === POSTURA_ANIMAL && abajo) return `${p.nombre} ya está a cuatro patas.`;
  if (abajo !== baja && p.cambioDePostura === c.turno) return `${p.nombre} ya ha cambiado de postura este turno: solo puede una vez por turno (Kirisaku No Inuzuka).`;
  return v !== POSTURA_ANIMAL && baja && p.cooldowns[ENFRIANDO] ? `${p.nombre} tiene el Shikyaku No Jutsu en cooldown: puede ponerse a cuatro patas con «${POSTURA_ANIMAL}».` : null;
}
/** Con Kirisaku, el cooldown de haberlo mantenido es solo del activo. */
export function enfriarShikyaku(p: Participante, m: { id: string; forma?: string }): void {
  if (m.id !== SHIKYAKU || !p.especialidades?.includes(KIRISAKU)) return;
  delete p.cooldowns[SHIKYAKU];
  if (!esPosturaAnimal(m.id, m.forma)) p.cooldowns[ENFRIANDO] = 2;
}

/** Va a cuatro patas, con garras y colmillos: con las ventajas y las limitaciones de su Ninken. */
export const aCuatroPatas = (p: Participante): boolean => !esNinken(p) && p.mantenidas.some((m) => m.id === SHIKYAKU);
/** Cómo va: a cuatro patas o fundido en un lobo. Null si va como siempre. */
const formaAnimal = (p: Participante): string | null => (lobo(p) ? `está fundido en un lobo (${lobo(p)!.nombre})` : aCuatroPatas(p) ? "va a cuatro patas (Shikyaku No Jutsu)" : null);
/**
 * A cuatro patas «solo puede usar técnicas del clan, Taijutsu y defensa, aunque conserva las especialidades y el Bukijutsu».
 * Sōtōrō mantiene «las restricciones propias del Ninken»: tampoco Bukijutsu (Ivan, 26-12-2026).
 */
export function motivoCuatroPatas(p: Participante, id: string): string | null {
  const va = esNinken(p) ? null : formaAnimal(p);
  if (!va) return null;
  if (id === "TAIJ101B") return motivoNoEntabla(p);
  if (/^(INUZ|TAIJ|DEFE)/.test(id) || (/^BUKI/.test(id) && !lobo(p))) return null;
  return `${p.nombre} ${va}: solo puede usar técnicas del clan Inuzuka, Taijutsu${lobo(p) ? " y defensa" : ", defensa y Bukijutsu"}. Para otra, antes tiene que dejar esa forma.`;
}
/** Ni un Ninken ni quien va a cuatro patas o en Sōtōrō entablan Taijutsu (objetos.md; Ivan, 26-12-2026), o null. */
export function motivoNoEntabla(p: Participante): string | null {
  const va = esNinken(p) ? "es un Ninken" : formaAnimal(p);
  return va && `${p.nombre} ${va}: no entabla Taijutsu, ataca a mordiscos y zarpazos (normas 14.14). Su golpe se resuelve con resolver_ataque.`;
}

/** El Sangrado de sus colmillos y garras; null si no los tiene (un Inuzuka en postura humana sin Kirisaku). */
function colmillos(c: Combate | undefined, p: Participante): number | null {
  const garras = p.especialidades?.includes(KIRISAKU);
  const dueño = esNinken(p) ? duenoDe(c, p) : aCuatroPatas(p) || garras ? p : undefined;
  if (!dueño) return null;
  const activo = dueño === p && garras && p.mantenidas.some((m) => m.id === SHIKYAKU && !esPosturaAnimal(m.id, m.forma));
  return modDe(dueño.atributos, "DES") + (activo ? modDe(p.atributos, "FUE") : 0) + (tieneAlfa(p, "sangrado") ? modDe(dueño.atributos, "DES") : 0);
}
/** «Nivel de Sangrado» en el Tsūga, además de sus mejoras (Ivan, 26-12-2026): colmillos y garras, y el de las formas que mantiene. */
const nivelDeSangrado = (c: Combate | undefined, p: Participante): number =>
  (colmillos(c, p) ?? 0) + [...p.mantenidas, ...mantenidasDeSuDueno(c, p)].reduce((s, m) => s + valorDe(m.efectos ?? [], /^de sangrado en ataques cuerpo a cuerpo$/), 0);

/** objetos.md: «aplicando sangrado en cada acometida», [MDESx1] de su dueño; con el Shikyaku, también su dueño (Ivan, 26-12-2026). */
export function morder(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (!/^TAIJ/.test(t.id) || dañoDe(t) <= 0) return [];
  // Unidos (Yoshi No Ko), «las mejoras ofensivas del Ninken»: su Sangrado, que se suma al propio (Ivan, 26-12-2026).
  const unido = c && !esNinken(p) && p.mantenidas.some((m) => m.id === YOSHI) ? ninkenDe(c, p).find((x) => x.invocacion!.ninken!.unido && !estaInconsciente(x)) : undefined;
  const suyo = unido ? modDe(p.atributos, "DES") * (tieneAlfa(unido, "sangrado") ? 2 : 1) : 0;
  if (unido) t.efectos.push({ valor: suyo, tipo: "de Sangrado" });
  const deUnidos = unido ? [`Colmillos y garras de ${unido.nombre}, unido a ${p.nombre}: +${suyo} de Sangrado`] : [];
  if (unido && tieneAlfa(unido, "mandibula")) {
    const muerde = 2 * modDe(p.atributos, "DES");
    t.efectos.push({ valor: muerde, tipo: "de Daño" });
    deUnidos.push(`Mandíbula de ${unido.nombre} (Ōkami No Alfa): +${muerde} de Daño`);
  }
  const valor = colmillos(c, p);
  if (valor === null) return deUnidos;
  const dueño = (esNinken(p) && duenoDe(c, p)) || p;
  t.efectos.push({ valor, tipo: "de Sangrado" });
  const muerde = tieneAlfa(p, "mandibula") ? 2 * modDe(dueño.atributos, "DES") : 0;
  if (muerde) {
    t.efectos.push({ valor: muerde, tipo: "de Daño" });
    deUnidos.push(`Mandíbula de ${p.nombre} (Ōkami No Alfa): +${muerde} de Daño`);
  }
  return [...deUnidos, `Colmillos y garras de ${p.nombre}: +${valor} de Sangrado`];
}

/** Sōtōrō y Santōrō, mientras duran. */
const lobo = (p: Participante) => p.mantenidas.find((m) => m.id === SOTORO);
/** «Se mueve siempre con su Velocidad máxima»: las reducciones que lleve no cuentan. */
export const velocidadDeLobo = (p: Participante): number | null =>
  lobo(p) ? p.cuerpo.velocidad + [...p.mantenidas, ...p.efectos].reduce((s, x) => s + Math.max(0, x.aumento?.velocidad ?? 0), 0) : null;
/**
 * Su forma no es un ataque: el Sangrado va a sus golpes. A cada Taijutsu le suma su Velocidad base más la que da la
 * forma; al Gatsūga no, que ya es Velocidad (Ivan, 26-12-2026).
 */
export function prepararSotoro(p: Participante, t: TecnicaLanzada): string[] {
  if (t.id === SOTORO) t.efectos = t.efectos.map((e) => ({ ...e, tipo: e.tipo.replace(/^de Sangrado$/i, "de Sangrado en ataques cuerpo a cuerpo") }));
  const m = /^TAIJ/.test(t.id) && dañoDe(t) > 0 ? lobo(p) : undefined;
  if (!m) return [];
  const base = p.cuerpo.velocidad - (p.tamano ? CAMBIO_TAMANO[p.tamano].velocidad : 0);
  const valor = base + valorDe(m.efectos ?? [], /^de velocidad$/);
  t.efectos.push({ valor, tipo: "de Daño" });
  return [`${m.nombre}: +${valor} de Daño (su Velocidad base y la que gana)`];
}

/** El Shikyaku No Jutsu da la Velocidad de un Ninken ([MDESx1]; Ivan, 26-12-2026), y sus mejoras van a sus golpes: no es un ataque. */
export function prepararShikyaku(p: Participante, t: TecnicaLanzada, turno?: number): string[] {
  if (t.id !== SHIKYAKU) return [];
  if (aCuatroPatas(p) !== (t.variante !== POSTURA_HUMANA)) p.cambioDePostura = turno;
  if (t.variante === POSTURA_HUMANA) {
    t.efectos = [];
    return [`${p.nombre} se pone en postura humana: conserva el Sangrado de sus garras y colmillos`];
  }
  t.efectos = t.efectos.map((e) => ({ ...e, tipo: e.tipo.replace(/^de Daño$/i, "de Daño a Taijutsu").replace(/^de Sangrado$/i, "de Sangrado en ataques cuerpo a cuerpo") }));
  delete t.mejoraDaño;
  t.efectos.push({ valor: modDe(p.atributos, "DES"), tipo: "de Velocidad" });
  return [];
}
/** Lo que mantiene su dueño y vale también para él. */
export const mantenidasDeSuDueno = (c: Combate | undefined, p: Participante): Participante["mantenidas"] => (esNinken(p) ? (duenoDe(c, p)?.mantenidas.filter((m) => m.id === SHIKYAKU) ?? []) : []);

/** Tsūga y Gatsūga: su daño, y la acción del Ninken. Antes de los bonos. */
export function prepararTsuga(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (t.id !== TSUGA) return [];
  const otros = c ? losQueEmbisten(c, p, t.variante) : [];
  const fundidos = vaFundido(c, p);
  const mas = p.mantenidas.some((m) => m.id === TSUGA) ? 0 : valorDe(t.efectos, /^de velocidad$/);
  const sangrado = valorDe(t.efectos, /^de sangrado$/);
  const cada = [p, ...otros].map((x, i) => {
    // «El tercero no suma su Velocidad base al daño, pero sí sus bonos de Velocidad y su Nivel de Sangrado» (Garōga Kaidō).
    // Los demás solo suman yendo cada uno por su línea, donde cada impacto es un Gatsūga de dos (separar, en tsuga.ts).
    if (i > 2 || (i === 2 && !p.especialidades?.includes(GAROGA))) return { x, suma: 0, muerde: 0 };
    const velocidad = i < 2 ? x.cuerpoActual.velocidad : Math.max(0, x.cuerpoActual.velocidad - x.cuerpo.velocidad) + (tieneAlfa(x, "velocidad") ? modDe(duenoDe(c, x)!.atributos, "DES") : 0);
    return { x, suma: velocidad + (i ? 0 : mas) + sangrado + nivelDeSangrado(c, x), muerde: colmillos(c, x) ?? 0 };
  });
  const daño = cada.reduce((s, y) => s + y.suma, 0);
  t.efectos = [...t.efectos.filter((e) => e.valor !== null), { valor: daño, tipo: "de Daño" }];
  t.dañoBase = daño;
  // «Daña y hace sangrar» (Ivan, 26-12-2026): los colmillos y garras de quienes embisten; el de las formas lo pone sumarBonos.
  const muerden = cada.reduce((s, y) => s + y.muerde, 0);
  if (muerden) t.efectos.push({ valor: muerden, tipo: "de Sangrado" });
  if (otros.length) t.conNinken = otros.map((x) => x.nombre);
  if (cada[2]?.suma) t.delTercero = { daño: cada[2].suma, sangrado: cada[2].muerde };
  if (!fundidos) for (const x of otros) gastarAccion(x);
  return [`${otros.length ? "Gatsūga" : "Tsūga"}: ${daño} de Daño (Velocidad y Nivel de Sangrado${otros.length ? ` de ${cada.filter((y) => y.suma).map((y) => `${y.x.nombre}, ${y.suma}`).join("; de ")}` : ""})${muerden ? ` y ${muerden} de Sangrado de colmillos y garras` : ""}`];
}

