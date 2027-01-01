/** Combate: preparar (parte de combate.ts, dividido por mecánica el 19-12-2026). */
import { motivoImita } from "./imitar.js";
import { esGenjutsu } from "./ilusiones.js";
import { mantenidasDeSuDueno } from "./ninken.js";
import { motivoAlterado } from "./alterados.js";
import { motivoCuerpoAjeno } from "./cuerpo-ajeno.js";
import type { ModoArma } from "../armas.js";
import { TECNICAS_QUE_CORTAN, VARIANTE_QUE_CORTA } from "../cortes.js";
import { calcularChakra, calcularVida, modificador, type Atributos, type Cuerpo } from "../atributos.js";
import { tirarDado, type Aleatorio } from "../dados.js";
import { calcularFormula, efectosDe, type Atr, type EfectoCalculado } from "../pasivas.js";
import { type CondicionEsp, type ReglaEspecialidad } from "../especialidades.js";
import type { DatosInvocacion, InvocacionCalculada, FichaJefe } from "../invocaciones.js";
import { recibir } from "./ataque.js";
import { ID_ESQUIVA, ID_POSTURA, type Combate, type EfectoActivo, type Participante, type TamanoCombate, type TecnicaLanzada } from "./base.js";
import { UMBRAL } from "./comparativas.js";
import { fuentesDentro } from "./manos.js";
import { dañoDe, prepararEscena, resistenciaDe } from "./medidores.js";
import { velocidadEnVuelo } from "./posiciones.js";
import { fueraDelCampo } from "./satetsu.js";
import { elementoLanzada, modoArmaDe } from "./resistencias.js";
import { comoSeSuelta, presaDe } from "./agarres.js";
import { APLASTADO, PARALIZADO } from "./sapos-serpientes.js";
import { esDeVeneno, tatchiEnArmas } from "./pactos.js";
import { formulaDe, registrarTecnica, reglasDe } from "./tecnicas.js";
// ---------------------------------------------------------------------------
// Preparar el combate
// ---------------------------------------------------------------------------

export interface DatosLuchador {
  nombre: string;
  atributos: Atributos;
  cuerpo: Cuerpo;
  /** PV y Chakra actuales (el PJ los trae de su ficha); si faltan, al máximo. */
  vida?: number;
  chakra?: number;
  /** Normas 13.9: varios NPC olvidables iguales como un solo grupo. */
  miembros?: number;
  /** Virtudes y defectos (solo cuentan Instinto de Supervivencia y Voluntad Vacilante). */
  rasgos?: string[];
  /** IDs de las especialidades que tiene (las que el motor aplica: especialidades.ts). */
  especialidades?: string[];
  /** Su primer elemento (normas 10.2 y 12). */
  primerElemento?: string;
  /** Compañero NPC que lucha en el bando del PJ (Ivan, 16-12-2026). */
  aliado?: boolean;
}

export function nuevoParticipante(d: DatosLuchador, esPJ = false): Participante {
  const miembros = Math.max(1, d.miembros ?? 1);
  const vidaUno = calcularVida(d.cuerpo, d.atributos);
  // Normas 13.9: PV de un miembro × miembros ÷ 2.
  const vidaMax = miembros > 1 ? Math.floor((vidaUno * miembros) / 2) : vidaUno;
  const chakraMax = calcularChakra(d.cuerpo, d.atributos);
  return {
    nombre: d.nombre,
    esPJ,
    ...(d.aliado && !esPJ ? { aliado: true } : {}),
    atributos: { ...d.atributos },
    cuerpo: { ...d.cuerpo },
    cuerpoActual: { ...d.cuerpo },
    vida: Math.min(vidaMax, d.vida ?? vidaMax),
    vidaMax,
    chakra: Math.min(chakraMax, d.chakra ?? chakraMax),
    chakraMax,
    esquiva: null,
    bloqueo: null,
    cooldowns: {},
    mantenidas: [],
    efectos: [],
    ultima: null,
    atrapado: 0,
    ...(miembros > 1 ? { miembros } : {}),
    ...(d.rasgos?.length ? { rasgos: d.rasgos.filter((r) => RASGOS_COMBATE.includes(r)) } : {}),
    // Todas las que tiene: muchas no están en REGLAS_ESPECIALIDAD y se miran por su ID en el archivo de su mecánica.
    ...(d.especialidades?.length ? { especialidades: [...d.especialidades] } : {}),
    ...(d.primerElemento ? { primerElemento: d.primerElemento } : {}),
  };
}

export function empezarCombate(pj: DatosLuchador, rivales: DatosLuchador[]): Combate {
  const nombres = new Set<string>();
  for (const n of [pj, ...rivales].map((x) => x.nombre.trim().toLowerCase())) {
    if (nombres.has(n)) throw new RangeError(`Hay dos participantes llamados «${n}»`);
    nombres.add(n);
  }
  if (rivales.every((r) => r.aliado)) throw new RangeError("Hace falta al menos un rival que no sea compañero del PJ");
  const participantes = [nuevoParticipante(pj, true), ...rivales.map((r) => nuevoParticipante(r))];
  participantes.forEach(fuentesDentro);
  return { turno: 1, participantes };
}

/** El PJ, sus compañeros NPC (Ivan, 16-12-2026) y las invocaciones de todos ellos van juntos; el resto, enfrente. */
export function delBandoPJ(c: Combate, p: Participante): boolean {
  if (p.esPJ || p.aliado) return true;
  const inv = p.invocador ? buscarParticipante(c, p.invocador) : undefined;
  return !!inv && inv !== p && delBandoPJ(c, inv);
}

export function buscarParticipante(c: Combate, nombre: string): Participante | undefined {
  const n = nombre.trim().toLowerCase();
  return c.participantes.find((p) => p.nombre.toLowerCase() === n) ?? (n === "pj" ? c.participantes.find((p) => p.esPJ) : undefined);
}

// ---------------------------------------------------------------------------
// Reglas sueltas
// ---------------------------------------------------------------------------

export type NivelIntensidad = "básico" | "medio" | "crítico";

/** Normas 14: Intensidad. Básico 1-14, medio 15-22, crítico 23 o más; 0 o menos no se aplica. */
export function nivelIntensidad(valor: number): NivelIntensidad | null {
  if (valor <= 0) return null;
  return valor <= 14 ? "básico" : valor <= 22 ? "medio" : "crítico";
}

export const CICLO = ["katon", "fuuton", "raiton", "doton", "suiton"];
export const normal = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ū/g, "uu")
    .replace(/futon/, "fuuton");

/** Normas 12: Katon > Fuuton > Raiton > Doton > Suiton > Katon. */
export function tieneVentajaElemental(a: string, b: string): boolean {
  // «Fūton» y «Fuuton» son lo mismo.
  const i = CICLO.indexOf(normal(a).replace(/^futon$/, "fuuton"));
  const j = CICLO.indexOf(normal(b).replace(/^futon$/, "fuuton"));
  return i >= 0 && j >= 0 && CICLO[(i + 1) % CICLO.length] === CICLO[j];
}

/** Normas 12: en un choque directo entre jutsus, quien tiene ventaja suma [MCCKx10]. */
export const bonoVentajaElemental = (atr: Atr) => modDe(atr, "CCK") * 10;

/** Normas 13.4: Potencial de Esquiva = MDES + MINT. */
export const potencialEsquiva = (atr: Atr) => modDe(atr, "DES") + modDe(atr, "INT");

/** Normas 13.4: Resistencia del Bloqueo = FUE + CCK. */
export const resistenciaBloqueo = (atr: Atr) => atr.FUE + atr.CCK;

/** Modificador en combate: el de normas 6.1 más lo que sumen los estados (Gigante, Diminuto). */
export function modDe(atr: Atr, k: "FUE" | "DES" | "CCK" | "INT"): number {
  return modificador(Math.max(0, Math.min(100, atr[k]))) + (atr.bonusM?.[k] ?? 0);
}

// ---------------------------------------------------------------------------
// Estados que cambian los números (normas 7 y 14)
// ---------------------------------------------------------------------------

export const RASGOS_COMBATE = ["Instinto de Supervivencia", "Voluntad Vacilante"];

/** Estadísticas y atributos que una técnica puede subir o reducir (normas 14). */
export const NOMBRE_ATR = { FUE: "Fuerza", DES: "Destreza", CCK: "Control de Chakra", INT: "Inteligencia" } as const;
export const ESTADISTICA: Record<string, keyof Cuerpo | keyof typeof NOMBRE_ATR> = {
  velocidad: "velocidad",
  sigilo: "sigilo",
  salud: "salud",
  tenketsu: "tenketsu",
  fuerza: "FUE",
  destreza: "DES",
  "control de chakra": "CCK",
  inteligencia: "INT",
};
export const NOMBRE_CUERPO: Record<keyof Cuerpo, string> = { velocidad: "Velocidad", sigilo: "Sigilo", salud: "Salud", tenketsu: "Tenketsu" };
export const esCuerpo = (k: string): k is keyof Cuerpo => k in NOMBRE_CUERPO;
export const nombreEstadistica = (k: keyof Cuerpo | keyof typeof NOMBRE_ATR) => (esCuerpo(k) ? NOMBRE_CUERPO[k] : NOMBRE_ATR[k]);

/** «velocidad y destreza», «control de chakra, velocidad y destreza» → claves; null si alguna no es una estadística o es a elegir («o»). */
export function estadisticasDe(t: string): (keyof Cuerpo | keyof typeof NOMBRE_ATR)[] | null {
  if (/\so\s/.test(` ${t} `)) return null;
  const partes = t.split(/,\s*|\s+y\s+/).map((x) => x.trim());
  const claves = partes.map((x) => ESTADISTICA[x]);
  return claves.every(Boolean) ? (claves as (keyof Cuerpo | keyof typeof NOMBRE_ATR)[]) : null;
}

/**
 * Normas 14 (decisión de Ivan, 13-12-2026): una técnica mantenida que da
 * «[X] de Velocidad», «de Fuerza»… sube esa estadística o atributo de quien la
 * mantiene mientras dure. En una técnica que no se mantiene, Velocidad y
 * Destreza son ventaja (13.8) y el resto lo narra Claude.
 */
export function aumentoDeMantenida(efectos: EfectoCalculado[]): Record<string, number> {
  const res: Record<string, number> = {};
  // Ugoki: su Velocidad es lo que pierde al moverse bajo el control, no una mejora (torpeza).
  if (valorDe(efectos, UMBRAL) > 0) return res;
  for (const e of efectos) {
    if (e.valor === null) continue;
    // Materiales de Dōka («10 de Velocidad de menos») y Rakanken («5 de Control de Chakra de menos»).
    const menos = ESTADISTICA[/^de (.+) de menos$/.exec(normal(e.tipo).trim())?.[1] ?? ""];
    if (menos) {
      res[menos] = (res[menos] ?? 0) - e.valor;
      continue;
    }
    // Velocidad en Vuelo (o su Reducción): mantenerla es volar (posiciones.ts, Ivan 19-12-2026).
    const vuelo = velocidadEnVuelo(e);
    if (vuelo !== null) {
      res.velocidad = (res.velocidad ?? 0) + vuelo;
      continue;
    }
    for (const [k, v] of partesDeMejora(e.tipo, e.valor)) res[k] = (res[k] ?? 0) + v;
  }
  return res;
}

/**
 * Patrón 17 (Ivan, 16-12-2026): mejoras de varias estadísticas a la vez. «Fuerza y
 * Resistencia», «Control de Chakra y Velocidad» y «Velocidad y Percepción» dan X a
 * cada una; «Fuerza e [Y] de Inteligencia», X a la primera e Y a la segunda. La
 * Resistencia va como la «Resistencia al daño recibido» (registrarTecnica) y la
 * Percepción, que no es una estadística, la aplica Claude. Si algo no encaja, nada.
 */
export function partesDeMejora(tipo: string, valor: number): [string, number][] {
  const t = normal(tipo).trim().replace(/^de\s+/, "").replace(/^aumento de\s+/, "").replace(/ mientras permanece inmovil$/, "")
    // Fushichō No Hikō: volando, siempre (Ivan, 23-12-2026).
    .replace(/ (en altura|a cualquier altura\b.*)$/, "");
  const dos = /^(.+?) e (\d+) de (.+)$/.exec(t);
  if (dos) {
    const [a, b] = [ESTADISTICA[dos[1]!], ESTADISTICA[dos[3]!]];
    return a && b ? [[a, valor], [b, Number(dos[2])]] : [];
  }
  const partes = t.split(/,\s*|\s+y\s+/);
  if (!partes.every((x) => ESTADISTICA[x] || x === "resistencia" || x === "percepcion")) return [];
  return partes.flatMap((x): [string, number][] => (ESTADISTICA[x] ? [[ESTADISTICA[x]!, valor]] : []));
}
/** Lo que suman ahora a una estadística las técnicas mantenidas propias y las mejoras que le dan otros. */
export const mejoraActual = (p: Participante, k: string): number =>
  p.mantenidas.reduce((s, m) => s + (m.aumento?.[k] ?? 0), 0) + p.efectos.reduce((s, e) => s + (e.aumento?.[k] ?? 0), 0);

export function moverAumento(p: Participante, aumento: Record<string, number> | undefined, signo: number): void {
  for (const [k, v] of Object.entries(aumento ?? {})) {
    if (esCuerpo(k)) p.cuerpoActual[k] = Math.max(0, p.cuerpoActual[k] + signo * v);
  }
}

/**
 * Normas 13.6: lo que las técnicas mantenidas del que busca (dōjutsu, olfato,
 * sensoriales) restan al Sigilo del que se oculta.
 */
export function reduccionDeteccion(p: Participante, turno?: number, oculto?: Participante): number {
  const esp = reglasDe(p).reduce((s, r) => s + (r.regla.reduceSigilo ? formulaDe(p, r.regla.reduceSigilo) : 0), 0);
  // Postura Defensiva: solo el turno en que se activa (Ivan, 25-12-2026).
  const valen = p.mantenidas.filter((m) => m.id !== ID_POSTURA || turno === undefined || posturaVale(p, turno)).filter((m) => !fueraDelCampo(p, oculto, m.id));
  return reduccionDeteccionDe(valen.flatMap((m) => m.efectos ?? [])) + esp;
}

/**
 * Postura Defensiva (DEFE101B; Ivan, 25-12-2026): vale solo el turno en que se activa, desde su
 * segundo (enGuardia en postura.ts). También para el Kawarimi.
 */
export function posturaVale(p: Participante, turno: number): boolean {
  const m = p.mantenidas.find((x) => x.id === ID_POSTURA);
  return !!m && (m.desde === undefined || m.desde === turno);
}

/** Kawarimi (DEFE101E): necesita la Postura Defensiva activada este turno. */
export function motivoKawarimi(p: Participante, turno: number): string | null {
  if (posturaVale(p, turno)) return !p.esquiva && p.cooldowns[ID_ESQUIVA] ? `${p.nombre} tiene la Esquiva en cooldown: el Kawarimi es una forma de esquivar y también la espera.` : null;
  return `${p.nombre} no tiene activa la Postura Defensiva: el Kawarimi necesita haberla activado este mismo turno.`;
}

export function reduccionDeteccionDe(efectos: EfectoCalculado[]): number {
  return efectos
    .filter((e) => e.valor !== null && /^(de )?(reduccion|disminucion) (de|al|del) sigilo( oponente| de los detectados)?$/.test(normal(e.tipo)))
    .reduce((s, e) => s + e.valor!, 0);
}

/** Normas 14: Inmovilización [X]: sin acciones de movimiento hasta liberarse (13.8). */
export function inmovilizacion(p: Participante): number {
  // Puede ser negativo: Supaidāshiruku retiene con Control de Chakra −15.
  const x = p.efectos.filter((e) => e.nombre === "Inmovilización").map((e) => e.valor);
  return x.length ? Math.max(...x) : 0;
}

/** Abrazo que sufre (Hebi Hime): quién lo tiene agarrado y los turnos que le quedan antes de asfixiarse. */
export const abrazoDe = (p: Participante) => p.efectos.find((e) => e.nombre === "Abrazo");

/** Presas que además no dejan actuar: la burbuja del Suirō, enterrado hasta el cuello y sellado en el lienzo. */
const SIN_ACTUAR = ["SUIT301E", "DOTO003R", "EMAK302E"];

/**
 * Por qué no puede usar sus acciones. La Inmovilización no las quita: solo deja sin movimiento
 * (Ivan, 25-12-2026: «si estás inmovilizado pierdes los puntos de movimiento»).
 */
export function motivoNoActua(p: Participante, naturaleza?: string): string | null {
  const parado = motivoAlterado(p);
  if (parado) return parado;
  const ab = abrazoDe(p);
  // Ugoki: el control no es total; se mueve con torpeza y solo puede hacer Taijutsu cuerpo a cuerpo.
  if (!ab && p.efectos.some((e) => e.nombre === "Ugoki"))
    return naturaleza === "Taijutsu" ? null : `${p.nombre} se mueve con torpeza bajo el control (Ugoki): no puede defenderse, atacar ni usar técnicas o respuestas, salvo Taijutsu cuerpo a cuerpo; o intentar liberarse con resistir_control y liberandose.`;
  if (ab) return `${p.nombre} está atrapado en el Abrazo de ${ab.tecnica}: no puede moverse ni actuar; solo intentar liberarse con resistir_control y liberandose (su Fuerza contra el Control de Chakra de ${ab.tecnica}, +10 por turno).`;
  const sapo = p.efectos.find((e) => e.nombre === APLASTADO);
  if (sapo) return `${p.nombre} está inmovilizado bajo el sapo de ${sapo.tecnica ?? "Yatai Kuzushi"}: no puede moverse ni actuar hasta que se vaya o lo derroten (objetivo «sapo de ${sapo.lanzador ?? p.nombre}»).`;
  const veneno = p.efectos.find((e) => e.nombre === PARALIZADO);
  if (veneno) return `${p.nombre} está paralizado por el veneno de ${veneno.tecnica}: este turno no puede moverse ni actuar, salvo que lo curen.`;
  if (paralizadoDelTodo(p)) return `${p.nombre} está paralizado del todo (Velocidad 0): no puede moverse ni actuar hasta que se le pase.`;
  const presa = presaDe(p);
  if (presa && SIN_ACTUAR.includes(presa.origen!)) return `${p.nombre} está apresado por ${presa.tecnica ?? "un agarre"}: no puede moverse ni actuar. ${comoSeSuelta(presa)}`;
  return motivoCuerpoAjeno(p, naturaleza) ?? motivoImita(p);
}

/** Bajo un control físico que Ugoki no deja que sea total: se mueve y golpea cuerpo a cuerpo, pero no se defiende (RESI102E). */
export const torpe = (p: Participante): boolean => p.efectos.some((e) => e.nombre === "Ugoki") && !motivoNoActua(p, "Taijutsu");

/** Por qué no puede moverse, esquivar ni bloquear: lo anterior o una Inmovilización. */
export function motivoInmovilizado(p: Participante, naturaleza?: string): string | null {
  const nada = motivoNoActua(p, naturaleza);
  if (nada || (p.efectos.some((e) => e.nombre === "Ugoki") && !abrazoDe(p))) return nada;
  const presa = presaDe(p);
  if (presa) return `${p.nombre} está apresado por ${presa.tecnica ?? "un agarre"}: no tiene acciones de movimiento (ni moverse, ni esquivar, ni bloquear), aunque sí puede actuar. ${comoSeSuelta(presa)}`;
  const x = inmovilizacion(p);
  return x ? `${p.nombre} está inmovilizado (Inmovilización ${x}): no tiene acciones de movimiento (ni moverse, ni esquivar, ni bloquear). Sí puede actuar, o intentar liberarse con resistir_control y liberandose (normas 13.8 y 14).` : null;
}

/** Normas 6.2 y 14: si la Parálisis deja la Velocidad a 0, no cae inconsciente: queda inmóvil, sin usar ni las manos. */
export const paralizadoDelTodo = (p: Participante): boolean => p.cuerpoActual.velocidad <= 0 && p.efectos.some((e) => e.nombre === "Parálisis" && e.valor > 0);

/** Normas 7: con PV por debajo del 20 %, Instinto de Supervivencia o Voluntad Vacilante. */
export function rasgoActivo(p: Participante): string | null {
  if (p.vida <= 0 || p.vida * 5 >= p.vidaMax) return null;
  return p.rasgos?.find((r) => RASGOS_COMBATE.includes(r)) ?? null;
}

/**
 * Atributos con los que lucha ahora (los que usan las técnicas y las comparativas):
 * Instinto de Supervivencia +10 a todos, Voluntad Vacilante −20 (normas 7);
 * Gigante +1 a todos los modificadores; Diminuto +1 MDES y MINT, −1 MFUE y MCCK (normas 14).
 */
export function atributosEnCombate(p: Participante): Atr {
  const r = rasgoActivo(p);
  const suma = r === "Instinto de Supervivencia" ? 10 : r === "Voluntad Vacilante" ? -20 : 0;
  const a = p.atributos;
  const atr: Atr = { FUE: Math.max(0, a.FUE + suma), DES: Math.max(0, a.DES + suma), CCK: Math.max(0, a.CCK + suma), INT: Math.max(0, a.INT + suma) };
  // Normas 14: lo que suman las técnicas mantenidas propias y lo que restan las Reducciones.
  for (const k of ["FUE", "DES", "CCK", "INT"] as const) {
    const mas = mejoraActual(p, k);
    const menos = p.efectos.filter((e) => e.nombre === `Reducción de ${NOMBRE_ATR[k]}`).reduce((s, e) => s + e.valor, 0);
    atr[k] = Math.max(0, atr[k] + mas - menos);
  }
  if (p.tamano === "gigante") atr.bonusM = { FUE: 1, DES: 1, CCK: 1, INT: 1 };
  if (p.tamano === "diminuto") atr.bonusM = { FUE: -1, DES: 1, CCK: -1, INT: 1 };
  return atr;
}

/** Normas 7: con el rasgo activo solo se hacen acciones defensivas o evasivas (nada con daño). */
export function motivoSoloDefensa(p: Participante, efectos: EfectoCalculado[]): string | null {
  const r = rasgoActivo(p);
  if (!r) return null;
  const daño = efectos.filter((e) => e.valor !== null && /^de dano( por turno)?\b/.test(normal(e.tipo))).length;
  return daño ? `${p.nombre} tiene menos del 20 % de Vida y ${r}: solo puede hacer acciones defensivas o evasivas (normas 7).` : null;
}

export const CAMBIO_TAMANO: Record<TamanoCombate, Cuerpo> = {
  gigante: { salud: 5, velocidad: 5, tenketsu: 5, sigilo: 5 },
  diminuto: { salud: -5, velocidad: -5, tenketsu: -5, sigilo: 5 },
};

/**
 * Normas 14: pasa a Gigante o Diminuto (o vuelve a su tamaño con null) cuando
 * una técnica lo dice. Cambia las estadísticas de cuerpo; el Gigante tiene un
 * Escudo [FUE+CCK] que se rellena cada turno.
 */
export function cambiarTamano(p: Participante, tamano: TamanoCombate | null): void {
  const mover = (t: TamanoCombate, signo: number) => {
    for (const k of Object.keys(CAMBIO_TAMANO[t]) as (keyof Cuerpo)[]) {
      p.cuerpo[k] = Math.max(0, p.cuerpo[k] + signo * CAMBIO_TAMANO[t][k]);
      p.cuerpoActual[k] = Math.max(0, p.cuerpoActual[k] + signo * CAMBIO_TAMANO[t][k]);
    }
  };
  if (p.tamano) mover(p.tamano, -1);
  p.tamano = tamano;
  if (p.gigante?.antes !== undefined) {
    if (p.gigante.antes === null) delete p.altura;
    else p.altura = p.gigante.antes;
  }
  delete p.gigante;
  delete p.escudo;
  if (tamano) mover(tamano, 1);
  if (tamano === "gigante") {
    const a = atributosEnCombate(p);
    p.escudo = a.FUE + a.CCK;
  }
}

/** Normas 13.8: gana el mayor; en empate, quien se defiende o resiste. */
export function ganaComparativa(atacante: number, defensor: number): "atacante" | "defensor" {
  return atacante > defensor ? "atacante" : "defensor";
}

export const valorDe = (efectos: EfectoCalculado[], tipo: RegExp) =>
  efectos.filter((e) => e.valor !== null && tipo.test(normal(e.tipo))).reduce((s, e) => s + e.valor!, 0);

/**
 * Daño de una técnica: «de Daño» y cualquier «de Daño por …» (por Caída, por
 * Electro, por Explosión…): el daño es daño, venga de donde venga (decisión de
 * Ivan, 13-12-2026). Quedan fuera el Daño por Turno (efecto aparte, normas 14),
 * lo que va por unidad («por cada», «por punto», «por carga», «por fuente») y
 * lo que daña al agresor o al usuario.
 */
export const DAÑO = /^de dano( por (?!turno\b|cada\b|punto\b|carga\b|fuente\b)[^()]*)?$/;
export const esDaño = (tipo: string) => {
  const t = normal(tipo).trim();
  return DAÑO.test(t) && !/\b(agresor|atacante|usuario|contacto)\b/.test(t);
};
/**
 * Daño que solo cuenta en un caso (patrones 8 a 10; Ivan, 14-12-2026: «ve creando
 * patrones»): en un choque, contra una defensa (Bloqueo, escudos, barreras) o
 * contra quien ya está herido (Sangrado o Lesión).
 */
export const DAÑO_SI = {
  choque: /^de dano (\(si choca\)|al chocar|en choques?|extra por choque)$/,
  // «+[X] contra defensas» (Jūkenpō Ichigekishin), «de Daño contra Escudos» (Mitsubachi) y «de Resistencia contra defensas y armaduras» (Iya Naoto).
  defensa: /^(de dano (a escudos|a defensas( \(.*\))?|contra (escudos|defensas)|contra barreras y armaduras)|(de resistencia )?contra defensas( y armaduras)?)$/,
  heridos: /^de dano contra heridos$/,
};
export const dañoSi = (t: TecnicaLanzada, caso: keyof typeof DAÑO_SI) => valorDe(t.efectos, DAÑO_SI[caso]);

/**
 * Patrones 11 y 12: bono de Daño a otras técnicas (Ivan, 14-12-2026: «ve creando
 * patrones»). Cada forma dice a qué técnicas suma y a quién se da:
 * - «propio»: a las técnicas del usuario mientras mantiene la que lo da (o los
 *   turnos que diga si no se mantiene: Kaiki).
 * - «aliados»: a quienes nombre el narrador (por defecto, su bando con él, también sus
 *   invocaciones: Ivan, «van en mi bando los que invoco yo»).
 * - «quien»: a quien la tome (por defecto, el usuario): la jalea real.
 * - «campo»: a todos los que luchan, los turnos que diga la técnica (Shakufu).
 * Solo suma a técnicas que hacen daño; con «resiste», también (o solo) Resistencia a las que defienden.
 */
export type ClaseBono = "cadena" | "golpe blanco" | "taijutsu" | "bukijutsu" | "cuerpo a cuerpo" | "katon" | "doton" | "fuuton" | "hyōton" | "genjutsu" | "todos" | "ofensivas" | "clan" | "bastón" | "taijutsu o defensa" | "veneno" | "con chakra";
export type ParaBono = "propio" | "aliados" | "quien" | "campo";
export const BONOS: { re: RegExp; a: ClaseBono; para: ParaBono; usos?: number; turnos?: number; resiste?: "tambien" | "solo" }[] = [
  { re: /^de dano (a taijutsu( y golpes blancos)?|a golpes? (blancos|basicos?)( y taijutsus)?)$/, a: "taijutsu", para: "propio" },
  { re: /^de dano de taijutsu o bukijutsu$/, a: "cuerpo a cuerpo", para: "propio" },
  { re: /^de dano (a (las )?armas( arrojadizas)?|de arma|con armas cuerpo a cuerpo|adicional por ataque)$/, a: "bukijutsu", para: "propio" },
  // Ressōshiki (YANG202E; Ivan, 16-12-2026): Sangrado o Lesión en sus golpes cuerpo a cuerpo.
  { re: /^de (sangrado|lesion) en ataques cuerpo a cuerpo$/, a: "cuerpo a cuerpo", para: "propio" },
  // Nagai Kugi (IZUN001R): las garras hacen sangrar en los golpes blancos, no en los demás Taijutsus.
  // Rensa Nenshou: «todos los golpes y técnicas de cadena queman al objetivo».
  { re: /^de lesion en golpes de cadena$/, a: "cadena", para: "propio" },
  { re: /^de sangrado en golpes blancos$/, a: "golpe blanco", para: "propio" },
  { re: /^de dano cuerpo a cuerpo$/, a: "cuerpo a cuerpo", para: "quien" },
  { re: /^de dano katon$/, a: "katon", para: "propio" },
  { re: /^de dano katon del campo$/, a: "katon", para: "campo" },
  { re: /^de dano al doton$/, a: "doton", para: "propio" },
  { re: /^de dano fuuton$/, a: "fuuton", para: "propio" },
  // Clanes de NPC (lecturas-npc.ts): el altar de Yukigakure y los genjutsus de Izuno y Nagamushi.
  { re: /^de dano hyoton$/, a: "hyōton", para: "propio" },
  { re: /^de dano en genjutsu$/, a: "genjutsu", para: "propio" },
  { re: /^de dano en todos los jutsus$/, a: "todos", para: "propio" },
  { re: /^de dano del clan$/, a: "clan", para: "propio" },
  // «Toda ofensiva del clan gana daño y toda defensa gana resistencia» (Kamizuru, Miroku); Jiki, solo las defensas.
  // Bubun Baika No Jutsu: «potencia otros Taijutsus y defensas».
  { re: /^de dano a taijutsu o resistencia a defensas$/, a: "taijutsu o defensa", para: "propio", resiste: "tambien" },
  { re: /^de dano o resistencia del clan$/, a: "clan", para: "propio", resiste: "tambien" },
  { re: /^de resistencia en defensas jiton$/, a: "clan", para: "propio", resiste: "solo" },
  { re: /^de dano de aliados$/, a: "todos", para: "aliados" },
  { re: /^de dano en las proximas \d+ ofensivas$/, a: "ofensivas", para: "aliados" },
  // Henge: Kongōnyoi (INMO001R): los golpes con el bastón que empuña. Enjō Nōryoku (INSA203E): la siguiente técnica de veneno del turno.
  // Niji Shutsugen (HYOT303E): el siguiente jutsu que gaste Chakra, ataque o defienda.
  { re: /^de dano o resistencia al siguiente jutsu$/, a: "con chakra", para: "aliados", usos: 1, resiste: "tambien" },
  { re: /^de dano del baston$/, a: "bastón", para: "propio" },
  { re: /^de dano extra$/, a: "veneno", para: "propio", usos: 1, turnos: 1 },
  // Aceite de las salamandras: el Katon que se combina con él este turno sube su daño (una vez).
  // Kajūgan y Chōkajūgan (IWADOT): el siguiente golpe o el siguiente Doton del turno.
  { re: /^de dano al siguiente golpe$/, a: "cuerpo a cuerpo", para: "propio", usos: 1, turnos: 1 },
  { re: /^de dano al siguiente doton$/, a: "doton", para: "propio", usos: 1, turnos: 1 },
  { re: /^de dano extra al combinar con katon$/, a: "katon", para: "aliados", usos: 1, turnos: 1 },
];
/** «de Sangrado en ataques…», «de Lesión al atacante…» → «de Sangrado», «de Lesión»; undefined si es Daño. */
export const tipoNoDaño = (tipo: string) => /^de (sangrado|lesi[oó]n)(?= (en ataques|en golpes|al atacante) )/i.exec(tipo.trim())?.[0];
/** Letras del ID: «KATO» de KATO001R, «YIN» de YIN001R (el Yin lleva tres). */
export const arbolDeId = (id: string) => id.replace(/\d.*$/, "");
export const claseBono = (e: EfectoCalculado) => (e.valor !== null && e.valor > 0 ? BONOS.find((b) => b.re.test(normal(e.tipo).trim())) ?? null : null);

/** Turnos que dura un bono que no se mantiene, según el texto de su técnica. */
export const DURACION_BONO: Record<string, number> = {
  KAMI302E: 3, // Roiyaruzeri No Hachi: «durante 3 turnos»
  SHOK303E: 6, // Kaiki: tres fases de 2 turnos
};

/** Golpe Rápido y Golpe Fuerte: los golpes básicos, sin más técnica que el puño o la pierna. */
export const esGolpeBlanco = (t: Pick<TecnicaLanzada, "id">) => /^TAIJ00[12]R$/.test(t.id);

/** ¿Suma el bono a esta técnica? `de` es la técnica que lo da (para «del Clan»: mismo prefijo de ID). */
export function encajaBono(a: ClaseBono, t: TecnicaLanzada, de: string, p?: Participante): boolean {
  const n = normal(t.naturaleza);
  const el = elementoLanzada(t);
  switch (a) {
    case "cadena":
      return arbolDeId(t.id) === "KUSA";
    case "golpe blanco":
      return /taijutsu/.test(n) && esGolpeBlanco(t);
    case "taijutsu":
      return /taijutsu/.test(n);
    case "taijutsu o defensa":
      return /taijutsu/.test(n) || dañoDe(t) <= 0;
    case "bukijutsu":
      return /bukijutsu/.test(n);
    case "cuerpo a cuerpo":
      return /taijutsu|bukijutsu/.test(n);
    case "katon":
    case "doton":
    case "fuuton":
      return el.includes(a);
    case "hyōton":
      return el.includes("hyoton");
    case "genjutsu":
      return esGenjutsu(t);
    case "bastón":
      return modoArmaDe(t) === "empuñada";
    case "veneno":
      return !!p && esDeVeneno(p, t);
    case "con chakra":
      return (t.coste ?? 0) > 0 && !/^SER:/.test(t.id);
    case "clan":
      return arbolDeId(t.id) === arbolDeId(de);
    default:
      return true;
  }
}

/** Bonos de su ficha (pasivas: Kyodai Sensu de los Tatsumaki), para todo el combate. */
/**
 * Pasivas que suben una estadística siempre, sin condición de escena (Ivan,
 * 16-12-2026): «un aumento permanente en su Velocidad base» (Jinsoku). Las que
 * piden escena (Hoshigaki, Shoku) van por prepararEscena; las de arma, por sus patrones.
 */
export const PASIVAS_PERMANENTES = ["JINS101B"];
export function aplicarPasivasPermanentes(p: Participante, pasivas: { id: string; efectos: EfectoCalculado[] }[]): void {
  for (const x of pasivas.filter((y) => PASIVAS_PERMANENTES.includes(y.id))) {
    for (const [k, v] of Object.entries(aumentoDeMantenida(x.efectos))) {
      if (esCuerpo(k)) {
        p.cuerpo[k] += v;
        p.cuerpoActual[k] += v;
      }
    }
  }
}

export function bonosDeFicha(pasivas: { id: string; nombre: string; efectos: EfectoCalculado[] }[]): EfectoActivo[] {
  return pasivas.flatMap((x) =>
    x.efectos.flatMap((e) => {
      const b = claseBono(e);
      return b?.para === "propio" ? [{ nombre: "Bono de Daño", valor: e.valor!, nivel: null, turnos: null, origen: x.id, bono: b.a, ...(b.resiste ? { resiste: b.resiste } : {}), tecnica: x.nombre }] : [];
    }),
  );
}

/** Suma a la técnica los bonos que le tocan y gasta un uso de los que van por ofensivas. */
export function sumarBonos(p: Participante, t: TecnicaLanzada, c?: Combate): string[] {
  const ataca = dañoDe(t) > 0;
  if (!ataca && resistenciaDe(t) <= 0) return [];
  const notas: string[] = [];
  /** Un bono de Daño, solo a lo que daña; con «resiste», la Resistencia a lo que defiende. */
  const vale = (resiste?: "tambien" | "solo") => (ataca ? resiste !== "solo" : !!resiste);
  const sumar = (valor: number, de: string, a: ClaseBono, tipo = "de Daño") => {
    t.efectos.push({ valor, tipo });
    notas.push(`${de}: +${valor} ${tipo}${a === "todos" || a === "ofensivas" ? "" : ` (${a})`}`);
  };
  for (const m of [...p.mantenidas, ...mantenidasDeSuDueno(c, p)]) {
    if (m.id === t.id) continue;
    for (const e of m.efectos ?? []) {
      const b = claseBono(e);
      if (b?.para === "propio" && vale(b.resiste) && encajaBono(b.a, t, m.id)) sumar(e.valor!, m.nombre, b.a, ataca ? tipoNoDaño(e.tipo) : "de Resistencia");
    }
  }
  const enArmas = ataca ? tatchiEnArmas(p, t) : 0;
  if (enArmas) sumar(enArmas, "Yūdokuna Tatchi (Veneno en armas)", "bukijutsu");
  for (const e of [...p.efectos, ...(c?.campo ?? [])]) {
    if (!e.bono || !vale(e.resiste) || e.origen === t.id || e.usos === 0 || !encajaBono(e.bono, t, e.origen ?? "", p)) continue;
    if (e.bono === "veneno") t.ciega = true;
    sumar(e.valor, e.tecnica ?? "Bono", e.bono, ataca ? e.tipo : "de Resistencia");
    if (e.usos !== undefined) e.usos -= 1;
  }
  return notas;
}

/**
 * Patrón 14: lo que solo vale «con» una técnica activa (Yotsuki: «Todas las técnicas
 * Yotsuki ganan un efecto extra con el Raiton Chakura Mōdo activado»). Si el usuario
 * mantiene esa técnica, el efecto cuenta sin la etiqueta; si no, se quita:
 * «N de Daño (con X)», «N de Daño por Turno (Sangrado, con X)» y «N de Reducción de
 * Velocidad (M con X)» (con X vale M en vez de N).
 */
export function aplicarModos(p: Participante, t: TecnicaLanzada): string[] {
  const notas: string[] = [];
  const activa = (nombre: string) => p.mantenidas.some((m) => normal(m.nombre).trim() === normal(nombre).trim());
  const quedan: EfectoCalculado[] = [];
  for (const e of t.efectos) {
    const m = /^(.*?)\s*\((?:(\d+)\s+|(.+?),\s*)?con ([^)]+)\)$/i.exec(e.tipo);
    // «Desarme (con …)» y «Lesión grave (con …)» no llevan número: van o no van (Erubō, Rariatto).
    if (m && e.valor === null && m[2] === undefined && !m[3]) {
      const sin = normal(m[1]!).trim();
      if (/^(de )?desarme$/.test(sin) || /^(de )?lesion grave$/.test(sin)) {
        if (activa(m[4]!)) {
          // La Lesión grave es una Lesión crítica (normas 14).
          quedan.push(/desarme/.test(sin) ? { valor: null, tipo: m[1]! } : { valor: 23, tipo: "de Lesión" });
          notas.push(`${m[4]}: ${m[1]}`);
        }
        continue;
      }
    }
    if (!m || e.valor === null) {
      quedan.push(e);
      continue;
    }
    const [, tipo, otroValor, etiqueta, modo] = m;
    const con = activa(modo!);
    if (otroValor !== undefined) {
      quedan.push({ valor: con ? Number(otroValor) : e.valor, tipo: tipo! });
      if (con) notas.push(`${modo}: ${otroValor} ${tipo} en vez de ${e.valor}`);
    } else if (con) {
      quedan.push({ valor: e.valor, tipo: etiqueta ? `${tipo} (${etiqueta})` : tipo! });
      notas.push(`${modo}: +${e.valor} ${tipo}${etiqueta ? ` (${etiqueta})` : ""}`);
    }
  }
  t.efectos = quedan;
  return notas;
}
