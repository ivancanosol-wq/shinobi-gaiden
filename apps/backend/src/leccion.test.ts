import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ataquesContraPJ, buscarParticipante, panelCombate, planearPJ, type Combate, type PlanPJ } from '@shinobi/motor';
import { describe, expect, it } from 'vitest';

import { cerrarAlTerminar } from './herramientas/combate.js';
import { herramientasSesion, type ContextoHerramientas } from './herramientas/sesion.js';
import { academiaDe, enLeccion, herramientaEmpezarExamen, leerLeccion, MUNECO, PASOS, responderLeccion, VOZ_SENSEI } from './leccion.js';
import type { LecturaTurno } from './leer-turno.js';
import { opcionesDeTurno } from './tecnicas-combate.js';

const rutaDocs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'docs');
const PJ = 'Ren Uchiha';

/** Un PJ recién creado, con los atributos y las ramas de academia que se pidan. */
function mesa(atr = [5, 5, 5, 3], ramas = [1, 1, 2, 1], mas: object = {}) {
  const [FUE, DES, CCK, INT] = atr as [number, number, number, number];
  const arboles: object[] = ['Taijutsu', 'Defensivo', 'Bukijutsu', 'Resistencia'].map((arbol, i) => ({ arbol, documento: 'tecnicas-academia', ramas: [{ rama: ramas[i], nivel: 2, mejoras: [{ indice: 0 }, { indice: 1 }] }], especialidades: [], tecnicasConocidas: [1, 2, 3] }));
  arboles.push({ arbol: 'Katon', documento: 'elemento-katon', ramas: [{ rama: 1, nivel: 1, mejoras: [] }], especialidades: [] });
  const vida = 90 + 45 + 45 + 2 * FUE + DES + CCK + 2 * INT;
  const ficha = {
    nombre: PJ, aldea: 'KONOHA', clan: 'Uchiha', rango: 'ACADEMIA', exp: 0, ryos: 0, bingo: 0, vidaActual: vida, chakraActual: 90 + 45 + 45 + FUE + 2 * DES + 2 * CCK + INT,
    atributos: { FUE, DES, CCK, INT }, cuerpo: { salud: 9, velocidad: 10, tenketsu: 9, sigilo: 9 }, datos: { arboles, inventario: [{ nombre: 'Kunai', categoria: 'Arrojadizas', tamano: 1, municion: 2 }], virtudesDefectos: [] }, ...mas,
  };
  const estado = { mision: null as null | { id: string; tipo: string; rangoInicial: string; rangoFinal: string; estado: Record<string, unknown> }, npcs: [], diario: [], historia: [], marcaBingo: 0, antecedentes: null };
  const guardada = { ficha: {} as Record<string, unknown> };
  // Como la base de datos: lo que se lee es una copia de lo guardado.
  let fila: Record<string, unknown> = {};
  const sesion = {
    contexto: async () => ({ ...estado, mision: estado.mision && { ...estado.mision, estado: structuredClone(fila) } }),
    empezarMision: async (_p: string, tipo: string, r: string) => ({ id: 'm1', tipo, rangoInicial: r, rangoFinal: r, estado: {} }),
    actualizarMision: async (_id: string, x: { estado?: Record<string, unknown> }) => void (x.estado && (fila = structuredClone(x.estado))),
    actualizarFicha: async (_p: string, x: object) => void Object.assign(guardada.ficha, structuredClone(x)),
    terminarMision: async (_p: string, _m: string, fin: { ficha: object }) => void Object.assign(guardada.ficha, fin.ficha),
  };
  const partida = { id: 'p1', contadorAprendizaje: 0, diaMundo: 1, estacionMundo: 'PRIMAVERA', anioMundo: 100, misionActiva: null, borradorCreacion: null, ficha };
  const ctx = { sesion, partida, estado, rutaDocs } as unknown as ContextoHerramientas;
  let n = 0;
  const usar = (nombre: string, entrada: object) => herramientasSesion(ctx).find((h) => h.definicion.name === nombre)!.ejecutar(entrada) as Promise<Record<string, unknown>>;
  const combate = () => (fila.combate as Combate | undefined)!;
  const recargar = () => {
    estado.mision!.estado = structuredClone(fila);
    ctx.respuesta = { id: `r${++n}`, cerrar: true, cerrado: false };
  };
  const leer = async (texto: string) => {
    recargar();
    const c = combate();
    return leerLeccion(estado.mision as never, texto, await opcionesDeTurno(ficha as never, c, rutaDocs), panelCombate(c));
  };
  /** Lo que hace la app: leer, ventanas (en `toca`, lo que se toca en el mapa), guardar el plan y mandar el mensaje. */
  const decir = async (texto: string, toca: (p: PlanPJ) => void = () => {}): Promise<string> => {
    const l = await leer(texto);
    if (!l.directo) {
      const c = combate();
      const plan = planDe(l, c);
      toca(plan);
      const r = planearPJ(c, plan);
      if ('motivo' in r) throw new Error(r.motivo);
      fila = { ...fila, combate: c };
    }
    recargar();
    return responderLeccion(ctx);
  };
  const empezar = async (leccion = true) => {
    await usar('empezar_mision', { tipo: 'ACADEMIA', rango: 'E' });
    ctx.respuesta = { id: 'r0', cerrar: false, cerrado: false };
    await herramientaEmpezarExamen(ctx).ejecutar({ leccion });
    return ctx.respuesta;
  };
  return { ctx, ficha, estado, guardada, usar, combate, leer, decir, empezar, recargar, fila: () => fila };
}

function planDe(l: LecturaTurno, c: Combate): PlanPJ {
  const m = buscarParticipante(c, MUNECO)!.pos!;
  const apunta = <T extends object>(t: T): T => ({ ...t, hacia: { ...m } });
  return {
    reacciones: l.reacciones.map((r) => (r.lanza ? { ...r, lanza: apunta(r.lanza) } : r.defensa === 'esquiva' ? { ...r, hacia: { x: 2, y: 0 } } : r)),
    acciones: l.acciones.map((t) => (!('duda' in t) && t.apunta ? apunta(t) : t)) as PlanPJ['acciones'],
  };
}
const BIEN = ['Me acerco al muñeco', 'Lanzo un kunai al muñeco', 'Lanzo un kunai para desviar el suyo', 'Me pongo en Postura Defensiva y lanzo dos kunais al muñeco', 'No me defiendo', 'Esquivo el primero y bloqueo el segundo', 'En el segundo 1 lanzo un kunai, en el segundo 2 me muevo y en el segundo 3 lanzo otro kunai'];
/** Lo que se toca en el mapa: en el paso 1, dos segundos hasta 4 m. */
const acercarse = (p: PlanPJ) => void (p.pasos = [{ segundo: 1, hacia: { x: 0, y: -4 } }, { segundo: 2, hacia: { x: 0, y: 0 } }]);
const pasoDos = (p: PlanPJ) => void (p.pasos = [{ segundo: 2, hacia: { x: -2, y: 1 } }]);
const toca = (n: number) => (n === 1 ? acercarse : n === 7 ? pasoDos : undefined);
const enPaso = async (n: number, ...a: Parameters<typeof mesa>) => {
  const t = mesa(...a);
  await t.empezar();
  for (let i = 0; i < n - 1; i++) await t.decir(BIEN[i]!, toca(i + 1));
  return t;
};

describe('lección de Claude sensei, sin IA (Ivan, 26-12-2026)', () => {
  it.each([
    ['equilibrado', [5, 5, 5, 3], [1, 1, 2, 1]],
    ['sin Fuerza ni Control de Chakra', [1, 15, 1, 1], [3, 3, 3, 3]],
    ['solo Control de Chakra', [1, 1, 15, 1], [2, 2, 1, 2]],
    ['solo Fuerza', [15, 1, 1, 1], [1, 2, 1, 1]],
  ])('los siete pasos salen con las frases de ejemplo: %s', async (_n, atr, ramas) => {
    const t = mesa(atr, ramas);
    const r = await t.empezar();
    expect(r.corte).toBe('');
    expect(r.sensei).toContain('Me acerco al muñeco');
    for (let i = 0; i < 6; i++) {
      expect(academiaDe(t.estado.mision as never)).toEqual({ fase: 'leccion', paso: i + 1 });
      const dicho = await t.decir(BIEN[i]!, toca(i + 1));
      expect(dicho.startsWith(VOZ_SENSEI)).toBe(true);
      expect(dicho).toContain(PASOS[i + 1]!.pide);
    }
    const fin = await t.decir(BIEN[6]!, pasoDos);
    expect(fin).toContain('examen de graduación');
    expect(academiaDe(t.estado.mision as never)).toEqual({ fase: 'examen' });
    expect(enLeccion(t.estado.mision as never)).toBe(false);
    const c = t.combate();
    const pj = c.participantes.find((p) => p.esPJ)!;
    expect([pj.vida, pj.chakra, pj.efectos.filter((e) => e.nombre === 'Sangrado')]).toEqual([pj.vidaMax, pj.chakraMax, []]);
    expect(buscarParticipante(c, MUNECO)!.pos).toMatchObject({ x: 0, y: 10 });
    expect(c.trampas!.map((x) => !!x.vista)).toEqual([true, false]);
  });

  it('cada paso cuenta lo que ha pasado de verdad', async () => {
    const t = mesa();
    await t.empezar();
    expect(await t.decir(BIEN[0]!, acercarse)).toContain('Ya lo tienes a tiro');
    expect(await t.decir(BIEN[1]!)).toMatch(/Le has quitado \d+ de Vida/);
    expect(await t.decir(BIEN[2]!)).toContain('chocan en el aire');
    expect(await t.decir(BIEN[3]!)).toMatch(/le has clavado 2 kunais/);
    const vida = t.ficha.vidaActual;
    expect(await t.decir(BIEN[4]!)).toMatch(/Te ha quitado \d+ de Vida/);
    expect(t.ficha.vidaActual).toBeLessThan(vida);
    expect(await t.decir(BIEN[5]!)).toMatch(/Uno pasa de largo|ha atravesado/);
    expect(await t.decir(BIEN[6]!, pasoDos)).toContain('los dos clavados');
  });

  it.each([
    [1, 'Me voy a casa a dormir'],
    [1, 'Lanzo un kunai al muñeco'],
    [1, 'No me acerco'],
    [2, 'Me voy a casa a dormir'],
    [2, 'Le lanzo una bola de fuego'],
    [2, 'No lanzo el kunai'],
    [3, 'Esquivo el kunai'],
    [3, 'Lanzo un kunai al muñeco'],
    [4, 'Lanzo tres kunais'],
    [5, 'Esquivo hacia la derecha'],
    [5, 'Le lanzo un kunai'],
    [6, 'Esquivo los dos'],
    [7, 'Lanzo dos kunais'],
  ])('paso %i, «%s»: el sensei lo repite y el turno no pasa', async (n, texto) => {
    const t = await enPaso(n);
    const antes = structuredClone({ c: t.combate(), vida: t.ficha.vidaActual, chakra: t.ficha.chakraActual });
    const dicho = await t.decir(texto);
    expect(dicho).toBe(`${VOZ_SENSEI}Eh, eso no es lo que te he pedido. ${PASOS[n - 1]!.insiste}`);
    expect(t.combate().turno).toBe(antes.c.turno);
    expect(ataquesContraPJ(t.combate()).length).toBe(PASOS[n - 1]!.lanza.length);
    expect([t.ficha.vidaActual, t.ficha.chakraActual]).toEqual([antes.vida, antes.chakra]);
    // Y después sale igual.
    expect(await t.decir(BIEN[n - 1]!, toca(n))).not.toContain(PASOS[n - 1]!.insiste);
  });

  it('un kunai llega a 10 metros con el modificador de Fuerza en 1 (BUKI002R; Ivan, 27-12-2026)', async () => {
    const t = await enPaso(1);
    expect(await t.decir(BIEN[0]!, (p) => void (p.pasos = [{ segundo: 1, hacia: { x: 0, y: -6 } }]))).toContain('Ya lo tienes a tiro');
    expect(readFileSync(path.join(rutaDocs, 'tecnicas-academia.md'), 'utf8')).toMatch(/BUKI002R[\s\S]{0,1500}\[MFUEx10\] de Rango/);
  });

  it('si en las ventanas cambia lo que se le pidió, también insiste', async () => {
    const cerca = await enPaso(1);
    expect(await cerca.decir(BIEN[0]!)).toContain('No te has movido');
    expect(await cerca.decir(BIEN[0]!, (p) => void (p.pasos = [{ segundo: 1, hacia: { x: 0, y: -7.5 } }]))).toContain('a 12 metros');
    expect(cerca.combate().participantes[0]!.pos).toMatchObject({ x: 0, y: -8 });
    const t = await enPaso(7);
    expect(await t.decir(BIEN[6]!)).toContain('moverte en el segundo 2');
    const u = await enPaso(2);
    expect(await u.decir(BIEN[1]!, (p) => void (p.acciones![0]!.hacia = { x: 3, y: 0 }))).toContain('Apunta al muñeco');
    expect(u.combate().planPJ).toBeUndefined();
  });

  it('entiende otras maneras de decirlo', async () => {
    const t = await enPaso(6);
    const de = async (x: string) => (await t.leer(x)).reacciones.map((r) => r.defensa);
    expect(await de('bloqueo el primero y esquivo el segundo')).toEqual(['bloqueo', 'esquiva']);
    expect(await de('esquivo el segundo y bloqueo el primero')).toEqual(['bloqueo', 'esquiva']);
    expect(await de('Primero esquivo, luego bloqueo')).toEqual(['esquiva', 'bloqueo']);
    const u = await enPaso(7);
    expect((await u.leer('segundo 1 kunai, segundo 2 corro a la izquierda, segundo 3 kunai')).acciones).toHaveLength(2);
  });
});

describe('el examen', () => {
  it('directo si ya sabe jugar, y al terminar devuelve los kunais prestados', async () => {
    const t = mesa();
    const r = await t.empezar(false);
    expect(r.sensei).toContain('Así que ya sabes pelear');
    const resumen = 'Ren superó el examen de graduación de la Academia ante el muñeco de paja y le quitó la bandana.';
    await expect(t.usar('terminar_mision', { resultado: 'exito', resumen, notasSecretas: '' })).rejects.toThrow('El examen sigue');
    await t.usar('terminar_combate', { motivo: 'le quita la bandana' });
    await t.usar('terminar_mision', { resultado: 'exito', resumen, notasSecretas: '' });
    const inventario = (t.ficha.datos as { inventario: unknown[] }).inventario;
    expect(inventario.filter((o) => (o as { nombre?: string }).nombre === 'Kunai')).toEqual([{ nombre: 'Kunai', categoria: 'Arrojadizas', tamano: 1, municion: 2 }]);
    expect(t.ficha.rango).toBe('GENIN');
  });

  it('sin presentarse no hay final, y empezar_examen solo vale una vez', async () => {
    const t = mesa();
    await t.usar('empezar_mision', { tipo: 'ACADEMIA', rango: 'E' });
    await expect(t.usar('terminar_mision', { resultado: 'exito', resumen: 'x'.repeat(90), notasSecretas: '' })).rejects.toThrow('empezar_examen');
    await herramientaEmpezarExamen(t.ctx).ejecutar({ leccion: true });
    await expect(herramientaEmpezarExamen(t.ctx).ejecutar({ leccion: true })).rejects.toThrow('Solo se usa una vez');
  });

  const pisar = async (x: number, y: number) => {
    const t = mesa();
    await t.empezar(false);
    t.recargar();
    const mueve = await t.usar('mover', { personaje: PJ, x, y, segundos: 3 });
    const falta = await cerrarAlTerminar(t.ctx);
    return { t, dicho: JSON.stringify([mueve, falta, t.combate().ultimoCierre, t.combate().movidoPJ]) };
  };
  it('la trampa a la vista se rodea sola; el hilo escondido salta o se descubre', async () => {
    const { t, dicho } = await pisar(0, 7);
    expect(dicho).not.toMatch(/salta/i);
    expect(t.combate().participantes[0]!.vida).toBe(t.combate().participantes[0]!.vidaMax);
    const hilo = await pisar(3, 9);
    expect(hilo.dicho).toMatch(/no ve Trampa|ve el hilo/i);
    // Por la izquierda no hay nada.
    const libre = await pisar(-3, 9);
    expect(libre.dicho).not.toMatch(/hilo|trampa/i);
    expect(libre.t.combate().participantes[0]!.pos).toMatchObject({ x: -3, y: 9 });
  });
});
