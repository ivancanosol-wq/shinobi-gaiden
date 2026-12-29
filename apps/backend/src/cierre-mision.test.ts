import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { recordatorio, textoHistoria } from './chat.js';
import type { ContextoSesion, DatosSesion } from './datos-sesion.js';
import type { PartidaCargada } from './datos.js';
import { herramientasSesion } from './herramientas/sesion.js';
import { RECORDATORIO_CIERRE, RECORDATORIO_RITMO } from './prompts.js';

/** Cerrar la misión al llegar a su final, sin esperar a que lo pida el jugador (normas 1.7; Ivan, 29-12-2026). */
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));

function sala() {
  const sesion = new Proxy({}, { get: (_o, k) => async (...a: unknown[]) => (k === 'empezarMision' ? { id: 'm1', tipo: a[1], rangoInicial: a[2], rangoFinal: a[2], estado: {} } : { id: 'x' }) }) as DatosSesion;
  const ficha = { nombre: 'Kon Inuzuka', aldea: 'KONOHA', clan: 'Inuzuka', rango: 'GENIN', exp: 0, ryos: 0, bingo: 0, vidaActual: 100, chakraActual: 100, datos: { arboles: [], inventario: [] } };
  const partida = { id: 'p1', contadorAprendizaje: 0, diaMundo: 1, estacionMundo: 'PRIMAVERA', anioMundo: 100, misionActiva: null, borradorCreacion: null, ficha } as unknown as PartidaCargada;
  const estado: ContextoSesion = { mision: null, npcs: [], diario: [], historia: [], marcaBingo: 0, antecedentes: null };
  const hs = herramientasSesion({ sesion, partida, estado, rutaDocs });
  const empezar = hs.find((x) => x.definicion.name === 'empezar_mision')!;
  return { estado, empezar };
}

describe('objetivo y final de la misión', () => {
  it('empezar_mision los pide y los guarda; vuelven en la misión cada turno', async () => {
    const { estado, empezar } = sala();
    expect((empezar.definicion.input_schema as { required: string[] }).required).toEqual(['tipo', 'rango', 'objetivo', 'final']);
    await empezar.ejecutar({ tipo: 'NORMAL', rango: 'D', objetivo: 'pasar la prueba de Naoki', final: 'cuando consigan el cascabel o se ponga el sol' });
    const historia = estado.mision!.estado.historia;
    expect(historia).toEqual({ objetivo: 'pasar la prueba de Naoki', final: 'cuando consigan el cascabel o se ponga el sol' });
    expect(textoHistoria(historia)).toBe('\nObjetivo: pasar la prueba de Naoki\nTermina cuando: cuando consigan el cascabel o se ponga el sol');
  });

  it('el recordatorio de cierre va con misión en curso y fuera de combate', () => {
    expect(RECORDATORIO_CIERRE).toContain('terminar_mision');
    expect(recordatorio(null)).toBe(RECORDATORIO_RITMO);
    expect(recordatorio({ estado: {} })).toBe(`${RECORDATORIO_RITMO}\n\n${RECORDATORIO_CIERRE}`);
    expect(recordatorio({ estado: { combate: {} } })).toBe(RECORDATORIO_RITMO);
  });
});
