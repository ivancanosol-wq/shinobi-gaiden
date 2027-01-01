import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { accionDeTabla, formasDeExtremidad, motivoManiobra, seccionesDeTabla, tecnicaDeTabla, type Participante } from '@shinobi/motor';

import { DE, sala } from './pruebas-academia.js';

/**
 * Cada fila de la tabla de Taijutsu, jugada por los dos lados (Ivan, 1-1-2027: «que el motor lea también cuándo, a quién
 * y hasta cuándo»). Con la tabla como está, pasa; con otro «¿Cuándo?» en esa fila, deja de pasar: es ella la que manda.
 * Una fila nueva sin su prueba hace fallar la última.
 */
beforeEach(() => void vi.spyOn(Math, 'random').mockReturnValue(0.45));
afterEach(() => vi.restoreAllMocks());

const TODAS = Object.values(DE).flat();
const IDS = ['TAIJ101E', 'TAIJ102E', 'TAIJ103E', 'TAIJ201E', 'TAIJ202E', 'TAIJ203E', 'TAIJ301E', 'TAIJ302E', 'TAIJ303E'];
/** A es quien usa la técnica y B su rival: el jugador y el NPC, o al revés. */
async function mesa(lado: 'jugador' | 'rival') {
  const s = await sala(TODAS.filter((x) => x !== 'Kansetsu Dageki' && x !== 'Kōsoku Shime'), { npc: IDS.filter((x) => x !== 'TAIJ302E' && x !== 'TAIJ303E') });
  const [A, B] = lado === 'jugador' ? [s.yo, s.yami] : [s.yami, s.yo];
  const lanza = (p: Participante, id: string, mas: object = {}) => (p.esPJ ? s.usa(id, mas) : s.el(id, mas));
  const con = (...esp: string[]) => {
    A.especialidades = [...(A.especialidades ?? []), ...esp];
    // El jugador, además, en su ficha.
    if (A.esPJ) s.ficha.datos.arboles[0]!.especialidades = TODAS.filter((x) => DE.Taijutsu!.includes(x));
  };
  return {
    s, A, B, con,
    usa: (id: string, mas: object = {}) => lanza(A, id, mas),
    otro: (id: string, mas: object = {}) => lanza(B, id, mas),
    da: (defensa = 'ninguna') => s.ataca(defensa, A, B),
    entabla: () => s.h('entablar_taijutsu', { accion: 'resolver', a: A.nombre, b: B.nombre, tecnicasA: [], tecnicasB: [] }),
    agarra: async () => {
      B.atributos.FUE = 10;
      await lanza(A, 'TAIJ003R');
      return s.agarra(A, B);
    },
    tiene: (p: Participante, efecto: string) => p.efectos.filter((e) => e.nombre === efecto).reduce((n, e) => n + (e.valor || 1), 0),
  };
}
type Mesa = Awaited<ReturnType<typeof mesa>>;
/** Entablados sin que nadie gane. */
async function entablados(m: Mesa) {
  await m.usa('TAIJ001R');
  await m.otro('TAIJ001R');
  await m.entabla();
}
const no = (p: Promise<unknown>) => p.then(() => true, () => false);

/** «ID | efecto | n»: si pasa lo que dice la fila. `n`, cuando la misma técnica lo repite. */
const PASA: Record<string, (m: Mesa) => Promise<boolean>> = {
  'TAIJ101B | Avanzar [Velocidad/2]': async (m) => {
    m.B.pos = { x: 0, y: 7 };
    m.A.pos = { x: 0, y: 0 };
    await m.usa('TAIJ001R');
    await m.otro('TAIJ001R');
    return no(m.entabla());
  },
  'TAIJ101B | Entablar': async (m) => {
    await m.usa('TAIJ001R');
    await m.otro('TAIJ001R');
    return (await no(m.entabla())) && m.A.entablado === m.B.nombre;
  },
  'TAIJ001R | −[FUE/2] de Vida': async (m) => (await m.usa('TAIJ001R'), await m.da(), m.B.vida === 5000 - 37),
  'Cortar un jutsu | Interrumpir': async (m) => {
    await m.otro('KATO001R', { centro: m.A.nombre });
    await m.usa('TAIJ001R', { reaccion: true });
    await no(m.s.ataca('choque', m.B, m.A));
    return !m.s.c.pendientes?.some((x) => x.tecnica.id === 'KATO001R') && m.A.vida === 5000 && m.B.vida < 5000;
  },
  'TAIJ101E | Permitir Esquiva': async (m) => {
    await entablados(m);
    await m.usa('DEFE001R');
    await m.usa('TAIJ001R', { con: ['TAIJ101E'] });
    await m.otro('TAIJ003R');
    return /esquiva con Uke/.test(String((await m.entabla()).resumen));
  },
  'TAIJ101E | Permitir Bloqueo': async (m) => {
    await entablados(m);
    await m.usa('DEFE002R');
    await m.usa('TAIJ001R', { con: ['TAIJ101E'] });
    await m.otro('TAIJ001R');
    return /bloquea con Uke/.test(String((await m.entabla()).resumen));
  },
  'TAIJ101E | Encadenar Golpe Rápido [1]': async (m) => {
    await entablados(m);
    await m.usa('DEFE002R');
    await m.usa('TAIJ001R', { con: ['TAIJ101E'] });
    await m.otro('TAIJ001R');
    await m.entabla();
    return m.B.vida < 5000;
  },
  'TAIJ101E | +[MDESx1] a su comparativa': async (m) => {
    await entablados(m);
    await m.usa('DEFE002R');
    await m.usa('TAIJ001R', { con: ['TAIJ101E'] });
    await m.otro('TAIJ001R');
    return ((await m.entabla()).comparativas as Record<string, number>)[m.A.nombre] === 41;
  },
  'TAIJ102E | Quitar cooldown de Golpe Rápido': async (m) => (await m.usa('TAIJ001R', { con: ['TAIJ102E'] }), !m.A.cooldowns.TAIJ001R),
  'TAIJ102E | Sumar efectos de Golpe sigiloso | 1': async (m) => (await m.usa('TAIJ001R', { con: ['TAIJ102E'] }), m.A.siguienteSigilosa?.hasta === m.s.c.turno),
  'TAIJ102E | Sumar efectos de Golpe sigiloso | 2': async (m) => {
    await entablados(m);
    await m.usa('TAIJ001R', { con: ['TAIJ102E'] });
    await m.otro('TAIJ003R');
    await m.entabla();
    return m.A.siguienteSigilosa?.hasta === m.s.c.turno;
  },
  'TAIJ102E | Quitar Entablado': async (m) => {
    await entablados(m);
    await m.usa('TAIJ001R', { con: ['TAIJ102E'] });
    await m.otro('TAIJ003R');
    return /puede romper ahora el entablado/.test(String((await m.entabla()).resumen));
  },
  'TAIJ103E | Encadenar Golpe Rápido [MDESx1]': async (m) => (await m.usa('TAIJ001R'), await m.da(), no(m.usa('TAIJ001R', { con: ['TAIJ103E'] }))),
  'TAIJ103E | Empuje [MFUEx1]': async (m) => {
    await m.usa('TAIJ001R');
    await m.da();
    const antes = m.B.pos!.y;
    await m.usa('TAIJ001R', { con: ['TAIJ103E'] });
    await m.da();
    return Math.abs(m.B.pos!.y - antes) > 3.5;
  },
  'TAIJ103E | Avanzar [MFUEx1]': async (m) => {
    await m.usa('TAIJ001R');
    await m.da();
    const antes = m.A.pos!.y;
    await m.usa('TAIJ001R', { con: ['TAIJ103E'] });
    await m.da();
    return Math.abs(m.A.pos!.y - antes) > 3.5;
  },
  'TAIJ002R | −[FUEx1] de Vida': async (m) => (await m.usa('TAIJ002R'), await m.da(), m.B.vida === 5000 - 75),
  'TAIJ002R | Sumar efectos de Golpe sigiloso': async (m) => (await m.usa('TAIJ002R'), await m.da(), m.A.trasGolpeFuerte?.hasta === m.s.c.turno + 1),
  'TAIJ201E | Mareo [MFUEx1]': async (m) => (await m.usa('TAIJ002R', { con: ['TAIJ201E'] }), await m.da(), m.tiene(m.B, 'Mareo') === 4),
  'TAIJ202E | Encadenar Golpe Fuerte [1]': async (m) => (await ichiNi(m)).sale,
  'TAIJ202E | Sumar efectos de Golpe sigiloso': async (m) => (await ichiNi(m)).sigilosa,
  'TAIJ202E | Quitar Entablado': async (m) => (await ichiNi(m)).rompe,
  'TAIJ203E | Lesión [MFUEx1]': async (m) => {
    await m.usa('TAIJ002R');
    await m.otro('TAIJ001R');
    await m.entabla();
    return m.tiene(m.B, 'Lesión') === 4;
  },
  'TAIJ003R | Comparativa [FUEx1]': async (m) => {
    m.A.atributos.INT = 10;
    m.B.atributos.FUE = 60;
    await m.usa('TAIJ003R');
    return (await m.s.agarra(m.A, m.B)).gana === 'atacante';
  },
  'TAIJ003R | Inmovilización': async (m) => (await m.agarra(), m.tiene(m.B, 'Control físico') === 1),
  'TAIJ003R | Permitir Golpe Rápido': async (m) => (await m.agarra(), m.s.turno(), await no(m.usa('TAIJ001R')) && (await m.da(), m.tiene(m.B, 'Control físico') === 1)),
  'Llevar al agarrado | Llevar consigo': async (m) => {
    await m.agarra();
    await m.s.h('mover', { personaje: m.A.nombre, x: 5, y: m.A.pos!.y, segundos: 1 });
    return m.B.pos!.x === 5;
  },
  'Tirar al agarrado | Derribar': async (m) => (await tira(m), m.tiene(m.B, 'Derribado') === 1),
  'Tirar al agarrado | Quitar Inmovilizado': async (m) => (await tira(m), m.tiene(m.B, 'Control físico') === 0),
  'TAIJ301E | Acumular [1] de Sellos': async (m) => (await sello(m), m.A.sellos === 1 && !m.A.ventajaEntablado),
  'TAIJ301E | Ahorrar acciones [0] de Técnica + Sellos': async (m) => {
    m.A.atributos.DES = 200; // con más modificador, menos sellos
    await sello(m);
    m.A.sellos = 7;
    await m.s.h('entablar_taijutsu', { accion: 'romper', a: m.A.nombre, b: m.B.nombre, tecnicasA: [], tecnicasB: [] });
    const antes = m.A.acciones ?? 0;
    await m.usa('KATO001R', m.A.esPJ ? {} : { centro: m.B.nombre });
    return (m.A.acciones ?? 0) === antes;
  },
  'TAIJ302E | −[FUE/2] de Vida | 1': async (m) => (m.con('TAIJ302E'), await m.agarra(), m.B.vida === 5000 - 37),
  'TAIJ302E | −[FUE/2] de Vida | 2': async (m) => {
    m.con('TAIJ302E');
    await m.agarra();
    m.s.turno();
    const antes = m.B.vida;
    m.s.turno();
    return m.B.vida === antes - 37;
  },
  'TAIJ302E | Lesión [MFUEx1] | 1': async (m) => (await fuerza(m, 1), m.tiene(m.B, 'Lesión') === 4),
  'TAIJ302E | Extremidad incapacitada': async (m) => (await fuerza(m, 9), m.B.efectos.some((e) => e.definitivo)),
  'TAIJ302E | Lesión [MFUEx1] | 2': async (m) => {
    m.con('TAIJ302E');
    await m.usa('TAIJ003R');
    await m.otro('TAIJ002R');
    await m.entabla();
    await m.usa('TAIJ302E');
    return m.tiene(m.B, 'Lesión') === 4 && !m.A.ventajaEntablado;
  },
  'TAIJ303E | Lesión [MFUEx1]': async (m) => (m.con('TAIJ303E'), await m.agarra(), await m.usa('TAIJ303E'), await m.da(), m.tiene(m.B, 'Lesión') === 4),
  'TAIJ303P | Inmovilización': async (m) => {
    m.con('TAIJ303E');
    await m.agarra();
    m.B.atributos.FUE = 200;
    m.s.turno();
    await m.s.agarra(m.A, m.B, true);
    return m.tiene(m.B, 'Control físico') === 1;
  },
};
async function ichiNi(m: Mesa) {
  await entablados(m);
  await m.usa('TAIJ001R');
  await m.otro('TAIJ003R');
  await m.entabla();
  const sale = await no(m.usa('TAIJ002R', { con: ['TAIJ202E'] }));
  const sigilosa = m.A.ultima?.sigilosa === 'Ichi-Ni';
  if (sale) await m.da();
  return { sale, sigilosa, rompe: !m.A.entablado };
}
async function tira(m: Mesa) {
  await m.agarra();
  await m.usa('TAIJ002R');
  await m.da();
}
async function sello(m: Mesa) {
  await m.usa('TAIJ003R', { con: ['TAIJ301E'] });
  await m.otro('TAIJ002R');
  await m.entabla();
}
async function fuerza(m: Mesa, turnos: number) {
  m.con('TAIJ302E');
  await m.agarra();
  m.s.turno();
  for (let i = 0; i < turnos; i++) {
    await m.usa('TAIJ302E');
    m.s.turno();
  }
}

const SECCIONES = seccionesDeTabla('taijutsu');
const filas = SECCIONES.flatMap((s) =>
  s.tecnicas.flatMap((t) =>
    t.efectos.map((fila) => {
      const iguales = t.efectos.filter((f) => f['¿Qué efecto?'] === fila['¿Qué efecto?']);
      return { clave: `${t.id || t.nombre} | ${fila['¿Qué efecto?']}${iguales.length > 1 ? ` | ${iguales.indexOf(fila) + 1}` : ''}`, fila };
    }),
  ),
);

describe('La tabla de Taijutsu, fila a fila', () => {
  it('todas las filas tienen su prueba', () => expect(filas.map((f) => f.clave).sort()).toEqual(Object.keys(PASA).sort()));

  describe.each(['jugador', 'rival'] as const)('la usa el %s', (lado) => {
    it.each(filas)('$clave', async ({ clave, fila }) => {
      expect(await PASA[clave]!(await mesa(lado)), 'con su tabla').toBe(true);
      const cuando = fila['¿Cuándo?'];
      fila['¿Cuándo?'] = 'Al perder';
      try {
        // Que el motor lo rechace también vale: ya no se hace.
        expect(await PASA[clave]!(await mesa(lado)).catch((e: Error) => (/no se lanza sola/.test(e.message) ? false : Promise.reject(e))), 'sin su «¿Cuándo?»').toBe(false);
      } finally {
        fila['¿Cuándo?'] = cuando;
      }
    });
  });

  it('las mejoras también: cada una en su golpe', async () => {
    for (const [i, s] of SECCIONES.filter((x) => x.mejoras.length).entries()) {
      const id = `TAIJ00${i + 1}R`;
      const efectos = async (mejoras: number[]) => {
        const m = await mesa('jugador');
        await m.usa(id, { mejoras });
        return JSON.stringify(m.A.ultima!.efectos);
      };
      const base = await efectos([]);
      for (let n = 0; n < 6; n++) expect(await efectos([n]), `${id}, mejora ${n}`).not.toBe(base);
      const antes = s.mejoras.map((x) => x['¿Cuándo?']);
      s.mejoras.forEach((x) => (x['¿Cuándo?'] = 'Al perder'));
      try {
        for (let n = 0; n < 6; n++) expect(await efectos([n]), `${id}, mejora ${n} sin su «¿Cuándo?»`).toBe(base);
      } finally {
        s.mejoras.forEach((x, k) => (x['¿Cuándo?'] = antes[k]!));
      }
    }
  });

  it('sin los dos brazos no hay Agarre; los golpes, con las piernas', async () => {
    const m = await mesa('jugador');
    const pierde = (nombre: string) => m.A.efectos.push({ nombre, valor: 1, nivel: null, turnos: null, origen: 'X', definitivo: true });
    pierde('Brazo incapacitado');
    expect(motivoManiobra(m.s.c, m.A, 'TAIJ003R', [])).toBeNull();
    pierde('Brazo incapacitado');
    expect(motivoManiobra(m.s.c, m.A, 'TAIJ003R', [])).toMatch(/inutilizados los brazos/);
    expect(motivoManiobra(m.s.c, m.A, 'TAIJ002R', [])).toBeNull();
  });
  it('los metros del golpe', async () => {
    const t = tecnicaDeTabla('TAIJ002R')!.preguntas;
    const a5 = async () => {
      const m = await mesa('jugador');
      m.B.pos = { x: 0, y: 5 };
      await m.usa('TAIJ002R');
      await no(m.da());
      return m.B.vida < 5000;
    };
    expect(await a5()).toBe(false);
    t['¿Cuántos metros?'] = '5';
    try {
      expect(await a5()).toBe(true);
    } finally {
      t['¿Cuántos metros?'] = '2';
    }
  });

  const con = async (o: Record<string, string>, q: string, v: string, que: () => Promise<void>) => {
    const a = o[q]!;
    o[q] = v;
    try {
      await que();
    } finally {
      o[q] = a;
    }
  };
  const fila = (id: string, efecto: string) => (tecnicaDeTabla(id) ?? accionDeTabla(id))!.efectos.find((f) => f['¿Qué efecto?'] === efecto)! as unknown as Record<string, string>;
  /** Un segundo rival, igual que B y a su lado. */
  const otroRival = (m: Mesa) => {
    const x = { ...structuredClone(m.B), nombre: 'Kenji', pos: { x: 1, y: m.B.pos!.y }, efectos: [] };
    m.s.c.participantes.push(x);
    return m.s.c.participantes.at(-1)!;
  };
  it('«Mismo objetivo»: con alguien agarrado, el Golpe Rápido solo va contra él', async () => {
    const aOtro = async () => {
      const m = await mesa('jugador');
      const kenji = otroRival(m);
      await m.agarra();
      m.s.turno();
      await m.usa('TAIJ001R');
      await no(m.s.ataca('ninguna', m.A, kenji));
      return kenji.vida < 5000;
    };
    expect(await aOtro()).toBe(false);
    await con(fila('TAIJ003R', 'Permitir Golpe Rápido'), '¿Con qué matiz?', 'Ninguno', async () => expect(await aOtro()).toBe(true));
  });
  it('«Mismo objetivo»: un Golpe Fuerte a otro no tira al agarrado', async () => {
    const m = await mesa('jugador');
    const kenji = otroRival(m);
    await m.agarra();
    await m.usa('TAIJ002R');
    await m.s.ataca('ninguna', m.A, kenji);
    expect([m.tiene(m.B, 'Control físico'), m.tiene(kenji, 'Derribado')]).toEqual([1, 0]);
  });
  it('«1 vez por Agarre» y «Sin reintento»: Kōsoku Shime aguanta una', async () => {
    const aguanta = async () => {
      const m = await mesa('jugador');
      m.con('TAIJ303E');
      await m.agarra();
      m.B.atributos.FUE = 200;
      const van: unknown[] = [];
      for (let i = 0; i < 2; i++) {
        m.s.turno();
        await m.s.agarra(m.A, m.B, true);
        van.push(m.tiene(m.B, 'Control físico'));
        if (!i) van.push(await no(m.s.agarra(m.A, m.B, true)));
      }
      return van;
    };
    expect(await aguanta()).toEqual([1, false, 0]);
    await con(tecnicaDeTabla('TAIJ303P')!.preguntas, '¿Cuántas veces?', 'Sin tope', async () => expect(await aguanta()).toEqual([1, false, 1]));
    await con(fila('TAIJ303P', 'Inmovilización'), '¿Con qué matiz?', 'Ninguno', async () => expect((await aguanta())[1]).toBe(true));
  });
  it('los sellos de Sekkō Inyō: una vez por entablado y hasta el final del turno siguiente', async () => {
    const sellos = async (turnos: number) => {
      const m = await mesa('jugador');
      m.A.atributos.DES = 200;
      await sello(m);
      m.A.sellos = 7;
      m.s.turno();
      m.s.turno();
      await m.s.h('entablar_taijutsu', { accion: 'romper', a: m.A.nombre, b: m.B.nombre, tecnicasA: [], tecnicasB: [] });
      for (let i = 0; i < turnos; i++) m.s.turno();
      const antes = m.A.sellos;
      await m.usa('KATO001R');
      return [antes, m.A.sellos];
    };
    expect(await sellos(1)).toEqual([7, undefined]);
    expect((await sellos(2))[0]).toBeUndefined();
    const f = fila('TAIJ301E', 'Ahorrar acciones [0] de Técnica + Sellos');
    await con(f, '¿Hasta cuándo?', 'Este turno', async () => expect((await sellos(1))[0]).toBeUndefined());
    await con(f, '¿Con qué matiz?', 'Ninguno', async () => expect(await sellos(1)).toEqual([7, 7]));
  });
  it('«1 vez por turno»: Kōsoku Shime; «A elegir»: brazo o pierna', async () => {
    const dos = async () => {
      const m = await mesa('jugador');
      m.con('TAIJ303E');
      await m.agarra();
      await m.usa('TAIJ303E');
      await m.da();
      return no(m.usa('TAIJ303E'));
    };
    expect(await dos()).toBe(false);
    await con(tecnicaDeTabla('TAIJ303E')!.preguntas, '¿Cuántas veces?', 'Sin tope', async () => expect(await dos()).toBe(true));
    expect(formasDeExtremidad('TAIJ302E')).toEqual(['Brazo', 'Pierna']);
    await con(fila('TAIJ302E', 'Extremidad incapacitada'), '¿Con qué matiz?', 'Ninguno', async () => expect(formasDeExtremidad('TAIJ302E')).toEqual(['Brazo']));
  });

  it('ninguna casilla se ignora: con algo que el motor no conoce, avisa', async () => {
    const vacio = /^(Ningun[oa]|Nada|0|Sin tope|Al momento)$/;
    const faltan: string[] = [];
    for (const t of SECCIONES.flatMap((s) => s.tecnicas)) {
      const suyas = filas.filter((f) => t.efectos.includes(f.fila));
      const mira = async (o: Record<string, string>, q: string, claves: string[]) => {
        if (vacio.test(o[q]!)) return;
        await con(o, q, 'No sé', async () => {
          for (const k of claves) if (!(await PASA[k]!(await mesa('jugador')).catch(() => false))) return;
          faltan.push(`${claves[0]} | ${q} | ${o[q]}`);
        }).catch(() => undefined);
      };
      for (const q of ['¿Cuánto dura?', '¿Cómo va con ella?']) await mira(t.preguntas, q, suyas.map((f) => f.clave));
      for (const { fila: f, clave } of suyas) for (const q of ['¿De qué?', '¿Con qué matiz?', '¿A quién?', '¿Qué estado da?', '¿Hasta cuándo?']) await mira(f as unknown as Record<string, string>, q, [clave]);
    }
    expect(faltan).toEqual([]);
  }, 60_000);
});
