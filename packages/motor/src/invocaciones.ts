/**
 * Invocaciones en combate (tecnicas-invocaciones.md, «Reglas generales de las
 * invocaciones» y la tabla de «Estadísticas» de cada familia; decisión de Ivan,
 * 14-12-2026: que las lleve el motor).
 *
 * - Las normales (pequeña, mediana, grande) no tienen ficha: usan los atributos
 *   del invocador y la tabla de su familia (Vida en % de la del invocador,
 *   Velocidad y Sigilo con su ajuste, daño de sus golpes, veneno…).
 * - Los jefes (Fukasaku, Katsuyu, Enma…) luchan con su ficha de
 *   personajes-del-mundo.md, sección 6, y gastan el Chakra del invocador.
 * - Actúan en el turno del invocador con una de sus 3 acciones; el invocador
 *   paga el mantenimiento cada turno. Se desinvocan a 0 de Vida o cuando el
 *   invocador no puede mantenerlas.
 */
import type { Atributos, Cuerpo } from "./atributos.js";
import { calcularFormula, type Atr, type EfectoCalculado } from "./pasivas.js";

export type TamanoInvocacion = "pequeño" | "mediano" | "grande";
export const TAMANOS_INVOCACION: TamanoInvocacion[] = ["pequeño", "mediano", "grande"];

export interface EstadisticasInvocacion {
  /** % de la Vida máxima del invocador. */
  vida: number;
  /** Lo que suma o resta a la Velocidad y al Sigilo del invocador. */
  velocidad: number;
  sigilo: number;
  acciones: string;
  /** Fórmula del daño de sus golpes y su tipo («de Daño» o «de Lesión»). */
  daño: { formula: string; tipo: string } | null;
  /** «+ sangrado» (huargo): fórmula de la fila Sangrado (Intensidad, normas 14). */
  sangrado: string | null;
  veneno: { formula: string; turnos: number } | null;
  /** Babosas: «−[MDESx1] Velocidad» al rival. */
  efecto: { formula: string; estadistica: string } | null;
  /** Tortugas: Resistencia del caparazón. */
  caparazon: string | null;
  mantener: number;
  invocar: number;
}

export interface FamiliaInvocacion {
  /** «Gama», «Serpientes»… (título de la sección). */
  nombre: string;
  /** Código del ID («GA» de INGA101B). */
  codigo: string;
  /** ID del jutsu base (Kuchiyose). */
  base: string;
  /** Efecto del jutsu base: «[MCCKx1] de Vida de la invocación». */
  vidaExtra: string | null;
  tamanos: Record<TamanoInvocacion, EstadisticasInvocacion>;
  /** Jefes de la familia: especialidad que los invoca. */
  jefes: { nombre: string; id: string; coste: number; porTurno: number }[];
}

const normal = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

/** «la del invocador −2», «+3», «−0», «0» → número. */
function ajuste(celda: string): number {
  const m = /([+−-])\s*(\d+)/.exec(celda);
  if (!m) return 0;
  return (m[1] === "+" ? 1 : -1) * Number(m[2]);
}

const primerEntero = (celda: string) => Number(/\d+/.exec(celda)?.[0] ?? 0);
const formulaDe = (celda: string) => /\[[^\]]+\]/.exec(celda)?.[0] ?? null;

function estadisticas(filas: Map<string, string[]>, i: number): EstadisticasInvocacion {
  const celda = (clave: RegExp) => {
    for (const [k, v] of filas) if (clave.test(k)) return v[i] ?? "";
    return "";
  };
  const dañoTxt = celda(/^dano/);
  const fd = formulaDe(dañoTxt);
  const venenoTxt = celda(/^veneno/);
  const fv = formulaDe(venenoTxt);
  const efectoTxt = celda(/^efecto/);
  const fe = formulaDe(efectoTxt);
  const est = /(velocidad|destreza|fuerza|sigilo)/i.exec(efectoTxt)?.[1];
  return {
    vida: primerEntero(celda(/^vida/)),
    velocidad: ajuste(celda(/^velocidad/)),
    sigilo: ajuste(celda(/^sigilo/)),
    acciones: celda(/^acciones/),
    daño: fd ? { formula: fd, tipo: /de lesi[oó]n/i.test(dañoTxt) ? "de Lesión" : "de Daño" } : null,
    sangrado: formulaDe(celda(/^sangrado/)),
    veneno: fv ? { formula: fv, turnos: Number(/(\d+)\s*turnos?/.exec(venenoTxt)?.[1] ?? 3) } : null,
    efecto: fe && est ? { formula: fe, estadistica: est[0]!.toUpperCase() + est.slice(1).toLowerCase() } : null,
    caparazon: formulaDe(celda(/^caparazon/)),
    mantener: primerEntero(celda(/^(mantener|chakra para mantener)/)),
    invocar: primerEntero(celda(/^(invocar|coste de invocacion)/)),
  };
}

/** Lee las 12 familias de tecnicas-invocaciones.md. */
export function leerFamilias(texto: string): FamiliaInvocacion[] {
  const res: FamiliaInvocacion[] = [];
  for (const sec of texto.split(/\n(?=## )/)) {
    const titulo = /^## (\S+)/.exec(sec)?.[1];
    const base = /\(([^()]*·\s*(IN([A-Z]{2})101B))\)/.exec(sec);
    const tabla = /### Estadísticas[^\n]*\n([\s\S]*?)(?=\n### |\n## |$)/.exec(sec)?.[1];
    if (!titulo || !base || !tabla) continue;
    const filas = new Map<string, string[]>();
    for (const l of tabla.split("\n")) {
      if (!l.startsWith("|") || /^\|\s*-/.test(l)) continue;
      const c = l.split("|").slice(1, -1).map((x) => x.trim());
      if (!c[0]) continue; // cabecera
      filas.set(normal(c[0]), c.slice(1));
    }
    const vidaExtra = new RegExp(`${base[2]}\\)[\\s\\S]*?\\*\\*Efecto:\\*\\*\\s*(\\[[^\\]]+\\]) de Vida de la invocaci`).exec(sec)?.[1] ?? null;
    const jefes: FamiliaInvocacion["jefes"] = [];
    // Cada técnica va de «- **» a la siguiente; los jefes llevan «Ficha propia».
    for (const t of sec.split(/\n(?=- \*\*)/)) {
      const m = /^- \*\*Kuchiyose: ([^*]+)\*\* \([^()]*?(\d+) de Chakra y (\d+) por turno · (IN[A-Z]{2}\d{3}E)\)/.exec(t);
      if (m && /Ficha propia/.test(t.split(/\n(?=#)/)[0]!)) jefes.push({ nombre: m[1]!.trim(), coste: Number(m[2]), porTurno: Number(m[3]), id: m[4]! });
    }
    const tamanos = Object.fromEntries(TAMANOS_INVOCACION.map((t, i) => [t, estadisticas(filas, i)])) as Record<TamanoInvocacion, EstadisticasInvocacion>;
    res.push({ nombre: titulo, codigo: base[3]!, base: base[2]!, vidaExtra, tamanos, jefes });
  }
  return res;
}

/** Familia por nombre («Gama», «Lobos»…), código («GA») o ID de alguna de sus técnicas. */
export function buscarFamilia(familias: FamiliaInvocacion[], clave: string): FamiliaInvocacion | undefined {
  const c = normal(clave);
  return familias.find((f) => normal(f.nombre) === c || f.codigo.toLowerCase() === c || c.startsWith(`in${f.codigo.toLowerCase()}`));
}

// ---------------------------------------------------------------------------
// Mejoras de la rama 1 que cambian a la invocación (patrones, como en pasivas.ts)
// ---------------------------------------------------------------------------

/**
 * Bonos de las mejoras a la invocación. Un solo patrón para todas las familias:
 * «+5% de Vida a la invocación», «[MCCKx1] de Resistencia de la invocación»,
 * «+[MCCKx1] de Daño de los lobos / de las aves / de la invocación»,
 * «+[MDESx1] de Velocidad de la invocación», «+[MCCKx1] de veneno de las
 * salamandras», «+[MCCKx1] de Resistencia al caparazón». Las que son de otra
 * técnica («del guerrero», «del bastón», «de la cúpula») no cuentan aquí.
 */
export interface BonosInvocacion {
  vidaPct: number;
  resistencia: number;
  daño: number;
  velocidad: number;
  veneno: number;
  caparazon: number;
}

const BONO_INVOCACION =
  /^\+?\s*(\[[^\]]+\]|\d+%?)\s*de (vida|resistencia|dano|velocidad|veneno) (?:a la invocacion|de la invocacion|de los \S+|de las \S+|al caparazon)$/;
const DE_OTRA = /(del guerrero|del baston|de la cupula)$/;

/** Lo que una mejora suma a la invocación, o null si no es de la invocación. */
export function bonoDeMejora(efecto: string, atr: Atr): Partial<BonosInvocacion> | null {
  const e = normal(efecto).replace(/\s+/g, " ");
  if (DE_OTRA.test(e)) return null;
  const m = BONO_INVOCACION.exec(e);
  if (!m) return null;
  const crudo = m[1]!;
  const pct = crudo.endsWith("%");
  const v = pct ? Number(crudo.slice(0, -1)) : crudo.startsWith("[") ? formulaInvocacion(/\[[^\]]+\]/.exec(efecto)![0], atr) : Number(crudo);
  if (v === null || Number.isNaN(v)) return null;
  const que = m[2]!;
  if (que === "vida") return pct ? { vidaPct: v } : null;
  if (que === "resistencia") return /caparazon$/.test(e) ? { caparazon: v } : { resistencia: v };
  if (que === "dano") return { daño: v };
  if (que === "velocidad") return { velocidad: v };
  return { veneno: v };
}

/** Desbloqueo de tamaño de una mejora («Invocación mediana», «Huargo», «Quiróptero Mayor», «Gorila»). */
export function tamanoQueDesbloquea(efecto: string): TamanoInvocacion | null {
  const e = normal(efecto);
  if (!e.startsWith("desbloquea")) return null;
  return /\(requiere/.test(e) ? "grande" : /median[oa]/.test(e) ? "mediano" : null;
}

export function sumarBonos(lista: Partial<BonosInvocacion>[]): BonosInvocacion {
  const b: BonosInvocacion = { vidaPct: 0, resistencia: 0, daño: 0, velocidad: 0, veneno: 0, caparazon: 0 };
  for (const x of lista) for (const k of Object.keys(x) as (keyof BonosInvocacion)[]) b[k] += x[k] ?? 0;
  return b;
}

// ---------------------------------------------------------------------------
// La invocación como luchador
// ---------------------------------------------------------------------------

export interface DatosInvocacion {
  familia: string;
  tamano: TamanoInvocacion | null;
  /** Jefe: su nombre. */
  jefe?: string;
  /** Golpe de la tabla, ya calculado (normales, y jefes cuya ficha lo dice). */
  golpe?: EfectoCalculado[];
  /** Resistencia del caparazón (tortugas) al usar esa acción. */
  caparazon?: number;
  /** Árboles con los que lanza técnicas (jefes) o «invocaciones» (normales). */
  arboles: string[];
  /** Su ficha tiene el Abrazo (Hebi Hime): agarra, muerde y asfixia. */
  abrazo?: boolean;
  /** Espíritu (Kuma Kutsemono, oso-fantasma.ts): su otro ataque y a qué es inmune. */
  mordisco?: EfectoCalculado[];
  fantasma?: true;
  /** Ser que crea una técnica de clan (seres.ts): cuál, su nombre en ella y lo que suman las mejoras a sus golpes. */
  ser?: { id: string; clase: string; variante?: string; mantenida: boolean; extra?: EfectoCalculado[] };
  ordenes?: string[];
  tecnicas?: string[];
  /** Órdenes que ha cumplido este turno. */
  mandado?: number;
  /** Turnos que le quedan. */
  turnos?: number;
  /** Su Vida cuenta golpes, no puntos. */
  porGolpes?: true;
  vuela?: true;
  /** Metros por segundo, si no son los de su Velocidad. */
  metros?: number;
  soloEsteTurno?: true;
  /** Metros que puede separarse de su dueño. */
  hasta?: number;
  sinArrojadizas?: true;
  /** Acciones suyas por turno; con ellas gasta también su propio Chakra (Shishi Dojo). */
  acciones?: number;
  /** Ninken de un Inuzuka (ninken.ts): su tamaño, y si está transformado en su copia o fundido con él. */
  ninken?: { tamano?: "pequeño" | "mediano" | "grande"; copia?: true; fundido?: true; /** Yoshi No Ko: va unido a su dueño. */ unido?: true; /** El olor que sigue (rastro.ts). */ rastro?: { de: string; listo: number }; /** A quiénes ha mordido: conserva su olor. */ mordidos?: string[]; /** A quiénes ha marcado con Shuryō Mark (rastro.ts). */ marcados?: string[]; /** Con Shuryō Mark, la gente con la que su dueño ya ha tratado: recuerda su olor. */ conoce?: string[]; /** Su mejora de Ōkami No Alfa (alfa.ts). */ alfa?: "velocidad" | "sangrado" | "rastreo" | "mandibula" | "aguante" };
  /** Clon sólido (clones.ts): la técnica que lo creó y lo que diga su texto. */
  clon?: { id: string; /** Veces que se rehace. */ rehace?: number; /** Golpes físicos que aguanta. */ golpes?: number; alDeshacerse?: { que: string; efectos: EfectoCalculado[]; /** Sin radio, solo a quien lo deshace de cerca. */ radio?: number; /** También a los de su bando, menos a su dueño. */ atodos?: true }; /** Bunshin Meisō: puntos de chakra natural reunidos. */ medita?: { puntos: number; tope: number; porTurno: number } };
}

export interface InvocacionCalculada {
  vidaMax: number;
  cuerpo: Cuerpo;
  /** Resistencia [X] de la invocación: para el daño antes que la Vida (normas 14). */
  resistencia: number;
  golpe: EfectoCalculado[];
  coste: number;
  porTurno: number;
  datos: DatosInvocacion;
}

const atrDe = (a: Atributos): Atr => ({ FUE: a.FUE, DES: a.DES, CCK: a.CCK, INT: a.INT });

/**
 * Números de una invocación normal: Vida = % de la Vida máxima del invocador
 * (+ los % de las mejoras) + el efecto del jutsu base; el cuerpo del invocador
 * con el ajuste de Velocidad y Sigilo; el golpe de su tamaño con el veneno o el
 * efecto de la tabla y los bonos de las mejoras.
 */
export function calcularInvocacion(
  f: FamiliaInvocacion,
  tamano: TamanoInvocacion,
  invocador: { atributos: Atributos; cuerpo: Cuerpo; vidaMax: number },
  bonos: BonosInvocacion,
): InvocacionCalculada {
  const s = f.tamanos[tamano];
  const atr = atrDe(invocador.atributos);
  const extra = f.vidaExtra ? (calcularFormula(f.vidaExtra.slice(1, -1), atr) ?? 0) : 0;
  const vidaMax = Math.floor((invocador.vidaMax * (s.vida + bonos.vidaPct)) / 100) + extra;
  const cuerpo: Cuerpo = {
    ...invocador.cuerpo,
    velocidad: Math.max(1, invocador.cuerpo.velocidad + s.velocidad + bonos.velocidad),
    sigilo: Math.max(1, invocador.cuerpo.sigilo + s.sigilo),
  };
  const golpe: EfectoCalculado[] = [];
  if (s.daño) {
    const v = (formulaInvocacion(s.daño.formula, atr) ?? 0) + bonos.daño;
    golpe.push({ valor: v, tipo: s.daño.tipo });
    // Ivan (14-12-2026): «+ sangrado» aplica el efecto Sangrado con la fila Sangrado de la tabla.
    if (s.sangrado) golpe.push({ valor: formulaInvocacion(s.sangrado, atr) ?? 0, tipo: "de Sangrado" });
  }
  if (s.veneno) {
    const v = (formulaInvocacion(s.veneno.formula, atr) ?? 0) + bonos.veneno;
    golpe.push({ valor: v, tipo: `de Daño por Turno (veneno, ${s.veneno.turnos} turnos)` });
  }
  if (s.efecto) golpe.push({ valor: formulaInvocacion(s.efecto.formula, atr) ?? 0, tipo: `de Reducción de ${s.efecto.estadistica}` });
  const caparazon = s.caparazon ? (formulaInvocacion(s.caparazon, atr) ?? 0) + bonos.caparazon : undefined;
  return {
    vidaMax,
    cuerpo,
    resistencia: bonos.resistencia,
    golpe,
    coste: s.invocar,
    porTurno: s.mantener,
    datos: {
      familia: f.nombre,
      tamano,
      golpe,
      ...(caparazon !== undefined ? { caparazon } : {}),
      arboles: ["invocaciones"],
    },
  };
}

/** «[MFUEx1/2]» (babosa pequeña) es la mitad de [MFUEx1]. */
export function formulaInvocacion(formula: string, atr: Atr): number | null {
  const f = formula.replace(/^\[|\]$/g, "").replace(/\s+/g, "");
  const mitad = /^(M[A-Z]{3})x1\/2$/.exec(f);
  if (mitad) return Math.floor((calcularFormula(`${mitad[1]}x1`, atr) ?? 0) / 2);
  return calcularFormula(f, atr);
}

// ---------------------------------------------------------------------------
// Jefes: su ficha de personajes-del-mundo.md (sección 6)
// ---------------------------------------------------------------------------

export interface FichaJefe {
  nombre: string;
  atributos: Atributos;
  cuerpo: Cuerpo;
  /** Árboles de su ficha («Suiton», «Fuuton»…); los Senpō, en tecnicas-senjutsu.md. */
  arboles: string[];
  /** «Detalle de árboles»: ramas, mejoras y especialidades. */
  detalle: ArbolJefe[];
  /** «Técnicas propias» de su ficha: las de su familia que sabe lanzar. Vacío si no las dice. */
  propias: string;
  /** Su ficha le da también «los ataques de» la invocación grande de su familia. */
  golpeGrande: boolean;
  /** Metros que mide según su «Aspecto». */
  altura?: number;
}

export interface ArbolJefe {
  arbol: string;
  ramas: { rama: number; nivel: number; mejoras: "todas" | string[] }[];
  especialidades: string[];
}

/** «- **Doton** (base: Doton): rama 1 (…) a nivel 3 (las 6 mejoras); … Especialidades: A, B.» */
function arbolDeJefe(linea: string): ArbolJefe | null {
  const m = /^\s*- \*\*([^*]+)\*\* \(base:[^)]*\): (.+?)\. Especialidades: (.+?)\.?\s*$/.exec(linea);
  if (!m) return null;
  const ramas = [...m[2]!.matchAll(/rama (\d) \([^)]*\) a nivel (\d)(?: \(las 6 mejoras\)|: ([^;]+))?/g)].map((r) => ({
    rama: Number(r[1]),
    nivel: Number(r[2]),
    mejoras: r[3] ? r[3].split(",").map((x) => x.trim()) : ("todas" as const),
  }));
  return { arbol: m[1]!.trim(), ramas, especialidades: m[3]!.split(",").map((x) => x.trim()) };
}

export function fichasDeJefes(texto: string): FichaJefe[] {
  const ini = texto.indexOf("## 6. Sabios invocados");
  if (ini < 0) return [];
  const fin = texto.indexOf("\n## ", ini + 5);
  const bloque = texto.slice(ini, fin < 0 ? undefined : fin);
  const res: FichaJefe[] = [];
  for (const f of bloque.split(/\n(?=#### )/).slice(1)) {
    const nombre = /^#### (.+)$/m.exec(f)?.[1]?.trim();
    const atr = /\| Atributos \| FUE (\d+).*?DES (\d+).*?CCK (\d+).*?INT (\d+)/.exec(f);
    const cue = /\| Cuerpo[^|]*\| Salud (\d+) · Velocidad (\d+) · Tenketsu (\d+) · Sigilo (\d+)/.exec(f);
    if (!nombre || !atr || !cue) continue;
    const detalle = f.split("\n").map(arbolDeJefe).filter((x): x is ArbolJefe => !!x);
    const propias = /^- \*\*Técnicas propias:\*\* (.+)$/m.exec(f)?.[1]?.trim() ?? "";
    const mide = /^\| Aspecto \|[^|]*?\b(\d+(?:,\d+)?) m\b/m.exec(f)?.[1];
    res.push({
      nombre,
      ...(mide ? { altura: Number(mide.replace(",", ".")) } : {}),
      atributos: { FUE: +atr[1]!, DES: +atr[2]!, CCK: +atr[3]!, INT: +atr[4]! },
      cuerpo: { salud: +cue[1]!, velocidad: +cue[2]!, tenketsu: +cue[3]!, sigilo: +cue[4]! },
      arboles: detalle.map((x) => x.arbol),
      detalle,
      propias: propias.replace(/,? además de los ataques de .+$/, "").replace(/\.$/, ""),
      golpeGrande: /además de los ataques de un|y los de un huargo/.test(propias),
    });
  }
  return res;
}

/** Técnica que quiere lanzar una invocación, leída de los docs. */
export interface TecnicaDeInvocacion {
  id: string;
  nombre: string;
  /** «elemento-suiton», «tecnicas-invocaciones»… */
  documento: string;
  /** Árbol dentro de un documento compartido: «Taijutsu», «Gama», «Senjutsu (Gama)». */
  arbol?: string | null;
  rama?: number | null;
  /** Nombres de las mejoras de rama que aplica. */
  mejoras?: string[];
}

/** «Kuchiyose: Taka No Jutsu» → «taka no jutsu» (las fichas lo escriben sin «Kuchiyose:»). */
const nombrePropia = (n: string) => normal(n).replace(/^kuchiyose: /, "");

/**
 * ¿Puede la invocación lanzar esa técnica? (Ivan, 14 y 16-12-2026: las técnicas
 * van asociadas a su ficha.)
 * - Jefes: las ramas, mejoras y especialidades de su ficha, sus «Técnicas propias»
 *   (las de su familia que nombra) y los Senpō de su familia.
 * - Normales: las del árbol de invocación de su familia.
 */
export function motivoTecnicaDeInvocacion(d: DatosInvocacion, t: TecnicaDeInvocacion, jefe?: FichaJefe): string | null {
  const doc = normal(t.documento).replace(/\.md$/, "");
  const arbol = normal(t.arbol ?? "");
  const deSuFamilia = doc === "tecnicas-invocaciones" && arbol === normal(d.familia);
  if (d.clon || d.ninken) return null; // las de su dueño (clones.ts, motivoTecnicaDeClon)
  if (d.ser) return d.tecnicas?.includes(t.id) ? null : d.tecnicas ? "Solo lanza " + d.tecnicas.join(" y ") + "." : "No lanza técnicas: ataca con invocacion «atacar» y ataque (" + (d.ordenes ?? []).join(", ") + ").";
  if (!d.jefe) return deSuFamilia ? null : "Una invocación sin ficha solo lanza técnicas de su árbol de invocación (" + d.familia + ").";
  if (!jefe) return "No encuentro la ficha de " + d.jefe + " en personajes-del-mundo.md.";
  const no = (por: string) => d.jefe + " lucha con su ficha: " + por;
  const tiene = jefe.arboles.join(", ") + (jefe.propias ? "; propias: " + jefe.propias : "") + "; y los Senpō de " + d.familia;
  // Ivan (16-12-2026): los jefes no tienen mejoras en sus técnicas propias ni en sus Senpō.
  if ((doc === "tecnicas-senjutsu" || doc === "tecnicas-invocaciones") && t.mejoras?.length) {
    return no("no tiene mejoras en sus técnicas propias ni en sus Senpō; lánzala sin mejoras.");
  }
  if (doc === "tecnicas-senjutsu") {
    return arbol === normal("Senjutsu (" + d.familia + ")") ? null : no("del Senjutsu solo tiene los Senpō de " + d.familia + ".");
  }
  if (doc === "tecnicas-invocaciones") {
    const n = nombrePropia(t.nombre);
    const suya = deSuFamilia && !/101B$/.test(t.id) && normal(jefe.propias).split(/, | y |[;.(]/).some((x) => x.trim() === n);
    return suya ? null : no("«" + t.nombre + "» no está en sus técnicas propias. Tiene: " + tiene + ".");
  }
  const a = jefe.detalle.find((x) =>
    doc === "tecnicas-academia" ? normal(x.arbol) === arbol || (normal(x.arbol) === "defensa" && /^defens/.test(arbol)) : doc === "elemento-" + normal(x.arbol),
  );
  if (!a) return no("«" + t.nombre + "» no es de sus árboles. Tiene: " + tiene + ".");
  if (/E$/.test(t.id) && !a.especialidades.some((x) => normal(x) === normal(t.nombre))) {
    return no("no tiene la especialidad «" + t.nombre + "». De " + a.arbol + " tiene: " + a.especialidades.join(", ") + ".");
  }
  if (!t.rama) return null;
  const rama = a.ramas.find((x) => x.rama === t.rama);
  // La academia conoce sus tres ramas (normas 10); en el resto hace falta tenerla.
  if (!rama && doc !== "tecnicas-academia") return no("no tiene la rama " + t.rama + " de " + a.arbol + ".");
  if (rama?.mejoras === "todas") return null;
  const quedan = (rama?.mejoras ?? []).map(normal);
  for (const m of t.mejoras ?? []) {
    const k = quedan.indexOf(normal(m));
    if (k < 0) return no("no tiene la mejora «" + m + "» de la rama " + t.rama + " de " + a.arbol + ". Tiene: " + (rama?.mejoras ?? []).join(", ") + ".");
    quedan.splice(k, 1);
  }
  return null;
}
