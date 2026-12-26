import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { guiasDelMomento, ORDEN_DE_INICIO } from './chat.js';
import { seccionesDe } from './documentos.js';
import { RECORDATORIO_RITMO, sistemaSesion } from './prompts.js';

const rutaDocs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../docs');

describe('guías de cada momento del narrador', () => {
  it('existen en las normas con el título que usa la app', async () => {
    const titulos = (await seccionesDe(rutaDocs, 'normas-juego-shinobi.md')).map((s) => s.titulo);
    for (const g of ['Guía: empezar una escena', 'Guía: combate', 'Guía: misión de aprendizaje', 'Guía: examen de la academia', 'Guía: examen de rango']) {
      expect(titulos).toContain(g);
    }
  });

  it('solo van cuando tocan', () => {
    expect(guiasDelMomento(null, 'hola', 'SESION')).toEqual(['Guía: empezar una escena']);
    expect(guiasDelMomento({ tipo: 'NORMAL', estado: {} }, 'ataco', 'SESION')).toEqual([]);
    expect(guiasDelMomento({ tipo: 'NORMAL', estado: { combate: {} } }, 'ataco', 'SESION')).toEqual(['Guía: combate']);
    expect(guiasDelMomento({ tipo: 'APRENDIZAJE', estado: {} }, 'entreno', 'APRENDIZAJE')).toEqual(['Guía: misión de aprendizaje']);
    expect(guiasDelMomento({ tipo: 'NORMAL', estado: {} }, ORDEN_DE_INICIO, 'SESION')).toEqual(['Guía: empezar una escena']);
  });

  it('la del examen de la academia: al empezar siendo estudiante y durante toda la misión (Ivan, 26-12-2026)', () => {
    const academia = 'Guía: examen de la academia';
    expect(guiasDelMomento(null, ORDEN_DE_INICIO, 'SESION', 'ACADEMIA')).toContain(academia);
    expect(guiasDelMomento(null, ORDEN_DE_INICIO, 'SESION', 'GENIN')).not.toContain(academia);
    expect(guiasDelMomento({ tipo: 'ACADEMIA', estado: { academia: { fase: 'examen' }, combate: {} } }, 'corro', 'SESION', 'ACADEMIA')).toEqual([academia, 'Guía: combate']);
    // Una de antes, sin fases, sigue como empezó.
    expect(guiasDelMomento({ tipo: 'ACADEMIA', estado: {} }, 'corro', 'SESION', 'ACADEMIA')).toEqual([]);
  });

  it('la guía va en la parte variable del prompt, no en el bloque fijo', async () => {
    const base = { rutaDocs, ficha: 'f', origenes: 'o', mision: 'm', npcs: 'n', diario: 'd', historia: 'h', fecha: 'día 1' };
    const [fijo, variable] = await sistemaSesion({ ...base, guias: ['Guía: combate'] });
    expect(fijo!.text).toContain('## 1. Guía del narrador');
    // El ritmo lo marca el jugador (normas 1.11, decisión de Ivan, 13-12-2026): va siempre.
    expect(fijo!.text).toContain('### 1.11 El ritmo lo marca el jugador');
    expect(fijo!.text).not.toContain('## Guía: combate');
    expect(variable!.text).toContain('## Guía: combate');
    // Primero cómo narrar (1.10 y 1.11), sin repetirlo después; sin la tabla de orígenes (5.4) ni la sección 4.
    expect(fijo!.text.indexOf('### 1.11')).toBeLessThan(fijo!.text.indexOf('## 1. Guía del narrador'));
    expect(fijo!.text.split('### 1.11 El ritmo').length).toBe(2);
    expect(fijo!.text).not.toContain('### 5.4 Orígenes');
    expect(fijo!.text).not.toContain('## 4. Sesiones y misiones');
    expect(variable!.text).not.toContain('## 4. Sesiones y misiones');
    const [, escena] = await sistemaSesion({ ...base, guias: ['Guía: empezar una escena'] });
    expect(escena!.text).toContain('## 4. Sesiones y misiones');
    const [, sinGuia] = await sistemaSesion(base);
    expect(sinGuia!.text).not.toContain('guia_del_momento');
    // Ejemplos de la 1.11 en el bloque fijo y recordatorio de ritmo al final del contexto (19-12-2026).
    expect(fijo!.text).toContain('**Ejemplos**');
    expect(RECORDATORIO_RITMO).toContain('sin lista de opciones');
  });
});
