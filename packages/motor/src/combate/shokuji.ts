/**
 * Comer en combate: Shokuji No Jutsu y su rama (Akimichi; Ivan, 26-12-2026).
 *
 * - Shokuji (AKIM003R): recupera la Gordura perdida. Si no le faltaba nada, contando la que tiene metida en
 *   jutsus que aún duran, ese turno regenera el doble de Chakra (`Participante.comioLleno`), antes o después de comer.
 *   Con sus mejoras de Resistencia, un escudo hasta que se gaste; al volver a comer se renueva, no se suma.
 * - Kuishinbō (AKIM302E): cada vez que come, [MCCKx1] de Salud este turno y el siguiente; no se acumula, se renueva.
 *   Cuesta 10 de Chakra cada vez.
 * - Sokuseki (AKIM303E): come en cualquier turno, sin esperar el cooldown, por 10 de Chakra si no había pasado;
 *   [MFUEx1] más de Gordura máxima (`maximoDeGordura`) y el Shokuji sin mejoras no le cuesta Chakra.
 * Los costes son los de su ficha («si es una técnica, lo que ponga»; Ivan, 27-12-2026).
 * Las dos actúan solas al comer: no se lanzan (`motivoSeComeSolo`).
 */
import type { Participante } from "./base.js";
import { gorduraApartada } from "./gordura.js";
import { quitarEfecto } from "./ataque.js";
import { recuperarRecurso } from "./medidores.js";
import { moverAumento } from "./preparar.js";
import { formulaDe } from "./tecnicas.js";

export const SHOKUJI = "AKIM003R";
export const KUISHINBO = "AKIM302E";
export const SOKUSEKI = "AKIM303E";

/** Lo que cuesta cada una al usarla. */
const COSTE = 10;

const tiene = (p: Participante, id: string): boolean => !!p.especialidades?.includes(id);

/** Karorī Kontorōru: 20 + [MCCKx1], y lo que añade Sokuseki. */
export const maximoDeGordura = (p: Participante): number => 20 + formulaDe(p, "MCCKx1") + (tiene(p, SOKUSEKI) ? formulaDe(p, "MFUEx1") : 0);

/** Kuishinbō y Sokuseki van solas con el Shokuji. */
export const motivoSeComeSolo = (id: string): string | null =>
  id === KUISHINBO || id === SOKUSEKI ? `${id === KUISHINBO ? "Kuishinbō" : "Sokuseki"} no se lanza: actúa sola al comer con el Shokuji No Jutsu (${SHOKUJI}).` : null;

/** Con Sokuseki puede comer cada turno: no espera el cooldown del Shokuji. */
export const comeSinEsperar = (p: Participante, id: string): boolean => id === SHOKUJI && tiene(p, SOKUSEKI);

/** Lo que cuesta comer: `chakra`, el jutsu con sus mejoras, y lo de sus especialidades. */
export function costeDeComer(p: Participante | undefined, id: string, chakra: number, mejoras: number): number {
  if (!p || id !== SHOKUJI) return chakra;
  const jutsu = tiene(p, SOKUSEKI) && !mejoras ? 0 : chakra;
  return jutsu + (tiene(p, KUISHINBO) ? COSTE : 0) + (tiene(p, SOKUSEKI) && p.cooldowns[SHOKUJI] ? COSTE : 0);
}

/** Come: la Gordura, el doble de Chakra si ya estaba lleno y la Salud de Kuishinbō. */
export function comer(p: Participante, resistencia = 0): string[] {
  const r = p.recursos?.Gordura;
  if (!r) return [];
  const notas: string[] = [];
  if (r.valor + gorduraApartada(p) >= r.max) {
    notas.push(...comerLleno(p));
  } else {
    const g = recuperarRecurso(p, "Gordura", "todo");
    notas.push(`Recupera ${g} de Gordura (${r.valor})`);
  }
  if (tiene(p, KUISHINBO)) notas.push(alimentar(p));
  if (resistencia > 0) notas.push(protegerse(p, resistencia));
  return notas;
}

function comerLleno(p: Participante): string[] {
  if (p.comioLleno) return [];
  p.comioLleno = true;
  if (!p.regenerado) return ["Come con la Gordura al máximo: si regenera Chakra este turno, regenera el doble"];
  // Ya había regenerado este turno: recupera ahora la otra mitad.
  const ganado = Math.max(0, Math.min(4 * p.cuerpoActual.tenketsu, p.chakraMax - p.chakra));
  p.chakra += ganado;
  return [`Come con la Gordura al máximo: el Chakra que ha regenerado este turno se dobla, +${ganado} (${p.chakra} / ${p.chakraMax})`];
}

/** Sus mejoras de Resistencia: para el daño antes que la Vida, hasta que se gaste. */
function protegerse(p: Participante, n: number): string {
  p.escudo = Math.max(0, (p.escudo ?? 0) - (p.escudoComida ?? 0)) + n;
  p.escudoComida = n;
  return `${n} de Resistencia: para el daño antes que la Vida hasta que se gaste`;
}

function alimentar(p: Participante): string {
  const previa = p.efectos.find((e) => e.origen === KUISHINBO);
  if (previa) {
    quitarEfecto(p, previa);
    p.efectos = p.efectos.filter((e) => e !== previa);
  }
  const valor = formulaDe(p, "MCCKx1");
  const aumento = { salud: valor };
  moverAumento(p, aumento, 1);
  p.efectos.push({ nombre: "Mejora", valor, nivel: null, turnos: 2, origen: KUISHINBO, tecnica: "Kuishinbō", aumento });
  return `Kuishinbō: +${valor} de Salud este turno y el siguiente`;
}
