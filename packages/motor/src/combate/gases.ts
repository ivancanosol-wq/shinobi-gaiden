/**
 * Combate: gases, ciénagas y nidos con sitio en el mapa (Ivan, 24-12-2026: «Si» a que se queden donde caen).
 *
 * - Dokugiri Kotaro (KODO001R): quien esté dentro al cerrar el turno pierde 1 de Velocidad, que se suma
 *   turno a turno; al salir la recupera.
 * - Doku-Kyū Shotto (SPSA302E): cuatro esferas, una sobre cada uno de los cuatro rivales más cercanos (con
 *   `centro`, donde diga, separados por «;»): 5 m, 4 turnos, daño al cerrar cada uno y peor visión.
 * - Doku Kikan No Gisei (SPSA303E): 35 m alrededor del usuario, 2 turnos.
 * - Yuka No Kaensa (INSA102E): la ciénaga frena y quita Sigilo mientras se está dentro, 3 turnos.
 * - Okufukai Nesuto (KIDO303E): al 1.er y 2.º turno dentro, menos Velocidad; al 3.º, Inmovilización; al 4.º, Parálisis.
 * - Shikan Bakudan (HEIZ002R) y Kumo Tate: la niebla se queda donde estalla; Kiri Idō (HEIZ202E) la mueve.
 *
 * Los gases (no la ciénaga ni el nido) se van con un Fuuton que pase por ellos. Decisiones de Claude: al gas entra cualquiera, menos quien lo
 * lanza, y no hace daño dos veces por estar en dos nubes de la misma técnica; la ciénaga no estorba a quien
 * la llama ni a sus invocaciones; el nido, solo a los rivales; el Kotaro invertido es el máximo, [MINTx1]; la
 * niebla del Shikan Bakudan cubre 1 m, o [MCCKx1] con Enzan Bakuhatsu.
 */
import { aplicarEfecto, estaInconsciente, quitarEfecto, radioDeArea, recibir } from "./ataque.js";
import type { Combate, EfectoActivo, Nube, Participante, TecnicaLanzada } from "./base.js";
import { pasaPorZona } from "./babas.js";
import { cambiaLaLuz } from "./medidores.js";
import { distanciaEntre, distanciaPlana, miraA, type Punto } from "./posiciones.js";
import { buscarParticipante, delBandoPJ, normal, valorDe } from "./preparar.js";
import { conResistencias, elementoLanzada } from "./resistencias.js";
import { formulaDe, ponerNube } from "./tecnicas.js";
import { ensordecerDomos } from "./terreno.js";

const KOTARO = "KODO001R";
const ESFERAS = "SPSA302E";
const BOLSA = "SPSA303E";
const CIENAGA = "INSA102E";
const NIDO = "KIDO303E";
const SHIKAN = "HEIZ002R";
const IDO = "HEIZ202E";
const ENZAN = "HEIZ201E";
const VISION = "Reducción de Visión";

export interface Gas {
  clase: "lento" | "veneno" | "cienaga" | "nido";
  de: string;
  origen: string;
  tecnica: string;
  x: number;
  y: number;
  radio: number;
  /** Turnos que le quedan; null, mientras se mantenga. */
  turnos: number | null;
  valor: number;
  /** Reducción de Visión dentro. */
  vision?: number;
  /** Yūgen No Kiri (ilusiones.ts): quien está dentro no quiere salir; `libres`, los que ya lo han resistido. */
  mente?: true;
  libres?: string[];
  /** Turnos seguidos que lleva dentro cada uno. */
  dentro: Record<string, number>;
}

const redondo = (n: number) => Math.round(n * 10) / 10 + 0;
const deGas = (g: Gas) => g.clase === "lento" || g.clase === "veneno";
export const aspectoDeGas = (g: Gas): "humo" | "lodo" | "telaraña" => (g.clase === "cienaga" ? "lodo" : g.clase === "nido" ? "telaraña" : "humo");

function leToca(c: Combate, g: Gas, q: Participante): boolean {
  if (!q.pos || q.escapado || q.nombre === g.de || distanciaEntre(q.pos, g) > g.radio + 0.05) return false;
  if (g.clase === "cienaga") return q.invocador !== g.de;
  const dueño = buscarParticipante(c, g.de);
  return g.clase !== "nido" || !dueño || delBandoPJ(c, q) !== delBandoPJ(c, dueño);
}

/** Al lanzarlas. */
export function crearGases(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  const datos = zonasDe(c, p, t);
  if (!c || !datos.length) return [];
  c.gases = [...(c.gases ?? []).filter((g) => !(g.de === p.nombre && g.origen === t.id)), ...datos.map((d) => ({ ...d, de: p.nombre, origen: t.id, tecnica: t.nombre, dentro: {} }))];
  ajustarGases(c);
  const g = datos[0]!;
  const donde = datos.map((d) => `(${d.x}, ${d.y})`).join(", ");
  const que = {
    lento: "quien siga dentro al cerrar cada turno pierde 1 de Velocidad, que se suma",
    veneno: `quien siga dentro al cerrar cada turno recibe ${g.valor} de Daño`,
    cienaga: `quien esté dentro tiene −${g.valor} de Velocidad y de Sigilo`,
    nido: `cada rival dentro pierde ${g.valor} de Velocidad al cerrar el 1.er turno y otros tantos el 2.º, queda inmovilizado el 3.º y paralizado el 4.º`,
  }[g.clase];
  const gas = g.clase === "lento" || g.clase === "veneno";
  return [`${t.nombre}: ${datos.length > 1 ? `${datos.length} nubes` : "queda en el mapa"}, ${g.radio} m alrededor de ${donde}${g.turnos ? `, ${g.turnos} turnos` : ""}: ${que}${g.vision ? ` y ve peor (−${g.vision})` : ""}${gas ? "; un Fuuton que pase por ahí la dispersa" : ""}`];
}

function zonasDe(c: Combate | undefined, p: Participante, t: TecnicaLanzada): Omit<Gas, "de" | "origen" | "tecnica" | "dentro">[] {
  if (!c || !p.pos) return [];
  const aqui = { x: redondo(p.pos.x), y: redondo(p.pos.y) };
  const radio = radioDeArea(t);
  switch (t.id) {
    case KOTARO: {
      // «Frente a sí»: el borde de la nube, delante de él.
      const v = miraA(c, p) ?? { x: 0, y: 1 };
      const l = Math.hypot(v.x, v.y) || 1;
      const m = { x: v.x / l, y: v.y / l };
      return [{ clase: "lento", x: redondo(aqui.x + m.x * (radio + 0.5)), y: redondo(aqui.y + m.y * (radio + 0.5)), radio, turnos: Math.max(1, formulaDe(p, "MINTx1")), valor: 1, ...(t.como === "KODO101E" ? { mente: true as const } : {}) }];
    }
    case ESFERAS: {
      const valor = valorDe(t.efectos, /^de gas por turno$/);
      const rango = valorDe(t.efectos, /^de rango$/) || 50;
      const rivales = c.participantes.filter((q) => q.pos && !q.escapado && !estaInconsciente(q) && delBandoPJ(c, q) !== delBandoPJ(c, p) && distanciaEntre(q.pos, p.pos!) <= rango + 0.05);
      const sitios = rivales.sort((a, b) => distanciaEntre(a.pos!, p.pos!) - distanciaEntre(b.pos!, p.pos!)).slice(0, 4).map((q) => ({ x: redondo(q.pos!.x), y: redondo(q.pos!.y) }));
      return (sitios.length ? sitios : [aqui]).map((s) => ({ clase: "veneno" as const, ...s, radio, turnos: 4, valor, vision: valorDe(t.efectos, /^de niebla en el gas$/) }));
    }
    case BOLSA: {
      const valor = valorDe(t.efectos, /^de gas por turno$/);
      return valor ? [{ clase: "veneno", ...aqui, radio: 35, turnos: 2, valor }] : [];
    }
    case CIENAGA:
      return [{ clase: "cienaga", ...aqui, radio: redondo(formulaDe(p, "MCCKx10") / 2), turnos: 3, valor: valorDe(t.efectos, /^de freno en la cienaga$/) }];
    case NIDO: {
      const valor = valorDe(t.efectos, /^de telarana por turno$/);
      return valor ? [{ clase: "nido", ...aqui, radio, turnos: null, valor }] : [];
    }
  }
  return [];
}

/** `centro` en usar_tecnica: uno o varios puntos separados por «;». Null si no es de estas. */
export function moverGases(c: Combate, p: Participante, t: TecnicaLanzada, puntos: Punto[]): { resumen: string } | { motivo: string } | null {
  if (t.id === IDO) return moverNiebla(c, p, t, puntos[0]!);
  const suyas = (c.gases ?? []).filter((g) => g.de === p.nombre && g.origen === t.id);
  const modelo = suyas[0];
  if (!modelo || !p.pos) return null;
  if (t.id === NIDO || t.id === BOLSA) return { resumen: `${t.nombre} sale de ${p.nombre}: va a su alrededor.` };
  const max = t.id === ESFERAS ? 4 : 1;
  if (puntos.length > max) return { motivo: `${t.nombre}: ${max} punto${max > 1 ? "s" : ""} como mucho.` };
  const alcance = t.id === ESFERAS ? valorDe(t.efectos, /^de rango$/) || 50 : t.id === KOTARO ? modelo.radio + 0.5 : modelo.radio;
  const lejos = puntos.find((x) => distanciaPlana(p.pos!, x) > alcance + 0.05);
  if (lejos) return { motivo: `${t.nombre} llega a ${redondo(alcance)} m y (${lejos.x}, ${lejos.y}) está a ${redondo(distanciaPlana(p.pos, lejos))}.` };
  c.gases = [...c.gases!.filter((g) => !suyas.includes(g)), ...puntos.map((x) => ({ ...modelo, x: redondo(x.x), y: redondo(x.y), dentro: {} }))];
  ajustarGases(c);
  return { resumen: `${t.nombre}: ${modelo.radio} m alrededor de ${puntos.map((x) => `(${x.x}, ${x.y})`).join(", ")}.` };
}
export const esDeGases = (c: Combate, p: Participante, t: TecnicaLanzada): boolean => t.id === IDO || (c.gases ?? []).some((g) => g.de === p.nombre && g.origen === t.id);

/** Lo que solo dura mientras se está dentro: la ciénaga y la vista nublada. Al lanzarlo, al moverse y al cerrar el turno. */
export function ajustarGases(c: Combate): void {
  for (const q of c.participantes) {
    const dentro = (c.gases ?? []).filter((g) => leToca(c, g, q));
    const toca = (nombre: string, origen: string, valor: number, g: Gas | undefined) => {
      const previa = q.efectos.find((e) => e.nombre === nombre && e.origen === origen && e.enGas);
      if (previa && !g) {
        quitarEfecto(q, previa);
        q.efectos = q.efectos.filter((e) => e !== previa);
      } else if (g && !previa && valor > 0) aplicarEfecto(q, { nombre, valor, nivel: null, turnos: null, origen, tecnica: g.tecnica, enGas: true });
    };
    const cienaga = dentro.find((g) => g.clase === "cienaga");
    toca("Reducción de Velocidad", CIENAGA, Math.min(cienaga?.valor ?? 0, Math.max(0, q.cuerpoActual.velocidad - 1)), cienaga);
    toca("Reducción de Sigilo", CIENAGA, cienaga?.valor ?? 0, cienaga);
    const nubla = dentro.find((g) => g.vision);
    toca(VISION, ESFERAS, nubla?.vision ?? 0, nubla);
  }
}

/** Tras moverse alguien: lo que depende de dónde está. */
export function alMoverse(c: Combate): void {
  if (c.gases?.length) ajustarGases(c);
  ensordecerDomos(c);
}

const esDe = (e: EfectoActivo, g: Gas) => e.origen === g.origen && e.lanzador === g.de && !e.enGas;
function soltar(q: Participante, g: Gas): void {
  const van = q.efectos.filter((e) => esDe(e, g));
  for (const e of van) quitarEfecto(q, e);
  if (van.some((e) => e.nombre === "Inmovilización")) q.atrapado = 0;
  q.efectos = q.efectos.filter((e) => !van.includes(e));
}

/** Al cerrar el turno: lo que les pasa a los que siguen dentro, y las que se acaban. */
export function gasesAlFinal(c: Combate): string[] {
  const avisos: string[] = [];
  const dañados = new Set<string>();
  for (const g of c.gases ?? []) {
    const dueño = buscarParticipante(c, g.de);
    const acaba = g.turnos === null && !dueño?.mantenidas.some((m) => m.id === g.origen);
    const dentro = acaba ? [] : c.participantes.filter((q) => leToca(c, g, q));
    for (const n of Object.keys(g.dentro)) {
      if (dentro.some((q) => q.nombre === n)) continue;
      const q = buscarParticipante(c, n);
      if (q) soltar(q, g);
      delete g.dentro[n];
    }
    if (acaba) {
      g.turnos = 0;
      avisos.push(`Se deshace ${g.tecnica}.`);
      continue;
    }
    for (const q of dentro) {
      const n = (g.dentro[q.nombre] = (g.dentro[q.nombre] ?? 0) + 1);
      // Los de cada turno se suman.
      const pone = (nombre: string, valor: number) => aplicarEfecto(q, { nombre, valor, nivel: null, turnos: null, origen: g.origen, tecnica: g.tecnica, lanzador: g.de }, true);
      if (g.clase === "lento" && q.cuerpoActual.velocidad > 0) {
        pone("Reducción de Velocidad", 1);
        avisos.push(`${q.nombre} sigue en ${g.tecnica}: −1 de Velocidad (${q.cuerpoActual.velocidad}).`);
      }
      if (g.clase === "veneno" && !dañados.has(`${g.origen} ${g.de} ${q.nombre}`)) {
        dañados.add(`${g.origen} ${g.de} ${q.nombre}`);
        // Es veneno: su Resistencia al Veneno le resta.
        const llega = conResistencias(q, [{ nombre: "Daño por Turno", valor: g.valor, nivel: null, turnos: null, origen: g.origen, tecnica: g.tecnica, veneno: true }], { nombre: g.tecnica })[0]?.valor ?? 0;
        if (llega <= 0) continue;
        const r = recibir(q, llega, []);
        avisos.push(`${q.nombre} sigue en el gas de ${g.tecnica}: ${llega} de Daño (${r.vidaReceptor} PV)${r.muerte ? ` y, como estaba a 0 PV, muere${q.esPJ ? " (muerte_del_pj)" : ""}` : ""}.`);
      }
      if (g.clase === "nido") {
        if (n <= 2) pone("Reducción de Velocidad", Math.min(g.valor, q.cuerpoActual.velocidad));
        else if (n === 3) pone("Inmovilización", g.valor);
        else if (n === 4) pone("Parálisis", Math.max(1, q.cuerpoActual.velocidad));
        avisos.push(`Las redes de ${g.tecnica} se aferran a ${q.nombre} (${n}.º turno)${n <= 2 ? `: −${g.valor} de Velocidad (${q.cuerpoActual.velocidad})` : n === 3 ? ": queda inmovilizado" : n === 4 ? ": queda paralizado, envuelto en un capullo" : ""}.`);
      }
    }
    if (g.turnos !== null && (g.turnos -= 1) <= 0) {
      for (const n of Object.keys(g.dentro)) {
        const q = buscarParticipante(c, n);
        if (q) soltar(q, g);
      }
      avisos.push(`${g.clase === "cienaga" ? "La ciénaga" : "El gas"} de ${g.tecnica} se va.`);
    }
  }
  if (c.gases) c.gases = c.gases.filter((g) => g.turnos === null || g.turnos > 0);
  if (!c.gases?.length) delete c.gases;
  ajustarGases(c);
  return avisos;
}

/** Tras resolver un ataque: un Fuuton que pasa por un gas se lo lleva. */
export function dispersarGases(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada | null | undefined, llega: boolean): string | null {
  if (!t || !c.gases?.some(deGas) || !elementoLanzada(t).includes("fuuton")) return null;
  const van = c.gases.filter((g) => deGas(g) && pasaPorZona(c, g, a, o, t, llega));
  if (!van.length) return null;
  for (const g of van) for (const q of c.participantes) soltar(q, g);
  c.gases = c.gases.filter((g) => !van.includes(g));
  if (!c.gases.length) delete c.gases;
  ajustarGases(c);
  return `${t.nombre} dispersa ${[...new Set(van.map((g) => g.tecnica))].join(" y ")}.`;
}

// ---- La niebla de los Heizu ----

/** Estalla el Shikan Bakudan en ese punto. */
export function estallarShikan(c: Combate, p: Participante, punto: Punto, tecnica: string): string[] {
  const enzan = !!p.especialidades?.includes(ENZAN);
  const mcck = Math.max(1, formulaDe(p, "MCCKx1"));
  const centro = { x: redondo(punto.x), y: redondo(punto.y), ...(punto.z ? { z: punto.z } : {}) };
  return ponerNube(c, p, { tipo: "niebla_heizu", tecnica, origen: SHIKAN, turnos: mcck * (enzan ? 2 : 1), nivel: 1, centro, radio: enzan ? mcck : 1 });
}
/** Con mapa, su niebla sale donde da (marcarTerreno) y no llena el campo. */
export const esShikan = (t: Pick<TecnicaLanzada, "id">): boolean => t.id === SHIKAN;

const nieblasDe = (c: Combate, p: Participante): Nube[] => (c.nubes ?? []).filter((n) => n.origen === SHIKAN && n.de === p.nombre && n.centro);
export const motivoIdo = (c: Combate | undefined, p: Participante, id: string): string | null =>
  id === IDO && c && !nieblasDe(c, p).length ? `${p.nombre} no tiene en el campo ninguna niebla del Shikan Bakudan que mover.` : null;

/** Kiri Idō: la niebla más cercana a ese punto se desplaza hacia él, sus metros como mucho. */
function moverNiebla(c: Combate, p: Participante, t: TecnicaLanzada, punto: Punto): { resumen: string } | { motivo: string } {
  const n = nieblasDe(c, p).sort((a, b) => distanciaPlana(a.centro!, punto) - distanciaPlana(b.centro!, punto))[0];
  if (!n) return { motivo: motivoIdo(c, p, IDO) ?? "No hay niebla que mover." };
  // Se cuenta desde donde estaba al lanzarla: con `centro` se elige otra vez, no se suma.
  const desde = (t.niebla ??= { nube: n.centro!, desde: { ...n.centro! } });
  const nube = nieblasDe(c, p).find((x) => x.centro === desde.nube) ?? n;
  const metros = valorDe(t.efectos, /^de desplazamiento$/);
  const l = distanciaPlana(desde.desde, punto);
  const k = l > metros ? metros / l : 1;
  nube.centro = { ...desde.desde, x: redondo(desde.desde.x + (punto.x - desde.desde.x) * k), y: redondo(desde.desde.y + (punto.y - desde.desde.y) * k) };
  desde.nube = nube.centro;
  cambiaLaLuz(c);
  return { resumen: `La niebla de ${nube.tecnica} se desplaza hasta (${nube.centro.x}, ${nube.centro.y})${l > metros ? `: ${metros} m como mucho` : ""}.` };
}
export function lanzarIdo(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (t.id !== IDO || !c) return [];
  const rival = c.participantes.filter((q) => q.pos && !q.escapado && delBandoPJ(c, q) !== delBandoPJ(c, p)).sort((a, b) => distanciaPlana(a.pos!, p.pos ?? a.pos!) - distanciaPlana(b.pos!, p.pos ?? b.pos!))[0];
  if (!rival) return [];
  const r = moverNiebla(c, p, t, rival.pos!);
  return ["resumen" in r ? r.resumen.replace(/\.$/, " (con centro, hacia donde diga)") : r.motivo];
}
