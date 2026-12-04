/**
 * Partida de prueba guardada en un archivo del PC del jugador.
 * Versión PC sin servidor: el conector lee y escribe aquí, nada sale a internet.
 */
import { tirarDado, type Aleatorio } from '../../packages/motor/src/dados';

export interface PartidaPrueba {
  pj: {
    nombre: string;
    aldea: string;
    rango: string;
    nivel: number;
    vida: { actual: number; maximo: number };
    chakra: { actual: number; maximo: number };
    atributos: Record<string, number>;
    tecnicas: string[];
  };
  escena: string;
  historia: string[];
}

/** Ficha de ejemplo para la prueba (no es una ficha real del juego). */
export function partidaInicial(): PartidaPrueba {
  return {
    pj: {
      nombre: 'Hayate Kurogane',
      aldea: 'Konoha',
      rango: 'Genin',
      nivel: 3,
      vida: { actual: 28, maximo: 28 },
      chakra: { actual: 30, maximo: 30 },
      atributos: { fuerza: 3, agilidad: 5, resistencia: 3, inteligencia: 4, chakra: 4, punteria: 4 },
      tecnicas: ['Katon: Gōkakyū no Jutsu', 'Kawarimi no Jutsu', 'Bunshin no Jutsu'],
    },
    escena: 'Misión de rango C: escoltar a un mercader por el valle del cedro, al norte de Konoha. Al caer la tarde, la niebla cubre el camino.',
    historia: [],
  };
}

export interface ResultadoTirada {
  dados: number[];
  bono: number;
  total: number;
  dificultad?: number;
  exito?: boolean;
  texto: string;
}

/** Normas 1 (punto 4): las tiradas las hace el código, nunca Claude. */
export function tirar(
  caras: number,
  cantidad: number,
  bono: number,
  dificultad: number | undefined,
  motivo: string,
  rng: Aleatorio = Math.random,
): ResultadoTirada {
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 20) {
    throw new RangeError('Se tiran de 1 a 20 dados.');
  }
  const dados = Array.from({ length: cantidad }, () => tirarDado(caras, rng));
  const total = dados.reduce((a, b) => a + b, 0) + bono;
  const exito = dificultad === undefined ? undefined : total >= dificultad;
  const signo = bono ? (bono > 0 ? ` + ${bono}` : ` − ${-bono}`) : '';
  let texto = `${motivo}: ${cantidad}d${caras}${signo} → [${dados.join(', ')}] = ${total}`;
  if (dificultad !== undefined) texto += ` contra ${dificultad}: ${exito ? 'éxito' : 'fallo'}`;
  return { dados, bono, total, dificultad, exito, texto };
}

/** Cambia Vida y Chakra sin pasar de 0 ni del máximo. */
export function cambiarVidaChakra(p: PartidaPrueba, vida: number, chakra: number): PartidaPrueba {
  const ajustar = (r: { actual: number; maximo: number }, d: number) => ({
    ...r,
    actual: Math.max(0, Math.min(r.maximo, r.actual + d)),
  });
  return { ...p, pj: { ...p.pj, vida: ajustar(p.pj.vida, vida), chakra: ajustar(p.pj.chakra, chakra) } };
}

export function resumenPj(p: PartidaPrueba): string {
  const { pj } = p;
  return `${pj.nombre} · ${pj.rango} de ${pj.aldea} · Nv ${pj.nivel} · Vida ${pj.vida.actual}/${pj.vida.maximo} · Chakra ${pj.chakra.actual}/${pj.chakra.maximo}`;
}
