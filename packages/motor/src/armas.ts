/**
 * Armas y herramientas en una ofensiva (petición del usuario, 14-12-2026: «si
 * hay armas o herramientas también tienen que estar en el motor»). Referencia:
 * las tablas de Bukijutsu y de los objetos (docs/revision/motor; tablas/objetos.ts; Ivan, 1-1-2027). Lo que no
 * tiene tabla (las armas que crea una técnica, el Kōketsu) sigue leyéndose de sus efectos.
 *
 * El narrador dice qué objetos usa la técnica; el motor comprueba los límites
 * por Valor de Tamaño, suma el daño por tamaño del jutsu base de Bukijutsu y los
 * efectos con número de cada objeto, y dice cuánta munición se gasta. Lo que el
 * objeto dice sin número («Puede regresar al usuario») queda para el narrador.
 */
import { modificador } from "./atributos.js";
import { calcularFormula, efectosDe, type Atr, type EfectoCalculado } from "./pasivas.js";
import { comoEfecto, formulaDeTabla, leerEfecto, tecnicaDeTabla } from "./tablas/lector.js";
import { conMatiz, toca, tocan, type Condicion, type Situacion } from "./tablas/momento.js";
import { paresQuePide } from "./combate/armas-turno.js";
import { cubreObjeto, esArco as esArcoDeTabla, esCadena, esUnaDe, filasDeObjeto, metrosDeObjeto, objetoDeTabla, parDe, piezasDe, seClavaAlArrojar, tamanoDeObjeto, usosDeObjeto, type UsoDeObjeto } from "./tablas/objetos.js";
import type { FilaTabla } from "./tablas/tipos.js";
import type { ObjetoCatalogo } from "./tienda.js";
import { esBombaDeHumo, esGranada, esHilo, esSello } from "./combate/herramientas.js";

export const ID_ATAQUE_EMPUNADO = "BUKI001R";
export const ID_ATAQUE_ARROJADIZO = "BUKI002R";
export const ID_USO_HERRAMIENTAS = "BUKI003R";

/** BUKI101B: lo que suma cada arma por su Tamaño, en toda ofensiva con ella. */
export const dañoPorTamano = (tamano: number): string => `[${formulaDeTabla("BUKI101B", "Daño adicional de Arma empuñada y Arma arrojada").replace(" x Tamaño", `x${tamano}`)}] de Daño`;

export type ObjetoEnUso = Pick<ObjetoCatalogo, "nombre" | "categoria" | "tamano" | "efectos" | "uso"> & {
  /** En sus manos se usa de otra forma que la de su tabla: los senbon de un Yuki, la Nudillera de un Sarutobi (chakura-to.ts). */
  usoPropio?: true;
  /** Lo que se le ha roto en este combate: «Todo» o el nombre de un efecto (Romper). */
  roto?: readonly string[];
};

/** Cómo da el golpe: decide qué resistencias cuentan (a Armas, a Proyectiles). */
export type ModoArma = "empuñada" | "arrojadiza";

/**
 * Con qué se puede atacar (Ivan, 17-12-2026: «la misma arma puede ser empuñada o arrojada como un kunai, pero un
 * shuriken solo puede ser arrojado»): «¿Con qué técnica va?» de su tabla; sin ella, la línea «Uso».
 */
export function usosDe(o: Pick<ObjetoEnUso, "categoria" | "uso" | "usoPropio"> & { nombre?: string; tamano?: number }): { empunar: boolean; arrojar: boolean; taijutsu: boolean; canalizar: boolean } {
  const suyos = o.nombre && !o.usoPropio ? usosDeObjeto(o.nombre) : null;
  if (suyos) return suyos;
  const u = n(o.uso ?? (o.categoria === "empunadas" ? "Empuñar" : "Arrojar"));
  const empunar = /empunar/.test(u);
  return { empunar, arrojar: /arrojar/.test(u), taijutsu: /taijutsu/.test(u), canalizar: empunar && o.tamano === 3 };
}

/** Cada «Arco y Flechas» que se arroja es una flecha; empuñado, el arco (tablas/objetos.ts). */
const esArco = (o: Pick<ObjetoEnUso, "nombre">) => esArcoDeTabla(o.nombre);

/**
 * Solo se arrojan las armas arrojadizas y las flechas (Ivan, 25-12-2026). Los Sarutobi arrojan
 * además sus Nudilleras Kunai: lo dicen sus técnicas (Yaiba No Kiseki y siguientes).
 */
export const seArroja = (o: Pick<ObjetoEnUso, "nombre" | "categoria" | "uso" | "usoPropio">, sarutobi = false): boolean =>
  esArco(o) || (o.categoria === "arrojadizas" && usosDe(o).arrojar) || (sarutobi && /nudilleras? kunai/.test(n(o.nombre)));

/** El Tamaño que cuenta: el de su tabla (arrojado, el de la flecha y no el del arco). */
export const tamanoDe = (o: Pick<ObjetoEnUso, "nombre" | "tamano">, arrojando = false): 1 | 2 | 3 => tamanoDeObjeto(o.nombre, arrojando) ?? o.tamano;

/** Especialidades de Bukijutsu que cambian cuánto puede empuñar o arrojar. */
export const TOMEI_SOBI = "BUKI101E";
export const RYUHA_NO_CHUKEI = "BUKI102E";
export const SHURIKEN_KAGE_BUNSHIN = "BUKI201E";
/** Shuriken Kage Bunshin solo copia shurikens (Ivan, 22-12-2026); el Fūma Shuriken también lo es. */
export const seCopia = (tecnica: string, arma: string): boolean => tecnica !== SHURIKEN_KAGE_BUNSHIN || /shurikens?\b/i.test(arma);
export const KAGE_SHURIKEN = "BUKI202E";
const KOSHOKU_NO_SOJUTSU = "BUKI203E";
export const OGATA_NO_KIRYU = "BUKI103E";

/** Las técnicas que arrojan armas. */
const ARROJAN: readonly string[] = [ID_ATAQUE_ARROJADIZO, SHURIKEN_KAGE_BUNSHIN, KAGE_SHURIKEN];

const EXTRA = /^de herramienta o arma extra$/;
/** Las mejoras de Uso De Herramientas: cuántas cosas más caben en cada uso. */
export const cosasDeMas = (efectos: readonly EfectoCalculado[]): number => efectos.reduce((s, e) => s + (EXTRA.test(n(e.tipo).trim()) ? (e.valor ?? 0) : 0), 0);
/** Lo mismo con las mejoras elegidas en las ventanas del turno, por su nombre («1 de Herramienta o Arma extra»). */
export const extraDe = (mejoras: readonly { nombre: string }[]): number => mejoras.filter((m) => /herramienta o arma extra/.test(n(m.nombre))).length;
/** Uso De Herramientas: una herramienta por uso, o un arma con la que se le une, y una cosa más por mejora (Ivan, 25-12-2026). */
export function motivoCosas(objetos: readonly { arma: boolean }[], extra: number): string | null {
  const caben = (objetos.some((o) => o.arma) ? 2 : 1) + extra;
  return objetos.length > caben ? `Uso De Herramientas usa una herramienta cada vez, sola o unida a un arma, y una cosa más por cada mejora «Herramienta o arma extra»: aquí caben ${caben} (${ID_USO_HERRAMIENTAS}).` : null;
}

/** Uso De Herramientas con sellos explosivos y sin arma: se colocan, no se lanzan (combate/herramientas.ts, colocarSellos). */
export const soloColoca = (tecnica: string, objetos: readonly { nombre: string; arma: boolean }[]): boolean =>
  tecnica === ID_USO_HERRAMIENTAS && objetos.some((o) => esSello(o.nombre)) && !objetos.some((o) => o.arma);

/**
 * Por qué no puede ir así un sello explosivo suelto, o null: solo se lanza unido a un arma; suelto, se coloca
 * (Ivan, 25-12-2026). Con las técnicas de arrojar, lo mismo para las demás herramientas menos la bomba de humo.
 */
export function motivoSinArma(tecnica: string, objetos: readonly { nombre: string; arma: boolean }[]): string | null {
  if (tecnica === ID_USO_HERRAMIENTAS || objetos.some((o) => o.arma)) return null;
  if (objetos.some((o) => esSello(o.nombre))) return `Un sello explosivo no se lanza suelto: únelo a un arma arrojadiza o colócalo con Uso De Herramientas (${ID_USO_HERRAMIENTAS}).`;
  const suelta = ARROJAN.includes(tecnica) ? objetos.find((o) => !esBombaDeHumo(o.nombre)) : undefined;
  return suelta ? `${suelta.nombre} no se arroja suelto: solo las armas arrojadizas, con lo que lleven unido.` : null;
}

export interface UsoDeArmas {
  /** Efectos que se suman a la técnica. */
  efectos: EfectoCalculado[];
  /** Niveles que suben (BUKI002R: +1 por cada arma de más en el lanzamiento). */
  nivelExtra: number;
  /** Munición que se gasta de cada objeto (lo que se arroja y las herramientas; lo que se empuña, no). */
  gasto: { nombre: string; cantidad: number }[];
  /** Lleva un sello explosivo (Dankai-1: Ganbari lo cuenta como arma convencional). */
  explosivo?: boolean;
  /** De esos efectos, los del sello que estalla al llegar: a quien solo pilla la explosión no le da el arma. */
  explosion?: EfectoCalculado[];
  /** Sellos explosivos que coloca sueltos, sin estallar (Uso De Herramientas; Ivan, 25-12-2026). */
  sellos?: number;
  /** El daño que ponen los sellos explosivos. */
  dañoSello?: number;
  /** Lleva hilo metálico: +1 nivel para esquivarla (objetos.md). */
  hilo?: boolean;
  /** Lleva una bomba de humo: el humo es una zona aparte (combate/herramientas.ts). */
  humo?: boolean;
  /** Cómo da el golpe, si lleva armas (no solo herramientas). */
  modo?: ModoArma;
  /** Alguna se clava al arrojarla. */
  clava?: boolean;
  /** Lo que solo hacen si nada para el golpe (Senbons Diminutas, «Al dar limpio»). */
  limpio?: EfectoCalculado[];
  /** Lo que suman al Sigilo de este ataque. */
  sigilo?: number;
  /** El ataque va oculto por sí solo, y por qué. */
  sigilosa?: string;
  /** Lo que se rompe al usarlo así: el arco con el que se golpea. */
  rompe?: { nombre: string; que: string }[];
  /** Con varias armas empuñadas, es la única vez que se usa en el turno. */
  unica?: true;
  /** Metros de más que da el arma empuñada (el Bō, el Kanabō no Samehada): se suman al cuerpo a cuerpo. */
  alcance?: number;
  /** Valor de Tamaño de cada arma que arroja, para los choques en el aire (BUKI002R). */
  tamanos?: number[];
  /** Ōgata No Kiryū: el jutsu va por el arma y llega solo hasta donde llega ella. */
  canalizada?: true;
  /** Efectos del objeto sin número o con condición, para que los narre Claude. */
  notas: string[];
}

export interface OpcionesDeArmas {
  /** Es del clan Sarutobi: arroja sus Nudilleras Kunai. */
  sarutobi?: boolean;
  /** El efecto del arma que quiere donde hay que elegir uno (Ryūha No Chūkei, Kunai Granada): «Sangrado» o «Lesión». */
  efecto?: string;
  /** Ya estaba Oculto al lanzarla. */
  oculto?: boolean;
  /** Es un ninjutsu que no dice nada de armas: con Ōgata No Kiryū se canaliza por un arma grande. */
  canalizable?: boolean;
  /** Uso De Herramientas: lo que añaden sus mejoras. */
  extra?: number;
}

// ---- Cuántas puede manejar (Manejar armas) ----

const EMPUNAN: readonly string[] = [ID_ATAQUE_EMPUNADO, TOMEI_SOBI, RYUHA_NO_CHUKEI];
/** Lo que pide «Tener X» y solo cuenta con esa especialidad. */
const PASIVA_DE: Record<string, string> = { [TOMEI_SOBI]: "BUKI101P", [KOSHOKU_NO_SOJUTSU]: KOSHOKU_NO_SOJUTSU, [SHURIKEN_KAGE_BUNSHIN]: "BUKI201P", [KAGE_SHURIKEN]: "BUKI202P", [RYUHA_NO_CHUKEI]: "BUKI102P" };
const pasiva = (especialidades: readonly string[], e: string): string | null => (especialidades.includes(e) ? PASIVA_DE[e]! : null);
/** Kage Shuriken repite un Ataque Arrojadizo: sus límites son los de él. */
const comoQue = (tecnica: string) => (tecnica === KAGE_SHURIKEN ? ID_ATAQUE_ARROJADIZO : tecnica);
const alLanzar = (tecnica: string, atr: Atr, cuantas: number): Situacion => ({
  momento: "Al lanzarla", entablado: false, golpe: { id: comoQue(tecnica) },
  hay: [cuantas > 1 ? "Con varias armas" : "Con una sola arma"] satisfies Condicion[],
  tiene: { Fuerza: (pide) => atr.FUE >= Number(pide) },
});
/** El Tamaño que puede sumar con esa técnica, y de dónde sale. Con varias formas, la que más deje. */
export function manejaHasta(tecnica: string, atr: Atr, especialidades: readonly string[], cuantas: number): { maximo: number; por: string; con: string } {
  const s = alLanzar(tecnica, atr, cuantas);
  const filas = [comoQue(tecnica), pasiva(especialidades, TOMEI_SOBI), pasiva(especialidades, KOSHOKU_NO_SOJUTSU)].flatMap((id) => (id && tecnicaDeTabla(id) ? tocan(id, "Manejar armas", s).map((f) => ({ id, f })) : []));
  // Ryūha lo pide de otra forma: «Requisito [Tamaño del arma] de Modificador de Fuerza».
  const pide = /^Requisito \[Tamaño del arma\] de Modificador de (Fuerza|Destreza)$/.exec(tecnicaDeTabla(tecnica)?.preguntas["¿Qué pide?"] ?? "")?.[1];
  const todas = filas.map(({ id, f }) => ({ por: id, formula: leerEfecto(f["¿Qué efecto?"]).formula! }));
  if (pide) todas.push({ por: tecnica, formula: pide === "Fuerza" ? "MFUEx1" : "MDESx1" });
  const con = (f: string) => (/MFUE/.test(f) ? "su Modificador de Fuerza" : /MDES/.test(f) ? "su Modificador de Destreza" : "lo que maneja por su Fuerza");
  return todas.map((x) => ({ maximo: /^\d+$/.test(x.formula) ? Number(x.formula) : (calcularFormula(x.formula, atr) ?? 0), por: x.por, con: con(x.formula) })).sort((x, y) => y.maximo - x.maximo)[0] ?? { maximo: Infinity, por: tecnica, con: "" };
}
/** Una fila «Cambiar Tamaño [x2]» sobre ese Tamaño; `para`: si es para ver cuántas caben o para lo demás. */
function cambiado(id: string | null, tecnica: string, tamano: number, para: "manejar" | "lo demás"): number {
  if (!id) return tamano;
  for (const f of tocan(id, "Cambiar Tamaño", { momento: "Al lanzarla", entablado: false, golpe: { id: tecnica } })) {
    if (conMatiz(f, "En Manejar armas") !== (para === "manejar") || (para === "manejar" && conMatiz(f, "Salvo Manejar armas"))) continue;
    if ((conMatiz(f, "Por cada arma pequeña") && tamano !== 1) || (conMatiz(f, "Por cada arma mediana") && tamano !== 2)) continue;
    const m = /^([x/+])(\d+)$/.exec(leerEfecto(f["¿Qué efecto?"]).formula!);
    if (!m) throw new Error(`${id}: «${f["¿Qué efecto?"]}» no dice cómo cambia el Tamaño.`);
    return m[1] === "x" ? tamano * Number(m[2]) : m[1] === "/" ? tamano / Number(m[2]) : tamano + Number(m[2]);
  }
  return tamano;
}
/** Lo que pesa al manejarla con esa técnica: a quien tiene Shuriken Kage Bunshin, las pequeñas que arroja, la mitad. */
export const pesaAlManejar = (tecnica: string, tamano: number, especialidades: readonly string[]): number => cambiado(pasiva(especialidades, SHURIKEN_KAGE_BUNSHIN), tecnica, tamano, "manejar");
/** Lo que cuenta para el daño y los choques en el aire. */
export const pesaAlDar = (tecnica: string, tamano: number, especialidades: readonly string[]): number =>
  cambiado(tecnica === SHURIKEN_KAGE_BUNSHIN ? tecnica : null, tecnica, cambiado(pasiva(especialidades, KAGE_SHURIKEN), tecnica, tamano, "lo demás"), "lo demás");

// ---- Lo que hace cada arma ----

const esDe = (pedido: string) => (e: EfectoCalculado) => n(e.tipo).trim().endsWith(n(pedido));
/** De los efectos de unas armas, el total del que se pide o del mayor («Sumar efectos [1]», «A elegir»). */
function unEfecto(efectos: EfectoCalculado[], pedido?: string): EfectoCalculado | null {
  const suma = new Map<string, number>();
  for (const e of efectos) if (e.valor !== null && !/^de rango$/i.test(e.tipo.trim())) suma.set(e.tipo.trim(), (suma.get(e.tipo.trim()) ?? 0) + e.valor);
  const orden = [...suma].map(([tipo, valor]) => ({ tipo, valor })).sort((a, b) => b.valor - a.valor);
  return (pedido ? orden.find(esDe(pedido)) : undefined) ?? orden[0] ?? null;
}

const n = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Cómo se usa el objeto ahora. */
interface ComoVa {
  usos: UsoDeObjeto[];
  /** Del Arco y Flechas, la flecha. */
  disparando: boolean;
  hay?: Condicion[];
  /** De las filas «Solo una», la que quiere. */
  efecto?: string;
}
const filas = (o: ObjetoEnUso, momento: Situacion["momento"], v: ComoVa): FilaTabla[] => filasDeObjeto(o.nombre, v.usos, { momento, ...(v.hay ? { hay: v.hay } : {}) }, { disparando: v.disparando, ...(o.roto ? { roto: o.roto } : {}) });
/** Las filas que llegan al rival, ya con sus números. De las de «Solo una», la que pide o la primera. */
function alRival(o: ObjetoEnUso, momento: "Al dar" | "Al dar limpio", v: ComoVa, atr: Atr, nivel: number): EfectoCalculado[] {
  const suyas = filas(o, momento, v).filter((f) => f["¿A quién?"] === "Enemigos");
  const una = suyas.filter(esUnaDe);
  const elegida = una.find((f) => v.efecto && n(f["¿Qué efecto?"]).startsWith(n(v.efecto))) ?? una[0];
  return suyas.filter((f) => !esUnaDe(f) || f === elegida).flatMap((f) => efectosDe(comoEfecto(f) ?? "", atr, nivel).filter((e) => e.valor !== null));
}

/** Lo que suma un objeto: el de su tabla o, sin ella, el de sus efectos con número; los de texto van a notas. */
function efectosDelObjeto(o: ObjetoEnUso, v: ComoVa, atr: Atr, nivel: number, notas: string[]): EfectoCalculado[] {
  if (objetoDeTabla(o.nombre)) {
    const metros = metrosDeObjeto(o.nombre, v.disparando);
    return [...alRival(o, "Al dar", v, atr, nivel), ...(metros ? efectosDe(`[${metros}] de Rango`, atr, nivel) : [])];
  }
  const res: EfectoCalculado[] = [];
  for (const crudo of o.efectos) {
    let e = crudo.trim();
    const solo = /\(solo ataque empu[nñ]ado\)\s*$/i.exec(e);
    if (solo) {
      if (!v.usos.includes("Melee")) continue;
      e = e.slice(0, solo.index).trim();
    }
    // «X de Sangrado o Lesión»: elige el narrador.
    if (!/^\[[^\]]+\]/.test(e) || /\so\s/.test(n(e))) {
      notas.push(`${o.nombre}: ${crudo}`);
      continue;
    }
    res.push(...efectosDe(e, atr, nivel));
  }
  return res;
}

// ---- Las ventanas del turno ----

/** Cuánto Tamaño maneja con esa técnica: con una sola arma y con varias a la vez (0: no vale con varias). */
export interface ManejaPlan { una: number; varias: number; /** Lo que pesa cada pequeña, si no es 1 (Shuriken Kage Bunshin). */ pequena?: number }
/** Lo que maneja con ella; null si esa técnica no pone límite a las armas. */
export function manejaConTecnica(tecnica: string, atr: Atr, especialidades: readonly string[]): ManejaPlan | null {
  if (!EMPUNAN.includes(tecnica) && !ARROJAN.includes(tecnica)) return null;
  const pequena = pesaAlManejar(tecnica, 1, especialidades);
  return {
    una: manejaHasta(tecnica, atr, especialidades, 1).maximo,
    varias: tecnicaDeTabla(tecnica)?.preguntas["¿Con qué arma?"] === "Una empuñada" ? 0 : manejaHasta(tecnica, atr, especialidades, 2).maximo,
    ...(pequena === 1 ? {} : { pequena }),
  };
}
/** Un golpe de Taijutsu con los brazos, de los que tienen tabla: admite las armas de Taijutsu (Bō, Chakram, Nudillera Kunai). */
export function golpeaConBrazos(tecnica: string): boolean {
  const t = tecnicaDeTabla(tecnica);
  const p = t?.preguntas;
  return !!t && /\bTaijutsu\b/.test(p!["¿Qué es?"]!) && /Brazos/.test(p!["¿Con qué se hace?"] ?? "") && p!["¿Cuánto dura?"] !== "Pasiva" && t.efectos.some((f) => f["¿De qué?"] === "Esta" && /\bAtaque\b/.test(f["¿Para qué sirve?"]));
}
/** Un arma de las que lleva, en las ventanas. */
interface ArmaQueLleva { nombre: string; cantidad: number; arma?: true }
const deElla = (nombre: string, lleva: readonly ArmaQueLleva[]) => lleva.find((x) => x.nombre === nombre);
/** Por qué no puede usar esas armas juntas con esa técnica, o null. */
export function motivoManejar(t: { id: string; nombre: string; valen?: string[]; maneja?: ManejaPlan }, objetos: readonly string[], lleva: readonly ArmaQueLleva[]): string | null {
  const armas = objetos.filter((x) => deElla(x, lleva)?.arma);
  const no = t.valen && armas.find((x) => !t.valen!.includes(x));
  if (no) return `${no} no vale para ${t.nombre}.`;
  for (const par of new Set(armas.flatMap((x) => parDe(x) ?? (piezasDe(x).length ? x : [])))) {
    const tiene = deElla(par, lleva)?.cantidad ?? 0;
    if (paresQuePide(armas.filter((x) => x === par || parDe(x) === par)) > tiene) return `Esas piezas salen de ${par} y solo llevas ${tiene === 1 ? "un par" : `${tiene} pares`}.`;
  }
  if (!t.maneja || !armas.length) return null;
  const cadenas = armas.some((x) => !esCadena(x)) ? armas.filter(esCadena) : armas.slice(1).filter(esCadena);
  const propias = armas.slice();
  for (const x of cadenas) propias.splice(propias.indexOf(x), 1);
  const maximo = propias.length > 1 ? t.maneja.varias : t.maneja.una;
  if (!maximo) return `${t.nombre} va con una sola arma.`;
  const pesa = propias.reduce((s, x) => {
    const suyo = tamanoDeObjeto(x, ARROJAN.includes(t.id)) ?? 1;
    return s + (suyo === 1 ? (t.maneja!.pequena ?? 1) : suyo);
  }, 0);
  return pesa > maximo ? `Esas armas suman ${pesa} de Tamaño y con ${t.nombre} manejas ${maximo}${propias.length > 1 ? " a la vez" : ""}.` : null;
}
/** Los efectos entre los que hay que elegir con esas armas: Ryūha No Chūkei (uno solo del arma) y la Kunai Granada («Solo una»). */
export function efectosAElegir(tecnica: string, objetos: readonly string[], especialidades: readonly string[], estalla = false): string[] {
  const armas = objetos.filter((x) => objetoDeTabla(x) && usosDeObjeto(x) && !esSello(x) && !esHilo(x) && !esBombaDeHumo(x) && !esCadena(x));
  const arroja = ARROJAN.includes(tecnica);
  const granada = !(estalla && arroja) && armas.some(esGranada);
  const deRyuha = armas.length === 1 && (tecnica === RYUHA_NO_CHUKEI || (especialidades.includes(RYUHA_NO_CHUKEI) && tecnica === ID_ATAQUE_EMPUNADO && tamanoDeObjeto(armas[0]!) === 2));
  if (!granada && !deRyuha) return [];
  const suyas = filasDeObjeto(granada ? armas.find(esGranada)! : armas[0]!, [arroja ? "Proyectil" : "Melee"], { momento: "Al dar" }).filter((f) => f["¿A quién?"] === "Enemigos");
  const tipos = [...new Set(suyas.map((f) => leerEfecto(f["¿Qué efecto?"]).que).map((q) => (q === "de Vida" ? "Daño" : q)))];
  return tipos.length > 1 ? tipos : [];
}

/** En las ventanas del turno: cómo queda un jutsu si va por el arma grande (Ōgata No Kiryū): un golpe, sin apuntar ni chocar. */
export function porElArma<T extends { apunta: boolean; alcance?: number; radio?: number; choca?: true; recta?: true; proyectiles?: number }>(f: T): T {
  const { alcance: _a, radio: _r, choca: _c, recta: _l, proyectiles: _p, ...resto } = f;
  return { ...resto, apunta: false } as T;
}

/**
 * Comprueba y calcula los objetos de una ofensiva. `tecnica` es el ID de la
 * técnica; `bloqueadasMejoras` dice si se aplicaron mejoras (el Ataque
 * Arrojadizo con varias armas no las admite).
 */
export function usoDeArmas(
  tecnica: string,
  objetos: ObjetoEnUso[],
  atr: Atr,
  nivel: number,
  conMejoras: boolean,
  /** IDs de las especialidades de quien ataca. */
  especialidades: readonly string[] = [],
  /** El sello atado no estalla al llegar: el arma queda clavada con él para detonarla después (Ivan, 22-12-2026). */
  selloClavado = false,
  opciones: OpcionesDeArmas = {},
): UsoDeArmas | { motivo: string } {
  if (!objetos.length) return { efectos: [], nivelExtra: 0, gasto: [], notas: [] };
  const rota = objetos.find((o) => o.roto?.includes("Todo"));
  if (rota) return { motivo: `${rota.nombre} está ${/a$/.test(rota.nombre) ? "rota" : "roto"}: no se puede usar hasta que acabe el combate.` };
  const armas = objetos.filter((o) => o.categoria !== "herramientas");
  const herramientas = objetos.filter((o) => o.categoria === "herramientas");
  const notas: string[] = [];
  let nivelExtra = 0;
  // Ōgata No Kiryū: un arma grande, y nada más que ella.
  const canaliza = !!opciones.canalizable && especialidades.includes(OGATA_NO_KIRYU) && armas.length === 1 && tamanoDe(armas[0]!) === 3 && usosDe(armas[0]!).canalizar;
  const empunando = EMPUNAN.includes(tecnica);
  const arrojando = ARROJAN.includes(tecnica);
  const quePide = objetos.map((o) => ({ nombre: o.nombre, arma: o.categoria !== "herramientas" }));
  const suelto = motivoSinArma(tecnica, quePide);
  if (suelto) return { motivo: suelto };
  const coloca = soloColoca(tecnica, quePide);
  // Las cadenas unidas a otra arma le dan su alcance y nada más (objetos.md, Espadas Kunai).
  const cadenas = armas.length > 1 ? armas.filter((o) => esCadena(o.nombre)).slice(0, armas.every((o) => esCadena(o.nombre)) ? armas.length - 1 : armas.length) : [];
  const propias = armas.filter((o) => !cadenas.includes(o));
  // Un arco con otra técnica dispara; con las de empuñar, golpea.
  const arcos = armas.filter(esArco).length;
  const disparando = !empunando && arcos > 0;
  const tamano = (o: ObjetoEnUso) => tamanoDe(o, disparando || arrojando);
  const pesan = propias.reduce((s, o) => s + pesaAlManejar(tecnica, tamano(o), especialidades), 0);
  const cabe = (como: string): { motivo: string } | null => {
    const { maximo, por, con } = manejaHasta(tecnica, atr, especialidades, propias.length);
    return pesan > maximo ? { motivo: `${como} esas armas suma ${pesan} de Valor de Tamaño y ${con} es ${maximo} (${por}).` } : null;
  };

  if (empunando) {
    const no = armas.find((o) => !usosDe(o).empunar);
    if (no) return { motivo: `${no.nombre} no se puede empuñar (objetos.md: ${no.uso ?? "Arrojar"}).` };
    if (propias.length > 1 && tecnicaDeTabla(tecnica)?.preguntas["¿Con qué arma?"] === "Una empuñada") return { motivo: `${tecnicaDeTabla(tecnica)!.nombre} va con una sola arma empuñada (${tecnica}).` };
    const mucho = cabe("Empuñar");
    if (mucho) return mucho;
  } else if (arrojando) {
    const no = armas.find((o) => !seArroja(o, opciones.sarutobi));
    if (no) return { motivo: `${no.nombre} no se arroja: solo las armas arrojadizas y las flechas (Ivan, 25-12-2026).` };
    const otra = armas.find((o) => !seCopia(tecnica, o.nombre));
    if (otra) return { motivo: `Shuriken Kage Bunshin solo copia shurikens: ${otra.nombre} no vale (${SHURIKEN_KAGE_BUNSHIN}).` };
    const mucho = cabe("Lanzar");
    if (mucho) return mucho;
    // Kage Shuriken repite el primero: su tabla no sube el nivel.
    const sube = toca(tecnica, "de Nivel", alLanzar(tecnica, atr, armas.length));
    if (sube && armas.length > 1) {
      if (conMejoras && conMatiz(sube, "Sin mejoras")) return { motivo: "Al lanzar varias armas no se pueden usar las mejoras del Ataque Arrojadizo (BUKI002R)." };
      nivelExtra = (armas.length - 1) * Number(leerEfecto(sube["¿Qué efecto?"]).formula);
    }
    for (const nombre of new Set(armas.filter((o) => o.categoria === "empunadas" && !esArco(o)).map((o) => o.nombre))) notas.push(`${nombre}: lanzada, queda donde caiga; no puede volver a usarla hasta recogerla.`);
  } else if (tecnica === ID_USO_HERRAMIENTAS) {
    const no = motivoCosas(objetos.map((o) => ({ arma: o.categoria !== "herramientas" })), opciones.extra ?? 0);
    if (no) return { motivo: no };
  } else if (armas.length && !canaliza) {
    notas.push("Armas con otra técnica: el motor suma sus efectos; que la técnica lo permita lo decide Claude (p. ej. las armas de Uso «Taijutsu» en sus golpes).");
  }
  // Con otra técnica, un arma que solo se arroja va arrojada; las demás, en la mano.
  const modo: ModoArma | undefined = !armas.length ? undefined : arrojando || (disparando && arcos === armas.length) || (!empunando && armas.every((o) => !usosDe(o).empunar && !usosDe(o).taijutsu)) ? "arrojadiza" : "empuñada";
  // Estalla al llegar: la granada se activa con el sello, y lo suyo va en la explosión.
  const estalla = arrojando && !selloClavado && herramientas.some((o) => esSello(o.nombre));
  const como = (o: ObjetoEnUso): ComoVa => ({ usos: [modo === "arrojadiza" ? "Proyectil" : "Melee", ...(estalla && esGranada(o.nombre) ? (["Activar un objeto"] as const) : [])], disparando: disparando || arrojando, ...(opciones.oculto ? { hay: ["Con Oculto"] } : {}), ...(opciones.efecto ? { efecto: opciones.efecto } : {}) });

  const alVolar = (o: ObjetoEnUso): number => (modo === "arrojadiza" ? pesaAlDar(tecnica, tamano(o), especialidades) : tamano(o));
  let efectos: EfectoCalculado[] = [];
  const deLasArmas: EfectoCalculado[] = [];
  const limpio: EfectoCalculado[] = [];
  if (canaliza) notas.push(`Ōgata No Kiryū: canaliza el jutsu por ${armas[0]!.nombre}; llega lo que el arma, con el daño del jutsu y los efectos de los dos.`);
  const salvo = canaliza ? toca("Canalizar por el arma", "Sumar efectos de Arma empuñada", { momento: "Al dar", entablado: false })! : null;
  for (const [i, o] of propias.entries()) {
    if (!salvo || !conMatiz(salvo, "Salvo Daño adicional")) efectos.push(...efectosDe(dañoPorTamano(alVolar(o)), atr, nivel));
    // Lo de la granada que se activa va en la explosión.
    const suyos = (estalla && esGranada(o.nombre) ? [] : efectosDelObjeto(o, como(o), atr, nivel, notas)).filter((e) => !(salvo && conMatiz(salvo, "Salvo Daño") && e.tipo === "de Daño"));
    // El alcance lo da el arco, no cada flecha.
    deLasArmas.push(...(esArco(o) && propias.findIndex(esArco) !== i ? suyos.filter((e) => !/^de rango$/i.test(e.tipo)) : suyos));
    if (objetoDeTabla(o.nombre)) limpio.push(...alRival(o, "Al dar limpio", como(o), atr, nivel));
  }
  for (const o of cadenas) deLasArmas.push(...efectosDelObjeto(o, como(o), atr, nivel, notas).filter((e) => /^de rango$/i.test(e.tipo)));
  const metros = (l: EfectoCalculado[]) => l.filter((e) => /^de rango$/i.test(e.tipo.trim())).map((e) => e.valor ?? 0);
  // Con varias, llega lo que la que más; las cadenas suman el suyo.
  const deCadenas = cadenas.length ? efectosDe(`[${metrosDeObjeto(cadenas[0]!.nombre)}] de Rango`, atr, nivel)[0]!.valor! : 0;
  const sinCadenas = deLasArmas.slice(0, deLasArmas.length - cadenas.length);
  const alcance = modo === "empuñada" ? Math.max(0, ...metros(sinCadenas)) + deCadenas : 0;
  const especiales = deLasArmas.filter((e) => !/^de rango$/i.test(e.tipo.trim()));
  const unaFila = tecnica === RYUHA_NO_CHUKEI ? toca(tecnica, "Sumar efectos de Arma empuñada", { momento: "Al dar", entablado: false }) : null;
  if (unaFila && armas.length) {
    // Un solo efecto del arma en el área; su alcance se suma a lo que cubre.
    const uno = unEfecto(especiales, opciones.efecto);
    if (uno) efectos.push({ ...uno });
    if (alcance) efectos.push({ valor: alcance, tipo: "de Radio" });
    // El Rango de lo empuñado alarga el cuerpo a cuerpo: no convierte el golpe en un proyectil.
  } else efectos.push(...(alcance ? especiales : deLasArmas));
  // Ryūha, de forma pasiva: con una única arma mediana empuñada repite uno de sus efectos.
  const segundo = pasiva(especialidades, RYUHA_NO_CHUKEI);
  if (segundo && modo === "empuñada" && empunando && propias.length === 1 && tamano(propias[0]!) === 2 && toca(segundo, "Sumar efectos de Arma empuñada", { momento: "Al dar", entablado: false, golpe: { id: tecnica } })) {
    const otra = unEfecto(especiales, opciones.efecto);
    if (otra) {
      efectos.push({ ...otra });
      notas.push(`Ryūha No Chūkei: repite ${otra.valor} ${otra.tipo} de ${propias[0]!.nombre}.`);
    }
  }
  // El Sigilo que dan: el de la técnica, por cada arma, y el de cada una.
  const alLanzarlas = { momento: "Al lanzarla" as const, entablado: false };
  const deTecnica = tecnica === TOMEI_SOBI ? Number(leerEfecto(toca(tecnica, "de Sigilo", alLanzarlas)!["¿Qué efecto?"]).formula) * propias.length : 0;
  let sigilo = deTecnica;
  const yaCuenta = new Set<string>();
  const sigilosas: string[] = [];
  for (const o of propias.filter((x) => objetoDeTabla(x.nombre))) {
    const suyas = filas(o, "Al lanzarla", como(o));
    for (const f of suyas.filter((x) => leerEfecto(x["¿Qué efecto?"]).que === "de Sigilo")) {
      if (conMatiz(f, "1 vez por Ataque Arrojadizo") && yaCuenta.has(o.nombre)) continue;
      yaCuenta.add(o.nombre);
      sigilo += calcularFormula(leerEfecto(f["¿Qué efecto?"]).formula!, atr) ?? 0;
    }
    if (suyas.some((f) => f["¿Qué efecto?"] === "Golpe sigiloso")) sigilosas.push(o.nombre);
  }
  // Una sola que se vea venir delata al resto del lanzamiento.
  const sigilosa = tecnica === TOMEI_SOBI && toca(tecnica, "Golpe sigiloso", alLanzarlas) ? "Tōmei Sōbi" : modo === "arrojadiza" && sigilosas.length && sigilosas.length === armas.length ? sigilosas[0]! : null;
  const rompe = propias.filter((o) => objetoDeTabla(o.nombre)).flatMap((o) => (modo === "empuñada" ? filas(o, "Al lanzarla", { ...como(o), disparando: false }).filter((f) => leerEfecto(f["¿Qué efecto?"]).que === "Romper").map((f) => ({ nombre: o.nombre, que: leerEfecto(f["¿Qué efecto?"]).formula! })) : []));
  const maneja = empunando ? toca(tecnica, "Manejar armas", alLanzar(tecnica, atr, propias.length)) : null;

  const explosion: EfectoCalculado[] = [];
  let dañoSello = 0;
  for (const h of herramientas) {
    const sello = esSello(h.nombre);
    if (sello && selloClavado && arrojando) continue;
    // Atada a un arma, la bomba no cambia el golpe: su humo sale donde cae.
    if (esBombaDeHumo(h.nombre)) {
      if (!armas.length) efectos.push(...efectosDe(`[${cubreObjeto(h.nombre)}] de Radio`, atr, nivel));
      continue;
    }
    // El hilo alarga el Agarre; atado a un arma, solo cuesta más esquivarla.
    if (esHilo(h.nombre)) {
      if (tecnica === AGARRE) efectos.push(...filasDeObjeto(h.nombre, ["Agarre"], alLanzarlas, { que: "Aumento de alcance" }).flatMap((f) => efectosDe(comoEfecto(f)!, atr, nivel)));
      continue;
    }
    const suyos = sello ? efectosDeUnSello(atr, nivel) : efectosDelObjeto(h, { usos: [], disparando: false }, atr, nivel, notas);
    // Colocado no hace nada hasta que lo detonen.
    if (sello && coloca) {
      notas.push(`${h.nombre}: queda colocado, sin estallar; al detonarlo, ${suyos.map((e) => `${e.valor} ${e.tipo}`).join(", ")}.`);
      continue;
    }
    efectos.push(...suyos);
    if (sello && arrojando) explosion.push(...suyos);
    // Al chocar no cuenta: un sello no para nada (Ivan, 25-12-2026).
    if (sello) dañoSello += suyos.filter((e) => e.tipo === "de Daño").reduce((n, e) => n + (e.valor ?? 0), 0);
  }
  // Con el sello, la granada suma sus efectos y su Radio a la explosión.
  const granada = explosion.length ? armas.find((o) => esGranada(o.nombre)) : undefined;
  if (granada) {
    const suyos = efectosDeGranada(atr, nivel, true, granada.roto);
    efectos.push(...suyos);
    explosion.push(...suyos);
  }

  const gasto = new Map<string, number>();
  for (const o of objetos) if (o.categoria === "herramientas" || modo === "arrojadiza") gasto.set(o.nombre, (gasto.get(o.nombre) ?? 0) + 1);
  const tamanos = modo === "arrojadiza" ? armas.map(alVolar) : [];
  return {
    ...(canaliza ? { canalizada: true as const } : {}),
    ...(alcance ? { alcance } : {}),
    ...(tamanos.length ? { tamanos } : {}),
    efectos,
    nivelExtra,
    gasto: [...gasto].map(([nombre, cantidad]) => ({ nombre, cantidad })),
    notas,
    ...(modo ? { modo } : {}),
    ...(armas.some((o) => seClavaAlArrojar(o.nombre)) && modo === "arrojadiza" ? { clava: true } : {}),
    ...(limpio.length ? { limpio } : {}),
    ...(sigilo ? { sigilo } : {}),
    ...(sigilosa ? { sigilosa } : {}),
    ...(rompe.length ? { rompe } : {}),
    ...(maneja && conMatiz(maneja, "Única en el turno") ? { unica: true as const } : {}),
    ...(herramientas.some((o) => esSello(o.nombre)) && !coloca && !(selloClavado && arrojando) ? { explosivo: true } : {}),
    ...(coloca ? { sellos: herramientas.filter((o) => esSello(o.nombre)).length } : {}),
    ...(explosion.length ? { explosion } : {}),
    ...(dañoSello ? { dañoSello } : {}),
    ...(armas.length && herramientas.some((o) => esHilo(o.nombre)) ? { hilo: true } : {}),
    ...(herramientas.some((o) => esBombaDeHumo(o.nombre)) ? { humo: true } : {}),
  };
}

const AGARRE = "TAIJ003R";
const ACTIVADO: Pick<Situacion, "momento"> = { momento: "Al dar" };
const calculados = (l: FilaTabla[], atr: Atr, nivel: number) => l.flatMap((f) => efectosDe(comoEfecto(f) ?? "", atr, nivel).filter((e) => e.valor !== null));
/** Lo que hace un sello explosivo al estallar: daño, Lesión y su Radio. */
export const efectosDeUnSello = (atr: Atr, nivel = 0): EfectoCalculado[] => [
  ...calculados(filasDeObjeto("Sello explosivo", ["Activar un objeto"], ACTIVADO).filter((f) => f["¿A quién?"] === "Enemigos"), atr, nivel),
  ...efectosDe(`[${cubreObjeto("Sello explosivo")}] de Radio`, atr, nivel),
];
/** Lo que hace la Kunai Granada al activarse: con un sello, además, su Lesión y más Radio para él; sola, sus hojas en lo que cubre. */
export function efectosDeGranada(atr: Atr, nivel = 0, conSello = false, roto: readonly string[] = []): EfectoCalculado[] {
  const hay: Condicion[] = conSello ? ["Con un Sello explosivo unido"] : [];
  const suyas = filasDeObjeto("Kunai Granada", ["Activar un objeto"], { ...ACTIVADO, hay }, { roto }).filter((f) => f["¿A quién?"] === "Enemigos");
  const radio = conSello ? filasDeObjeto("Kunai Granada", ["Sello explosivo"], { momento: "Al lanzarla", hay }, { que: "Aumento de alcance" }).map((f) => leerEfecto(f["¿Qué efecto?"]).formula!) : [cubreObjeto("Kunai Granada")];
  return [...calculados(suyas, atr, nivel), ...radio.flatMap((x) => efectosDe(`[${x}] de Radio`, atr, nivel))];
}
/** Lo que se le rompe a la granada al activarla: «Sangrado» sola, «Todo» con un sello. */
export const rompeLaGranada = (conSello: boolean): string[] =>
  filasDeObjeto("Kunai Granada", ["Activar un objeto"], { momento: "Al acabar", hay: conSello ? ["Con un Sello explosivo unido"] : [] }, { que: "Romper" }).map((f) => leerEfecto(f["¿Qué efecto?"]).formula!);
