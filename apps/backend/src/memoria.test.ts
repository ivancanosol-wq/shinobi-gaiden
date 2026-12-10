import { describe, expect, it } from 'vitest';

import {
  diarioParaNarrador,
  hechosParaNarrador,
  lineaCorta,
  pedidoAntecedentes,
  tocaRehacerAntecedentes,
  type MisionDiario,
} from './memoria.js';

const mision = (n: number): MisionDiario => ({
  titulo: `misión D`,
  fechaMundo: `día ${n}`,
  resultado: 'exito',
  resumen: `Resumen de la misión ${n}. Detalle largo que solo se lee si es reciente.`,
  notasSecretas: `secreto ${n}`,
});

describe('memoria que envejece', () => {
  it('lineaCorta: primera frase, y recorta si es larga', () => {
    expect(lineaCorta('Uno. Dos.')).toBe('Uno.');
    expect(lineaCorta('a'.repeat(300), 20)).toHaveLength(20);
  });

  it('con pocas misiones: la última entera (con su secreto) y las demás en una línea', () => {
    const t = diarioParaNarrador([mision(1), mision(2), mision(3)], null);
    expect(t).toContain('1. día 1, misión D (exito): Resumen de la misión 1.\n');
    expect(t).not.toContain('secreto 1');
    expect(t).toContain('(última) día 3, misión D (exito): Resumen de la misión 3. Detalle largo');
    expect(t).toContain('[Secreto: secreto 3]');
  });

  it('las misiones viejas van en los antecedentes; las que aún no entran, en una línea', () => {
    const diario = Array.from({ length: 12 }, (_, i) => mision(i + 1));
    const t = diarioParaNarrador(diario, { texto: 'Pasó todo esto.', hasta: 5 });
    expect(t.startsWith('Antecedentes (misiones 1 a 5): Pasó todo esto.')).toBe(true);
    expect(t).not.toContain('Resumen de la misión 3.');
    expect(t).toContain('6. día 6');
    expect(t).toContain('7. día 7');
    expect(t).toContain('12. (última) día 12');
  });

  it('se rehacen cada cinco misiones viejas', () => {
    expect(tocaRehacerAntecedentes(9, null)).toBe(false); // 4 viejas
    expect(tocaRehacerAntecedentes(10, null)).toBe(true); // 5 viejas
    expect(tocaRehacerAntecedentes(14, { texto: 'x', hasta: 5 })).toBe(false); // 9 viejas, 4 nuevas
    expect(tocaRehacerAntecedentes(15, { texto: 'x', hasta: 5 })).toBe(true);
    const p = pedidoAntecedentes(Array.from({ length: 15 }, (_, i) => mision(i + 1)), { texto: 'Antes.', hasta: 5 });
    expect(p.hasta).toBe(10);
    expect(p.texto).toContain('Antes.');
    expect(p.texto).toContain('6. día 6');
    expect(p.texto).not.toContain('11. día 11');
  });

  it('hechos de un NPC: los 5 últimos enteros, los anteriores en una línea', () => {
    const hechos = Array.from({ length: 7 }, (_, i) => ({ fechaMundo: `día ${i + 1}`, resumen: `Hecho ${i + 1}. Con detalle.` }));
    const r = hechosParaNarrador(hechos);
    expect(r[0]).toBe('día 1: Hecho 1.');
    expect(r[6]).toBe('día 7: Hecho 7. Con detalle.');
  });
});
