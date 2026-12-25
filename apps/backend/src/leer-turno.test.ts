import type Anthropic from '@anthropic-ai/sdk';
import type { PanelCombate } from '@shinobi/motor';
import { describe, expect, it, vi } from 'vitest';

import { contenidoTurno, ESQUEMA_TURNO, leerTurno, rellenarFormulario, type TurnoLeido } from './leer-turno.js';
import { crearRedactor } from './redactor.js';
import type { OpcionesDeTurno } from './tecnicas-combate.js';

const opciones: OpcionesDeTurno = {
  tecnicas: [
    { id: 'KATO001R', nombre: 'Hōenka No Jutsu', arbol: 'Katon', chakra: 10, apunta: true, mejoras: [{ indice: 2, nombre: 'Llama Larga', efecto: '5 de Rango', nivel: 'CERO', chakra: 5 }, { indice: 2, nombre: 'Prestada', efecto: 'x', nivel: 'CERO', chakra: 5, de: 'Otra' }] },
    { id: 'BUKI002R', nombre: 'Ataque Arrojadizo', arbol: 'Bukijutsu', chakra: 0, apunta: true, herramientas: true, recta: true, maximoArmas: 2 },
    { id: 'CLAVADA:detonar:3', nombre: 'Detonar Kunai con Sello explosivo (n.º 3)', arbol: 'Armas clavadas', chakra: 0, apunta: false },
    { id: 'DOTO001R', nombre: 'Muro', arbol: 'Doton', chakra: 10, apunta: false, variantes: [{ nombre: 'Alto', chakra: 10, apunta: false }, { nombre: 'Ancho', chakra: 10, apunta: false }] },
    { id: 'TAIJ001R', nombre: 'Golpe Rápido', arbol: 'Taijutsu', chakra: 5, apunta: false, motivo: 'En cooldown.' },
  ],
  herramientas: [{ nombre: 'Kunai', cantidad: 5, arroja: true, arma: true }, { nombre: 'Sello explosivo', cantidad: 2, arroja: false }],
  ata: { atadas: [], especialidades: [] },
};
const panel = {
  turno: 2,
  luchadores: [{ nombre: 'Kenta', bando: 'pj' }, { nombre: 'Ren', bando: 'rival' }],
  ataques: [
    { id: 7, de: 'Ren', tecnica: 'Karyūdan', sinEsquiva: null },
    { id: 8, de: 'Ren', tecnica: 'Kunai', sinEsquiva: 'Estás inmovilizado.' },
  ],
  defensa: { bloqueo: null },
  mapa: { elementos: [], sombras: [], tu: { x: 0, y: 0, segundos: 3 }, posiciones: [{ nombre: 'Ren', bando: 'rival', x: 0, y: 9 }] },
  avisos: [],
  contraTi: [],
} as unknown as PanelCombate;
const t = (codigo: string, mas: object = {}) => ({ codigo, orden: 0, texto: '', parecidas: [], variante: '', mejoras: [], objetos: [], cantidad: 0, hacia: '', ...mas });
const leido = (mas: Partial<TurnoLeido>): TurnoLeido => ({ reacciones: [{ ataque: 7, orden: 0, defensa: 'ninguna', tecnica: [] }, { ataque: 8, orden: 0, defensa: 'ninguna', tecnica: [] }], acciones: [], mover: 'no', orden_mover: 0, ...mas });

describe('declarar el turno escribiendo (Ivan, 22-12-2026)', () => {
  it('a Haiku solo le llegan códigos, lo que lleva y los ataques', () => {
    const x = contenidoTurno('Le tiro fuego', opciones, panel);
    expect(x).toContain('KATO001R · Hōenka No Jutsu (Katon) · mejoras: M2 Llama Larga / P2 Prestada');
    expect(x).toContain('variantes: Alto / Ancho');
    expect(x).toContain('7 · Ren lanza Karyūdan');
    expect(x).toContain('<mensaje_del_jugador>\nLe tiro fuego\n');
  });
  it('Kage Shuriken y la ventaja de la Chakura Tō, solo si puede (Ivan, 25-12-2026)', () => {
    const o: OpcionesDeTurno = { ...opciones, tecnicas: opciones.tecnicas.map((x) => (x.id === 'BUKI002R' ? { ...x, sombra: { maximo: 2 } } : x)), herramientas: [{ nombre: 'Kunai', cantidad: 5, arroja: true, arma: true, peso: 1, ventajas: ['Daño', 'Sangrado'] }] };
    const lee = (cuantos: number, mas: object) => rellenarFormulario(leido({ acciones: [t('BUKI002R', { objetos: [{ nombre: 'Kunai', cuantos }], ...mas })] }), o, panel).acciones[0];
    expect(lee(1, { sombra: true, ventaja: 'sangrado' })).toMatchObject({ sombra: true, ventaja: 'Sangrado' });
    expect(lee(2, { sombra: true })).not.toHaveProperty('sombra');
    expect(lee(1, { ventaja: 'Lesión' })).not.toHaveProperty('ventaja');
  });
  it('esperar a un segundo, solo en los combates segundo a segundo (Ivan, 25-12-2026)', () => {
    const lee = (segundo: number, p: PanelCombate) => rellenarFormulario(leido({ acciones: [t('BUKI002R', { objetos: [{ nombre: 'Kunai', cuantos: 1 }], segundo })] }), opciones, p).acciones[0];
    const conOrden = { ...panel, orden: ['Ren', 'Kenta'], ataques: panel.ataques!.map((a) => ({ ...a, segundo: 2 })) } as PanelCombate;
    expect(lee(2, conOrden)).toMatchObject({ segundo: 2 });
    for (const x of [lee(0, conOrden), lee(1, conOrden), lee(4, conOrden), lee(2, panel)]) expect(x).not.toHaveProperty('segundo');
    expect(contenidoTurno('Espero y le tiro un kunai', opciones, conOrden)).toContain('Ren lanza Karyūdan, en el segundo 2');
  });
  it('rellena reacciones, técnicas con sus sugerencias y cuándo se mueve', () => {
    const r = rellenarFormulario(
      leido({
        reacciones: [{ ataque: 7, orden: 0, defensa: 'tecnica', tecnica: [t('DOTO001R', { variante: 'alto' })] }, { ataque: 8, orden: 0, defensa: 'bloqueo', tecnica: [] }],
        acciones: [t('KATO001R', { mejoras: ['P2', 'M9'], hacia: 'ren' }), t('BUKI002R', { objetos: [{ nombre: 'kunai', cuantos: 4 }, { nombre: 'Katana', cuantos: 1 }] })],
        mover: 'despues',
      }),
      opciones,
      panel,
    );
    expect(r).toEqual({
      reacciones: [{ ataque: 7, defensa: 'tecnica', lanza: { id: 'DOTO001R', nombre: 'Muro', apunta: false, variante: 'Alto' } }, { ataque: 8, defensa: 'bloqueo' }],
      acciones: [
        { id: 'KATO001R', nombre: 'Hōenka No Jutsu', apunta: true, mejoras: [{ indice: 2, nombre: 'Prestada', de: 'Otra' }], hacia: { x: 0, y: 9 } },
        // Las que puede arrojar a la vez, y solo lo que lleva.
        { id: 'BUKI002R', nombre: 'Ataque Arrojadizo', apunta: true, objetos: ['Kunai', 'Kunai'] },
      ],
      cuando: 'despues',
      orden: ['ataque7', 'ataque8', 'accion0', 'accion1', 'mover'],
      sinReaccion: [],
    });
  });
  it('lo que no tiene, no puede o no ha dicho se pregunta, en su sitio', () => {
    const r = rellenarFormulario(
      leido({
        reacciones: [{ ataque: 8, orden: 0, defensa: 'esquiva', tecnica: [] }, { ataque: 99, orden: 0, defensa: 'esquiva', tecnica: [] }],
        acciones: [t('', { texto: 'la bola gigante', parecidas: ['KATO001R', 'NADA'] }), t('KATO001R'), t('SUIT001R'), t('TAIJ001R')],
      }),
      opciones,
      panel,
    );
    expect(r.reacciones).toEqual([]);
    expect(r.sinReaccion).toEqual([{ ataque: 7, parecidas: [] }, { ataque: 8, duda: 'No puedes esquivarlo: Estás inmovilizado.', parecidas: [] }]);
    expect(r.acciones).toEqual([
      { duda: 'No tengo claro qué técnica es «la bola gigante».', parecidas: ['KATO001R'] },
      { id: 'KATO001R', nombre: 'Hōenka No Jutsu', apunta: true },
      { duda: 'No tengo claro qué técnica usas.', parecidas: [] },
      { duda: 'Golpe Rápido: En cooldown.', parecidas: [] },
    ]);
    const conDuda = rellenarFormulario(leido({ reacciones: [{ ataque: 7, orden: 0, defensa: 'tecnica', tecnica: [t('', { texto: 'un muro', parecidas: ['doto001r'] })] }] }), opciones, panel);
    expect(conDuda.sinReaccion[0]).toEqual({ ataque: 7, duda: 'No tengo claro qué técnica es «un muro».', parecidas: ['DOTO001R'] });
    const quieto = { ...panel, mapa: { ...panel.mapa!, tu: { ...panel.mapa!.tu!, motivo: 'Estás atrapado.' } } };
    const q = rellenarFormulario(leido({ mover: 'antes' }), opciones, quieto);
    expect(q.cuando).toBeUndefined();
    expect(q.sinMover).toBe('No puedes moverte: Estás atrapado.');
  });
  it('sello que se queda clavado, atarlo y detonar otro que ya estaba', () => {
    const r = rellenarFormulario(
      leido({ acciones: [t('BUKI002R', { objetos: [{ nombre: 'Kunai', cuantos: 1 }, { nombre: 'sello explosivo', cuantos: 1 }], sello: 'clavado' }), t('clavada:DETONAR:3')] }),
      opciones,
      panel,
    );
    expect(r.acciones).toEqual([
      { id: 'BUKI002R', nombre: 'Ataque Arrojadizo', apunta: true, objetos: ['Kunai', 'Sello explosivo'], atar: 1, sello: 'clavado' },
      { id: 'CLAVADA:detonar:3', nombre: 'Detonar Kunai con Sello explosivo (n.º 3)', apunta: false },
    ]);
  });
  it('el orden en que lo escribe', () => {
    const r = rellenarFormulario(leido({ reacciones: [{ ataque: 7, orden: 3, defensa: 'esquiva', tecnica: [] }], acciones: [t('KATO001R', { orden: 2 })], mover: 'antes', orden_mover: 1 }), opciones, panel);
    expect(r.orden).toEqual(['mover', 'accion0', 'ataque7']);
  });
  it('la petición: Haiku, esfuerzo bajo, sin fallbacks (no los admite) y con límite de tiempo', async () => {
    const create = vi.fn(async (..._args: unknown[]) => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(leido({})) }], usage: { input_tokens: 900, output_tokens: 80 } }));
    const r = await leerTurno(crearRedactor({ beta: { messages: { create } } } as unknown as Anthropic), 'Aguanto', opciones, panel);
    expect(r.lectura.reacciones).toHaveLength(2);
    const [pet, extra] = create.mock.calls[0]!;
    expect(pet).toMatchObject({ model: 'claude-haiku-5-5', output_config: { effort: 'low', format: { type: 'json_schema', schema: ESQUEMA_TURNO } } });
    expect(pet).not.toHaveProperty('fallbacks');
    expect(pet).not.toHaveProperty('betas');
    expect(extra).toEqual({ timeout: 20_000, maxRetries: 0 });
  });
});
