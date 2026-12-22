/**
 * Combate: Ninpō: Shuryō (INGT103E; Ivan, 22-12-2026). Cuatro cascabeles en el suelo, a 5 m como mucho
 * entre sí: una trampa (trampas.ts) de 2,5 m de radio, hasta a 30 m (`centro`), que salta al pisarla.
 * Los gatos muerden con [CCK/2]; si llegan al cuerpo, lo inmovilizan y, mientras siga atrapado, la
 * sustancia le hace [MCCKx1] por turno. Se suelta con Fuerza ≥ el Control de Chakra del usuario −10,
 * y cada turno atrapado suma 10 al usuario.
 */
import { declararSinAccion } from "./aldea.js";
import { aplicarEfecto, estaInconsciente, type Defensa, type ResultadoAtaque } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { sigiloDeTrampa, type Trampa } from "./trampas.js";
import { atributosEnCombate, buscarParticipante, valorDe } from "./preparar.js";
import { conResistencias } from "./resistencias.js";

export const SHURYO = "INGT103E";
/** 5 m de punta a punta. */
const RADIO = 2.5;
const PRESA = /^de dentellada al pisar$/;
const PONZOÑA = /^de ponzona por turno al pisar$/;

export function ponerCascabeles(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (!c || t.id !== SHURYO) return [];
  if (!p.pos) return [`${t.nombre}: sin escenario el motor no sabe dónde están los cascabeles; primero escenario.`];
  const daño = valorDe(t.efectos, PRESA) + valorDe(t.efectos, /^de dano$/);
  // El Daño es de los gatos, no del lanzamiento.
  t.efectos = t.efectos.filter((e) => !/^de da[nñ]o$/i.test(e.tipo.trim()));
  const id = (c.trampas ?? []).reduce((m, x) => Math.max(m, x.id), 0) + 1;
  const trampa: Trampa = {
    id, dueño: p.nombre, nombre: t.nombre, ...p.pos, radio: RADIO, carga: "gatos", lleva: t.nombre, activacion: "pisar",
    sigilo: sigiloDeTrampa(p, "gatos"), desde: c.turno,
    tecnica: { id: SHURYO, nombre: t.nombre, naturaleza: t.naturaleza, nivel: t.nivel, suelta: true, efectos: [{ valor: daño, tipo: "de Daño" }, { valor: valorDe(t.efectos, PONZOÑA), tipo: "de ponzoña" }] },
  };
  c.trampas = [...(c.trampas ?? []), trampa];
  return [`${t.nombre}: cascabeles en ${RADIO} m alrededor de (${trampa.x}, ${trampa.y}) (con centro, donde diga), trampa n.º ${id}. Al rival que entre y no los vea (Sigilo ${trampa.sigilo}) le saltan los gatos: el motor lo deja pendiente`];
}

/** `centro` en usar_tecnica. */
export function moverCascabeles(c: Combate, p: Participante, t: TecnicaLanzada, punto: { x: number; y: number; z?: number }): void {
  if (t.id !== SHURYO) return;
  const x = (c.trampas ?? []).filter((q) => q.carga === "gatos" && q.dueño === p.nombre).at(-1);
  if (!x) return;
  delete x.z;
  Object.assign(x, punto);
}

/** Alguien los pisa sin verlos: los gatos atacan, sin gastar acción. */
export function saltanGatos(c: Combate, t: Trampa, dueño: Participante): void {
  declararSinAccion(c, dueño, { ...t.tecnica!, efectos: t.tecnica!.efectos.map((e) => ({ ...e })) });
}

/** El mordisco llega al cuerpo: queda atrapado. */
export function atraparConGatos(atq: Participante, obj: Participante, t: TecnicaLanzada, defensa: Defensa, r: ResultadoAtaque): string | null {
  if (t.id !== SHURYO || !t.suelta || r.receptor !== obj.nombre || (defensa === "bloqueo" && r.daño <= 0)) return null;
  const fuerza = Math.max(0, atributosEnCombate(atq).CCK - 10);
  obj.efectos = obj.efectos.filter((e) => e.origen !== SHURYO);
  obj.efectos.push({ nombre: "Inmovilización", valor: fuerza, nivel: null, turnos: null, origen: SHURYO, tecnica: t.nombre, lanzador: atq.nombre });
  const veneno = valorDe(t.efectos, /^de ponzona$/);
  for (const e of conResistencias(obj, [{ nombre: "Daño por Turno", valor: veneno, nivel: null, turnos: null, origen: SHURYO, tecnica: t.nombre, veneno: true }], t)) aplicarEfecto(obj, e);
  return `Los gatos inmovilizan a ${obj.nombre} y le inyectan veneno (${veneno} por turno mientras siga atrapado). Para soltarse, resistir_control con liberandose: su Fuerza contra ${fuerza}, 10 más por cada turno atrapado.`;
}

export const presaDeGatos = (p: Participante) => p.efectos.find((e) => e.nombre === "Inmovilización" && e.origen === SHURYO);

/** Al cerrar el turno: aprietan más, o lo sueltan si quien los llamó ha caído. */
export function gatosAlFinal(c: Combate): string[] {
  const avisos: string[] = [];
  for (const p of c.participantes) {
    const e = presaDeGatos(p);
    if (!e) continue;
    const dueño = buscarParticipante(c, e.lanzador ?? "");
    if (!dueño || dueño.escapado || estaInconsciente(dueño)) {
      p.efectos = p.efectos.filter((x) => x.origen !== SHURYO);
      p.atrapado = 0;
      avisos.push(`Los gatos de ${e.tecnica} sueltan a ${p.nombre}.`);
      continue;
    }
    e.valor += 10;
    avisos.push(`${p.nombre} sigue atrapado por los gatos de ${e.tecnica}: ahora necesita ${e.valor} de Fuerza.`);
  }
  return avisos;
}
