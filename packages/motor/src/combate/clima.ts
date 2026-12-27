/**
 * Combate: el clima de los Otenki (Kikou, OTEN101B; Ivan, 22-12-2026: «perfecto»). Es una condición
 * del campo para todos los que luchan: multiplica el Daño de dos elementos, cambia el Chakra que cuestan
 * otros dos y, según el clima, moja el suelo, pone niebla, frena o quita Chakra. Dura lo que dice su
 * nivel en el árbol y se acaba si el Otenki cae inconsciente o alguien lo cambia por otro.
 * Kishoujouhou (OTEN301E) lo potencia para su bando y Kageki Kishou (OTEN302E) lo hace extremo.
 *
 * Decisiones de Claude: si su ficha no dice el nivel del árbol, cuenta el que pide el clima; extremo, el
 * elemento débil baja a ×0,5; el clima nunca deja una estadística por debajo de 1 (ninguna técnica deja
 * inconsciente sola); el coste cambia al lanzar, no al mantener.
 *
 * Ivan (22-12-2026, «en el motor lo que se pueda se pone»): la bruma no deja ver a más de 15 m (con
 * Kishoujouhou, 10 los rivales y 25 los suyos; extrema, 1 m, tampoco los dōjutsu). Extremo además:
 * Diluvio, el campo sube 1 m de agua por turno; Sequía, el agua se va al turno siguiente; Tempestad, −20 %
 * a la Resistencia de lo que se levante o ya esté en pie; Huracán, quien se mueve no actúa y al revés, y
 * con 50 de Fuerza o menos no se mueve. Decisiones de Claude: a quien no alcanza a ver no le descubre
 * al ocultarse; el agua del Diluvio se queda al parar; la Sequía también seca ríos y lagos del mapa.
 * Lo narra Claude: los sellos «2 niveles más lentos» del Nevado (el motor no mide sellos) y las réplicas
 * de Gōsuto Daibu.
 */
import { quienLoSigue } from "./rastro.js";
import { COSTE_POR_CIENTO } from "./efectos-texto.js";
import { calcularFormula } from "../pasivas.js";
import type { Atributos, Cuerpo } from "../atributos.js";
import type { ClimaOtenki, Combate, Participante, TecnicaLanzada } from "./base.js";
import { estaInconsciente, perderVida } from "./ataque.js";
import { ajustarEscena, cambiarEscena } from "./medidores.js";
import { dañoAmbiental } from "./materiales.js";
import { distanciaEntre, enAgua } from "./posiciones.js";
import { DOJUTSU_VEN } from "./tecnicas.js";
import { atributosEnCombate, buscarParticipante, delBandoPJ, moverAumento, normal, valorDe } from "./preparar.js";
import { elementoLanzada } from "./resistencias.js";

export const KIKOU = "OTEN101B";
const POTENCIA = "OTEN301E";
const EXTREMO = "OTEN302E";
export const CLIMA = "Clima";

interface DatosClima {
  nivel: number;
  fuerte: string;
  debil: string;
  barato: string;
  caro: string;
  suelo?: "lluvia" | "nieve";
}
export const CLIMAS: Record<string, DatosClima> = {
  Soleado: { nivel: 0, fuerte: "katon", debil: "suiton", barato: "doton", caro: "fuuton" },
  Nublado: { nivel: 0, fuerte: "raiton", debil: "doton", barato: "suiton", caro: "katon" },
  Lluvioso: { nivel: 1, fuerte: "raiton", debil: "katon", barato: "suiton", caro: "doton", suelo: "lluvia" },
  Brumoso: { nivel: 1, fuerte: "suiton", debil: "doton", barato: "fuuton", caro: "raiton" },
  Nevado: { nivel: 2, fuerte: "fuuton", debil: "raiton", barato: "suiton", caro: "doton", suelo: "nieve" },
  Ventoso: { nivel: 2, fuerte: "raiton", debil: "doton", barato: "fuuton", caro: "katon" },
  Caluroso: { nivel: 3, fuerte: "doton", debil: "fuuton", barato: "katon", caro: "suiton" },
  Tormentoso: { nivel: 4, fuerte: "raiton", debil: "katon", barato: "fuuton", caro: "doton", suelo: "lluvia" },
};
/** Turnos según el nivel del árbol: 3, 5, 10 y, desde el 3, más que cualquier combate. */
const TURNOS = [3, 5, 10];
export const EFECTO_KIKOU = Object.keys(CLIMAS).map((n) => `1 de Clima ${n} (${n})`).join(" - ");

type ElementoAgua = { nombre: string; tipo: string; x: number; y: number };
/** Quita el agua del campo: el suelo mojado, la inundación y, con `deMapa`, el agua del escenario que diga. */
export function secarCampo(c: Combate, deMapa?: (e: ElementoAgua) => boolean): string | null {
  const antes = c.mapa?.elementos ?? [];
  const fuera = antes.filter((e) => e.tipo === "agua" && deMapa?.(e));
  if (!c.mojado && !c.inundado && !fuera.length) return null;
  delete c.mojado;
  delete c.inundado;
  if (c.mapa && fuera.length) {
    const delLugar = antes.slice(0, c.mapa.delLugar ?? 0).filter((e) => !fuera.includes(e)).length;
    c.mapa.elementos = antes.filter((e) => !fuera.includes(e));
    if (c.mapa.delLugar !== undefined) c.mapa.delLugar = delLugar;
  }
  for (const p of c.participantes) {
    if (p.sumergido && !enAgua(c, p.pos)) delete p.sumergido;
    ajustarEscena(c, p);
  }
  return `desaparece el agua del campo${fuera.length ? ` (${fuera.map((e) => e.nombre).join(", ")})` : ""}`;
}

/** Taki Nobori (OTEN002R): deja un estanque de 4 m de profundidad donde cae. */
export function dejarPoza(c: Combate, obj: Participante, t: TecnicaLanzada): string | null {
  const centro = t.centro ?? obj.pos;
  if (t.id !== "OTEN002R" || t.poza || !c.mapa || !centro) return null;
  t.poza = true;
  const radio = valorDe(t.efectos, /^de radio$/) || 10;
  c.mapa.elementos.push({ nombre: `Estanque de ${t.nombre}`, tipo: "agua", x: centro.x, y: centro.y, radio });
  return `Deja un estanque de ${radio} m de radio y 4 m de profundidad en (${centro.x}, ${centro.y}).`;
}

/** Las técnicas del clan necesitan su clima. */
const NECESITA: Record<string, string> = {
  OTEN001R: "Nublado", OTEN101E: "Soleado", OTEN102E: "Caluroso", OTEN103E: "Tormentoso",
  OTEN002R: "Lluvioso", OTEN201E: "Brumoso", OTEN202E: "Nevado", OTEN003R: "Ventoso",
};
export function motivoClima(c: Combate | undefined, p: Participante, id: string): string | null {
  if (!c) return null;
  if (enHuracan(c) && (p.metrosMovidos ?? 0) > 0) return `${p.nombre} ya se ha desplazado este turno: con el Huracán no se puede además actuar.`;
  const pide = NECESITA[id];
  if (pide && c.clima?.nombre !== pide) return `${p.nombre} necesita el clima ${pide} para esa técnica: antes, Kikou (${KIKOU}) con esa variante.`;
  if ((id === POTENCIA || id === EXTREMO) && c.clima?.de !== p.nombre) return `${p.nombre} no tiene ningún clima activo que potenciar: antes, Kikou (${KIKOU}).`;
  return null;
}

const mantiene = (c: Combate, id: string) => !!c.clima && !!buscarParticipante(c, c.clima.de)?.mantenidas.some((m) => m.id === id);
/** ¿Está el clima extremo, y es uno de estos? */
const extremo = (c: Combate | undefined, ...nombres: string[]) => !!c?.clima && nombres.includes(c.clima.nombre) && mantiene(c, EXTREMO);
export const nieblaExtrema = (c: Combate) => extremo(c, "Brumoso");
const enHuracan = (c: Combate) => extremo(c, "Ventoso");

/** Huracán: por qué no puede desplazarse, o null. `actuara`: además piensa actuar este turno. */
export function motivoHuracan(c: Combate, p: Participante, actuara = false): string | null {
  if (!enHuracan(c)) return null;
  if (atributosEnCombate(p).FUE <= 50) return `${p.nombre} tiene 50 de Fuerza o menos: con el Huracán se tiene que sujetar y no se puede desplazar.`;
  return (p.acciones ?? 0) > 0 || actuara ? `Con el Huracán no se puede actuar y desplazarse en el mismo turno (${p.nombre}).` : null;
}

/** Tempestad: −20 % a defensas, armaduras y estructuras. */
export const enTempestad = (c: Combate | undefined, n: number) => (extremo(c, "Nublado", "Tormentoso") ? Math.floor(n * 0.8) : n);
const DEFENSA = /^de resistencia( al dano.*| a armas| a proyectiles.*| a aliados| contra .*)?$/;
/** Lo que ya estaba en pie cuando llega la Tempestad, una sola vez. */
function debilitarDefensas(c: Combate): string[] {
  if (!extremo(c, "Nublado", "Tormentoso") || c.clima!.tempestad) return [];
  c.clima!.tempestad = true;
  const menos = (n: number) => enTempestad(c, n);
  for (const p of c.participantes) {
    if (p.bloqueo) p.bloqueo.resistencia = menos(p.bloqueo.resistencia);
    if (p.escudo) p.escudo = menos(p.escudo);
    if (p.escudoElemental) p.escudoElemental = menos(p.escudoElemental);
    for (const b of p.escudoArmas ?? []) b.valor = menos(b.valor);
    for (const e of p.efectos) if (e.nombre === "Manta") e.valor = menos(e.valor);
  }
  for (const s of c.suelos ?? []) s.resistencia = menos(s.resistencia);
  return ["Tempestad: las defensas, armaduras y estructuras pierden el 20 % de su Resistencia."];
}

/** Metros a los que ve alguien con la bruma del clima; sin ella, sin límite. */
export function metrosQueVe(c: Combate, p: Participante): number {
  if (c.clima?.nombre !== "Brumoso") return Infinity;
  if (nieblaExtrema(c)) return 1;
  if (p.mantenidas.some((m) => DOJUTSU_VEN[m.id.replace(/:.*$/, "")]?.includes("niebla"))) return Infinity;
  if (!mantiene(c, POTENCIA)) return 15;
  return delBandoPJ(c, p) === delBandoPJ(c, buscarParticipante(c, c.clima.de)!) ? 25 : 10;
}
/** Por qué no puede ver a otro que se oculta (la bruma), o null. */
export function motivoNoLoVe(c: Combate, busca: Participante, oculto: Participante): string | null {
  const ve = metrosQueVe(c, busca);
  // La bruma es niebla: el rastro de un Ninken y los insectos de un Aburame la atraviesan (rastro.ts).
  if (quienLoSigue(c, busca, oculto)) return null;
  if (!busca.pos || !oculto.pos || distanciaEntre(busca.pos, oculto.pos) <= ve + 0.05) return null;
  return `Con la bruma, ${busca.nombre} no ve a más de ${ve} m y ${oculto.nombre} está más lejos.`;
}

const formulaDelOtenki = (c: Combate, f: string) => calcularFormula(f, atributosEnCombate(buscarParticipante(c, c.clima!.de)!)) ?? 0;

/** Kikou: cambia el clima. `nivel`: el de su árbol, si su ficha lo dice. */
export function cambiarClima(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (!c || t.id !== KIKOU) return [];
  const nombre = Object.keys(CLIMAS).find((n) => valorDe(t.efectos, new RegExp(`^de clima ${n.toLowerCase()}$`)) > 0);
  if (!nombre) return [];
  const d = CLIMAS[nombre]!;
  const nivel = Math.max(d.nivel, t.nivelArbol ?? 0);
  const clima: ClimaOtenki = { nombre, de: p.nombre, turnos: TURNOS[nivel] ?? null, lleva: 0 };
  const antes = c.clima?.nombre;
  if (c.clima?.tempestad) clima.tempestad = true;
  c.clima = clima;
  return [
    `Clima ${nombre}${clima.turnos ? `, ${clima.turnos} turnos` : ", todo el combate"}: ${describirClima(c)}`,
    // Lluvia y nieve mojan el suelo; la bruma es niebla. Al cambiar de clima se van las del anterior.
    ...(d.suelo || nombre === "Brumoso" || antes || c.escena?.clima ? cambiarEscena(c, { clima: d.suelo ?? null, ...(nombre === "Brumoso" ? { niebla: "niebla" as const } : antes === "Brumoso" ? { niebla: null } : {}) }) : []),
  ];
}

export function describirClima(c: Combate): string {
  if (!c.clima) return "";
  const d = CLIMAS[c.clima.nombre]!;
  const x = mantiene(c, EXTREMO);
  const n = x ? 15 : 10;
  const nombre = c.clima.nombre;
  const extra =
    nombre === "Brumoso"
      ? ` No se ve a más de ${x ? "1 m, tampoco con dōjutsu" : mantiene(c, POTENCIA) ? "10 m (su bando, 25)" : "15 m"}.`
      : !x
        ? ""
        : ({
            Soleado: " Sequía: el agua se evapora al turno siguiente.",
            Caluroso: " Sequía: el agua se evapora al turno siguiente.",
            Nublado: " Tempestad: −20 % a las defensas.",
            Tormentoso: " Tempestad: −20 % a las defensas.",
            Ventoso: " Huracán: en un turno se actúa o se desplaza, no las dos cosas; con 50 de Fuerza o menos, nadie se desplaza.",
            Lluvioso: " Diluvio: el campo se inunda 1 m por turno.",
          }[nombre] ?? "");
  return `${x ? "extremo; " : ""}Daño ${d.fuerte} ×${x ? "1,5" : "1,25"} y ${d.debil} ×${x ? "0,5" : "0,75"}; Chakra ${d.barato} −${n} y ${d.caro} +${n}, para todos.${extra}`;
}

/** El Daño de su elemento y, en la tormenta, +5 m a todo Raiton. */
export function aplicarClima(c: Combate | undefined, t: TecnicaLanzada): string[] {
  if (!c?.clima) return [];
  const d = CLIMAS[c.clima.nombre]!;
  const elemento = elementoLanzada(t);
  const notas: string[] = [];
  const x = mantiene(c, EXTREMO) ? 0.25 : 0;
  const por = elemento === d.fuerte ? 1.25 + x : elemento === d.debil ? 0.75 - x : 1;
  if (por !== 1) {
    let toca = false;
    t.efectos = t.efectos.map((e) => {
      if (e.valor === null || !/^de dano( por turno.*)?$/.test(normal(e.tipo).trim())) return e;
      toca = true;
      return { ...e, valor: Math.floor(e.valor * por) };
    });
    if (toca) notas.push(`Clima ${c.clima.nombre}: Daño ${elemento} ×${String(por).replace(".", ",")}`);
  }
  if (extremo(c, "Nublado", "Tormentoso")) {
    let toca = false;
    t.efectos = t.efectos.map((e) => {
      if (!e.valor || e.valor < 0 || !DEFENSA.test(normal(e.tipo).trim())) return e;
      toca = true;
      return { ...e, valor: enTempestad(c, e.valor) };
    });
    if (toca) notas.push("Tempestad: −20 % de Resistencia");
  }
  if (c.clima.nombre === "Tormentoso" && elemento === "raiton" && valorDe(t.efectos, /^de rango$/) > 0) {
    t.efectos.push({ valor: 5, tipo: "de Rango" });
    notas.push("Clima Tormentoso: +5 m de Rango");
  }
  return notas;
}

/**
 * Chakra que cuesta de verdad lanzar una técnica en este combate: el clima y el «Coste de Chakra» que
 * sufre (Shinkirou Doku, NAGA102E, +10 mientras dure; Chakra No Seiyaku, TENR301E, +20 el turno
 * siguiente; Ivan, 22-12-2026: «perfecto»). Lo que no cuesta Chakra sigue sin costar.
 */
export const COSTE_EXTRA = "Coste de Chakra";
export function costeEnCombate(c: Combate | null | undefined, p: Participante | null | undefined, t: Pick<TecnicaLanzada, "naturaleza" | "elemento">, coste: number): { coste: number; notas: string[] } {
  if (!c || !p || coste <= 0) return { coste, notas: [] };
  const notas: string[] = [];
  let suma = 0;
  for (const e of p.efectos.filter((x) => x.nombre === COSTE_EXTRA)) {
    suma += e.valor;
    notas.push(`${e.tecnica ?? "Chakra alterado"}: +${e.valor} de Chakra`);
  }
  for (const e of p.efectos.filter((x) => x.nombre === COSTE_POR_CIENTO)) {
    const mas = Math.ceil((coste * e.valor) / 100);
    suma += mas;
    notas.push(`${e.tecnica ?? "Pesadilla"}: un ${e.valor} % más, +${mas} de Chakra`);
  }
  if (c.clima) {
    const d = CLIMAS[c.clima.nombre]!;
    const n = mantiene(c, EXTREMO) ? 15 : 10;
    const el = elementoLanzada(t);
    const cambio = el === d.barato ? -n : el === d.caro ? n : 0;
    if (cambio) notas.push(`Clima ${c.clima.nombre}: ${cambio > 0 ? "+" : "−"}${n} de Chakra`);
    suma += cambio;
  }
  return { coste: Math.max(0, coste + suma), notas };
}

const CUERPO: (keyof Cuerpo)[] = ["salud", "velocidad", "tenketsu", "sigilo"];
const todas = (n: number) => Object.fromEntries(CUERPO.map((k) => [k, n]));

/** Lo que el clima suma o quita ahora a las estadísticas de cada uno. */
function aumentoDelClima(c: Combate, p: Participante): Record<string, number> {
  const nombre = c.clima!.nombre;
  const potenciado = mantiene(c, POTENCIA);
  const otenki = buscarParticipante(c, c.clima!.de)!;
  const suyo = delBandoPJ(c, p) === delBandoPJ(c, otenki);
  const res: Record<string, number> = {};
  const mas = (x: Record<string, number>) => {
    for (const [k, v] of Object.entries(x)) res[k] = (res[k] ?? 0) + v;
  };
  if (nombre === "Ventoso") mas({ velocidad: -formulaDelOtenki(c, (p.atributos as Atributos).FUE < 60 ? "MDESx2" : "MDESx1") });
  if (potenciado && nombre === "Soleado" && suyo) mas(todas(5));
  if (potenciado && nombre === "Nublado" && !suyo) mas(todas(-5));
  if (potenciado && nombre === "Nevado" && !suyo) mas({ velocidad: -formulaDelOtenki(c, "MDESx2") });
  if (potenciado && nombre === "Ventoso" && suyo) mas({ velocidad: formulaDelOtenki(c, "MDESx2") });
  if (nombre === "Nevado" && mantiene(c, EXTREMO)) mas(todas(-10));
  return res;
}

/** Rehace lo que el clima cambia en cada uno: al ponerlo, al potenciarlo y al cerrar el turno. */
export function ajustarClima(c: Combate | undefined): string[] {
  if (!c) return [];
  const notas: string[] = debilitarDefensas(c);
  for (const p of c.participantes) {
    ajustarEscena(c, p); // la niebla extrema
    const previa = p.efectos.find((e) => e.nombre === CLIMA);
    if (previa) {
      moverAumento(p, previa.aumento, -1);
      p.efectos = p.efectos.filter((e) => e !== previa);
    }
    const quiere = c.clima && !estaInconsciente(p) ? aumentoDelClima(c, p) : {};
    const aumento: Record<string, number> = {};
    for (const [k, v] of Object.entries(quiere)) {
      const real = Math.max(v, Math.min(0, 1 - p.cuerpoActual[k as keyof Cuerpo]));
      if (real) aumento[k] = real;
    }
    if (Object.keys(aumento).length) {
      moverAumento(p, aumento, 1);
      p.efectos.push({ nombre: CLIMA, valor: 0, nivel: null, turnos: null, tecnica: `Clima ${c.clima!.nombre}`, aumento });
    }
    if (JSON.stringify(previa?.aumento ?? {}) !== JSON.stringify(aumento)) {
      const dice = Object.entries(aumento).map(([k, v]) => `${v > 0 ? "+" : "−"}${Math.abs(v)} de ${k[0]!.toUpperCase()}${k.slice(1)}`);
      notas.push(`${p.nombre}, por el clima: ${dice.length ? dice.join(", ") : "recupera sus estadísticas"}.`);
    }
  }
  return notas;
}

/** Al cerrar el turno: lo que quita o da el clima y si se acaba. */
export function climaAlFinal(c: Combate): string[] {
  if (!c.clima) return [];
  const avisos: string[] = [];
  const otenki = buscarParticipante(c, c.clima.de);
  const { nombre } = c.clima;
  if (otenki && !estaInconsciente(otenki)) {
    const potenciado = mantiene(c, POTENCIA);
    for (const p of c.participantes) {
      if (estaInconsciente(p)) continue;
      const suyo = delBandoPJ(c, p) === delBandoPJ(c, otenki);
      const chakra = (nombre === "Caluroso" ? -5 : 0) + (potenciado && nombre === "Lluvioso" ? (suyo ? 10 : -10) : 0);
      if (chakra) {
        p.chakra = Math.max(0, Math.min(p.chakraMax, p.chakra + chakra));
        avisos.push(`Clima ${nombre}: ${p.nombre} ${chakra > 0 ? "recupera" : "pierde"} ${Math.abs(chakra)} de Chakra (${p.chakra} / ${p.chakraMax}).`);
      }
      const bruto = !potenciado || suyo ? 0 : nombre === "Caluroso" ? formulaDelOtenki(c, "MCCKx2") : nombre === "Tormentoso" ? formulaDelOtenki(c, "CCK/2") : 0;
      const daño = dañoAmbiental(p, bruto);
      if (daño) {
        perderVida(p, daño);
        avisos.push(`Clima ${nombre}: ${nombre === "Tormentoso" ? "un rayo cae sobre" : "el calor daña a"} ${p.nombre}: ${daño} de Daño (${p.vida} / ${p.vidaMax} PV).`);
      }
    }
    c.clima.lleva += 1;
    // «El agua y la nieve se evaporan tras 3 turnos.»
    const sequia = extremo(c, "Soleado", "Caluroso");
    if (sequia || (nombre === "Caluroso" && c.clima.lleva >= 3)) {
      const seca = secarCampo(c, sequia ? () => true : undefined);
      if (seca) avisos.push(`El calor evapora el agua: ${seca}.`);
    }
    if (extremo(c, "Lluvioso")) {
      c.inundado = (c.inundado ?? 0) + 1;
      avisos.push(`Diluvio: el campo queda bajo ${c.inundado} m de agua. Se camina por encima o se puede sumergir quien quiera.`);
    }
    if (c.clima.turnos !== null) c.clima.turnos -= 1;
  }
  if (!otenki || estaInconsciente(otenki) || c.clima.turnos === 0) {
    const eraBruma = nombre === "Brumoso";
    delete c.clima;
    avisos.push(`Se acaba el clima ${nombre}.`);
    if (CLIMAS[nombre]!.suelo || eraBruma) avisos.push(...cambiarEscena(c, { ...(CLIMAS[nombre]!.suelo ? { clima: null } : {}), ...(eraBruma ? { niebla: null } : {}) }));
  }
  return [...avisos, ...ajustarClima(c)];
}
