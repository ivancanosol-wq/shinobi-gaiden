import { describe, expect, it } from 'vitest';

import { sinIngles } from './sin-ingles.js';

describe('sinIngles', () => {
  it('quita la nota en inglés que se coló en la partida del 27-12-2026', () => {
    expect(sinIngles("Now resolve second 1: Daichi's agarre, Kon's golpe rápido, Llac's.\n\nRodeas los terrones que quedan del muro.")).toBe('Rodeas los terrones que quedan del muro.');
  });
  it('también en medio, sin dejar huecos', () => {
    expect(sinIngles('Naoki te mira.\n\nLet me resolve the next attack.\n\n«¿Seguimos?»')).toBe('Naoki te mira.\n\n«¿Seguimos?»');
  });
  it('no toca el español, los nombres de técnicas ni palabras sueltas', () => {
    for (const t of ['Naoki gira.\n\n«¡Gatsūga!»', 'Kage Bunshin No Jutsu', '«OK.»', 'Suena un «let it go» de los de antes.', 'Sora: He dicho.', 'Daichi ríe.\n\n\n\nLlac ladra.']) expect(sinIngles(t)).toBe(t);
  });
  it('si no queda nada, lo deja como estaba', () => {
    expect(sinIngles('Now resolve the attack.')).toBe('Now resolve the attack.');
  });
});
