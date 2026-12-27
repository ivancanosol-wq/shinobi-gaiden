/**
 * Combate: efectos que solo decía el texto de su técnica y ahora aplica el motor (Ivan, 24-12-2026: «Si» a
 * los doce grupos del repaso). Los números son los de cada texto; lo que el texto no dice:
 * - Derribar (Juuteki Gokou): levantarse cuesta 1 segundo del movimiento del turno siguiente.
 * - Manzen Shotto quita su Reducción de Esquiva solo contra la siguiente flecha.
 * - Saibou Kyuoin: la aguja clavada drena mientras se mantenga; el usuario no pasa de su Salud máxima y la
 *   víctima pierde solo lo que él recupera.
 * - Ratto Rendan: quien está entre el salto y la caída, fuera del impacto, recibe los golpes aéreos.
 * (Decisiones de Claude.)
 */
import { METROS_CUERPO } from "../alcances.js";
import type { EfectoCalculado } from "../pasivas.js";
import type { Combate, EfectoActivo, Participante, TecnicaLanzada } from "./base.js";
import { efectosAlCuerpo, estaInconsciente, radioDeArea, recibir, type ResultadoAtaque } from "./ataque.js";
import { quitarInvocacion } from "./invocaciones.js";
import { distanciaPlana } from "./posiciones.js";
import { atributosEnCombate, buscarParticipante, valorDe } from "./preparar.js";

/** «Gasta un 20 % extra al usar chakra» (Kumo No Akumu, Jigoku No Wāgu). */
export const COSTE_POR_CIENTO = "Chakra de más (%)";
/** Contra quien la lleva, sus esquivas valen menos (Nukui, Hitoaka Sakebi). */
export const MENOS_ESQUIVA = "Reducción de Esquiva";
/** Sakkaku: no puede salir del genjutsu por sí mismo. */
export const SIN_SALIDA = "Sin poder salir";
export const SALUD_ABSORBIDA = "Salud absorbida";
const MANZEN = "YOIC301E";
const ZIGZAG = "Flecha en zigzag";
const SEIGEN = "KONJ003R";
const YOCHU = "KAMI102E";

/** Lo que deja en el cuerpo un efecto de estos (`t`, su tipo sin «de»); null si no es de los suyos. */
export function efectoDelTexto(t: string, valor: number | null, todos: EfectoCalculado[], mantenida: boolean): Pick<EfectoActivo, "nombre" | "valor" | "turnos"> & { reciente?: boolean; veneno?: boolean; porTurno?: boolean } | null {
  if (valor === null) return null;
  // Chishi Doku: lo que hace el veneno al turno siguiente, con sus mejoras.
  const siguiente = /^(vida|chakra) al turno siguiente$/.exec(t)?.[1];
  if (siguiente) {
    const clave = (e: EfectoCalculado) => e.tipo.toLowerCase();
    const turnos = todos.some((e) => /el efecto del turno siguiente dura 1 turno m[aá]s/.test(clave(e))) ? 2 : 1;
    if (siguiente === "chakra") return { nombre: "Chakra drenado", valor, turnos, porTurno: true, reciente: true };
    const mas = todos.some((e) => /el daño del turno siguiente pasa a/.test(clave(e))) ? 2 : 1;
    return { nombre: "Daño por Turno", valor: valor * mas, turnos, veneno: true, reciente: true };
  }
  if (t === "porcentaje de chakra de mas") return { nombre: COSTE_POR_CIENTO, valor, turnos: 2 };
  if (t === "turnos sin poder salir") return { nombre: SIN_SALIDA, valor, turnos: valor };
  if (t === "salud que absorbe por turno" && mantenida) return { nombre: SALUD_ABSORBIDA, valor, turnos: null };
  return null;
}

/** Turnos que alargan las mejoras un Daño por Turno: «El daño latente dura 2 turnos más» (Surudoi Ha). */
export const turnosDeMasLatente = (efectos: EfectoCalculado[]): number => efectos.reduce((s, e) => s + Number(/daño latente dura (\d+) turnos m[aá]s/i.exec(e.tipo)?.[1] ?? 0), 0);

/** Lo que le resta a la Esquiva de `o` contra esta técnica. */
export const menosEsquiva = (o: Participante, t: TecnicaLanzada): number => o.efectos.reduce((s, e) => s + (e.nombre === MENOS_ESQUIVA ? e.valor : 0), 0) + (t.zigzag ?? 0);

/** Manzen Shotto prepara la siguiente flecha del Amanoyumi. */
export function prepararZigzag(p: Participante, t: TecnicaLanzada): string[] {
  if (t.id === MANZEN) {
    const valor = valorDe(t.efectos, /^de reduccion de esquiva$/);
    t.efectos = [];
    p.efectos = [...p.efectos.filter((e) => e.nombre !== ZIGZAG), { nombre: ZIGZAG, valor, nivel: null, turnos: 2, origen: t.id, tecnica: t.nombre }];
    return [`${t.nombre}: su siguiente flecha va en zigzag: ${valor} menos de potencial de Esquiva para quien la esquive`];
  }
  const e = /^YOIC/.test(t.id) ? p.efectos.find((x) => x.nombre === ZIGZAG) : undefined;
  if (!e || (t.arma !== "arrojadiza" && !t.proyectil && !t.efectos.some((x) => x.valor && /^de daño/i.test(x.tipo)))) return [];
  p.efectos = p.efectos.filter((x) => x !== e);
  t.zigzag = e.valor;
  return [`${e.tecnica}: la flecha va en zigzag (−${e.valor} de Esquiva contra ella)`];
}

/** Por qué a este no le hace nada: Seigen, «si supera con su Control de Chakra la Fuerza del oponente»; las larvas, «a todos los que no sean Kamizuru». */
export function motivoDelTexto(a: Participante, o: Participante, t: TecnicaLanzada): string | null {
  if (t.id === YOCHU && o.recursos?.Enjambres && o.recursos.Enjambres.aLaVez === undefined && valorDe(t.efectos, /^de chakra drenado por turno$/)) return `Las larvas de ${t.nombre} no drenan a ${o.nombre}, que es Kamizuru.`;
  if (t.id !== SEIGEN) return null;
  const [cck, fue] = [atributosEnCombate(a).CCK, atributosEnCombate(o).FUE];
  return cck > fue ? null : `${o.nombre} se quita las cadenas de ${t.nombre}: su Fuerza (${fue}) aguanta el Control de Chakra de ${a.nombre} (${cck}).`;
}

/** Ratto Rendan contra quien solo se cruza en el salto: sus golpes aéreos, sin área; null si no es el caso. */
export function golpeAereo(a: Participante, o: Participante, t: TecnicaLanzada): TecnicaLanzada | null {
  const valor = valorDe(t.efectos, /^de golpes durante el salto$/);
  if (!valor || !a.pos || !o.pos || !t.centro || distanciaPlana(o.pos, t.centro) <= radioDeArea(t) + 0.05) return null;
  // Toca a quien esté a 2 m o menos de su salto.
  const v = { x: t.centro.x - a.pos.x, y: t.centro.y - a.pos.y };
  const k = ((o.pos.x - a.pos.x) * v.x + (o.pos.y - a.pos.y) * v.y) / (v.x ** 2 + v.y ** 2 || 1);
  if (k < 0 || k > 1 || distanciaPlana(o.pos, { x: a.pos.x + v.x * k, y: a.pos.y + v.y * k }) > METROS_CUERPO + 0.05) return null;
  const { centro: _, ...resto } = t;
  return { ...resto, nombre: `Golpes aéreos de ${t.nombre}`, efectos: [{ valor, tipo: "de Daño" }] };
}

/** El Chakra que roba o absorbe un golpe que llega (Dorobō No Hitto, Chakra No Hoshoku). De un clon no se absorbe nada: desaparece. */
export function robarChakra(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada, r: ResultadoAtaque): string | null {
  const quiere = valorDe(t.efectos, /^de chakra que (roba|absorbe)$/);
  if (!quiere || r.receptor !== o.nombre) return null;
  if (o.invocacion?.clon && valorDe(t.efectos, /^de chakra que absorbe$/)) {
    quitarInvocacion(c, o);
    return `${o.nombre} era un clon: desaparece y ${a.nombre} no absorbe nada.`;
  }
  const n = Math.min(quiere, o.chakra);
  o.chakra -= n;
  a.chakra = Math.min(a.chakraMax, a.chakra + n);
  return `${a.nombre} le quita ${n} de Chakra a ${o.nombre} (${o.chakra} / ${o.chakraMax}) y se lo queda (${a.chakra} / ${a.chakraMax}).`;
}

/** Al cerrar el turno: la aguja de Saibou Kyuoin pasa Salud de la víctima al usuario. */
export function saludAlFinal(c: Combate): string[] {
  const avisos: string[] = [];
  for (const o of c.participantes)
    for (const e of o.efectos.filter((x) => x.nombre === SALUD_ABSORBIDA)) {
      const a = buscarParticipante(c, e.de ?? "");
      if (!a || o.escapado || estaInconsciente(a)) continue;
      const n = Math.min(e.valor, a.cuerpo.salud - a.cuerpoActual.salud, o.cuerpoActual.salud - 1);
      if (n <= 0) continue;
      a.cuerpoActual.salud += n;
      o.cuerpoActual.salud -= n;
      avisos.push(`${a.nombre} recupera ${n} de Salud (${a.cuerpoActual.salud}) y ${o.nombre} la pierde (${o.cuerpoActual.salud}).`);
    }
  return avisos;
}

/** Akuma Ryoushi Kinya: «aumentando el daño por cada par de brazos empleado». Con el Onigumo activo, el suyo y los dos que le crecen (normas: con mayor dominio, el máximo). */
export function sumarBrazos(p: Participante, t: TecnicaLanzada): string[] {
  const cada = valorDe(t.efectos, /^de mas por par de brazos$/);
  if (!cada) return [];
  t.efectos = t.efectos.filter((e) => !/por par de brazos/i.test(e.tipo));
  const pares = 1 + (p.mantenidas.some((m) => m.id === "KIDO101B") ? 2 : 0);
  t.efectos.push({ valor: cada * pares, tipo: "de Daño" });
  return [`${pares} par${pares > 1 ? "es" : ""} de brazos: +${cada * pares} de Daño`];
}

/** Atacan sin dejar daño: absorben Chakra o clavan la aguja que drena Salud. */
export const clavaODrena = (t: TecnicaLanzada): boolean => valorDe(t.efectos, /^de (chakra que (roba|absorbe)|salud que absorbe por turno)$/) > 0;

/** Rensa Nenshou: las cadenas al rojo «hacen daño abrasivo a todo lo que tocan, incluido el usuario». */
export function quemarseConCadenas(p: Participante, t: TecnicaLanzada): string[] {
  const valor = valorDe(t.efectos, /^de lesion en golpes de cadena$/);
  if (!valor) return [];
  recibir(p, 0, efectosAlCuerpo([{ valor, tipo: "de Lesión por Quemadura" }], t.id));
  return [`las cadenas al rojo queman también a ${p.nombre}: ${valor} de Lesión`];
}

/** Esquiva de más que dan las técnicas que mantiene (Numa No Dansu, Hon Nō, Gōruden Ozaru). */
const MAS_ESQUIVA = /^de esquiva$/;
export const masEsquiva = (p: Participante): number => p.mantenidas.reduce((s, m) => s + valorDe(m.efectos ?? [], MAS_ESQUIVA), 0);
/** Al activarla con la Esquiva ya usada este turno, le suma lo suyo. */
export function sumarEsquiva(p: Participante, t: TecnicaLanzada, mantiene: boolean): string[] {
  const valor = mantiene ? valorDe(t.efectos, MAS_ESQUIVA) : 0;
  if (!valor || p.mantenidas.some((m) => m.id === t.id)) return [];
  if (p.esquiva) p.esquiva.potencial += valor;
  return [`${t.nombre}: +${valor} de potencial de Esquiva mientras la mantenga`];
}
