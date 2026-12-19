import { describe, expect, it } from 'vitest';

import { cambiosDeTexto, contextoNuevo, loQueSabe } from './contexto-narrador.js';

const ficha = ['FICHA DE PERSONAJE', 'Nombre: Kenji Uchiha', 'PV: 50 / 50    Chakra: 40 / 40', 'RYOS: 100', 'INVENTARIO: kunai (10)'].join('\n');

describe('contexto del narrador por cambios', () => {
  it('la primera vez va todo entero', () => {
    const e = contextoNuevo({ fecha: 'día 3', ficha }, {})!;
    expect(e.texto).toContain(`<ficha_del_pj>\n${ficha}\n</ficha_del_pj>`);
    expect(e.partes.ficha).toEqual({ texto: ficha, completo: true });
  });

  it('si nada cambia, no se añade nada', () => {
    expect(contextoNuevo({ fecha: 'día 3', ficha }, { fecha: 'día 3', ficha })).toBeNull();
  });

  it('solo las líneas que cambian', () => {
    const ahora = ficha.replace('Chakra: 40 / 40', 'Chakra: 32 / 40').replace('kunai (10)', 'kunai (7)');
    const e = contextoNuevo({ ficha: ahora }, { ficha })!;
    expect(e.texto).toContain('solo_cambios="sí"');
    expect(e.texto).toContain('PV: 50 / 50    Chakra: 32 / 40');
    expect(e.texto).toContain('INVENTARIO: kunai (7)');
    expect(e.texto).not.toContain('Nombre:');
    expect(e.texto).not.toContain('Ya no');
    expect(e.partes.ficha).toEqual({ texto: ahora, completo: false });
  });

  it('lo que desaparece se dice, y una parte que ya no está se anula', () => {
    expect(cambiosDeTexto('- Hayate (aliado)\n- Rin (rival)\n- Obito (amigo)\n- Kakashi (maestro)', '- Hayate (aliado)\n- Obito (amigo)\n- Kakashi (maestro)')).toBe('Ya no: Rin (rival)');
    const e = contextoNuevo({}, { guia: 'Guía: combate…' })!;
    expect(e.texto).toContain('Ya no aplica');
    expect(e.partes.guia).toEqual({ texto: '', completo: true });
  });

  it('las quietas no se tocan (la ficha en combate)', () => {
    expect(contextoNuevo({ ficha: ficha.replace('40 / 40', '1 / 40') }, { ficha }, ['ficha'])).toBeNull();
  });

  it('unos cambios sin la parte entera delante no cuentan', () => {
    const cambios = { texto: 'x', partes: { ficha: { texto: ficha, completo: false } } };
    expect(loQueSabe([cambios])).toEqual({});
    const entera = { texto: 'y', partes: { ficha: { texto: 'vieja', completo: true } } };
    expect(loQueSabe([entera, cambios])).toEqual({ ficha });
  });
});
