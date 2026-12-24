/** Combate: senjutsu (parte de combate.ts, dividido por mecánica el 19-12-2026). */
import type { ModoArma } from "../armas.js";
import { TECNICAS_QUE_CORTAN, VARIANTE_QUE_CORTA } from "../cortes.js";
import { calcularChakra, calcularVida, modificador, type Atributos, type Cuerpo } from "../atributos.js";
import { tirarDado, type Aleatorio } from "../dados.js";
import { calcularFormula, efectosDe, type Atr, type EfectoCalculado } from "../pasivas.js";
import { reglaEspecialidad, type CondicionEsp, type ReglaEspecialidad } from "../especialidades.js";
import type { DatosInvocacion, InvocacionCalculada, FichaJefe } from "../invocaciones.js";
import { estaInconsciente } from "./ataque.js";
import { type Combate, type ModoSennin, type Participante } from "./base.js";
import { clonesDe, sacarClones } from "./clones.js";
import { quemarPorChakra } from "./clanes-npc.js";
import { atributosEnCombate, modDe } from "./preparar.js";
import { reglasDe } from "./tecnicas.js";
// ---------------------------------------------------------------------------
// Senjutsu (normas 10.1)
// ---------------------------------------------------------------------------

export const RESERVA_MODO: Record<ModoSennin, number> = { inicial: 100, imperfecto: 200, perfecto: 300 };
export const PUNTOS_PARA_ENTRAR: Record<ModoSennin, number> = { inicial: 3, imperfecto: 5, perfecto: 10 };
export const BONO_CUERPO: Record<ModoSennin, number> = { inicial: 0, imperfecto: 5, perfecto: 10 };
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
  if (p.chakraEsVida) p.vida = Math.min(p.vida, p.chakra); // el ente de Youkai (seres.ts)
  quemarPorChakra(p, coste);
}

export function cuerpoSennin(p: Participante, modo: ModoSennin, signo: number): void {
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

/** Bunshin Meisō: «hasta 3 Kage Bunshin que solo reúnen chakra natural meditando». */
export const MEISO = "SENJ201E";
const CLONES_MEISO = 3;

/**
 * Salen meditando y siguen así, quietos, hasta que algo los deshace (o los deshace su dueño, con invocacion
 * «desinvocar»): entonces le dan lo reunido (Ivan, 24-12-2026). Cada uno, 1 punto por turno (2 en la Ciudad
 * de Invocación) y [MCCKx1] como mucho.
 */
function sacarMeiso(c: Combate, p: Participante, cuantos: number, ciudad: boolean): string {
  const m = modDe(atributosEnCombate(p), "CCK");
  const antes = clonesDe(c, p);
  sacarClones(c, p, { id: MEISO, nombre: "Bunshin Meisō", naturaleza: "Ninjutsu", nivel: 3, efectos: [] }, { cuantos: () => cuantos });
  const nuevos = clonesDe(c, p).filter((x) => !antes.includes(x));
  for (const x of nuevos) x.invocacion!.clon!.medita = { puntos: 0, tope: m, porTurno: ciudad ? 2 : 1 };
  return `Salen a meditar ${nuevos.map((x) => x.nombre).join(", ")}: cada uno reúne ${ciudad ? 2 : 1} de chakra natural por turno, ${m} como mucho, y se lo da a ${p.nombre} al deshacerse (invocacion «desinvocar», o si lo destruyen).`;
}

/** Al cerrar el turno. */
export function meditarAlFinal(c: Combate): void {
  for (const x of c.participantes) {
    const m = x.invocacion?.clon?.medita;
    if (m && !estaInconsciente(x)) m.puntos = Math.min(m.tope, m.puntos + m.porTurno);
  }
}

/** Al deshacerse uno, sus puntos pasan a su dueño, que se vuelve estatua si se pasa. */
export function entregarNatural(x: Participante, p: Participante | undefined): string | null {
  const n = x.invocacion?.clon?.medita?.puntos ?? 0;
  const s = p?.senjutsu;
  if (!p || !s || !n || s.estatua) return null;
  s.puntos += n;
  if (s.puntos <= maxNatural(p)) return `${p.nombre} recibe ${n} de chakra natural de ${x.nombre} (${s.puntos}/${maxNatural(p)}).`;
  s.estatua = true;
  return `${p.nombre} recibe ${n} de chakra natural de ${x.nombre} y pasa de ${maxNatural(p)}: se convierte en estatua de su pacto (normas 10.1).`;
}

/**
 * Normas 10.1. meditar: +1 punto por turno (el doble en la Ciudad de
 * Invocación); con Bunshin Meisō, `clones` saca Kage Bunshin a meditar con él; con más
 * de 10, estatua. convertir: una vez por turno, 50 de Chakra → 1 punto.
 * entrar: con 3 (Inicial), 5 (Imperfecto) o 10 (Perfecto) puntos; Imperfecto y
 * Perfecto dan +5 y +10 a las estadísticas de cuerpo. salir: no con más de 7
 * puntos en Inicial o Imperfecto. recargar: 1 punto → 25 de Chakra en la
 * reserva del modo (100, 200 o 300). potenciar: 1 punto → +[MCCKx2] de Daño a
 * la última técnica que ha lanzado.
 */
export function accionSenjutsu(p: Participante, a: AccionSenjutsu, c?: Combate): { resumen: string } | { motivo: string } {
  const s = p.senjutsu;
  if (!s) return { motivo: `${p.nombre} no tiene Senjutsu (normas 10.1).` };
  if (s.estatua) return { motivo: `${p.nombre} es una estatua de su pacto.` };
  switch (a.tipo) {
    case "meditar": {
      if (estaInconsciente(p)) return { motivo: `${p.nombre} está inconsciente.` };
      const clones = Math.max(0, Math.floor(a.clones ?? 0));
      if (clones) {
        // Kage Bunshin que meditan: solo con Bunshin Meisō (SENJ201E).
        if (!reglasDe(p).some((r) => r.regla.senjutsu?.clones)) return { motivo: `${p.nombre} no tiene Bunshin Meisō (SENJ201E): sus clones no reúnen chakra natural.` };
        if (p.invocador) return { motivo: "Un clon no puede usar esa técnica." };
        const fuera = c ? clonesDe(c, p, MEISO).length : 0;
        if (!c || fuera + clones > CLONES_MEISO) return { motivo: `Bunshin Meisō admite ${CLONES_MEISO} clones meditando y ${p.nombre} ya tiene ${fuera}.` };
      }
      // Medita inmóvil (SENJ101B): no si ya se ha movido este turno, y luego no se mueve más.
      if ((p.segundosMovidos ?? 0) > 0) return { motivo: `${p.nombre} se ha movido este turno: para reunir chakra natural hay que meditar inmóvil (SENJ101B).` };
      p.quieto = "medita inmóvil para reunir chakra natural (SENJ101B)";
      const suma = a.ciudad ? 2 : 1;
      s.puntos += suma;
      if (s.puntos > maxNatural(p)) {
        s.estatua = true;
        return { resumen: `${p.nombre} reúne demasiado chakra natural (${s.puntos}): pierde el control y se convierte en estatua de su pacto (normas 10.1).` };
      }
      return { resumen: `${p.nombre} medita, inmóvil y con los ojos cerrados: +${suma} de chakra natural (${s.puntos}/${maxNatural(p)}).${clones && c ? ` ${sacarMeiso(c, p, clones, !!a.ciudad)}` : ""}` };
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
export function finDeTurnoSenjutsu(p: Participante): string[] {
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
