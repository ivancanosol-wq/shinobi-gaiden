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

/** Nodos del esquema (cada propiedad, elemento y el propio objeto): mide el tamaño de la gramática. */
function nodos(s: unknown): number {
  const o = (s ?? {}) as { properties?: Record<string, unknown>; items?: unknown; anyOf?: unknown[] };
  let n = 1;
  for (const v of Object.values(o.properties ?? {})) n += nodos(v);
  if (o.items) n += nodos(o.items);
  for (const v of o.anyOf ?? []) n += nodos(v);
  return n;
}

describe('límites de la API en la petición del narrador', () => {
  for (const fase of ['fuera', 'combate'] as const) {
    it(`${fase}: como mucho 20 strict, 24 opcionales y una gramática pequeña (si no, 400 y no contesta)`, () => {
      const lista = herramientasNarrador(
        [
          ...herramientasSesion({ sesion: {} as never, partida: {} as never, estado: {} as never, rutaDocs: '/docs' }),
          leerNorma('/docs', 'normas-juego-shinobi.md'),
          leerDocumento('/docs', { narrador: true }),
          leerTecnica('/docs'),
        ],
        fase,
      );
      const strict = lista.filter((h) => h.definicion.strict);
      expect(strict.length).toBeLessThanOrEqual(MAX_STRICT);
      expect(strict.reduce((n, h) => n + opcionales(h.definicion.input_schema), 0)).toBeLessThanOrEqual(24);
      // «The compiled grammar is too large» (12-12-2026) con 109 nodos de esquema en strict.
      expect(strict.reduce((n, h) => n + nodos(h.definicion.input_schema), 0)).toBeLessThanOrEqual(60);
      const nombres = lista.map((h) => h.definicion.name);
      if (fase === 'fuera') {
        expect(nombres).toContain('empezar_combate');
        expect(nombres).not.toContain('resolver_ataque');
      } else {
        expect(nombres).toContain('resolver_ataque');
        expect(nombres).toContain('terminar_mision');
        expect(nombres).not.toContain('empezar_combate');
      }
    });
  }
});
