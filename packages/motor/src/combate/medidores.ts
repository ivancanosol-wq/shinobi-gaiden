/** Combate: medidores (parte de combate.ts, dividido por mecánica el 19-12-2026). */
import { tieneGakki } from "./aturdido.js";
import { medidorQuieto } from "./gigante.js";
import { gorduraApartada, perderGordura } from "./gordura.js";
import { aOscuras, iluminado } from "./luz.js";
import { bajoElAguaDe, distanciaEntre, enCueva, momentoDe } from "./posiciones.js";
import type { ModoArma } from "../armas.js";
import { TECNICAS_QUE_CORTAN, VARIANTE_QUE_CORTA } from "../cortes.js";
import { calcularChakra, calcularVida, modificador, type Atributos, type Cuerpo } from "../atributos.js";
import { tirarDado, type Aleatorio } from "../dados.js";
import { calcularFormula, efectosDe, type Atr, type EfectoCalculado } from "../pasivas.js";
import { reglaEspecialidad, type CondicionEsp, type ReglaEspecialidad } from "../especialidades.js";
import type { DatosInvocacion, InvocacionCalculada, FichaJefe } from "../invocaciones.js";
import { quitarEfecto } from "./ataque.js";
import { type Aura, type Combate, type EfectoActivo, type Escena, type MomentoEscena, type Participante, type TecnicaLanzada, type Visibilidad } from "./base.js";
import { BONOS, DURACION_BONO, atributosEnCombate, buscarParticipante, claseBono, delBandoPJ, esDaño, moverAumento, normal, tipoNoDaño, valorDe } from "./preparar.js";
import { ajustarLava } from "./lava.js";
import { fuentesAlFinal } from "./manos.js";
import { DE_ARENA, ajustarArena, esDe, hayTormenta } from "./arena.js";
import { ajustarNieve, llueveONieva } from "./hielo.js";
import { elementoLanzada, modoArmaDe } from "./resistencias.js";
import { nieblaExtrema } from "./clima.js";
import { desactivarMantenida, enNube, formulaDe, visionDeEscena } from "./tecnicas.js";
import { finDeTurno } from "./turno.js";
import { vasijaAlFinal } from "./vasija.js";
import { comer, maximoDeGordura } from "./shokuji.js";
// ---------------------------------------------------------------------------
// Medidores de clan: Gordura, Hidratación y Furor (decisión de Ivan, 16-12-2026)
// ---------------------------------------------------------------------------

export type NombreRecurso = "Gordura" | "Hidratación" | "Furor" | "Enjambres" | "Fuentes de agua";

/**
 * Medidores al empezar el combate, por los clanes del luchador (prefijo de los IDs de su
 * jutsu base): Akimichi, Gordura 20 + [MCCKx1] (Karorī Kontorōru; Ivan) y lo de Sokuseki; Hōzuki,
 * Hidratación = su Tenketsu (Mizu Junkan); Shijin, Furor 0 (Bis).
 */
export function prepararRecursos(p: Participante, clanes: string[], enjambres?: number | null): void {
  const atr = atributosEnCombate(p);
  const r: Participante["recursos"] = {};
  if (clanes.includes("AKIM")) {
    const g = maximoDeGordura(p);
    r.Gordura = { valor: g, max: g };
  }
  if (clanes.includes("HOZU")) r.Hidratación = { valor: p.cuerpoActual.tenketsu, max: p.cuerpoActual.tenketsu };
  if (clanes.includes("SHIJ")) r.Furor = { valor: 0, max: 999 };
  // Kamizuru (Ivan, 17-12-2026): enjambres vivos; mueren si pierden un choque o los atacan.
  if (clanes.includes("KAMI") && enjambres) r.Enjambres = { valor: enjambres, max: enjambres };
  // Aburame (Ivan, 27-12-2026): tantos como su Tenketsu; a la vez, los de su ficha (kikaichu.ts).
  if (clanes.includes("ABUR") && enjambres !== null && enjambres !== undefined) r.Enjambres = { valor: p.cuerpoActual.tenketsu, max: p.cuerpoActual.tenketsu, aLaVez: enjambres };
  if (Object.keys(r).length) p.recursos = { ...p.recursos, ...r };
}

/** Gasta puntos de un medidor; el motivo si no llega. */
export function gastarRecurso(p: Participante, nombre: NombreRecurso, n: number): string | null {
  const r = p.recursos?.[nombre];
  if (!r) return `${p.nombre} no tiene ${nombre}.`;
  if (nombre === "Hidratación" && medidorQuieto(p, nombre)) return null;
  if (n > r.valor) return `${p.nombre} solo tiene ${r.valor} de ${nombre}.`;
  r.valor -= n;
  return null;
}

/** Recupera puntos de un medidor, sin pasar del máximo. */
export function recuperarRecurso(p: Participante, nombre: NombreRecurso, n: number | "todo"): number {
  const r = p.recursos?.[nombre];
  if (!r || medidorQuieto(p, nombre)) return 0;
  const antes = r.valor;
  // La Gordura metida en un jutsu no está perdida: vuelve sola (gordura.ts).
  const max = nombre === "Gordura" ? r.max - gorduraApartada(p) : r.max;
  r.valor = Math.max(r.valor, n === "todo" ? max : Math.min(max, r.valor + n));
  return r.valor - antes;
}

/**
 * Lo que una técnica hace con los medidores al lanzarla:
 * - Furor (Shijin): cada Senritsu genera 1 carga (o su «Furor Generado»); Bis las consume
 *   todas: «Daño con 6 Cargas» solo con 6 o más, «Daño por Carga Extra desde 10» por cada
 *   carga desde la 10.ª (10 cargas = 1).
 * - Hidratación: «[-1] de Hidratación» la gasta al activarla (y cada turno, en finDeTurno).
 * - Gordura: «Gordura Regenerada» (Shokuji No Jutsu) recupera la perdida (shokuji.ts).
 */
export function usarRecursos(p: Participante, t: TecnicaLanzada, mantiene: boolean): string[] {
  const notas: string[] = [];
  const r = p.recursos;
  if (!r) return notas;
  if (r.Furor) {
    const conCargas = t.efectos.some((e) => /cargas?\b/.test(normal(e.tipo)));
    if (conCargas) {
      const n = r.Furor.valor;
      t.efectos = t.efectos.flatMap((e) => {
        const k = normal(e.tipo).trim();
        if (e.valor === null) return [e];
        const con = /^de dano con (\d+) cargas$/.exec(k);
        if (con) return n >= Number(con[1]) ? [{ valor: e.valor, tipo: "de Daño" }] : [];
        const desde = /^de dano por carga extra desde (\d+)$/.exec(k);
        if (desde) {
          const extra = n - Number(desde[1]) + 1;
          return extra > 0 ? [{ valor: e.valor * extra, tipo: "de Daño" }] : [];
        }
        return [e];
      });
      r.Furor.valor = 0;
      notas.push(`${t.nombre} consume ${n} cargas de Furor`);
    } else if (/^senritsu\b/i.test(t.nombre)) {
      const n = valorDe(t.efectos, /^de furor generado$/) || 1;
      r.Furor.valor += n;
      p.senritsu = true;
      notas.push(`+${n} de Furor (${r.Furor.valor})`);
    }
  }
  if (r.Hidratación) {
    const coste = -t.efectos.filter((e) => e.valor !== null && e.valor < 0 && /^de hidratacion$/.test(normal(e.tipo).trim())).reduce((s, e) => s + e.valor!, 0);
    if (coste > 0) {
      const motivo = gastarRecurso(p, "Hidratación", coste);
      notas.push(motivo ?? `−${coste} de Hidratación (${r.Hidratación.valor}${mantiene ? "; 1 más por turno" : ""})`);
    }
  }
  if (valorDe(t.efectos, /^de gordura regenerada$/) > 0) notas.push(...comer(p, valorDe(t.efectos, /^de resistencia$/)));
  return notas;
}

/**
 * Bonos de escena (Ivan, 18-12-2026: «me parece bien»). El narrador marca la escena
 * (momento del día y si se lucha bajo el agua) al empezar el combate o cuando cambia,
 * y el motor aplica solo lo que cumple su condición:
 * - Shoku: «Hiru:» de día y «Yoru:» de noche; al amanecer y al anochecer, los dos;
 *   sin cielo, ninguno. Hinoiri (SHOK101B): al bajar del 75 % del Chakra, [MCCKx1] de
 *   Control de Chakra de día o [MDESx1] de Velocidad de noche, 5 turnos, una vez por combate.
 * - Hoshigaki (HOSH101B): bajo el agua, [MFUEx1] de Velocidad y [MFUEx1] de Daño a sus
 *   Suiton, Taijutsu y armas empuñadas; con Same No Yūgō (HOSH102E) y el Samehada No Hifu
 *   (HOSH001R) mantenido, el doble.
 * - YUKI101B: solo dice a la app que es un Yuki (alcance del Kōri Shunpō, yuki.ts).
 */
export const PASIVAS_DE_ESCENA = ["SHOK101B", "HOSH101B", "SARU101B", "HYOT101B", "DOKA101B", ...DE_ARENA, "KAZA101B", "YUKI101B"];
export function prepararEscena(p: Participante, bases: { id: string; efectos: EfectoCalculado[] }[]): void {
  const de = bases.filter((x) => PASIVAS_DE_ESCENA.includes(x.id));
  // Kemukan (IBUR101B): el Iburi ve a través del humo.
  if (bases.some((x) => x.id === "IBUR101B")) p.veEn = ["humo"];
  // Jinton: Mōmoku (RYOT101B): los Ryotenbin en el aire ganan ventaja de Velocidad (posiciones.ts).
  if (bases.some((x) => x.id === "RYOT101B")) p.flota = true;
  if (tieneGakki(bases)) p.gakki = true;
  if (de.length) p.deEscena = de.map((x) => ({ id: x.id, efectos: x.efectos }));
}
export const hayHiru = (m?: MomentoEscena) => m === "dia" || m === "amanecer" || m === "anochecer";
export const hayYoru = (m?: MomentoEscena) => m === "noche" || m === "amanecer" || m === "anochecer";
export const NOMBRE_MOMENTO: Record<MomentoEscena, string> = { dia: "de día", noche: "de noche", amanecer: "al amanecer", anochecer: "al anochecer", sin_cielo: "sin cielo" };

/** La niebla de los lugares de Kiri es clara; la de la bruma de un Otenki, no (Ivan, 24-12-2026). */
export const nieblaDelLugar = (c: Combate, niebla: Escena["niebla"]): Escena["niebla"] => (niebla === "niebla" && c.mapa?.deKiri && c.clima?.nombre !== "Brumoso" ? "niebla_clara" : niebla);

/** Cambia la escena y rehace lo que depende de ella. */
export function cambiarEscena(c: Combate, escena: Escena): string[] {
  // Si deja de llover o nevar, el suelo sigue húmedo.
  if (llueveONieva(c) && escena.clima === null) c.mojado = true;
  c.escena = { ...c.escena, ...escena };
  const avisos = [`Escena: ${[c.escena.momento ? NOMBRE_MOMENTO[c.escena.momento] : null, c.escena.bajoElAgua ? "bajo el agua" : null, c.escena.niebla ? { niebla: "con niebla densa", niebla_clara: "con niebla clara", humo: "con humo denso" }[c.escena.niebla] : null, c.escena.clima ? `con ${c.escena.clima}` : null].filter(Boolean).join(", ") || "sin marcar"}.`];
  for (const p of c.participantes) avisos.push(...ajustarEscena(c, p));
  const vision = c.participantes.filter((p) => visionDeEscena(p) > 0).map((p) => `${p.nombre} ${visionDeEscena(p)}`);
  if (vision.length) avisos.push(`Reducción de Visión por la escena (Esquiva y búsqueda): ${vision.join(", ")}.`);
  return avisos;
}

/** El doble de los Hoshigaki: Same No Yūgō con el Samehada No Hifu mantenido. */
export const dobleTiburon = (p: Participante) => (p.especialidades ?? []).includes("HOSH102E") && p.mantenidas.some((m) => m.id === "HOSH001R") ? 2 : 1;

/** Se enciende o se apaga un fuego: cambia quién ve bien a oscuras (luz.ts). */
export const cambiaLaLuz = (c: Combate): void => {
  for (const q of c.participantes) ajustarEscena(c, q);
};

/** Rehace los efectos de escena de un participante (se llama al cambiar la escena y en cada fin de turno). */
export function ajustarEscena(c: Combate, p: Participante): string[] {
  const avisos: string[] = [];
  const v = new Set<Visibilidad>();
  // Cerca de un fuego se ve como de día (luz.ts; Ivan, 23-12-2026).
  if (aOscuras(c, p.pos) && !iluminado(c, p.pos)) v.add("noche");
  // Tentai Kage: dentro de su zona no cuenta la niebla natural; de día, tampoco la de técnicas de nivel 2 o menor.
  const astros = aurasSobre(c, p);
  const sol = astros.some((a) => a.hiru > 0);
  // Los de Kiri están hechos a la niebla (Ivan, 23-12-2026).
  if (c.escena?.niebla && !(c.escena.niebla !== "humo" && (astros.length || esDe(c, p, "kiri")))) v.add(c.escena.niebla);
  if (nieblaExtrema(c)) v.add("niebla_extrema");
  if (hayTormenta(c) && !enCueva(c, p.pos)) v.add("tormenta");
  for (const n of c.nubes ?? []) {
    if (!enNube(n, p)) continue;
    const de = buscarParticipante(c, n.de);
    if (n.libraBando && de && delBandoPJ(c, de) === delBandoPJ(c, p)) continue;
    if (sol && (n.nivel ?? 99) <= 2) continue;
    v.add(n.tipo);
  }
  if (v.size) p.visionEscena = [...v];
  else delete p.visionEscena;
  avisos.push(...ajustarVoluntad(c, p));
  if (!p.deEscena) return avisos;
  avisos.push(...ajustarNieve(c, p), ...ajustarArena(c, p), ...ajustarLava(c, p));
  const previa = p.efectos.find((e) => e.nombre === "Escena");
  const hosh = p.deEscena.find((x) => x.id === "HOSH101B");
  const vel = hosh && bajoElAguaDe(c, p) ? (hosh.efectos.find((e) => /^de velocidad$/i.test(e.tipo))?.valor ?? 0) * dobleTiburon(p) : 0;
  if ((previa?.aumento?.velocidad ?? 0) !== vel) {
    if (previa) {
      quitarEfecto(p, previa);
      p.efectos = p.efectos.filter((e) => e !== previa);
    }
    if (vel > 0) {
      const aumento = { velocidad: vel };
      moverAumento(p, aumento, 1);
      p.efectos.push({ nombre: "Escena", valor: vel, nivel: null, turnos: null, origen: "HOSH101B", tecnica: "Same No Ketsumyaku", aumento });
      avisos.push(`${p.nombre} bajo el agua: +${vel} de Velocidad (Same No Ketsumyaku).`);
    } else if (previa) avisos.push(`${p.nombre} sale del agua: pierde la Velocidad del Same No Ketsumyaku.`);
  }
  avisos.push(...hinoiri(c, p));
  return avisos;
}

/**
 * Voluntad de Fuego (Hi No Ishi, SARU101B; Ivan, 20-12-2026). Si el Sarutobi lucha en defensa de
 * Konoha o en una misión de guerra por Konoha (lo marca el narrador en la escena), suma [MCCKx1]
 * al Daño de cada golpe y resta [MCCKx1] a cada golpe que recibe; si además protege algo, otra
 * vez. Hi No Ishi No Keishō (SARU202E): los aliados que nombre el narrador, si defienden Konoha o
 * protegen algo, lo aplican una vez más con su propio [MCCKx1]; no se acumula. Si el Sarutobi
 * muere, sigue mientras quien lo mató siga en el combate. El del Kage (toda la aldea) es narrado.
 */
export const LIMITE_KEISHO: Record<string, number> = { academia: 1, genin: 1, chunin: 2, jonin: 3 };
export function vecesHiNoIshi(c: Combate, p: Participante): number {
  if (!p.deEscena?.some((x) => x.id === "SARU101B")) return 0;
  const esta = (l?: string[]) => (l ?? []).some((n) => n.toLowerCase() === p.nombre.toLowerCase());
  if (!esta(c.escena?.konoha)) return 0;
  return esta(c.escena?.protegen) ? 2 : 1;
}
/** El Sarutobi que le extiende el Keishō, si lo hay y sigue valiendo. */
function sarutobiDelKeisho(c: Combate, p: Participante): Participante | undefined {
  if (!(c.escena?.keisho ?? []).some((n) => n.toLowerCase() === p.nombre.toLowerCase())) return undefined;
  const esta = (l?: string[]) => (l ?? []).some((n) => n.toLowerCase() === p.nombre.toLowerCase());
  if (!esta(c.escena?.konoha) && !esta(c.escena?.protegen)) return undefined;
  return c.participantes.find((s) => {
    if (s === p || delBandoPJ(c, s) !== delBandoPJ(c, p) || !(s.especialidades ?? []).includes("SARU202E")) return false;
    if (s.vida > 0) return vecesHiNoIshi(c, s) > 0;
    // Muerto: mientras los aliados se enfrenten al responsable de su muerte.
    const quien = s.golpeadoPor ? buscarParticipante(c, s.golpeadoPor) : undefined;
    return !!quien && quien.vida > 0 && !quien.escapado;
  });
}
export function ajustarVoluntad(c: Combate, p: Participante): string[] {
  const veces = vecesHiNoIshi(c, p) + (sarutobiDelKeisho(c, p) ? 1 : 0);
  const valor = veces * formulaDe(p, "[MCCKx1]");
  if ((p.voluntad ?? 0) === valor) return [];
  const antes = p.voluntad ?? 0;
  if (valor > 0) p.voluntad = valor;
  else delete p.voluntad;
  return [valor > 0 ? `${p.nombre}: Voluntad de Fuego, +${valor} de Daño y −${valor} a cada golpe que recibe.` : antes ? `${p.nombre} pierde la Voluntad de Fuego.` : ""].filter(Boolean);
}

/** Hinoiri: al bajar del 75 % del Chakra, una vez por combate. */
export function hinoiri(c: Combate | undefined, p: Participante): string[] {
  const shok = p.deEscena?.find((x) => x.id === "SHOK101B");
  const m = momentoDe(c, p);
  if (!shok || !m || m === "sin_cielo" || p.gastadas?.includes("SHOK101B") || p.chakra >= p.chakraMax * 0.75) return [];
  const cck = hayHiru(m) ? shok.efectos.find((e) => /control de chakra/i.test(e.tipo))?.valor ?? 0 : 0;
  const vel = hayYoru(m) ? shok.efectos.find((e) => /velocidad/i.test(e.tipo))?.valor ?? 0 : 0;
  if (!cck && !vel) return [];
  const aumento: Record<string, number> = { ...(cck ? { CCK: cck } : {}), ...(vel ? { velocidad: vel } : {}) };
  moverAumento(p, aumento, 1);
  p.efectos.push({ nombre: "Hinoiri", valor: cck || vel, nivel: null, turnos: 5, origen: "SHOK101B", tecnica: "Hinoiri", aumento });
  p.gastadas = [...(p.gastadas ?? []), "SHOK101B"];
  return [`${p.nombre} baja del 75 % de Chakra (Hinoiri): ${[cck ? `+${cck} de Control de Chakra` : "", vel ? `+${vel} de Velocidad` : ""].filter(Boolean).join(" y ")} durante 5 turnos.`];
}

export const TENTAI_KAGE = "SHOK203E";
/** Las zonas de Tentai Kage que cubren a p (van con quien las lanzó). */
export function aurasSobre(c: Combate, p: Participante): Aura[] {
  if (!p.pos) return [];
  return (c.auras ?? []).filter((a) => {
    const de = buscarParticipante(c, a.de);
    return !!de?.pos && distanciaEntre(de.pos, p.pos!) <= a.radio + 0.05;
  });
}
/** Tentai Kage (SHOK203E; Ivan, 20-12-2026): la zona va con quien la lanza, 3 turnos. Presencia, quitada (Ivan). */
function crearTentaiKage(c: Combate, p: Participante, t: TecnicaLanzada, m: MomentoEscena): string[] {
  const radio = valorDe(t.efectos, /^de radio$/);
  const hiru = valorDe(t.efectos, /^de dano extra a efectos hiru$/);
  t.efectos = t.efectos.filter((e) => !/^de (radio|dano extra a efectos hiru)$/.test(normal(e.tipo)));
  const aura: Aura = { de: p.nombre, tecnica: t.nombre, origen: TENTAI_KAGE, radio, turnos: 3, hiru, yoru: hayYoru(m) };
  c.auras = [...(c.auras ?? []).filter((a) => !(a.de === p.nombre && a.origen === TENTAI_KAGE)), aura];
  for (const q of c.participantes) ajustarEscena(c, q);
  const partes = [`zona de ${radio} m alrededor de ${p.nombre} (va con él), 3 turnos, sin niebla natural dentro`];
  if (hiru) partes.push(`de día disipa las nieblas y humos de técnicas de nivel 2 o menor y da +${hiru} al Daño Hiru de lo que se lance dentro`);
  if (aura.yoru) partes.push("de noche los rivales bajo el cielo de la zona brillan y no pueden ocultarse");
  return [`${t.nombre}: ${partes.join("; ")}.`];
}
/** Tentai Kage de noche: quien está en la zona de un rival brilla y no se puede ocultar. */
export function delatadoPorAstros(c: Combate, p: Participante): string | null {
  if (enCueva(c, p.pos)) return null;
  const a = aurasSobre(c, p).find((x) => {
    const de = buscarParticipante(c, x.de);
    return x.yoru && de && delBandoPJ(c, de) !== delBandoPJ(c, p);
  });
  return a ? `${p.nombre} brilla bajo la luz estelar de ${a.tecnica} (${a.de}): no puede ocultarse en la zona.` : null;
}
/** Final del turno: las zonas de Tentai Kage se gastan (o se van si cae quien la lanzó). */
export function aurasAlFinal(c: Combate): string[] {
  if (!c.auras?.length) return [];
  const avisos: string[] = [];
  c.auras = c.auras.filter((a) => {
    a.turnos -= 1;
    const de = buscarParticipante(c, a.de);
    if (a.turnos > 0 && de && de.vida > 0) return true;
    avisos.push(`Se apaga la zona de ${a.tecnica} de ${a.de}.`);
    return false;
  });
  return avisos;
}

/** Lo que la escena cambia en una técnica al lanzarla: Hiru/Yoru de los Shoku y el Daño de los Hoshigaki. */
export function aplicarEscena(p: Participante, t: TecnicaLanzada, c?: Combate): string[] {
  const notas: string[] = [];
  const m = momentoDe(c, p);
  const marcadas = t.efectos.filter((e) => e.valor === null && /^(hiru|yoru):/i.test(e.tipo.trim()));
  if (marcadas.length) {
    if (!m) notas.push(`${t.nombre}: sus efectos Hiru y Yoru dependen del momento del día; marca la escena (momento) para que el motor los aplique.`);
    else {
      const quedan: string[] = [];
      for (const e of marcadas) {
        const x = /^(hiru|yoru):\s*(-?\d+(?:[.,]\d+)?)\s+(.+)$/i.exec(e.tipo.trim());
        const activo = x && (x[1]!.toLowerCase() === "hiru" ? hayHiru(m) : hayYoru(m));
        const i = t.efectos.indexOf(e);
        if (activo) {
          // Tentai Kage (Hiru): lo Hiru que hace daño, lanzado dentro de su zona, gana daño.
          const extra = x[1]!.toLowerCase() === "hiru" && esDaño(x[3]!) && c ? aurasSobre(c, p).reduce((s, a) => s + a.hiru, 0) : 0;
          const valor = Number(x[2]!.replace(",", ".")) + extra;
          t.efectos.splice(i, 1, { valor, tipo: x[3]! });
          quedan.push(`${x[1]} ${valor} ${x[3]}${extra ? ` (+${extra} de Tentai Kage)` : ""}`);
        } else if (x) t.efectos.splice(i, 1);
      }
      notas.push(`${t.nombre} ${NOMBRE_MOMENTO[m]}: ${quedan.length ? quedan.join(", ") : "sin efecto Hiru ni Yoru"}.`);
    }
  }
  // Getsuei: de noche cada columna cae en un radio de 5 metros.
  if (t.id === "SHOK101E" && hayYoru(m)) {
    t.efectos.push({ valor: 5, tipo: "de Radio" });
    notas.push(`${t.nombre} (Yoru): cae en un área de 5 m de Radio.`);
  }
  if (c && m && t.id.replace(/:.*$/, "") === TENTAI_KAGE) notas.push(...crearTentaiKage(c, p, t, m));
  if (p.voluntad && dañoDe(t) > 0) {
    t.efectos.push({ valor: p.voluntad, tipo: "de Daño" });
    notas.push(`Voluntad de Fuego: +${p.voluntad} de Daño`);
  }
  const hosh = p.deEscena?.find((x) => x.id === "HOSH101B");
  if (hosh && bajoElAguaDe(c, p) && dañoDe(t) > 0) {
    const n = normal(t.naturaleza);
    const vale = /taijutsu/.test(n) || elementoLanzada(t).includes("suiton") || modoArmaDe(t) === "empuñada";
    const d = (hosh.efectos.find((e) => /^de dano$/.test(normal(e.tipo)))?.valor ?? 0) * dobleTiburon(p);
    if (vale && d > 0) {
      t.efectos.push({ valor: d, tipo: "de Daño" });
      notas.push(`Same No Ketsumyaku bajo el agua: +${d} de Daño`);
    }
  }
  return notas;
}

/**
 * Sanshoku No Ganyaku (AKIM301E; Ivan, 18-12-2026: «si no está en el motor es que no»). Tres
 * píldoras en orden: verde, amarilla y roja. Cada una llena la Gordura y da su bono ([MFUEx1] de
 * Fuerza, [MFUEx1] de Velocidad, [MCCKx1] de Resistencia) y una especialidad que no tenga
 * (la elige el jugador; si no, Claude) durante [MFUEx1] turnos. Al acabar pierde toda la
 * Gordura; tras la roja, cae inconsciente. Una píldora nueva sustituye a la anterior.
 */
export const COLORES_PILDORA = ["verde", "amarilla", "roja"] as const;
export function motivoPildora(p: Participante, color: string): string | null {
  const i = COLORES_PILDORA.indexOf(normal(color).trim() as (typeof COLORES_PILDORA)[number]);
  if (i < 0) return `Di qué píldora toma en «variante»: ${COLORES_PILDORA.join(", ")}.`;
  if (!p.recursos?.Gordura) return `${p.nombre} no tiene Gordura: las píldoras son de los Akimichi.`;
  const tomadas = p.pildoras ?? 0;
  if (i !== tomadas) return tomadas >= 3 ? `${p.nombre} ya ha tomado las tres píldoras.` : `Las píldoras van en orden: ahora le toca la ${COLORES_PILDORA[tomadas]}.`;
  return null;
}
export function tomarPildora(p: Participante, color: string, especialidad?: string): string[] {
  const mal = motivoPildora(p, color);
  if (mal) return [mal];
  const i = COLORES_PILDORA.indexOf(normal(color).trim() as (typeof COLORES_PILDORA)[number]);
  const notas: string[] = [];
  const previa = p.efectos.find((e) => e.nombre === "Píldora");
  if (previa) {
    quitarPildora(p, previa);
    p.efectos = p.efectos.filter((e) => e !== previa);
  }
  const atr = atributosEnCombate(p);
  const turnos = Math.max(1, calcularFormula("MFUEx1", atr) ?? 1);
  const g = recuperarRecurso(p, "Gordura", "todo");
  const valor = calcularFormula(i === 2 ? "MCCKx1" : "MFUEx1", atr) ?? 0;
  const aumento: Record<string, number> = i === 0 ? { FUE: valor } : i === 1 ? { velocidad: valor } : {};
  moverAumento(p, aumento, 1);
  if (i === 2) p.escudo = (p.escudo ?? 0) + valor;
  const nueva = especialidad && !(p.especialidades ?? []).includes(especialidad) ? especialidad : undefined;
  if (nueva) p.especialidades = [...(p.especialidades ?? []), nueva];
  p.efectos.push({ nombre: "Píldora", valor, nivel: null, turnos, origen: "AKIM301E", tecnica: `Píldora ${COLORES_PILDORA[i]}`, ...(Object.keys(aumento).length ? { aumento } : {}), ...(nueva ? { especialidad: nueva } : {}) });
  p.pildoras = i + 1;
  const bono = i === 0 ? `+${valor} de Fuerza` : i === 1 ? `+${valor} de Velocidad` : `${valor} de Resistencia`;
  notas.push(`Píldora ${COLORES_PILDORA[i]}: +${g} de Gordura (${p.recursos!.Gordura!.valor}), ${bono}${nueva ? ` y la especialidad ${nueva}` : ""} durante ${turnos} turnos${i === 2 ? "; al acabar cae inconsciente" : ""}.`);
  if (!especialidad) notas.push("La píldora da también una especialidad que no tenga: la elige el jugador; si no dice, elígela tú y pásala en «con».");
  return notas;
}
/** La especialidad que le presta ahora una píldora: la usa como si la hubiera aprendido. */
export const especialidadesPrestadas = (p: Participante | undefined): string[] => p?.efectos.flatMap((e) => (e.nombre === "Píldora" && e.especialidad ? [e.especialidad] : [])) ?? [];
/** Quita lo que da una píldora (sin la Gordura ni la inconsciencia, que van al acabar). */
export function quitarPildora(p: Participante, e: EfectoActivo): void {
  if (e.aumento) moverAumento(p, e.aumento, -1);
  if (e.tecnica === "Píldora roja" && p.escudo) p.escudo = Math.max(0, p.escudo - e.valor);
  if (e.especialidad) desactivarMantenida(p, e.especialidad);
  if (e.especialidad) p.especialidades = (p.especialidades ?? []).filter((x) => x !== e.especialidad);
  delete e.aumento;
}
export function finDePildora(p: Participante, e: EfectoActivo): string[] {
  quitarPildora(p, e);
  const avisos = [`Se acaba la ${e.tecnica} de ${p.nombre}: pierde toda la Gordura${e.especialidad ? ` y la especialidad ${e.especialidad}` : ""}.`];
  for (const m of p.mantenidas) perderGordura(p, m.id, true);
  if (p.recursos?.Gordura) p.recursos.Gordura.valor = Math.min(0, p.recursos.Gordura.valor);
  if (e.tecnica === "Píldora roja") {
    p.efectos.push({ nombre: "Inconsciencia", valor: 1, nivel: null, turnos: null, origen: "AKIM301E", tecnica: "Píldora roja" });
    avisos.push(`${p.nombre} pierde el conocimiento tras la tercera píldora.`);
  }
  return avisos;
}

/** Final del turno: Furor sin Senritsu se pierde; las mantenidas con «[-1] de Hidratación» la cobran. */
export function recursosAlFinal(p: Participante): string[] {
  const avisos: string[] = [];
  const r = p.recursos;
  if (!r) return avisos;
  avisos.push(...fuentesAlFinal(p, (id) => desactivarMantenida(p, id)));
  if (r.Furor && !p.senritsu && r.Furor.valor > 0) {
    avisos.push(`${p.nombre} no ha tocado ningún Senritsu: pierde ${r.Furor.valor} cargas de Furor.`);
    r.Furor.valor = 0;
  }
  p.senritsu = false;
  // Hachimitsu No Kaifuku: «[1] de Enjambre Regenerado por Turno», hasta el máximo.
  if (r.Enjambres) {
    const n = p.mantenidas.reduce((s, m) => s + valorDe(m.efectos ?? [], /^de enjambres? regenerados? por turno$/), 0);
    const g = n ? recuperarRecurso(p, "Enjambres", n) : 0;
    if (g) avisos.push(`${p.nombre} regenera ${g} enjambre${g > 1 ? "s" : ""} (${r.Enjambres.valor}/${r.Enjambres.max}).`);
    avisos.push(...vasijaAlFinal(p));
  }
  if (r.Hidratación) {
    for (const m of [...p.mantenidas]) {
      const coste = -(m.efectos ?? []).filter((e) => e.valor !== null && e.valor < 0 && /^de hidratacion$/.test(normal(e.tipo).trim())).reduce((s, e) => s + e.valor!, 0);
      if (!coste) continue;
      if (gastarRecurso(p, "Hidratación", coste)) {
        desactivarMantenida(p, m.id);
        avisos.push(`${p.nombre} no tiene Hidratación para mantener ${m.nombre}: se desactiva.`);
      }
    }
  }
  return avisos;
}

/** Da los bonos de una técnica recién lanzada a quien toque (ver BONOS). */
export function darBonos(p: Participante, t: TecnicaLanzada, mantiene: boolean, c?: Combate, aliados?: Participante[]): string[] {
  const notas: string[] = [];
  for (const e of t.efectos) {
    const b = claseBono(e);
    if (!b || (b.para === "propio" && mantiene)) continue; // la mantenida propia se lee en vivo
    const usos = /proximas (\d+) ofensivas/.exec(normal(e.tipo)) ?? (b.usos ? [, String(b.usos)] : null);
    const turnos = b.turnos ?? (mantiene || usos ? null : b.para === "campo" ? valorDe(t.efectos, /^de turnos de duracion$/) || null : DURACION_BONO[t.id] ?? null);
    const tipo = tipoNoDaño(e.tipo);
    const bono: EfectoActivo = {
      nombre: `Bono ${tipo ?? "de Daño"}`,
      ...(tipo ? { tipo } : {}),
      ...(b.resiste ? { resiste: b.resiste } : {}),
      valor: e.valor!,
      nivel: null,
      turnos,
      origen: t.id,
      bono: b.a,
      tecnica: t.nombre,
      ...(mantiene ? { de: p.nombre } : {}),
      ...(usos ? { usos: Number(usos[1]) } : {}),
    };
    const cuanto = `+${e.valor} ${tipo ?? "de Daño"}${b.a === "todos" ? "" : b.a === "ofensivas" ? ` en las próximas ${usos![1]} ofensivas` : ` a ${b.usos === 1 ? "la siguiente técnica " : ""}${b.a}`}`;
    const dura = mantiene ? "mientras la mantenga" : usos ? "" : turnos ? `${turnos} turnos` : "hasta el final del combate";
    if (b.para === "campo") {
      if (c) c.campo = [...(c.campo ?? []).filter((x) => x.origen !== t.id), bono];
      notas.push(`${t.nombre}: ${cuanto} para todos los que luchan${dura ? `, ${dura}` : ""}`);
      continue;
    }
    const a = b.para === "propio" ? [p] : aliados?.length ? aliados : b.para === "aliados" && c ? c.participantes.filter((x) => delBandoPJ(c, x) === delBandoPJ(c, p)) : [p];
    for (const q of a) q.efectos = [...q.efectos.filter((x) => !(x.bono && x.origen === t.id)), { ...bono }];
    notas.push(`${t.nombre}: ${cuanto} para ${a.map((x) => x.nombre).join(", ")}${dura ? `, ${dura}` : ""}`);
  }
  // Ryōshi No Rakuin: la siguiente técnica que impacte deja la marca.
  const marca = valorDe(t.efectos, /^de dano aumentado a otras tecnicas$/);
  if (marca > 0) {
    p.marca = { valor: marca, tecnica: t.nombre };
    notas.push(`${t.nombre}: la siguiente técnica que impacte deja la marca (${marca} % de Daño aumentado de otras técnicas durante 3 turnos)`);
  }
  return notas;
}

export const dañoDe = (t: TecnicaLanzada) => Math.max(0, t.efectos.filter((e) => e.valor !== null && esDaño(e.tipo)).reduce((s, e) => s + e.valor!, 0) - (t.calmada ?? 0));
export const resistenciaDe = (t: TecnicaLanzada) => valorDe(t.efectos, /^de resistencia$/);

/** Normas 13.8: una técnica ofensiva con mejoras de Velocidad o Destreza tiene esa ventaja. */
export const tieneVentajaVelocidad = (t: TecnicaLanzada) => valorDe(t.efectos, /^de (velocidad|destreza)$/) > 0;
