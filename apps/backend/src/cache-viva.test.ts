import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { apuntarPresencia, AVISO_TRAS_MS, MAX_AVISOS, olvidarCache, tocaAvisar, vigilarCache } from './cache-viva.js';
import type { Uso } from './claude.js';

const leido: Uso = { entrada: 0, salida: 0, cacheEscrita: 0, cacheLeida: 40000 };

describe('caché viva mientras la app está abierta', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('solo con la app abierta y hasta el tope', () => {
    expect(tocaAvisar(0, 1000, 60_000)).toBe(true);
    expect(tocaAvisar(0, undefined, 60_000)).toBe(false);
    expect(tocaAvisar(0, 0, 200_000)).toBe(false);
    expect(tocaAvisar(MAX_AVISOS, 1000, 2000)).toBe(false);
  });

  it('avisa a los 4:30 del inicio mientras la app avisa, como mucho 5 veces', async () => {
    const avivar = vi.fn(async () => leido);
    const apuntar = vi.fn(async () => {});
    const latido = setInterval(() => apuntarPresencia('j1'), 60_000);
    apuntarPresencia('j1');
    vigilarCache('j1', Date.now(), avivar, apuntar);
    await vi.advanceTimersByTimeAsync(AVISO_TRAS_MS - 1000);
    expect(avivar).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1000);
    expect(avivar).toHaveBeenCalledTimes(1);
    expect(apuntar).toHaveBeenCalledWith(leido);
    await vi.advanceTimersByTimeAsync(AVISO_TRAS_MS * 10);
    expect(avivar).toHaveBeenCalledTimes(MAX_AVISOS);
    clearInterval(latido);
  });

  it('con la app cerrada no avisa', async () => {
    const avivar = vi.fn(async () => leido);
    apuntarPresencia('j2');
    vigilarCache('j2', Date.now(), avivar, async () => {});
    await vi.advanceTimersByTimeAsync(AVISO_TRAS_MS);
    expect(avivar).not.toHaveBeenCalled();
  });

  it('un turno nuevo cancela los avisos pendientes', async () => {
    const avivar = vi.fn(async () => leido);
    const latido = setInterval(() => apuntarPresencia('j3'), 60_000);
    apuntarPresencia('j3');
    vigilarCache('j3', Date.now(), avivar, async () => {});
    olvidarCache('j3');
    await vi.advanceTimersByTimeAsync(AVISO_TRAS_MS * 2);
    expect(avivar).not.toHaveBeenCalled();
    clearInterval(latido);
  });

  it('si el aviso falla, deja de vigilar', async () => {
    const avivar = vi.fn(async (): Promise<Uso> => {
      throw new Error('400');
    });
    const latido = setInterval(() => apuntarPresencia('j4'), 60_000);
    apuntarPresencia('j4');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vigilarCache('j4', Date.now(), avivar, async () => {});
    await vi.advanceTimersByTimeAsync(AVISO_TRAS_MS * 3);
    expect(avivar).toHaveBeenCalledTimes(1);
    clearInterval(latido);
  });
});
