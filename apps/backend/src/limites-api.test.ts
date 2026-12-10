import { describe, expect, it } from 'vitest';

import { herramientasNarrador, MAX_STRICT } from './chat.js';
import { leerDocumento, leerNorma, leerTecnica } from './herramientas/documentos.js';
import { herramientasSesion } from './herramientas/sesion.js';

/** Parámetros que no están en «required» (la API cuenta todos los de las herramientas strict). */
function opcionales(s: unknown): number {
  const o = (s ?? {}) as { type?: string; properties?: Record<string, unknown>; required?: string[]; items?: unknown };
  let n = 0;
  if (o.type === 'object' && o.properties) {
    const req = new Set(o.required ?? []);
    for (const [k, v] of Object.entries(o.properties)) n += (req.has(k) ? 0 : 1) + opcionales(v);
  }
  if (o.items) n += opcionales(o.items);
  return n;
}

describe('límites de la API en la petición del narrador', () => {
  it('como mucho 20 herramientas strict y 24 parámetros opcionales (si no, 400 y no contesta)', () => {
    const lista = herramientasNarrador([
      ...herramientasSesion({ sesion: {} as never, partida: {} as never, estado: {} as never, rutaDocs: '/docs' }),
      leerNorma('/docs', 'normas-juego-shinobi.md'),
      leerDocumento('/docs', { narrador: true }),
      leerTecnica('/docs'),
    ]);
    const strict = lista.filter((h) => h.definicion.strict);
    expect(strict.length).toBeLessThanOrEqual(MAX_STRICT);
    expect(strict.reduce((n, h) => n + opcionales(h.definicion.input_schema), 0)).toBeLessThanOrEqual(24);
  });
});
