import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { efectoDeVariante, efectosDe, quienAplica, variantesDe } from '@shinobi/motor';
import { describe, expect, it } from 'vitest';

import { tecnicasPJ } from './documentos.js';
import { tecnicaParaUso } from './uso-tecnica.js';

const rutaDocs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'docs');
const atr = { FUE: 10, DES: 10, CCK: 10, INT: 10 };

/** Palabras de los efectos de la normas 14. */
const EFECTO_NORMAS_14 = /sangrado|lesi[oó]n|confusi[oó]n|restricci[oó]n|par[aá]lisis|bloqueo|mareo|infecci[oó]n|reducci[oó]n|drenad|inmoviliz|empuje|da[nñ]o por turno|curaci[oó]n|curad/i;

/**
 * Efectos de la normas 14 que el motor NO aplica solo y quedan para Claude:
 * condicionales (por variante, modo o terreno), a elegir («o») o que no son
 * de una estadística (visión, coste, nivel del jutsu…). Si una técnica nueva
 * trae otro, la prueba avisa: o se enseña al motor o se añade aquí.
 */
const LOS_APLICA_CLAUDE = new Set([
  "de bloqueos máximos por turno",
  "de chakra drenado (durante el sellado)",
  "de chakra drenado por sangrado",
  "de chakra drenado por turno · la tela tiene 2 de resistencia.",
  "de chakra por turno · −1 de fuerza durante la infección",
  "de curación realizada",
  "de daño y lesión (rayo único)",
  "de daño y lesión grave + 1 por par de brazos",
  "de daño y lesión grave dentro del cubo",
  "de inmovilización con 2 de control de chakra (kongō fūin",
  "de reducción al jutsu objetivo por turno",
  "de reducción de chakra regenerado (con raiton chakura mōdo)",
  "de reducción de coste con clima",
  "de reducción de daño",
  "de reducción de daño en 2 ofensivas",
  "de reducción de efectos",
  "de reducción de esquiva",
  "de reducción de fuerza y velocidad y mitad de chakra máximo",
  "de reducción de inteligencia y percepción",
  "de reducción de nivel",
  "de reducción de reacción del enemigo",
  "de reducción de resistencia al objeto",
  "de reducción de resistencia y fuerza",
  "de reducción de sigilo máximo",
  "de reducción de sigilo por vista",
  "de reducción de velocidad (2 con raiton chakura mōdo)",
  "de reducción de velocidad (agilidad)",
  "de reducción de velocidad (atrapado)",
  "de reducción de velocidad (denki-mizu)",
  "de reducción de velocidad al enemigo enfocado",
  "de reducción de velocidad e inmovilización",
  "de reducción de velocidad en denki-mizu",
  "de reducción de velocidad en vuelo",
  "de reducción de velocidad mientras estén dentro.",
  "de reducción de velocidad por parálisis",
  "de resistencia al sangrado",
  "de resistencia y disminución de sangrado y lesión por punto invertido",
  "de sigilo por mareo",
  "de tenketsu por bloqueo",
  "de turnos de restricción",
  "de velocidad por autolesión",
]);

describe('técnicas que cambian según el sexo (Kamizuru)', () => {
  it('el motor coge el efecto que dice la ficha', async () => {
    const { segunSexo, sexoDe } = await import('./uso-tecnica.js');
    const t = await tecnicaParaUso(rutaDocs, 'KAMI101E');
    if ('motivo' in t) throw new Error(t.motivo);
    expect(sexoDe('Mujer')).toBe('femenino');
    expect(sexoDe('Hombre')).toBe('masculino');
    expect(segunSexo(t, 'femenino')).toMatchObject({ efecto: '[CCK/2] de Chakra Drenado repartido entre las Abejas' });
    expect(segunSexo(t, 'masculino')).toMatchObject({ efecto: '[CCK/2] de Daño repartido entre las Abejas' });
    expect(segunSexo(t, null)).toHaveProperty('motivo');
  });
});

/** Cada forma de una línea de Efecto: con variantes, Claude dice cuál y el motor toma solo esa. */
const formasDe = (efecto: string): string[] => {
  const variantes = variantesDe(efecto);
  return variantes.length ? variantes.map((v) => efectoDeVariante(efecto, v) as string) : [efecto];
};

describe('efectos de las técnicas y el motor (normas 14)', () => {
  it('todo efecto de la normas 14 de los docs de técnicas lo reconoce el motor o está en la lista de Claude', async () => {
    const desconocidos = new Set<string>();
    const vistos = new Set<string>();
    for (const id of (await tecnicasPJ(rutaDocs)).keys()) {
      const t = await tecnicaParaUso(rutaDocs, id);
      if ('motivo' in t) continue;
      const efectos = [t.efecto, ...t.mejorasRama.map((m) => m.efecto)].flatMap(formasDe).flatMap((x) => efectosDe(x, atr, 1));
      for (const e of efectos) {
        if (e.valor === null || !EFECTO_NORMAS_14.test(e.tipo) || quienAplica(e.tipo)) continue;
        const k = e.tipo.toLowerCase().trim();
        vistos.add(k);
        if (!LOS_APLICA_CLAUDE.has(k)) desconocidos.add(`${k} (${id})`);
      }
    }
    expect([...desconocidos]).toEqual([]);
    // La lista no guarda efectos que ya no existen o que el motor ya aplica.
    expect([...LOS_APLICA_CLAUDE].filter((k) => !vistos.has(k))).toEqual([]);
  });

  it('reconoce los efectos que aplica (Daño y Lesión grave, Reducción, Chakra drenado, Inmovilización, Empuje)', () => {
    const e = efectosDe('[CCKx1] de Daño y Lesión Grave · 1 de Reducción de Velocidad - [MDESx2] de Inmovilización', atr, 1);
    expect(e).toEqual([
      { valor: 10, tipo: 'de Daño' },
      { valor: 23, tipo: 'de Lesión' },
      { valor: 1, tipo: 'de Reducción de Velocidad' },
      { valor: 2, tipo: 'de Inmovilización' },
    ]);
    for (const x of ['de Chakra Drenado por Turno', 'de Empuje por Presión', 'de Reducción de Control de Chakra, Velocidad y Destreza', 'de Fuerza'])
      expect(quienAplica(x)).not.toBeNull();
  });
});
