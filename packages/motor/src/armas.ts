/**
 * Armas y herramientas en una ofensiva (petición del usuario, 14-12-2026: «si
 * hay armas o herramientas también tienen que estar en el motor»). Referencia:
 * tecnicas-academia.md, árbol de Bukijutsu (BUKI101B, BUKI001R, BUKI002R,
 * BUKI003R), y objetos.md (efectos de cada objeto).
 *
 * El narrador dice qué objetos usa la técnica; el motor comprueba los límites
 * por Valor de Tamaño, suma el daño por tamaño del jutsu base de Bukijutsu y los
 * efectos con número de cada objeto, y dice cuánta munición se gasta. Lo que el
 * objeto dice sin número («Puede regresar al usuario») queda para el narrador.
 */
import { modificador } from "./atributos.js";
import { efectosDe, type Atr, type EfectoCalculado } from "./pasivas.js";
import type { ObjetoCatalogo } from "./tienda.js";
import { esBombaDeHumo, esGranada, esHilo, esSello } from "./combate/herramientas.js";

export const ID_ATAQUE_EMPUNADO = "BUKI001R";
export const ID_ATAQUE_ARROJADIZO = "BUKI002R";
export const ID_USO_HERRAMIENTAS = "BUKI003R";

/** BUKI101B: bono de daño por Valor de Tamaño en toda ofensiva con el arma. */
const DAÑO_POR_TAMANO: Record<1 | 2 | 3, string> = { 1: "[MDESx1] de Daño", 2: "[MDESx2] de Daño", 3: "[MDESx3] de Daño" };

export type ObjetoEnUso = Pick<ObjetoCatalogo, "nombre" | "categoria" | "tamano" | "efectos" | "uso">;

/** Cómo da el golpe: decide qué resistencias cuentan (a Armas, a Proyectiles). */
export type ModoArma = "empuñada" | "arrojadiza";

/**
 * Con qué se puede atacar (Ivan, 17-12-2026: «la misma arma puede ser empuñada o arrojada
 * como un kunai, pero un shuriken solo puede ser arrojado»): la línea «Uso» de objetos.md.
 */
export function usosDe(o: Pick<ObjetoEnUso, "categoria" | "uso">): { empunar: boolean; arrojar: boolean; taijutsu: boolean; enlace: boolean } {
  const u = n(o.uso ?? (o.categoria === "empunadas" ? "Empuñar" : "Arrojar"));
  return { empunar: /empunar/.test(u), arrojar: /arrojar/.test(u), taijutsu: /taijutsu/.test(u), enlace: /empunar solo con un enlace/.test(u) };
}

/** Las flechas son armas arrojadizas chicas (objetos.md, Arco y Flechas): cada «Arco y Flechas» es una flecha. */
const esArco = (o: Pick<ObjetoEnUso, "uso">) => /flechas/i.test(o.uso ?? "");

/**
 * Solo se arrojan las armas arrojadizas y las flechas (Ivan, 25-12-2026). Los Sarutobi arrojan
 * además sus Nudilleras Kunai: lo dicen sus técnicas (Yaiba No Kiseki y siguientes).
 */
export const seArroja = (o: Pick<ObjetoEnUso, "nombre" | "categoria" | "uso">, sarutobi = false): boolean =>
  esArco(o) || (o.categoria === "arrojadizas" && usosDe(o).arrojar) || (sarutobi && /nudilleras? kunai/.test(n(o.nombre)));

/** Objetos.md: se clavan, pero hacen Lesión y no Sangrado. */
const SE_CLAVAN = /^(senbon|senbons diminutas|arco y flechas)$/i;

/** Especialidades de Bukijutsu que cambian cuánto puede empuñar o arrojar. */
export const TOMEI_SOBI = "BUKI101E";
export const RYUHA_NO_CHUKEI = "BUKI102E";
const SHURIKEN_KAGE_BUNSHIN = "BUKI201E";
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
  /** Alguna se clava sin hacer Sangrado. */
  clava?: boolean;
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
  /** Ryūha No Chūkei: el efecto especial del arma que quiere («Sangrado» o «Lesión»); si no, el mayor. */
  efecto?: string;
  /** Es un ninjutsu que no dice nada de armas: con Ōgata No Kiryū se canaliza por un arma grande. */
  canalizable?: boolean;
  /** Uso De Herramientas: lo que añaden sus mejoras. */
  extra?: number;
}

/** Los efectos especiales de las armas. */
const ESPECIAL = /^de (sangrado|lesion)$/;
/** De los efectos especiales de unas armas, el total del que se pide o del mayor. */
function efectoEspecial(efectos: EfectoCalculado[], pedido?: string): EfectoCalculado | null {
  const suma = new Map<string, number>();
  for (const e of efectos) if (e.valor !== null && ESPECIAL.test(n(e.tipo).trim())) suma.set(e.tipo.trim(), (suma.get(e.tipo.trim()) ?? 0) + e.valor);
  const orden = [...suma].sort((a, b) => b[1] - a[1]);
  const [tipo, valor] = (pedido && orden.find(([t]) => n(t).endsWith(n(pedido)))) || orden[0] || [];
  return tipo && valor ? { tipo, valor } : null;
}

const n = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Un efecto de objetos.md con número; los de texto van a notas. «(Solo Ataque Empuñado)» solo vale empuñando. */
function efectosDelObjeto(o: ObjetoEnUso, empunando: boolean, atr: Atr, nivel: number, notas: string[]): EfectoCalculado[] {
  const res: EfectoCalculado[] = [];
  for (const crudo of o.efectos) {
    let e = crudo.trim();
    const solo = /\(solo ataque empu[nñ]ado\)\s*$/i.exec(e);
    if (solo) {
      if (!empunando) continue;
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
  const armas = objetos.filter((o) => o.categoria !== "herramientas");
  const herramientas = objetos.filter((o) => o.categoria === "herramientas");
  const notas: string[] = [];
  let nivelExtra = 0;
  // Ōgata No Kiryū: un arma grande, y nada más que ella.
  const canaliza = !!opciones.canalizable && especialidades.includes(OGATA_NO_KIRYU) && armas.length === 1 && armas[0]!.tamano === 3 && usosDe(armas[0]!).empunar;
  const empunando = tecnica === ID_ATAQUE_EMPUNADO || tecnica === TOMEI_SOBI || tecnica === RYUHA_NO_CHUKEI;
  const arrojando = ARROJAN.includes(tecnica);
  const quePide = objetos.map((o) => ({ nombre: o.nombre, arma: o.categoria !== "herramientas" }));
  const suelto = motivoSinArma(tecnica, quePide);
  if (suelto) return { motivo: suelto };
  const coloca = soloColoca(tecnica, quePide);
  // Objetos.md: las flechas cuentan como chicas.
  const tamanoDe = (o: ObjetoEnUso): 1 | 2 | 3 => (esArco(o) ? 1 : o.tamano);
  const vt = armas.reduce((s, o) => s + tamanoDe(o), 0);
  // Kōshoku No Sōjutsu: un arma cada vez, con 25 de Fuerza si es mediana y 75 si es grande.
  const porFuerza = especialidades.includes(KOSHOKU_NO_SOJUTSU) && armas.length === 1 && atr.FUE >= { 1: 0, 2: 25, 3: 75 }[tamanoDe(armas[0]!)];

  // Una flecha siempre se dispara, aunque se haga con el Ataque Empuñado.
  const flechas = armas.filter(esArco).length;
  if (empunando && flechas && (flechas < armas.length || tecnica === RYUHA_NO_CHUKEI)) return { motivo: "Las flechas se disparan: no se combinan con armas empuñadas ni con Ryūha No Chūkei." };
  if (empunando) {
    const no = armas.find((o) => !usosDe(o).empunar);
    if (no) return { motivo: `${no.nombre} no se puede empuñar (objetos.md: ${no.uso ?? "Arrojar"}).` };
    // Quien tiene Tōmei Sōbi cubre el Valor de Tamaño con su Destreza, también en el Ataque Empuñado.
    const conDestreza = tecnica === TOMEI_SOBI || (especialidades.includes(TOMEI_SOBI) && modificador(atr.DES) > modificador(atr.FUE));
    const max = modificador(conDestreza ? atr.DES : atr.FUE);
    if (vt > max && !porFuerza) return { motivo: `Empuñar esas armas suma ${vt} de Valor de Tamaño y su Modificador de ${conDestreza ? "Destreza" : "Fuerza"} es ${max} (${conDestreza ? TOMEI_SOBI : ID_ATAQUE_EMPUNADO}).` };
    for (const o of armas) if (usosDe(o).enlace) notas.push(`${o.nombre}: solo se empuña con un enlace (cadenas); comprueba que lo lleva.`);
  } else if (arrojando) {
    const no = armas.find((o) => !seArroja(o, opciones.sarutobi));
    if (no) return { motivo: `${no.nombre} no se arroja: solo las armas arrojadizas y las flechas (Ivan, 25-12-2026).` };
    const otra = armas.find((o) => !seCopia(tecnica, o.nombre));
    if (otra) return { motivo: `Shuriken Kage Bunshin solo copia shurikens: ${otra.nombre} no vale (${SHURIKEN_KAGE_BUNSHIN}).` };
    const max = modificador(atr.DES);
    // Shuriken Kage Bunshin, de forma pasiva: las pequeñas valen la mitad al arrojarlas.
    const pesan = especialidades.includes(SHURIKEN_KAGE_BUNSHIN) ? armas.reduce((s, o) => s + (tamanoDe(o) === 1 ? 0.5 : tamanoDe(o)), 0) : vt;
    if (pesan > max && !porFuerza) return { motivo: `Lanzar esas armas suma ${pesan} de Valor de Tamaño y su Modificador de Destreza es ${max} (${ID_ATAQUE_ARROJADIZO}).` };
    if (armas.length > 1) {
      if (conMejoras && tecnica === ID_ATAQUE_ARROJADIZO) return { motivo: "Al lanzar varias armas no se pueden usar las mejoras del Ataque Arrojadizo (BUKI002R)." };
      // Kage Shuriken: el segundo lanzamiento no sube el nivel del jutsu.
      nivelExtra = tecnica === KAGE_SHURIKEN ? 0 : armas.length - 1;
    }
    for (const nombre of new Set(armas.filter((o) => o.categoria === "empunadas" && !esArco(o)).map((o) => o.nombre))) notas.push(`${nombre}: lanzada, queda donde caiga; no puede volver a usarla hasta recogerla.`);
  } else if (tecnica === ID_USO_HERRAMIENTAS) {
    const no = motivoCosas(objetos.map((o) => ({ arma: o.categoria !== "herramientas" })), opciones.extra ?? 0);
    if (no) return { motivo: no };
  } else if (armas.length && !canaliza) {
    notas.push("Armas con otra técnica: el motor suma sus efectos; que la técnica lo permita lo decide Claude (p. ej. las armas de Uso «Taijutsu» en sus golpes).");
  }
  // Con otra técnica, un arma que solo se arroja va arrojada; las demás, en la mano.
  const modo: ModoArma | undefined = !armas.length ? undefined : arrojando || flechas === armas.length || (!empunando && armas.every((o) => !usosDe(o).empunar && !usosDe(o).taijutsu)) ? "arrojadiza" : "empuñada";

  // Kage Shuriken, de forma pasiva: las medianas arrojadas cuentan 1 más, sin pesar más.
  const alVolar = (o: ObjetoEnUso): 1 | 2 | 3 => (modo === "arrojadiza" && especialidades.includes(KAGE_SHURIKEN) && tamanoDe(o) === 2 ? 3 : tamanoDe(o));
  let efectos: EfectoCalculado[] = [];
  if (canaliza) notas.push(`Ōgata No Kiryū: canaliza el jutsu por ${armas[0]!.nombre}; llega lo que el arma, con el daño del jutsu y los efectos de los dos.`);
  for (const [i, o] of armas.entries()) {
    // Shuriken Kage Bunshin duplica el Valor de Tamaño: también su bono de daño.
    for (let k = canaliza ? 1 : 0; k < (tecnica === SHURIKEN_KAGE_BUNSHIN ? 2 : 1); k++) efectos.push(...efectosDe(DAÑO_POR_TAMANO[alVolar(o)], atr, nivel));
    // Kunai Granada: su Radio es el de las hojas, que salen al detonarla; el arma vuela como cualquier otra.
    const suyos = efectosDelObjeto(o, empunando, atr, nivel, notas).filter((e) => !(esGranada(o.nombre) && /^de radio$/i.test(e.tipo)) && !(canaliza && e.tipo === "de Daño"));
    // El alcance lo da el arco, no cada flecha.
    efectos.push(...(esArco(o) && armas.findIndex(esArco) !== i ? suyos.filter((e) => !/^de rango$/i.test(e.tipo)) : suyos));
  }
  const metros = (l: EfectoCalculado[]) => Math.max(0, ...l.filter((e) => /^de rango$/i.test(e.tipo.trim())).map((e) => e.valor ?? 0));
  const alcance = modo === "empuñada" ? metros(efectos) : 0;
  // El Rango de lo empuñado alarga el cuerpo a cuerpo: no convierte el golpe en un proyectil.
  if (alcance) efectos = efectos.filter((e) => !/^de rango$/i.test(e.tipo.trim()));
  if (tecnica === RYUHA_NO_CHUKEI && armas.length) {
    // Un solo efecto especial en el área; su Radio, al menos lo que llega un golpe, más el alcance del arma.
    const uno = efectoEspecial(efectos, opciones.efecto);
    efectos = efectos.filter((e) => !ESPECIAL.test(n(e.tipo).trim()));
    if (uno) efectos.push(uno);
    const mas = Math.max(0, 2 - modificador(atr.DES)) + alcance;
    if (mas) efectos.push({ valor: mas, tipo: "de Radio" });
  }
  // Ryūha, de forma pasiva: con una única arma mediana empuñada repite uno de sus efectos.
  if (modo === "empuñada" && (empunando || tecnica === RYUHA_NO_CHUKEI) && armas.length === 1 && armas[0]!.tamano === 2 && especialidades.includes(RYUHA_NO_CHUKEI)) {
    const otra = efectoEspecial(efectos, opciones.efecto);
    if (otra) {
      efectos.push({ ...otra });
      notas.push(`Ryūha No Chūkei: repite ${otra.valor} ${otra.tipo} de ${armas[0]!.nombre}.`);
    }
  }
  const explosion: EfectoCalculado[] = [];
  let dañoSello = 0;
  for (const h of herramientas) {
    const sello = esSello(h.nombre);
    if (sello && selloClavado && arrojando) continue;
    // Atada a un arma, la bomba no cambia el golpe: su humo sale donde cae.
    if (esBombaDeHumo(h.nombre) && armas.length) continue;
    const suyos = efectosDelObjeto(h, false, atr, nivel, notas);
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
  // Con el sello, la granada suma sus efectos y su Radio a la explosión (objetos.md).
  if (explosion.length && armas.some((o) => esGranada(o.nombre))) {
    const suyos = ["[MFUEx3] de Lesión", "[MFUEx3] de Sangrado", "[MFUEx1] de Radio"].flatMap((e) => efectosDe(e, atr, nivel));
    efectos.push(...suyos);
    explosion.push(...suyos);
  }

  const gasto = new Map<string, number>();
  for (const o of objetos) if (o.categoria === "herramientas" || modo === "arrojadiza") gasto.set(o.nombre, (gasto.get(o.nombre) ?? 0) + 1);
  const tamanos = modo === "arrojadiza" ? armas.flatMap((o) => Array<number>(tecnica === SHURIKEN_KAGE_BUNSHIN ? 2 : 1).fill(alVolar(o))) : [];
  return { ...(canaliza ? { canalizada: true as const } : {}), ...(alcance ? { alcance } : {}), ...(tamanos.length ? { tamanos } : {}), efectos, nivelExtra, gasto: [...gasto].map(([nombre, cantidad]) => ({ nombre, cantidad })), notas, ...(modo ? { modo } : {}), ...(armas.some((o) => SE_CLAVAN.test(o.nombre)) ? { clava: true } : {}), ...(herramientas.some((o) => esSello(o.nombre)) && !coloca && !(selloClavado && arrojando) ? { explosivo: true } : {}), ...(coloca ? { sellos: herramientas.filter((o) => esSello(o.nombre)).length } : {}), ...(explosion.length ? { explosion } : {}), ...(dañoSello ? { dañoSello } : {}), ...(armas.length && herramientas.some((o) => esHilo(o.nombre)) ? { hilo: true } : {}), ...(herramientas.some((o) => esBombaDeHumo(o.nombre)) ? { humo: true } : {}) };
}
