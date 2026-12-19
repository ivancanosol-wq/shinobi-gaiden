/**
 * Combate: impacto, esquiva, bloqueo, choque, comparativas, efectos y turnos.
 * Referencia: normas-juego-shinobi.md, secciones 12 (ventaja elemental), 13 y 14;
 * Esquiva, Bloqueo y Choque de `tecnicas-academia.md` (DEFE001R-003R).
 *
 * Decisión del usuario (8-12-2026): la IA decide lo que hacen los NPC, sin saber
 * lo que hará el PJ, y narra; el motor enfrenta las acciones con los números de
 * las técnicas y las normas. El estado del combate se guarda en la misión.
 */
import type { ModoArma } from "./armas.js";
import { TECNICAS_QUE_CORTAN, VARIANTE_QUE_CORTA } from "./cortes.js";
import { calcularChakra, calcularVida, modificador, type Atributos, type Cuerpo } from "./atributos.js";
import { tirarDado, type Aleatorio } from "./dados.js";
import { calcularFormula, efectosDe, type Atr, type EfectoCalculado } from "./pasivas.js";
import { reglaEspecialidad, type CondicionEsp, type ReglaEspecialidad } from "./especialidades.js";
import type { DatosInvocacion, InvocacionCalculada, FichaJefe } from "./invocaciones.js";

export const ID_ESQUIVA = "DEFE001R";
export const ID_BLOQUEO = "DEFE002R";
/** Postura Defensiva (jutsu base del árbol Defensivo) y Kawarimi, que la necesita (tecnicas-academia.md). */
export const ID_POSTURA = "DEFE101B";
export const ID_KAWARIMI = "DEFE101E";

/** Lo último que ha lanzado un participante, para enfrentarlo con las defensas. */
export interface TecnicaLanzada {
  id: string;
  nombre: string;
  /** Naturaleza: «Katon», «Taijutsu», «Yang»… */
  naturaleza: string;
  /** Chakra que costó lanzarla (para quien la refleja pagando su coste: Gyakuten No Kagami). */
  coste?: number;
  nivel: number;
  efectos: EfectoCalculado[];
  /** Daño de la línea de Efecto de la técnica, sin mejoras (para especialidades que lo quitan o lo doblan). */
  dañoBase?: number;
  /**
   * Cuántas manda, si cada una es un golpe aparte (redes, haces, soles…; unidades.ts,
   * patrón 3). Un mismo objetivo no recibe más golpes que los que se mandan.
   */
  golpes?: number;
  /** Golpes ya resueltos contra cada objetivo. */
  golpesDados?: Record<string, number>;
  /** A quiénes ha llegado ya al cuerpo algún golpe de este lanzamiento. */
  golpeados?: string[];
  /** Va con armas: empuñadas o arrojadas (armas.ts). */
  arma?: ModoArma;
  /** Alguna de sus armas se clava aunque no haga Sangrado (senbon, flechas). */
  clava?: boolean;
  /** Rasgo «Arrojadiza» de su ficha: lanza proyectiles físicos. Para las barreras contra armas es un arma arrojada, pero no cuenta como Bukijutsu. */
  proyectil?: boolean;
  /** Su elemento, si no se ve en la naturaleza («Especialidad» de Katon, «Yōton: Kagandan»…): elementoDeTecnica en el backend. */
  elemento?: string;
  /** Enjambres Kamizuru que manda (si pierden un choque, mueren). */
  enjambres?: number;
}

export interface EfectoActivo {
  /** «Sangrado», «Lesión», «Parálisis»… */
  nombre: string;
  valor: number;
  /** «básico», «medio», «crítico» si va por Intensidad (normas 14). */
  nivel: NivelIntensidad | null;
  /** Turnos que le quedan; null = hasta que termine el combate o se cure. */
  turnos: number | null;
  /** Píldora Akimichi: la especialidad que da mientras dura. */
  especialidad?: string;
  /** Sangrado crítico: lo que resta este turno (−1, −2, −3… normas 14). */
  acumulado?: number;
  /** Técnica que lo causó: el Daño por Turno de la misma técnica se renueva, no se suma. */
  origen?: string;
  /** Bono de Daño a otras técnicas (patrón 12): a qué técnicas suma. */
  bono?: ClaseBono;
  /** Bono o contraataque que no es de Daño: el efecto que da («de Sangrado», «de Lesión»). */
  tipo?: string;
  /** Bono que suma Resistencia a las defensas: además del Daño («tambien») o solo a ellas. */
  resiste?: "tambien" | "solo";
  /** Mejora de estadísticas que da otro (patrón 17: Presto, jalea real). */
  aumento?: Record<string, number>;
  /** Contraataque (patrón 13): contra qué golpes devuelve el daño. */
  contra?: "cuerpo a cuerpo";
  /** Bono de las próximas N ofensivas: las que le quedan. */
  usos?: number;
  /** Nombre de la técnica que lo da (para las notas). */
  tecnica?: string;
  /** Quien la lanzó, si la mantiene: el efecto dura mientras la mantenga (normas 14). */
  de?: string;
  /** Chakra drenado: «por turno» se cobra al cerrar el turno; si no, de una vez. */
  porTurno?: boolean;
  /** Daño por Turno que es veneno (para la Resistencia al Veneno). */
  veneno?: boolean;
}

export interface Participante {
  nombre: string;
  esPJ: boolean;
  /** Compañero NPC en el bando del PJ (Ivan, 16-12-2026). */
  aliado?: boolean;
  atributos: Atributos;
  /** Cuerpo al empezar (normas 13.1: stats fijos) y el actual con los efectos. */
  cuerpo: Cuerpo;
  cuerpoActual: Cuerpo;
  vida: number;
  vidaMax: number;
  chakra: number;
  chakraMax: number;
  /** Esquiva activa: nivel y potencial que le queda (DEFE001R). */
  esquiva: { nivel: number; potencial: number } | null;
  /** Bloqueo activo: resistencia que le queda (DEFE002R). */
  bloqueo: { resistencia: number } | null;
  /** ID de técnica → turnos de cooldown que quedan (normas 13.1: 1 turno). */
  cooldowns: Record<string, number>;
  /** Técnicas mantenidas: se pagan al final de cada turno. */
  mantenidas: { id: string; nombre: string; porTurno: number; efectos?: EfectoCalculado[]; aumento?: Record<string, number>; desde?: number }[];
  efectos: EfectoActivo[];
  ultima: TecnicaLanzada | null;
  /** Técnica que acaba de lanzar como choque (reacción, 13.7): la que intercepta en resolver_ataque. Se borra al cerrar el turno. */
  reaccion?: TecnicaLanzada | null;
  /** Técnicas usadas como choque que siguen en cooldown (la Postura Defensiva las reinicia). */
  choques?: string[];
  /** Escapó del combate (13.10): ya no está en la escena. */
  escapado?: boolean;
  /** Turnos que lleva atrapado (normas 13.8: +10 por turno al liberarse). */
  atrapado: number;
  /** Ya ha regenerado Chakra por Tenketsu este turno (normas 14: una vez por turno). */
  regenerado?: boolean;
  /** Virtudes y defectos que cambian números en combate (normas 7). */
  rasgos?: string[];
  /** Especialidades con efecto en el motor (especialidades.ts). */
  especialidades?: string[];
  /** Especialidades de un uso por combate ya gastadas (Kaiten). */
  gastadas?: string[];
  /** Normas 14: Gigante o Diminuto, mientras dure la técnica que lo da. */
  tamano?: TamanoCombate | null;
  /** Escudo del Gigante [FUE+CCK]: para el daño antes que la Vida y se rellena cada turno. */
  escudo?: number;
  /** Normas 13.5: con quién tiene entablado el Taijutsu. */
  entablado?: string | null;
  /** Ganó con Agarre: ventaja en la siguiente maniobra (+[MFUEx1]). */
  ventajaEntablado?: boolean;
  /** Lo tiene agarrado ese rival: no puede romper el entablado. */
  agarradoPor?: string | null;
  /** Normas 10.1: Senjutsu, solo si lo tiene. */
  senjutsu?: EstadoSenjutsu;
  /** Normas 13.9: grupo de NPC olvidables iguales (miembros al empezar). */
  miembros?: number;
  /** Turnos que lleva sin respirar (13.1); undefined si respira. */
  sinAire?: number | null;
  /** Intenta huir este turno (13.10). */
  huyendo?: boolean;
  /** Acciones (13.1) y Hide (13.6) que lleva este turno. */
  acciones?: number;
  hides?: number;
  /** Invocación (tecnicas-invocaciones.md): quién la invocó y cómo es. Actúa con las acciones del invocador y gasta su Chakra. */
  invocador?: string;
  invocacion?: DatosInvocacion;
  /** Resistencias que da su ficha (pasivas): restan al efecto al recibirlo (Ivan, 14-12-2026). */
  resistencias?: { veneno?: number; sangrado?: number; katon?: number; bukijutsu?: number; cortes?: number };
  /**
   * Barreras contra armas (Ivan, 17-12-2026): «Resistencia a Armas» (Butsuri Yohishi) para lo
   * empuñado y lo arrojado; «a Proyectiles» (Henkyaku, Kinuzu), solo lo arrojado. Hasta el final del turno. Mientras
   * aguanta no pasa ningún efecto del arma, aunque sí el daño que sobre. «nivel»: Kinuzu solo para
   * técnicas de proyectiles de su nivel o menos.
   */
  escudoArmas?: { valor: number; soloArrojadizas: boolean; tecnica: string; nivel?: number }[];
  /** Resistencia contra ninjutsu elemental: para ese daño antes que la Vida. */
  escudoElemental?: number;
  /** Medidores de clan (decisión de Ivan, 16-12-2026): Gordura (Akimichi), Hidratación (Hōzuki), Furor (Shijin). */
  recursos?: Partial<Record<NombreRecurso, { valor: number; max: number }>>;
  /** Pasivas de su jutsu base que dependen de la escena (Hoshigaki, Shoku), con sus números. */
  deEscena?: { id: string; efectos: EfectoCalculado[] }[];
  /** Lo que la escena le quita de visión (noche, niebla o humo), sin contar su dōjutsu. */
  visionEscena?: Visibilidad[];
  /** Un golpe sigiloso que no ha visto venir: resta a su Esquiva contra ese golpe (Ivan, 18-12-2026). */
  sorpresa?: { de: string; valor: number };
  /** Lo que su jutsu base le deja ver sin dōjutsu (Iburi, Kemukan: el humo). */
  veEn?: Visibilidad[];
  /** Suika No Jutsu (Hōzuki): amortigua el siguiente golpe físico de este turno con Hidratación. */
  amortigua?: { valor: number; cada: number };
  /** Píldoras Akimichi tomadas en este combate (verde, amarilla, roja; Sanshoku No Ganyaku). */
  pildoras?: number;
  /** Ha lanzado un Senritsu este turno (si no, pierde el Furor). */
  senritsu?: boolean;
  /** Ryōshi No Rakuin (YOIC202E): marca que deja la siguiente técnica que impacte. */
  marca?: { valor: number; tecnica: string };
  /** Familia de su pacto de invocación, si tiene (para la herramienta de invocar). */
  pacto?: string;
}

export type ModoSennin = "inicial" | "imperfecto" | "perfecto";
export interface EstadoSenjutsu {
  /** Puntos de chakra natural (máximo 10; con más, estatua). */
  puntos: number;
  modo: ModoSennin | null;
  /** Reserva extra de chakra del modo (100, 200 o 300). */
  reserva: number;
  /** Ya ha convertido Chakra en chakra natural este turno. */
  convertido?: boolean;
  /** Conversiones hechas este turno (Chakura Kōkan permite 2). */
  conversiones?: number;
  /** Ha superado 10 puntos: estatua de su pacto. */
  estatua?: boolean;
}

export type TamanoCombate = "gigante" | "diminuto";

export interface Combate {
  turno: number;
  participantes: Participante[];
  /** Bonos de Daño del campo (Shakufu, PAKU003R): suman a las técnicas de todos los que luchan. */
  campo?: EfectoActivo[];
  /** Zonas en llamas (Enryūka, KATO202E): Quemadura por turno a quien siga dentro. */
  zonas?: { de: string; tecnica: string; quemadura: number; turnos: number; dentro?: string[] }[];
  /** Quién empieza (decisión de Ivan, 13-12-2026). */
  iniciativa?: Iniciativa;
  /**
   * Ataques declarados que esperan a que el defensor reaccione (Ivan, 18-12-2026):
   * los del PJ se resuelven en la misma respuesta del narrador; los de los NPC contra
   * el PJ, en la siguiente, cuando el jugador ya ha dicho cómo reacciona (turnos.ts).
   */
  pendientes?: Pendiente[];
  /** Lo que pasó al cerrar el último turno (lo ve el narrador y el panel de combate). */
  ultimoCierre?: { turno: number; avisos: string[] };
  /** Dónde y cuándo se lucha: lo marca el narrador (Ivan, 18-12-2026). */
  escena?: Escena;
  /** Nieblas y humos que han puesto técnicas u objetos en el campo. */
  nubes?: Nube[];
}

/** Lo que quita visión: la noche, la niebla, el humo y la niebla de Kiri que tapa el Sharingan. */
export type Visibilidad = "noche" | "niebla" | "humo" | "niebla_kiri";
export interface Nube {
  tipo: "niebla" | "humo" | "niebla_kiri";
  tecnica: string;
  origen: string;
  de: string;
  /** Turnos que le quedan; null = mientras se mantenga o hasta el final del combate. */
  turnos: number | null;
  mantenida?: boolean;
  /** Su bando la atraviesa (Kirigakure No Jutsu de los Terumi: guía a los suyos). */
  libraBando?: boolean;
}

export type MomentoEscena = "dia" | "noche" | "amanecer" | "anochecer" | "sin_cielo";
export interface Escena {
  momento?: MomentoEscena;
  bajoElAgua?: boolean;
  /** Niebla o humo denso en el campo. */
  niebla?: "niebla" | "humo" | null;
}

/** Un ataque lanzado contra alguien que todavía no se ha enfrentado con su reacción. */
export interface Pendiente {
  atacante: string;
  tecnica: TecnicaLanzada;
  /** Respuesta del narrador en la que se declaró. */
  respuesta?: string;
  /** Contra quién se ha resuelto ya (una técnica de área, contra varios). */
  resueltoContra: string[];
}

/** Lo maneja el jugador: el PJ y sus invocaciones (el resto lo decide el narrador). */
export function controlaJugador(c: Combate, p: Participante): boolean {
  return p.esPJ || (!!p.invocador && quienPaga(c, p).esPJ);
}

/**
 * Ataque pendiente de un atacante: el que se pide por ID, o el primero sin resolver,
 * o el último (una técnica de área que sigue contra otro objetivo).
 */
export function pendienteDe(c: Combate, atq: Participante, id?: string): Pendiente | undefined {
  const mias = (c.pendientes ?? []).filter((p) => p.atacante === atq.nombre && (!id || p.tecnica.id === id.trim().toUpperCase()));
  return mias.find((p) => !p.resueltoContra.length) ?? mias.at(-1);
}

/**
 * Resuelve algo contra el ataque pendiente del atacante (resolver_ataque, resistir_control):
 * mientras dura, su «última técnica» es la pendiente. Un NPC no puede resolver contra el PJ
 * el ataque que acaba de declarar: el jugador todavía no ha dicho cómo reacciona.
 */
export function conPendiente<T extends object>(
  c: Combate,
  atq: Participante,
  obj: Participante,
  opciones: { tecnica?: string; respuesta?: string },
  resolver: () => T | { motivo: string },
): T | { motivo: string } {
  const p = pendienteDe(c, atq, opciones.tecnica);
  if (opciones.tecnica && !p && atq.ultima?.id !== opciones.tecnica.trim().toUpperCase()) {
    return { motivo: `${atq.nombre} no tiene ningún ataque pendiente con ${opciones.tecnica}.` };
  }
  if (p && opciones.respuesta && p.respuesta === opciones.respuesta && !controlaJugador(c, atq) && controlaJugador(c, obj)) {
    return {
      motivo: `${p.tecnica.nombre} de ${atq.nombre} se acaba de declarar: ${obj.nombre} todavía no ha reaccionado. Cuéntale al jugador lo que le viene encima y termina tu respuesta; lo resuelves en la siguiente con la reacción que declare.`,
    };
  }
  // Las cosas pasan en el orden en que se narran (Ivan, 19-12-2026): quien reacciona lo hace
  // a cada ataque en ese orden, así que no se resuelve uno mientras quede otro anterior.
  if (p && !p.resueltoContra.length) {
    const lista = c.pendientes ?? [];
    const antes = lista.slice(0, lista.indexOf(p)).find((q) => {
      if (q.resueltoContra.length) return false;
      const a = buscarParticipante(c, q.atacante);
      if (!a || a.escapado || estaInconsciente(a)) return false;
      return !(opciones.respuesta && q.respuesta === opciones.respuesta && !controlaJugador(c, a));
    });
    if (antes) {
      return {
        motivo: `Las cosas pasan en el orden en que se narran: antes va ${antes.tecnica.nombre} (${antes.tecnica.id}) de ${antes.atacante}. Resuélvelo primero contra su objetivo (atacante ${antes.atacante}, tecnica «${antes.tecnica.id}»): cada defensor reacciona a los ataques en ese mismo orden.`,
      };
    }
  }
  const previa = atq.ultima;
  if (p) atq.ultima = p.tecnica;
  try {
    const r = resolver();
    if (p && !("motivo" in r) && !p.resueltoContra.includes(obj.nombre)) p.resueltoContra.push(obj.nombre);
    return r;
  } finally {
    if (p) atq.ultima = previa;
  }
}

export interface Iniciativa {
  pj: { tirada: number; velocidad: number; total: number };
  rival: { nombre: string; tirada: number; velocidad: number; total: number };
  /** «PJ» o el nombre del rival que empieza. */
  empieza: string;
  empiezaPJ: boolean;
}

/**
 * Quién empieza el combate (decisión de Ivan, 13-12-2026): 1d20 + Velocidad
 * del PJ contra 1d20 + Velocidad del rival más rápido. En empate empieza
 * quien tenga más Velocidad (ventaja de Velocidad, 13.8); si también empatan,
 * el PJ.
 */
export function tirarIniciativa(c: Combate, rng?: Aleatorio): Iniciativa {
  const pj = c.participantes.find((p) => p.esPJ)!;
  const rivales = c.participantes.filter((p) => !delBandoPJ(c, p));
  const r = rivales.reduce((a, b) => (b.cuerpoActual.velocidad > a.cuerpoActual.velocidad ? b : a), rivales[0]!);
  const tp = tirarDado(20, rng);
  const tr = tirarDado(20, rng);
  const a = { tirada: tp, velocidad: pj.cuerpoActual.velocidad, total: tp + pj.cuerpoActual.velocidad };
  const b = { nombre: r.nombre, tirada: tr, velocidad: r.cuerpoActual.velocidad, total: tr + r.cuerpoActual.velocidad };
  const empiezaPJ = a.total !== b.total ? a.total > b.total : a.velocidad >= b.velocidad;
  const ini = { pj: a, rival: b, empieza: empiezaPJ ? pj.nombre : r.nombre, empiezaPJ };
  c.iniciativa = ini;
  return ini;
}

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
    ...(d.especialidades?.some((e) => reglaEspecialidad(e)) ? { especialidades: d.especialidades.filter((e) => reglaEspecialidad(e)) } : {}),
  };
}

export function empezarCombate(pj: DatosLuchador, rivales: DatosLuchador[]): Combate {
  const nombres = new Set<string>();
  for (const n of [pj, ...rivales].map((x) => x.nombre.trim().toLowerCase())) {
    if (nombres.has(n)) throw new RangeError(`Hay dos participantes llamados «${n}»`);
    nombres.add(n);
  }
  if (rivales.every((r) => r.aliado)) throw new RangeError("Hace falta al menos un rival que no sea compañero del PJ");
  return { turno: 1, participantes: [nuevoParticipante(pj, true), ...rivales.map((r) => nuevoParticipante(r))] };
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

const CICLO = ["katon", "fuuton", "raiton", "doton", "suiton"];
const normal = (s: string) =>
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
function modDe(atr: Atr, k: "FUE" | "DES" | "CCK" | "INT"): number {
  return modificador(Math.max(0, Math.min(100, atr[k]))) + (atr.bonusM?.[k] ?? 0);
}

// ---------------------------------------------------------------------------
// Estados que cambian los números (normas 7 y 14)
// ---------------------------------------------------------------------------

const RASGOS_COMBATE = ["Instinto de Supervivencia", "Voluntad Vacilante"];

/** Estadísticas y atributos que una técnica puede subir o reducir (normas 14). */
const NOMBRE_ATR = { FUE: "Fuerza", DES: "Destreza", CCK: "Control de Chakra", INT: "Inteligencia" } as const;
const ESTADISTICA: Record<string, keyof Cuerpo | keyof typeof NOMBRE_ATR> = {
  velocidad: "velocidad",
  sigilo: "sigilo",
  salud: "salud",
  tenketsu: "tenketsu",
  fuerza: "FUE",
  destreza: "DES",
  "control de chakra": "CCK",
  inteligencia: "INT",
};
const NOMBRE_CUERPO: Record<keyof Cuerpo, string> = { velocidad: "Velocidad", sigilo: "Sigilo", salud: "Salud", tenketsu: "Tenketsu" };
const esCuerpo = (k: string): k is keyof Cuerpo => k in NOMBRE_CUERPO;
const nombreEstadistica = (k: keyof Cuerpo | keyof typeof NOMBRE_ATR) => (esCuerpo(k) ? NOMBRE_CUERPO[k] : NOMBRE_ATR[k]);

/** «velocidad y destreza», «control de chakra, velocidad y destreza» → claves; null si alguna no es una estadística o es a elegir («o»). */
function estadisticasDe(t: string): (keyof Cuerpo | keyof typeof NOMBRE_ATR)[] | null {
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
function partesDeMejora(tipo: string, valor: number): [string, number][] {
  const t = normal(tipo).trim().replace(/^de\s+/, "").replace(/^aumento de\s+/, "");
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
const mejoraActual = (p: Participante, k: string): number =>
  p.mantenidas.reduce((s, m) => s + (m.aumento?.[k] ?? 0), 0) + p.efectos.reduce((s, e) => s + (e.aumento?.[k] ?? 0), 0);

function moverAumento(p: Participante, aumento: Record<string, number> | undefined, signo: number): void {
  for (const [k, v] of Object.entries(aumento ?? {})) {
    if (esCuerpo(k)) p.cuerpoActual[k] = Math.max(0, p.cuerpoActual[k] + signo * v);
  }
}

/**
 * Normas 13.6: lo que las técnicas mantenidas del que busca (dōjutsu, olfato,
 * sensoriales) restan al Sigilo del que se oculta.
 */
export function reduccionDeteccion(p: Participante, turno?: number): number {
  const esp = reglasDe(p).reduce((s, r) => s + (r.regla.reduceSigilo ? formulaDe(p, r.regla.reduceSigilo) : 0), 0);
  // Postura Defensiva: solo cuenta si se activó un turno antes (Ivan, 18-12-2026).
  const valen = p.mantenidas.filter((m) => m.id !== ID_POSTURA || turno === undefined || posturaVale(p, turno));
  return reduccionDeteccionDe(valen.flatMap((m) => m.efectos ?? [])) + esp;
}

/**
 * Postura Defensiva (DEFE101B, «debe activarse al menos un turno antes de recibir la ofensiva»):
 * vale si está activa y no se activó este mismo turno (Ivan, 18-12-2026). También para el Kawarimi.
 */
export function posturaVale(p: Participante, turno: number): boolean {
  const m = p.mantenidas.find((x) => x.id === ID_POSTURA);
  return !!m && (m.desde === undefined || m.desde < turno);
}

/** Kawarimi (DEFE101E): necesita la Postura Defensiva activada en un turno anterior. */
export function motivoKawarimi(p: Participante, turno: number): string | null {
  if (posturaVale(p, turno)) return null;
  return p.mantenidas.some((x) => x.id === ID_POSTURA)
    ? `${p.nombre} ha activado la Postura Defensiva este turno: el Kawarimi necesita tenerla desde un turno antes.`
    : `${p.nombre} no tiene activa la Postura Defensiva: el Kawarimi necesita haberla activado un turno antes.`;
}

function reduccionDeteccionDe(efectos: EfectoCalculado[]): number {
  return efectos
    .filter((e) => e.valor !== null && /^(de )?(reduccion|disminucion) (de|al|del) sigilo( oponente| de los detectados)?$/.test(normal(e.tipo)))
    .reduce((s, e) => s + e.valor!, 0);
}

/** Normas 14: Inmovilización [X]: no puede moverse ni actuar hasta liberarse (13.8). */
export function inmovilizacion(p: Participante): number {
  return p.efectos.filter((e) => e.nombre === "Inmovilización").reduce((s, e) => Math.max(s, e.valor), 0);
}

/** Abrazo que sufre (Hebi Hime): quién lo tiene agarrado y los turnos que le quedan antes de asfixiarse. */
export const abrazoDe = (p: Participante) => p.efectos.find((e) => e.nombre === "Abrazo");

export function motivoInmovilizado(p: Participante, naturaleza?: string): string | null {
  const ab = abrazoDe(p);
  // Ugoki: el control no es total; se mueve con torpeza y solo puede hacer Taijutsu cuerpo a cuerpo.
  if (!ab && p.efectos.some((e) => e.nombre === "Ugoki"))
    return naturaleza === "Taijutsu" ? null : `${p.nombre} se mueve con torpeza bajo el control (Ugoki): no puede defenderse, atacar ni usar técnicas o respuestas, salvo Taijutsu cuerpo a cuerpo; o intentar liberarse con resistir_control y liberandose.`;
  if (ab) return `${p.nombre} está atrapado en el Abrazo de ${ab.tecnica}: no puede moverse ni actuar; solo intentar liberarse con resistir_control y liberandose (su Fuerza contra el Control de Chakra de ${ab.tecnica}, +10 por turno).`;
  const x = inmovilizacion(p);
  return x ? `${p.nombre} está inmovilizado (Inmovilización ${x}): no puede moverse ni actuar; solo intentar liberarse con resistir_control y liberandose (normas 13.8 y 14).` : null;
}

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

const CAMBIO_TAMANO: Record<TamanoCombate, Cuerpo> = {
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

const valorDe = (efectos: EfectoCalculado[], tipo: RegExp) =>
  efectos.filter((e) => e.valor !== null && tipo.test(normal(e.tipo))).reduce((s, e) => s + e.valor!, 0);

/**
 * Daño de una técnica: «de Daño» y cualquier «de Daño por …» (por Caída, por
 * Electro, por Explosión…): el daño es daño, venga de donde venga (decisión de
 * Ivan, 13-12-2026). Quedan fuera el Daño por Turno (efecto aparte, normas 14),
 * lo que va por unidad («por cada», «por punto», «por carga», «por fuente») y
 * lo que daña al agresor o al usuario.
 */
export const DAÑO = /^de dano( por (?!turno\b|cada\b|punto\b|carga\b|fuente\b)[^()]*)?$/;
const esDaño = (tipo: string) => {
  const t = normal(tipo).trim();
  return DAÑO.test(t) && !/\b(agresor|atacante|usuario)\b/.test(t);
};
/**
 * Daño que solo cuenta en un caso (patrones 8 a 10; Ivan, 14-12-2026: «ve creando
 * patrones»): en un choque, contra una defensa (Bloqueo, escudos, barreras) o
 * contra quien ya está herido (Sangrado o Lesión).
 */
const DAÑO_SI = {
  choque: /^de dano (\(si choca\)|al chocar|en choques?|extra por choque)$/,
  defensa: /^de dano (a escudos|a defensas( \(.*\))?|contra defensas|contra barreras y armaduras)$/,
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
export type ClaseBono = "taijutsu" | "bukijutsu" | "cuerpo a cuerpo" | "katon" | "doton" | "fuuton" | "todos" | "ofensivas" | "clan";
type ParaBono = "propio" | "aliados" | "quien" | "campo";
const BONOS: { re: RegExp; a: ClaseBono; para: ParaBono; usos?: number; turnos?: number; resiste?: "tambien" | "solo" }[] = [
  { re: /^de dano (a taijutsu( y golpes blancos)?|a golpes? (blancos|basicos?)( y taijutsus)?)$/, a: "taijutsu", para: "propio" },
  { re: /^de dano de taijutsu o bukijutsu$/, a: "cuerpo a cuerpo", para: "propio" },
  { re: /^de dano (a (las )?armas( arrojadizas)?|de arma|con armas cuerpo a cuerpo|adicional por ataque)$/, a: "bukijutsu", para: "propio" },
  // Ressōshiki (YANG202E; Ivan, 16-12-2026): Sangrado o Lesión en sus golpes cuerpo a cuerpo.
  { re: /^de (sangrado|lesion) en ataques cuerpo a cuerpo$/, a: "cuerpo a cuerpo", para: "propio" },
  { re: /^de dano cuerpo a cuerpo$/, a: "cuerpo a cuerpo", para: "quien" },
  { re: /^de dano katon$/, a: "katon", para: "propio" },
  { re: /^de dano katon del campo$/, a: "katon", para: "campo" },
  { re: /^de dano al doton$/, a: "doton", para: "propio" },
  { re: /^de dano fuuton$/, a: "fuuton", para: "propio" },
  { re: /^de dano en todos los jutsus$/, a: "todos", para: "propio" },
  { re: /^de dano del clan$/, a: "clan", para: "propio" },
  // «Toda ofensiva del clan gana daño y toda defensa gana resistencia» (Kamizuru, Miroku); Jiki, solo las defensas.
  { re: /^de dano o resistencia del clan$/, a: "clan", para: "propio", resiste: "tambien" },
  { re: /^de resistencia en defensas jiton$/, a: "clan", para: "propio", resiste: "solo" },
  { re: /^de dano de aliados$/, a: "todos", para: "aliados" },
  { re: /^de dano en las proximas \d+ ofensivas$/, a: "ofensivas", para: "aliados" },
  // Aceite de las salamandras: el Katon que se combina con él este turno sube su daño (una vez).
  { re: /^de dano extra al combinar con katon$/, a: "katon", para: "aliados", usos: 1, turnos: 1 },
];
/** «de Sangrado en ataques…», «de Lesión al atacante…» → «de Sangrado», «de Lesión»; undefined si es Daño. */
const tipoNoDaño = (tipo: string) => /^de (sangrado|lesi[oó]n)(?= (en ataques|al atacante) )/i.exec(tipo.trim())?.[0];
/** Letras del ID: «KATO» de KATO001R, «YIN» de YIN001R (el Yin lleva tres). */
const arbolDeId = (id: string) => id.replace(/\d.*$/, "");
const claseBono = (e: EfectoCalculado) => (e.valor !== null && e.valor > 0 ? BONOS.find((b) => b.re.test(normal(e.tipo).trim())) ?? null : null);

/** Turnos que dura un bono que no se mantiene, según el texto de su técnica. */
const DURACION_BONO: Record<string, number> = {
  KAMI302E: 3, // Roiyaruzeri No Hachi: «durante 3 turnos»
  SHOK303E: 6, // Kaiki: tres fases de 2 turnos
};

/** ¿Suma el bono a esta técnica? `de` es la técnica que lo da (para «del Clan»: mismo prefijo de ID). */
function encajaBono(a: ClaseBono, t: TecnicaLanzada, de: string): boolean {
  const n = normal(t.naturaleza);
  const el = elementoLanzada(t);
  switch (a) {
    case "taijutsu":
      return /taijutsu/.test(n);
    case "bukijutsu":
      return /bukijutsu/.test(n);
    case "cuerpo a cuerpo":
      return /taijutsu|bukijutsu/.test(n);
    case "katon":
    case "doton":
    case "fuuton":
      return el.includes(a);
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
const PASIVAS_PERMANENTES = ["JINS101B"];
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
function sumarBonos(p: Participante, t: TecnicaLanzada, c?: Combate): string[] {
  const ataca = dañoDe(t) > 0;
  if (!ataca && resistenciaDe(t) <= 0) return [];
  const notas: string[] = [];
  /** Un bono de Daño, solo a lo que daña; con «resiste», la Resistencia a lo que defiende. */
  const vale = (resiste?: "tambien" | "solo") => (ataca ? resiste !== "solo" : !!resiste);
  const sumar = (valor: number, de: string, a: ClaseBono, tipo = "de Daño") => {
    t.efectos.push({ valor, tipo });
    notas.push(`${de}: +${valor} ${tipo}${a === "todos" || a === "ofensivas" ? "" : ` (${a})`}`);
  };
  for (const m of p.mantenidas) {
    if (m.id === t.id) continue;
    for (const e of m.efectos ?? []) {
      const b = claseBono(e);
      if (b?.para === "propio" && vale(b.resiste) && encajaBono(b.a, t, m.id)) sumar(e.valor!, m.nombre, b.a, ataca ? tipoNoDaño(e.tipo) : "de Resistencia");
    }
  }
  for (const e of [...p.efectos, ...(c?.campo ?? [])]) {
    if (!e.bono || !vale(e.resiste) || e.origen === t.id || e.usos === 0 || !encajaBono(e.bono, t, e.origen ?? "")) continue;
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
function aplicarModos(p: Participante, t: TecnicaLanzada): string[] {
  const notas: string[] = [];
  const activa = (nombre: string) => p.mantenidas.some((m) => normal(m.nombre).trim() === normal(nombre).trim());
  const quedan: EfectoCalculado[] = [];
  for (const e of t.efectos) {
    const m = /^(.*?)\s*\((?:(\d+)\s+|(.+?),\s*)?con ([^)]+)\)$/i.exec(e.tipo);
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

// ---------------------------------------------------------------------------
// Medidores de clan: Gordura, Hidratación y Furor (decisión de Ivan, 16-12-2026)
// ---------------------------------------------------------------------------

export type NombreRecurso = "Gordura" | "Hidratación" | "Furor" | "Enjambres";

/**
 * Medidores al empezar el combate, por los clanes del luchador (prefijo de los IDs de su
 * jutsu base): Akimichi, Gordura 20 + [MCCKx1] (Karorī Kontorōru; Ivan); Hōzuki,
 * Hidratación = su Tenketsu (Mizu Junkan); Shijin, Furor 0 (Bis).
 */
export function prepararRecursos(p: Participante, clanes: string[], enjambres?: number | null): void {
  const atr = atributosEnCombate(p);
  const r: Participante["recursos"] = {};
  if (clanes.includes("AKIM")) {
    const g = 20 + (calcularFormula("MCCKx1", atr) ?? 0);
    r.Gordura = { valor: g, max: g };
  }
  if (clanes.includes("HOZU")) r.Hidratación = { valor: p.cuerpoActual.tenketsu, max: p.cuerpoActual.tenketsu };
  if (clanes.includes("SHIJ")) r.Furor = { valor: 0, max: 999 };
  // Kamizuru (Ivan, 17-12-2026): enjambres vivos; mueren si pierden un choque o los atacan.
  if (clanes.includes("KAMI") && enjambres) r.Enjambres = { valor: enjambres, max: enjambres };
  if (Object.keys(r).length) p.recursos = r;
}

/** Gasta puntos de un medidor; el motivo si no llega. */
export function gastarRecurso(p: Participante, nombre: NombreRecurso, n: number): string | null {
  const r = p.recursos?.[nombre];
  if (!r) return `${p.nombre} no tiene ${nombre}.`;
  if (n > r.valor) return `${p.nombre} solo tiene ${r.valor} de ${nombre}.`;
  r.valor -= n;
  return null;
}

/** Recupera puntos de un medidor, sin pasar del máximo. */
export function recuperarRecurso(p: Participante, nombre: NombreRecurso, n: number | "todo"): number {
  const r = p.recursos?.[nombre];
  if (!r) return 0;
  const antes = r.valor;
  r.valor = n === "todo" ? Math.max(r.valor, r.max) : Math.min(r.max, r.valor + n);
  return r.valor - antes;
}

/**
 * Lo que una técnica hace con los medidores al lanzarla:
 * - Furor (Shijin): cada Senritsu genera 1 carga (o su «Furor Generado»); Bis las consume
 *   todas: «Daño con 6 Cargas» solo con 6 o más, «Daño por Carga Extra desde 10» por cada
 *   carga desde la 10.ª (10 cargas = 1).
 * - Hidratación: «[-1] de Hidratación» la gasta al activarla (y cada turno, en finDeTurno).
 * - Gordura: «Gordura Regenerada» (Shokuji No Jutsu) recupera la perdida.
 */
function usarRecursos(p: Participante, t: TecnicaLanzada, mantiene: boolean): string[] {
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
  if (r.Gordura && valorDe(t.efectos, /^de gordura regenerada$/) > 0) {
    const g = recuperarRecurso(p, "Gordura", "todo");
    notas.push(`Recupera ${g} de Gordura (${r.Gordura.valor})`);
  }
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
 */
export const PASIVAS_DE_ESCENA = ["SHOK101B", "HOSH101B"];
export function prepararEscena(p: Participante, bases: { id: string; efectos: EfectoCalculado[] }[]): void {
  const de = bases.filter((x) => PASIVAS_DE_ESCENA.includes(x.id));
  // Kemukan (IBUR101B): el Iburi ve a través del humo.
  if (bases.some((x) => x.id === "IBUR101B")) p.veEn = ["humo"];
  if (de.length) p.deEscena = de.map((x) => ({ id: x.id, efectos: x.efectos }));
}
const hayHiru = (m?: MomentoEscena) => m === "dia" || m === "amanecer" || m === "anochecer";
const hayYoru = (m?: MomentoEscena) => m === "noche" || m === "amanecer" || m === "anochecer";
const NOMBRE_MOMENTO: Record<MomentoEscena, string> = { dia: "de día", noche: "de noche", amanecer: "al amanecer", anochecer: "al anochecer", sin_cielo: "sin cielo" };

/** Cambia la escena y rehace lo que depende de ella. */
export function cambiarEscena(c: Combate, escena: Escena): string[] {
  c.escena = { ...c.escena, ...escena };
  const avisos = [`Escena: ${[c.escena.momento ? NOMBRE_MOMENTO[c.escena.momento] : null, c.escena.bajoElAgua ? "bajo el agua" : null, c.escena.niebla ? `con ${c.escena.niebla} denso${c.escena.niebla === "niebla" ? "a" : ""}` : null].filter(Boolean).join(", ") || "sin marcar"}.`];
  for (const p of c.participantes) avisos.push(...ajustarEscena(c, p));
  const vision = c.participantes.filter((p) => visionDeEscena(p) > 0).map((p) => `${p.nombre} ${visionDeEscena(p)}`);
  if (vision.length) avisos.push(`Reducción de Visión por la escena (Esquiva y búsqueda): ${vision.join(", ")}.`);
  return avisos;
}

/** El doble de los Hoshigaki: Same No Yūgō con el Samehada No Hifu mantenido. */
const dobleTiburon = (p: Participante) => (p.especialidades ?? []).includes("HOSH102E") && p.mantenidas.some((m) => m.id === "HOSH001R") ? 2 : 1;

/** Rehace los efectos de escena de un participante (se llama al cambiar la escena y en cada fin de turno). */
function ajustarEscena(c: Combate, p: Participante): string[] {
  const avisos: string[] = [];
  const v = new Set<Visibilidad>();
  if (c.escena?.momento === "noche") v.add("noche");
  if (c.escena?.niebla) v.add(c.escena.niebla);
  for (const n of c.nubes ?? []) {
    const de = buscarParticipante(c, n.de);
    if (n.libraBando && de && delBandoPJ(c, de) === delBandoPJ(c, p)) continue;
    v.add(n.tipo);
  }
  if (v.size) p.visionEscena = [...v];
  else delete p.visionEscena;
  if (!p.deEscena) return avisos;
  const previa = p.efectos.find((e) => e.nombre === "Escena");
  const hosh = p.deEscena.find((x) => x.id === "HOSH101B");
  const vel = hosh && c.escena?.bajoElAgua ? (hosh.efectos.find((e) => /^de velocidad$/i.test(e.tipo))?.valor ?? 0) * dobleTiburon(p) : 0;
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

/** Hinoiri: al bajar del 75 % del Chakra, una vez por combate. */
function hinoiri(c: Combate | undefined, p: Participante): string[] {
  const shok = p.deEscena?.find((x) => x.id === "SHOK101B");
  const m = c?.escena?.momento;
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

/** Lo que la escena cambia en una técnica al lanzarla: Hiru/Yoru de los Shoku y el Daño de los Hoshigaki. */
function aplicarEscena(p: Participante, t: TecnicaLanzada, c?: Combate): string[] {
  const notas: string[] = [];
  const m = c?.escena?.momento;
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
          t.efectos.splice(i, 1, { valor: Number(x[2]!.replace(",", ".")), tipo: x[3]! });
          quedan.push(`${x[1]} ${x[2]} ${x[3]}`);
        } else if (x) t.efectos.splice(i, 1);
      }
      notas.push(`${t.nombre} ${NOMBRE_MOMENTO[m]}: ${quedan.length ? quedan.join(", ") : "sin efecto Hiru ni Yoru"}.`);
    }
  }
  const hosh = p.deEscena?.find((x) => x.id === "HOSH101B");
  if (hosh && c?.escena?.bajoElAgua && dañoDe(t) > 0) {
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
/** Quita lo que da una píldora (sin la Gordura ni la inconsciencia, que van al acabar). */
function quitarPildora(p: Participante, e: EfectoActivo): void {
  if (e.aumento) moverAumento(p, e.aumento, -1);
  if (e.tecnica === "Píldora roja" && p.escudo) p.escudo = Math.max(0, p.escudo - e.valor);
  if (e.especialidad) p.especialidades = (p.especialidades ?? []).filter((x) => x !== e.especialidad);
  delete e.aumento;
}
function finDePildora(p: Participante, e: EfectoActivo): string[] {
  quitarPildora(p, e);
  const avisos = [`Se acaba la ${e.tecnica} de ${p.nombre}: pierde toda la Gordura${e.especialidad ? ` y la especialidad ${e.especialidad}` : ""}.`];
  if (p.recursos?.Gordura) p.recursos.Gordura.valor = 0;
  if (e.tecnica === "Píldora roja") {
    p.efectos.push({ nombre: "Inconsciencia", valor: 1, nivel: null, turnos: null, origen: "AKIM301E", tecnica: "Píldora roja" });
    avisos.push(`${p.nombre} pierde el conocimiento tras la tercera píldora.`);
  }
  return avisos;
}

/** Final del turno: Furor sin Senritsu se pierde; las mantenidas con «[-1] de Hidratación» la cobran. */
function recursosAlFinal(p: Participante): string[] {
  const avisos: string[] = [];
  const r = p.recursos;
  if (!r) return avisos;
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
function darBonos(p: Participante, t: TecnicaLanzada, mantiene: boolean, c?: Combate, aliados?: Participante[]): string[] {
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
  const marca = valorDe(t.efectos, /^de dano adicional recibido$/);
  if (marca > 0) {
    p.marca = { valor: marca, tecnica: t.nombre };
    notas.push(`${t.nombre}: la siguiente técnica que impacte deja la marca (+${marca} de Daño de otras técnicas durante 3 turnos)`);
  }
  return notas;
}

export const dañoDe = (t: TecnicaLanzada) => t.efectos.filter((e) => e.valor !== null && esDaño(e.tipo)).reduce((s, e) => s + e.valor!, 0);
export const resistenciaDe = (t: TecnicaLanzada) => valorDe(t.efectos, /^de resistencia$/);

/** Normas 13.8: una técnica ofensiva con mejoras de Velocidad o Destreza tiene esa ventaja. */
export const tieneVentajaVelocidad = (t: TecnicaLanzada) => valorDe(t.efectos, /^de (velocidad|destreza)$/) > 0;

// ---------------------------------------------------------------------------
// Usar técnicas dentro del combate
// ---------------------------------------------------------------------------

/**
 * Normas 13.1: todo jutsu tiene 1 turno de cooldown; un mantenido entra en
 * cooldown al desactivarlo. Devuelve el motivo si no se puede usar.
 */
export function motivoCooldown(p: Participante, id: string): string | null {
  const c = p.cooldowns[id] ?? 0;
  return c > 0 ? `${p.nombre} tiene esa técnica en cooldown (${c} turno${c > 1 ? "s" : ""}, normas 13.1).` : null;
}

// ---------------------------------------------------------------------------
// Especialidades que aplica el motor (especialidades.ts, Ivan 13-12-2026)
// ---------------------------------------------------------------------------

export function reglasDe(p: Participante): { id: string; regla: ReglaEspecialidad }[] {
  return (p.especialidades ?? []).flatMap((id) => {
    const regla = reglaEspecialidad(id);
    return regla ? [{ id, regla }] : [];
  });
}

const tieneEfecto = (efectos: EfectoCalculado[], tipo: string) => efectos.some((e) => new RegExp(`\\b${tipo}\\b`).test(normal(e.tipo)));

export function cumpleCondicion(p: Participante, t: { id: string; naturaleza: string; efectos: EfectoCalculado[] }, c: CondicionEsp): boolean {
  if (c.ids && !c.ids.includes(t.id)) return false;
  if (c.naturalezas && !c.naturalezas.some((n) => normal(n) === normal(t.naturaleza))) return false;
  if (c.efecto && !tieneEfecto(t.efectos, c.efecto)) return false;
  if (c.mantiene && !c.mantiene.some((id) => p.mantenidas.some((m) => m.id === id))) return false;
  if (c.fueraDeEntablado && p.entablado) return false;
  if (c.enEntablado && !p.entablado) return false;
  return true;
}

/** Suma a la técnica lo que le añaden las especialidades del que la lanza. Devuelve una nota por cada una. */
export function reforzarPorEspecialidades(p: Participante, t: TecnicaLanzada): string[] {
  const notas: string[] = [];
  const atr = atributosEnCombate(p);
  for (const { id, regla } of reglasDe(p)) {
    const a = regla.alLanzar;
    if (!a || !cumpleCondicion(p, t, a.cond)) continue;
    if (a.siFalta && tieneEfecto(t.efectos, a.siFalta)) continue;
    const antes = t.efectos.length;
    if (a.añade) t.efectos.push(...efectosDe(a.añade, atr, t.nivel));
    if (a.duplica) t.efectos.push(...t.efectos.filter((e) => new RegExp(`\\b${a.duplica}\\b`).test(normal(e.tipo))).map((e) => ({ ...e })));
    if (a.dañoPorVelocidad) {
      const v = p.cuerpoActual.velocidad;
      if (v > 0) t.efectos.push({ valor: v, tipo: "de Daño" });
    }
    if (t.efectos.length > antes) notas.push(`${id}: ${t.efectos.slice(antes).map((e) => (e.valor === null ? e.tipo : `${e.valor} ${e.tipo}`)).join(", ")}`);
  }
  return notas;
}

/** «RAIT102E:3» → { id: "RAIT102E", partes: 3 }. */
function leerDeclarada(d: string): { id: string; partes: number | null } {
  const [id, n] = d.trim().toUpperCase().split(":");
  const partes = n === undefined ? null : Math.floor(Number(n));
  return { id: id!, partes: Number.isFinite(partes) ? partes : null };
}

/**
 * Comprueba las especialidades que el narrador declara para este uso («con»):
 * que el usuario las tenga, que sean de las que se declaran, que valgan para
 * esta técnica y que no se hayan gastado. Devuelve el motivo si alguna falla.
 */
export function motivoDeclaradas(p: Participante, t: { id: string; naturaleza: string }, con: string[]): string | null {
  for (const d of con) {
    const { id, partes } = leerDeclarada(d);
    const regla = reglaEspecialidad(id)?.alDeclarar;
    if (!regla) return `${id} no es una especialidad que se declare al usar una técnica.`;
    if (!(p.especialidades ?? []).includes(id)) return `${p.nombre} no tiene la especialidad ${id}.`;
    if (!cumpleCondicion(p, { ...t, efectos: [] }, { ...regla.cond, efecto: undefined })) return `${id} no se puede usar con esa técnica${regla.cond.enEntablado ? " (solo en Entablar Taijutsu)" : regla.cond.fueraDeEntablado ? " (solo fuera de Entablar Taijutsu)" : ""}.`;
    if (regla.unaVezPorCombate && p.gastadas?.includes(id)) return `${p.nombre} ya usó ${id} en este combate (una vez por combate).`;
    if (regla.partesHasta) {
      const max = Math.max(1, formulaDe(p, regla.partesHasta));
      if (partes === null || partes < 1 || partes > max) return `Con ${id} di en cuántas partes se reparte: «${id}:N», con N de 1 a ${max}.`;
    }
  }
  return null;
}

/** Alguna especialidad declarada deja repetir la técnica aunque esté en cooldown (Rensoku Dageki). */
export function declaradaIgnoraCooldown(p: Participante, id: string, con: string[]): boolean {
  return con.some((d) => {
    const r = reglaEspecialidad(leerDeclarada(d).id)?.alDeclarar;
    return !!r?.ignoraCooldown && (p.especialidades ?? []).includes(leerDeclarada(d).id) && (!r.cond.ids || r.cond.ids.includes(id));
  });
}

/** Aplica a la técnica las especialidades declaradas (ya comprobadas con motivoDeclaradas). */
function aplicarDeclaradas(p: Participante, t: TecnicaLanzada, con: string[]): string[] {
  const notas: string[] = [];
  const atr = atributosEnCombate(p);
  for (const d of con) {
    const { id, partes } = leerDeclarada(d);
    const r = reglaEspecialidad(id)?.alDeclarar;
    if (!r) continue;
    const base = t.dañoBase ?? 0;
    const daño = t.efectos.find((e) => e.valor !== null && normal(e.tipo).trim() === "de dano");
    const cambios: string[] = [];
    if (r.sinDañoBase && daño && base > 0) {
      daño.valor = Math.max(0, daño.valor! - base);
      if (daño.valor === 0) t.efectos.splice(t.efectos.indexOf(daño), 1);
      cambios.push(`sin los ${base} de daño base`);
    }
    if (r.dobleDañoBase && base > 0) {
      if (daño) daño.valor! += base;
      else t.efectos.push({ valor: base, tipo: "de Daño" });
      cambios.push(`+${base} de Daño (daño base doble)`);
    }
    if (r.añade) {
      const nuevos = efectosDe(r.añade, atr, t.nivel);
      t.efectos.push(...nuevos);
      cambios.push(nuevos.map((e) => (e.valor === null ? e.tipo : `${e.valor} ${e.tipo}`)).join(", "));
    }
    if (r.partesHasta && partes && partes > 1) {
      for (const e of t.efectos) if (e.valor !== null && esDaño(e.tipo)) e.valor = Math.floor(e.valor / partes);
      cambios.push(`daño repartido en ${partes} partes; llama a resolver_ataque una vez por cada una`);
    }
    if (r.unaVezPorCombate) p.gastadas = [...(p.gastadas ?? []), id];
    notas.push(`${id}: ${cambios.join(", ") || "declarada"}`);
  }
  return notas;
}

/** Técnica que una especialidad del usuario deja sin coste de Chakra ni cooldown (Senju). */
export function gratisPorEspecialidad(p: Participante | undefined, id: string): string | null {
  return p ? (reglasDe(p).find((r) => r.regla.sinCoste?.includes(id))?.id ?? null) : null;
}

/** Valor de una fórmula de especialidad («[MINTx5]») con los atributos del usuario en combate. */
function formulaDe(p: Participante, f: string): number {
  return calcularFormula(f.replace(/^\[|\]$/g, ""), atributosEnCombate(p)) ?? 0;
}

/**
 * Apunta en el combate una técnica ya pagada: cooldown, mantenida, defensa activa
 * (Esquiva da potencial y nivel; Bloqueo, resistencia) y la deja como la última
 * lanzada, para enfrentarla después con resolverAtaque.
 */
/**
 * Mejoras de estadísticas a otros (patrón 17): «Velocidad y Destreza de Aliados»
 * (Presto), mientras la mantenga, a quienes nombre el narrador o a su bando sin él;
 * y las de una técnica que toma otro (jalea real), a quien la tome y sus turnos.
 */
function darMejoras(p: Participante, t: TecnicaLanzada, mantiene: boolean, c?: Combate, aliados?: Participante[]): string[] {
  const notas: string[] = [];
  const laToma = !mantiene && t.efectos.some((e) => claseBono(e)?.para === "quien");
  for (const e of t.efectos) {
    if (e.valor === null || e.valor <= 0) continue;
    const deAliados = /^(.+) de aliados$/i.exec(e.tipo.trim())?.[1];
    if (!deAliados && !laToma) continue;
    const aumento = Object.fromEntries(partesDeMejora(deAliados ?? e.tipo, e.valor));
    if (!Object.keys(aumento).length) continue;
    const a = aliados?.length ? aliados : deAliados ? (c?.participantes ?? []).filter((x) => x !== p && delBandoPJ(c!, x) === delBandoPJ(c!, p)) : [p];
    for (const q of a) {
      // La misma técnica otra vez: se renueva, no se suma.
      const previa = q.efectos.find((x) => x.aumento && x.origen === t.id);
      if (previa) {
        quitarEfecto(q, previa);
        q.efectos = q.efectos.filter((x) => x !== previa);
      }
      moverAumento(q, aumento, 1);
      q.efectos.push({ nombre: "Mejora", valor: e.valor, nivel: null, turnos: mantiene ? null : DURACION_BONO[t.id] ?? null, origen: t.id, tecnica: t.nombre, aumento, ...(mantiene ? { de: p.nombre } : {}) });
    }
    if (a.length) notas.push(`${t.nombre}: +${e.valor} ${deAliados ?? e.tipo} para ${a.map((x) => x.nombre).join(", ")}`);
  }
  return notas;
}

export function registrarTecnica(
  p: Participante,
  t: TecnicaLanzada,
  opciones: { porTurno?: number | null; mantener?: boolean; con?: string[]; combate?: Combate; aliados?: Participante[] } = {},
): string[] {
  if (opciones.mantener) return []; // pagar un turno más no cambia nada más
  const con = opciones.con ?? [];
  const notas = [
    ...aplicarEscena(p, t, opciones.combate),
    ...aplicarModos(p, t),
    ...usarRecursos(p, t, !!opciones.porTurno),
    ...aplicarDeclaradas(p, t, con),
    ...reforzarPorEspecialidades(p, t),
    ...sumarBonos(p, t, opciones.combate),
    ...darBonos(p, t, !!opciones.porTurno, opciones.combate, opciones.aliados),
    ...darMejoras(p, t, !!opciones.porTurno, opciones.combate, opciones.aliados),
    ...prepararContraataques(p, t, !!opciones.porTurno),
    ...ponerManta(p, t),
    ...hinoiri(opciones.combate, p),
    ...nubeDeTecnica(opciones.combate, p, t, !!opciones.porTurno),
  ];
  p.ultima = t;
  // Resistencia al daño recibido / externo: escudo; contra ninjutsu elemental: solo para ese daño (Ivan, 14-12-2026).
  const alDaño = valorDe(t.efectos, /^de (resistencia al dano (recibido|externo)|fuerza y resistencia)$/);
  if (alDaño > 0) {
    p.escudo = (p.escudo ?? 0) + alDaño;
    notas.push(`${alDaño} de Resistencia al daño: para el daño antes que la Vida`);
  }
  // «Resistencia a Aliados» (Miko Okage, Miroku): el mismo escudo a quienes nombre el narrador
  // en `aliados`, o a todo su bando con él (el aura le cubre también a él).
  const aAliados = valorDe(t.efectos, /^de resistencia a aliados$/);
  if (aAliados > 0) {
    const c = opciones.combate;
    const a = opciones.aliados?.length ? opciones.aliados : c ? c.participantes.filter((x) => delBandoPJ(c, x) === delBandoPJ(c, p)) : [p];
    for (const q of a) q.escudo = (q.escudo ?? 0) + aAliados;
    // Bendición (Ivan, 17-12-2026): mientras la mantenga, los efectos solo entran si el daño supera ese número y la Vida no baja de 1.
    const aEfectos = valorDe(t.efectos, /^de resistencia a efectos secundarios$/);
    if (aEfectos > 0)
      for (const q of a) {
        q.efectos = q.efectos.filter((x) => !(x.nombre === "Bendición" && x.origen === t.id));
        q.efectos.push({ nombre: "Bendición", valor: aEfectos, nivel: null, turnos: opciones.porTurno ? null : 1, origen: t.id, tecnica: t.nombre, ...(opciones.porTurno ? { de: p.nombre } : {}) });
      }
    notas.push(
      `${t.nombre}: ${aAliados} de Resistencia al daño para ${a.map((x) => x.nombre).join(", ")}: para el daño antes que la Vida${aEfectos > 0 ? `. Mientras dure, los efectos de una ofensiva solo entran si hace más de ${aEfectos} de daño, y su Vida no baja de 1` : ""}`,
    );
  }
  for (const [re, soloArrojadizas] of [[/^de resistencia a armas$/, false], [/^de resistencia a proyectiles( fisicos)?$/, true]] as const) {
    const valor = valorDe(t.efectos, re);
    if (valor <= 0) continue;
    p.escudoArmas = [...(p.escudoArmas ?? []).filter((x) => x.tecnica !== t.nombre), { valor, soloArrojadizas, tecnica: t.nombre, ...(/fisicos/.test(re.source) && t.efectos.some((e) => /proyectiles f[ií]sicos/i.test(e.tipo)) ? { nivel: t.nivel } : {}) }];
    notas.push(`${t.nombre}: para ${valor} de daño de armas ${soloArrojadizas ? "arrojadas y técnicas arrojadizas" : "empuñadas o arrojadas y técnicas arrojadizas"} hasta el final del turno; mientras aguante, no pasan sus efectos`);
  }
  // Suika No Jutsu (Ivan, 18-12-2026): reacción que amortigua el siguiente golpe físico directo con Hidratación.
  const amort = t.efectos.find((e) => e.valor !== null && /^de resistencia, consume 1 de hidratacion cada \d+ de dano amortiguado$/.test(normal(e.tipo).trim()));
  if (amort) {
    const cada = Number(/cada (\d+) de/.exec(normal(amort.tipo))![1]) || 1;
    p.amortigua = { valor: amort.valor!, cada };
    notas.push(`${t.nombre}: amortigua hasta ${amort.valor} del siguiente golpe físico de este turno; 1 de Hidratación por cada ${cada} de daño amortiguado`);
  }
  const elemental = valorDe(t.efectos, /^de resistencia contra (el )?ninjutsu elemental$/);
  if (elemental > 0) {
    p.escudoElemental = (p.escudoElemental ?? 0) + elemental;
    notas.push(`${elemental} de Resistencia contra ninjutsu elemental`);
  }
  if (opciones.porTurno) {
    moverAumento(p, p.mantenidas.find((m) => m.id === t.id)?.aumento, -1);
    const aumento = aumentoDeMantenida(t.efectos);
    moverAumento(p, aumento, 1);
    p.mantenidas = p.mantenidas
      .filter((m) => m.id !== t.id)
      .concat({
        id: t.id,
        nombre: t.nombre,
        porTurno: opciones.porTurno,
        efectos: t.efectos,
        ...(Object.keys(aumento).length ? { aumento } : {}),
        // Desde qué turno está activa (la Postura Defensiva vale el turno siguiente, Ivan 18-12-2026).
        ...(opciones.combate ? { desde: p.mantenidas.find((m) => m.id === t.id)?.desde ?? opciones.combate.turno } : {}),
      });
  } else if (
    !(p.entablado && MANIOBRAS.includes(t.id)) &&
    !gratisPorEspecialidad(p, t.id) &&
    !declaradaIgnoraCooldown(p, t.id, con) &&
    // BUKI101B: «como el Bukijutsu usa armas con munición, no tiene cooldown entre turnos».
    normal(t.naturaleza).trim() !== "bukijutsu"
  ) {
    p.cooldowns[t.id] = 2; // este turno y el siguiente (baja a 1 al terminar este)
  }
  if (t.id === ID_ESQUIVA) {
    // DEFE001R: nivel 1 de base, +1 por cada mejora «+1 Nivel» aplicada.
    p.esquiva = { nivel: Math.max(1, t.nivel), potencial: potencialEsquiva(atributosEnCombate(p)) };
    if (p.tamano === "diminuto") delete p.cooldowns[t.id]; // normas 14: sin cooldown de Esquiva
  } else if (t.id === ID_BLOQUEO) {
    p.bloqueo = { resistencia: resistenciaDe(t) || resistenciaBloqueo(atributosEnCombate(p)) };
  } else if (t.id === ID_POSTURA) {
    // DEFE101B: «al activarla reinicia el cooldown de Esquiva, Bloqueo y Choque»: se pueden volver a usar ya.
    const reinicia = [ID_ESQUIVA, ID_BLOQUEO, ...(p.choques ?? [])].filter((id) => p.cooldowns[id]);
    for (const id of reinicia) delete p.cooldowns[id];
    if (reinicia.includes(ID_ESQUIVA)) p.esquiva = null;
    if (reinicia.includes(ID_BLOQUEO)) p.bloqueo = null;
    p.choques = [];
    if (reinicia.length) notas.push(`Postura Defensiva: reinicia el cooldown de ${reinicia.join(", ")}; se pueden volver a usar`);
  }
  return notas;
}

/** Desactiva una técnica mantenida: entra en cooldown 1 turno (normas 13.1). */
/** Reducción de Visión que sufre (Ivan, 16-12-2026): resta a la tirada con la que busca (la Esquiva la baja la sorpresa, 18-12-2026). */
export const reduccionVision = (p: Participante) => p.efectos.filter((e) => e.nombre === "Reducción de Visión").reduce((s, e) => s + e.valor, 0) + visionDeEscena(p);

/**
 * Visión por escena (Ivan, 18-12-2026): de noche, Reducción de Visión 5; con niebla o humo
 * denso, 10 (si coinciden, la mayor; decisión mía). Se libra quien tenga activo un dōjutsu
 * que vea a través: el Byakugan ve a través de todo y el Sharingan ve el chakra a bastantes
 * metros (Ivan); el Aokigan, en la niebla. La niebla de una técnica que diga que tapa el
 * Sharingan lo sigue tapando por su texto.
 */
const DOJUTSU_VEN: Record<string, Visibilidad[]> = {
  HYUG101B: ["noche", "niebla", "humo", "niebla_kiri"],
  HYUG102B: ["noche", "niebla", "humo", "niebla_kiri"],
  UCHI101B: ["noche", "niebla", "humo"],
  UCHI102B: ["noche", "niebla", "humo"],
  HEIZ101B: ["niebla", "niebla_kiri"],
  HEIZ102B: ["niebla", "niebla_kiri"],
};
export function visionDeEscena(p: Participante): number {
  const v = p.visionEscena;
  if (!v?.length || !Array.isArray(v)) return 0;
  const ve = new Set([...(p.veEn ?? []), ...p.mantenidas.flatMap((m) => DOJUTSU_VEN[m.id] ?? [])]);
  return Math.max(0, ...v.filter((x) => !ve.has(x)).map((x) => (x === "noche" ? 5 : 10)));
}

/**
 * Técnicas y objetos que llenan el campo de niebla o humo (Ivan, 18-12-2026: se aplican
 * solas). Las mantenidas duran mientras se mantengan; las demás, los turnos de su texto
 * («Turnos con Niebla», «Dura 2 turnos») o, si no lo dice, 3 (decisión mía); el Kirigakure
 * No Jutsu de los Terumi convierte el campo en Kirigakure hasta el final del combate.
 * Kerumi No Jutsu (Iburi) ya trae su Reducción de Visión.
 */
const NUBES: Record<string, { tipo: Nube["tipo"]; turnos?: number | null; libraBando?: boolean }> = {
  HEIZ001R: { tipo: "niebla" },
  HEIZ002R: { tipo: "niebla" },
  TERU101E: { tipo: "niebla", turnos: null, libraBando: true },
  KIRNIN: { tipo: "niebla_kiri" },
  SARU002R: { tipo: "humo", turnos: 2 },
};
export function ponerNube(c: Combate, p: Participante, nube: Omit<Nube, "de">): string[] {
  c.nubes = [...(c.nubes ?? []).filter((n) => !(n.origen === nube.origen && n.de === p.nombre)), { ...nube, de: p.nombre }];
  for (const q of c.participantes) ajustarEscena(c, q);
  const nombre = nube.tipo === "humo" ? "humo" : "niebla";
  return [`${nube.tecnica} llena el campo de ${nombre} ${nube.turnos === null ? (nube.mantenida ? "mientras la mantenga" : "hasta el final del combate") : `durante ${nube.turnos} turnos`}: Reducción de Visión 10 a quien no vea a través${nube.libraBando ? " (su bando la atraviesa)" : ""}.`];
}
function nubeDeTecnica(c: Combate | undefined, p: Participante, t: TecnicaLanzada, porTurno: boolean): string[] {
  const id = t.id.replace(/:.*$/, "");
  const n = NUBES[id];
  if (!n || !c) return [];
  const conTurnos = t.efectos.find((e) => e.valor !== null && /^de turnos con niebla$/.test(normal(e.tipo)))?.valor;
  const turnos = porTurno ? null : n.turnos !== undefined ? n.turnos : conTurnos ?? 3;
  return ponerNube(c, p, { tipo: n.tipo, tecnica: t.nombre, origen: id, turnos, ...(porTurno ? { mantenida: true } : {}), ...(n.libraBando ? { libraBando: true } : {}) });
}
/** Final del turno: las nubes con turnos se gastan y las mantenidas se van si ya no se mantienen. */
function nubesAlFinal(c: Combate): string[] {
  if (!c.nubes?.length) return [];
  const avisos: string[] = [];
  c.nubes = c.nubes.filter((n) => {
    const de = buscarParticipante(c, n.de);
    if (n.mantenida && !de?.mantenidas.some((m) => m.id === n.origen)) {
      avisos.push(`Se disipa la ${n.tipo === "humo" ? "humareda" : "niebla"} de ${n.tecnica}.`);
      return false;
    }
    if (n.turnos === null) return true;
    n.turnos -= 1;
    if (n.turnos > 0) return true;
    avisos.push(`Se disipa la ${n.tipo === "humo" ? "humareda" : "niebla"} de ${n.tecnica}.`);
    return false;
  });
  return avisos;
}

/**
 * Desactiva una técnica: la mantenida (con cooldown) o, si no se mantiene, lo que dejó
 * puesto hasta el final del combate (bono, manta o contraataque; Ivan, 16-12-2026).
 */
export function desactivarTecnica(p: Participante, id: string): boolean {
  if (desactivarMantenida(p, id)) return true;
  const antes = p.efectos.length;
  for (const e of p.efectos) if (e.origen === id && e.aumento && !e.de) moverAumento(p, e.aumento, -1);
  p.efectos = p.efectos.filter((e) => !(e.origen === id && (e.bono || (e.aumento && !e.de) || e.nombre === "Manta" || e.nombre === "Contraataque")));
  return p.efectos.length < antes;
}

export function desactivarMantenida(p: Participante, id: string): boolean {
  const m = p.mantenidas.find((x) => x.id === id);
  if (!m) return false;
  moverAumento(p, m.aumento, -1);
  if (valorDe(m.efectos ?? [], UMBRAL) > 0) quitarTorpeza(p);
  p.mantenidas = p.mantenidas.filter((x) => x.id !== id);
  p.cooldowns[id] = 2;
  if (id === ID_BLOQUEO) p.bloqueo = null;
  return true;
}

// ---------------------------------------------------------------------------
// Enfrentar un ataque con la defensa del objetivo
// ---------------------------------------------------------------------------

export type Defensa = "ninguna" | "esquiva" | "bloqueo" | "choque" | "fuera_de_alcance" | "reflejo";

export interface ResultadoAtaque {
  /** Lo que ha pasado, en una frase, para el narrador. */
  resumen: string;
  /** Daño que llega al objetivo (o al atacante, si pierde un choque). */
  daño: number;
  /** Quién recibe el daño y los efectos. */
  receptor: string | null;
  /** Efectos aplicados al receptor (solo si la técnica llega al cuerpo). */
  efectos: EfectoActivo[];
  vidaReceptor?: string;
  inconsciente?: boolean;
  /** El receptor ya estaba a 0 PV y ha recibido daño (normas 13.2). */
  muerte?: boolean;
  /** Daño que el objetivo devuelve al atacante (patrón 13). */
  contraataque?: string;
  /** Lo que ha parado su manta defensiva (Henjinshiki) o su amortiguación (Suika). */
  manta?: string;
  /** El choque ha quedado en empate. */
  empate?: true;
}

/** Efectos de la normas 14 que se apuntan: nombre de la estadística o del efecto. */
const EFECTOS_INTENSIDAD = ["sangrado", "lesion", "confusion", "restriccion"];
const EFECTOS_DIRECTOS = ["paralisis", "bloqueo", "mareo", "infeccion"];
const MACRO: Record<string, string> = { quemadura: "Lesión", rafaga: "Sangrado", electro: "Parálisis" };

/** De los efectos de una técnica, los que se aplican al cuerpo (normas 14), sumando los de la ofensiva. */
export function efectosAlCuerpo(efectos: EfectoCalculado[], origen?: string, mantenidaDe?: string): EfectoActivo[] {
  const suma = new Map<string, { nombre: string; valor: number; turnos: number | null; porTurno?: boolean; veneno?: boolean }>();
  // Normas 14: lo que dura «mientras dure la técnica» va ligado a quien la mantiene;
  // si es instantánea, la Reducción dura hasta el final del turno siguiente.
  const ligada = mantenidaDe ? null : 2;
  for (const e of efectos) {
    if (e.valor === null) continue;
    const t = normal(e.tipo).replace(/^de\s+(nivel de\s+)?/, "");
    // Normas 14: Daño por Turno, al final de cada turno durante 3 turnos (o los que diga la técnica).
    // El que daña al propio usuario no se aplica al rival.
    // «[X] de Veneno» y «de veneno por turno» son Daño por Turno (normas 14: veneno, corrosión, llamas…).
    if (/^dano por turno\b/.test(t) || /^veneno( por turno)?$/.test(t)) {
      if (/\busuario\b/.test(t)) continue;
      const n = t.match(/(\d+)\s*turnos?/);
      const previo = suma.get("Daño por Turno");
      suma.set("Daño por Turno", {
        nombre: "Daño por Turno",
        valor: (previo?.valor ?? 0) + e.valor,
        turnos: previo?.turnos ?? (n ? Number(n[1]) : 3),
        ...(previo?.veneno || /veneno/.test(t) ? { veneno: true } : {}),
      });
      continue;
    }
    // Bonos y contraataques de Sangrado o Lesión: no van en este golpe (darBonos, prepararContraataques).
    if (tipoNoDaño(`de ${t}`)) continue;
    // Reducción de una estadística o atributo [X] (normas 14), con sus turnos si los dice: «(2 turnos)».
    const red = /^reduccion de (.+?)(?: \((\d+) turnos?\))?$/.exec(t);
    if (red) {
      // Reducción de Visión (Ivan, 16-12-2026): resta a su potencial de Esquiva y al Sigilo con el que busca (reduccionVision).
      if (red[1] === "vision") {
        const previo = suma.get("Reducción de Visión");
        suma.set("Reducción de Visión", { nombre: "Reducción de Visión", valor: (previo?.valor ?? 0) + e.valor, turnos: red[2] ? Number(red[2]) : ligada });
        continue;
      }
      for (const k of estadisticasDe(red[1]!) ?? []) {
        const nombre = `Reducción de ${nombreEstadistica(k)}`;
        const previo = suma.get(nombre);
        suma.set(nombre, { nombre, valor: (previo?.valor ?? 0) + e.valor, turnos: red[2] ? Number(red[2]) : ligada });
      }
      continue;
    }
    // Chakra drenado [X] (de una vez) o por turno.
    const dren = /^chakra drenado( por turno)?$/.exec(t);
    if (dren) {
      const nombre = dren[1] ? "Chakra drenado por turno" : "Chakra drenado";
      const previo = suma.get(nombre);
      suma.set(nombre, { nombre: "Chakra drenado", valor: (previo?.valor ?? 0) + e.valor, turnos: dren[1] ? (mantenidaDe ? null : 3) : 0, porTurno: !!dren[1] });
      continue;
    }
    // Abrazo (Hebi Hime): queda agarrado; si no se libera en 2 turnos, cae inconsciente por asfixia.
    if (t === "abrazo") {
      suma.set("Abrazo", { nombre: "Abrazo", valor: 2, turnos: null });
      continue;
    }
    if (t === "inmovilizacion") {
      const previo = suma.get("Inmovilización");
      suma.set("Inmovilización", { nombre: "Inmovilización", valor: (previo?.valor ?? 0) + e.valor, turnos: null });
      continue;
    }
    const [primera = "", ...resto] = t.split(/\s+/);
    let nombre: string | null = null;
    let turnos: number | null = null;
    if (EFECTOS_INTENSIDAD.includes(primera) || EFECTOS_DIRECTOS.includes(primera)) {
      // «Sangrado o Lesión» es a elegir: no se aplica solo.
      if (resto[0] === "o") continue;
      nombre = { sangrado: "Sangrado", lesion: "Lesión", confusion: "Confusión", restriccion: "Restricción", paralisis: "Parálisis", bloqueo: "Bloqueo", mareo: "Mareo", infeccion: "Infección" }[primera]!;
      const macro = Object.keys(MACRO).find((m) => resto.includes(m));
      if (macro === "electro") turnos = 1; // normas 14: Electro, Parálisis 1 turno
    }
    if (!nombre) continue;
    const previo = suma.get(nombre);
    suma.set(nombre, { nombre, valor: (previo?.valor ?? 0) + e.valor, turnos: previo?.turnos ?? turnos });
  }
  const res: EfectoActivo[] = [];
  for (const { nombre, valor, turnos, porTurno, veneno } of suma.values()) {
    const porIntensidad = ["Sangrado", "Lesión", "Confusión", "Restricción"].includes(nombre);
    const nivel = porIntensidad ? nivelIntensidad(valor) : null;
    if (porIntensidad && !nivel) continue; // normas 14: 0 o menos no se aplica
    if (!porIntensidad && valor <= 0) continue;
    const ligar = mantenidaDe && ((nombre.startsWith("Reducción") && turnos === null) || nombre === "Inmovilización" || porTurno);
    res.push({
      nombre,
      valor,
      nivel,
      turnos,
      ...((nombre === "Daño por Turno" || nombre === "Reducción de Visión" || ligar) && origen ? { origen } : {}),
      ...(ligar ? { de: mantenidaDe } : {}),
      ...(nombre === "Abrazo" && origen ? { origen, tecnica: origen.replace(/^ABRAZO:/, "") } : {}),
      ...(porTurno ? { porTurno } : {}),
      ...(veneno ? { veneno } : {}),
    });
  }
  return res;
}

/** Normas 14: Empuje [X] metros (también «por Presión» o «por Ráfaga»). Lo narra Claude; no hay daño por caída (Ivan, 13-12-2026). */
export function empujeDe(efectos: EfectoCalculado[]): number {
  return efectos
    .filter((e) => e.valor !== null && /^(de )?empuje( por (presion|rafaga))?$/.test(normal(e.tipo)))
    .reduce((s, e) => s + e.valor!, 0);
}

const RESTA_LESION: Record<NivelIntensidad, number> = { básico: 1, medio: 3, crítico: 5 };
const RESTA_CONFUSION: Record<NivelIntensidad, number> = { básico: 5, medio: 7, crítico: 10 };

/** Aplica al cuerpo lo que restan los efectos al recibirlos (normas 14). */
function aplicarEfecto(p: Participante, e: EfectoActivo, otroGolpe = false): void {
  const c = p.cuerpoActual;
  switch (e.nombre) {
    case "Sangrado":
      sangrar(p, 1); // básico: −1; medio y crítico, además, por turno (finDeTurno)
      break;
    case "Infección": {
      // Normas 14: los puntos de Infección se suman en uno solo.
      const previa = p.efectos.find((x) => x.nombre === "Infección");
      if (previa) {
        previa.valor += e.valor;
        return;
      }
      break;
    }
    case "Lesión":
      c.velocidad -= RESTA_LESION[e.nivel!];
      break;
    case "Confusión":
      c.sigilo -= RESTA_CONFUSION[e.nivel!];
      break;
    case "Parálisis":
      c.velocidad -= e.valor;
      break;
    case "Bloqueo":
      c.tenketsu -= e.valor;
      break;
    case "Mareo":
      c.sigilo -= e.valor;
      break;
    case "Chakra drenado":
      if (!e.porTurno) {
        p.chakra = Math.max(0, p.chakra - e.valor);
        return;
      }
      break;
    default:
      if (e.nombre.startsWith("Reducción de ")) {
        const k = Object.entries(NOMBRE_CUERPO).find(([, n]) => e.nombre === `Reducción de ${n}`)?.[0] as keyof Cuerpo | undefined;
        if (k) c[k] -= e.valor;
        // Reducción de la misma técnica: se renueva, no se suma. Salvo entre los golpes de un mismo
        // lanzamiento: cada sol del Kajosatsu que impacta resta lo suyo (Ivan, 17-12-2026).
        const previas = otroGolpe ? [] : p.efectos.filter((x) => x.nombre === e.nombre && x.origen && x.origen === e.origen);
        for (const previa of previas) quitarEfecto(p, previa);
        if (previas.length) p.efectos = p.efectos.filter((x) => !previas.includes(x));
      }
      if (e.nombre === "Inmovilización") p.atrapado = 0;
  }
  for (const k of Object.keys(c) as (keyof Cuerpo)[]) c[k] = Math.max(0, c[k]);
  // Daño por Turno de la misma técnica: se renueva (valor y turnos), no se acumula.
  if (e.nombre === "Daño por Turno" && e.origen) p.efectos = p.efectos.filter((x) => !(x.nombre === e.nombre && x.origen === e.origen));
  p.efectos.push(e);
}

/** Devuelve al cuerpo lo que restaba un efecto que se acaba (Parálisis, Reducción). */
function quitarEfecto(p: Participante, e: EfectoActivo): void {
  if (e.nombre === "Parálisis") p.cuerpoActual.velocidad = Math.min(p.cuerpo.velocidad, p.cuerpoActual.velocidad + e.valor);
  const k = Object.entries(NOMBRE_CUERPO).find(([, n]) => e.nombre === `Reducción de ${n}`)?.[0] as keyof Cuerpo | undefined;
  if (k) p.cuerpoActual[k] = Math.min(p.cuerpo[k] + mejoraActual(p, k), p.cuerpoActual[k] + e.valor);
  if (e.aumento) moverAumento(p, e.aumento, -1);
}

/** Normas 13.8: quien se libera deja de estar inmovilizado. */
export function liberar(p: Participante): boolean {
  quitarTorpeza(p);
  const antes = p.efectos.length;
  p.efectos = p.efectos.filter((e) => e.nombre !== "Inmovilización" && e.nombre !== "Abrazo");
  p.atrapado = 0;
  return p.efectos.length < antes;
}

/** Normas 13.2 y 6.2: PV, Chakra o una estadística de cuerpo a 0 → inconsciente. */
export function estaInconsciente(p: Participante): boolean {
  const c = p.cuerpoActual;
  // Las invocaciones no tienen Chakra propio (usan el del invocador).
  if (p.efectos.some((e) => e.nombre === "Asfixia" || e.nombre === "Inconsciencia")) return true;
  return p.vida <= 0 || (p.chakra <= 0 && !p.invocador) || c.salud <= 0 || c.velocidad <= 0 || c.tenketsu <= 0 || c.sigilo <= 0;
}

/** Resta Vida. Con la Bendición de Miko Okage no baja de 1 (Ivan, 17-12-2026), salvo que ya estuviera a 0. */
function perderVida(p: Participante, cantidad: number): void {
  const suelo = p.vida > 0 && p.efectos.some((e) => e.nombre === "Bendición") ? 1 : 0;
  p.vida = Math.max(suelo, p.vida - Math.max(0, cantidad));
}

function recibir(p: Participante, daño: number, efectos: EfectoActivo[], t?: TecnicaLanzada): Pick<ResultadoAtaque, "vidaReceptor" | "inconsciente" | "muerte" | "efectos" | "manta"> {
  const yaA0 = p.vida <= 0;
  const haceDaño = daño > 0;
  let manta: string | undefined;
  let amortiguado: string | undefined;
  // Resistencia a Katon (Pakura; Ivan, 16-12-2026): pasiva, resta a cada golpe de Katon.
  if (t && p.resistencias?.katon && elementoLanzada(t).includes("katon")) daño = Math.max(0, daño - p.resistencias.katon);
  if (t && daño > 0) {
    // Resistencia a Bukijutsu (Tajuken) y a Cortes y Clavadas (Konjiki): pasivas, restan a cada golpe de los suyos.
    if (p.resistencias?.bukijutsu && esBukijutsu(t)) daño = Math.max(0, daño - p.resistencias.bukijutsu);
    if (p.resistencias?.cortes && cortaOClava(t)) daño = Math.max(0, daño - p.resistencias.cortes);
  }
  // Barreras contra armas: paran su daño y, mientras aguanten, cualquier efecto del arma (Ivan, 17-12-2026).
  if (t && p.escudoArmas) {
    for (const b of p.escudoArmas) {
      if (!modoArmaDe(t) || (b.soloArrojadizas && modoArmaDe(t) !== "arrojadiza")) continue;
      if (b.nivel !== undefined && t.proyectil && t.nivel > b.nivel) continue;
      const para = Math.min(b.valor, daño);
      b.valor -= para;
      daño -= para;
      efectos = [];
      if (!daño) break;
    }
    p.escudoArmas = p.escudoArmas.filter((b) => b.valor > 0);
  }
  // Suika No Jutsu: amortigua un golpe físico directo con Hidratación; los efectos entran igual.
  if (t && p.amortigua && daño > 0 && (modoArmaDe(t) || /taijutsu/.test(normal(t.naturaleza)))) {
    const h = p.recursos?.Hidratación;
    const para = Math.min(p.amortigua.valor, daño, h ? h.valor * p.amortigua.cada : 0);
    if (para > 0 && h) {
      h.valor -= Math.ceil(para / p.amortigua.cada);
      daño -= para;
      amortiguado = `${p.nombre} amortigua ${para} de daño con Hidratación (le quedan ${h.valor})`;
    }
    delete p.amortigua;
  }
  // Resistencia contra ninjutsu elemental: para ese daño antes que la Vida (Ivan, 14-12-2026).
  if (t && esElemental(t) && p.escudoElemental && daño > 0) {
    const para = Math.min(p.escudoElemental, daño);
    p.escudoElemental -= para;
    daño -= para;
  }
  // Henjinshiki: la manta para el golpe; si aguanta, no toca el cuerpo y no hay efectos.
  const m = t && daño > 0 ? mantaDe(p) : undefined;
  if (m) {
    const para = Math.min(m.valor, daño);
    m.valor -= para;
    daño -= para;
    if (daño === 0) efectos = [];
    manta = `${m.tecnica} para ${para} de daño${m.valor > 0 ? ` (le quedan ${m.valor} de Resistencia)` : " y se rompe"}${daño ? `; pasan ${daño}` : ": no llega al cuerpo"}`;
  }
  // Bendición (Miko Okage): una ofensiva de daño necesita superarla para aplicar sus efectos.
  const bendicion = Math.max(0, ...p.efectos.filter((e) => e.nombre === "Bendición").map((e) => e.valor));
  if (t && haceDaño && bendicion && daño <= bendicion) efectos = [];
  if (t) efectos = conResistencias(p, efectos, t);
  // Normas 14: el Escudo del Gigante para el daño antes que la Vida.
  if (p.escudo && daño > 0) {
    const para = Math.min(p.escudo, daño);
    p.escudo -= para;
    daño -= para;
  }
  perderVida(p, daño);
  const otroGolpe = !!t?.golpeados?.includes(p.nombre);
  if (t?.golpes && efectos.length && !otroGolpe) t.golpeados = [...(t.golpeados ?? []), p.nombre];
  for (const e of efectos) aplicarEfecto(p, e, otroGolpe);
  return {
    efectos,
    vidaReceptor: `${p.vida} / ${p.vidaMax}`,
    ...(estaInconsciente(p) ? { inconsciente: true } : {}),
    ...(yaA0 && daño > 0 ? { muerte: true } : {}),
    ...(manta || amortiguado ? { manta: [amortiguado, manta].filter(Boolean).join("; ") } : {}),
  };
}

/**
 * Manta defensiva (Henjinshiki, YANG201E; Ivan, 16-12-2026): una técnica con
 * Resistencia y Sangrado o Lesión «al atacante cuerpo a cuerpo». Sin mantenimiento, cubre el
 * cuerpo hasta que se rompe su Resistencia, la desactiva o acaba el combate; quien la golpea cuerpo a
 * cuerpo recibe ese efecto (contraataque, patrón 13), aunque no la atraviese.
 */
function ponerManta(p: Participante, t: TecnicaLanzada): string[] {
  const valor = resistenciaDe(t);
  if (valor <= 0 || !t.efectos.some((e) => / al atacante cuerpo a cuerpo$/i.test(e.tipo) && tipoNoDaño(e.tipo))) return [];
  p.efectos = [...p.efectos.filter((x) => x.nombre !== "Manta"), { nombre: "Manta", valor, nivel: null, turnos: null, origen: t.id, tecnica: t.nombre }];
  return [`${t.nombre}: manta con ${valor} de Resistencia hasta que se rompa, la desactive o acabe el combate`];
}
const mantaDe = (p: Participante) => p.efectos.find((e) => e.nombre === "Manta" && e.valor > 0);

/** La manta rota se va con su contraataque, después de devolver el último golpe. */
function quitarMantaRota(p: Participante | undefined): void {
  const rota = p?.efectos.find((e) => e.nombre === "Manta" && e.valor <= 0);
  if (p && rota) p.efectos = p.efectos.filter((e) => e !== rota && !(e.nombre === "Contraataque" && e.origen === rota.origen));
}

/**
 * Enfrenta la última técnica del atacante con la defensa del objetivo
 * (normas 13.1, 13.4, 13.7, 13.8). Para «choque», el objetivo tiene que haber
 * lanzado ya su técnica de choque (registrarTecnica). Cambia el combate.
 */
export function resolverAtaque(
  c: Combate,
  nombreAtacante: string,
  nombreObjetivo: string,
  defensa: Defensa,
  opciones: { tecnica?: string; respuesta?: string } = {},
): ResultadoAtaque | { motivo: string } {
  const a = buscarParticipante(c, nombreAtacante);
  const o = buscarParticipante(c, nombreObjetivo);
  if (!a || !o) return resolverUltima(c, nombreAtacante, nombreObjetivo, defensa);
  return conPendiente(c, a, o, opciones, () => resolverUltima(c, nombreAtacante, nombreObjetivo, defensa));
}

function resolverUltima(c: Combate, nombreAtacante: string, nombreObjetivo: string, defensa: Defensa): ResultadoAtaque | { motivo: string } {
  const atq = buscarParticipante(c, nombreAtacante);
  const obj = buscarParticipante(c, nombreObjetivo);
  const t = atq?.ultima;
  const dados = (obj && t?.golpesDados?.[obj.nombre]) ?? 0;
  if (obj && t?.golpes && dados >= t.golpes) {
    return { motivo: `${t.nombre}: ya se ha${t.golpes > 1 ? `n resuelto los ${t.golpes} golpes` : " resuelto su golpe"} contra ${obj.nombre}.` };
  }
  if (defensa === "reflejo") return reflejar(c, atq, obj, t ?? undefined, dados);
  const r = enfrentarAtaque(c, nombreAtacante, nombreObjetivo, defensa);
  if ("motivo" in r || !atq || !obj || !t) return r;
  // La sorpresa vale para un golpe.
  if (obj.sorpresa?.de === atq.nombre) delete obj.sorpresa;
  if (t.golpes) t.golpesDados = { ...t.golpesDados, [obj.nombre]: dados + 1 };
  const contra = r.receptor === obj.nombre ? contraatacar(atq, obj, t) : null;
  quitarMantaRota(atq);
  quitarMantaRota(obj);
  const muertos = enjambresMuertos(atq, t, obj, defensa, r);
  const res = muertos ? { ...r, resumen: `${r.resumen} ${muertos}` } : r;
  return contra ? { ...res, contraataque: contra } : res;
}

/**
 * Un ataque contra los enjambres Kamizuru de alguien (Ivan, 17-12-2026: mueren «si se usa
 * un ataque sobre ellos»): mueren los que alcanza (cuántos lo dice el narrador; uno si no).
 * No hace daño a su dueño.
 */
export function atacarEnjambres(c: Combate, nombreAtacante: string, nombreObjetivo: string, cuantos = 1): { resumen: string } | { motivo: string } {
  const atq = buscarParticipante(c, nombreAtacante);
  const obj = buscarParticipante(c, nombreObjetivo);
  if (!atq || !obj) return { motivo: `No está en el combate: ${!atq ? nombreAtacante : nombreObjetivo}.` };
  if (!atq.ultima) return { motivo: `${atq.nombre} no ha lanzado ninguna técnica con la que atacar: primero úsala.` };
  const vivos = obj.recursos?.Enjambres;
  if (!vivos || vivos.valor <= 0) return { motivo: `${obj.nombre} no tiene enjambres en el combate.` };
  const n = Math.min(Math.max(1, cuantos), vivos.valor);
  vivos.valor -= n;
  return { resumen: `${atq.ultima.nombre} acaba con ${n === 1 ? "1 enjambre" : `${n} enjambres`} de ${obj.nombre} (le quedan ${vivos.valor}/${vivos.max}).` };
}

/**
 * Enjambres Kamizuru (Ivan, 17-12-2026): mueren los que pierden un choque, ataquen
 * o defiendan; si empatan, impactan, los bloquean o los esquivan, vuelven con su dueño. Un ataque contra ellos: atacarEnjambres.
 */
function enjambresMuertos(atq: Participante, t: TecnicaLanzada, obj: Participante, defensa: Defensa, r: Pick<ResultadoAtaque, "receptor" | "empate">): string | null {
  if (defensa !== "choque" || r.empate) return null;
  const [pierde, suya] = r.receptor === obj.nombre ? [obj, obj.ultima] : [atq, t];
  const vivos = pierde.recursos?.Enjambres;
  if (!suya?.enjambres || !vivos) return null;
  const n = Math.min(suya.enjambres, vivos.valor);
  vivos.valor -= n;
  suya.enjambres = 0;
  return `Mueren ${n === 1 ? "1 enjambre" : `${n} enjambres`} de ${pierde.nombre} (le quedan ${vivos.valor}/${vivos.max}).`;
}

/**
 * Patrón 13: contraataques y daño al agresor (Ivan, 14-12-2026: «ve creando patrones»).
 * Quien recibe un golpe cuerpo a cuerpo (Taijutsu o Bukijutsu) que le llega devuelve
 * ese daño a quien le golpea: «Daño (Contraataque)» (de reacción, ese golpe),
 * «Daño al Contraatacar» (mientras la mantiene), «Daño al Atacante Cuerpo a Cuerpo»
 * (jutsu base de los Origami, todo el combate) y «Daño por Veneno al Agresor»
 * (Bōgyoshirei: Daño por Turno de veneno, una vez).
 */
const CONTRAATAQUES: { re: RegExp; usos?: number; turnos?: number; veneno?: boolean; siempre?: boolean }[] = [
  { re: /^de dano \(contraataque\)$/, usos: 1, turnos: 1 },
  { re: /^de dano al contraatacar$/ },
  { re: /^de dano al atacante cuerpo a cuerpo$/, siempre: true },
  { re: /^de dano por veneno al agresor$/, usos: 1, veneno: true },
  // Henjinshiki: Sangrado o Lesión a quien golpea la manta, mientras dure.
  { re: /^de (sangrado|lesion) al atacante cuerpo a cuerpo$/ },
];

/** Contraataques de su ficha (jutsu base de los Origami), para todo el combate. */
export function contraataquesDeFicha(bases: { id: string; nombre: string; efectos: EfectoCalculado[] }[]): EfectoActivo[] {
  return bases.flatMap((x) => x.efectos.flatMap((e) => (CONTRAATAQUES.find((k) => k.siempre && e.valor && k.re.test(normal(e.tipo).trim())) ? [contraataque(x, e, false)] : [])));
}

function contraataque(t: { id: string; nombre: string }, e: EfectoCalculado, mantiene: boolean, de?: string): EfectoActivo {
  const k = CONTRAATAQUES.find((x) => x.re.test(normal(e.tipo).trim()))!;
  return {
    nombre: "Contraataque",
    valor: e.valor!,
    nivel: null,
    turnos: mantiene || k.siempre ? null : k.turnos ?? null,
    origen: t.id,
    tecnica: t.nombre,
    contra: "cuerpo a cuerpo",
    ...(tipoNoDaño(e.tipo) ? { tipo: tipoNoDaño(e.tipo) } : {}),
    ...(mantiene && de ? { de } : {}),
    ...(k.usos && !mantiene ? { usos: k.usos } : {}),
    ...(k.veneno ? { veneno: true } : {}),
  };
}

/** Apunta los contraataques de una técnica recién lanzada. */
function prepararContraataques(p: Participante, t: TecnicaLanzada, mantiene: boolean): string[] {
  const notas: string[] = [];
  for (const e of t.efectos) {
    if (!e.valor || !CONTRAATAQUES.some((k) => k.re.test(normal(e.tipo).trim()))) continue;
    p.efectos = [...p.efectos.filter((x) => !(x.nombre === "Contraataque" && x.origen === t.id)), contraataque(t, e, mantiene, p.nombre)];
    notas.push(`${t.nombre}: quien le golpee cuerpo a cuerpo recibe ${e.valor} de ${/veneno/i.test(e.tipo) ? "Daño por Turno (veneno)" : tipoNoDaño(e.tipo)?.slice(3) ?? "Daño"}`);
  }
  return notas;
}

function contraatacar(atq: Participante, obj: Participante, t: TecnicaLanzada): string | null {
  if (!/taijutsu|bukijutsu/.test(normal(t.naturaleza))) return null;
  const partes: string[] = [];
  for (const e of obj.efectos) {
    if (e.nombre !== "Contraataque" || e.usos === 0) continue;
    if (e.veneno) recibir(atq, 0, [{ nombre: "Daño por Turno", valor: e.valor, nivel: null, turnos: 3, origen: e.origen, veneno: true }]);
    else if (e.tipo) recibir(atq, 0, efectosAlCuerpo([{ valor: e.valor, tipo: e.tipo }], e.origen));
    else recibir(atq, e.valor, []);
    if (e.usos !== undefined) e.usos -= 1;
    partes.push(`${e.tecnica}: ${e.valor} de ${e.veneno ? "Daño por Turno (veneno)" : e.tipo?.slice(3) ?? "Daño"} a ${atq.nombre}`);
  }
  if (!partes.length) return null;
  obj.efectos = obj.efectos.filter((x) => x.usos !== 0);
  return `${partes.join("; ")} (${atq.vida} / ${atq.vidaMax} PV)`;
}

function enfrentarAtaque(c: Combate, nombreAtacante: string, nombreObjetivo: string, defensa: Defensa): ResultadoAtaque | { motivo: string } {
  const atq = buscarParticipante(c, nombreAtacante);
  const obj = buscarParticipante(c, nombreObjetivo);
  if (!atq) return { motivo: `«${nombreAtacante}» no está en el combate.` };
  if (!obj) return { motivo: `«${nombreObjetivo}» no está en el combate.` };
  const t = atq.ultima;
  if (!t) return { motivo: `${atq.nombre} no ha lanzado ninguna técnica: primero usar_tecnica o tecnica_npc.` };
  // Patrón 10: daño extra contra quien ya sangra o tiene una Lesión.
  const herido = obj.efectos.some((e) => /^(sangrado|lesion)/.test(normal(e.nombre)));
  // Ryōshi No Rakuin: la marca suma a lo que recibe de otras técnicas.
  const marcado = obj.efectos.filter((e) => e.nombre === "Marca" && e.origen !== t.id).reduce((s, e) => s + e.valor, 0);
  const bruto = dañoDe(t) + (herido ? dañoSi(t, "heridos") : 0) + (dañoDe(t) > 0 ? marcado : 0);
  // Normas 14: el daño de un Diminuto se calcula al 50 %.
  const daño = atq.tamano === "diminuto" ? Math.floor(bruto / 2) : bruto;
  const efectos = efectosAlCuerpo(t.efectos, t.id, atq.mantenidas.some((m) => m.id === t.id) ? atq.nombre : undefined);
  if (atq.marca) {
    // La marca va con esta técnica: solo queda si llega al cuerpo, y se gasta igual si falla.
    efectos.push({ nombre: "Marca", valor: atq.marca.valor, nivel: null, turnos: 3, origen: t.id });
    delete atq.marca;
  }

  if (defensa === "fuera_de_alcance") {
    return { resumen: `${t.nombre} no alcanza a ${obj.nombre}.`, daño: 0, receptor: null, efectos: [] };
  }

  if (defensa === "esquiva") {
    if (!obj.esquiva) return { motivo: `${obj.nombre} no tiene la Esquiva activa: primero tiene que usarla (DEFE001R).` };
    const inm = motivoInmovilizado(obj);
    if (inm) return { motivo: inm };
    if (obj.tamano === "gigante" && atq.tamano !== "gigante") return { motivo: `${obj.nombre} es Gigante: no puede esquivar ofensivas de quien no lo es (normas 14).` };
    // Yokushi Gainen (UCHI302E): sus jutsus ofensivos cuentan más nivel contra la Esquiva, sin pasar de 5.
    const masNivel = dañoDe(t) > 0 ? reglasDe(atq).reduce((s, r) => s + (r.regla.nivelContraEsquiva ?? 0), 0) : 0;
    const nivelT = Math.min(5, t.nivel + masNivel);
    if (nivelT > obj.esquiva.nivel) {
      return { motivo: `La Esquiva de ${obj.nombre} es de nivel ${obj.esquiva.nivel} y ${t.nombre} es de nivel ${nivelT}${masNivel ? " (Yokushi Gainen)" : ""}: no puede esquivarla (normas 13.4).` };
    }
    // DEFE001R: cuesta el nivel actual de la Esquiva; un jutsu de nivel 0 cuesta 1. Normas 13.8: +1 con ventaja.
    const coste = (t.nivel === 0 ? 1 : obj.esquiva.nivel) + (tieneVentajaVelocidad(t) ? 1 : 0);
    // Ataque sigiloso que pasó inadvertido (Ivan, 18-12-2026): resta la diferencia de las tiradas
    // de Sigilo al potencial de Esquiva disponible contra ese golpe. Sustituye a la resta por Reducción de Visión.
    const sorpresa = obj.sorpresa?.de === atq.nombre ? obj.sorpresa.valor : 0;
    if (obj.esquiva.potencial - sorpresa < coste) {
      return { motivo: `A ${obj.nombre} le quedan ${obj.esquiva.potencial} puntos de potencial de Esquiva${sorpresa ? `, ${sorpresa} menos porque no lo ve venir (Sigilo),` : ""} y hacen falta ${coste}: no puede esquivar.` };
    }
    obj.esquiva.potencial -= coste;
    return {
      resumen: `${obj.nombre} esquiva ${t.nombre} (gasta ${coste} de potencial; le quedan ${obj.esquiva.potencial}).`,
      daño: 0,
      receptor: null,
      efectos: [],
    };
  }

  if (defensa === "bloqueo") {
    if (!obj.bloqueo) return { motivo: `${obj.nombre} no tiene el Bloqueo activo: primero tiene que usarlo (DEFE002R).` };
    if (obj.tamano === "diminuto" && atq.tamano !== "diminuto") return { motivo: `${obj.nombre} es Diminuto: no puede bloquear el daño de quien no lo es (normas 14).` };
    const aguanta = obj.bloqueo.resistencia;
    // Patrón 9: el daño «a escudos / a defensas / contra barreras» cuenta contra el Bloqueo.
    const contraDefensa = daño + dañoSi(t, "defensa");
    obj.bloqueo.resistencia = Math.max(0, aguanta - contraDefensa);
    const excedente = Math.max(0, contraDefensa - aguanta);
    // DEFE002R: el excedente pasa al usuario; los efectos, si el ataque toca su cuerpo.
    const alCuerpo = excedente > 0 ? efectos : [];
    const golpe = {
      resumen:
        excedente > 0
          ? `${obj.nombre} bloquea ${t.nombre}, pero el Bloqueo se rompe y le llegan ${excedente} de daño.`
          : `${obj.nombre} bloquea ${t.nombre} entero (al Bloqueo le quedan ${obj.bloqueo.resistencia} de resistencia).`,
      daño: excedente,
      receptor: obj.nombre,
      ...recibir(obj, excedente, alCuerpo, t),
    };
    const contactoB = excedente > 0 ? alContacto(atq, obj, t) : null;
    return contactoB ? { ...golpe, resumen: `${golpe.resumen} ${contactoB}` } : golpe;
  }

  // Ponerse la manta (Henjinshiki) como reacción no es un choque: el golpe da en ella (recibir).
  const suyaChoque = obj.reaccion ?? obj.ultima;
  if (defensa === "choque" && suyaChoque && mantaDe(obj)?.origen === suyaChoque.id) defensa = "ninguna";

  if (defensa === "choque") {
    const suya = suyaChoque;
    if (!suya || suya === t) return { motivo: `${obj.nombre} no ha lanzado ninguna técnica con la que chocar: primero úsala.` };
    const defensiva = dañoDe(suya) === 0 && resistenciaDe(suya) > 0;
    // Patrón 8: el daño que solo cuenta al chocar.
    let a = daño + dañoSi(t, "choque");
    let d = defensiva ? resistenciaDe(suya) : (obj.tamano === "diminuto" ? Math.floor(dañoDe(suya) / 2) : dañoDe(suya)) + dañoSi(suya, "choque");
    // Normas 12: ventaja elemental en un choque directo, [MCCKx10] de quien la tiene.
    if (tieneVentajaElemental(elementoLanzada(t), elementoLanzada(suya))) a += bonoVentajaElemental(atributosEnCombate(atq));
    if (tieneVentajaElemental(elementoLanzada(suya), elementoLanzada(t))) d += bonoVentajaElemental(atributosEnCombate(obj));
    // Taimetsu Bunseki (UCHI303E): el jutsu que choca contra uno suyo pierde daño.
    const reduce = (p: Participante) => reglasDe(p).reduce((s, r) => s + (r.regla.choque?.reduceRival ? formulaDe(p, r.regla.choque.reduceRival) : 0), 0);
    if (!defensiva) a = Math.max(0, a - reduce(obj));
    d = Math.max(0, d - reduce(atq));
    // Utsushi No Kage (DEFE303E): quien gana el choque arrastra los efectos del jutsu vencido.
    const arrastra = (p: Participante) => reglasDe(p).some((r) => r.regla.choque?.arrastraEfectos);
    if (a === d) {
      return { resumen: `${t.nombre} y ${suya.nombre} chocan con la misma fuerza (${a}) y se anulan.`, daño: 0, receptor: null, efectos: [], empate: true };
    }
    if (a > d) {
      const zanka = reglasDe(atq).find((r) => r.regla.choque?.dañoCompletoCon && tieneEfecto(t.efectos, r.regla.choque.dañoCompletoCon));
      const resto = zanka ? a : a - d;
      const conArrastre = arrastra(atq) ? [...efectos, ...efectosAlCuerpo(suya.efectos, suya.id)] : efectos;
      return {
        resumen: `${t.nombre} (${a}) gana el choque a ${suya.nombre} (${d}) y sigue con ${resto} de daño${zanka ? " (Zanka: todo su daño)" : ""} contra ${obj.nombre}${conArrastre !== efectos ? `, con los efectos de ${suya.nombre} (Utsushi No Kage)` : ""}.`,
        daño: resto,
        receptor: obj.nombre,
        ...recibir(obj, resto, conArrastre, t),
      };
    }
    const resto = d - a;
    if (defensiva) {
      return { resumen: `${suya.nombre} (${d}) aguanta ${t.nombre} (${a}).`, daño: 0, receptor: null, efectos: [] };
    }
    const suyos = [...efectosAlCuerpo(suya.efectos, suya.id), ...(arrastra(obj) ? efectos : [])];
    return {
      resumen: `${suya.nombre} (${d}) gana el choque a ${t.nombre} (${a}) y sigue con ${resto} de daño contra ${atq.nombre}${arrastra(obj) ? `, con los efectos de ${t.nombre} (Utsushi No Kage)` : ""}.`,
      daño: resto,
      receptor: atq.nombre,
      ...recibir(atq, resto, suyos, suya),
    };
  }

  // Sin defensa: normas 13.1, impacta siempre.
  const empuje = empujeDe(t.efectos);
  const res = {
    resumen: `${t.nombre} impacta a ${obj.nombre}${daño ? ` con ${daño} de daño` : ""}${empuje ? ` y lo empuja ${empuje} metros` : ""}.`,
    daño,
    receptor: obj.nombre,
    ...recibir(obj, daño, efectos, t),
  };
  const contacto = alContacto(atq, obj, t);
  const llamas = dejarEnLlamas(c, atq, t, obj);
  const extra = [contacto, llamas].filter(Boolean).join(" ");
  return extra ? { ...res, resumen: `${res.resumen} ${extra}` } : res;
}

/**
 * Kiba No Hifu (HOSH103E) y parecidas: quien golpea cuerpo a cuerpo (Taijutsu)
 * a alguien con esa especialidad recibe su efecto. Devuelve la frase o null.
 */
function alContacto(atq: Participante, obj: Participante, t: TecnicaLanzada): string | null {
  if (normal(t.naturaleza) !== "taijutsu") return null;
  const atrObj = atributosEnCombate(obj);
  const efectos = reglasDe(obj).flatMap((r) => (r.regla.alContacto ? efectosDe(r.regla.alContacto, atrObj, 0) : []));
  if (!efectos.length) return null;
  const alCuerpo = efectosAlCuerpo(efectos, "contacto");
  recibir(atq, 0, alCuerpo);
  return `Al tocar a ${obj.nombre}, ${atq.nombre} recibe ${efectos.map((e) => `${e.valor} ${e.tipo}`).join(", ")}.`;
}

/** Enryūka (KATO202E): una técnica que quema deja la zona en llamas unos turnos. */
function dejarEnLlamas(c: Combate, atq: Participante, t: TecnicaLanzada, obj?: Participante): string | null {
  const r = reglasDe(atq).find((x) => x.regla.zonaEnLlamas);
  if (!r) return null;
  const quemadura = t.efectos.filter((e) => e.valor !== null && /\bquemadura\b/.test(normal(e.tipo))).reduce((s, e) => s + e.valor!, 0);
  if (!quemadura) return null;
  const turnos = Math.max(1, formulaDe(atq, r.regla.zonaEnLlamas!));
  // Quién queda dentro lo guarda el motor: a quien alcanza; sale con huir_o_respirar «sale_de_llamas» (Ivan, 18-12-2026).
  const previa = (c.zonas ?? []).find((z) => z.de === atq.nombre && z.tecnica === t.nombre);
  const dentro = [...new Set([...(previa?.dentro ?? []), ...(obj ? [obj.nombre] : [])])];
  c.zonas = (c.zonas ?? []).filter((z) => z !== previa).concat({ de: atq.nombre, tecnica: t.nombre, quemadura, turnos, dentro });
  return `Las llamas de ${t.nombre} se quedan ${turnos} turno${turnos > 1 ? "s" : ""} (Enryūka): quien sigue dentro al cerrar el turno recibe la Quemadura; quien sale, huir_o_respirar «sale_de_llamas».`;
}

/** Curación de una técnica (normas 14: PV recuperados), sin pasar del máximo. */
export function curar(p: Participante, cantidad: number): number {
  const antes = p.vida;
  p.vida = Math.min(p.vidaMax, p.vida + Math.max(0, cantidad));
  return p.vida - antes;
}

// ---------------------------------------------------------------------------
// Comparativas (normas 13.8) y Sigilo (13.6)
// ---------------------------------------------------------------------------

export type TipoResistencia = "control_fisico" | "control_mental" | "ilusion";
const ATRIBUTO_RESISTE: Record<TipoResistencia, keyof Atributos> = { control_fisico: "FUE", control_mental: "DES", ilusion: "CCK" };

/**
 * Normas 13.8: resistencia por defecto contra la Inteligencia de quien lanza:
 * control físico con Fuerza, control mental con Destreza, ilusión con Control de
 * Chakra. Al liberarse, +10 acumulativo por turno atrapado.
 */
/**
 * Comparativa que trae la técnica: «[FUEx1] de Comparativa en Control Físico»
 * (Agarre), «[DESx1] para Comparativa de Control Físico» (Hakke) y «[DESx1] de
 * Destreza para Comparativa» (Kyōdai Enketsu, Kotaro). 0 si no trae.
 */
const comparativaPropia = (t: TecnicaLanzada | null, tipo: TipoResistencia): number =>
  valorDe(t?.efectos ?? [], /^de (destreza|inteligencia) para comparativa$/) +
  (tipo === "control_fisico" ? valorDe(t?.efectos ?? [], /^(de comparativa en|para comparativa de) control fisico\.?$/) : 0);

/**
 * Ugoki (RESI102E): «[MFUEx2] de Umbral - [MFUEx2] de Velocidad Perdida». Mientras lo mantiene,
 * si un control físico le gana por no más que su Umbral (Inteligencia del enemigo menos
 * su Fuerza, con lo que sume cada uno), el control no es total: se mueve con torpeza
 * (pierde esa Velocidad mientras dure) y no puede defenderse, atacar ni usar técnicas o
 * respuestas, salvo Taijutsu cuerpo a cuerpo (decisión mía: la Velocidad baja solo así).
 */
const UMBRAL = /^de umbral$/;
export function umbralUgoki(p: Participante): { umbral: number; velocidad: number } {
  const m = p.mantenidas.find((x) => valorDe(x.efectos ?? [], UMBRAL) > 0);
  return m ? { umbral: valorDe(m.efectos!, UMBRAL), velocidad: valorDe(m.efectos!, /^de velocidad( perdida)?$/) } : { umbral: 0, velocidad: 0 };
}
/** Se mueve con torpeza bajo el control (Ugoki): resta su Velocidad hasta liberarse o dejar de mantenerlo. */
function ponerTorpeza(p: Participante): void {
  const { velocidad } = umbralUgoki(p);
  if (p.efectos.some((e) => e.nombre === "Ugoki")) return;
  const aumento = { velocidad: -velocidad };
  moverAumento(p, aumento, 1);
  p.efectos.push({ nombre: "Ugoki", valor: velocidad, nivel: null, turnos: null, tecnica: "Ugoki", aumento });
}
function quitarTorpeza(p: Participante): void {
  const e = p.efectos.find((x) => x.nombre === "Ugoki");
  if (!e) return;
  quitarEfecto(p, e);
  p.efectos = p.efectos.filter((x) => x !== e);
}

/** Al liberarse: «Ventaja al Liberarse» (Kidō) y lo que sube por turno atrapado (Tekkō, Tōsō, Gōryū). */
function alLiberarse(p: Participante, k: keyof Atributos): number {
  const porTurno = new RegExp("^de " + normal(NOMBRE_ATR[k]) + " por turno$");
  return p.mantenidas.reduce((s, m) => s + valorDe(m.efectos ?? [], /^de ventaja al liberarse$/) + p.atrapado * valorDe(m.efectos ?? [], porTurno), 0);
}

/** Resistencia Física, Mental o Ilusoria (RESI001R-003R): sus mejoras suman a esta comparativa y se gastan. */
function mejorasDeResistencia(p: Participante, k: keyof Atributos): number {
  const t = p.ultima;
  if (!t || RESISTE_CON[t.id] !== k) return 0;
  p.ultima = null;
  return valorDe(t.efectos, new RegExp("^de " + normal(NOMBRE_ATR[k]) + "$"));
}
const RESISTE_CON: Record<string, keyof Atributos> = { RESI001R: "FUE", RESI002R: "DES", RESI003R: "CCK" };

export function resistir(
  atacante: Participante,
  defensor: Participante,
  tipo: TipoResistencia,
  liberandose = false,
  /** Si la técnica indica otra comparativa (Maki: Fuerza contra Control de Chakra), sus atributos. */
  con: { atacante?: keyof Atributos; defensor?: keyof Atributos } = {},
) {
  // Normas 14: al liberarse de una Inmovilización [X], X se suma a quien lo retiene.
  // Clan Nara (decisión de Ivan, 13-12-2026): sus controles van contra el Control de Chakra.
  // Abrazo de Hebi Hime: Fuerza del atrapado contra el Control de Chakra de ella (+10 por turno).
  const ab = liberandose ? abrazoDe(defensor) : undefined;
  if (ab && ab.tecnica === atacante.nombre) con = { atacante: "CCK", defensor: "FUE", ...con };
  const porDefecto: keyof Atributos = atacante.ultima?.id.startsWith("NARA") ? "CCK" : "INT";
  // Patrón 18 (Ivan, 16-12-2026): si la técnica dice con qué se compara, vale eso con sus mejoras.
  const suya = ab?.tecnica === atacante.nombre ? 0 : comparativaPropia(atacante.ultima, tipo);
  const valorAtq = (suya || atributosEnCombate(atacante)[con.atacante ?? porDefecto]) + valorDe(atacante.ultima?.efectos ?? [], /^de comparativa$/) + (liberandose ? inmovilizacion(defensor) : 0);
  const k = con.defensor ?? ATRIBUTO_RESISTE[tipo];
  const valorDef = atributosEnCombate(defensor)[k] + (liberandose ? 10 * defensor.atrapado + alLiberarse(defensor, k) : 0) + mejorasDeResistencia(defensor, k);
  const gana = ganaComparativa(valorAtq, valorDef);
  const u = umbralUgoki(defensor);
  const torpe = tipo === "control_fisico" && gana === "atacante" && u.umbral > 0 && valorAtq - valorDef <= u.umbral;
  if (torpe) ponerTorpeza(defensor);
  else if (gana === "atacante") quitarTorpeza(defensor);
  return {
    atacante: valorAtq,
    defensor: valorDef,
    gana,
    ...(suya ? { conSuTecnica: true } : {}),
    ...(torpe
      ? { ugoki: `Ugoki: el control no es total (diferencia ${valorAtq - valorDef}, umbral ${u.umbral}). ${defensor.nombre} se mueve con torpeza (−${u.velocidad} de Velocidad) y no puede defenderse, atacar ni usar técnicas o respuestas, salvo Taijutsu cuerpo a cuerpo.` }
      : {}),
  };
}

/**
 * Normas 13.6 (decisión del usuario, 12-12-2026: Sigilo contra Sigilo): el que se
 * oculta tira 1d20 + su Sigilo (menos las reducciones del rival) y el que busca
 * 1d20 + su Sigilo. Si el que busca iguala o supera, detecta. Un 20 natural del
 * que busca siempre detecta.
 */
/** Ataque sigiloso inadvertido: el que no lo vio venir tiene esa diferencia menos de Esquiva contra el siguiente golpe del oculto. */
/**
 * Reflejos (Ivan, 18-12-2026: «que refleje solo el tipo de ataque que pueda»).
 * Go-Banme (IWATAI) lanzado como reacción, sin variante: desde nivel 3 refleja un
 * Taijutsu de nivel igual o menor que el suyo; desde nivel 4, también armas arrojadas
 * (y técnicas Arrojadizas) con el doble de daño. El golpe no le toca y le llega entero
 * al atacante, con sus efectos.
 */
export function motivoReflejo(obj: Participante, t: TecnicaLanzada): string | null {
  const g = obj.ultima;
  if (!g || g.id !== "IWATAI" || g.nivel < 3 || /\(/.test(g.nombre)) return `${obj.nombre} no tiene el Go-Banme de nivel 3 o más lanzado como reacción (sin variante): no puede reflejar.`;
  if (modoArmaDe(t) === "arrojadiza") return g.nivel >= 4 ? null : `El Go-Banme de nivel ${g.nivel} no refleja armas arrojadas (desde nivel 4).`;
  if (!/taijutsu/.test(normal(t.naturaleza)) || modoArmaDe(t)) return `El Go-Banme solo refleja Taijutsu${g.nivel >= 4 ? " y armas arrojadas" : ""}; ${t.nombre} no lo es.`;
  if (t.nivel > g.nivel) return `${t.nombre} es de nivel ${t.nivel} y el Go-Banme de ${obj.nombre}, de nivel ${g.nivel}: solo refleja Taijutsu de nivel igual o menor.`;
  return null;
}
function reflejar(c: Combate, atq: Participante | undefined, obj: Participante | undefined, t: TecnicaLanzada | undefined, dados: number): ResultadoAtaque | { motivo: string } {
  if (!atq || !obj || !t) return { motivo: "Falta el atacante, el objetivo o la técnica." };
  const mal = motivoReflejo(obj, t);
  if (mal) return { motivo: mal };
  const doble = modoArmaDe(t) === "arrojadiza";
  atq.ultima = doble ? { ...t, efectos: t.efectos.map((e) => (e.valor !== null && /^de dano$/.test(normal(e.tipo)) ? { ...e, valor: e.valor * 2 } : e)) } : t;
  const r = enfrentarAtaque(c, atq.nombre, atq.nombre, "ninguna");
  atq.ultima = t;
  if ("motivo" in r) return r;
  if (t.golpes) t.golpesDados = { ...t.golpesDados, [obj.nombre]: dados + 1 };
  return { ...r, resumen: `${obj.nombre} refleja ${t.nombre} con el Go-Banme${doble ? " (el doble de daño)" : ""}: ${r.resumen}` };
}

/**
 * Gyakuten No Kagami (UCHI103E): si el Uchiha con el Sharingan activo se libra de un
 * Genjutsu, puede devolverlo a quien lo lanzó, hasta [MINTx1] de nivel, pagando su
 * coste completo. El lanzador resiste entonces su propia ilusión.
 */
export function reflejarGenjutsu(atacante: Participante, uchiha: Participante): { motivo: string } | { pagado: number; resistencia: ReturnType<typeof resistir> } {
  const t = atacante.ultima;
  if (!t) return { motivo: `${atacante.nombre} no ha lanzado ninguna técnica.` };
  if (!(uchiha.especialidades ?? []).includes("UCHI103E")) return { motivo: `${uchiha.nombre} no tiene Gyakuten No Kagami (UCHI103E).` };
  if (!uchiha.mantenidas.some((m) => m.id === "UCHI101B" || m.id === "UCHI102B")) return { motivo: `${uchiha.nombre} necesita el Sharingan activo para reflejar el Genjutsu.` };
  const max = formulaDe(uchiha, "MINTx1");
  if (t.nivel > max) return { motivo: `${t.nombre} es de nivel ${t.nivel}: ${uchiha.nombre} refleja ilusiones hasta nivel ${max}.` };
  const coste = t.coste ?? 0;
  pagarChakra(uchiha, coste);
  const propia = uchiha.ultima;
  uchiha.ultima = { ...t, efectos: [...t.efectos] };
  const resistencia = resistir(uchiha, atacante, "ilusion");
  if (resistencia.gana === "atacante") atacante.atrapado += 1;
  else uchiha.ultima = propia;
  return { pagado: coste, resistencia };
}

export function marcarSorpresa(c: Combate, oculto: string, buscador: string, margen: number): void {
  const o = buscarParticipante(c, oculto);
  const b = buscarParticipante(c, buscador);
  if (o && b && margen > 0) b.sorpresa = { de: o.nombre, valor: margen };
}

export function tiradaSigilo(sigilo: number, reduccion = 0, rng?: Aleatorio, sigiloBusca = 0) {
  const dadoOculto = tirarDado(20, rng);
  const dadoBusca = tirarDado(20, rng);
  const efectivo = sigilo - Math.max(0, reduccion);
  const oculto = dadoOculto + efectivo;
  const busca = dadoBusca + sigiloBusca;
  const detectada = dadoBusca === 20 || busca >= oculto;
  return { dadoOculto, dadoBusca, sigilo: efectivo, sigiloBusca, oculto, busca, detectada };
}

// ---------------------------------------------------------------------------
// Regenerar Chakra por Tenketsu (normas 14)
// ---------------------------------------------------------------------------

/**
 * «Chakra Regenerado» de una lista de efectos: lo que suma a la regeneración
 * por Tenketsu y, aparte, lo que se recupera solo al final de cada turno
 * («… Regenerados por Turno»).
 */
export function chakraRegenerado(efectos: EfectoCalculado[]): { alRegenerar: number; porTurno: number } {
  let alRegenerar = 0;
  let porTurno = 0;
  for (const e of efectos) {
    if (e.valor === null) continue;
    const t = normal(e.tipo).replace(/^de\s+/, "");
    if (!/^(salud y )?chakra regenerad/.test(t)) continue;
    if (/por turno/.test(t)) porTurno += e.valor;
    else alRegenerar += e.valor;
  }
  return { alRegenerar, porTurno };
}

export interface ResultadoRegenerar {
  /** 4 × Tenketsu actual (con el Bloqueo de tenketsu ya restado). */
  base: number;
  /** Lo que suman las técnicas: mantenidas, pasivas o el extra que se pasa. */
  tecnicas: number;
  /** Lo que de verdad recupera, sin pasar del máximo. */
  ganado: number;
  chakra: string;
}

/**
 * Normas 14: regenera 4 × Tenketsu de Chakra, una vez por turno, en un segundo
 * en el que no gasta Chakra ni puede defenderse. Cuenta el Tenketsu actual, así
 * que el efecto Bloqueo la reduce. Suman las técnicas mantenidas con «Chakra
 * Regenerado» y el extra (pasivas, técnicas que el motor no lleva); «doble»,
 * cuando una técnica dice que ese turno regenera el doble.
 */
export function regenerarChakra(p: Participante, opciones: { extra?: number; doble?: boolean } = {}): ResultadoRegenerar {
  if (estaInconsciente(p)) throw new RangeError(`${p.nombre} está inconsciente y no puede regenerar Chakra (normas 13.2).`);
  if (p.regenerado) throw new RangeError(`${p.nombre} ya ha regenerado Chakra este turno (normas 14: una vez por turno).`);
  const base = 4 * p.cuerpoActual.tenketsu * (opciones.doble ? 2 : 1);
  const deMantenidas = p.mantenidas.reduce((s, m) => s + chakraRegenerado(m.efectos ?? []).alRegenerar, 0);
  const tecnicas = deMantenidas + Math.max(0, Math.floor(opciones.extra ?? 0));
  const ganado = Math.max(0, Math.min(base + tecnicas, p.chakraMax - p.chakra));
  p.chakra += ganado;
  p.regenerado = true;
  // Mizu Junkan (HOZU101B): hidratarse comparte ciclo con la regeneración de Chakra: +[MCCKx1] de Hidratación.
  if (p.recursos?.Hidratación) recuperarRecurso(p, "Hidratación", calcularFormula("MCCKx1", atributosEnCombate(p)) ?? 0);
  return { base, tecnicas, ganado, chakra: `${p.chakra} / ${p.chakraMax}` };
}

// ---------------------------------------------------------------------------
// Final del turno y del combate
// ---------------------------------------------------------------------------

/**
 * Final del turno (normas 13.1 y 14): permite volver a regenerar Chakra, suma
 * el Chakra que las mantenidas regeneran por turno, baja los cooldowns (al acabar el de la
 * Esquiva o el Bloqueo se recupera su potencial o su resistencia), cobra las
 * mantenidas (si no llega, se desactivan), cobra el Daño por Turno, aplica Sangrado medio y crítico,
 * Confusión que se recupera y efectos con duración.
 */
export function finDeTurno(c: Combate, enLlamas?: string[]): string[] {
  const avisos: string[] = [];
  // Enryūka: quien sigue dentro de una zona en llamas recibe solo la Quemadura (Lesión por Quemadura).
  // Sin lista, los que el motor tiene dentro de cada zona.
  if (c.zonas?.length) {
    const porZona = enLlamas ? [{ z: c.zonas[c.zonas.length - 1]!, dentro: enLlamas }] : c.zonas.map((z) => ({ z, dentro: z.dentro ?? [] }));
    for (const { z, dentro } of porZona)
      for (const nombre of dentro) {
        const p = buscarParticipante(c, nombre);
        if (!p || p.escapado) continue;
        recibir(p, 0, efectosAlCuerpo([{ valor: z.quemadura, tipo: "de Lesión por Quemadura" }], "zona en llamas"));
        avisos.push(`${p.nombre} sigue en las llamas de ${z.tecnica}: ${z.quemadura} de Lesión por Quemadura.`);
      }
    c.zonas = c.zonas.map((z) => ({ ...z, turnos: z.turnos - 1 })).filter((z) => z.turnos > 0);
  }
  if (c.campo?.length) {
    for (const b of c.campo) if (b.turnos !== null) b.turnos -= 1;
    c.campo = c.campo.filter((b) => b.turnos === null || b.turnos > 0);
  }
  // Abrazo de Hebi Hime: se suelta si ella ya no está o cae; si no, cuenta hasta la asfixia.
  for (const p of c.participantes) {
    const ab = abrazoDe(p);
    if (!ab) continue;
    const quien = buscarParticipante(c, ab.tecnica ?? "");
    if (!quien || estaInconsciente(quien)) {
      p.efectos = p.efectos.filter((e) => e !== ab);
      p.atrapado = 0;
      continue;
    }
    ab.valor -= 1;
    if (ab.valor <= 0) {
      p.efectos = p.efectos.filter((e) => e !== ab);
      p.efectos.push({ nombre: "Asfixia", valor: 1, nivel: null, turnos: null, origen: ab.origen, tecnica: ab.tecnica });
      p.atrapado = 0;
      avisos.push(`${p.nombre} no se ha liberado del Abrazo de ${ab.tecnica} en 2 turnos: cae inconsciente por asfixia.`);
    } else avisos.push(`${p.nombre} sigue atrapado en el Abrazo de ${ab.tecnica}: ${ab.valor} turno para liberarse antes de asfixiarse.`);
  }
  for (const p of c.participantes) {
    p.regenerado = false;
    p.reaccion = null;
    delete p.escudoArmas; // las barreras contra armas duran 1 turno
    delete p.amortigua; // Suika No Jutsu: solo el turno en que reacciona
    p.acciones = 0;
    p.hides = 0;
    avisos.push(...finDeTurnoSenjutsu(p));
    avisos.push(...recursosAlFinal(p));
    if (p.tamano === "gigante") {
      const g = atributosEnCombate(p);
      p.escudo = g.FUE + g.CCK; // normas 14: el Escudo se regenera cada turno
    }
    // Técnicas mantenidas con «Chakra Regenerado por Turno»: se recupera solo.
    const solo = p.mantenidas.reduce((s, m) => s + chakraRegenerado(m.efectos ?? []).porTurno, 0);
    if (solo > 0 && !estaInconsciente(p)) p.chakra = Math.min(p.chakraMax, p.chakra + solo);
    for (const [id, n] of Object.entries(p.cooldowns)) {
      if (n <= 1) {
        delete p.cooldowns[id];
        if (id === ID_ESQUIVA) p.esquiva = null;
        if (id === ID_BLOQUEO) p.bloqueo = null;
      } else p.cooldowns[id] = n - 1;
    }
    for (const m of [...p.mantenidas]) {
      if (chakraDisponible(p) >= m.porTurno) pagarChakra(p, m.porTurno);
      else {
        desactivarMantenida(p, m.id);
        avisos.push(`${p.nombre} no puede pagar ${m.nombre} (${m.porTurno} de Chakra): se desactiva.`);
      }
    }
    for (const e of p.efectos) {
      if (e.nombre === "Daño por Turno") {
        // Normas 14 y 13.2: resta Vida al final del turno; si ya estaba a 0 PV, muere.
        if (p.vida <= 0) avisos.push(`${p.nombre} estaba a 0 PV y recibe ${e.valor} de Daño por Turno: muere (normas 13.2${p.esPJ ? "; muerte_del_pj" : ""}).`);
        perderVida(p, e.valor);
        avisos.push(`${p.nombre} recibe ${e.valor} de Daño por Turno (${p.vida} / ${p.vidaMax} PV).`);
      }
      if (e.nombre === "Sangrado" && e.nivel === "medio") sangrar(p, 1);
      if (e.nombre === "Sangrado" && e.nivel === "crítico") {
        e.acumulado = (e.acumulado ?? 0) + 1; // −1 por turno acumulativo (+1 cada turno)
        sangrar(p, e.acumulado);
      }
      if (e.nombre === "Confusión" && p.cuerpoActual.sigilo < p.cuerpo.sigilo) p.cuerpoActual.sigilo += 1;
      if (e.nombre === "Chakra drenado" && e.porTurno) {
        p.chakra = Math.max(0, p.chakra - e.valor);
        avisos.push(`${p.nombre} pierde ${e.valor} de Chakra drenado (${p.chakra} / ${p.chakraMax}).`);
      }
      if (e.turnos !== null) e.turnos -= 1;
    }
    // Infección (decisión de Ivan, 13-12-2026): resta tantos PV como puntos al final del turno y sube 1.
    const inf = p.efectos.find((x) => x.nombre === "Infección");
    if (inf && inf.valor > 0) {
      if (p.vida <= 0) avisos.push(`${p.nombre} estaba a 0 PV y la Infección le sigue dañando: muere (normas 13.2${p.esPJ ? "; muerte_del_pj" : ""}).`);
      perderVida(p, inf.valor);
      avisos.push(`${p.nombre} pierde ${inf.valor} PV por la Infección (${p.vida} / ${p.vidaMax} PV).`);
      inf.valor += 1;
    }
    // Respiración (13.1; decisión de Ivan, 13-12-2026): aguanta 3 turnos; desde el 4.º pierde el 10 % de su Vida máxima por turno.
    if (p.sinAire !== undefined && p.sinAire !== null) {
      p.sinAire += 1;
      if (p.sinAire > 3) {
        const pierde = Math.max(1, Math.floor(p.vidaMax / 10));
        if (p.vida <= 0) avisos.push(`${p.nombre} estaba a 0 PV y sigue sin aire: muere (normas 13.2${p.esPJ ? "; muerte_del_pj" : ""}).`);
        perderVida(p, pierde);
        avisos.push(`${p.nombre} lleva ${p.sinAire} turnos sin respirar: pierde ${pierde} PV (${p.vida} / ${p.vidaMax}).`);
      } else avisos.push(`${p.nombre} lleva ${p.sinAire} de 3 turnos sin respirar.`);
    }
    // Huida (13.10): si sigue más rápido que todos sus perseguidores al acabar el turno, escapa.
    if (p.huyendo) {
      const persiguen = c.participantes.filter((x) => delBandoPJ(c, x) !== delBandoPJ(c, p) && !estaInconsciente(x));
      if (estaInconsciente(p) || p.efectos.some((x) => x.nombre === "Parálisis" && p.cuerpoActual.velocidad <= 0)) {
        p.huyendo = false;
        avisos.push(`${p.nombre} no puede seguir huyendo.`);
      } else if (persiguen.every((x) => p.cuerpoActual.velocidad > x.cuerpoActual.velocidad)) {
        p.escapado = true;
        p.huyendo = false;
        avisos.push(`${p.nombre} supera en Velocidad a sus perseguidores durante el turno completo: escapa (normas 13.10). ${p.esPJ ? "El combate termina." : "Ya no está en la escena."}`);
      } else {
        p.huyendo = false;
        avisos.push(`${p.nombre} no consigue dejar atrás a sus perseguidores.`);
      }
    }
  }
  for (const p of c.participantes) {
    // Lo ligado a una técnica mantenida acaba cuando su usuario deja de mantenerla (normas 14).
    const acaba = (x: EfectoActivo) =>
      (x.turnos !== null && x.turnos <= 0) || x.usos === 0 || (!!x.de && !buscarParticipante(c, x.de)?.mantenidas.some((m) => m.id === x.origen));
    for (const e of p.efectos.filter(acaba)) {
      if (e.nombre === "Píldora") avisos.push(...finDePildora(p, e));
      quitarEfecto(p, e);
      if (e.aumento) avisos.push(`${p.nombre} pierde la mejora de ${e.tecnica}.`);
      else if (e.nombre === "Bendición") avisos.push(`${p.nombre} pierde la Bendición de ${e.tecnica}.`);
      else if (e.de) avisos.push(`${p.nombre} se libra de ${e.nombre} (${e.de} ya no mantiene la técnica).`);
    }
    p.efectos = p.efectos.filter((x) => !acaba(x));
    for (const k of Object.keys(p.cuerpoActual) as (keyof Cuerpo)[]) p.cuerpoActual[k] = Math.max(0, p.cuerpoActual[k]);
    if (estaInconsciente(p)) avisos.push(`${p.nombre} está inconsciente (normas 13.2).`);
  }
  avisos.push(...retirarInvocaciones(c));
  c.turno += 1;
  for (const p of c.participantes) delete p.sorpresa;
  // Bonos de escena: nieblas y humos, la Velocidad bajo el agua y Hinoiri (Ivan, 18-12-2026).
  avisos.push(...nubesAlFinal(c));
  for (const p of c.participantes) avisos.push(...ajustarEscena(c, p));
  return avisos;
}

/** Normas 13.1: estado breve del combate al final de cada turno. */
export function estadoCombate(c: Combate, verRivales = true): string {
  return c.participantes
    .map((p) => {
      const partes = [`${p.nombre}${p.esPJ ? " (PJ)" : ""}: ${p.vida}/${p.vidaMax} PV`];
      if (p.invocador) partes.push(`invocación de ${p.invocador}${p.escudo ? `, Resistencia ${p.escudo}` : ""}`);
      else if (p.esPJ || verRivales) partes.push(`${p.chakra}/${p.chakraMax} de Chakra`);
      if (p.esquiva) partes.push(`Esquiva nivel ${p.esquiva.nivel} (${p.esquiva.potencial} de potencial)`);
      if (p.bloqueo) partes.push(`Bloqueo ${p.bloqueo.resistencia}`);
      if (p.miembros) partes.push(`grupo: ${enPie(p)} de ${p.miembros} en pie (${accionesMaximas(p)} acciones por turno)`);
      for (const b of p.escudoArmas ?? []) partes.push(`${b.tecnica}: ${b.valor} contra armas${b.soloArrojadizas ? " arrojadas" : ""} y técnicas arrojadizas`);
      if (p.tamano) partes.push(p.tamano === "gigante" ? `Gigante (Escudo ${p.escudo ?? 0})` : "Diminuto");
      const sj = (p.esPJ || verRivales) && textoSenjutsu(p);
      if (sj) partes.push(sj);
      const r = rasgoActivo(p);
      if (r) partes.push(`${r} activo: solo acciones defensivas o evasivas`);
      if (p.entablado) partes.push(`entablado con ${p.entablado}${p.agarradoPor ? " (agarrado)" : ""}`);
      if (p.mantenidas.length) partes.push(`mantiene ${p.mantenidas.map((m) => m.nombre).join(", ")}`);
      if (p.recursos && (p.esPJ || verRivales))
        for (const [n, r] of Object.entries(p.recursos)) partes.push(n === "Furor" ? `Furor ${r!.valor}` : `${n} ${r!.valor}/${r!.max}`);
      const cd = Object.keys(p.cooldowns);
      if (cd.length) partes.push(`en cooldown: ${cd.join(", ")}`);
      if (p.efectos.length) partes.push(`efectos: ${p.efectos.map((e) => `${e.nombre} ${e.nivel ?? e.valor}`).join(", ")}`);
      const c0 = p.cuerpoActual;
      partes.push(`cuerpo S${c0.salud} V${c0.velocidad} T${c0.tenketsu} Si${c0.sigilo}`);
      if (estaInconsciente(p)) partes.push("INCONSCIENTE");
      return `- ${partes.join(" · ")}`;
    })
    .join("\n");
}

// ---------------------------------------------------------------------------
// Entablar Taijutsu (normas 13.5)
// ---------------------------------------------------------------------------

/** Golpe Rápido, Golpe Fuerte y Agarre (tecnicas-academia.md). */
const MANIOBRAS = ["TAIJ001R", "TAIJ002R", "TAIJ003R"];
const NOMBRE_MANIOBRA: Record<string, string> = { TAIJ001R: "Golpe Rápido", TAIJ002R: "Golpe Fuerte", TAIJ003R: "Agarre" };
/** Piedra, papel o tijera: Golpe Rápido vence a Agarre, Agarre a Golpe Fuerte y Golpe Fuerte a Golpe Rápido. */
const VENCE_A: Record<string, string> = { TAIJ001R: "TAIJ003R", TAIJ003R: "TAIJ002R", TAIJ002R: "TAIJ001R" };
const COOLDOWN_ENTABLAR = "ENTABLAR";

/**
 * Resuelve un intercambio de Entablar Taijutsu (normas 13.5) con la última
 * maniobra de cada uno (usar_tecnica o tecnica_npc con Golpe Rápido, Golpe
 * Fuerte o Agarre, con sus mejoras). Comparativa de la técnica + extra (otras
 * técnicas que la suben); quien vence en el piedra, papel o tijera suma
 * [MFUEx1], y también quien ganó el anterior con Agarre. Con la misma maniobra,
 * Golpe Rápido y Golpe Fuerte comparan el daño (tecnicas-academia.md) y Agarre
 * la comparativa. Empate: se anulan. Quien gana aplica su Taijutsu sin
 * esquiva ni bloqueo. Las maniobras no gastan cooldown mientras dura.
 */
export function entablarTaijutsu(
  c: Combate,
  nombreA: string,
  nombreB: string,
  extra: { a?: number; b?: number } = {},
): (ResultadoAtaque & { comparativas: Record<string, number> }) | { motivo: string } {
  const a = buscarParticipante(c, nombreA);
  const b = buscarParticipante(c, nombreB);
  if (!a) return { motivo: `«${nombreA}» no está en el combate.` };
  if (!b) return { motivo: `«${nombreB}» no está en el combate.` };
  if (a === b) return { motivo: "Hacen falta dos participantes distintos." };
  for (const p of [a, b]) {
    if (estaInconsciente(p)) return { motivo: `${p.nombre} está inconsciente.` };
    if (!p.ultima || !MANIOBRAS.includes(p.ultima.id)) return { motivo: `${p.nombre} tiene que usar antes Golpe Rápido, Golpe Fuerte o Agarre (TAIJ001R, TAIJ002R, TAIJ003R).` };
    if (p.cooldowns[COOLDOWN_ENTABLAR]) return { motivo: `${p.nombre} rompió un entablado y no puede entablar hasta el turno siguiente (normas 13.5).` };
    if (p.entablado && p.entablado.toLowerCase() !== (p === a ? b : a).nombre.toLowerCase()) return { motivo: `${p.nombre} ya tiene entablado el Taijutsu con ${p.entablado}.` };
  }
  if ((a.tamano === "gigante") !== (b.tamano === "gigante")) return { motivo: "Un Gigante solo puede Entablar Taijutsu con otro Gigante (normas 14)." };
  const ta = a.ultima!;
  const tb = b.ultima!;
  const daño = (p: Participante, t: TecnicaLanzada) => (p.tamano === "diminuto" ? Math.floor(dañoDe(t) / 2) : dañoDe(t));
  const comp = (t: TecnicaLanzada) => valorDe(t.efectos, /^de comparativa en entablar taijutsu$/);
  const misma = ta.id === tb.id;
  let va = misma && ta.id !== "TAIJ003R" ? daño(a, ta) : comp(ta) + (extra.a ?? 0);
  let vb = misma && tb.id !== "TAIJ003R" ? daño(b, tb) : comp(tb) + (extra.b ?? 0);
  if (VENCE_A[ta.id] === tb.id) va += modDe(atributosEnCombate(a), "FUE");
  if (VENCE_A[tb.id] === ta.id) vb += modDe(atributosEnCombate(b), "FUE");
  const ventajaA = !!a.ventajaEntablado;
  const ventajaB = !!b.ventajaEntablado;
  if (a.ventajaEntablado) va += modDe(atributosEnCombate(a), "FUE");
  if (b.ventajaEntablado) vb += modDe(atributosEnCombate(b), "FUE");
  for (const p of [a, b]) {
    p.ventajaEntablado = false;
    p.agarradoPor = null;
    for (const id of MANIOBRAS) delete p.cooldowns[id];
  }
  a.entablado = b.nombre;
  b.entablado = a.nombre;
  const comparativas = { [a.nombre]: va, [b.nombre]: vb };
  const texto = `${a.nombre}, ${NOMBRE_MANIOBRA[ta.id]} (${va}), contra ${b.nombre}, ${NOMBRE_MANIOBRA[tb.id]} (${vb})`;
  if (va === vb) return { resumen: `${texto}: empatan y se anulan.`, daño: 0, receptor: null, efectos: [], comparativas };
  const [gana, pierde, t] = va > vb ? [a, b, ta] : [b, a, tb];
  const d = daño(gana, t);
  // Kansetsu Uchi (TAIJ203E): su Golpe Fuerte ganado con ventaja y directo causa además Lesión.
  const conVentaja = VENCE_A[t.id] === (gana === a ? tb : ta).id || (gana === a ? ventajaA : ventajaB);
  const extraEsp = conVentaja
    ? reglasDe(gana).flatMap((r) => (r.regla.entablarConVentaja?.maniobra === t.id ? efectosDe(r.regla.entablarConVentaja.añade, atributosEnCombate(gana), t.nivel) : []))
    : [];
  const efectos = efectosAlCuerpo([...t.efectos, ...extraEsp], t.id);
  if (t.id === "TAIJ003R") {
    gana.ventajaEntablado = true;
    pierde.agarradoPor = gana.nombre;
  }
  return {
    resumen: `${texto}: gana ${gana.nombre}${d ? ` y hace ${d} de daño` : ""}${t.id === "TAIJ003R" ? `; tiene agarrado a ${pierde.nombre} (ventaja en la siguiente maniobra y no puede romper el entablado)` : ""}.`,
    daño: d,
    receptor: pierde.nombre,
    comparativas,
    ...recibir(pierde, d, efectos),
  };
}

/** Normas 13.5: si se alejan, el entablado se rompe y los dos tienen 1 turno de cooldown. */
export function romperEntablado(c: Combate, nombre: string): { resumen: string } | { motivo: string } {
  const p = buscarParticipante(c, nombre);
  if (!p) return { motivo: `«${nombre}» no está en el combate.` };
  if (!p.entablado) return { motivo: `${p.nombre} no tiene entablado el Taijutsu.` };
  if (p.agarradoPor) return { motivo: `${p.nombre} está agarrado por ${p.agarradoPor}: no puede romper el entablado (Agarre).` };
  const otro = buscarParticipante(c, p.entablado);
  for (const x of [p, otro]) {
    if (!x) continue;
    x.entablado = null;
    x.ventajaEntablado = false;
    x.agarradoPor = null;
    x.cooldowns[COOLDOWN_ENTABLAR] = 2;
  }
  return { resumen: `Se rompe el entablado entre ${p.nombre}${otro ? ` y ${otro.nombre}` : ""}: 1 turno sin poder entablar.` };
}

// ---------------------------------------------------------------------------
// Después del combate (normas 13.10)
// ---------------------------------------------------------------------------

/**
 * Heridas que quedan al terminar un combate (normas 13.10, decisión de Ivan,
 * 13-12-2026): Sangrado y Lesión, de cualquier nivel, siguen hasta que las
 * traten (vendaje, técnica sanadora u hospital) o termine la misión. Se
 * guardan con lo que aún restan a su estadística de cuerpo.
 */
export interface Secuelas {
  efectos: EfectoActivo[];
  /** Puntos que restan a cada estadística de cuerpo. */
  resta: Partial<Cuerpo>;
}

/** Heridas → estadística de cuerpo que bajan (normas 14). */
const ESTADISTICA_DE: Record<string, keyof Cuerpo> = { Sangrado: "salud", Lesión: "velocidad" };
const GRAVEDAD: Record<NivelIntensidad, number> = { básico: 1, medio: 2, crítico: 3 };

/**
 * Normas 13.10: heridas de un participante al terminar el combate. Solo
 * Sangrado y Lesión sin duración fija; la Confusión se recupera sola y los
 * efectos con turnos, el Daño por Turno y los directos (Parálisis, Bloqueo,
 * Mareo) terminan con el combate. Con Gigante o Diminuto, vuelve antes a su
 * tamaño. Devuelve null si no le queda nada.
 */
export function secuelasDelCombate(p: Participante): Secuelas | null {
  if (p.tamano) cambiarTamano(p, null);
  const efectos = p.efectos.filter((e) => e.nivel && e.turnos === null && ESTADISTICA_DE[e.nombre]).map((e) => ({ ...e }));
  if (!efectos.length) return null;
  const resta: Partial<Cuerpo> = {};
  for (const e of efectos) {
    const k = ESTADISTICA_DE[e.nombre]!;
    const falta = p.cuerpo[k] - p.cuerpoActual[k];
    if (falta > 0) resta[k] = falta;
  }
  return { efectos, resta };
}

/** Normas 13.10: entra en el siguiente combate de la misión con sus heridas. */
export function aplicarSecuelas(p: Participante, s: Secuelas | null | undefined): void {
  if (!s) return;
  for (const [k, v] of Object.entries(s.resta) as [keyof Cuerpo, number][]) p.cuerpoActual[k] = Math.max(0, p.cuerpoActual[k] - v);
  p.efectos.push(...s.efectos.map((e) => ({ ...e })));
}

/** Texto corto de las heridas para el narrador y el jugador. */
export function textoSecuelas(s: Secuelas | null | undefined): string | null {
  if (!s) return null;
  const nombres: Record<keyof Cuerpo, string> = { salud: "Salud", velocidad: "Velocidad", tenketsu: "Tenketsu", sigilo: "Sigilo" };
  const restas = (Object.entries(s.resta) as [keyof Cuerpo, number][]).map(([k, v]) => `${nombres[k]} −${v}`);
  return `${s.efectos.map((e) => `${e.nombre} ${e.nivel}`).join(", ")}${restas.length ? ` (${restas.join(", ")})` : ""}`;
}

/** Tratamientos fuera de combate sin técnica (normas 13.10). */
export type Tratamiento = "vendaje" | "hospital";
/**
 * Hasta qué gravedad cura cada uno (decisión de Ivan, 13-12-2026): vendaje o
 * primeros auxilios, las leves; hospital, todas. Las técnicas, según su nivel
 * (curacionDe).
 */
export const CURA_TRATAMIENTO: Record<Tratamiento, NivelIntensidad> = { vendaje: "básico", hospital: "crítico" };

/**
 * Normas 13.10: una cura de nivel N cierra las heridas de una estadística
 * cuando ninguna pasa de N; entonces la estadística vuelve entera.
 */
export function curarSecuelas(s: Secuelas, nivel: NivelIntensidad, saludCurada = 0): { quedan: Secuelas | null; curadas: EfectoActivo[] } {
  const tope = GRAVEDAD[nivel];
  const curable = (k: keyof Cuerpo) => s.efectos.filter((e) => ESTADISTICA_DE[e.nombre] === k).every((e) => GRAVEDAD[e.nivel!] <= tope);
  const curadas = s.efectos.filter((e) => curable(ESTADISTICA_DE[e.nombre]!));
  const sinCurar = s.efectos.filter((e) => !curable(ESTADISTICA_DE[e.nombre]!));
  const resta: Partial<Cuerpo> = {};
  for (const [k, v] of Object.entries(s.resta) as [keyof Cuerpo, number][]) {
    const queda = curable(k) ? 0 : k === "salud" ? v - Math.max(0, saludCurada) : v;
    if (queda > 0) resta[k] = queda;
  }
  return { quedan: sinCurar.length || Object.keys(resta).length ? { efectos: sinCurar, resta } : null, curadas };
}

export function tratarSecuelas(s: Secuelas, t: Tratamiento) {
  return curarSecuelas(s, CURA_TRATAMIENTO[t]);
}

/** Lo que cura una técnica (normas 14, tabla de Salud). */
export interface Curacion {
  /** PV que recupera. */
  pv: number;
  /** Puntos de Salud que devuelve («Salud Curada»). */
  salud: number;
  /** Nivel por Intensidad: decide qué heridas cierra (decisión de Ivan, 13-12-2026). */
  nivel: NivelIntensidad | null;
}

const PV_POR_NIVEL: Record<NivelIntensidad, number> = { básico: 1, medio: 5, crítico: 10 };

/**
 * Normas 14: «Curación» va por Intensidad y recupera Salud ×1 (básica), ×5
 * (media) o ×10 (crítica) en PV, con la Salud de quien la recibe; «Vida
 * curada» son PV directos (Iryō Suraggu de Katsuyu); «Salud Curada» devuelve
 * puntos de Salud. El nivel de la cura es el mayor de sus partes.
 */
export function curacionDe(efectos: EfectoCalculado[], saludObjetivo: number): Curacion {
  const suma = (re: RegExp) => efectos.filter((e) => e.valor !== null && re.test(normal(e.tipo))).reduce((n, e) => n + e.valor!, 0);
  const cura = suma(/^(de )?curacion$/);
  const vida = suma(/^(de )?vida curada\b/);
  const salud = suma(/^(de )?salud curada\b/);
  const niveles = [cura, vida, salud].map(nivelIntensidad).filter((n): n is NivelIntensidad => n !== null);
  const nivelCura = nivelIntensidad(cura);
  return {
    pv: (nivelCura ? Math.max(0, saludObjetivo) * PV_POR_NIVEL[nivelCura] : 0) + Math.max(0, vida),
    salud: Math.max(0, salud),
    nivel: niveles.length ? niveles.reduce((a, b) => (GRAVEDAD[b] > GRAVEDAD[a] ? b : a)) : null,
  };
}

/**
 * ¿Aplica el motor este efecto de una técnica (normas 14)? Devuelve qué lo
 * aplica, o null si se queda para Claude. La prueba que recorre los docs de
 * técnicas avisa de los efectos de la normas 14 que no reconoce.
 */
export function quienAplica(tipo: string): string | null {
  const e: EfectoCalculado[] = [{ valor: 20, tipo }];
  const t = normal(tipo).replace(/^de\s+/, "");
  if (esDaño(tipo)) return "daño";
  if (tipoNoDaño(tipo)) return / en ataques /i.test(tipo) ? "bono" : "contraataque";
  if (/^resistencia$/.test(t)) return "resistencia";
  if (/^resistencia a aliados$/.test(t)) return "resistencia a aliados";
  if (/^resistencia a efectos secundarios$/.test(t)) return "bendición";
  if (/^(umbral|velocidad perdida)$/.test(t)) return "umbral de control";
  if (/^resistencia a (armas|proyectiles( fisicos)?|bukijutsu|cortes y clavadas)$/.test(t)) return "resistencia a armas";
  if (/^comparativa$/.test(t) || comparativaPropia({ efectos: e } as TecnicaLanzada, "control_fisico")) return "comparativa";
  if (claseBono(e[0]!)) return "bono";
  if (/ de aliados$/.test(t) && partesDeMejora(t.replace(/ de aliados$/, ""), 1).length) return "mejora a aliados";
  if (efectosAlCuerpo(e).length) return "efecto al cuerpo";
  if (curacionDe(e, 10).nivel) return "curación";
  const r = chakraRegenerado(e);
  if (r.alRegenerar || r.porTurno) return "chakra regenerado";
  if (empujeDe(e)) return "empuje";
  if (reduccionDeteccionDe(e)) return "detección";
  if (Object.keys(aumentoDeMantenida(e)).length) return "mejora propia (si se mantiene)";
  return null;
}

/** ¿Tiene la técnica algo que cure? */
export function tieneCuracion(efectos: EfectoCalculado[]): boolean {
  return efectos.some((e) => e.valor !== null && /^(de )?(curacion|vida curada|salud curada)\b/.test(normal(e.tipo)));
}

/**
 * En combate: aplica una cura a un participante. Suma PV y Salud sin pasar de
 * su máximo y cierra las heridas (Sangrado y Lesión) que no pasan de su nivel.
 */
export function aplicarCuracion(p: Participante, efectos: EfectoCalculado[]): { pv: number; salud: number; nivel: NivelIntensidad | null; curadas: string[] } {
  const c = curacionDe(efectos, p.cuerpoActual.salud);
  const pv = curar(p, c.pv);
  const saludAntes = p.cuerpoActual.salud;
  p.cuerpoActual.salud = Math.min(p.cuerpo.salud, p.cuerpoActual.salud + c.salud);
  const curadas: string[] = [];
  if (c.nivel) {
    const tope = GRAVEDAD[c.nivel];
    for (const k of ["salud", "velocidad"] as const) {
      const suyas = p.efectos.filter((e) => ESTADISTICA_DE[e.nombre] === k && e.nivel);
      if (!suyas.length || !suyas.every((e) => GRAVEDAD[e.nivel!] <= tope)) continue;
      p.efectos = p.efectos.filter((e) => !suyas.includes(e));
      curadas.push(...suyas.map((e) => `${e.nombre} ${e.nivel}`));
      if (k === "salud") p.cuerpoActual.salud = p.cuerpo.salud;
      else for (const e of suyas) p.cuerpoActual.velocidad = Math.min(p.cuerpo.velocidad, p.cuerpoActual.velocidad + RESTA_LESION[e.nivel!]);
    }
  }
  // Normas 14: la ayuda médica expulsa la Infección.
  if (c.nivel && expulsarInfeccion(p)) curadas.push("Infección");
  return { pv, salud: p.cuerpoActual.salud - saludAntes, nivel: c.nivel, curadas };
}

/**
 * Suma o resta Vida y Chakra sin pasar del máximo ni bajar de 0. Normas 13.2:
 * daño con 0 PV → muere.
 */
export function cambiarRecursos(
  r: { vida: number; vidaMax: number; chakra: number; chakraMax: number },
  cambio: { vida: number; chakra: number },
): { vida: number; chakra: number; muerte: boolean } {
  return {
    vida: Math.max(0, Math.min(r.vidaMax, r.vida + cambio.vida)),
    chakra: Math.max(0, Math.min(r.chakraMax, r.chakra + cambio.chakra)),
    muerte: r.vida <= 0 && cambio.vida < 0,
  };
}

/** Lo que guarda la misión de un NPC entre combates (normas 13.10: «lo mismo vale para los NPC»). */
export interface HeridasNPC {
  /** null: los ha recuperado (una noche de descanso). */
  vida: number | null;
  chakra: number | null;
  secuelas: Secuelas | null;
}

/** Al terminar el combate: Vida, Chakra y heridas de cada rival, por nombre. */
export function heridasDeRivales(c: Combate): Record<string, HeridasNPC> {
  const res: Record<string, HeridasNPC> = {};
  for (const p of c.participantes.filter((x) => !x.esPJ && !x.invocador)) {
    const secuelas = secuelasDelCombate(p);
    if (p.vida < p.vidaMax || p.chakra < p.chakraMax || secuelas) res[p.nombre.toLowerCase()] = { vida: p.vida, chakra: p.chakra, secuelas };
  }
  return res;
}

/** Al empezar otro combate en la misma misión, el NPC vuelve como quedó. */
export function aplicarHeridasNPC(p: Participante, h: HeridasNPC | undefined): void {
  if (!h) return;
  if (h.vida !== null) p.vida = Math.min(p.vidaMax, h.vida);
  if (h.chakra !== null) p.chakra = Math.min(p.chakraMax, h.chakra);
  aplicarSecuelas(p, h.secuelas);
}

/** Normas 13.10: tras una noche de descanso los NPC también recuperan Vida y Chakra; las heridas siguen. */
export function nocheParaNPC(h: Record<string, HeridasNPC>): Record<string, HeridasNPC> {
  const res: Record<string, HeridasNPC> = {};
  for (const [n, x] of Object.entries(h)) if (x.secuelas) res[n] = { vida: null, chakra: null, secuelas: x.secuelas };
  return res;
}

// ---------------------------------------------------------------------------
// Senjutsu (normas 10.1)
// ---------------------------------------------------------------------------

const RESERVA_MODO: Record<ModoSennin, number> = { inicial: 100, imperfecto: 200, perfecto: 300 };
const PUNTOS_PARA_ENTRAR: Record<ModoSennin, number> = { inicial: 3, imperfecto: 5, perfecto: 10 };
const BONO_CUERPO: Record<ModoSennin, number> = { inicial: 0, imperfecto: 5, perfecto: 10 };
export const MAX_CHAKRA_NATURAL = 10;
/** Shizen Kokyū (SENJ202E) sube el máximo de 10 a 12. */
export const maxNatural = (p: Participante) => Math.max(MAX_CHAKRA_NATURAL, ...reglasDe(p).map((r) => r.regla.senjutsu?.maxNatural ?? 0));

/** Chakra que puede gastar: el suyo y la reserva del modo Sennin. */
export function chakraDisponible(p: Participante): number {
  return p.chakra + (p.senjutsu?.reserva ?? 0);
}

/**
 * Paga Chakra: primero la reserva del modo Sennin (normas 10.1), luego el
 * suyo. Si no llega, queda a 0 (decisión de Ivan, 13-12-2026: se lanza igual
 * y cae inconsciente).
 */
export function pagarChakra(p: Participante, coste: number): void {
  let resto = Math.max(0, coste);
  if (p.senjutsu?.reserva) {
    const deReserva = Math.min(p.senjutsu.reserva, resto);
    p.senjutsu.reserva -= deReserva;
    resto -= deReserva;
  }
  p.chakra = Math.max(0, p.chakra - resto);
}

function cuerpoSennin(p: Participante, modo: ModoSennin, signo: number): void {
  const b = BONO_CUERPO[modo] * signo;
  if (!b) return;
  for (const k of Object.keys(p.cuerpo) as (keyof Cuerpo)[]) {
    p.cuerpo[k] = Math.max(0, p.cuerpo[k] + b);
    p.cuerpoActual[k] = Math.max(0, p.cuerpoActual[k] + b);
  }
}

export type AccionSenjutsu =
  | { tipo: "meditar"; ciudad?: boolean; clones?: number }
  | { tipo: "convertir" }
  | { tipo: "entrar"; modo: ModoSennin }
  | { tipo: "salir" }
  | { tipo: "recargar" }
  | { tipo: "potenciar" };

/**
 * Normas 10.1. meditar: +1 punto por turno (el doble en la Ciudad de
 * Invocación) más los de los Kage Bunshin que se deshacen (hasta 3); con más
 * de 10, estatua. convertir: una vez por turno, 50 de Chakra → 1 punto.
 * entrar: con 3 (Inicial), 5 (Imperfecto) o 10 (Perfecto) puntos; Imperfecto y
 * Perfecto dan +5 y +10 a las estadísticas de cuerpo. salir: no con más de 7
 * puntos en Inicial o Imperfecto. recargar: 1 punto → 25 de Chakra en la
 * reserva del modo (100, 200 o 300). potenciar: 1 punto → +[MCCKx2] de Daño a
 * la última técnica que ha lanzado.
 */
export function accionSenjutsu(p: Participante, a: AccionSenjutsu): { resumen: string } | { motivo: string } {
  const s = p.senjutsu;
  if (!s) return { motivo: `${p.nombre} no tiene Senjutsu (normas 10.1).` };
  if (s.estatua) return { motivo: `${p.nombre} es una estatua de su pacto.` };
  switch (a.tipo) {
    case "meditar": {
      if (estaInconsciente(p)) return { motivo: `${p.nombre} está inconsciente.` };
      // Kage Bunshin que meditan: solo con Bunshin Meisō (SENJ201E).
      const conClones = reglasDe(p).some((r) => r.regla.senjutsu?.clones);
      if ((a.clones ?? 0) > 0 && !conClones) return { motivo: `${p.nombre} no tiene Bunshin Meisō (SENJ201E): sus clones no reúnen chakra natural.` };
      const clones = Math.max(0, Math.min(3, Math.floor(a.clones ?? 0)));
      const suma = (a.ciudad ? 2 : 1) + clones;
      s.puntos += suma;
      if (s.puntos > maxNatural(p)) {
        s.estatua = true;
        return { resumen: `${p.nombre} reúne demasiado chakra natural (${s.puntos}): pierde el control y se convierte en estatua de su pacto (normas 10.1).` };
      }
      return { resumen: `${p.nombre} medita, inmóvil y con los ojos cerrados: +${suma} de chakra natural (${s.puntos}/${maxNatural(p)}).` };
    }
    case "convertir": {
      const maxConv = Math.max(1, ...reglasDe(p).map((r) => r.regla.senjutsu?.conversiones ?? 1));
      if ((s.conversiones ?? (s.convertido ? 1 : 0)) >= maxConv) return { motivo: maxConv > 1 ? `Solo se convierte ${maxConv} veces por turno (Chakura Kōkan).` : "Solo se convierte una vez por turno (normas 10.1)." };
      if (chakraDisponible(p) < 50) return { motivo: `${p.nombre} no tiene 50 de Chakra para convertir.` };
      pagarChakra(p, 50);
      s.convertido = true;
      s.conversiones = (s.conversiones ?? 0) + 1;
      s.puntos += 1;
      if (s.puntos > maxNatural(p)) {
        s.estatua = true;
        return { resumen: `${p.nombre} pasa de ${maxNatural(p)} puntos de chakra natural: se convierte en estatua de su pacto (normas 10.1).` };
      }
      return { resumen: `${p.nombre} convierte 50 de Chakra en 1 punto de chakra natural (${s.puntos}/${maxNatural(p)}).` };
    }
    case "entrar": {
      if (s.modo) return { motivo: `${p.nombre} ya está en Modo Sennin ${s.modo}.` };
      if (s.puntos < PUNTOS_PARA_ENTRAR[a.modo]) return { motivo: `Para el Modo Sennin ${a.modo} hacen falta ${PUNTOS_PARA_ENTRAR[a.modo]} puntos de chakra natural; tiene ${s.puntos}.` };
      s.modo = a.modo;
      cuerpoSennin(p, a.modo, 1);
      return { resumen: `${p.nombre} entra en Modo Sennin ${a.modo}${BONO_CUERPO[a.modo] ? ` (+${BONO_CUERPO[a.modo]} a las estadísticas de cuerpo)` : ""}.` };
    }
    case "salir": {
      if (!s.modo) return { motivo: `${p.nombre} no está en Modo Sennin.` };
      if (s.modo !== "perfecto" && s.puntos > 7) return { motivo: `Con más de 7 puntos de chakra natural ya no puede salir del Modo ${s.modo} (normas 10.1).` };
      cuerpoSennin(p, s.modo, -1);
      s.modo = null;
      s.reserva = 0;
      return { resumen: `${p.nombre} sale del Modo Sennin.` };
    }
    case "recargar": {
      if (!s.modo) return { motivo: "La reserva de chakra solo existe en un Modo Sennin." };
      if (s.puntos < 1) return { motivo: `${p.nombre} no tiene chakra natural.` };
      const tope = RESERVA_MODO[s.modo];
      if (s.reserva >= tope) return { motivo: `La reserva ya está llena (${tope}).` };
      s.puntos -= 1;
      s.reserva = Math.min(tope, s.reserva + 25);
      return { resumen: `${p.nombre} gasta 1 punto de chakra natural: reserva ${s.reserva}/${tope}.` };
    }
    case "potenciar": {
      if (s.puntos < 1) return { motivo: `${p.nombre} no tiene chakra natural.` };
      if (!p.ultima) return { motivo: "Primero lanza la técnica que quieres potenciar." };
      const extra = 2 * (modificador(atributosEnCombate(p).CCK) + (atributosEnCombate(p).bonusM?.CCK ?? 0));
      s.puntos -= 1;
      p.ultima = { ...p.ultima, efectos: [...p.ultima.efectos, { valor: extra, tipo: "de Daño" }] };
      return { resumen: `${p.nombre} gasta 1 punto de chakra natural: ${p.ultima.nombre} hace +${extra} de Daño.` };
    }
  }
}

/** Final del turno: el Modo Perfecto gasta 5 puntos; si no llega, se desactiva. */
function finDeTurnoSenjutsu(p: Participante): string[] {
  const s = p.senjutsu;
  if (!s) return [];
  s.convertido = false;
  s.conversiones = 0;
  if (s.modo !== "perfecto") return [];
  if (s.puntos >= 5) {
    s.puntos -= 5;
    return [];
  }
  cuerpoSennin(p, "perfecto", -1);
  s.modo = null;
  s.reserva = 0;
  return [`${p.nombre} no puede pagar los 5 puntos del Modo Sennin Perfecto: se desactiva.`];
}

/** Texto del estado de Senjutsu para el estado del combate. */
export function textoSenjutsu(p: Participante): string | null {
  const s = p.senjutsu;
  if (!s) return null;
  if (s.estatua) return "estatua";
  return `chakra natural ${s.puntos}/${maxNatural(p)}${s.modo ? `, Modo Sennin ${s.modo} (reserva ${s.reserva}/${RESERVA_MODO[s.modo]})` : ""}`;
}

// ---------------------------------------------------------------------------
// Acciones por turno, grupos y Restricción (normas 13.1, 13.6, 13.9 y 14)
// ---------------------------------------------------------------------------

/**
 * Normas 13.9: miembros de un grupo que siguen en pie. Cada vez que el grupo
 * pierde los PV de un miembro (PV del grupo ÷ miembros), cae uno.
 */
export function enPie(p: Participante): number {
  if (!p.miembros) return p.vida > 0 ? 1 : 0;
  const porMiembro = p.vidaMax / p.miembros;
  return Math.max(0, Math.min(p.miembros, Math.ceil(p.vida / porMiembro - 1e-9)));
}

/** Normas 13.1 y 13.9: 3 acciones por turno; un grupo, 1 por miembro en pie (máximo 3). */
export function accionesMaximas(p: Participante): number {
  return p.miembros ? Math.min(3, enPie(p)) : 3;
}

/**
 * Cuenta una acción del turno. Las reacciones (Esquiva, Bloqueo, choque) no
 * cuentan. Devuelve el motivo si ya no le quedan.
 */
export function gastarAccion(p: Participante): string | null {
  const max = accionesMaximas(p);
  if ((p.acciones ?? 0) >= max) {
    return p.miembros
      ? `${p.nombre} ya ha hecho sus ${max} acciones este turno (1 por miembro en pie, normas 13.9).`
      : `${p.nombre} ya ha hecho sus 3 acciones este turno (normas 13.1). Las reacciones (esquivar, bloquear, chocar) no cuentan.`;
  }
  p.acciones = (p.acciones ?? 0) + 1;
  return null;
}

/** Normas 13.6: un Hide por turno. */
export function gastarHide(p: Participante): string | null {
  if ((p.hides ?? 0) >= 1) return `${p.nombre} ya ha hecho una acción oculta este turno (normas 13.6: un Hide por turno).`;
  p.hides = (p.hides ?? 0) + 1;
  return null;
}

const TOPE_RESTRICCION: Record<NivelIntensidad, number> = { básico: 4, medio: 3, crítico: 1 };

/** Normas 14: con Restricción, nivel máximo de jutsu 4 (básica), 3 (media) o 1 (crítica). */
export function topeRestriccion(p: Participante): number | null {
  const r = p.efectos.filter((e) => e.nombre === "Restricción" && e.nivel);
  return r.length ? Math.min(...r.map((e) => TOPE_RESTRICCION[e.nivel!])) : null;
}

/** Normas 14: superar el tope de Restricción bloquea 1 Tenketsu por nivel excedido. */
export function castigoRestriccion(p: Participante, nivel: number): string | null {
  const tope = topeRestriccion(p);
  if (tope === null || nivel <= tope) return null;
  const exceso = nivel - tope;
  aplicarEfecto(p, { nombre: "Bloqueo", valor: exceso, nivel: null, turnos: null });
  p.cuerpoActual.tenketsu = Math.max(0, p.cuerpoActual.tenketsu);
  return `${p.nombre} lanza a nivel ${nivel} con Restricción (máximo ${tope}): se le bloquean ${exceso} Tenketsu (normas 14).`;
}

/** Pierde Salud por Sangrado; cada punto expulsa uno de Infección (normas 14). */
function sangrar(p: Participante, n: number): void {
  p.cuerpoActual.salud -= n;
  const inf = p.efectos.find((x) => x.nombre === "Infección");
  if (inf) {
    inf.valor -= n;
    if (inf.valor <= 0) p.efectos = p.efectos.filter((x) => x !== inf);
  }
}

/** Normas 14: la ayuda médica expulsa la Infección. */
export function expulsarInfeccion(p: Participante): boolean {
  const antes = p.efectos.length;
  p.efectos = p.efectos.filter((x) => x.nombre !== "Infección");
  return p.efectos.length < antes;
}

/** Respiración (13.1): empieza o deja de aguantar la respiración. */
export function cambiarRespiracion(p: Participante, sinAire: boolean): string {
  if (sinAire) {
    if (p.sinAire === undefined || p.sinAire === null) p.sinAire = 0;
    return `${p.nombre} aguanta la respiración (${p.sinAire} de 3 turnos).`;
  }
  p.sinAire = null;
  return `${p.nombre} vuelve a respirar.`;
}

/**
 * Huir (normas 13.10): se declara como acción. Escapa si supera en Velocidad
 * a todos sus perseguidores durante el turno completo (se comprueba en
 * finDeTurno). Quien tiene Nunca Eludir no puede (normas 7).
 */
export function intentarHuir(p: Participante, c: Combate, rasgos: string[] = []): { resumen: string } | { motivo: string } {
  if (rasgos.includes("Nunca Eludir")) return { motivo: `${p.nombre} tiene Nunca Eludir: no puede huir ni rendirse (normas 7).` };
  if (estaInconsciente(p)) return { motivo: `${p.nombre} está inconsciente.` };
  const inm = motivoInmovilizado(p);
  if (inm) return { motivo: inm };
  const persiguen = c.participantes.filter((x) => delBandoPJ(c, x) !== delBandoPJ(c, p) && !estaInconsciente(x));
  const mas = persiguen.filter((x) => x.cuerpoActual.velocidad >= p.cuerpoActual.velocidad);
  p.huyendo = true;
  return {
    resumen: mas.length
      ? `${p.nombre} intenta huir, pero ${mas.map((x) => x.nombre).join(", ")} es igual o más rápido: si nada cambia, no escapará al final del turno.`
      : `${p.nombre} huye con Velocidad ${p.cuerpoActual.velocidad}, más que sus perseguidores: si nadie lo frena este turno, escapa al cerrar el turno. También puede escapar con una acción sigilosa fuera de su vista (tirada_sigilo).`,
  };
}

// ---------------------------------------------------------------------------
// Invocaciones (tecnicas-invocaciones.md; decisión de Ivan, 14-12-2026)
// ---------------------------------------------------------------------------

const ID_INVOCACION = (nombre: string) => `INVOCACION:${nombre.toLowerCase()}`;

/** Quien gasta las acciones y el Chakra: el invocador si es una invocación («actúa en el turno del invocador»). */
export function quienPaga(c: Combate, p: Participante): Participante {
  return (p.invocador && buscarParticipante(c, p.invocador)) || p;
}

/**
 * Invoca: el invocador gasta una acción y el coste de invocación, y paga el
 * mantenimiento cada turno (como una técnica mantenida). Normales con la tabla
 * de su familia; jefes con su ficha (atributos y Vida propios, Chakra del invocador).
 */
export function invocar(
  c: Combate,
  nombreInvocador: string,
  nombre: string,
  datos: { normal: InvocacionCalculada } | { jefe: FichaJefe; familia: string; coste: number; porTurno: number; golpe?: EfectoCalculado[]; especialidades?: string[] },
  opciones: { sinAccion?: boolean } = {},
): { resumen: string; invocacion: Participante } | { motivo: string } {
  const inv = buscarParticipante(c, nombreInvocador);
  if (!inv) return { motivo: `«${nombreInvocador}» no está en el combate.` };
  if (inv.invocador) return { motivo: "Una invocación no invoca." };
  if (buscarParticipante(c, nombre)) return { motivo: `Ya hay alguien llamado «${nombre}» en el combate.` };
  const inm = motivoInmovilizado(inv);
  if (inm) return { motivo: inm };
  if (!opciones.sinAccion) {
    const m = gastarAccion(inv);
    if (m) return { motivo: m };
  }
  let p: Participante;
  let coste: number;
  let porTurno: number;
  if ("normal" in datos) {
    const n = datos.normal;
    p = nuevoParticipante({ nombre, atributos: inv.atributos, cuerpo: n.cuerpo });
    p.vidaMax = n.vidaMax;
    p.vida = n.vidaMax;
    if (n.resistencia > 0) p.escudo = n.resistencia;
    p.invocacion = n.datos;
    coste = n.coste;
    porTurno = n.porTurno;
  } else {
    p = nuevoParticipante({ nombre, atributos: datos.jefe.atributos, cuerpo: datos.jefe.cuerpo, ...(datos.especialidades ? { especialidades: datos.especialidades } : {}) });
    p.invocacion = { familia: datos.familia, tamano: null, jefe: datos.jefe.nombre, arboles: datos.jefe.arboles, ...(datos.golpe?.length ? { golpe: datos.golpe } : {}), ...(/\bAbrazo\b/.test(datos.jefe.propias) ? { abrazo: true } : {}) };
    coste = datos.coste;
    porTurno = datos.porTurno;
  }
  // Usa el Chakra del invocador: la invocación no tiene reserva propia.
  p.chakra = 0;
  p.chakraMax = 0;
  p.invocador = inv.nombre;
  pagarChakra(inv, coste);
  inv.mantenidas.push({ id: ID_INVOCACION(nombre), nombre: `Invocación: ${nombre}`, porTurno });
  c.participantes.push(p);
  const tam = p.invocacion.jefe ? "jefe, con su ficha" : p.invocacion.tamano;
  return {
    invocacion: p,
    resumen: `${inv.nombre} invoca a ${nombre} (${p.invocacion.familia}, ${tam}): ${p.vida} PV${p.escudo ? `, Resistencia ${p.escudo}` : ""}, Velocidad ${p.cuerpoActual.velocidad}, Sigilo ${p.cuerpoActual.sigilo}. Cuesta ${coste} de Chakra y ${porTurno} por turno (${inv.chakra} / ${inv.chakraMax}).`,
  };
}

/**
 * La invocación normal ataca con el golpe de su tamaño (tabla de su familia):
 * gasta una acción del invocador y queda lista para resolver_ataque. No es un
 * jutsu: sin cooldown ni Chakra.
 */
export function golpeDeInvocacion(c: Combate, nombre: string): { resumen: string } | { motivo: string } {
  const p = buscarParticipante(c, nombre);
  if (!p?.invocacion) return { motivo: `«${nombre}» no es una invocación del combate.` };
  if (!p.invocacion.golpe?.length) return { motivo: `${p.nombre} lucha con su ficha: sus ataques son sus técnicas (tecnica_npc).` };
  const inm = motivoInmovilizado(p);
  if (inm) return { motivo: inm };
  const m = gastarAccion(quienPaga(c, p));
  if (m) return { motivo: m };
  p.ultima = { id: `GOLPE:${p.invocacion.familia}`, nombre: `Golpe de ${p.nombre}`, naturaleza: "Taijutsu", nivel: 1, efectos: p.invocacion.golpe.map((e) => ({ ...e })) };
  const txt = p.invocacion.golpe.map((e) => `${e.valor} ${e.tipo}`).join(", ");
  return { resumen: `${p.nombre} ataca: ${txt}. Resuélvelo con resolver_ataque.` };
}

/** Tortugas: la acción Caparazón suma su Resistencia (tabla y «Caparazón grueso»). */
export function caparazonDeInvocacion(c: Combate, nombre: string): { resumen: string } | { motivo: string } {
  const p = buscarParticipante(c, nombre);
  if (!p?.invocacion?.caparazon) return { motivo: `«${nombre}» no tiene caparazón.` };
  const m = gastarAccion(quienPaga(c, p));
  if (m) return { motivo: m };
  p.escudo = (p.escudo ?? 0) + p.invocacion.caparazon;
  return { resumen: `${p.nombre} se mete en su caparazón: Resistencia ${p.escudo}.` };
}

/**
 * Abrazo de Hebi Hime (su ficha, personajes-del-mundo.md; tecnicas-invocaciones.md INSE103E;
 * Ivan, 16-12-2026: al motor): agarra a un objetivo a menos de 2 m y lo muerde con [CCKx1]
 * (una vez). Se resuelve con resolver_ataque: si llega, queda atrapado; cada intento de
 * liberarse es su Fuerza (+10 por turno) contra el Control de Chakra de ella, y si no se
 * libera en 2 turnos cae inconsciente por asfixia.
 */
export function abrazoDeInvocacion(c: Combate, nombre: string): { resumen: string } | { motivo: string } {
  const p = buscarParticipante(c, nombre);
  if (!p?.invocacion?.abrazo) return { motivo: `«${nombre}» no tiene el Abrazo en su ficha.` };
  const inm = motivoInmovilizado(p);
  if (inm) return { motivo: inm };
  if (c.participantes.some((x) => abrazoDe(x)?.tecnica === p.nombre)) return { motivo: `${p.nombre} ya tiene a alguien atrapado en su Abrazo.` };
  const m = gastarAccion(quienPaga(c, p));
  if (m) return { motivo: m };
  const mordisco = atributosEnCombate(p).CCK;
  p.ultima = { id: `ABRAZO:${p.nombre}`, nombre: `Abrazo de ${p.nombre}`, naturaleza: "Taijutsu", nivel: 1, efectos: [{ valor: mordisco, tipo: "de Daño" }, { valor: 1, tipo: "de Abrazo" }] };
  return { resumen: `${p.nombre} abraza y muerde: ${mordisco} de Daño y queda atrapado si le llega. Resuélvelo con resolver_ataque (objetivo a menos de 2 m).` };
}

/** Desinvoca por decisión del invocador. */
export function desinvocar(c: Combate, nombre: string): { resumen: string } | { motivo: string } {
  const p = buscarParticipante(c, nombre);
  if (!p?.invocador) return { motivo: `«${nombre}» no es una invocación del combate.` };
  quitarInvocacion(c, p);
  return { resumen: `${p.nombre} se desinvoca y vuelve con los suyos.` };
}

function quitarInvocacion(c: Combate, p: Participante): void {
  c.participantes = c.participantes.filter((x) => x !== p);
  const inv = p.invocador ? buscarParticipante(c, p.invocador) : undefined;
  if (inv) inv.mantenidas = inv.mantenidas.filter((m) => m.id !== ID_INVOCACION(p.nombre));
}

/** Se desinvocan a 0 de Vida o cuando el invocador ya no las mantiene (sin Chakra, inconsciente o fuera). */
export function retirarInvocaciones(c: Combate): string[] {
  const avisos: string[] = [];
  for (const p of c.participantes.filter((x) => x.invocador)) {
    const inv = buscarParticipante(c, p.invocador!);
    const mantenida = inv?.mantenidas.some((m) => m.id === ID_INVOCACION(p.nombre));
    if (p.vida <= 0) avisos.push(`${p.nombre} llega a 0 de Vida y se desinvoca.`);
    else if (!inv || !mantenida || estaInconsciente(inv)) avisos.push(`${p.nombre} se desinvoca: ${p.invocador} ya no puede mantenerla.`);
    else continue;
    quitarInvocacion(c, p);
  }
  return avisos;
}

// ---------------------------------------------------------------------------
// Resistencias (Ivan, 14-12-2026)
// ---------------------------------------------------------------------------

/** Ninjutsu elemental: las técnicas de los documentos de elementos y las de clan con elemento («Hyoton», «Shakuton»…). */
export function esElemental(t: Pick<TecnicaLanzada, "naturaleza" | "elemento">): boolean {
  return elementoLanzada(t) !== "";
}
/** Elemento de una técnica lanzada, sin tildes («katon», «hyoton»…); "" si no tiene. */
export function elementoLanzada(t: Pick<TecnicaLanzada, "naturaleza" | "elemento">): string {
  return normal(t.elemento ?? (/ton\b/i.test(t.naturaleza) ? t.naturaleza : "")).trim();
}

/** Golpe de Bukijutsu: la técnica lo es o va con armas. */
export const esBukijutsu = (t: Pick<TecnicaLanzada, "id" | "naturaleza" | "arma">) => !!t.arma || /bukijutsu/.test(normal(t.naturaleza)) || /^BUKI\d/.test(t.id);

/** Arma empuñada o arrojada con la que golpea. «Todas las armas son arrojadas o empuñadas» (Ivan, 17-12-2026). Usar solo herramientas no es un arma. */
export function modoArmaDe(t: Pick<TecnicaLanzada, "id" | "naturaleza" | "arma" | "proyectil">): ModoArma | null {
  if (t.proyectil) return "arrojadiza";
  if (t.arma) return t.arma;
  if (t.id === "BUKI003R" || !esBukijutsu(t)) return null;
  return /^BUKI(002R|20\dE)$/.test(t.id) ? "arrojadiza" : "empuñada";
}

/** Cortes y clavadas: lo que hace Sangrado, las técnicas que cortan o perforan (cortes.ts) y las armas que se clavan (Ivan, 17-12-2026). */
export const cortaOClava = (t: Pick<TecnicaLanzada, "id" | "nombre" | "efectos" | "clava">) =>
  !!t.clava || TECNICAS_QUE_CORTAN.has(t.id) || VARIANTE_QUE_CORTA.test(t.nombre) || valorDe(t.efectos, /^de sangrado$/) > 0;

const RESISTE: Record<"veneno" | "sangrado" | "katon" | "bukijutsu" | "cortes", RegExp> = {
  bukijutsu: /^de resistencia a bukijutsu$/,
  cortes: /^de resistencia a cortes y clavadas$/,
  katon: /^de resistencia a katon$/,
  veneno: /^de resistencia al veneno$/,
  sangrado: /^de resistencia al sangrado$/,
};

/** Resistencia al Veneno o al Sangrado: la de su ficha más la de sus técnicas mantenidas. */
export function resistenciaA(p: Participante, que: "veneno" | "sangrado"): number {
  return (p.resistencias?.[que] ?? 0) + p.mantenidas.reduce((s, m) => s + valorDe(m.efectos ?? [], RESISTE[que]), 0);
}

/**
 * «Resistencia al Veneno» resta al Daño por Turno de veneno y «Resistencia al
 * Sangrado» al valor del Sangrado antes de mirar su Intensidad (normas 14).
 */
export function conResistencias(p: Participante, efectos: EfectoActivo[], t: Pick<TecnicaLanzada, "nombre">): EfectoActivo[] {
  const rv = resistenciaA(p, "veneno");
  const rs = resistenciaA(p, "sangrado");
  if (!rv && !rs) return efectos;
  const res: EfectoActivo[] = [];
  for (const e of efectos) {
    if (rv && e.nombre === "Daño por Turno" && (e.veneno || /doku|veneno/i.test(t.nombre))) {
      const valor = e.valor - rv;
      if (valor > 0) res.push({ ...e, valor });
      continue;
    }
    if (rs && e.nombre === "Sangrado") {
      const valor = e.valor - rs;
      const nivel = nivelIntensidad(valor);
      if (nivel) res.push({ ...e, valor, nivel });
      continue;
    }
    res.push(e);
  }
  return res;
}

/** Resistencias de la ficha (pasivas) a partir de sus efectos ya calculados. */
export function resistenciasDeFicha(efectos: EfectoCalculado[]): Participante["resistencias"] {
  const veneno = valorDe(efectos, RESISTE.veneno);
  const sangrado = valorDe(efectos, RESISTE.sangrado);
  const katon = valorDe(efectos, RESISTE.katon);
  const bukijutsu = valorDe(efectos, RESISTE.bukijutsu);
  const cortes = valorDe(efectos, RESISTE.cortes);
  const r = { ...(veneno ? { veneno } : {}), ...(sangrado ? { sangrado } : {}), ...(katon ? { katon } : {}), ...(bukijutsu ? { bukijutsu } : {}), ...(cortes ? { cortes } : {}) };
  return Object.keys(r).length ? r : undefined;
}
