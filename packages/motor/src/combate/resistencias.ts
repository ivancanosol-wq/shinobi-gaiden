/** Combate: resistencias (parte de combate.ts, dividido por mecánica el 19-12-2026). */
import type { ModoArma } from "../armas.js";
import { TECNICAS_QUE_CORTAN, VARIANTE_QUE_CORTA } from "../cortes.js";
import { calcularChakra, calcularVida, modificador, type Atributos, type Cuerpo } from "../atributos.js";
import { tirarDado, type Aleatorio } from "../dados.js";
import { calcularFormula, efectosDe, type Atr, type EfectoCalculado } from "../pasivas.js";
import { reglaEspecialidad, type CondicionEsp, type ReglaEspecialidad } from "../especialidades.js";
import type { DatosInvocacion, InvocacionCalculada, FichaJefe } from "../invocaciones.js";
import { type EfectoActivo, type Participante, type TecnicaLanzada } from "./base.js";
import { nivelIntensidad, normal, valorDe } from "./preparar.js";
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

export const RESISTE: Record<"veneno" | "sangrado" | "katon" | "bukijutsu" | "cortes", RegExp> = {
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
