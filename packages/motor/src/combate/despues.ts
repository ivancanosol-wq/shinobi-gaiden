/** Combate: despues (parte de combate.ts, dividido por mecánica el 19-12-2026). */
import { mudarPiel } from "./clanes-npc.js";
import type { ModoArma } from "../armas.js";
import { TECNICAS_QUE_CORTAN, VARIANTE_QUE_CORTA } from "../cortes.js";
import { calcularChakra, calcularVida, modificador, type Atributos, type Cuerpo } from "../atributos.js";
import { tirarDado, type Aleatorio } from "../dados.js";
import { calcularFormula, efectosDe, type Atr, type EfectoCalculado } from "../pasivas.js";
import { reglaEspecialidad, type CondicionEsp, type ReglaEspecialidad } from "../especialidades.js";
import type { DatosInvocacion, InvocacionCalculada, FichaJefe } from "../invocaciones.js";
import { expulsarInfeccion } from "./acciones.js";
import { curarToxina } from "./babas.js";
import { curarVirus } from "./virus.js";
import { BRAZO } from "./cuerpo-ajeno.js";
import { PARO, curarParo } from "./sapos-serpientes.js";
import { limpiarSinCausa } from "./sangre.js";
import { RESTA_LESION, contraataque, curar, efectosAlCuerpo, empujeDe } from "./ataque.js";
import { type Combate, type EfectoActivo, type Participante, type TecnicaLanzada } from "./base.js";
import { chakraRegenerado, comparativaPropia } from "./comparativas.js";
import { aumentoDeMantenida, cambiarTamano, claseBono, esDaño, nivelIntensidad, normal, partesDeMejora, reduccionDeteccionDe, tipoNoDaño, type NivelIntensidad } from "./preparar.js";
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
  /** Doku Outsu sin curar: los turnos que le quedaban hasta el paro cardíaco. */
  paro?: { turnos: number; tecnica: string };
}

/** Heridas → estadística de cuerpo que bajan (normas 14). */
export const ESTADISTICA_DE: Record<string, keyof Cuerpo> = { Sangrado: "salud", Lesión: "velocidad" };
export const GRAVEDAD: Record<NivelIntensidad, number> = { básico: 1, medio: 2, crítico: 3 };

/**
 * Normas 13.10: heridas de un participante al terminar el combate. Solo
 * Sangrado y Lesión sin duración fija; la Confusión se recupera sola y los
 * efectos con turnos, el Daño por Turno y los directos (Parálisis, Bloqueo,
 * Mareo) terminan con el combate. Con Gigante o Diminuto, vuelve antes a su
 * tamaño. Devuelve null si no le queda nada.
 */
export function secuelasDelCombate(p: Participante): Secuelas | null {
  if (p.tamano) cambiarTamano(p, null);
  const efectos = p.efectos.filter((e) => e.definitivo || (e.nivel && e.turnos === null && ESTADISTICA_DE[e.nombre])).map((e) => ({ ...e }));
  const veneno = p.vida > 0 ? p.efectos.find((e) => e.nombre === PARO) : undefined;
  const paro = veneno ? { paro: { turnos: veneno.valor, tecnica: veneno.tecnica ?? "" } } : {};
  if (!efectos.length && !veneno) return null;
  const resta: Partial<Cuerpo> = {};
  for (const e of efectos) {
    const k = ESTADISTICA_DE[e.nombre];
    if (!k) continue;
    const falta = p.cuerpo[k] - p.cuerpoActual[k];
    if (falta > 0) resta[k] = falta;
  }
  return { efectos, resta, ...paro };
}

/** Normas 13.10: entra en el siguiente combate de la misión con sus heridas. */
export function aplicarSecuelas(p: Participante, s: Secuelas | null | undefined): void {
  if (!s) return;
  for (const [k, v] of Object.entries(s.resta) as [keyof Cuerpo, number][]) p.cuerpoActual[k] = Math.max(0, p.cuerpoActual[k] - v);
  p.efectos.push(...s.efectos.map((e) => ({ ...e })));
  if (s.paro) p.efectos.push({ nombre: PARO, valor: s.paro.turnos, nivel: null, turnos: null, tecnica: s.paro.tecnica });
}

/** Texto corto de las heridas para el narrador y el jugador. */
export function textoSecuelas(s: Secuelas | null | undefined): string | null {
  if (!s) return null;
  const nombres: Record<keyof Cuerpo, string> = { salud: "Salud", velocidad: "Velocidad", tenketsu: "Tenketsu", sigilo: "Sigilo" };
  const restas = (Object.entries(s.resta) as [keyof Cuerpo, number][]).map(([k, v]) => `${nombres[k]} −${v}`);
  const heridas = s.efectos.map((e) => (e.nivel ? `${e.nombre} ${e.nivel}` : e.amputado ? `${e.nombre === BRAZO ? "un brazo amputado" : "una pierna amputada"} para siempre` : `${e.nombre} para el resto de la misión`)).join(", ");
  const paro = s.paro ? `el veneno de ${s.paro.tecnica} camino del corazón (${s.paro.turnos} turno${s.paro.turnos > 1 ? "s" : ""}: si no lo curan enseguida una técnica sanadora o un hospital, muere)` : "";
  return `${heridas}${restas.length ? ` (${restas.join(", ")})` : ""}${paro ? `${heridas || restas.length ? " y " : ""}${paro}` : ""}`;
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
  const curable = (k: keyof Cuerpo | undefined) => !!k && s.efectos.filter((e) => ESTADISTICA_DE[e.nombre] === k).every((e) => GRAVEDAD[e.nivel!] <= tope);
  const curadas = s.efectos.filter((e) => curable(ESTADISTICA_DE[e.nombre]));
  const sinCurar = s.efectos.filter((e) => !curable(ESTADISTICA_DE[e.nombre]!));
  const resta: Partial<Cuerpo> = {};
  for (const [k, v] of Object.entries(s.resta) as [keyof Cuerpo, number][]) {
    const queda = curable(k) ? 0 : k === "salud" ? v - Math.max(0, saludCurada) : v;
    if (queda > 0) resta[k] = queda;
  }
  // Cualquier cura médica corta el veneno de Doku Outsu.
  return { quedan: sinCurar.length || Object.keys(resta).length ? { efectos: sinCurar, resta } : null, curadas };
}

export function tratarSecuelas(s: Secuelas, t: Tratamiento) {
  const r = curarSecuelas(s, CURA_TRATAMIENTO[t]);
  // Un vendaje no llega al veneno de Doku Outsu.
  if (t === "vendaje" && s.paro) r.quedan = { ...(r.quedan ?? { efectos: [], resta: {} }), paro: s.paro };
  return r;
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

export const PV_POR_NIVEL: Record<NivelIntensidad, number> = { básico: 1, medio: 5, crítico: 10 };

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
  // Los números de un ser que saca la técnica (seres.ts).
  if (/ del ser$/.test(t)) return "ser";
  if (tipoNoDaño(tipo)) return / en (ataques|golpes) /i.test(tipo) ? "bono" : "contraataque";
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
export function aplicarCuracion(p: Participante, efectos: EfectoCalculado[], cierraGraves = false): { pv: number; salud: number; nivel: NivelIntensidad | null; curadas: string[] } {
  const c = curacionDe(efectos, p.cuerpoActual.salud);
  const pv = curar(p, c.pv);
  const saludAntes = p.cuerpoActual.salud;
  p.cuerpoActual.salud = Math.min(p.cuerpo.salud, p.cuerpoActual.salud + c.salud);
  const curadas: string[] = [];
  if (c.nivel) {
    // Saibou Haishutsu «cierra heridas graves», cure lo que cure.
    const tope = cierraGraves ? GRAVEDAD.crítico : GRAVEDAD[c.nivel];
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
  // Doku Outsu: la atención médica corta la parálisis y el paro cardíaco.
  if (c.nivel && curarParo(p)) curadas.push("veneno de Doku Outsu");
  // Jūyōna Kenshutsu: extrae la toxina.
  if (c.nivel && curarToxina(p)) curadas.push("toxina de la babosa");
  if (c.nivel && curarVirus(p)) curadas.push("virus de los murciélagos");
  // Koya Kahi (NAGA203E): se va con la piel, sea cual sea su Intensidad.
  curadas.push(...mudarPiel(p, efectos));
  // Kuroyuketsu: el sello se va al curarse el Sangrado.
  if (curadas.length && limpiarSinCausa(p).length) curadas.push("sello de sangre");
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
  for (const p of c.participantes.filter((x) => !x.esPJ && (!x.invocador || x.invocacion?.ninken))) {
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
