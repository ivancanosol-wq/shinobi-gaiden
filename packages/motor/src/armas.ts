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

export const ID_ATAQUE_EMPUNADO = "BUKI001R";
export const ID_ATAQUE_ARROJADIZO = "BUKI002R";
export const ID_USO_HERRAMIENTAS = "BUKI003R";

/** BUKI101B: bono de daño por Valor de Tamaño en toda ofensiva con el arma. */
const DAÑO_POR_TAMANO: Record<1 | 2 | 3, string> = { 1: "[MDESx1] de Daño", 2: "[MDESx2] de Daño", 3: "[MDESx3] de Daño" };

export type ObjetoEnUso = Pick<ObjetoCatalogo, "nombre" | "categoria" | "tamano" | "efectos">;

export interface UsoDeArmas {
  /** Efectos que se suman a la técnica. */
  efectos: EfectoCalculado[];
  /** Niveles que suben (BUKI002R: +1 por cada arma de más en el lanzamiento). */
  nivelExtra: number;
  /** Munición que se gasta de cada objeto (arrojadizas y herramientas; las empuñadas no). */
  gasto: { nombre: string; cantidad: number }[];
  /** Efectos del objeto sin número o con condición, para que los narre Claude. */
  notas: string[];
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
): UsoDeArmas | { motivo: string } {
  if (!objetos.length) return { efectos: [], nivelExtra: 0, gasto: [], notas: [] };
  const armas = objetos.filter((o) => o.categoria !== "herramientas");
  const herramientas = objetos.filter((o) => o.categoria === "herramientas");
  const vt = armas.reduce((s, o) => s + o.tamano, 0);
  const notas: string[] = [];
  let nivelExtra = 0;
  const empunando = tecnica === ID_ATAQUE_EMPUNADO;

  if (empunando) {
    const soloArrojadiza = armas.find((o) => o.efectos.some((e) => /solo arrojadiz/i.test(e)) || o.categoria === "arrojadizas" && !o.efectos.some((e) => /empu[nñ]ad/i.test(e)));
    if (soloArrojadiza) return { motivo: `${soloArrojadiza.nombre} no se puede empuñar.` };
    const max = modificador(atr.FUE);
    if (vt > max) return { motivo: `Empuñar esas armas suma ${vt} de Valor de Tamaño y su Modificador de Fuerza es ${max} (BUKI001R).` };
  } else if (tecnica === ID_ATAQUE_ARROJADIZO) {
    const noSeLanza = armas.find((o) => o.categoria === "empunadas" && !o.efectos.some((e) => /arroja|proyectil/i.test(e)));
    if (noSeLanza) return { motivo: `${noSeLanza.nombre} es un arma empuñada: no se lanza.` };
    const max = modificador(atr.DES);
    if (vt > max) return { motivo: `Lanzar esas armas suma ${vt} de Valor de Tamaño y su Modificador de Destreza es ${max} (BUKI002R).` };
    if (armas.length > 1) {
      if (conMejoras) return { motivo: "Al lanzar varias armas no se pueden usar las mejoras del Ataque Arrojadizo (BUKI002R)." };
      nivelExtra = armas.length - 1;
    }
  } else if (armas.length && tecnica !== ID_USO_HERRAMIENTAS) {
    notas.push("Armas con otra técnica: el motor suma sus efectos; que la técnica lo permita lo decide Claude (p. ej. Ōgata No Kiryū).");
  }

  const efectos: EfectoCalculado[] = [];
  for (const o of armas) {
    efectos.push(...efectosDe(DAÑO_POR_TAMANO[o.tamano], atr, nivel));
    efectos.push(...efectosDelObjeto(o, empunando, atr, nivel, notas));
  }
  for (const h of herramientas) efectos.push(...efectosDelObjeto(h, false, atr, nivel, notas));

  const gasto = new Map<string, number>();
  for (const o of objetos) if (o.categoria !== "empunadas") gasto.set(o.nombre, (gasto.get(o.nombre) ?? 0) + 1);
  return { efectos, nivelExtra, gasto: [...gasto].map(([nombre, cantidad]) => ({ nombre, cantidad })), notas };
}
