import { describe, expect, it } from 'vitest';

import { ErrorHerramienta, type Herramienta } from '../claude.js';
import type { PartidaCargada } from '../datos.js';
import type { CambiosFicha, ContextoSesion, DatosSesion, MisionSesion, NpcSesion } from '../datos-sesion.js';
import { herramientasSesion } from './sesion.js';

/** Datos de la sesión en memoria, para probar las herramientas sin Neon. */
export function sesionFalsa() {
  const registro = {
    ficha: [] as CambiosFicha[],
    misionesTerminadas: [] as { resultado: string; ficha: CambiosFicha; contador: number }[],
    historia: [] as string[],
    partida: [] as Record<string, unknown>[],
  };
  let n = 0;
  const sesion: DatosSesion = {
    contexto: async () => ({ mision: null, npcs: [], historia: [], marcaBingo: 0 }),
    empezarMision: async (_p, tipo, rango): Promise<MisionSesion> => ({ id: `m${++n}`, tipo, rangoInicial: rango, rangoFinal: rango, estado: {} }),
    actualizarMision: async () => {},
    terminarMision: async (_p, _m, fin) => {
      registro.misionesTerminadas.push({ resultado: fin.resultado, ficha: fin.ficha, contador: fin.contadorAprendizaje });
    },
    actualizarFicha: async (_p, c) => {
      registro.ficha.push(c);
    },
    actualizarPartida: async (_p, c) => {
      registro.partida.push(c);
    },
    guardarNpc: async (_p, npc): Promise<NpcSesion> => ({ id: `npc${++n}`, ...npc }),
    actualizarNpc: async () => {},
    anotarHistoria: async (_p, _f, r) => {
      registro.historia.push(r);
    },
  };
  return { sesion, registro };
}

function preparar() {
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
      datos: { inventario: [] },
    } as never,
  };
  const estado: ContextoSesion = { mision: null, npcs: [], historia: [], marcaBingo: 0 };
  const herramientas = herramientasSesion({ sesion, partida, estado });
  const h = (nombre: string) => herramientas.find((x) => x.definicion.name === nombre) as Herramienta;
  return { h, registro, partida, estado };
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
    const { h, registro, partida } = preparar();
    Object.assign(partida.ficha!, { vidaActual: 40, chakraActual: 10 });
    await expect(h('empezar_mision').ejecutar({ tipo: 'NORMAL', rango: 'D' })).rejects.toThrow(/academia/);
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await expect(h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' })).rejects.toThrow(/una a la vez/);
    await expect(h('cambiar_rango_mision').ejecutar({ rango: 'C', motivo: 'x' })).rejects.toThrow(/siempre de rango E/);
    await expect(h('terminar_mision').ejecutar({ resultado: 'fracaso', resumen: '' })).rejects.toThrow(/no se puede fracasar/);
    const r = (await h('terminar_mision').ejecutar({ resultado: 'exito', resumen: 'Se graduó.' })) as Record<string, unknown>;
    expect(r).toMatchObject({ rangoFinal: 'E', recompensa: { exp: 50, ryos: 450 }, nuevoRango: 'Genin', subeDeNivel: 2 });
    const fin = registro.misionesTerminadas[0]!;
    expect(fin.ficha).toMatchObject({ exp: 50, ryos: 1950, rango: 'GENIN', pendientes: { atributo: 15, cuerpo: 1, ramaGratis: 1 } });
    expect(fin.ficha.datos!.inventario).toEqual(['Bandana Ninja', 'Porta-Kunais', 'Porta-Utilidades Ninja']);
    // Normas 13.10: al terminar la misión se recuperan todos los PV y el Chakra.
    expect(fin.ficha).toMatchObject({ vidaActual: 195, chakraActual: 220 });
    // La de academia no cuenta para el aprendizaje (normas 11).
    expect(fin.contador).toBe(0);
    expect(registro.historia).toContain('Se graduó.');
    expect(partida.misionActiva).toBeNull();
    // Ya no se repite.
    await expect(h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' })).rejects.toThrow(/solo se hace una vez/);
  });

  it('misión normal fracasada: la mitad y cuenta para el aprendizaje (normas 4.2 y 11)', async () => {
    const { h, registro, partida } = preparar();
    (partida.ficha as { rango: string }).rango = 'GENIN';
    await h('empezar_mision').ejecutar({ tipo: 'NORMAL', rango: 'D' });
    await h('cambiar_rango_mision').ejecutar({ rango: 'C', motivo: 'aparecen ninjas renegados' });
    const r = (await h('terminar_mision').ejecutar({ resultado: 'fracaso', resumen: '' })) as Record<string, unknown>;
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

  it('muerte_del_pj solo con el PJ inconsciente (normas 13.2)', async () => {
    const { h, registro } = preparar();
    await expect(h('muerte_del_pj').ejecutar({ causa: 'x' })).rejects.toThrow(ErrorHerramienta);
    await h('cambiar_vida_chakra').ejecutar({ vida: -999, chakra: 0, motivo: 'golpe' });
    expect(await h('muerte_del_pj').ejecutar({ causa: 'estocada' })).toMatchObject({ muerto: true });
    expect(registro.partida).toContainEqual({ terminada: true });
  });

  it('NPC: Vínculo inicial por papel y máximo 10 de cambio por misión (normas 16.1)', async () => {
    const { h } = preparar();
    await h('empezar_mision').ejecutar({ tipo: 'ACADEMIA', rango: 'E' });
    await expect(
      h('guardar_npc').ejecutar({ nombre: 'Kaito', papel: 'maestro_equipo', rango: 'CHUNIN', descripcion: 'x', notas: '' }),
    ).rejects.toThrow(/Jōnin como mínimo/);
    expect(await h('guardar_npc').ejecutar({ nombre: 'Ren', papel: 'companero_equipo', rango: 'ACADEMIA', descripcion: 'Rival', notas: '' })).toMatchObject({ vinculo: 5 });
    await expect(h('cambiar_vinculo').ejecutar({ nombre: 'Nadie', cambio: 3, motivo: 'x' })).rejects.toThrow(/guardar_npc/);
    expect(await h('cambiar_vinculo').ejecutar({ nombre: 'ren', cambio: 8, motivo: 'le salvó' })).toMatchObject({ vinculo: 13 });
    const r = await h('cambiar_vinculo').ejecutar({ nombre: 'Ren', cambio: 8, motivo: 'otra vez' });
    expect(r).toMatchObject({ vinculo: 15 });
    expect(r).toHaveProperty('recorte');
  });

  it('cambiar_bingo: tope de +10 para Academia (normas 9.3)', async () => {
    const { h } = preparar();
    expect(await h('cambiar_bingo').ejecutar({ cambio: 25, motivo: 'salva a la aldea', muyGrave: false })).toMatchObject({ bingo: 10, nota: expect.any(String) });
  });
});
