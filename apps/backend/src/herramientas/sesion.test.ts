import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

import { ErrorHerramienta, type Herramienta } from '../claude.js';
import type { PartidaCargada } from '../datos.js';
import type { CambiosFicha, ContextoSesion, DatosSesion, MisionSesion, NpcSesion } from '../datos-sesion.js';
import { accionesParaTrampa, atributosEnCombate, avanzar, loHecho, cerrarTurno, clonesDe, registrarTecnica, type Combate, describirPlan, panelCombate, planearPJ } from '@shinobi/motor';

import { tecnicasPJ } from '../documentos.js';
import { especialidadesDeNPC } from '../especialidades.js';
import { cerrarAlTerminar } from './combate.js';
import { cambiarVinculo, guardarNotas, herramientasSesion, type RespuestaEnCurso } from './sesion.js';

/** Datos de la sesión en memoria, para probar las herramientas sin Neon. */
export function sesionFalsa() {
  const registro = {
    ficha: [] as CambiosFicha[],
    misionesTerminadas: [] as { resultado: string; ficha: CambiosFicha; contador: number; resumen: string; notasSecretas: string }[],
    historia: [] as string[],
    hechos: [] as { fechaMundo: string; resumen: string; personajes: string[] }[],
    partida: [] as Record<string, unknown>[],
  };
  let n = 0;
  const sesion: DatosSesion = {
    contexto: async () => ({ mision: null, npcs: [], diario: [], historia: [], marcaBingo: 0, antecedentes: null }),
    empezarMision: async (_p, tipo, rango): Promise<MisionSesion> => ({ id: `m${++n}`, tipo, rangoInicial: rango, rangoFinal: rango, estado: {} }),
    actualizarMision: async () => {},
    terminarMision: async (_p, _m, fin) => {
      registro.misionesTerminadas.push({ resultado: fin.resultado, ficha: fin.ficha, contador: fin.contadorAprendizaje, resumen: fin.resumen, notasSecretas: fin.notasSecretas });
    },
    actualizarFicha: async (_p, c) => {
      registro.ficha.push(c);
    },
    actualizarPartida: async (_p, c) => {
      registro.partida.push(c);
    },
    guardarNpc: async (_p, npc): Promise<NpcSesion> => ({ id: `npc${++n}`, ...npc }),
    actualizarNpc: async () => {},
    anotarHistoria: async (_p, _f, r, personajes = []) => {
      registro.historia.push(r);
      registro.hechos.push({ fechaMundo: 'día 1', resumen: r, personajes });
    },
    guardarAntecedentes: async () => {},
    hechosDe: async (_p, nombres) => registro.hechos.filter((h) => h.personajes.some((n) => nombres.includes(n))),
  };
  return { sesion, registro };
}

/** Fija la iniciativa, que se tira al azar: de menos a más, declaran (Ivan, 25-12-2026). */
const iniciativas = (estado: ContextoSesion, valores: Record<string, number>) => {
  (estado.mision!.estado.combate as Combate).iniciativas = valores;
};

const rutaDocs = fileURLToPath(new URL('../../../../docs', import.meta.url));

function preparar(datos: Record<string, unknown> = { inventario: [] }, respuesta?: RespuestaEnCurso) {
  const { sesion, registro } = sesionFalsa();
  const partida: PartidaCargada = {
    id: 'p1',
    contadorAprendizaje: 0,
    diaMundo: 1,
    estacionMundo: 'PRIMAVERA',
    anioMundo: 100,
    misionActiva: null,
    borradorCreacion: null,
    ficha: {
      nombre: 'Hinoka',
      aldea: 'KONOHA',
      clan: 'Hyūga',
      rango: 'ACADEMIA',
      exp: 0,
      ryos: 1500,
      bingo: 0,
      vidaActual: 195,
      chakraActual: 220,
      atributos: { FUE: 0, DES: 5, CCK: 10, INT: 0 },
      cuerpo: { salud: 9, velocidad: 9, tenketsu: 10, sigilo: 9 },
      datos,
    } as never,
  };
  const estado: ContextoSesion = { mision: null, npcs: [], diario: [], historia: [], marcaBingo: 0, antecedentes: null };
  const ctx = { sesion, partida, estado, rutaDocs, respuesta };
  const herramientas = herramientasSesion(ctx);
  const buscar = (nombre: string) => herramientas.find((x) => x.definicion.name === nombre) as Herramienta;
  /**
   * Escenario (Ivan, 19-12-2026): tras empezar_combate, las pruebas colocan a todos en un
   * círculo de 1 m alrededor del PJ, sin terreno (todos a 2 m o menos), salvo que la prueba
   * ponga su propio escenario.
   */
  const h = (nombre: string): Herramienta => {
    const t = buscar(nombre);
    if (nombre !== 'empezar_combate') return t;
    return {
      ...t,
      async ejecutar(e) {
        const r = await t.ejecutar(e);
        const c = estado.mision?.estado.combate as Combate | undefined;
        if (c) {
          const n = c.participantes.length;
          const posiciones = c.participantes.map((p, i) => (p.esPJ ? { nombre: p.nombre, x: 0, y: 0 } : { nombre: p.nombre, x: Math.round(Math.sin((2 * Math.PI * i) / n) * 100) / 100, y: Math.round(Math.cos((2 * Math.PI * i) / n) * 100) / 100 }));
          await buscar('escenario').ejecutar({ posiciones, elementos: [] });
        }
        return r;
      },
    };
  };
  /** El turno lo cierra el motor (ya no hay fin_de_turno, Ivan 18-12-2026). */
  const fin = () => cerrarTurno(estado.mision!.estado.combate as Combate);
  return { h, registro, partida, estado, fin, ctx };
}

describe('herramientas del narrador', () => {
  it('tirar_dado: entre 1 y las caras', async () => {
    const { h } = preparar();
    for (let i = 0; i < 50; i++) {
      const r = (await h('tirar_dado').ejecutar({ caras: 20, motivo: 'prueba' })) as { resultado: number };
      expect(r.resultado).toBeGreaterThanOrEqual(1);
      expect(r.resultado).toBeLessThanOrEqual(20);
    }
  });

  it('misión de academia completa (normas 4.1): Genin, 450 Ryos, 50 EXP, nivel 2 y equipo', async () => {
    const { h, registro, partida, estado } = preparar();
    Object.assign(partida.ficha!, { vidaActual: 40, chakraActual: 10 });
    await expect(h('empezar_mision').ejecutar({ tipo: 'NORMAL', rango: 'D' })).rejects.toThrow(/academia/);
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await expect(h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' })).rejects.toThrow(/una a la vez/);
    await expect(h('cambiar_rango_mision').ejecutar({ rango: 'C', motivo: 'x' })).rejects.toThrow(/siempre de rango E/);
    // Primero, la lección y el examen (Ivan, 26-12-2026; el recorrido entero, en leccion.test.ts).
    await expect(h('terminar_mision').ejecutar({ resultado: 'exito', resumen: 'Hinoka llegó tarde, superó el circuito y el examen de kunai, se enfrentó a su rival Ren y se graduó como Genin ante el profesor.', notasSecretas: '' })).rejects.toThrow(/empezar_examen/);
    estado.mision!.estado.academia = { fase: 'examen' };
    // Sin resumen no se cierra (diario obligatorio).
    await expect(h('terminar_mision').ejecutar({ resultado: 'exito', resumen: 'Se graduó.', notasSecretas: '' })).rejects.toThrow(/Falta el resumen/);
    await expect(h('terminar_mision').ejecutar({ resultado: 'fracaso', resumen: 'Hinoka llegó tarde, superó el circuito y el examen de kunai, se enfrentó a su rival Ren y se graduó como Genin ante el profesor.', notasSecretas: '' })).rejects.toThrow(/no se puede fracasar/);
    const r = (await h('terminar_mision').ejecutar({ resultado: 'exito', resumen: 'Hinoka llegó tarde, superó el circuito y el examen de kunai, se enfrentó a su rival Ren y se graduó como Genin ante el profesor.', notasSecretas: 'La carta sigue sin abrir.' })) as Record<string, unknown>;
    expect(r).toMatchObject({ rangoFinal: 'E', recompensa: { exp: 50, ryos: 450 }, nuevoRango: 'Genin', subeDeNivel: 2 });
    const fin = registro.misionesTerminadas[0]!;
    expect(fin.ficha).toMatchObject({ exp: 50, ryos: 1950, rango: 'GENIN', pendientes: { atributo: 15, cuerpo: 1, ramaGratis: 1 } });
    expect(fin.ficha.datos!.inventario).toEqual(['Bandana Ninja', 'Porta-Kunais', 'Porta-Utilidades Ninja']);
    // Normas 13.10: al terminar la misión se recuperan todos los PV y el Chakra.
    expect(fin.ficha).toMatchObject({ vidaActual: 195, chakraActual: 220 });
    // La de academia no cuenta para el aprendizaje (normas 11).
    expect(fin.contador).toBe(0);
    expect(registro.misionesTerminadas[0]).toMatchObject({ resumen: expect.stringContaining('se graduó'), notasSecretas: 'La carta sigue sin abrir.' });
    expect(estado.diario).toHaveLength(1);
    expect(partida.misionActiva).toBeNull();
    // Ya no se repite.
    await expect(h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' })).rejects.toThrow(/solo se hace una vez/);
  });

  it('misión normal fracasada: la mitad y cuenta para el aprendizaje (normas 4.2 y 11)', async () => {
    const { h, registro, partida } = preparar();
    (partida.ficha as { rango: string }).rango = 'GENIN';
    await h('empezar_mision').ejecutar({ tipo: 'NORMAL', rango: 'D' });
    await h('cambiar_rango_mision').ejecutar({ rango: 'C', motivo: 'aparecen ninjas renegados' });
    const r = (await h('terminar_mision').ejecutar({ resultado: 'fracaso', resumen: 'Hinoka llegó tarde, superó el circuito y el examen de kunai, se enfrentó a su rival Ren y se graduó como Genin ante el profesor.', notasSecretas: '' })) as Record<string, unknown>;
    expect(r).toMatchObject({ rangoFinal: 'C', recompensa: { exp: 45, ryos: 1000 } });
    expect(registro.misionesTerminadas[0]!.contador).toBe(1);
  });

  it('cambiar_vida_chakra: no pasa del máximo ni baja de 0, y avisa de inconsciencia', async () => {
    const { h } = preparar();
    expect(await h('cambiar_vida_chakra').ejecutar({ vida: 50, chakra: 0, motivo: 'curación' })).toMatchObject({ vida: '195 / 195' });
    const r = await h('cambiar_vida_chakra').ejecutar({ vida: -500, chakra: -30, motivo: 'golpe' });
    expect(r).toMatchObject({ vida: '0 / 195', chakra: '190 / 220' });
    expect(r).toHaveProperty('aviso');
  });

  it('usar_tecnica: técnicas de aldea por niveles (normas 10.2), con el tope y las variantes aprendidas', async () => {
    const { h } = preparar({ arboles: [], tecnicasAldea: [{ nombre: 'Rasengan', nivel: 2, variantes: ['Hien'] }] });
    // CCK 10 → [CCK/2] = 5; nivel 2 cuesta 35.
    expect(await h('usar_tecnica').ejecutar({ id: 'KONNIN', modo: 'activar', mejoras: [], extra: 0, motivo: 'x' })).toMatchObject({
      nivel: 2,
      coste: 35,
      chakra: '185 / 220',
    });
    expect((await h('usar_tecnica').ejecutar({ id: 'Rasengan', modo: 'activar', mejoras: [], extra: 0, motivo: 'x', nivel: 1, variante: 'Hien' })) as Record<string, unknown>).toMatchObject({ coste: 25 });
    await expect(h('usar_tecnica').ejecutar({ id: 'KONNIN', modo: 'activar', mejoras: [], extra: 0, motivo: 'x', nivel: 3 })).rejects.toThrow(/nivel 2/);
    await expect(h('usar_tecnica').ejecutar({ id: 'KONNIN', modo: 'activar', mejoras: [], extra: 0, motivo: 'x', nivel: 2, variante: 'Chakra No Hari' })).rejects.toThrow(/No ha aprendido/);
    await expect(h('usar_tecnica').ejecutar({ id: 'GENBUN', modo: 'activar', mejoras: [], extra: 0, motivo: 'x' })).rejects.toThrow(/no ha aprendido/);
    expect(await h('tecnica_npc').ejecutar({ npc: 'Ren', id: 'GENBUN', mejoras: [], nivel: 3, numeros: { FUE: 0, DES: 0, CCK: 50, INT: 0, salud: 9, velocidad: 9, tenketsu: 9, sigilo: 9 } })).toMatchObject({ coste: 15, nivel: 3 });
  });

  it('usar_tecnica: coste de los docs con la pasiva Yang (YANG101B)', async () => {
    const yang = { arboles: [{ arbol: 'Yang', documento: 'elemento-yang', ramas: [{ rama: 1, nivel: 3, mejoras: [{ indice: 1, nombre: '[MCCKx1] Curación' }] }] }] };
    const { h, registro } = preparar(yang);
    // Seijun No Shinzō: 15 de Chakra, 5 por turno; rama Yang a nivel 3 → −3.
    expect(await h('usar_tecnica').ejecutar({ id: 'yang001r', modo: 'activar', mejoras: [], extra: 0, motivo: 'curarse' })).toMatchObject({
      coste: 12,
      sinPasivas: 15,
      chakra: '208 / 220',
    });
    expect(await h('usar_tecnica').ejecutar({ id: 'YANG001R', modo: 'mantener', mejoras: [], extra: 0, motivo: 'sigue' })).toMatchObject({ coste: 2, chakra: '206 / 220' });
    expect(registro.ficha.at(-1)).toEqual({ chakraActual: 206 });
    // CCK 10 → M1: [MCCKx1] de Curación + mejora 1 ([MCCKx1], nivel 1, 15 de Chakra).
    expect(await h('usar_tecnica').ejecutar({ id: 'YANG001R', modo: 'activar', mejoras: [1], extra: 0, motivo: 'x' })).toMatchObject({
      nivel: 1,
      efectos: ['2 de Curación'],
      coste: 27,
    });
    expect(await h('tecnica_npc').ejecutar({ npc: 'Ren', id: 'YANG001R', mejoras: [0, 1], numeros: { FUE: 0, DES: 0, CCK: 50, INT: 0, salud: 9, velocidad: 9, tenketsu: 9, sigilo: 9 } })).toMatchObject({
      efectos: ['9 de Curación'],
      coste: 45,
    });
    // Mejoras: solo las compradas; suman coste, nivel y efecto.
    await expect(h('usar_tecnica').ejecutar({ id: 'YANG001R', modo: 'activar', mejoras: [0], extra: 0, motivo: 'x' })).rejects.toThrow(/no tiene comprada/);
    // Sin el árbol no se puede usar.
    const sin = preparar();
    await expect(sin.h('usar_tecnica').ejecutar({ id: 'YANG001R', modo: 'activar', mejoras: [], extra: 0, motivo: 'x' })).rejects.toThrow(/no tiene el árbol/);
    await expect(sin.h('usar_tecnica').ejecutar({ id: 'NADA001R', modo: 'activar', mejoras: [], extra: 0, motivo: 'x' })).rejects.toThrow(ErrorHerramienta);
    await expect(h('usar_tecnica').ejecutar({ id: 'YANG101B', modo: 'activar', mejoras: [], extra: 0, motivo: 'x' })).rejects.toThrow(/coste fijo/);
  });

  it('combate: cada uno con su ficha, defensas, cooldown y fin de turno (normas 13)', async () => {
    // PJ con Defensivo (Esquiva y Bloqueo) y Katon. CCK 10, DES 5 → M1.
    const datos = {
      arboles: [
        { arbol: 'Defensivo', documento: 'tecnicas-academia', ramas: [{ rama: 1, nivel: 1, mejoras: [{ indice: 0 }] }, { rama: 2, nivel: 0, mejoras: [] }] },
        { arbol: 'Katon', documento: 'elemento-katon', ramas: [{ rama: 1, nivel: 0, mejoras: [] }] },
      ],
    };
    const { h, partida, registro, fin, estado } = preparar(datos);
    await expect(h('empezar_combate').ejecutar({ rivales: [] })).rejects.toThrow(/misión/);
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    // Ren, NPC importante con su ficha guardada.
    await h('guardar_npc').ejecutar({
      nombre: 'Ren', papel: 'villano', rango: 'GENIN', descripcion: 'x', notas: '', conocido: true,
      combate: { FUE: 10, DES: 10, CCK: 50, INT: 60, salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 },
    });
    const ini = (await h('empezar_combate').ejecutar({
      rivales: [{ nombre: 'Ren', miembros: 1, FUE: 0, DES: 0, CCK: 0, INT: 0, salud: 1, velocidad: 1, tenketsu: 1, sigilo: 1 }],
    })) as { estado: string };
    // Ren lucha con su ficha guardada (Vida 6.3 con sus números), no con la del PJ ni con los pasados.
    expect(ini.estado).toContain(`Ren: 400/400 PV`);
    expect(ini.estado).toContain('Hinoka (PJ): 195/195 PV');

    iniciativas(estado, { Ren: 1, Hinoka: 30 });
    // Ren lanza una técnica Katon con su CCK (M3).
    const katon = (await h('tecnica_npc').ejecutar({ npc: 'Ren', id: 'KATO001R', mejoras: [] })) as { efectos: string[] };
    expect(katon.efectos.length).toBeGreaterThan(0);
    // El PJ se defiende con la Esquiva (DEFE001R) que acaba de activar.
    await h('usar_tecnica').ejecutar({ id: 'DEFE001R', modo: 'activar', mejoras: [], extra: 0, motivo: 'esquivar' });
    const r = (await h('resolver_ataque').ejecutar({ atacante: 'Ren', objetivo: 'Hinoka', defensa: 'esquiva' })) as { daño: number };
    expect(r.daño).toBe(0);
    // Cooldown de 1 turno (normas 13.1).
    await expect(h('usar_tecnica').ejecutar({ id: 'DEFE001R', modo: 'activar', mejoras: [], extra: 0, motivo: 'otra' })).rejects.toThrow(/cooldown/);
    expect(registro.ficha.at(-1)).toEqual({ vidaActual: 195, chakraActual: 200 });
    expect(fin().turno).toBe(1);
    expect((estado.mision!.estado.combate as Combate).turno).toBe(2);
    expect(partida.ficha!.chakraActual).toBe(200);
    await h('terminar_combate').ejecutar({ motivo: 'huye' });
    await expect(h('resolver_ataque').ejecutar({ atacante: 'Ren', objetivo: 'Hinoka', defensa: 'ninguna' })).rejects.toThrow(/No hay ningún combate/);
  });

  it('el Ninken de cada Inuzuka entra en el combate con su dueño (Ivan, 24-12-2026)', async () => {
    const { h, estado, partida } = preparar({ ninken: [{ nombre: 'Kuro', aspecto: 'negro' }] });
    Object.assign(partida.ficha!, { clan: 'Inuzuka' });
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    const datos = { miembros: 1, FUE: 10, DES: 10, CCK: 50, INT: 60, salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
    const r = (await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Tsume Inuzuka', ...datos }, { nombre: 'Ren', ...datos }] })) as { ninken: string };
    expect(r.ninken).toContain('Kuro (de Hinoka), Ninken de Tsume Inuzuka (de Tsume Inuzuka)');
    const c = estado.mision!.estado.combate as Combate;
    expect(c.participantes.map((p) => [p.nombre, p.invocador])).toEqual([['Hinoka', undefined], ['Tsume Inuzuka', undefined], ['Ren', undefined], ['Kuro', 'Hinoka'], ['Ninken de Tsume Inuzuka', 'Tsume Inuzuka']]);
    expect(c.participantes[3]!.vidaMax).toBe(39);
  });

  it('turnos por el motor: el NPC espera la reacción del PJ y el turno se cierra solo (Ivan, 18-12-2026)', async () => {
    const datos = {
      arboles: [{ arbol: 'Defensivo', documento: 'tecnicas-academia', ramas: [{ rama: 1, nivel: 1, mejoras: [{ indice: 0 }] }, { rama: 2, nivel: 0, mejoras: [] }] }],
    };
    const r: RespuestaEnCurso = { id: 'r1', cerrar: false, cerrado: false };
    const { h, estado, ctx } = preparar(datos, r);
    const combate = () => estado.mision!.estado.combate as Combate | undefined;
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    const ini = (await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ren', miembros: 1, FUE: 10, DES: 10, CCK: 50, INT: 60, salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 }] })) as { empieza: string };
    // Si empieza el PJ, la respuesta se corta con «Empiezas tú».
    expect(Boolean(r.corte)).toBe(ini.empieza === 'Hinoka');
    if (r.corte) expect(r.corte).toMatch(/Empiezas tú/);
    iniciativas(estado, { Ren: 1, Hinoka: 30 });
    // Ren declara: no se resuelve contra el PJ en la misma respuesta.
    await h('tecnica_npc').ejecutar({ npc: 'Ren', id: 'KATO001R', mejoras: [] });
    await expect(h('resolver_ataque').ejecutar({ atacante: 'Ren', objetivo: 'Hinoka', defensa: 'ninguna' })).rejects.toThrow(/todavía no ha reaccionado/);
    expect(await cerrarAlTerminar(ctx)).toBeNull(); // en la respuesta que empieza el combate no se cierra
    expect(combate()!.turno).toBe(1);

    // Siguiente respuesta: el jugador esquiva.
    Object.assign(r, { id: 'r2', cerrar: true, cerrado: false });
    await h('usar_tecnica').ejecutar({ id: 'DEFE001R', modo: 'activar', mejoras: [], extra: 0, motivo: 'esquivar' });
    await expect(h('tecnica_npc').ejecutar({ npc: 'Ren', id: 'TAIJ001R', mejoras: [] })).rejects.toThrow(/falta resolver .*KATO001R/);
    expect(await h('resolver_ataque').ejecutar({ atacante: 'Ren', objetivo: 'Hinoka', defensa: 'esquiva' })).toMatchObject({ daño: 0 });
    const nueva = (await h('tecnica_npc').ejecutar({ npc: 'Ren', id: 'TAIJ001R', mejoras: [] })) as { turnoCerrado?: { turno: number } };
    expect(nueva.turnoCerrado?.turno).toBe(1);
    expect(combate()!.turno).toBe(2);
    expect(combate()!.participantes.find((p) => p.nombre === 'Ren')!.acciones).toBe(1);

    // Otra respuesta sin resolver el Golpe Rápido: el motor lo pide antes de terminar.
    Object.assign(r, { id: 'r3', cerrar: true, cerrado: false });
    expect(await cerrarAlTerminar(ctx)).toMatch(/TAIJ001R/);
    // Ren cae: al cerrar, el combate termina solo.
    combate()!.participantes.find((p) => p.nombre === 'Ren')!.vida = 0;
    await h('resolver_ataque').ejecutar({ atacante: 'Ren', objetivo: 'Hinoka', defensa: 'fuera_de_alcance' });
    expect(await cerrarAlTerminar(ctx)).toBeNull();
    expect(combate()).toBeUndefined();
  });

  it('Tenrou Tensei con el combate acabado levanta al PJ y mata a quien la usa', async () => {
    const { h, estado, ctx } = preparar();
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    const numeros = { FUE: 10, DES: 10, CCK: 80, INT: 10, salud: 20, velocidad: 10, tenketsu: 40, sigilo: 10 };
    const usar = () => h('tecnica_npc').ejecutar({ npc: 'Kusa', id: 'TENR102E', mejoras: [], variante: 'Tensei', aliados: ['Hinoka'], numeros });
    await expect(usar()).rejects.toThrow(/no está caído/);
    ctx.partida.ficha!.vidaActual = 0;
    const r = (await usar()) as { especialidades: string[] };
    expect(r.especialidades[0]).toMatch(/Kusa da su vida por Hinoka: Hinoka vuelve con 97 \/ 195 PV/);
    expect(ctx.partida.ficha!.vidaActual).toBe(97);
    expect(ctx.partida.ficha!.chakraActual).toBeGreaterThan(0);
    expect(estado.mision!.estado.heridasNPC).toMatchObject({ kusa: { vida: 0, chakra: 0 } });
    await expect(usar()).rejects.toThrow(/Kusa está caído/);
  });

  it('seres creados y control mental por las herramientas (22-12-2026)', async () => {
    const { h, estado, fin } = preparar();
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    const n = { miembros: 1, FUE: 10, DES: 10, CCK: 80, INT: 90, salud: 60, velocidad: 10, tenketsu: 90, sigilo: 10 };
    await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Hebi', ...n }, { nombre: 'Aliada', ...n, aliado: true }] });
    await h('escenario').ejecutar({ posiciones: [{ nombre: 'Hinoka', x: 0, y: 0 }, { nombre: 'Hebi', x: 0, y: 2 }, { nombre: 'Aliada', x: 9, y: 0 }] });
    type P = { nombre: string; chakra: number; vida: number; acciones: number; ultima: { id: string } | null; efectos: { nombre: string }[]; pos: { x: number; y: number } };
    const p = (x: string) => (estado.mision!.estado.combate as { participantes: P[] }).participantes.find((y) => y.nombre === x)!;
    const antes = p('Hebi').chakra;
    await h('tecnica_npc').ejecutar({ npc: 'Hebi', id: 'NAGA202E', mejoras: [], cantidad: 2 });
    expect(antes - p('Hebi').chakra).toBe(120);
    expect(p('Aokuchinawa 2').vida).toBe(80);
    await expect(h('tecnica_npc').ejecutar({ npc: 'Hebi', id: 'NAGA202E', mejoras: [] })).rejects.toThrow(/ya tiene 2|cooldown|turno/i);
    p('Aokuchinawa').pos = { x: 1, y: 1 };
    const a = (await h('invocacion').ejecutar({ accion: 'atacar', nombre: 'Aokuchinawa' })) as { resumen: string };
    expect(a.resumen).toMatch(/120 de Daño/);
    const vida = p('Hinoka').vida;
    await h('resolver_ataque').ejecutar({ atacante: 'Aokuchinawa', objetivo: 'Hinoka', defensa: 'ninguna' });
    expect(vida - p('Hinoka').vida).toBe(120);
    await h('tecnica_npc').ejecutar({ npc: 'Hebi', id: 'NAGA103E', mejoras: [] });
    await expect(h('resolver_ataque').ejecutar({ atacante: 'Hebi', objetivo: 'Hinoka', defensa: 'ninguna' })).rejects.toThrow(/resistir_control/);
    const r = (await h('resistir_control').ejecutar({ atacante: 'Hebi', objetivo: 'Hinoka', tipo: 'control_mental' })) as { efecto?: string };
    expect(r.efecto).toMatch(/Hebi controla a Hinoka/);
    fin();
    await expect(h('tecnica_npc').ejecutar({ npc: 'Aliada', id: 'KUJA303E', mejoras: [] })).rejects.toThrow(/cuánto Chakra/);
    const c0 = p('Aliada').chakra;
    await h('tecnica_npc').ejecutar({ npc: 'Aliada', id: 'KUJA303E', mejoras: [], cantidad: 100 });
    expect(c0 - p('Aliada').chakra).toBe(100);
  });

  it('rasgo «Arrojadiza»: las barreras contra armas paran los proyectiles y sus efectos, solo en esa forma', async () => {
    const { h, estado, fin } = preparar();
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    const n = { miembros: 1, FUE: 10, DES: 10, CCK: 50, INT: 60, salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
    await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ino', ...n }, { nombre: 'Maki', ...n, aliado: true }] });
    // Fuera de la línea de Hinoka: un proyectil va contra todo el que pilla.
    await h('escenario').ejecutar({ posiciones: [{ nombre: 'Hinoka', x: 0, y: 0 }, { nombre: 'Ino', x: 0, y: 8 }, { nombre: 'Maki', x: 5, y: 0 }] });
    const ultima = () => (estado.mision!.estado.combate as { participantes: { nombre: string; ultima: { proyectil?: boolean } }[] }).participantes.find((p) => p.nombre === 'Ino')!.ultima;
    await h('tecnica_npc').ejecutar({ npc: 'Maki', id: 'MAKI101E', mejoras: [] });
    await h('tecnica_npc').ejecutar({ npc: 'Ino', id: 'KAMI001R', mejoras: [], variante: 'Hachi Senbon' });
    expect(ultima().proyectil).toBe(true);
    const r = (await h('resolver_ataque').ejecutar({ atacante: 'Ino', objetivo: 'Maki', defensa: 'ninguna' })) as { efectos?: string[] };
    expect(r.efectos ?? []).toEqual([]);
    fin();
    fin();
    await h('tecnica_npc').ejecutar({ npc: 'Ino', id: 'KAMI001R', mejoras: [], variante: 'Hachi No Shippu' });
    expect(ultima().proyectil).toBeUndefined();
  });

  it('el punto que tocó el jugador en las ventanas lo pone el motor al lanzar (Ivan, 22-12-2026)', async () => {
    const { h, estado } = preparar({ arboles: [{ arbol: 'Katon', documento: 'elemento-katon', ramas: [{ rama: 1, nivel: 1, mejoras: [] }] }] });
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ino', miembros: 1, FUE: 10, DES: 10, CCK: 50, INT: 60, salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 }] });
    await h('escenario').ejecutar({ posiciones: [{ nombre: 'Hinoka', x: 0, y: 0 }, { nombre: 'Ino', x: 0, y: 6 }] });
    const c = () => estado.mision!.estado.combate as Combate;
    c().planPJ = { reacciones: [], acciones: [{ id: 'KATO001R', nombre: 'Katon', apunta: true, hacia: { x: 4, y: 6 } }] };
    const r = (await h('usar_tecnica').ejecutar({ id: 'KATO001R', modo: 'activar', mejoras: [], extra: 0, motivo: 'x', centro: 'Ino' })) as { area?: string };
    expect(r.area).toContain('(4, 6)');
    const t = c().pendientes!.at(-1)!.tecnica;
    expect(t.tiro?.hacia ?? t.centro).toMatchObject({ x: 4, y: 6 });
  });

  it('contra alguien con clones, el motor dice a cuál va y mueve al NPC hacia ese (Ivan, 24-12-2026)', async () => {
    const { h, estado } = preparar();
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ino', miembros: 1, FUE: 10, DES: 10, CCK: 50, INT: 60, salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 }] });
    await h('escenario').ejecutar({ posiciones: [{ nombre: 'Hinoka', x: 0, y: 0 }, { nombre: 'Ino', x: 0, y: 6 }] });
    const c = estado.mision!.estado.combate as Combate;
    const [yo, ino] = [c.participantes.find((p) => p.esPJ)!, c.participantes.find((p) => p.nombre === 'Ino')!];
    registrarTecnica(yo, { id: 'KONDOT', nombre: 'Doton: Kage Bunshin', naturaleza: 'Ninjutsu', nivel: 1, efectos: [] }, { combate: c });
    const clon = clonesDe(c, yo)[0]!;
    clon.pos = { x: 6, y: 3 };
    ino.despiste = { Hinoka: { turno: c.turno, clones: [], ilusiones: 0, nota: 'Ino no distingue.' } };
    const azar = vi.spyOn(Math, 'random').mockReturnValue(0.9);
    const r = (await h('tecnica_npc').ejecutar({ npc: 'Ino', id: 'TAIJ001R', mejoras: [], centro: 'Hinoka', mover: { hacia: 'Hinoka', segundos: 1 } })) as Record<string, string>;
    azar.mockRestore();
    expect(r.va_contra).toContain(`va contra ${clon.nombre}`);
    expect(r.area).toBeUndefined();
    expect(c.movimientos).toMatchObject([{ quien: 'Ino', hacia: clon.nombre, segundo: 1 }]);
    await expect(h('resolver_ataque').ejecutar({ atacante: 'Ino', objetivo: 'Hinoka', defensa: 'ninguna' })).rejects.toThrow(clon.nombre);
  });

  it('clones sacados antes del combate: pasan por el original, y entran con «clones» (Ivan, 24-12-2026)', async () => {
    const { h, estado } = preparar();
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    const numeros = { FUE: 20, DES: 20, CCK: 60, INT: 20, salud: 20, velocidad: 20, tenketsu: 20, sigilo: 20 };
    const r = (await h('tecnica_npc').ejecutar({ npc: 'Ren', id: 'KONDOT', mejoras: [], nivel: 3, numeros })) as { clones: string };
    expect(r.clones).toContain('lo toma por Ren');
    const rivales = [{ nombre: 'Ren', miembros: 1, ...numeros }];
    await expect(h('empezar_combate').ejecutar({ rivales, clones: ['Hinoka'] })).rejects.toThrow(/no ha sacado clones/);
    expect(await h('empezar_combate').ejecutar({ rivales, clones: ['Ren'] })).toMatchObject({ clones: expect.stringContaining('Ren 2, Ren 3, Ren 4') });
    expect((estado.mision!.estado.combate as Combate).participantes).toHaveLength(5);
    expect(estado.mision!.estado.clonesFuera).toBeUndefined();
  });

  it('lugar de la biblioteca en escenario y moverse a la vez que la técnica (Ivan, 20-12-2026)', async () => {
    const { h, estado } = preparar();
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ino', miembros: 1, FUE: 10, DES: 10, CCK: 50, INT: 60, salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 }] });
    const c = () => estado.mision!.estado.combate as Combate;
    await expect(h('escenario').ejecutar({ lugar: 'Mercado de Cocos' })).rejects.toThrow(/Lugares: En cualquier aldea/);
    const r = (await h('escenario').ejecutar({ lugar: 'Konoha: Bosque de la Muerte', posiciones: [{ nombre: 'Ino', x: 0, y: 6 }] })) as { escenario: string[] };
    expect(r.escenario.join('\n')).toContain('Árbol gigante 1');
    expect(c().mapa!.lugar).toBe('Bosque de la Muerte');
    const t = (await h('tecnica_npc').ejecutar({ npc: 'Ino', id: 'KATO001R', mejoras: [], mover: { alejarse_de: 'Hinoka', segundos: 1 } })) as { movimiento: string };
    // Lo declara, y va cuando le toca (Ivan, 25-12-2026).
    expect(t.movimiento).toMatch(/Ino se moverá/);
    avanzar(c(), { fin: true, cierre: true });
    expect(c().participantes.find((p) => p.nombre === 'Ino')!.pos!.y).toBeGreaterThan(6);
  });

  it('efectos a elegir: «variante» decide la estadística, también en las mejoras (patrón 6)', async () => {
    const { h, estado, fin } = preparar();
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ino', miembros: 1, FUE: 10, DES: 10, CCK: 50, INT: 60, salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 }] });
    // Nikutaishihai (Yamanaka) con su mejora [MINTx1] (la 3).
    await expect(h('tecnica_npc').ejecutar({ npc: 'Ino', id: 'YAMA001R', mejoras: [3] })).rejects.toThrow(/variantes: Fuerza, Destreza/);
    const y = (await h('tecnica_npc').ejecutar({ npc: 'Ino', id: 'YAMA001R', mejoras: [3], variante: 'Destreza' })) as { efectos: string[] };
    expect(y.efectos).toHaveLength(1);
    expect(y.efectos[0]).toMatch(/de Reducción de Destreza$/);
    // Sutoraiki (Tajuken): repartidos no reduce nada; a la pierna, Velocidad; al brazo, Destreza.
    fin();
    await h('tecnica_npc').ejecutar({ npc: 'Ino', id: 'TAJU102E', mejoras: [], variante: 'Pierna' });
    const r = (await h('resolver_ataque').ejecutar({ atacante: 'Ino', objetivo: 'Hinoka', defensa: 'ninguna' })) as { daño: number; efectos: unknown };
    expect(r.daño).toBe(25);
    expect(JSON.stringify(r.efectos)).toContain('Reducción de Velocidad');
    expect(JSON.stringify(r.efectos)).not.toContain('Destreza');
    // Henjinshiki y Ressōshiki (Yang): Sangrado o Lesión, con los textos de los docs.
    fin();
    await expect(h('tecnica_npc').ejecutar({ npc: 'Ino', id: 'YANG202E', mejoras: [] })).rejects.toThrow(/variantes: Sangrado, Lesión/);
    const m = await h('tecnica_npc').ejecutar({ npc: 'Ino', id: 'YANG201E', mejoras: [], variante: 'Lesión' });
    expect(JSON.stringify(m)).toContain('manta con 25 de Resistencia');
    const s = await h('tecnica_npc').ejecutar({ npc: 'Ino', id: 'YANG202E', mejoras: [], variante: 'Sangrado' });
    expect(JSON.stringify(s)).toContain('a cuerpo a cuerpo para Ino, hasta el final del combate');
    // Mōmoku (Ryotenbin): la Reducción de Visión dura 1 turno.
    await h('tecnica_npc').ejecutar({ npc: 'Ino', id: 'RYOT101B', mejoras: [] });
    const v = (await h('resolver_ataque').ejecutar({ atacante: 'Ino', objetivo: 'Hinoka', defensa: 'ninguna' })) as { efectos: string[] };
    expect(v.efectos).toEqual(['Reducción de Visión 1']);
    // A Hinoka le cuesta más descubrir a Ino; su propio Sigilo no cambia cuando se oculta ella.
    const cuerpos = (estado.mision!.estado.combate as { participantes: { nombre: string; cuerpoActual: { sigilo: number } }[] }).participantes;
    const suyo = cuerpos.find((p) => p.nombre === 'Hinoka')!.cuerpoActual.sigilo;
    const busca = (await h('tirada_sigilo').ejecutar({ personaje: 'Ino', buscador: 'Hinoka', reduccion: 0 })) as { buscador: string };
    expect(busca.buscador).toContain(`Sigilo ${suyo - 1} (${suyo} − 1 por Reducción de Visión)`);
    const oculta = (await h('tirada_sigilo').ejecutar({ personaje: 'Hinoka', buscador: 'Ino', reduccion: 0 })) as { oculto: string };
    expect(oculta.oculto).toMatch(new RegExp(`Sigilo ${suyo} (\\+ 5 .*)?=`)); // con un 20, el +5 del crítico
  });

  it('invocaciones: la normal con la tabla de su familia, el jefe con su ficha (tecnicas-invocaciones.md)', async () => {
    const datos = {
      arboles: [
        { arbol: 'Gama', documento: 'tecnicas-invocaciones', ramas: [{ rama: 1, nivel: 2, mejoras: [{ indice: 0 }, { indice: 2 }] }], especialidades: ['Kuchiyose: Fukasaku'] },
      ],
    };
    const { h, fin } = preparar(datos);
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ren', miembros: 1, FUE: 10, DES: 10, CCK: 50, INT: 60, salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 }] });
    // Sin «Invocación grande» no hay sapo grande; sin «Sapo resistente», no hay esa mejora.
    await expect(h('invocacion').ejecutar({ accion: 'invocar', tamano: 'grande', mejoras: [] })).rejects.toThrow(/Invocación grande/);
    await expect(h('invocacion').ejecutar({ accion: 'invocar', tamano: 'mediano', mejoras: [4] })).rejects.toThrow(/no tiene comprada/);
    const r = (await h('invocacion').ejecutar({ accion: 'invocar', tamano: 'mediano', mejoras: [0], nombre: 'Gamakichi' })) as { resumen: string; golpe: string };
    // 40 % + 5 % de los 195 PV de Hinoka + [MCCKx1] del jutsu base (CCK 10 → M1); 30 + 5 de Chakra.
    expect(r.resumen).toContain(`${Math.floor((195 * 45) / 100) + 1} PV`);
    expect(r.resumen).toContain('Cuesta 35 de Chakra y 10 por turno');
    expect(r.golpe).toMatch(/de Lesión/);
    await h('invocacion').ejecutar({ accion: 'atacar', nombre: 'Gamakichi' });
    const a = (await h('resolver_ataque').ejecutar({ atacante: 'Gamakichi', objetivo: 'Ren', defensa: 'ninguna' })) as { receptor: string };
    expect(a.receptor).toBe('Ren');
    // Sus técnicas: las de su árbol, que tenga el PJ, con el Chakra del PJ; no las de otros árboles.
    await expect(h('tecnica_npc').ejecutar({ npc: 'Gamakichi', id: 'KATO001R', mejoras: [] })).rejects.toThrow(/árbol de invocación/);
    const t = (await h('tecnica_npc').ejecutar({ npc: 'Gamakichi', id: 'INGA001R', mejoras: [] })) as { chakra: string };
    expect(t.chakra).toContain('(de Hinoka)');
    fin();
    // Sin decir nada, usa y paga las que tiene compradas (Vida pequeña, +5 %).
    const solo = (await h('invocacion').ejecutar({ accion: 'invocar', tamano: 'pequeño', nombre: 'Gamatatsu' })) as { resumen: string };
    expect(solo.resumen).toContain(`${Math.floor((195 * 25) / 100) + 1} PV`);
    expect(solo.resumen).toContain('Cuesta 20 de Chakra');
    await h('invocacion').ejecutar({ accion: 'desinvocar', nombre: 'Gamatatsu' });
    // El jefe, con su ficha y sus árboles (Suiton y Fuuton).
    const f = (await h('invocacion').ejecutar({ accion: 'invocar', jefe: 'Fukasaku' })) as { resumen: string; arboles: string[]; tecnicas: string[] };
    expect(f.tecnicas).toContain('Senpō: Goemon (SPGA303E)');
    expect(f.tecnicas.some((x) => /SPLO|KATO/.test(x))).toBe(false);
    expect(f.resumen).toContain('661 PV');
    expect(f.arboles).toEqual(['Suiton', 'Fuuton']);
    await expect(h('tecnica_npc').ejecutar({ npc: 'Fukasaku', id: 'KATO001R', mejoras: [] })).rejects.toThrow(/su ficha/);
    await expect(h('tecnica_npc').ejecutar({ npc: 'Fukasaku', id: 'SPLO003R', mejoras: [] })).rejects.toThrow(/Senpō de Gama/);
    await expect(h('usar_tecnica').ejecutar({ id: 'INGA101E', mejoras: [], modo: 'activar', extra: 0, motivo: 'x' })).rejects.toThrow(/herramienta invocacion/);
    const s = (await h('tecnica_npc').ejecutar({ npc: 'Fukasaku', id: 'SUIT001R', mejoras: [] })) as { efectos: string[]; chakra: string };
    // Ivan (21-12-2026): el jefe gasta su propio Chakra.
    expect(s.chakra).not.toContain('(de Hinoka)');
    expect((await h('invocacion').ejecutar({ accion: 'desinvocar', nombre: 'Gamakichi' })) as { resumen: string }).toHaveProperty('resumen');
  });

  it('bonos de Daño: Kyodai Sensu suma a sus Fuuton; «aliados» solo con quien está en el combate (patrón 12)', async () => {
    const { h, fin } = preparar({
      arboles: [
        { arbol: 'Clan Tatsumaki', documento: 'clan-suna-tatsumaki', ramas: [] },
        { arbol: 'Fuuton', documento: 'elemento-fuuton', ramas: [{ rama: 1, nivel: 1, mejoras: [] }, { rama: 2, nivel: 1, mejoras: [] }] },
      ],
    });
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ren', miembros: 1, FUE: 10, DES: 10, CCK: 50, INT: 60, salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 }] });
    const f = (await h('usar_tecnica').ejecutar({ id: 'FUUT002R', modo: 'activar', mejoras: [], extra: 0, motivo: 'viento' })) as { especialidades?: string[] };
    expect(f.especialidades?.join()).toMatch(/Kyodai Sensu: \+\d+ de Daño \(fuuton\)/);
    fin();
    fin();
    await expect(h('usar_tecnica').ejecutar({ id: 'FUUT002R', modo: 'activar', mejoras: [], extra: 0, motivo: 'x', aliados: ['Nadie'] })).rejects.toThrow(/no está en el combate/);
  });

  it('contraataques: el jutsu base de los Origami hiere a quien le golpea cuerpo a cuerpo (patrón 13)', async () => {
    const { h } = preparar({ arboles: [{ arbol: 'Clan Origami', documento: 'clan-iwa-origami', ramas: [] }] });
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ren', miembros: 1, FUE: 10, DES: 10, CCK: 50, INT: 60, salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 }] });
    await h('tecnica_npc').ejecutar({ npc: 'Ren', id: 'TAIJ001R', mejoras: [] });
    const r = (await h('resolver_ataque').ejecutar({ atacante: 'Ren', objetivo: 'Hinoka', defensa: 'ninguna' })) as { contraataque?: string };
    // CCK 10 → MCCK 1.
    expect(r.contraataque).toMatch(/Kami Shuriken No Jutsu: 1 de Daño a Ren/);
  });

  it('chocar gasta la acción de la técnica que se lanza (Ivan, 22-12-2026)', async () => {
    const { h, estado } = preparar({ arboles: [{ arbol: 'Taijutsu', documento: 'tecnicas-academia', ramas: [] }] });
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ren', miembros: 1, FUE: 10, DES: 10, CCK: 50, INT: 60, salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 }] });
    await h('usar_tecnica').ejecutar({ id: 'TAIJ001R', modo: 'activar', mejoras: [], extra: 0, motivo: 'choca', reaccion: true });
    const pj = (estado.mision!.estado.combate as { participantes: { esPJ?: boolean; acciones?: number; defendidos?: number }[] }).participantes.find((p) => p.esPJ)!;
    expect(pj.acciones).toBe(1);
    expect(pj.defendidos ?? 0).toBe(0);
  });

  it('medidores de clan: Hidratación invertida en Mizudeppō y Gordura en un jutsu Akimichi (Ivan, 16-12-2026)', async () => {
    const { h } = preparar({
      arboles: [
        { arbol: 'Clan Hōzuki', documento: 'clan-kiri-hozuki', ramas: [{ rama: 3, nivel: 1, mejoras: [] }] },
        { arbol: 'Clan Akimichi', documento: 'clan-konoha-akimichi', ramas: [{ rama: 1, nivel: 1, mejoras: [] }] },
      ],
    });
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ren', miembros: 1, FUE: 10, DES: 10, CCK: 50, INT: 60, salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 }] });
    // Tenketsu 10 → 10 de Hidratación; CCK 10 → MCCK 1, Gordura 21.
    const m = (await h('usar_tecnica').ejecutar({ id: 'HOZU003R', modo: 'activar', mejoras: [], extra: 0, motivo: 'pistola', cantidad: 4 })) as { efectos: string[]; cantidad: string };
    expect(m.efectos).toContain('4 de Daño');
    expect(m.cantidad).toContain('le quedan 6');
    await expect(h('usar_tecnica').ejecutar({ id: 'AKIM001R', modo: 'activar', mejoras: [], extra: 0, motivo: 'brazo', cantidad: 30 })).rejects.toThrow(/como mucho|solo tiene/);
    const a = (await h('usar_tecnica').ejecutar({ id: 'AKIM001R', modo: 'activar', mejoras: [], extra: 0, motivo: 'brazo', cantidad: 1 })) as { cantidad: string };
    expect(a.cantidad).toContain('le quedan 20');
  });

  it('unidades: enjambres de los Kamizuru multiplican daño y coste, hasta 4 (Ivan, 14-12-2026)', async () => {
    const { h } = preparar({ arboles: [{ arbol: 'Clan Kamizuru', documento: 'clan-iwa-kamizuru', ramas: [{ rama: 1, nivel: 3, mejoras: [] }, { rama: 2, nivel: 1, mejoras: [] }] }] });
    const uno = (await h('usar_tecnica').ejecutar({ id: 'KAMI101B', modo: 'activar', mejoras: [], extra: 0, motivo: 'abejas' })) as { coste: number; efectos: string[] };
    expect(uno.coste).toBe(10);
    const tres = (await h('usar_tecnica').ejecutar({ id: 'KAMI101B', modo: 'activar', mejoras: [], extra: 0, motivo: 'abejas', cantidad: 3 })) as { coste: number; efectos: string[] };
    expect(tres.coste).toBe(30);
    expect(tres.efectos[0]).toBe(uno.efectos[0]!.replace(/^(\d+)/, (n) => String(Number(n) * 3)));
    await expect(h('usar_tecnica').ejecutar({ id: 'KAMI101B', modo: 'activar', mejoras: [], extra: 0, motivo: 'abejas', cantidad: 5 })).rejects.toThrow(/Como mucho 4/);
    await expect(h('usar_tecnica').ejecutar({ id: 'KAMI101B', modo: 'activar', mejoras: [], extra: 0, motivo: 'x', cantidad: 0 })).rejects.toThrow(/1 o más/);
  });

  it('armas con los textos de verdad: Uso de cada una y resistencias de Tajuken y Konjiki (Ivan, 17-12-2026)', async () => {
    const { catalogoTienda } = await import('../tienda.js');
    const armas = (await catalogoTienda(rutaDocs)).filter((o) => o.categoria !== 'herramientas');
    expect(armas.filter((o) => !o.uso).map((o) => o.nombre)).toEqual([]);
    const rival = { nombre: 'Bandido', miembros: 1, rasgos: [], FUE: 50, DES: 50, CCK: 50, INT: 10, salud: 30, velocidad: 10, tenketsu: 10, sigilo: 10 };
    const recibe = async (arbol: string, documento: string, objeto: string) => {
      const { h, estado } = preparar({ arboles: [{ arbol, documento, ramas: [{ rama: 1, nivel: 0, mejoras: [] }] }] });
      await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
      await h('empezar_combate').ejecutar({ rivales: [rival] });
      const yo = (estado.mision!.estado.combate as { participantes: { nombre: string; vida: number; resistencias?: { bukijutsu?: number; cortes?: number } }[] }).participantes[0]!;
      await expect(h('tecnica_npc').ejecutar({ npc: 'Bandido', id: 'BUKI001R', mejoras: [], objetos: ['Shuriken'] })).rejects.toThrow(/no se puede empuñar/);
      const antes = yo.vida;
      await h('tecnica_npc').ejecutar({ npc: 'Bandido', id: 'BUKI002R', mejoras: [], objetos: [objeto] });
      await h('resolver_ataque').ejecutar({ atacante: 'Bandido', objetivo: yo.nombre, defensa: 'ninguna' });
      return { quita: antes - yo.vida, r: yo.resistencias };
    };
    const nadie = await recibe('Clan Nara', 'clan-konoha-nara', 'Kunai');
    expect(nadie.r).toBeUndefined();
    const tajuken = await recibe('Clan Tajuken', 'clan-kumo-tajuken', 'Kunai');
    expect(tajuken.r!.bukijutsu).toBeGreaterThan(0);
    expect(tajuken.quita).toBe(nadie.quita - tajuken.r!.bukijutsu!);
    const konjiki = await recibe('Clan Konjiki', 'clan-iwa-konjiki', 'Kunai');
    expect(konjiki.quita).toBe(nadie.quita - konjiki.r!.cortes!);
    // El senbon no hace Sangrado, pero se clava; el boomerang, ni una cosa ni la otra.
    const contra = async (objeto: string) => (await recibe('Clan Nara', 'clan-konoha-nara', objeto)).quita - (await recibe('Clan Konjiki', 'clan-iwa-konjiki', objeto)).quita;
    expect(await contra('Senbon')).toBe(konjiki.r!.cortes);
    expect(await contra('Boomerang de Madera')).toBe(0);
  });

  it('resistencias de clan también en los NPC: por apellido o por ID, no por nombrar al clan (Ivan, 17-12-2026)', async () => {
    const { h, estado } = preparar();
    const npc = (nombre: string, notas: string) => h('guardar_npc').ejecutar({ nombre, papel: 'otro', rango: 'GENIN', descripcion: 'x', notas, conocido: true });
    await npc('Goro', 'Renegado. Jutsu base KONJ101B.');
    await npc('Saya Tanaka', 'Odia al clan Tajuken.');
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    const n = { miembros: 1, rasgos: [], FUE: 50, DES: 50, CCK: 50, INT: 10, salud: 30, velocidad: 10, tenketsu: 10, sigilo: 10 };
    await h('empezar_combate').ejecutar({ rivales: ['Ren Tajuken', 'Goro', 'Saya Tanaka', 'Aki Pakura'].map((nombre) => ({ nombre, ...n })) });
    const r = (estado.mision!.estado.combate as { participantes: { nombre: string; resistencias?: Record<string, number> }[] }).participantes.slice(1).map((p) => p.resistencias);
    expect(r[0]!.bukijutsu).toBeGreaterThan(0);
    expect(r[1]!.cortes).toBeGreaterThan(0);
    expect(r[2]).toBeUndefined();
    expect(r[3]!.katon).toBeGreaterThan(0);
  });

  it('redes, haces y soles: cada uno es un golpe aparte, con su defensa (Ivan, 17-12-2026)', async () => {
    const { h, estado, partida, fin } = preparar({ arboles: [{ arbol: 'Clan Pakura', documento: 'clan-suna-pakura', ramas: [{ rama: 2, nivel: 3, mejoras: [] }], especialidades: ['Shakuton: Kajosatsu'] }] });
    partida.ficha!.exp = 1_000_000; // nivel máximo: la técnica es de nivel 4
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    const rival = { nombre: 'Bandido', miembros: 1, rasgos: [], FUE: 10, DES: 50, CCK: 10, INT: 50, salud: 30, velocidad: 10, tenketsu: 10, sigilo: 10 };
    await h('empezar_combate').ejecutar({ rivales: [rival] });
    iniciativas(estado, { Hinoka: 1, Bandido: 30 });
    type P = { nombre: string; vida: number; chakra: number; esquiva: { nivel: number; potencial: number } | null; cuerpoActual: { velocidad: number }; mantenidas: { id: string; porTurno: number }[]; cooldowns: Record<string, number> };
    const [yo, malo] = (estado.mision!.estado.combate as { participantes: P[] }).participantes as [P, P];
    const chakra = yo.chakra;
    const uso = (await h('usar_tecnica').ejecutar({ id: 'PAKU202E', modo: 'activar', mejoras: [], extra: 0, motivo: 'soles', cantidad: 3 })) as { coste: number; efectos: string[]; cantidad: string };
    expect(uso.coste).toBe(135);
    expect(yo.chakra).toBe(chakra - 135);
    expect(uso.cantidad).toContain('resolver_ataque 3 veces');
    expect(yo.mantenidas.find((m) => m.id === 'PAKU202E')!.porTurno).toBe(90); // 30 por Turno por Sol
    const uno = Number(/^\d+/.exec(uso.efectos[0]!)![0]);
    // Le dan los tres.
    const { vida } = malo;
    const velocidad = malo.cuerpoActual.velocidad;
    const golpe = (defensa: string, hacia?: string) => h('resolver_ataque').ejecutar({ atacante: yo.nombre, objetivo: 'Bandido', defensa, hacia });
    await golpe('ninguna');
    await golpe('ninguna');
    await golpe('ninguna');
    expect(malo.vida).toBe(vida - 3 * uno);
    expect(malo.cuerpoActual.velocidad).toBe(velocidad - 3); // −1 por cada sol que impacta
    await expect(golpe('ninguna')).rejects.toThrow(/ya no le llega ningún otro proyectil/);
    // Otro lanzamiento renueva la reducción, no la suma, aunque esquive el segundo sol. Un NPC dice hacia dónde esquiva (22-12-2026).
    fin();
    yo.chakra = 500;
    yo.mantenidas.length = 0;
    yo.cooldowns = {};
    await h('usar_tecnica').ejecutar({ id: 'PAKU202E', modo: 'activar', mejoras: [], extra: 0, motivo: 'soles', cantidad: 2 });
    malo.vida = 500;
    malo.esquiva = { nivel: 5, potencial: 6 };
    await golpe('ninguna');
    const trasUno = malo.vida;
    await expect(golpe('esquiva')).rejects.toThrow(/Di en «hacia»/);
    await expect(golpe('esquiva', 'allí')).rejects.toThrow(/no es un punto/);
    await golpe('esquiva', '3, -1');
    expect([malo.vida, malo.esquiva!.potencial]).toEqual([trasUno, 1]);
    expect(malo.cuerpoActual.velocidad).toBe(velocidad - 1);
    await expect(h('usar_tecnica').ejecutar({ id: 'PAKU202E', modo: 'activar', mejoras: [], extra: 0, motivo: 'soles', cantidad: 4 })).rejects.toThrow();
  });

  it('Kamizuru: empieza con 1 enjambre y cada nivel del árbol da 1 más, hasta 4 (Ivan, 17-12-2026)', async () => {
    const conNiveles = (...niveles: number[]) =>
      preparar({
        personaje: { sexo: 'Hombre' },
        basicos: { sexoGenero: 'Hombre' },
        arboles: [{ arbol: 'Clan Kamizuru', documento: 'clan-iwa-kamizuru', ramas: niveles.map((nivel, i) => ({ rama: i + 1, nivel, mejoras: [] })), especialidades: ['Hachikuton No Jutsu'] }],
      }).h;
    for (const [niveles, maximo] of [[[1], 1], [[2], 2], [[2, 1], 3], [[3, 1], 4], [[3, 3, 3], 4]] as [number[], number][]) {
      for (const id of ['KAMI101B', 'KAMI101E']) {
        const usar = (cantidad: number) => conNiveles(...niveles)('usar_tecnica').ejecutar({ id, modo: 'activar', mejoras: [], extra: 0, motivo: 'abejas', cantidad }) as Promise<{ coste: number }>;
        expect((await usar(maximo)).coste).toBe(maximo * (id === 'KAMI101B' ? 10 : 25));
        await expect(usar(maximo + 1)).rejects.toThrow(`Como mucho ${maximo} a la vez`);
      }
    }
  });

  it('abejas explosivas, esferas y series: cobra cada una y reparte el total (Ivan, 14-12-2026)', async () => {
    const especialidad = (arbol: string, documento: string, rama: number, nombre: string) => ({ arbol, documento, ramas: [{ rama, nivel: 1, mejoras: [] }], especialidades: [nombre] });
    const { h } = preparar({
      personaje: { sexo: 'Hombre' },
      arboles: [especialidad('Clan Kamizuru', 'clan-iwa-kamizuru', 1, 'Hachikuton No Jutsu'), especialidad('Clan Miroku', 'clan-kumo-miroku', 1, 'Kenage Kyuutai')],
    });
    const usar = async (id: string, mas: object) => (await h('usar_tecnica').ejecutar({ id, modo: 'activar', mejoras: [], extra: 0, motivo: 'x', ...mas })) as { coste: number; efectos: string[]; cantidad?: string };
    const numero = (r: { efectos: string[] }) => Number(/^\d+/.exec(r.efectos[0]!)![0]);
    const una = await usar('MIRO101E', {});
    expect(una.coste).toBe(15);
    const cuatro = await usar('MIRO101E', { cantidad: 4 });
    expect(cuatro.coste).toBe(60);
    expect(cuatro.efectos).toEqual(una.efectos); // el daño de la ficha es el total
    const dos = await usar('MIRO101E', { cantidad: 4, blancos: 2 });
    expect([dos.coste, numero(dos)]).toEqual([60, Math.floor(numero(una) / 2)]);
    await expect(usar('MIRO101E', { cantidad: 2, blancos: 3 })).rejects.toThrow(/no pueden ir a 3 blancos/);
    await expect(usar('MIRO101E', { cantidad: 9 })).rejects.toThrow(/Como mucho 8/);
  });

  it('después del combate: heridas, tratamientos, noches y NPC que repiten (normas 13.10)', async () => {
    const { h, partida, estado } = preparar();
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    const rival = { nombre: 'Bandido', miembros: 1, rasgos: [], FUE: 10, DES: 10, CCK: 10, INT: 10, salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
    await h('empezar_combate').ejecutar({ rivales: [rival] });
    type P = { vida: number; efectos: { nombre: string }[]; cuerpoActual: { velocidad: number; salud: number } };
    const enCombate = () => (estado.mision!.estado.combate as { participantes: P[] }).participantes;
    // Le dejan una Lesión crítica (−5 Velocidad) y un Sangrado básico; el Bandido queda a 30 PV.
    const yo = enCombate()[0]!;
    yo.efectos.push({ nombre: 'Lesión', valor: 30, nivel: 'crítico', turnos: null } as never, { nombre: 'Sangrado', valor: 2, nivel: 'básico', turnos: null } as never);
    yo.cuerpoActual.velocidad -= 5;
    yo.cuerpoActual.salud -= 1;
    enCombate()[1]!.vida = 30;
    await expect(h('cambiar_vida_chakra').ejecutar({ vida: 0, chakra: 0, tratamiento: 'vendaje', motivo: 'x' })).rejects.toThrow(/fuera de combate/);
    await expect(h('pasar_dias').ejecutar({ dias: 1, descansa: true, motivo: 'x' })).rejects.toThrow(/combate/);
    const fin = (await h('terminar_combate').ejecutar({ motivo: 'huye' })) as Record<string, unknown>;
    expect(fin.secuelasPJ).toBe('Lesión crítico, Sangrado básico (Velocidad −5, Salud −1)');
    // Siguiente combate: el PJ entra herido y el Bandido, con los PV que le quedaban.
    await h('empezar_combate').ejecutar({ rivales: [rival] });
    expect(enCombate()[0]!.cuerpoActual).toMatchObject({ velocidad: 4, salud: 8 });
    expect(enCombate()[1]!.vida).toBe(30);
    await h('terminar_combate').ejecutar({ motivo: 'gana' });
    // El vendaje cura el Sangrado leve, no la Lesión crítica.
    expect(await h('cambiar_vida_chakra').ejecutar({ vida: 0, chakra: 0, tratamiento: 'vendaje', motivo: 'venda' })).toMatchObject({ curado: 'Sangrado básico', heridas: expect.stringContaining('Lesión') });
    // Una noche: PV y Chakra al máximo, y el Bandido también descansa.
    Object.assign(partida.ficha!, { vidaActual: 50, chakraActual: 20 });
    expect(await h('pasar_dias').ejecutar({ dias: 2, descansa: true, motivo: 'viaje' })).toMatchObject({ fecha: 'día 3, primavera, año 100', vida: '195 / 195', chakra: '220 / 220' });
    expect(partida.diaMundo).toBe(3);
    expect(estado.mision!.estado.heridasNPC).toBeUndefined();
    // El hospital cura la Lesión crítica.
    expect(await h('cambiar_vida_chakra').ejecutar({ vida: 0, chakra: 0, tratamiento: 'hospital', motivo: 'hospital' })).toMatchObject({ curado: 'Lesión crítico' });
    expect(estado.mision!.estado.secuelasPJ).toBeUndefined();
  });

  it('prueba_atributo: 1d20 + modificador, como mucho una por respuesta', async () => {
    const { h } = preparar();
    const r = (await h('prueba_atributo').ejecutar({ atributo: 'CCK', dificultad: 15, motivo: 'caminar por el agua' })) as { tirada: string; resultado: string };
    expect(r.tirada).toMatch(/^1d20 \(\d+\) \+ MCCK \(1\) = \d+ contra 15$/);
    expect(['lo logra', 'falla', '¡Crítico! Lo logra: nárralo como algo muy bien hecho']).toContain(r.resultado);
    await expect(h('prueba_atributo').ejecutar({ atributo: 'FUE', dificultad: 10, motivo: 'otra' })).rejects.toThrow(/como mucho una/);
  });

  it('fuera de combate, una técnica sanadora (Katsuyu) cura PV y cierra heridas críticas', async () => {
    const { h, partida, estado } = preparar();
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await expect(h('aplicar_curacion').ejecutar({ usuario: 'Tsunade', objetivo: 'Hinoka' })).rejects.toThrow(/No hay ninguna técnica sanadora/);
    estado.mision!.estado.secuelasPJ = { efectos: [{ nombre: 'Lesión', valor: 30, nivel: 'crítico', turnos: null }], resta: { velocidad: 5 } };
    Object.assign(partida.ficha!, { vidaActual: 20 });
    const numeros = { FUE: 20, DES: 30, CCK: 60, INT: 50, salud: 12, velocidad: 12, tenketsu: 12, sigilo: 12 };
    const t = (await h('tecnica_npc').ejecutar({ npc: 'Tsunade', id: 'INBA001R', mejoras: [], numeros })) as { efectos: string[] };
    expect(t.efectos.join(' ')).toMatch(/120/);
    const r = await h('aplicar_curacion').ejecutar({ usuario: 'Tsunade', objetivo: 'Hinoka' });
    expect(r).toMatchObject({ recuperado: 120, vida: '140 / 195', nivel: 'crítico', heridasCuradas: 'Lesión crítico' });
    expect(estado.mision!.estado.secuelasPJ).toBeUndefined();
    expect(estado.mision!.estado.curacion).toBeUndefined();
  });

  it('pasar_dias: cumpleaños y sin descanso no recupera', async () => {
    const { h, partida } = preparar({ inventario: [], basicos: { edad: 12, estacionCumple: 'Verano' } });
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    Object.assign(partida.ficha!, { vidaActual: 50 });
    const r = await h('pasar_dias').ejecutar({ dias: 90, descansa: false, motivo: 'vigilancia' });
    expect(r).toMatchObject({ vida: '50 / 195', cumpleanos: expect.stringContaining('13') });
  });

  it('cambiar_vida_chakra: daño con 0 PV avisa de muerte (normas 13.2)', async () => {
    const { h } = preparar();
    await h('cambiar_vida_chakra').ejecutar({ vida: -999, chakra: 0, tratamiento: 'ninguno', motivo: 'golpe' });
    expect(await h('cambiar_vida_chakra').ejecutar({ vida: -1, chakra: 0, tratamiento: 'ninguno', motivo: 'otro golpe' })).toHaveProperty('muerte');
  });

  it('muerte_del_pj solo con el PJ inconsciente (normas 13.2)', async () => {
    const { h, registro } = preparar();
    await expect(h('muerte_del_pj').ejecutar({ causa: 'x' })).rejects.toThrow(ErrorHerramienta);
    await h('cambiar_vida_chakra').ejecutar({ vida: -999, chakra: 0, motivo: 'golpe' });
    expect(await h('muerte_del_pj').ejecutar({ causa: 'estocada' })).toMatchObject({ muerto: true });
    expect(registro.partida).toContainEqual({ terminada: true });
  });

  it('NPC: Vínculo inicial por papel y máximo 10 de cambio por misión (normas 16.1)', async () => {
    const { h, estado, ctx } = preparar();
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await expect(
      h('guardar_npc').ejecutar({ nombre: 'Kaito', papel: 'maestro_equipo', rango: 'CHUNIN', descripcion: 'x', notas: '', conocido: true }),
    ).rejects.toThrow(/Jōnin como mínimo/);
    expect(await h('guardar_npc').ejecutar({ nombre: 'Ren', papel: 'companero_equipo', rango: 'ACADEMIA', descripcion: 'Rival', notas: 'Envidia secreta', conocido: true })).toMatchObject({ vinculo: 5 });
    // Un hecho ligado a Ren no va a la historia general: sale con su ficha.
    // Las notas van en el texto del narrador (<anotar>, 19-12-2026): se guardan y se quitan.
    expect(await guardarNotas(ctx, 'Ren sonríe.\n\n<anotar personajes="ren">Ren le robó el turno en el examen.</anotar>')).toBe('Ren sonríe.');
    expect(estado.historia).toEqual([]);
    // Un nombre sin ficha no se pierde: el hecho queda como general.
    expect(await guardarNotas(ctx, 'Siguen andando. <anotar personajes="Mercader">Un mercader les sigue.</anotar>')).toBe('Siguen andando.');
    expect(estado.historia).toEqual([expect.objectContaining({ resumen: 'Un mercader les sigue.' })]);
    // La ficha completa se pide cuando va a salir en escena.
    expect(await h('consultar_npc').ejecutar({ nombres: ['ren', 'Nadie'] })).toEqual([
      expect.objectContaining({ nombre: 'Ren', descripcion: 'Rival', notas: 'Envidia secreta', trato: 'Neutral', hechos: ['día 1: Ren le robó el turno en el examen.'] }),
      expect.objectContaining({ nombre: 'Nadie', error: expect.any(String) }),
    ]);
    // Vínculo con la marca <vinculo> en el texto (Ivan, 20-12-2026); lo rechazado se avisa en el turno siguiente.
    expect(await guardarNotas(ctx, 'Ren asiente. <vinculo npc="Nadie" acto="trato" bueno="si">x</vinculo>')).toBe('Ren asiente.');
    expect(estado.mision?.estado.avisosMarcas).toEqual([expect.stringMatching(/guardar_npc/)]);
    // Tabla de Ivan (13-12-2026): importante ±5, marca ±10 (una vez por misión y NPC).
    expect(await guardarNotas(ctx, 'Gracias. <vinculo npc="ren" acto="importante" bueno="sí">le salvó</vinculo>')).toBe('Gracias.');
    expect(estado.npcs.find((n) => n.nombre === 'Ren')?.vinculo).toBe(10);
    expect(estado.mision?.estado.avisosMarcas).toBeUndefined();
    await guardarNotas(ctx, '<vinculo npc="Ren" acto="marca" bueno="si">otra vez</vinculo>');
    expect(estado.npcs.find((n) => n.nombre === 'Ren')?.vinculo).toBe(15);
    await guardarNotas(ctx, '<vinculo npc="Ren" acto="marca" bueno="no">traición</vinculo>');
    expect(estado.mision?.estado.avisosMarcas).toEqual([expect.stringMatching(/una vez por misión/)]);
    expect(await cambiarVinculo(ctx, { nombre: 'Ren', acto: 'trato', bueno: false, motivo: 'x' })).toMatchObject({ nombre: 'Ren' });
  });

  it('cambiar_bingo: tope de +10 para Academia (normas 9.3)', async () => {
    const { h } = preparar();
    // Tabla de Ivan (13-12-2026): otros países, grave = 25.
    expect(await h('cambiar_bingo').ejecutar({ alcance: 'otros_paises', gravedad: 'grave', bueno: true, motivo: 'rescata a un dignatario', muyGrave: false })).toMatchObject({ cambio: 25, bingo: 10, nota: expect.any(String) });
    expect(await h('cambiar_bingo').ejecutar({ alcance: 'aldea', gravedad: 'media', bueno: false, motivo: 'roba a un comerciante', muyGrave: false })).toMatchObject({ cambio: -5, bingo: 5 });
    await expect(h('cambiar_bingo').ejecutar({ alcance: 'mundo', gravedad: 'grave', bueno: true, motivo: 'x', muyGrave: true })).rejects.toThrow(/solo resta/);
  });

  it('Shunkan Riyō: sello e hilo en 1 acción, y gasta dos de cada uno del inventario (Ivan, 22-12-2026)', async () => {
    const o = (nombre: string, categoria: string, municion: number) => ({ nombre, categoria, tamano: 1, municion });
    const { h, estado, partida, fin } = preparar({ arboles: [{ arbol: 'Bukijutsu', documento: 'tecnicas-academia', ramas: [] }], inventario: [o('Kunai', 'arrojadizas', 3), o('Sello explosivo', 'herramientas', 5), o('Hilo metálico', 'herramientas', 5)] });
    Object.assign(partida.ficha!, { atributos: { FUE: 10, DES: 40, CCK: 40, INT: 30 }, exp: 5000 });
    const lleva = () => Object.fromEntries(((partida.ficha!.datos as { inventario: { nombre: string; municion?: number }[] }).inventario).map((x) => [x.nombre, x.municion]));
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ren', miembros: 1, FUE: 10, DES: 10, CCK: 10, INT: 10, salud: 20, velocidad: 9, tenketsu: 9, sigilo: 9 }] });
    const c = estado.mision!.estado.combate as Combate;
    const yo = c.participantes.find((p) => p.esPJ)!;
    c.participantes.find((p) => p.nombre === 'Ren')!.pos = { x: 0, y: 40 };
    yo.especialidades = [...(yo.especialidades ?? []), 'BUKI301E'];
    const lanza = () => h('usar_tecnica').ejecutar({ id: 'BUKI002R', modo: 'activar', mejoras: [], extra: 0, motivo: 'x', objetos: ['Kunai', 'Sello explosivo', 'Hilo metálico'], sello: 'clavado', centro: '0, 9' });
    expect(await lanza()).toMatchObject({ especialidades: expect.arrayContaining([expect.stringContaining('Shunkan Riyō')]) });
    expect(yo.acciones).toBe(2);
    expect(lleva()).toMatchObject({ Kunai: 2, 'Sello explosivo': 3, 'Hilo metálico': 3 });
    // Dejarla atada: lo de más se gasta ya; lo atado, al lanzarla.
    await h('herramienta').ejecutar({ accion: 'atar', personaje: 'Hinoka', arma: 'Kunai', herramienta: 'Sello explosivo, Hilo metálico' });
    expect(yo.acciones).toBe(3);
    expect(lleva()).toMatchObject({ Kunai: 2, 'Sello explosivo': 2, 'Hilo metálico': 2 });
    fin();
    await lanza();
    expect(yo.acciones).toBe(1);
    expect(lleva()).toMatchObject({ Kunai: 1, 'Sello explosivo': 1, 'Hilo metálico': 1 });
  });

  it('herramientas de Bukijutsu: atar, sello clavado, detonar, tirar del hilo y recoger, con el inventario (Ivan, 22-12-2026)', async () => {
    const o = (nombre: string, categoria: string, municion: number) => ({ nombre, categoria, tamano: 1, municion });
    const { h, estado, partida, fin } = preparar({ arboles: [{ arbol: 'Bukijutsu', documento: 'tecnicas-academia', ramas: [] }], inventario: [o('Kunai', 'arrojadizas', 3), o('Sello explosivo', 'herramientas', 2), o('Hilo metálico', 'herramientas', 2), o('Bomba de humo', 'herramientas', 1)] });
    Object.assign(partida.ficha!, { atributos: { FUE: 10, DES: 40, CCK: 40, INT: 30 }, exp: 5000 });
    const lleva = () => Object.fromEntries(((partida.ficha!.datos as { inventario: { nombre: string; municion?: number }[] }).inventario).map((x) => [x.nombre, x.municion]));
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ren', miembros: 1, FUE: 10, DES: 10, CCK: 10, INT: 10, salud: 20, velocidad: 9, tenketsu: 9, sigilo: 9 }] });
    const c = estado.mision!.estado.combate as Combate;
    const [yo, ren] = [c.participantes.find((p) => p.esPJ)!, c.participantes.find((p) => p.nombre === 'Ren')!];
    ren.pos = { x: 0, y: 40 };
    const lanza = (mas: object) => h('usar_tecnica').ejecutar({ id: 'BUKI002R', modo: 'activar', mejoras: [], extra: 0, motivo: 'x', ...mas });
    // Lanzar y atar: 2 acciones. Queda clavado con el sello.
    await lanza({ objetos: ['Kunai', 'Sello explosivo'], sello: 'clavado', centro: '0, 9' });
    expect(yo.acciones).toBe(2);
    expect(lleva()).toMatchObject({ Kunai: 2, 'Sello explosivo': 1 });
    // No le da tiempo a otro atado, y no gasta nada.
    await expect(lanza({ objetos: ['Kunai', 'Hilo metálico'], centro: '0, 9' })).rejects.toThrow(/cuesta 1 acción/);
    expect(lleva()).toMatchObject({ Kunai: 2, 'Hilo metálico': 2 });
    await h('herramienta').ejecutar({ accion: 'atar', personaje: 'Hinoka', arma: 'Kunai', herramienta: 'Hilo metálico' });
    expect(yo.atadas).toEqual(['Kunai con Hilo metálico']);
    fin();
    expect(c.clavadas).toMatchObject([{ id: 1, nombre: 'Kunai con Sello explosivo' }]);
    ren.pos = { ...c.clavadas![0]! };
    expect(await h('herramienta').ejecutar({ accion: 'detonar', personaje: 'PJ', numero: 1 })).toMatchObject({ resumen: expect.stringContaining('Pilla a Ren') });
    await h('resolver_ataque').ejecutar({ atacante: 'Hinoka', objetivo: 'Ren', defensa: 'ninguna', tecnica: 'BUKI003R' });
    expect(ren.vida).toBe(ren.vidaMax - 30);
    ren.pos = { x: 0, y: 40 };
    // El que dejó atado: solo la acción de lanzarlo. Y vuelve, con su hilo, al inventario.
    await lanza({ objetos: ['Kunai', 'Hilo metálico'], centro: '0, 5' });
    expect(yo.acciones).toBe(2);
    expect(lleva()).toMatchObject({ Kunai: 1, 'Hilo metálico': 1 });
    fin();
    const k = c.clavadas![0]!;
    yo.pos = { x: k.x, y: k.y - 5 };
    await h('herramienta').ejecutar({ accion: 'tirar_hilo', personaje: 'Hinoka', numero: k.id });
    expect(lleva()).toMatchObject({ Kunai: 2, 'Hilo metálico': 2 });
    await expect(h('herramienta').ejecutar({ accion: 'recoger', personaje: 'Hinoka', numero: k.id })).rejects.toThrow(/No hay ningún arma/);
    // La bomba de humo pone su nube donde cae.
    fin();
    expect(await lanza({ objetos: ['Kunai', 'Bomba de humo'], centro: `${yo.pos.x}, ${yo.pos.y + 2}` })).toMatchObject({ humo: expect.stringContaining('cubre de humo') });
    expect(c.nubes).toHaveLength(1);
    // Soltar el hilo es gratis; al ganar, sus armas clavadas vuelven al inventario (Ivan, 23-12-2026).
    c.clavadas = [{ id: 9, desde: 1, nombre: 'Kunai con Hilo metálico', de: 'Hinoka', x: yo.pos.x, y: yo.pos.y + 3 }];
    const [acciones, antes] = [yo.acciones, lleva()];
    await h('herramienta').ejecutar({ accion: 'soltar_hilo', personaje: 'Hinoka', numero: 9 });
    expect(yo.acciones).toBe(acciones);
    expect(c.clavadas[0]!.suelto).toEqual(yo.pos);
    ren.vida = 0;
    expect(await h('terminar_combate').ejecutar({ motivo: 'x' })).toMatchObject({ armasRecuperadas: expect.stringContaining('Kunai con Hilo metálico') });
    expect(lleva()).toMatchObject({ Kunai: antes.Kunai! + 1, 'Hilo metálico': (antes['Hilo metálico'] ?? 0) + 1 });
  });

  it('un sello explosivo suelto no se lanza: se coloca a 2 m y se detona desde el turno siguiente (Ivan, 25-12-2026)', async () => {
    const o = (nombre: string, municion: number) => ({ nombre, categoria: 'herramientas', tamano: 1, municion });
    const { h, estado, partida, fin } = preparar({ arboles: [{ arbol: 'Bukijutsu', documento: 'tecnicas-academia', ramas: [] }], inventario: [o('Sello explosivo', 3)] });
    Object.assign(partida.ficha!, { atributos: { FUE: 10, DES: 40, CCK: 40, INT: 30 }, exp: 5000 });
    const quedan = () => (partida.ficha!.datos as { inventario: { municion?: number }[] }).inventario[0]?.municion;
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ren', miembros: 1, FUE: 10, DES: 10, CCK: 10, INT: 10, salud: 20, velocidad: 9, tenketsu: 9, sigilo: 9 }] });
    const c = estado.mision!.estado.combate as Combate;
    const [yo, ren] = [c.participantes.find((p) => p.esPJ)!, c.participantes.find((p) => p.nombre === 'Ren')!];
    yo.pos = { x: 0, y: 0 };
    ren.pos = { x: 0, y: 40 };
    const usa = (id: string, mas: object = {}) => h('usar_tecnica').ejecutar({ id, modo: 'activar', mejoras: [], extra: 0, motivo: 'x', objetos: ['Sello explosivo'], ...mas });
    await expect(usa('BUKI002R', { centro: 'Ren' })).rejects.toThrow(/no se lanza suelto/);
    expect([quedan(), yo.acciones ?? 0]).toEqual([3, 0]);
    // Más lejos de lo que llega: lo deja a 2 m, hacia allí.
    expect(await usa('BUKI003R', { centro: '0, 10' })).toMatchObject({ sello: expect.stringContaining('en (0, 2), a 2 m') });
    expect([quedan(), yo.acciones]).toEqual([2, 1]);
    expect(c.pendientes ?? []).toEqual([]);
    expect(c.clavadas).toMatchObject([{ id: 1, nombre: 'Sello explosivo', de: 'Hinoka', x: 0, y: 2 }]);
    await expect(h('herramienta').ejecutar({ accion: 'detonar', personaje: 'PJ', numero: 1 })).rejects.toThrow(/se acaba de colocar/);
    fin();
    yo.pos = { x: 0, y: -20 };
    ren.pos = { x: 0, y: 3 };
    expect(await h('herramienta').ejecutar({ accion: 'detonar', personaje: 'PJ', numero: 1 })).toMatchObject({ resumen: expect.stringContaining('Pilla a Ren') });
    await h('resolver_ataque').ejecutar({ atacante: 'Hinoka', objetivo: 'Ren', defensa: 'ninguna', tecnica: 'BUKI003R' });
    expect(ren.vida).toBe(ren.vidaMax - 30);
    expect(c.clavadas).toEqual([]);
    // Sin decir dónde, a sus pies; y se recoge, de vuelta al inventario.
    fin();
    await usa('BUKI003R');
    expect(c.clavadas).toMatchObject([{ x: 0, y: -20 }]);
    await h('herramienta').ejecutar({ accion: 'recoger', personaje: 'PJ', numero: 2 });
    expect(quedan()).toBe(2);
    expect(yo.atadas ?? []).toEqual([]);
  });

  it('un sello explosivo se pega a una persona a 2 m, va con ella y se detona con 1 acción (Ivan, 26-12-2026)', async () => {
    const o = (nombre: string, municion: number) => ({ nombre, categoria: 'herramientas', tamano: 1, municion });
    const { h, estado, partida, fin } = preparar({ arboles: [{ arbol: 'Bukijutsu', documento: 'tecnicas-academia', ramas: [] }], inventario: [o('Sello explosivo', 6)] });
    Object.assign(partida.ficha!, { atributos: { FUE: 10, DES: 40, CCK: 40, INT: 30 }, exp: 5000 });
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ren', miembros: 1, FUE: 10, DES: 10, CCK: 10, INT: 10, salud: 20, velocidad: 9, tenketsu: 9, sigilo: 9 }] });
    const c = estado.mision!.estado.combate as Combate;
    const [yo, ren] = [c.participantes.find((p) => p.esPJ)!, c.participantes.find((p) => p.nombre === 'Ren')!];
    yo.pos = { x: 0, y: 0 };
    ren.pos = { x: 0, y: 1.5 };
    ren.vida = ren.vidaMax = 1000;
    const pega = (centro = 'Ren') => h('usar_tecnica').ejecutar({ id: 'BUKI003R', modo: 'activar', mejoras: [], extra: 0, motivo: 'x', objetos: ['Sello explosivo'], centro });
    const toca = (defensa = 'ninguna', tecnica = 'BUKI003R') => h('resolver_ataque').ejecutar({ atacante: 'Hinoka', objetivo: 'Ren', defensa, tecnica, ...(defensa === 'esquiva' ? { hacia: `${ren.pos!.x + 2}, ${ren.pos!.y}` } : {}) });
    // Por su nombre o tocándolo en el mapa: queda pendiente hasta que reacciona.
    for (const centro of ['Ren', '0, 1.5']) {
      expect(await pega(centro)).toMatchObject({ sello: expect.stringContaining('puede esquivarlo') });
      expect(await toca()).toMatchObject({ daño: 0, resumen: expect.stringContaining('Ren lleva pegado') });
    }
    expect(yo.acciones).toBe(2);
    expect(c.clavadas).toMatchObject([{ id: 1, pegado: 'Ren' }, { id: 2, pegado: 'Ren' }]);
    // Si lo esquiva o está lejos, queda en el suelo.
    yo.acciones = 0;
    ren.esquiva = { potencial: 20, nivel: 3 } as never;
    await pega();
    expect(await toca('esquiva')).toMatchObject({ resumen: expect.stringContaining('No se le pega') });
    ren.esquiva = null;
    ren.pos = { x: 0, y: 10 };
    await pega();
    expect(await toca()).toMatchObject({ resumen: expect.stringMatching(/hay que acercarse.*No se le pega/) });
    expect(c.clavadas!.slice(2).map((k) => k.pegado)).toEqual([undefined, undefined]);
    fin();
    // Van con él, cada uno con su acción, y no puede esquivar lo que lleva pegado.
    ren.pos = { x: 5, y: 30 };
    ren.esquiva = { potencial: 20, nivel: 3 } as never;
    yo.pos = { x: 0, y: -30 };
    // Los dos a la vez: al estallar uno, estallan los que tenga al alcance (Ivan, 26-12-2026).
    {
      const vida = ren.vida;
      expect(await h('herramienta').ejecutar({ accion: 'detonar', personaje: 'PJ', numero: 1 })).toMatchObject({ resumen: expect.stringMatching(/pegado a Ren.*en \(5, 30\).*Pilla a Ren/) });
      await expect(toca('esquiva')).rejects.toThrow(/lleva el sello pegado/);
      await toca();
      expect(ren.vida).toBe(vida - 60);
    }
    expect(yo.acciones).toBe(1);
    expect(c.clavadas!.map((k) => k.pegado)).toEqual([undefined, undefined]);
    // Por segundos: se aparta en el 1 y detona en el 2; que Ren corra en ese segundo no lo libra de su sello, y a quien persigue le pilla.
    fin();
    c.iniciativas = { Hinoka: 20, Ren: 10 };
    c.clavadas = [{ id: 9, desde: 1, nombre: 'Sello explosivo', de: 'Hinoka', colocado: true, pegado: 'Ren', x: 0, y: 0 }];
    yo.pos = { x: 0, y: 0 };
    ren.pos = { x: 0, y: 5 };
    const [antes, mia] = [ren.vida, yo.vida];
    c.movimientos = [2].map((segundo) => ({ quien: 'Ren', segundo, punto: { x: 0, y: 1 } }));
    await h('herramienta').ejecutar({ accion: 'detonar', personaje: 'PJ', numero: 9, segundo: 2 });
    expect([yo.acciones, c.pendientes!.map((x) => x.segundo), yo.vida]).toEqual([2, [2], mia]);
    expect(await toca()).toMatchObject({ receptor: 'Ren', resumen: expect.stringMatching(/Le pilla a Hinoka/) });
    expect(ren.pos.y).toBeLessThan(5);
    expect([ren.vida, yo.vida < mia]).toEqual([antes - 30, true]);
  });

  it('trampa con hilo tendido: gasta el hilo y el sello, y salta al cruzarlo (Ivan, 22-12-2026)', async () => {
    const o = (nombre: string, tamano: number, municion: number) => ({ nombre, categoria: 'herramientas', tamano, municion });
    const { h, estado, partida } = preparar({ inventario: [o('Kit de Trampas', 3, 5), o('Sello explosivo', 1, 1), o('Hilo metálico', 1, 2)] });
    Object.assign(partida.ficha!, { atributos: { FUE: 10, DES: 40, CCK: 40, INT: 30 } });
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ren', miembros: 1, FUE: 10, DES: 10, CCK: 10, INT: 10, salud: 20, velocidad: 9, tenketsu: 9, sigilo: 1 }] });
    const c = estado.mision!.estado.combate as Combate;
    const trampa = { accion: 'colocar', personaje: 'Hinoka', x: 1, y: 5, carga: 'kit', lleva: 'Sello explosivo', activacion: 'hilo', preparada: true };
    await expect(h('trampa').ejecutar(trampa)).rejects.toThrow(/entre qué dos puntos/);
    await h('trampa').ejecutar({ ...trampa, hilo_x: -3, hilo_y: 5, hilo_x2: 3, hilo_y2: 5 });
    expect((partida.ficha!.datos as { inventario: { nombre: string; municion?: number }[] }).inventario.map((x) => [x.nombre, x.municion])).toEqual([['Kit de Trampas', 5], ['Hilo metálico', 1]]);
    await expect(h('trampa').ejecutar({ ...trampa, y: 9, hilo_x: -3, hilo_y: 9, hilo_x2: 3, hilo_y2: 9 })).rejects.toThrow(/no lleva Sello explosivo/);
    c.trampas![0]!.sigilo = 60; // no lo ve
    c.participantes.find((p) => p.nombre === 'Ren')!.pos = { x: 0, y: 7 };
    await h('mover').ejecutar({ personaje: 'Ren', x: 0, y: 3, segundos: 1 });
    avanzar(c, { fin: true });
    expect(loHecho(c).join(' ')).toMatch(/cruza el hilo.*Pilla a Ren/);
  });

  it('trampa: límite = munición del Kit; los Tetsubishi se gastan; emboscada sin iniciativa (Ivan, 19-12-2026)', async () => {
    const r: RespuestaEnCurso = { id: 'r1', cerrar: false, cerrado: false };
    const { h, estado, partida } = preparar({ inventario: ['Bandana Ninja'] }, r);
    await h('cambiar_inventario').ejecutar({ accion: 'recibir', objeto: 'Kit de Trampas', cantidad: 1, motivo: 'x' });
    await h('cambiar_inventario').ejecutar({ accion: 'recibir', objeto: 'Tetsubishi', cantidad: 1, motivo: 'x' });
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    const ini = (await h('empezar_combate').ejecutar({ emboscada: 'pj', rivales: [{ nombre: 'Ren', miembros: 1, FUE: 10, DES: 10, CCK: 50, INT: 60, salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 }] })) as Record<string, unknown>;
    expect(ini.emboscada).toMatch(/Emboscada/);
    expect(ini.iniciativa).toBeUndefined();
    const c = estado.mision!.estado.combate as Combate;
    for (let i = 0; i < 5; i++) await h('trampa').ejecutar({ accion: 'colocar', personaje: 'Hinoka', x: 0, y: 3 + i, carga: 'kit', lleva: 'Kunai', activacion: 'pisar', preparada: true });
    await expect(h('trampa').ejecutar({ accion: 'colocar', personaje: 'Hinoka', x: 0, y: 9, carga: 'kit', lleva: 'Kunai', activacion: 'pisar', preparada: true })).rejects.toThrow(/munición/);
    await h('trampa').ejecutar({ accion: 'colocar', personaje: 'Hinoka', x: 2, y: 2, carga: 'tetsubishi', activacion: 'pisar', preparada: true });
    expect(c.trampas).toHaveLength(6);
    const quedan = (partida.ficha as { datos: { inventario: { nombre: string; municion?: number }[] } }).datos.inventario.find((o) => o.nombre === 'Tetsubishi');
    expect(quedan?.municion).toBe(2);
  });

  it('sapos y serpientes: unidades, variantes y carga (Ivan, 22-12-2026)', async () => {
    const { h, estado } = preparar();
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    const rival = (nombre: string) => ({ nombre, miembros: 1, FUE: 10, DES: 10, CCK: 80, INT: 10, salud: 30, velocidad: 10, tenketsu: 30, sigilo: 10 });
    await h('empezar_combate').ejecutar({ rivales: ['Orochi', 'Jira', 'Kabu', 'Manda'].map(rival) });
    const c = estado.mision!.estado.combate as Combate;
    const de = (n: string) => c.participantes.find((p) => p.nombre === n)!;
    const usa = (npc: string, id: string, mas: object = {}) => h('tecnica_npc').ejecutar({ npc, id, mejoras: [], ...mas }) as Promise<Record<string, unknown>>;
    // Sen'Eijashu: de 3 a 5 serpientes (3 si no lo dice), 45 fijos y 10 por turno y por serpiente.
    await expect(usa('Orochi', 'INSE303E', { cantidad: 6 })).rejects.toThrow(/de 3 a 5/);
    expect(await usa('Orochi', 'INSE303E')).toMatchObject({ coste: 45, cantidad: expect.stringContaining('3 × serpiente') });
    expect(de('Orochi').mantenidas).toMatchObject([{ id: 'INSE303E', porTurno: 30 }]);
    expect(de('Orochi').ultima?.golpes).toBe(3);
    // Tsuba Haki: hasta 4 bolas, 30 cada una.
    await expect(usa('Jira', 'INGA201E', { cantidad: 5 })).rejects.toThrow(/Como mucho 4/);
    expect(await usa('Jira', 'INGA201E', { cantidad: 4 })).toMatchObject({ coste: 120 });
    // Sanhebi: dos formas.
    await expect(usa('Manda', 'INSE101E')).rejects.toThrow(/Embestida, Mordisco/);
    expect(await usa('Manda', 'INSE101E', { variante: 'Embestida' })).toMatchObject({ coste: 60, efectos: expect.arrayContaining(['80 de Daño']) });
    // Doku Outsu: cargando, solo Taijutsu, armas y defensas.
    await usa('Kabu', 'INSE202E');
    await expect(usa('Kabu', 'KATO001R')).rejects.toThrow(/acumulando el veneno/);
    await usa('Kabu', 'TAIJ001R');
    cerrarTurno(c);
    // Además del veneno, las serpientes que Orochi mantiene vuelven a morder.
    expect(c.pendientes?.map((p) => [p.tecnica.id, p.tecnica.golpes ?? 1])).toEqual([['INSE202E', 1], ['INSE303E', 3]]);
  });

  it('un clon sólido del PJ lanza con tecnica_npc lo que sabe el PJ, con su acción y su Chakra (Ivan, 24-12-2026)', async () => {
    const { h, estado } = preparar({ arboles: [{ arbol: 'Katon', documento: 'elemento-katon', ramas: [{ rama: 1, nivel: 1, mejoras: [] }] }] });
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ren', miembros: 1, FUE: 10, DES: 10, CCK: 10, INT: 10, salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 }] });
    const c = estado.mision!.estado.combate as Combate;
    const pj = c.participantes.find((p) => p.esPJ)!;
    pj.chakra = pj.chakraMax = 1000;
    registrarTecnica(pj, { id: 'KONDOT', nombre: 'Doton: Kage Bunshin', naturaleza: 'Yin', nivel: 1, efectos: [] }, { combate: c });
    const npc = `Clon de ${pj.nombre}`;
    const clon = c.participantes.find((p) => p.nombre === npc)!;
    const antes = [pj.chakra, pj.acciones];
    await expect(h('tecnica_npc').ejecutar({ npc, id: 'RAIT001R', mejoras: [] })).rejects.toThrow();
    await h('tecnica_npc').ejecutar({ npc, id: 'KATO001R', mejoras: [], centro: 'Ren' });
    expect(clon.chakraMax).toBe(800);
    expect(clon.chakra).toBeLessThan(clon.chakraMax);
    expect([pj.chakra, pj.acciones]).toEqual(antes);
    expect(c.pendientes!.at(-1)).toMatchObject({ atacante: npc });
    expect(clon.acciones).toBe(1);
  });

  it('serpientes y babosas: a quién van las cabezas, clones, baba e ilusión (Ivan, 22-12-2026)', async () => {
    const { h, estado } = preparar();
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    const rival = (nombre: string) => ({ nombre, miembros: 1, FUE: 10, DES: 10, CCK: 80, INT: 60, salud: 90, velocidad: 10, tenketsu: 90, sigilo: 10 });
    await h('empezar_combate').ejecutar({ rivales: ['Orochi', 'Tsuna', 'Suji'].map(rival) });
    const c = estado.mision!.estado.combate as Combate;
    const pj = c.participantes.find((p) => p.esPJ)!;
    pj.vida = pj.vidaMax = 5000;
    const usa = (npc: string, id: string, mas: object = {}) => h('tecnica_npc').ejecutar({ npc, id, mejoras: [], ...mas }) as Promise<Record<string, unknown>>;
    const pega = (atacante: string, tecnica: string) => h('resolver_ataque').ejecutar({ atacante, objetivo: pj.nombre, defensa: 'ninguna', tecnica }) as Promise<Record<string, unknown>>;
    await usa('Orochi', 'INSE201E');
    expect(await pega('Orochi', 'INSE201E:3')).toMatchObject({ daño: 12 });
    // Iryo Kage Bushin: 70 por clon, hasta 2.
    await expect(usa('Tsuna', 'INBA102E', { cantidad: 3 })).rejects.toThrow(/Como mucho 2/);
    expect(await usa('Tsuna', 'INBA102E', { cantidad: 2 })).toMatchObject({ coste: 140 });
    const clones = () => c.participantes.filter((p) => p.invocador === 'Tsuna').map((p) => p.nombre);
    expect(clones()).toEqual(['Tsuna 2', 'Tsuna 3']);
    await h('invocacion').ejecutar({ accion: 'atacar', nombre: 'Tsuna 2' });
    expect(await h('resolver_ataque').ejecutar({ atacante: 'Tsuna 2', objetivo: pj.nombre, defensa: 'ninguna' })).toMatchObject({ daño: 80 });
    expect(clones()).toEqual(['Tsuna 3']);
    // Mugon No Namekuji: la ilusión se resuelve con resistir_control.
    expect(await usa('Suji', 'INBA301E')).toMatchObject({ coste: 55 });
    const r = (await h('resistir_control').ejecutar({ atacante: 'Suji', objetivo: pj.nombre, tipo: 'ilusion' })) as Record<string, unknown>;
    expect(r.efecto).toMatch(/lluvia ácida/);
    await expect(h('huir_o_respirar').ejecutar({ participante: pj.nombre, accion: 'limpiar_baba' })).rejects.toThrow(/no lleva encima/);
  });

  it('genjutsus: solo se resisten, con dado, y entran enteros (Ivan, 25-12-2026)', async () => {
    const { h, estado, fin } = preparar();
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    const rival = (nombre: string) => ({ nombre, miembros: 1, FUE: 10, DES: 10, CCK: 80, INT: 60, salud: 90, velocidad: 10, tenketsu: 90, sigilo: 10 });
    await h('empezar_combate').ejecutar({ rivales: ['Kumo', 'Uzu'].map(rival) });
    const c = estado.mision!.estado.combate as Combate;
    const pj = c.participantes.find((p) => p.esPJ)!;
    pj.vida = pj.vidaMax = pj.chakra = pj.chakraMax = 5000;
    await h('tecnica_npc').ejecutar({ npc: 'Kumo', id: 'INAR202E', mejoras: [] });
    await expect(h('resolver_ataque').ejecutar({ atacante: 'Kumo', objetivo: pj.nombre, defensa: 'esquiva' })).rejects.toThrow(/es una ilusión/);
    // Aunque pida otro tipo, un genjutsu va como ilusión.
    const r = (await h('resistir_control').ejecutar({ atacante: 'Kumo', objetivo: pj.nombre, tipo: 'control_mental' })) as Record<string, unknown>;
    expect(r).toMatchObject({ gana: 'atacante', comparan: expect.stringMatching(/Control de Chakra.*1d20/), dados: { atacante: expect.any(Number), defensor: expect.any(Number) } });
    expect(pj.vida).toBe(4920);
    // Uzugensou lo clava; con su acción puede intentarlo otra vez y el motor lo repite cada turno.
    await h('tecnica_npc').ejecutar({ npc: 'Uzu', id: 'KONGEN', mejoras: [], nivel: 5 });
    await h('resistir_control').ejecutar({ atacante: 'Uzu', objetivo: pj.nombre, tipo: 'ilusion' });
    await expect(h('mover').ejecutar({ personaje: pj.nombre, alejarse_de: 'Uzu', segundos: 1 })).rejects.toThrow(/Uzugensou/);
    expect(await h('resistir_control').ejecutar({ atacante: 'Uzu', objetivo: pj.nombre, tipo: 'ilusion', liberandose: true })).toMatchObject({ gana: 'atacante' });
    expect(pj.acciones).toBe(1);
    fin();
    expect(fin().avisos.join(' ')).toMatch(/sigue en Uzugensou/);
    pj.atributos.CCK = 300;
    expect(await h('resistir_control').ejecutar({ atacante: 'Uzu', objetivo: pj.nombre, tipo: 'ilusion', liberandose: true })).toMatchObject({ resultado: expect.stringMatching(/sale de Uzugensou/) });
    await expect(h('resistir_control').ejecutar({ atacante: 'Uzu', objetivo: pj.nombre, tipo: 'ilusion', liberandose: true })).rejects.toThrow(/no está en ninguna ilusión/);
  });

  it('murciélagos, gatos, lobos y oso fantasma (Ivan, 22-12-2026)', async () => {
    const { h, estado } = preparar();
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    const rival = (nombre: string) => ({ nombre, miembros: 1, FUE: 10, DES: 10, CCK: 80, INT: 60, salud: 90, velocidad: 10, tenketsu: 90, sigilo: 10 });
    await h('empezar_combate').ejecutar({ rivales: ['Kuro', 'Neko', 'Loba', 'Osa'].map(rival) });
    const c = estado.mision!.estado.combate as Combate;
    const pj = c.participantes.find((p) => p.esPJ)!;
    pj.vida = pj.vidaMax = 5000;
    pj.chakra = pj.chakraMax = 5000;
    const usa = (npc: string, id: string, mas: object = {}) => h('tecnica_npc').ejecutar({ npc, id, mejoras: [], ...mas }) as Promise<Record<string, unknown>>;
    expect(await usa('Kuro', 'INMU102E')).toMatchObject({ coste: 40 });
    expect(await h('resolver_ataque').ejecutar({ atacante: 'Kuro', objetivo: pj.nombre, defensa: 'ninguna', tecnica: 'INMU102E:5' })).toMatchObject({ daño: 20 });
    expect(c.participantes.find((p) => p.nombre === 'Kuro')!.bandada?.hay).toBe(9);
    expect(await usa('Neko', 'INGT103E')).toMatchObject({ coste: 55 });
    expect(c.trampas).toMatchObject([{ dueño: 'Neko', carga: 'gatos' }]);
    await usa('Loba', 'INLO203E');
    const r = (await h('resistir_control').ejecutar({ atacante: 'Loba', objetivo: pj.nombre, tipo: 'ilusion' })) as Record<string, unknown>;
    expect(r.efecto).toMatch(/40 de Chakra menos/);
    expect(pj.chakra).toBe(4960);
    expect(await usa('Osa', 'INOS102E')).toMatchObject({ coste: 100 });
    const m = (await h('invocacion').ejecutar({ accion: 'mordisco', nombre: 'Oso Fantasma' })) as Record<string, unknown>;
    expect(m.resumen).toContain('80 de Daño');
  });

  it('Yukigakure con lluvia y Koujin de goma (Ivan, 22-12-2026)', async () => {
    const { h, estado } = preparar();
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    const rival = (nombre: string) => ({ nombre, miembros: 1, FUE: 10, DES: 10, CCK: 80, INT: 60, salud: 90, velocidad: 10, tenketsu: 90, sigilo: 10 });
    await h('empezar_combate').ejecutar({ rivales: ['Yuki Hyōten', 'Doka'].map(rival) });
    const c = estado.mision!.estado.combate as Combate;
    const pj = c.participantes.find((p) => p.esPJ)!;
    const hielo = c.participantes.find((p) => p.nombre === 'Yuki Hyōten')!;
    pj.vida = pj.vidaMax = 5000;
    const usa = (npc: string, id: string, mas: object = {}) => h('tecnica_npc').ejecutar({ npc, id, mejoras: [], ...mas }) as Promise<Record<string, unknown>>;
    await expect(usa('Yuki Hyōten', 'HYOT101E')).rejects.toThrow(/terreno húmedo/);
    await h('cambiar_escena').ejecutar({ medio: 'lluvia' });
    expect(atributosEnCombate(hielo).CCK).toBe(85);
    // Lanzar el propio Control de Nieve no lo suma otra vez.
    await usa('Yuki Hyōten', 'HYOT101B');
    expect(atributosEnCombate(hielo).CCK).toBe(85);
    expect(await usa('Yuki Hyōten', 'HYOT101E')).toMatchObject({ efectos: expect.arrayContaining(['42 de Daño']) });
    // La niebla no quita la lluvia; «al_aire» lo despeja todo, pero el suelo sigue húmedo.
    await h('cambiar_escena').ejecutar({ medio: 'niebla' });
    expect(c.escena).toMatchObject({ niebla: 'niebla', clima: 'lluvia' });
    await h('cambiar_escena').ejecutar({ medio: 'al_aire' });
    expect(c.escena).toMatchObject({ niebla: null, clima: null });
    expect(atributosEnCombate(hielo).CCK).toBe(85);
    await expect(usa('Doka', 'DOKA103E')).rejects.toThrow(/Gomu/);
    await usa('Doka', 'DOKA103E', { variante: 'Gomu' });
    expect(c.participantes.find((p) => p.nombre === 'Doka')!.efectos).toContainEqual(expect.objectContaining({ nombre: 'Reflejo de goma', valor: 50 }));
  });

  it('Kaigan: un Tenrō no cae bajo una melodía triste (resistir_control)', async () => {
    const { h, estado } = preparar();
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    const rival = (nombre: string) => ({ nombre, miembros: 1, FUE: 10, DES: 10, CCK: 80, INT: 60, salud: 90, velocidad: 10, tenketsu: 90, sigilo: 10 });
    await h('empezar_combate').ejecutar({ rivales: ['Muku Tenrō', 'Uta'].map(rival) });
    const c = estado.mision!.estado.combate as Combate;
    const muku = c.participantes.find((p) => p.nombre === 'Muku Tenrō')!;
    expect(muku.kaigan).toBe(true);
    expect(c.participantes.filter((p) => p.kaigan)).toHaveLength(1);
    await h('tecnica_npc').ejecutar({ npc: 'Uta', id: 'SHIJ301E', mejoras: [] });
    const r = (await h('resistir_control').ejecutar({ atacante: 'Uta', objetivo: 'Muku Tenrō', tipo: 'ilusion' })) as { resultado: string };
    expect(r.resultado).toMatch(/Kaigan/);
    expect(muku.atrapado).toBe(0);
  });

  it('cambiar_inventario: recibe del catálogo, gasta munición y guarda la lista (normas 15)', async () => {
    const { h, registro, partida } = preparar({ inventario: ['Bandana Ninja'] });
    const r = await h('cambiar_inventario').ejecutar({ accion: 'recibir', objeto: 'kunai', cantidad: 1, motivo: 'se lo da su maestro' });
    expect(r).toMatchObject({ objeto: 'Kunai', quedan: expect.any(Number) });
    const total = (r as { quedan: number }).quedan;
    const g = await h('cambiar_inventario').ejecutar({ accion: 'gastar', objeto: 'Kunai', cantidad: 1, motivo: 'lo lanza' });
    expect(g).toMatchObject({ quedan: total - 1 });
    const datos = (partida.ficha as { datos: { inventario: unknown[] } }).datos;
    expect(datos.inventario[0]).toBe('Bandana Ninja');
    expect(registro.ficha.length).toBe(2);
    await expect(h('cambiar_inventario').ejecutar({ accion: 'gastar', objeto: 'Shuriken', cantidad: 1, motivo: 'x' })).rejects.toThrow(ErrorHerramienta);
    await expect(h('cambiar_inventario').ejecutar({ accion: 'recibir', objeto: 'Espada legendaria', cantidad: 1, motivo: 'x' })).rejects.toThrow('objetos.md');
  });
});

describe('armas por el motor (Ivan, 25-12-2026)', () => {
  const o = (nombre: string, categoria: string, tamano: number, municion = 1) => ({ nombre, categoria, tamano, municion });
  const sala = async (inventario: ReturnType<typeof o>[], especialidades: string[] = []) => {
    const x = preparar({ arboles: [{ arbol: 'Bukijutsu', documento: 'tecnicas-academia', ramas: [{ rama: 2, nivel: 2, mejoras: [] }], especialidades }], inventario });
    Object.assign(x.partida.ficha!, { atributos: { FUE: 50, DES: 75, CCK: 40, INT: 30 }, exp: 5000 });
    await x.h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await x.h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ren', miembros: 1, FUE: 50, DES: 50, CCK: 10, INT: 10, salud: 20, velocidad: 9, tenketsu: 9, sigilo: 9 }] });
    const c = x.estado.mision!.estado.combate as Combate;
    const [yo, ren] = [c.participantes.find((p) => p.esPJ)!, c.participantes.find((p) => p.nombre === 'Ren')!];
    const lleva = () => Object.fromEntries((x.partida.ficha!.datos as { inventario: { nombre: string; municion?: number }[] }).inventario.map((y) => [y.nombre, y.municion]));
    const usa = (id: string, objetos: string[], mas: object = {}) => x.h('usar_tecnica').ejecutar({ id, modo: 'activar', mejoras: [], extra: 0, motivo: 'x', objetos, ...mas });
    return { ...x, c, yo, ren, lleva, usa };
  };

  it('empuñar cuesta 0 de Chakra, no gasta el kunai y cada arma ataca una vez', async () => {
    const { usa, lleva, yo, c, h } = await sala([o('Kunai', 'arrojadizas', 1, 1), o('Katana', 'empunadas', 2)]);
    expect(await usa('BUKI001R', ['Kunai'])).toMatchObject({ coste: 0 });
    expect(lleva()).toMatchObject({ Kunai: 1 });
    await expect(usa('BUKI001R', ['Kunai'])).rejects.toThrow(/una sola vez por turno/);
    yo.efectos.push({ nombre: 'Desarmado', valor: 1, nivel: null, turnos: null });
    expect(await usa('BUKI001R', ['Katana'])).toMatchObject({ especialidades: expect.arrayContaining([expect.stringContaining('volver a empuñar')]) });
    expect(yo.acciones).toBe(3);
    expect(c.pendientes).toHaveLength(2);
    await expect(h('tecnica_npc').ejecutar({ npc: 'Ren', id: 'BUKI002R', mejoras: [], objetos: ['Hoz'] })).rejects.toThrow(/no se arroja/);
  });

  it('Kage Shuriken repite el lanzamiento y gasta otra vez', async () => {
    const { usa, lleva, c } = await sala([o('Shuriken', 'arrojadizas', 1, 5)], ['Kage Shuriken No Jutsu']);
    await expect(usa('BUKI202E', ['Shuriken'])).rejects.toThrow(/primero hay que hacer/);
    const uno = (await usa('BUKI002R', ['Shuriken'], { centro: '0, 1' })) as { efectos: string[] };
    expect(await usa('BUKI202E', ['Shuriken'])).toMatchObject({ efectos: uno.efectos });
    await expect(usa('BUKI202E', ['Shuriken'])).rejects.toThrow();
    expect(lleva()).toMatchObject({ Shuriken: 3 });
    expect(c.pendientes!.map((x) => x.tecnica.id)).toEqual(['BUKI002R', 'BUKI202E']);
    expect(c.pendientes![1]!.tecnica.tiro?.hacia).toEqual(c.pendientes![0]!.tecnica.tiro?.hacia);
  });

  it('Chakura Tō: 20 de Chakra por la ventaja, y solo con una', async () => {
    const { usa, h, lleva } = await sala([o('Katana', 'empunadas', 2)]);
    await expect(usa('BUKI001R', ['Katana'], { con: ['Chakura Tō:Sangrado'] })).rejects.toThrow(/Ninguna de esas armas/);
    await h('cambiar_inventario').ejecutar({ accion: 'recibir', objeto: 'Chakura Tō: Tantō', cantidad: 1, motivo: 'x' });
    expect(lleva()).toHaveProperty('Chakura Tō: Tantō');
    expect(await usa('BUKI001R', ['Tantō'], { con: ['Chakura Tō:Sangrado'] })).toMatchObject({ coste: 20 });
  });

  it('la ventaja que eligió en las ventanas se aplica aunque el narrador no la diga; Kage Shuriken repite su coste', async () => {
    const { usa, c, h } = await sala([o('Shuriken', 'arrojadizas', 1, 5)], ['Kage Shuriken No Jutsu']);
    await h('cambiar_inventario').ejecutar({ accion: 'recibir', objeto: 'Chakura Tō: Kunai', cantidad: 1, motivo: 'x' });
    const plan = { id: 'BUKI002R', nombre: 'Ataque Arrojadizo', apunta: true, objetos: ['Chakura Tō: Kunai'], hacia: { x: 0, y: 1 }, sombra: true as const, ventaja: 'Sangrado' };
    c.planPJ = { reacciones: [], acciones: [plan] };
    expect(describirPlan(c).join()).toMatch(/Chakura Tō:Sangrado.*repite en su sombra \(usar_tecnica BUKI202E/);
    expect(await usa('BUKI002R', ['Chakura Tō: Kunai'])).toMatchObject({ coste: 20 });
    expect(await usa('BUKI202E', ['Chakura Tō: Kunai'])).toMatchObject({ coste: 20 });
    expect(c.participantes.find((p) => p.esPJ)!.acciones).toBe(2);
  });

  it('un arma creada no está en el inventario; el Bō llega más lejos', async () => {
    const { usa, yo, ren, h } = await sala([o('Bō', 'empunadas', 2)]);
    await expect(usa('BUKI001R', ['Akehabai: Katana'])).rejects.toThrow(/no tiene activa/);
    yo.mantenidas.push({ id: 'CHIN102E', nombre: 'Akehabai', porTurno: 0 });
    await usa('BUKI001R', ['Akehabai: Katana']);
    expect(yo.ultima).toMatchObject({ arma: 'empuñada', armasDe: ['CHIN102E'] });
    await h('resolver_ataque').ejecutar({ atacante: 'Hinoka', objetivo: 'Ren', defensa: 'ninguna' });
    yo.pos = { x: 0, y: 0 };
    ren.pos = { x: 0, y: 3.5 };
    await usa('BUKI001R', ['Bō']);
    expect(await h('resolver_ataque').ejecutar({ atacante: 'Hinoka', objetivo: 'Ren', defensa: 'ninguna' })).toMatchObject({ receptor: 'Ren' });
  });

  it('Botiquín: gasta un uso y el turno', async () => {
    const { h, lleva, yo } = await sala([o('Botiquin', 'herramientas', 2, 5)]);
    yo.vida -= 50;
    expect(await h('herramienta').ejecutar({ accion: 'botiquin', personaje: 'Hinoka', para: 'vida' })).toMatchObject({ resumen: expect.stringContaining('recupera') });
    expect(lleva()).toMatchObject({ Botiquin: 4 });
    expect(yo.acciones).toBe(3);
  });
});

describe('Choque: una técnica que se lanza antes del ninjutsu (normas 13.7; Ivan, 25-12-2026)', () => {
  const dos = { mejoras: [0, 1] };
  const todas = [0, 1, 2, 3, 4, 5].map((indice) => ({ indice }));
  /** Ren abre con un Gōka Dan contra Hinoka, que contesta en la respuesta siguiente. */
  const pelea = async (especialidades: string[] = [], suTecnica = 'KATO003R') => {
    vi.spyOn(Math, 'random').mockReturnValue(0.45);
    const r: RespuestaEnCurso = { id: 'r1', cerrar: false, cerrado: false };
    const ramas = [1, 2, 3].map((rama) => ({ rama, nivel: 3, mejoras: todas }));
    const x = preparar({ inventario: [], arboles: [{ arbol: 'Defensivo', documento: 'tecnicas-academia', ramas, especialidades }, { arbol: 'Katon', documento: 'elemento-katon', ramas, especialidades: [] }] }, r);
    Object.assign(x.partida.ficha!, { atributos: { FUE: 75, DES: 75, CCK: 75, INT: 75 }, exp: 20000, cuerpo: { salud: 30, velocidad: 20, tenketsu: 60, sigilo: 20 } });
    await x.h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await x.h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ren', miembros: 1, FUE: 75, DES: 75, CCK: 75, INT: 75, salud: 60, velocidad: 20, tenketsu: 60, sigilo: 20 }] });
    const c = x.estado.mision!.estado.combate as Combate;
    for (const p of c.participantes) p.vida = p.vidaMax = p.chakra = p.chakraMax = 5000;
    await x.h('tecnica_npc').ejecutar({ npc: 'Ren', id: suTecnica, ...dos });
    Object.assign(r, { id: 'r2', cerrar: true, cerrado: false });
    const usa = (id: string, mas: object = { reaccion: true }) => x.h('usar_tecnica').ejecutar({ id, modo: 'activar', extra: 0, motivo: 'chocar', ...dos, ...mas });
    const choca = () => x.h('resolver_ataque').ejecutar({ atacante: 'Ren', objetivo: 'Hinoka', defensa: 'choque' });
    return { ...x, r, usa, choca, yo: c.participantes.find((p) => p.esPJ)! };
  };

  it('sin Choque se rechaza antes de cobrar; con él, el pulso espera al jugador y refuerza en su mensaje siguiente', async () => {
    const { yo, usa, choca, r, ctx } = await pelea();
    await expect(usa('KATO001R')).rejects.toThrow(/lanza antes Choque/);
    expect(yo.chakra).toBe(5000);
    await usa('DEFE003R');
    await usa('KATO001R');
    expect(yo.acciones).toBe(2);
    expect(await choca()).toMatchObject({ daño: 0, resumen: expect.stringMatching(/Hinoka va perdiendo por 55/) });
    expect(await cerrarAlTerminar(ctx)).toBeNull();

    Object.assign(r, { id: 'r3', cerrar: true, cerrado: false });
    await expect(usa('KATO001R', { mejoras: [], reaccion: true })).rejects.toThrow(/con mejoras de Daño/);
    expect(await usa('KATO001R')).toMatchObject({ especialidades: [expect.stringMatching(/va perdiendo por 47/)] });
    expect(yo.acciones).toBe(1);
    expect(await cerrarAlTerminar(ctx)).toBeNull();

    // No lo refuerza más: recibe lo que sobra.
    Object.assign(r, { id: 'r4', cerrar: true, cerrado: false });
    expect(await cerrarAlTerminar(ctx)).toMatch(/KATO003R/);
    expect(await choca()).toMatchObject({ receptor: 'Hinoka', daño: 47 });
  });

  it('un golpe solo lo para un ninjutsu con Kōgeki Sakidori, que llega al combate desde la ficha', async () => {
    const sin = await pelea([], 'TAIJ002R');
    await sin.usa('DEFE003R');
    await expect(sin.usa('KATO001R')).rejects.toThrow(/Kōgeki Sakidori/);
    const con = await pelea(['Kōgeki Sakidori'], 'TAIJ002R');
    await con.usa('DEFE003R');
    await con.usa('KATO001R');
    // Al instante y sin las mejoras de Choque: 8 contra lo suyo.
    expect(await con.choca()).toMatchObject({ receptor: 'Hinoka', resumen: expect.stringMatching(/Hōenka No Jutsu \(8\)/) });
  });

  it('el plan de las ventanas exige Choque y se lo da al narrador delante', async () => {
    const { estado } = await pelea();
    const c = estado.mision!.estado.combate as Combate;
    const ataque = panelCombate(c).ataques[0]!.id;
    const lanza = { id: 'KATO001R', nombre: 'Hōenka No Jutsu', apunta: false, choca: true as const };
    const reacciones = [{ ataque, defensa: 'tecnica' as const, lanza }];
    expect(planearPJ(c, { reacciones })).toMatchObject({ motivo: expect.stringMatching(/antes Choque/) });
    expect(planearPJ(c, { reacciones, acciones: [{ id: 'DEFE003R', nombre: 'Choque', apunta: false }] })).not.toHaveProperty('motivo');
    expect(describirPlan(c)?.join(' ')).toMatch(/antes lanza Choque.*después se defiende con Hōenka/);
  });
});

describe('Las especialidades llegan al combate desde la ficha (25-12-2026)', () => {
  // Las que se miran por su ID en el archivo de su mecánica, sin regla en REGLAS_ESPECIALIDAD: antes se perdían al empezar.
  const POR_ID = ['BUKI203E', 'BUKI301E', 'BUKI302E', 'BUKI303E', 'DEFE103E', 'FUUT103E', 'SUIT103E', 'SUIT201E', 'SUIT203E', 'SUIT302E', 'HOSH102E', 'HOZU301E', 'NARA102E', 'SARU202E', 'TERU102E', 'TERU203E', 'UCHI102E', 'UCHI103E', 'YUKI201E', 'YUKI202E', 'HEIZ201E', 'JIKI101E', 'AKIZ202E', 'FUNA203E'];
  const RIVAL = { miembros: 1, FUE: 30, DES: 30, CCK: 30, INT: 30, salud: 60, velocidad: 20, tenketsu: 40, sigilo: 10 };
  const DE_ACADEMIA = ['Defensivo', 'Bukijutsu'];
  const entrar = async (especialidades: string[], inventario: object[] = []) => {
    const x = preparar({ inventario, arboles: DE_ACADEMIA.map((arbol) => ({ arbol, documento: 'tecnicas-academia', ramas: [], especialidades })) });
    await x.h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await x.h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ren', ...RIVAL }] });
    iniciativas(x.estado, { Ren: 1, Hinoka: 30 });
    const c = x.estado.mision!.estado.combate as Combate;
    return { ...x, c, yo: c.participantes.find((p) => p.esPJ)! };
  };

  it('las del PJ, todas', async () => {
    const indice = await tecnicasPJ(rutaDocs);
    for (const id of POR_ID) {
      const t = indice.get(id)!;
      const documento = t.documento.replace('.md', '');
      const x = preparar({ inventario: [], arboles: [{ arbol: documento === 'tecnicas-academia' ? t.lugar.split('›')[1]!.trim() : documento, documento, ramas: [], especialidades: [t.nombre] }] });
      await x.h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
      await x.h('empezar_combate').ejecutar({ rivales: [{ nombre: 'Ren', ...RIVAL }] });
      const yo = (x.estado.mision!.estado.combate as Combate).participantes.find((p) => p.esPJ)!;
      expect(yo.especialidades, `${id} ${t.nombre}`).toContain(id);
    }
  });

  it('las de un NPC, por ID o por nombre, sin confundirlas con parte de otro', async () => {
    const indice = await tecnicasPJ(rutaDocs);
    for (const id of POR_ID) expect(await especialidadesDeNPC({ tecnicas: `Domina\n${indice.get(id)!.nombre}.` }, rutaDocs), id).toContain(id);
    expect(await especialidadesDeNPC({ tecnicas: ['NARA102E'] }, rutaDocs)).toEqual(['NARA102E']);
    // «Yūgō» (FUNA303E) es otra; aquí solo está Same No Yūgō.
    expect(await especialidadesDeNPC({ tecnicas: ['Same No Yūgō'] }, rutaDocs)).toEqual(['HOSH102E']);
  });

  it('Kawamawari no gasta movimiento, y Shunkan Riyō y Senryaku No Ura ahorran acciones', async () => {
    const k = await entrar(['Kawamawari']);
    await k.h('usar_tecnica').ejecutar({ id: 'DEFE001R', modo: 'activar', mejoras: [], extra: 0, motivo: 'esquivar' });
    await k.h('tecnica_npc').ejecutar({ npc: 'Ren', id: 'TAIJ001R', mejoras: [] });
    expect(await k.h('resolver_ataque').ejecutar({ atacante: 'Ren', objetivo: 'Hinoka', defensa: 'esquiva' })).toMatchObject({ daño: 0, resumen: expect.stringMatching(/sin moverse del sitio/) });
    expect(k.yo.defendidos ?? 0).toBe(0);

    const botiquin = [{ nombre: 'Botiquin', categoria: 'herramientas', tamano: 2, municion: 5 }];
    const s = await entrar(['Shunkan Riyō'], botiquin);
    s.yo.vida = 50;
    await s.h('herramienta').ejecutar({ accion: 'botiquin', personaje: 'Hinoka', para: 'vida' });
    expect(s.yo.acciones).toBe(1);
    const sin = await entrar([], botiquin);
    sin.yo.vida = 50;
    await sin.h('herramienta').ejecutar({ accion: 'botiquin', personaje: 'Hinoka', para: 'vida' });
    expect(sin.yo.acciones).toBe(3);

    expect(accionesParaTrampa((await entrar(['Senryaku No Ura'])).yo)).toBe(2);
  });
});
