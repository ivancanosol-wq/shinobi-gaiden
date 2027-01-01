/**
 * Chakura Tō (normas 15.4; Ivan, 25-12-2026): armas que canalizan chakra, con cualquier forma. En una
 * ofensiva, por 20 de Chakra, una ventaja: +[MCCKx1] a un efecto del arma, anular uno de los negativos
 * o chocar contra ninjutsu.
 *
 * Se escriben «Chakura Tō: Katana»: son la Katana de objetos.md, con la ventaja a su alcance. No se
 * venden: solo se reciben. Lo son también:
 * - La Nudillera Kunai de un Sarutobi («Todo Sarutobi recibe al graduarse una Chakura Tō»).
 * - Los senbon de un Yuki con Kōri No Kyōka, que además se empuñan, y los de un Kodon, que sustituyen a
 *   sus shurikens: gastan los que lleva.
 * - El arma empuñada de un Senju con el Budōin activo (lo mira quien pregunta: `todas`).
 */
import type { ModoArma, ObjetoEnUso } from "./armas.js";
import { modificador } from "./atributos.js";
import type { Atr, EfectoCalculado } from "./pasivas.js";
import { buscarLlevado, unidadesDe, type Inventario } from "./inventario.js";
import type { ObjetoCatalogo } from "./tienda.js";

export const COSTE_CHAKURA_TO = 20;
const n = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const PREFIJO = /^\s*chakura\s+t[oō]\s*[:–—-]\s*/i;
export const esChakuraTo = (nombre: string): boolean => PREFIJO.test(nombre.normalize("NFC"));
/** El arma que es, sin el «Chakura Tō». */
export const formaDeChakuraTo = (nombre: string): string => nombre.normalize("NFC").replace(PREFIJO, "").trim();

/** De quién es: cambia qué armas suyas lo son. */
export interface Portador {
  /** Apellido, que es el clan. */
  clan?: string;
  especialidades?: readonly string[];
}
export type ArmaDeUso = ObjetoCatalogo & {
  chakura?: true;
  /** La usa a su manera, no como dice su tabla (armas.ts, usosDe). */
  usoPropio?: true;
  /** Con qué nombre la gasta del inventario, si es otro. */
  gasta?: string;
};
export const clanDe = (nombre: string): string => n(nombre.trim().split(/\s+/).at(-1) ?? "");
const KYOKA = "YUKI203E";

/** Un arma del catálogo por su nombre, también como Chakura Tō. */
export function buscarArma(catalogo: readonly ObjetoCatalogo[], pedido: string, de: Portador = {}): ArmaDeUso | undefined {
  const forma = n(formaDeChakuraTo(pedido));
  const o = catalogo.find((x) => n(x.nombre) === n(pedido)) ?? catalogo.find((x) => n(formaDeChakuraTo(x.nombre)) === forma);
  if (!o) return undefined;
  if (o.categoria === "herramientas") return esChakuraTo(pedido) ? undefined : o;
  const yuki = forma === "senbon" && !!de.especialidades?.includes(KYOKA);
  const kodon = forma === "senbon" && de.clan === "kodon" && esChakuraTo(pedido);
  const suya = yuki || kodon || (de.clan === "sarutobi" && forma === "nudillera kunai");
  if (!suya && !esChakuraTo(pedido) && !esChakuraTo(o.nombre)) return o;
  return {
    ...o,
    nombre: esChakuraTo(o.nombre) ? o.nombre : `Chakura Tō: ${o.nombre}`,
    chakura: true,
    ...(yuki ? { uso: "Empuñar y arrojar", usoPropio: true as const, gasta: o.nombre } : kodon ? { gasta: "Shuriken" } : suya ? { uso: "Empuñar, arrojar y Taijutsu", usoPropio: true as const, gasta: o.nombre } : {}),
  };
}

/** Con qué nombre la lleva en el inventario; null si no la lleva. Una Chakura Tō vale como el arma que es, no al revés. */
export function enInventario(inv: Inventario, o: ArmaDeUso): string | null {
  for (const nombre of [o.nombre, o.gasta]) if (nombre && buscarLlevado(inv, nombre)) return nombre;
  const forma = n(formaDeChakuraTo(o.nombre));
  return inv[o.categoria].find((x) => esChakuraTo(x.nombre) && n(formaDeChakuraTo(x.nombre)) === forma)?.nombre ?? null;
}
/** Con cuántas puede atacar: las arrojadizas, por unidad; las empuñadas, cada una. */
export function cuantasLleva(inv: Inventario, nombre: string): number {
  const b = buscarLlevado(inv, nombre);
  return b?.categoria === "empunadas" ? b.indices.length : unidadesDe(inv, nombre);
}

/** Saca de «con» la ventaja que pide: «Chakura Tō:Sangrado», «Chakura Tō:anular», «Chakura Tō:ninjutsu»; y el efecto de Ryūha, «Ryūha:Lesión». */
export function separarVentajas(con: string[]): { con: string[]; ventaja?: string; ryuha?: string; mecanismo?: true } {
  const r: { con: string[]; ventaja?: string; ryuha?: string; /** Sale del Kit de Trampas que lleva en el cuerpo (manta.ts). */ mecanismo?: true } = { con: [] };
  for (const x of con) {
    if (/^\s*chakura/i.test(x)) r.ventaja = formaDeChakuraTo(x) || "efecto";
    else if (/^\s*ry[uū]ha/i.test(x.normalize("NFC"))) r.ryuha = x.split(":")[1]?.trim() ?? "";
    else if (/^\s*kit de trampas/i.test(x)) r.mecanismo = true;
    else r.con.push(x);
  }
  return r;
}

/** Un arma en las ventanas del turno: qué puede subir si es una Chakura Tō. */
export interface ArmaConVentajas {
  nombre: string;
  ventajas?: string[];
  /** Solo lo es empuñada (Budōin de un Senju). */
  soloEmpunada?: true;
}
/** Los efectos del arma que la ventaja puede subir. */
export const ventajasDeArma = (o: Pick<ObjetoEnUso, "efectos">): string[] => ["Daño", ...["Sangrado", "Lesión"].filter((v) => o.efectos.some((e) => n(e).includes(`de ${n(v)}`)))];
/** Las ventajas que puede elegir con esas armas; ninguna si no lleva una Chakura Tō. */
export function ventajasCon(tecnica: string, objetos: string[], lleva: ArmaConVentajas[]): string[] {
  if (tecnica === "BUKI003R") return [];
  const arroja = tecnica === "BUKI002R" || tecnica === "BUKI201E";
  const suyas = lleva.filter((h) => h.ventajas && objetos.includes(h.nombre) && !(arroja && h.soloEmpunada));
  return suyas.length ? [...new Set(suyas.flatMap((h) => h.ventajas!)), "ninjutsu"] : [];
}

/** Lo que da la ventaja que elige, por 20 de Chakra. */
export function ventajaDeChakuraTo(
  pide: string,
  armas: readonly (ObjetoEnUso & { chakura?: true })[],
  efectos: readonly EfectoCalculado[],
  atr: Atr,
  modo: ModoArma | undefined,
  /** Budōin de Bukijutsu: cualquier arma que empuñe lo es. */
  todas = false,
): { motivo: string } | { efectos: EfectoCalculado[]; contraNinjutsu?: true; nota: string } {
  if (!armas.some((o) => o.chakura) && !(todas && modo === "empuñada")) return { motivo: "Ninguna de esas armas es una Chakura Tō (normas 15.4)." };
  const que = n(pide);
  if (/ninjutsu/.test(que)) return { efectos: [], contraNinjutsu: true, nota: "Chakura Tō: este golpe puede chocar contra ninjutsu" };
  if (/^anular/.test(que)) return { efectos: [], nota: "Chakura Tō: anula uno de los efectos negativos del arma" };
  const suyos = efectos.filter((e) => e.valor !== null && /^de (sangrado|lesion|dano por turno|dano)\b/.test(n(e.tipo)));
  const pedido = /^efecto$/.test(que) ? undefined : suyos.find((e) => n(e.tipo).includes(que));
  if (!pedido && !/^efecto$/.test(que)) return { motivo: `Ese arma no hace «${pide}»: la ventaja de la Chakura Tō es uno de sus efectos (${[...new Set(suyos.map((e) => e.tipo.replace(/^de /, "")))].join(", ")}), «anular» o «ninjutsu».` };
  const especial = suyos.filter((e) => /^de (sangrado|lesion)/.test(n(e.tipo))).sort((a, b) => b.valor! - a.valor!)[0];
  const tipo = (pedido ?? especial)?.tipo ?? "de Daño";
  const valor = modificador(atr.CCK);
  return { efectos: [{ valor, tipo }], nota: `Chakura Tō: +${valor} ${tipo}` };
}
