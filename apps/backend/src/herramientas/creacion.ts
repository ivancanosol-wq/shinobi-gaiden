import {
  calcularChakra,
  calcularVida,
  CUERPO_MAX_BASE,
  modificador,
  validarSumaRasgos,
  type Atributos,
  type Cuerpo,
} from '@shinobi/motor';

import { ErrorHerramienta, type Herramienta } from '../claude.js';

/**
 * Herramientas del chat de Creación (app.md 3). Los cálculos los hace el motor,
 * no Claude: Vida y Chakra (normas 6.3), modificadores (6.1) y la suma de
 * virtudes y defectos (6).
 */

function objeto(valor: unknown, nombre: string): Record<string, unknown> {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) {
    throw new ErrorHerramienta(`Falta «${nombre}» o no es un objeto`);
  }
  return valor as Record<string, unknown>;
}

function entero(valor: unknown, nombre: string): number {
  if (typeof valor !== 'number' || !Number.isInteger(valor) || valor < 0) {
    throw new ErrorHerramienta(`«${nombre}» debe ser un número entero de 0 o más`);
  }
  return valor;
}

const esquemaNumeros = (claves: string[]) => ({
  type: 'object' as const,
  properties: Object.fromEntries(claves.map((c) => [c, { type: 'integer' }])),
  required: claves,
  additionalProperties: false,
});

export const calcularFicha: Herramienta = {
  definicion: {
    name: 'calcular_ficha',
    description:
      'Calcula con el motor del juego la Vida y el Chakra máximos (normas 6.3), los modificadores de atributo (6.1) y cuántos puntos se han repartido. Úsala siempre que el jugador reparta o cambie atributos o cuerpo, en lugar de calcular tú. Los valores son los base de la ficha.',
    input_schema: {
      type: 'object',
      properties: {
        atributos: esquemaNumeros(['FUE', 'DES', 'CCK', 'INT']),
        cuerpo: esquemaNumeros(['salud', 'velocidad', 'tenketsu', 'sigilo']),
      },
      required: ['atributos', 'cuerpo'],
      additionalProperties: false,
    },
    strict: true,
  },
  async ejecutar(entrada) {
    const e = objeto(entrada, 'entrada');
    const a = objeto(e.atributos, 'atributos');
    const c = objeto(e.cuerpo, 'cuerpo');
    const atributos: Atributos = {
      FUE: entero(a.FUE, 'FUE'),
      DES: entero(a.DES, 'DES'),
      CCK: entero(a.CCK, 'CCK'),
      INT: entero(a.INT, 'INT'),
    };
    const cuerpo: Cuerpo = {
      salud: entero(c.salud, 'salud'),
      velocidad: entero(c.velocidad, 'velocidad'),
      tenketsu: entero(c.tenketsu, 'tenketsu'),
      sigilo: entero(c.sigilo, 'sigilo'),
    };
    // Normas 6.2: cada estadística de cuerpo llega como máximo a 20 (sin rangos).
    for (const [nombre, valor] of Object.entries(cuerpo)) {
      if (valor > CUERPO_MAX_BASE) {
        throw new ErrorHerramienta(`${nombre} no puede pasar de ${CUERPO_MAX_BASE} (normas 6.2)`);
      }
    }
    const sumaCuerpo = cuerpo.salud + cuerpo.velocidad + cuerpo.tenketsu + cuerpo.sigilo;
    return {
      vida: calcularVida(cuerpo, atributos),
      chakra: calcularChakra(cuerpo, atributos),
      modificadores: {
        MFUE: modificador(atributos.FUE),
        MDES: modificador(atributos.DES),
        MCCK: modificador(atributos.CCK),
        MINT: modificador(atributos.INT),
      },
      puntosDeAtributoRepartidos: atributos.FUE + atributos.DES + atributos.CCK + atributos.INT,
      puntosDeCuerpoPorEncimaDe9: sumaCuerpo - 36,
    };
  },
};

export const comprobarVirtudes: Herramienta = {
  definicion: {
    name: 'comprobar_virtudes',
    description:
      'Comprueba con el motor que las virtudes (valor positivo) y defectos (valor negativo) elegidos son válidos y suman 0 (normas 7). Úsala antes de dar por cerrado ese paso. Las incompatibilidades entre rasgos las compruebas tú con la tabla de la sección 6.',
    input_schema: {
      type: 'object',
      properties: {
        rasgos: {
          type: 'array',
          items: {
            type: 'object',
            properties: { nombre: { type: 'string' }, valor: { type: 'integer' } },
            required: ['nombre', 'valor'],
            additionalProperties: false,
          },
        },
      },
      required: ['rasgos'],
      additionalProperties: false,
    },
    strict: true,
  },
  async ejecutar(entrada) {
    const lista = objeto(entrada, 'entrada').rasgos;
    if (!Array.isArray(lista)) throw new ErrorHerramienta('«rasgos» debe ser una lista');
    const rasgos = lista.map((r, i) => {
      const o = objeto(r, `rasgos[${i}]`);
      if (typeof o.nombre !== 'string' || typeof o.valor !== 'number') {
        throw new ErrorHerramienta(`rasgos[${i}] necesita nombre y valor`);
      }
      return { nombre: o.nombre, valor: o.valor };
    });
    const v = validarSumaRasgos(rasgos);
    if (!v.ok) throw new ErrorHerramienta(v.motivo);
    return { ok: true, suma: 0 };
  },
};
