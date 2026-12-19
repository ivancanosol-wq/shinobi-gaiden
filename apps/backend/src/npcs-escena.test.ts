import { describe, expect, it } from 'vitest';

import type { NpcSesion } from './datos-sesion.js';
import { aliasDe, lineasDeNpc, npcsNombrados, npcsYaEnEscena } from './npcs-escena.js';

const npc = (id: string, nombre: string, papel: string, ficha: Record<string, unknown> = {}): NpcSesion =>
  ({ id, nombre, papel, rango: 'JONIN', vinculo: 5, estado: 'VIVO', ficha: { descripcion: '', notas: '', ...ficha } }) as NpcSesion;

const ryoko = npc('1', 'Ryōko Hyūga', 'maestro_equipo');
const ren = npc('2', 'Ren Uchiha', 'companero_equipo');
const itachi = npc('3', 'Itachi Uchiha', 'otro');
const padre = npc('4', 'Daisuke Akimichi', 'otro', { descripcion: 'Padre de Kenji, cocinero del barrio.', combate: { FUE: 30 } });
const viejo = npc('5', 'Tetsu Ōno', 'maestro_clan', { alias: ['el viejo'] });
const todos = [ryoko, ren, itachi, padre, viejo];
const pj = { nombre: 'Kenji Akimichi', clan: 'Akimichi' };

describe('NPC en escena', () => {
  it('por nombre de pila, sin tildes ni mayúsculas', () => {
    expect(npcsNombrados(todos, ['Saludo a ryoko y sigo.'], pj)).toEqual([ryoko]);
  });

  it('el apellido solo no cuenta: es el clan', () => {
    expect(aliasDe(ren, todos, pj)).not.toContain('uchiha');
    expect(aliasDe(ryoko, todos, pj)).not.toContain('hyuga');
    expect(npcsNombrados(todos, ['Los Hyūga cierran el paso.'], pj)).toEqual([]);
    expect(npcsNombrados(todos, ['Saludo a Ryōko Hyūga.'], pj)).toEqual([ryoko]);
  });

  it('por alias guardado, parentesco de la descripción y papel', () => {
    expect(npcsNombrados(todos, ['Voy a ver al viejo.'], pj)).toEqual([viejo]);
    expect(npcsNombrados(todos, ['—¡Papá, ya estoy en casa!'], pj)).toEqual([padre]);
    expect(npcsNombrados(todos, ['Le pregunto a sensei qué hacemos.'], pj)).toEqual([ryoko]);
  });

  it('palabras enteras: «Renata» no es Ren', () => {
    expect(npcsNombrados(todos, ['Renata vende pescado.'], pj)).toEqual([]);
  });

  it('primero lo que nombra el jugador, y como mucho 4', () => {
    expect(npcsNombrados(todos, ['Hablo con Itachi.', 'Ren y Ryōko te esperan.'], pj).map((n) => n.nombre)).toEqual(['Itachi Uchiha', 'Ren Uchiha', 'Ryōko Hyūga']);
    expect(npcsNombrados(todos, ['Ren, Itachi, Ryōko, Daisuke y el viejo'], pj)).toHaveLength(4);
  });

  it('la ficha en líneas con su nombre, sin los números de combate', () => {
    const t = lineasDeNpc(padre, ['día 3: le dio de comer']);
    expect(t).toContain('Daisuke Akimichi · Vínculo: 5');
    expect(t).toContain('Daisuke Akimichi · hecho 1: día 3: le dio de comer');
    expect(t).not.toContain('FUE');
    expect(npcsYaEnEscena(`cabecera\n\n${t}`)).toEqual(['Daisuke Akimichi']);
  });
});
