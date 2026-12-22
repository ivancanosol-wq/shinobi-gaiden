/**
 * Combate: bolas de veneno inflamable (Abura Shotto, INSA001R; Ivan, 21-12-2026).
 *
 * - Requiere la invocación del usuario a 2 m o menos. Cada bola es un golpe aparte
 *   (unidades.ts: cuesta 20 del usuario y 15 «de la invocación», que paga el usuario
 *   como todo lo de sus invocaciones: 35 por bola).
 * - La bola que llega al cuerpo no hace daño: se le queda pegada («Aceite inflamable»).
 * - Las bolas explotan al entrar en contacto con cualquier jutsu Katon (Ivan): el Katon que
 *   le llega al cuerpo las hace estallar todas; cada una hace su [CCK/2] de Daño a quien
 *   esté a 1 m o menos del pegado (él incluido).
 */
import { recibir, type ResultadoAtaque } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { distanciaEntre } from "./posiciones.js";
import { normal } from "./preparar.js";
import { elementoLanzada } from "./resistencias.js";
import { DEL_USUARIO_Y_INVOCACION } from "../unidades.js";
import { pagarChakra } from "./senjutsu.js";

export const ABURA_SHOTTO = "INSA001R";
export const ACEITE = "Aceite inflamable";
const EXPLOSION = /^de dano por explosion$/;
const RADIO = 1;

/** La invocación debe estar a 2 m o menos de quien la lanza. */
export function motivoAbura(c: Combate, p: Participante, id: string): string | null {
  if (id !== ABURA_SHOTTO) return null;
  // La lanza el usuario o la propia salamandra (tecnica_npc con su nombre): cuenta la pareja.
  const usuario = p.invocador ? c.participantes.find((x) => x.nombre === p.invocador) : p;
  if (!usuario) return null;
  const suyas = p.invocador ? [p] : c.participantes.filter((x) => x.invocador === p.nombre && !x.escapado && x.vida > 0);
  if (!suyas.length) return `Abura Shotto requiere la invocación de ${p.nombre} en el combate.`;
  if (!usuario.pos || suyas.some((x) => !x.pos || distanciaEntre(x.pos, usuario.pos!) <= 2.05)) return null;
  return `Abura Shotto requiere la invocación a 2 m o menos de ${usuario.nombre}.`;
}

/** Al lanzarla: el daño no va en el golpe, va en la bola que se pega. */
export function cargarBolas(t: TecnicaLanzada): string[] {
  if (t.id !== ABURA_SHOTTO) return [];
  const e = t.efectos.find((x) => x.valor !== null && EXPLOSION.test(normal(x.tipo).trim()));
  if (!e) return [];
  t.bolaInflamable = e.valor!;
  t.efectos = t.efectos.filter((x) => x !== e);
  return [`${t.nombre}: cada bola que llegue se queda pegada y estalla (${e.valor} de Daño, 1 m) cuando le toque un jutsu Katon`];
}

/** Tras un golpe resuelto: pega la bola o, si es Katon, hace estallar las que lleve. */
export function golpeDeAceite(c: Combate, obj: Participante, t: TecnicaLanzada, r: ResultadoAtaque): string | null {
  if (r.receptor !== obj.nombre) return null;
  if (t.bolaInflamable) {
    const previa = obj.efectos.find((e) => e.nombre === ACEITE);
    if (previa) {
      previa.usos = (previa.usos ?? 1) + 1;
      previa.valor = Math.max(previa.valor, t.bolaInflamable);
    } else obj.efectos.push({ nombre: ACEITE, valor: t.bolaInflamable, nivel: null, turnos: null, origen: t.id, tecnica: t.nombre, usos: 1 });
    const n = obj.efectos.find((e) => e.nombre === ACEITE)!.usos!;
    return `${obj.nombre} lleva ${n} bola${n > 1 ? "s" : ""} de veneno inflamable pegada${n > 1 ? "s" : ""}.`;
  }
  if (!elementoLanzada(t).includes("katon")) return null;
  const aceite = obj.efectos.find((e) => e.nombre === ACEITE);
  if (!aceite) return null;
  obj.efectos = obj.efectos.filter((e) => e !== aceite);
  const n = aceite.usos ?? 1;
  const daño = aceite.valor * n;
  const alcanzados = c.participantes.filter((q) => q === obj || (q.pos && obj.pos && !q.escapado && distanciaEntre(q.pos, obj.pos) <= RADIO + 0.05));
  const partes = alcanzados.map((q) => {
    recibir(q, daño, []);
    return `${q.nombre} ${daño} (${q.vida} / ${q.vidaMax})`;
  });
  return `El Katon hace estallar ${n} bola${n > 1 ? "s" : ""} de ${aceite.tecnica}: ${partes.join(", ")}.`;
}

/**
 * «N de Chakra del usuario y M de la invocación por X» (Ivan, 21-12-2026): si la invocación es un
 * jefe (tiene su propio Chakra), M por unidad lo paga el jefe y el resto el usuario; con una
 * invocación normal lo paga todo el usuario. Devuelve la frase del reparto, o null si no aplica.
 */
export function pagarConInvocacion(c: Combate, lanza: Participante, costeTexto: string, cantidad: number, total: number): string | null {
  const m = DEL_USUARIO_Y_INVOCACION.exec(costeTexto);
  if (!m) return null;
  const usuario = lanza.invocador ? c.participantes.find((x) => x.nombre === lanza.invocador) : lanza;
  const inv = lanza.invocador ? lanza : c.participantes.find((x) => x.invocador === lanza.nombre && x.invocacion?.jefe && !x.escapado && x.vida > 0);
  if (!usuario || !inv?.invocacion?.jefe) return null;
  const suyo = Math.min(total, Number(m[2]) * cantidad);
  pagarChakra(usuario, total - suyo);
  pagarChakra(inv, suyo);
  return `${usuario.nombre} paga ${total - suyo} de Chakra (${usuario.chakra} / ${usuario.chakraMax}) y ${inv.nombre} ${suyo} (${inv.chakra} / ${inv.chakraMax})`;
}
