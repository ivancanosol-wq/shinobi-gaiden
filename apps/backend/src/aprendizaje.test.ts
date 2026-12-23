import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { comprobarObjetivo, datosTrasAprender, entradaAprendizaje, motivoNoDisponible, opcionesApp, tirarElementoNuevo } from './aprendizaje.js';
import type { Herramienta } from './claude.js';
import type { PartidaCargada } from './datos.js';
import type { ContextoSesion } from './datos-sesion.js';
import { sesionFalsa } from './herramientas/sesion.test.js';
import { herramientasSesion } from './herramientas/sesion.js';

const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));

const datos = () => ({
  arboles: [
    { arbol: 'Taijutsu', documento: 'tecnicas-academia', ramas: [{ rama: 1, nivel: 2, mejoras: [{ indice: 0, nombre: 'a' }, { indice: 1, nombre: 'b' }] }], especialidades: [] },
    { arbol: 'Clan Nara', documento: 'clan-konoha-nara', ramas: [{ rama: 1, nivel: 1, mejoras: [] }], especialidades: [] },
  ],
  elementos: [],
  tecnicasAldea: [],
  tecnicasGenerales: [],
});
const ficha = { exp: 50, clan: 'Nara', aldea: 'KONOHA', datos: datos() };

describe('misión de aprendizaje en el backend (normas 10, 11 y 12)', () => {
  it('lee de los docs árboles, técnicas de su aldea y generales', async () => {
    const e = await entradaAprendizaje(ficha, [], rutaDocs);
    expect(e.situacion.nivelPJ).toBe(2);
    expect(e.situacion.afinidad.length).toBeGreaterThan(0);
    expect(e.catalogo.tecnicasAldea.map((t) => t.nombre)).toContain('Rasengan');
    expect(e.catalogo.tecnicasAldea.find((t) => t.nombre === 'Chidori')?.elemento).toBe('Raiton');
    expect(e.catalogo.tecnicasGenerales.length).toBeGreaterThan(5);
    const o = opcionesApp(e, null);
    expect(o.opciones.some((x) => x.grupo === 'Árbol nuevo' && x.titulo.startsWith('Yang'))).toBe(true);
    // El clan pide maestro con Vínculo +10 y aún no hay ninguno.
    expect(o.opciones.find((x) => x.grupo === 'Rama nueva' && x.objetivo.tipo === 'rama' && x.objetivo.arbol === 'Clan Nara')?.bloqueo).toMatch(/maestro de clan/);
    // Sin ningún elemento, el primero se elige: no hay tirada (normas 12).
    expect(o.puedeTirarElemento).toBe(false);
    expect(new Set(o.opciones.flatMap((x) => (x.objetivo.tipo === 'arbol' && x.objetivo.arbolTipo === 'ELEMENTO' ? [x.objetivo.nombre] : []))).size).toBe(5);
  });

  it('no deja empezar sin el contador ni con misión a medias', () => {
    expect(motivoNoDisponible({ contadorAprendizaje: 2, misionActiva: false, puntosSinRepartir: false })).toMatch(/3 misiones/);
    expect(motivoNoDisponible({ contadorAprendizaje: 3, misionActiva: true, puntosSinRepartir: false })).toMatch(/a medias/);
    expect(motivoNoDisponible({ contadorAprendizaje: 3, misionActiva: false, puntosSinRepartir: false })).toBeNull();
  });

  it('tira el elemento, lo ofrece como árbol nuevo y al aprobar lo apunta', async () => {
    const conUno = { ...ficha, datos: { ...datos(), elementos: ['Katon'] } };
    const e = await entradaAprendizaje(conUno, [], rutaDocs);
    const t = tirarElementoNuevo(e, conUno.datos);
    if ('motivo' in t) throw new Error(t.motivo);
    const e2 = await entradaAprendizaje({ ...ficha, datos: t.datos }, [], rutaDocs);
    const doc = `elemento-${t.elemento.toLowerCase()}`;
    const op = comprobarObjetivo(e2, { tipo: 'arbol', documento: doc, nombre: t.elemento, arbolTipo: 'ELEMENTO', rama: 1 });
    if ('motivo' in op) throw new Error(op.motivo);
    expect(op.rango).toBe('E');
    const d = await datosTrasAprender(t.datos, op.objetivo, rutaDocs);
    expect(d.elementos).toEqual(['Katon', t.elemento]);
    expect(d.elementoPendiente).toBeNull();
    expect((d.arboles as { documento: string; compras?: number }[]).find((a) => a.documento === doc)?.compras).toBe(1);
  });

  it('elementos de cada clan (Ivan, 22-12-2026)', async () => {
    const de = async (clan: string, aldea: string, d: object, documento = '') => {
      const base = datos();
      if (documento) base.arboles[1] = { arbol: `Clan ${clan}`, documento, ramas: [{ rama: 1, nivel: 1, mejoras: [] }], especialidades: [] };
      return entradaAprendizaje({ ...ficha, clan, aldea, datos: { ...base, ...d } }, [], rutaDocs);
    };
    // Jiki: el elegido y luego, sin tirada, el otro.
    expect((await de('Jiki', 'SUNA', { eleccionElemental: ['Doton'] })).situacion.eligeElemento).toEqual(['Doton']);
    expect((await de('Jiki', 'SUNA', { eleccionElemental: ['Doton'], elementos: ['Doton'] })).situacion.eligeElemento).toEqual(['Fuuton']);
    // Iburi: nunca Fuuton.
    const iburi = await de('Iburi', 'IWA', { elementos: ['Katon', 'Suiton', 'Doton', 'Raiton'] });
    expect(opcionesApp(iburi, null).puedeTirarElemento).toBe(false);
    // Hyouji: solo las ramas de sus dos caminos (1 Raiton, 2 Suiton, 3 Katon).
    const h = opcionesApp(await de('Hyouji', 'KUMO', { eleccionElemental: ['Raiton', 'Katon'] }, 'clan-kumo-hyouji'), null);
    const rama = (n: number) => h.opciones.find((x) => x.objetivo.tipo === 'rama' && x.objetivo.documento === 'clan-kumo-hyouji' && x.objetivo.rama === n)?.bloqueo;
    expect(rama(2)).toMatch(/camino Suiton/);
    expect(rama(3)).toMatch(/maestro de clan/);
  });

  it('nivel de rama: pide las mejoras y las guarda con su nombre', async () => {
    const f = { ...ficha, exp: 300 };
    const e = await entradaAprendizaje(f, [], rutaDocs);
    expect(comprobarObjetivo(e, { tipo: 'nivel', documento: 'tecnicas-academia', arbol: 'Taijutsu', rama: 1, mejoras: [2, 3] })).toHaveProperty('motivo'); // falta la especialidad
    const f5 = { ...ficha, exp: 1000 };
    const e5 = await entradaAprendizaje(f5, [], rutaDocs);
    expect(comprobarObjetivo(e5, { tipo: 'nivel', documento: 'tecnicas-academia', arbol: 'Taijutsu', rama: 1, mejoras: [2], especialidad: 'Kensei No Mōi' })).toHaveProperty('motivo');
    const op = comprobarObjetivo(e5, { tipo: 'nivel', documento: 'tecnicas-academia', arbol: 'Taijutsu', rama: 1, mejoras: [2, 3], especialidad: 'Kensei No Mōi' });
    if ('motivo' in op) throw new Error(op.motivo);
    const d = await datosTrasAprender(f5.datos, op.objetivo, rutaDocs);
    const rama = (d.arboles as { ramas: { nivel: number; mejoras: { indice: number; nombre: string }[] }[] }[])[0]!.ramas[0]!;
    expect(rama.nivel).toBe(3);
    expect(rama.mejoras.map((m) => m.indice)).toEqual([0, 1, 2, 3]);
    expect(rama.mejoras[2]!.nombre).not.toBe('');
    expect((d.arboles as { especialidades: string[] }[])[0]!.especialidades).toEqual(['Kensei No Mōi']);
  });

  it('terminar_mision de aprendizaje: media EXP, sin Ryos, contador a 0 y lo aprendido en la ficha', async () => {
    const { sesion, registro } = sesionFalsa();
    const partida: PartidaCargada = {
      id: 'p1',
      contadorAprendizaje: 3,
      diaMundo: 1,
      estacionMundo: 'PRIMAVERA',
      anioMundo: 100,
      misionActiva: { enPausaExamen: false, tipo: 'APRENDIZAJE' },
      borradorCreacion: null,
      ficha: { nombre: 'Shika', aldea: 'KONOHA', clan: 'Nara', rango: 'GENIN', exp: 50, ryos: 100, bingo: 0, vidaActual: 100, chakraActual: 100, atributos: { FUE: 5, DES: 5, CCK: 5, INT: 5 }, cuerpo: { salud: 9, velocidad: 9, tenketsu: 9, sigilo: 10 }, datos: datos() } as never,
    };
    const estado: ContextoSesion = {
      mision: { id: 'm1', tipo: 'APRENDIZAJE', rangoInicial: 'D', rangoFinal: 'D', estado: {}, objetivoAprendizaje: { tipo: 'tecnica', clase: 'general', nombre: 'Shunshin No Jutsu', nivel: 1 } },
      npcs: [],
      diario: [],
      historia: [],
      marcaBingo: 0,
    };
    const h = herramientasSesion({ sesion, partida, estado, rutaDocs }).find((x) => x.definicion.name === 'terminar_mision') as Herramienta;
    const r = (await h.ejecutar({ resultado: 'exito', resumen: 'Shika pasó un mes entrenando en el bosque Nara hasta dominar el Shunshin y volvió a la aldea agotado pero contento.', notasSecretas: '' })) as Record<string, unknown>;
    expect(r.aprendido).toMatch(/Shunshin/);
    const fin = registro.misionesTerminadas[0]!;
    expect(fin.contador).toBe(0);
    expect(fin.ficha.ryos).toBe(100);
    expect((fin.ficha.datos as { tecnicasGenerales: unknown[] }).tecnicasGenerales).toEqual([{ nombre: 'Shunshin No Jutsu', nivel: 1 }]);
    // Normas 11: pasan 30 días del mundo.
    expect(partida.diaMundo).toBe(31);
    expect(r.fechaMundo).toMatch(/día 31 de primavera, año 100/);
  });

  it('pacto con su titular y después el Senjutsu de ese pacto (normas 10.1 y 11)', async () => {
    const titular = { id: 'n1', nombre: 'Jiraiya', papel: 'titular_pacto', rango: 'JONIN' as const, vinculo: 12, estado: 'VIVO', ficha: { pacto: 'Gama' } };
    const e = await entradaAprendizaje(ficha, [titular], rutaDocs);
    const o = opcionesApp(e, null).opciones;
    const gama = o.find((x) => x.titulo.startsWith('Pacto de Gama'))!;
    expect(gama.bloqueo).toBeNull();
    expect(gama.maestro).toEqual({ papel: 'titular_pacto', nombre: 'Jiraiya' });
    expect(o.filter((x) => x.titulo.startsWith('Pacto de')).map((x) => x.titulo.split(',')[0])).toContain('Pacto de Monos');
    const op = comprobarObjetivo(e, gama.objetivo);
    if ('motivo' in op) throw new Error(op.motivo);
    const d = await datosTrasAprender(ficha.datos, op.objetivo, rutaDocs);
    // Con el pacto: ya no hay más pactos, y el Senjutsu (Gama) pide nivel 15.
    const e2 = await entradaAprendizaje({ ...ficha, exp: 1000, datos: d }, [titular], rutaDocs);
    const o2 = opcionesApp(e2, null).opciones;
    expect(o2.some((x) => x.titulo.startsWith('Pacto de'))).toBe(false);
    expect(o2.some((x) => x.grupo === 'Rama nueva' && x.titulo.startsWith('Gama: rama 2'))).toBe(true);
    const sen = o2.find((x) => x.titulo.startsWith('Senjutsu (Gama), empezando por la rama 3'))!;
    expect(sen.titulo).toMatch(/Gama Kempo/);
    expect(sen.rango).toBe('A');
    expect(sen.bloqueo).toMatch(/nivel 15/);
  });
});

describe('técnicas de invocación y Senjutsu en usar_tecnica (normas 10.1 y 11)', () => {
  it('solo las de su pacto, y la rama 3 del Senjutsu según el pacto', async () => {
    const { tecnicaParaUso, comprobarEnFicha } = await import('./uso-tecnica.js');
    const d = {
      arboles: [
        { arbol: 'Gama', documento: 'tecnicas-invocaciones', ramas: [{ rama: 1, nivel: 1, mejoras: [{ indice: 0, nombre: '' }] }] },
        { arbol: 'Senjutsu (Gama)', documento: 'tecnicas-senjutsu', ramas: [{ rama: 3, nivel: 1, mejoras: [] }] },
      ],
    };
    const comprobar = async (id: string, mejoras: number[] = []) => {
      const t = await tecnicaParaUso(rutaDocs, id);
      if ('motivo' in t) throw new Error(t.motivo);
      return comprobarEnFicha(d, t, mejoras);
    };
    expect(await comprobar('INGA001R', [0])).not.toHaveProperty('motivo');
    expect(await comprobar('INSE001R')).toHaveProperty('motivo');
    expect(await comprobar('SPGA003R')).not.toHaveProperty('motivo');
    expect(await comprobar('SPSE003R')).toHaveProperty('motivo');
    expect(await comprobar('SENJ001R')).toHaveProperty('motivo');
  });
});
