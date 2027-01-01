/**
 * Lector de las tablas (Ivan, 31-12-2026: «que el motor lea su documento, no el que describe»).
 * De aquí salen el Chakra, el nivel, el cooldown, las acciones, las mejoras y los números de cada
 * técnica pasada a tablas; el texto de docs/ solo lo leen el jugador y el narrador.
 *
 * Una técnica sin tabla devuelve null y el motor sigue leyendo su texto, como siempre.
 * Sin imports del combate: lo cargan archivos que se importan entre sí (arranque.test.ts).
 */
import { ENTABLADO } from "./entablado.js";
import { entendida } from "./momento.js";
import { BUKIJUTSU } from "./bukijutsu.datos.js";
import { OBJETOS } from "./objetos.datos.js";
import { TAIJUTSU } from "./taijutsu.datos.js";
import type { FilaTabla, MejoraTabla, SeccionTabla, TecnicaTabla } from "./tipos.js";

/** Cada árbol: el principio de sus IDs, sus secciones y en qué sitio de la ficha va cada mejora de la tabla. */
const ARBOLES: { codigo: string; secciones: SeccionTabla[]; orden: Record<number, number[]> }[] = [
  // La ficha guarda la mejora por su sitio (0 a 5) en tecnicas-academia.md, y ahí la rama 3 lleva antes las de comparativa.
  { codigo: "TAIJ", secciones: TAIJUTSU, orden: { 3: [3, 4, 5, 0, 1, 2] } },
  { codigo: "BUKI", secciones: BUKIJUTSU, orden: {} },
];

const TODAS = ARBOLES.flatMap((a) => a.secciones.flatMap((s) => s.tecnicas));
const POR_ID = new Map(TODAS.filter((t) => t.id).map((t) => [t.id, t]));

export const tecnicaDeTabla = (id: string): TecnicaTabla | null => POR_ID.get(id) ?? null;
export const accionDeTabla = (nombre: string): TecnicaTabla | null => TODAS.find((t) => !t.id && t.nombre === nombre) ?? null;
/** Las armas y herramientas; cómo se buscan, en objetos.ts. */
export const objetosDeTabla = (): TecnicaTabla[] => OBJETOS.flatMap((s) => s.tecnicas);
export const seccionesDeTabla = (de?: "taijutsu" | "bukijutsu" | "objetos"): SeccionTabla[] => (de ? { taijutsu: TAIJUTSU, bukijutsu: BUKIJUTSU, objetos: OBJETOS }[de] : [...ARBOLES.flatMap((a) => a.secciones), ...OBJETOS]);

// ---- Un efecto ----

export interface EfectoLeido {
  /** «+» suma y «−» resta; sin signo, lo que hace el verbo. */
  signo: "+" | "−" | null;
  /** Lo de dentro de los corchetes: «MDESx1», «FUE/2», «más de 35». */
  formula: string | null;
  /** Sin el signo ni los corchetes: «de Vida», «a su comparativa», «Empuje», «Encadenar Golpe Rápido». */
  que: string;
}
/** «−[MFUEx2] de Vida», «Mareo [MFUEx1]», «Encadenar Golpe Rápido [1]», «Quitar Entablado». */
export function leerEfecto(texto: string): EfectoLeido {
  const m = /^([+−])?(.*?)\[([^\]]+)\](.*)$/.exec(texto.trim());
  if (!m) return { signo: null, formula: null, que: texto.trim() };
  return { signo: (m[1] as "+" | "−" | undefined) ?? null, formula: m[3]!.trim(), que: `${m[2]!.trim()} ${m[4]!.trim()}`.trim() };
}

/**
 * Los efectos que el motor sabe hacer y dónde. Una fila con otro no se queda sin hacer en silencio:
 * `tablas.test.ts` falla hasta que se añada aquí.
 */
export const QUIEN_LO_HACE: Record<string, string> = {
  "de Vida": "ataque.ts",
  "de Fuerza": "comparativas.ts",
  "a su comparativa": "entablar.ts",
  Avanzar: "entablar.ts y maniobras.ts (avanzarConElRival)",
  Entablar: "entablar.ts",
  Interrumpir: "golpes.ts",
  "Permitir Esquiva": "maniobras.ts (pararConUke)",
  "Permitir Bloqueo": "maniobras.ts (pararConUke)",
  "Permitir Golpe Rápido": "tecnicas.ts",
  "Encadenar Golpe Rápido": "maniobras.ts",
  "Encadenar Golpe Fuerte": "maniobras.ts (Ichi-Ni)",
  "Quitar cooldown de Golpe Rápido": "tecnicas.ts (finta)",
  "Sumar efectos de Golpe sigiloso": "golpes.ts",
  "Quitar Entablado": "entablar.ts (romperEntablado)",
  "Quitar Inmovilizado": "maniobras.ts (soltarConGolpe)",
  Empuje: "ataque.ts",
  Mareo: "ataque.ts",
  Lesión: "ataque.ts y maniobras.ts",
  Comparativa: "comparativas.ts",
  Inmovilización: "comparativas.ts y maniobras.ts (aguantarAgarre)",
  "Llevar consigo": "maniobras.ts (llevarAgarrados)",
  Derribar: "maniobras.ts (derribar)",
  "Acumular de Sellos": "entablar.ts",
  "Ahorrar acciones de Técnica + Sellos": "maniobras.ts (sinAccion)",
  "Extremidad incapacitada": "maniobras.ts (lesionar)",
  // Bukijutsu y sus objetos.
  "Daño adicional de Arma empuñada y Arma arrojada": "armas.ts",
  "Manejar armas": "armas.ts (caben)",
  "Cambiar Tamaño": "armas.ts",
  "de Nivel": "armas.ts",
  "Sumar efectos de Arma empuñada": "armas.ts",
  "Sumar efectos de Arma arrojada": "armas.ts",
  "Sumar efectos de Herramienta": "armas.ts",
  "de Sigilo": "armas.ts, golpes.ts, posiciones.ts, trampas.ts y herramientas.ts",
  "Golpe sigiloso": "golpes.ts",
  "Aumento de alcance": "armas.ts y maniobras.ts (hilo en el Agarre)",
  Sangrado: "armas.ts y ataque.ts",
  Chocar: "choque.ts",
  "Desviar Arma arrojada": "armas-turno.ts (chocarEnElAire)",
  "Encadenar Ataque Arrojadizo": "armas-turno.ts (Kage Shuriken)",
  "Quitar cooldown de Bukijutsu": "tecnicas.ts",
  "Permitir Sellos": "manos.ts",
  "Ahorrar acciones de Volver a empuñar": "armas-turno.ts (seSueltan)",
  "Ahorrar acciones de Herramienta": "herramientas.ts y remedios.ts",
  "Ahorrar acciones de Colocar una trampa": "trampas.ts",
  "Ahorrar acciones de Combinar objetos": "herramientas.ts",
  "Ahorrar acciones de Combinar sello e hilo": "herramientas.ts",
  "Usar objetos": "armas.ts (motivoCosas)",
  "Ocultar Herramienta": "sesion.ts (tirada_sigilo) y posiciones.ts",
  "Ocultar Hilo metálico": "herramientas.ts (descubrirHilo) y trampas.ts",
  "Ocultar Trampa": "trampas.ts (Trampa secreta)",
  Romper: "armas-turno.ts (romper) y herramientas.ts",
  "Unir Arma": "herramientas.ts",
  Resistencia: "escudos.ts",
  "Inmunidad a Arma": "escudos.ts",
  "Inmunidad a Ninjutsu + Elemental": "escudos.ts",
  "Encadenar Activar un objeto": "herramientas.ts (explota al llegar)",
  "Encadenar Sello explosivo": "cadena.ts",
  "Humo o Niebla": "herramientas.ts (soltarHumo)",
  Curación: "remedios.ts y pildoras.ts",
  "Salud Curada": "remedios.ts",
  "Recuperar Velocidad": "remedios.ts",
  "Quitar Sangrando": "remedios.ts",
  "Recuperar una estadística": "remedios.ts",
  Infección: "remedios.ts",
  "Recuperar Chakra": "pildoras.ts",
  "Permitir Bukijutsu": "trampas.ts",
  "Pegar Tetsubishi": "trampas.ts",
  "Renunciar a Movimiento": "manta.ts",
  "Renunciar a Ataque": "manta.ts",
};

// ---- Sus números ----

/** La fórmula de un efecto de esa técnica («Lesión» de TAIJ303E → «MFUEx1»). Si la tabla no lo trae, es un fallo nuestro: avisa. */
export function formulaDeTabla(id: string, que: string): string {
  for (const f of tecnicaDeTabla(id)?.efectos ?? []) {
    const e = leerEfecto(f["¿Qué efecto?"]);
    if (e.que === que && e.formula) return e.formula;
  }
  throw new Error(`La tabla de ${id} no tiene «${que}» con su número.`);
}

/** El número de una condición: «Con [7-MDES] de Sellos» → «7-MDES»; «Con [más de 35] de Lesión» → «más de 35». */
export function condicionDeTabla(id: string, de: string): string {
  for (const f of tecnicaDeTabla(id)?.efectos ?? []) {
    const m = new RegExp(`Con \\[([^\\]]+)\\] de ${de}`).exec(f["¿Cuándo?"]);
    if (m) return m[1]!;
  }
  throw new Error(`La tabla de ${id} no pide ninguna cantidad de ${de}.`);
}

const pregunta = (id: string, p: string): string | undefined => tecnicaDeTabla(id)?.preguntas[p];
const numero = (t: string | undefined): number => Number(/\d+/.exec(t ?? "")?.[0] ?? 0);

export const chakraDeTabla = (id: string): number => numero(pregunta(id, "¿Cuánto Chakra?"));
/** Acciones que gasta, o null si no tiene tabla. */
export const accionesDeTabla = (id: string): number | null => (tecnicaDeTabla(id) && pregunta(id, "¿Con qué técnica va?") !== "Herramienta" ? numero(pregunta(id, "¿Cuántas acciones?")) : null);
/** Cuánto espera al lanzarla: «1 turno» o «1 vez por turno». Sin nada de eso, o sin tabla, null. */
export function esperaDeTabla(id: string): "turno siguiente" | "este turno" | null {
  if (/^1 turno$/.test(pregunta(id, "¿Cooldown?") ?? "")) return "turno siguiente";
  return pregunta(id, "¿Cuántas veces?") === "1 vez por turno" ? "este turno" : null;
}

/** Su tabla dice «Ninguno» y «Sin tope»: se repite sin esperar. */
export const sinEsperaDeTabla = (id: string): boolean => pregunta(id, "¿Cooldown?") === "Ninguno" && pregunta(id, "¿Cuántas veces?") === "Sin tope";

/** Los datos del paréntesis de una técnica, como los da leerDatosTecnica. */
export function datosDeTabla(id: string): { nivel: string; activacion: number | null; porTurno: number | null } | null {
  const t = tecnicaDeTabla(id);
  if (!t) return null;
  const chakra = chakraDeTabla(id);
  const porTurno = numero(t.preguntas["¿Cuánto Chakra por turno?"]);
  // Una especialidad sin Chakra propio es una pasiva o va con otra: no se lanza sola.
  const sola = !/Especialidad/.test(t.preguntas["¿Qué es?"] ?? "");
  return { nivel: `Nivel ${t.preguntas["¿Qué nivel?"]!.toLowerCase()}`, activacion: chakra || sola ? chakra : null, porTurno: porTurno || null };
}

// ---- En la forma que ya usa el motor (pasivas.ts: efectosDe) ----

/** El estado que deja cada efecto con número, y cuánto: lo que sabe hacer `aplicarEfecto` (ataque.ts). */
const DEJA: Record<string, { da: string; hasta: string }> = { Sangrado: { da: "Sangrando", hasta: "Lo dice el estado" }, Lesión: { da: "Lesionado", hasta: "Lo dice el estado" }, Mareo: { da: "Mareado", hasta: "El combate" } };

/** «−[X] de Vida» → «[X] de Daño»; «+[1] a su comparativa» → «[1] de Comparativa en Entablar Taijutsu». null: no es un número que se sume. */
export function comoEfecto(f: Pick<FilaTabla, "¿Qué efecto?" | "¿Qué estado da?" | "¿Hasta cuándo?" | "¿A quién?">): string | null {
  const { signo, formula, que } = leerEfecto(f["¿Qué efecto?"]);
  if (!formula) return null;
  if (signo !== "+" && f["¿A quién?"] !== "Enemigos" && (que === "de Vida" || que === "Empuje" || que in DEJA)) throw new Error(`«${f["¿Qué efecto?"]}» a «${f["¿A quién?"]}»: el motor no sabe hacerlo.`);
  if (signo === "−" && que === "de Vida") return `[${formula}] de Daño`;
  if (signo === "+" && que === "a su comparativa") return `[${formula}] de Comparativa en Entablar Taijutsu`;
  if (signo === "+") return `[${formula}] ${que}`;
  if (que === "Usar objetos") return `[${formula}] de Herramienta o Arma extra`;
  if (que === "Aumento de alcance") return `[${formula}] de Rango`;
  if (que === "Comparativa") return `[${formula}] de Comparativa en Control Físico`;
  if (que === "Empuje") return `[${formula}] de Empuje`;
  const estado = DEJA[que];
  if (!estado) return null;
  // La Lesión y el Mareo son el estado que dejan: si la tabla no lo da, no hay nada que poner.
  if (f["¿Qué estado da?"] === "Ninguno") return null;
  if (f["¿Qué estado da?"] !== estado.da || f["¿Hasta cuándo?"] !== estado.hasta) throw new Error(`«${f["¿Qué efecto?"]}»: la tabla dice «${f["¿Qué estado da?"]}», «${f["¿Hasta cuándo?"]}» y el motor no sabe hacerlo.`);
  return `[${formula}] de ${que}`;
}

/** Lo que se aplica al usarla; lo de «Cada turno», «Al librarse»… lo hace el motor en su momento (momento.ts). */
const vaConElGolpe = (f: FilaTabla): boolean => /^(Al lanzarla|Al dar|Al dar limpio|Al cruzarse|Mientras dure)( \+|$)/.test(f["¿Cuándo?"]) && !/^Por cada/.test(f["¿Con qué matiz?"]);
/** Con «Rango», los metros a los que llega; con «Área», lo que cubre. El alcance del arma lo suma armas.ts. */
function metrosDelEfecto(t: TecnicaTabla): string[] {
  const alcance = (t.preguntas["¿Qué alcance tiene?"] ?? "").split(", ");
  const de = (p: string) => /^\[(.+?)( \+ alcance del arma)?\]$/.exec(t.preguntas[p] ?? "")?.[1];
  const [rango, radio] = [alcance.includes("Rango") ? de("¿Cuántos metros?") : undefined, alcance.includes("Área") ? de("¿Cuánto cubre?") : undefined];
  return [...(rango ? [`[${rango}] de Rango`] : []), ...(radio ? [`[${radio}] de Radio`] : [])];
}

/** La línea de efecto de una técnica: lo suyo y, si es uno de los tres golpes, su comparativa del estado Entablado. */
export function efectoDeTabla(id: string): string | null {
  const t = tecnicaDeTabla(id);
  if (!t) return null;
  const suyos = t.efectos.map((f) => entendida(t, f)).filter(vaConElGolpe).flatMap((f) => (/^Usar objetos/.test(f["¿Qué efecto?"]) ? [] : (comoEfecto(f) ?? [])));
  suyos.push(...metrosDelEfecto(t));
  const golpe = ENTABLADO.golpes.find((g) => g.id === id);
  if (golpe) suyos.push(`[${golpe.comparativa}] de Comparativa en Entablar Taijutsu`);
  return [...new Set(suyos)].join(", ");
}

/** Un efecto suelto de la tabla, en esa misma forma. */
export function parteDeTabla(id: string, que: string): string {
  const f = tecnicaDeTabla(id)?.efectos.find((x) => leerEfecto(x["¿Qué efecto?"]).que === que);
  const e = f && comoEfecto(f);
  if (!e) throw new Error(`La tabla de ${id} no tiene «${que}» con su número.`);
  return e;
}

const NOMBRE_DE_MEJORA: Record<string, string> = { "de Vida": "Daño", "a su comparativa": "Comparativa en entablar taijutsu", "de Fuerza": "Fuerza", "de Sigilo": "Sigilo", "Aumento de alcance": "Rango", "Usar objetos": "Herramienta o arma extra" };
const comoMejora = (m: MejoraTabla) => {
  const { formula, que } = leerEfecto(m["¿Qué efecto?"]);
  return { nombre: `[${formula}] ${NOMBRE_DE_MEJORA[que] ?? que}`, nivel: m.nivel === "Cero" ? "CERO" : m.nivel, coste: `${m.chakra} de Chakra`, efecto: (vaConElGolpe(m) && comoEfecto(m)) || "" };
};

/** Las seis mejoras de la rama de una técnica, cada una en su sitio de la ficha. */
export function mejorasDeTabla(id: string, rama: number | null): { indice: number; nombre: string; nivel: string; coste: string; efecto: string }[] | null {
  if (!rama || !tecnicaDeTabla(id)) return null;
  const arbol = ARBOLES.find((a) => id.startsWith(a.codigo));
  const seccion = arbol?.secciones.find((s) => s.rama === `Rama ${rama}`);
  if (!arbol || !seccion) return null;
  const seguidas = seccion.mejoras.flatMap((m) => Array.from({ length: Number(m.cuantas) }, () => comoMejora(m)));
  return seguidas.map((_, indice) => ({ indice, ...seguidas[arbol.orden[rama]?.[indice] ?? indice]! }));
}

/** Las especialidades que su tabla da por «Pasiva». */
export const pasivasDeTabla = (): string[] => TODAS.filter((t) => /^.{7}E$/.test(t.id) && t.preguntas["¿Cuánto dura?"] === "Pasiva").map((t) => t.id);
