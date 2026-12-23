import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ErrorHerramienta } from '../claude.js';
import type { Datos, FichaNueva } from '../datos.js';
import { normalizar } from '../documentos.js';
import { catalogoRasgos, problemasDeRasgos } from '../rasgos.js';
import { comprobarFicha, guardarFicha, problemaDeSvg, type EntradaFicha } from './ficha.js';

const rutaDocs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'docs');

/** Ficha válida de nivel 1: Hyūga de Konoha con 15 puntos y 1 de cuerpo. */
function hyuga(cambios: Partial<EntradaFicha> = {}): EntradaFicha {
  return {
    nombre: 'Hinoka',
    apodo: '',
    edad: 15,
    estacionCumple: 'Otoño',
    sexoGenero: 'Mujer',
    estatura: '1,60 m',
    peso: '50 kg',
    aldea: 'Konoha',
    clan: 'Hyuga',
    atributos: { FUE: 1, DES: 5, CCK: 10, INT: 2 },
    cuerpo: { salud: 9, velocidad: 9, tenketsu: 10, sigilo: 9 },
    virtudesDefectos: [
      { nombre: 'Adinerado', valor: 2 },
      { nombre: 'Sinceridad', valor: -2 },
    ],
    ramasIniciales: { Taijutsu: 1, Defensivo: 2, Bukijutsu: 1, Resistencia: 3, Clan: 3, Elemento: 1 },
    mejorasIniciales: { Taijutsu: [0, 3], Defensivo: [0, 1], Bukijutsu: [1, 4], Resistencia: [0, 3] },
    especialidadesIniciales: { Taijutsu: 'Uke Nagashi' },
    origenes: { Familia: 'Normal', Infancia: 'Normal', Academia: 'Normal', 'Marca del pasado': 'Normal', Vínculo: 'Normal' },
    inventario: [],
    eleccionElemental: ['Katon'],
    perfil: { psicologia: 'Seria y tenaz', apariencia: 'Pelo negro largo, ojos blancos', historia: 'Rama secundaria' },
    extras: '',
    avatarSvg: '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>',
    ...cambios,
  };
}

describe('catálogo de virtudes y defectos (normas 7)', () => {
  it('tiene las 26 virtudes y los 35 defectos (sin Sentencia de Muerte, 9-12-2026), sin grados', async () => {
    const c = await catalogoRasgos(rutaDocs);
    const v = [...c.values()];
    expect(v.filter((r) => r.tipo === 'virtud')).toHaveLength(26);
    expect(v.filter((r) => r.tipo === 'defecto')).toHaveLength(35);
    expect(c.get('alergia')!.valor).toBe(-3);
    expect(c.get('ninja prodigio')!.valor).toBe(4);
  });

  it('Incompatibilidad Elemental no vale con clanes que requieren elementos (decisión del usuario, 12-12-2026)', async () => {
    const c = await catalogoRasgos(rutaDocs);
    const r = [{ nombre: 'Incompatibilidad Elemental', valor: -3 }];
    expect(problemasDeRasgos(r, c, 'Sarutobi').some((p) => p.includes('no es compatible con el clan'))).toBe(true);
    expect(problemasDeRasgos(r, c, 'Hyūga').some((p) => p.includes('no es compatible con el clan'))).toBe(false);
  });

  it('incompatibilidades en los dos sentidos', async () => {
    const c = await catalogoRasgos(rutaDocs);
    const choca = (a: string, b: string) => problemasDeRasgos([{ nombre: a, valor: c.get(normalizar(a))!.valor }, { nombre: b, valor: c.get(normalizar(b))!.valor }], c).some((p) => p.includes('incompatibles'));
    expect(choca('Atractivo', 'Feúra')).toBe(true);
    expect(choca('Feúra', 'Atractivo')).toBe(true);
    expect(choca('Adinerado', 'Comprador Impulsivo')).toBe(true);
    expect(choca('Comprador Impulsivo', 'Adinerado')).toBe(true);
    expect(choca('Pasado Influyente', 'Pasado Oscuro')).toBe(true);
    expect(choca('Atractivo', 'Sinceridad')).toBe(false);
  });

  it('rasgo inventado, valor equivocado, clan no permitido y suma distinta de 0', async () => {
    const c = await catalogoRasgos(rutaDocs);
    expect(problemasDeRasgos([{ nombre: 'Volar', valor: 2 }, { nombre: 'Sinceridad', valor: -2 }], c)[0]).toMatch(/no está en la lista/);
    expect(problemasDeRasgos([{ nombre: 'Atractivo', valor: 2 }, { nombre: 'Sinceridad', valor: -2 }], c)[0]).toMatch(/vale \+1/);
    expect(problemasDeRasgos([{ nombre: 'Nadador de Corriente', valor: 2 }, { nombre: 'Sinceridad', valor: -2 }], c, 'Hoshigaki')[0]).toMatch(/Hoshigaki/);
    expect(problemasDeRasgos([{ nombre: 'Atractivo', valor: 1 }], c)).toContainEqual(expect.stringMatching(/suman \+1/));
  });
});

describe('comprobarFicha', () => {
  it('ficha válida: calcula Ryos, Bingo, Vida y Chakra con el motor', async () => {
    const { problemas, ficha } = await comprobarFicha(hyuga(), rutaDocs);
    expect(problemas).toEqual([]);
    // Normas 8.2 y 7: 1500 + 2000 por Adinerado.
    expect(ficha).toMatchObject({ clan: 'Hyūga', aldea: 'KONOHA', ryos: 3500, bingo: 0, vidaActual: 201, chakraActual: 223 });
    expect(ficha!.datos.arboles).toHaveLength(6);
  });

  it('academia: la rama elegida empieza a nivel 2 con 2 mejoras (normas 10)', async () => {
    const { ficha } = await comprobarFicha(hyuga(), rutaDocs);
    const arboles = ficha!.datos.arboles as { arbol: string; ramas: { rama: number; nivel: number; mejoras: { indice: number; nombre: string }[] }[]; especialidades: unknown[] }[];
    const taijutsu = arboles.find((a) => a.arbol === 'Taijutsu')!;
    expect(taijutsu.ramas[0]).toMatchObject({ rama: 1, nivel: 2 });
    expect(taijutsu.ramas[0]!.mejoras.map((m) => m.nombre)).toEqual(['[MDESx1] Daño', '[1] Comparativa en entablar taijutsu']);
    // Ivan, 8-12-2026: la especialidad de academia regalada al crear.
    expect(taijutsu.especialidades).toEqual(['Uke Nagashi']);
    expect(arboles.find((a) => a.arbol === 'Defensivo')!.especialidades).toEqual([]);
    // El clan empieza a nivel 1: solo el jutsu base de la rama.
    expect(arboles.find((a) => a.arbol.startsWith('Clan'))!.ramas[0]!.nivel).toBe(1);
    // Una sola mejora, repetida o fuera de la tabla: no vale.
    const mal = await comprobarFicha(hyuga({ mejorasIniciales: { Taijutsu: [0], Defensivo: [1, 1], Bukijutsu: [0, 9] } }), rutaDocs);
    for (const arbol of ['Taijutsu', 'Defensivo', 'Bukijutsu', 'Resistencia']) {
      expect(mal.problemas).toContain(`Elige 2 mejoras de la rama de ${arbol} (normas 10)`);
    }
  });

  it('especialidad de academia gratis: 1, o 2 en árboles distintos con Ninja Prodigio (normas 10; Ivan, 8-12-2026)', async () => {
    const sin = await comprobarFicha(hyuga({ especialidadesIniciales: {} }), rutaDocs);
    expect(sin.problemas).toContain('Elige 1 especialidad de academia (normas 10)');
    const dos = await comprobarFicha(hyuga({ especialidadesIniciales: { Taijutsu: 'Uke Nagashi', Defensivo: 'Gōtei No Tate' } }), rutaDocs);
    expect(dos.problemas).toContain('Elige 1 especialidad de academia (normas 10)');
    // Tiene que ser de la rama elegida (Taijutsu rama 1; Zutsū Uchi es de la rama 2).
    const otraRama = await comprobarFicha(hyuga({ especialidadesIniciales: { Taijutsu: 'Zutsū Uchi' } }), rutaDocs);
    expect(otraRama.problemas).toContain('La especialidad «Zutsū Uchi» no es de la rama elegida de Taijutsu (normas 10)');
    const prodigio = (esp: Record<string, string>) =>
      hyuga({
        virtudesDefectos: [
          { nombre: 'Ninja Prodigio', valor: 4 },
          { nombre: 'Sinceridad', valor: -2 },
          { nombre: 'Fobia', valor: -2 },
        ],
        especialidadesIniciales: esp,
      });
    const una = await comprobarFicha(prodigio({ Taijutsu: 'Uke Nagashi' }), rutaDocs);
    expect(una.problemas).toContain('Con Ninja Prodigio elige 2 especialidades de academia, en árboles distintos (normas 10)');
    const ok = await comprobarFicha(prodigio({ Taijutsu: 'Uke Nagashi', Defensivo: 'Gōtei No Tate' }), rutaDocs);
    expect(ok.problemas).toEqual([]);
  });

  it('los puntos del nivel 1 sin repartir quedan pendientes para la Ficha (normas 8.1; Ivan, 4-12-2026)', async () => {
    const completa = await comprobarFicha(hyuga(), rutaDocs);
    expect(completa.ficha!.pendientes).toEqual({ atributo: 0, cuerpo: 0, ramaGratis: 0 });
    const sinRepartir = await comprobarFicha(
      hyuga({ atributos: { FUE: 1, DES: 1, CCK: 1, INT: 1 }, cuerpo: { salud: 9, velocidad: 9, tenketsu: 9, sigilo: 9 } }),
      rutaDocs,
    );
    expect(sinRepartir.problemas).toEqual([]);
    // Normas 6.1 y 8.1 (Ivan, 18-12-2026): los atributos empiezan en 1 y quedan 14 puntos.
    expect(sinRepartir.ficha!.pendientes).toEqual({ atributo: 14, cuerpo: 1, ramaGratis: 0 });
    expect(sinRepartir.ficha!.atributos).toEqual({ FUE: 1, DES: 1, CCK: 1, INT: 1 });
    // Un borrador guardado antes del cambio, con los atributos en 0, sube a la base de 1.
    const viejo = await comprobarFicha(hyuga({ atributos: { FUE: 0, DES: 0, CCK: 0, INT: 0 }, cuerpo: { salud: 9, velocidad: 9, tenketsu: 9, sigilo: 9 } }), rutaDocs);
    expect(viejo.ficha!.atributos).toEqual({ FUE: 1, DES: 1, CCK: 1, INT: 1 });
    expect(viejo.ficha!.pendientes!.atributo).toBe(14);
  });

  it('Primer Acto empieza con +10 de Bingo (normas 9.4)', async () => {
    const { ficha } = await comprobarFicha(
      hyuga({ virtudesDefectos: [{ nombre: 'Primer Acto', valor: 3 }, { nombre: 'Último Acto', valor: -3 }] }),
      rutaDocs,
    );
    expect(ficha).toBeUndefined(); // incompatibles
    const ok = await comprobarFicha(
      hyuga({ virtudesDefectos: [{ nombre: 'Primer Acto', valor: 3 }, { nombre: 'Sinceridad', valor: -2 }, { nombre: 'Vicio', valor: -1 }] }),
      rutaDocs,
    );
    expect(ok.problemas).toEqual([]);
    expect(ok.ficha!.bingo).toBe(10);
  });

  it('lista todos los problemas a la vez', async () => {
    const { problemas } = await comprobarFicha(
      hyuga({
        edad: 12,
        clan: 'Yuki',
        atributos: { FUE: 10, DES: 10, CCK: 0, INT: 0 },
        cuerpo: { salud: 10, velocidad: 10, tenketsu: 9, sigilo: 9 },
        ramasIniciales: { Taijutsu: 1, Defensivo: 1, Bukijutsu: 1, Resistencia: 1, Clan: 4, Elemento: 1 },
        perfil: { psicologia: 'x', apariencia: '', historia: 'y' },
      }),
      rutaDocs,
    );
    expect(problemas.join('\n')).toMatch(/edad mínima es 14/);
    expect(problemas.join('\n')).toMatch(/«Yuki» no es de Konoha/);
    expect(problemas.join('\n')).toMatch(/18 puntos de atributo repartidos; en el nivel 1 se reparten 14/);
    expect(problemas.join('\n')).toMatch(/2 puntos de cuerpo/);
    expect(problemas.join('\n')).toMatch(/árbol del clan/);
    expect(problemas.join('\n')).toMatch(/apariencia/);
  });

  it('rechaza SVG con scripts o enlaces externos', () => {
    expect(problemaDeSvg('<svg><script>alert(1)</script></svg>')).toMatch(/scripts/);
    expect(problemaDeSvg('<svg><image href="https://x.com/a.png"/></svg>')).toMatch(/enlaces/);
    expect(problemaDeSvg('<svg onload="x()"></svg>')).toMatch(/eventos/);
    expect(problemaDeSvg('<svg viewBox="0 0 1 1"><rect width="1" height="1"/></svg>')).toBeNull();
  });
});

describe('guardar_ficha', () => {
  const guardadas: FichaNueva[] = [];
  let tiene = false;
  const datos = {
    guardarFicha: async (_p: string, f: FichaNueva) => {
      guardadas.push(f);
      tiene = true;
    },
  } as unknown as Datos;
  const { aldea, clan, virtudesDefectos, atributos, cuerpo, ramasIniciales, mejorasIniciales, especialidadesIniciales, ...personales } = hyuga();
  const borrador = { aldea, clan, virtudesDefectos, atributos, cuerpo, ramasIniciales, mejorasIniciales, especialidadesIniciales };
  const herramienta = guardarFicha({ datos, rutaDocs, partidaId: 'p1', borrador: () => borrador, yaTieneFicha: () => tiene });

  it('si algo no cuadra, devuelve los problemas a Claude y no guarda', async () => {
    await expect(herramienta.ejecutar({ ...personales, edad: 10 })).rejects.toThrow(ErrorHerramienta);
    expect(guardadas).toHaveLength(0);
  });

  it('guarda la ficha válida una sola vez', async () => {
    await expect(herramienta.ejecutar(personales)).resolves.toMatchObject({ guardada: true });
    expect(guardadas[0]).toMatchObject({ clan: 'Hyūga', ryos: 3500 });
    expect(guardadas).toHaveLength(1);
    await expect(herramienta.ejecutar(personales)).rejects.toThrow(/ya tiene la ficha/);
  });
});

describe('afinidad con elección (resumen de clanes)', () => {
  it('lee cuántos elementos hay que elegir y entre cuáles', async () => {
    const { eleccionAfinidadDe } = await import('../afinidad.js');
    expect(eleccionAfinidadDe('Raiton, Katon o Suiton (elegir 2 de los 3 caminos)')).toMatchObject({ cuantos: 2, opciones: ['Katon', 'Suiton', 'Raiton'] });
    expect(eleccionAfinidadDe('Shakuton (Katon y Fuuton obligatorios; se elige uno como inicial)')).toMatchObject({ cuantos: 1, opciones: ['Katon', 'Fuuton'] });
    expect(eleccionAfinidadDe('Ninguno').opciones).toHaveLength(5);
    expect(eleccionAfinidadDe('Todos, excepto Fuuton').opciones).toEqual(['Katon', 'Suiton', 'Doton', 'Raiton']);
    expect(eleccionAfinidadDe('Jinton de velocidad (Raiton obligatorio como elemento primario)')).toMatchObject({ cuantos: 1, opciones: ['Raiton'] });
  });

  it('un Hyouji tiene que elegir 2 de sus 3 caminos', async () => {
    const hyouji = hyuga({ aldea: 'Kumo', clan: 'Hyouji', eleccionElemental: undefined });
    const sin = await comprobarFicha(hyouji, rutaDocs);
    expect(sin.problemas.join(' ')).toMatch(/elige 2 elementos/);
    const mal = await comprobarFicha({ ...hyouji, eleccionElemental: ['Katon', 'Doton'] }, rutaDocs);
    expect(mal.problemas.join(' ')).toMatch(/elige 2/);
    const bien = await comprobarFicha({ ...hyouji, eleccionElemental: ['Katon', 'Raiton'] }, rutaDocs);
    expect(bien.problemas).toEqual([]);
    expect(bien.ficha!.datos.eleccionElemental).toEqual(['Katon', 'Raiton']);
    // Empieza solo con el primero; el otro camino se aprende después.
    expect(bien.ficha!.datos.elementos).toEqual(['Katon']);
    // Su rama inicial tiene que ser de uno de los dos caminos (la 3 es Katon).
    const otra = await comprobarFicha({ ...hyouji, eleccionElemental: ['Suiton', 'Raiton'] }, rutaDocs);
    expect(otra.problemas.join(' ')).toMatch(/camino Katon/);
  });

  it('todos eligen su primer elemento, salvo con Incompatibilidad Elemental (Ivan, 22-12-2026)', async () => {
    expect((await comprobarFicha(hyuga({ eleccionElemental: [] }), rutaDocs)).problemas.join(' ')).toMatch(/elige 1 elemento/);
    const ok = await comprobarFicha(hyuga(), rutaDocs);
    // Empieza con su árbol: el jutsu base y la rama elegida a nivel 1 (normas 10 y 12).
    expect(ok.ficha!.datos).toMatchObject({ eleccionElemental: ['Katon'], elementos: ['Katon'] });
    const arboles = ok.ficha!.datos.arboles as { arbol: string }[];
    expect(arboles).toHaveLength(6);
    expect(arboles[5]).toEqual({ arbol: 'Katon', documento: 'elemento-katon', ramas: [{ rama: 1, nivel: 1, mejoras: [] }], especialidades: [] });
    const { Elemento: _sin, ...ramasSin } = hyuga().ramasIniciales;
    expect((await comprobarFicha(hyuga({ ramasIniciales: ramasSin }), rutaDocs)).problemas).toEqual(['Elige la rama inicial (1, 2 o 3) del árbol de Katon (normas 10)']);
    // Una sola opción (Jinsoku): no hace falta mandarla.
    const jin = await comprobarFicha(hyuga({ aldea: 'Suna', clan: 'Jinsoku', eleccionElemental: undefined }), rutaDocs);
    expect(jin.ficha!.datos.eleccionElemental).toEqual(['Raiton']);
    const sin = await comprobarFicha(
      hyuga({ virtudesDefectos: [{ nombre: 'Contactos', valor: 3 }, { nombre: 'Incompatibilidad Elemental', valor: -3 }] }),
      rutaDocs,
    );
    expect(sin.problemas).toEqual([]);
    expect(sin.ficha!.datos.eleccionElemental).toBeUndefined();
    expect(sin.ficha!.datos.elementos).toEqual([]);
    expect(sin.ficha!.datos.arboles).toHaveLength(5);
  });
});

describe('orígenes (normas 5.4)', () => {
  it('hay que elegir uno de cada bloque', async () => {
    const { problemas } = await comprobarFicha(hyuga({ origenes: { Familia: 'Huérfano' } }), rutaDocs);
    for (const b of ['Infancia', 'Academia', 'Marca del pasado', 'Vínculo']) expect(problemas).toContain(`Elige un origen de ${b} (normas 5.4)`);
  });

  it('un origen que fija un rasgo lo exige; se guarda con su gancho y el rasgo marcado', async () => {
    const origenes = { Familia: 'Heredero del clan', Infancia: 'Normal', Academia: 'Normal', 'Marca del pasado': 'Normal', Vínculo: 'Amigo perdido' };
    const sin = await comprobarFicha(hyuga({ origenes }), rutaDocs);
    expect(sin.problemas.join(' ')).toMatch(/fija Pasado Influyente \(\+2\)/);
    const con = await comprobarFicha(
      hyuga({ origenes, virtudesDefectos: [{ nombre: 'Pasado Influyente', valor: 2 }, { nombre: 'Sinceridad', valor: -2 }] }),
      rutaDocs,
    );
    expect(con.problemas).toEqual([]);
    const datos = con.ficha!.datos as { origenes: { nombre: string; gancho: string }[]; virtudesDefectos: { nombre: string; porOrigen?: string }[] };
    expect(datos.origenes.map((o) => o.nombre)).toEqual(['Heredero del clan', 'Normal', 'Normal', 'Normal', 'Amigo perdido']);
    expect(datos.origenes[4]!.gancho).toMatch(/del otro lado/);
    expect(datos.virtudesDefectos.find((r) => r.nombre === 'Pasado Influyente')!.porOrigen).toBe('Heredero del clan');
  });
});
