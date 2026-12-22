/**
 * Tiradas de dados y sigilo.
 * Referencia: normas-juego-shinobi.md, secciones 1 (conducta, punto 4) y 13.6.
 */

/** Fuente de aleatoriedad inyectable: devuelve un número en [0, 1). */
export type Aleatorio = () => number;

/**
 * Normas 1 (punto 4): todas las tiradas las hace el código con números
 * aleatorios generados en el momento. Devuelve un entero de 1 a `caras`.
 */
export function tirarDado(caras: number, rng: Aleatorio = Math.random): number {
  if (!Number.isInteger(caras) || caras < 2) {
    throw new RangeError("Un dado necesita al menos 2 caras");
  }
  return Math.floor(rng() * caras) + 1;
}

/**
 * Crítico: el dado saca su puntuación máxima, un 20 en 1d20 (Ivan, 22-12-2026). Vale para el PJ y
 * los NPC: una acción más en el primer turno (iniciativa), +5 al resultado (Sigilo) y algo muy bien
 * hecho en las pruebas. No es la Intensidad «crítica» de los efectos (normas 14).
 */
export const esCritico = (tirada: number): boolean => tirada === 20;
export const BONO_CRITICO_SIGILO = 5;

export type ResultadoSigilo = "indetectable" | "detectada";

/**
 * Normas 13.6: acción sigilosa. Con 1d20 menor que el Sigilo, la acción es
 * indetectable; igual o mayor, detectada. Un 20 natural siempre detecta.
 * Las reducciones de sigilo del rival se restan antes de tirar.
 */
export function resolverSigilo(
  sigilo: number,
  tirada: number,
  reduccionDelRival = 0,
): ResultadoSigilo {
  if (tirada === 20) return "detectada";
  const sigiloEfectivo = sigilo - reduccionDelRival;
  return tirada < sigiloEfectivo ? "indetectable" : "detectada";
}

/**
 * Normas 13.6: búsqueda. Quien busca tira 1d20; si es igual o mayor que el
 * Sigilo del oculto, lo detecta. Un 20 natural siempre detecta.
 */
export function resolverBusqueda(
  sigiloDelOculto: number,
  tirada: number,
  reduccionDelBuscador = 0,
): boolean {
  if (tirada === 20) return true;
  return tirada >= sigiloDelOculto - reduccionDelBuscador;
}

/**
 * Pruebas fuera de combate (decisión de Ivan, 13-12-2026): saltar, escalar,
 * convencer… 1d20 + modificador del atributo (normas 6.1) contra una dificultad
 * que pone el narrador (10 fácil, 15 normal, 20 difícil). Iguala o supera: lo logra.
 * Con un crítico lo logra siempre, y muy bien hecho (Ivan, 22-12-2026).
 */
export function pruebaAtributo(modificadorAtributo: number, dificultad: number, rng: Aleatorio = Math.random) {
  if (!Number.isInteger(dificultad) || dificultad < 1 || dificultad > 30) throw new RangeError("La dificultad va de 1 a 30");
  const tirada = tirarDado(20, rng);
  const total = tirada + modificadorAtributo;
  const critico = esCritico(tirada);
  return { tirada, modificador: modificadorAtributo, total, dificultad, exito: critico || total >= dificultad, critico };
}
