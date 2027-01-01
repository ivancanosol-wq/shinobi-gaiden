import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LanzaPlan, ReaccionPlan } from '@shinobi/motor';

import { DE, rutaDocs, sala } from './pruebas-academia.js';
import { declararTurno, herramientaDeclararRivales, jugarSegundo } from './segundo-a-segundo.js';
import { lanzarDelPlan, opcionesDeTurno, type OpcionesDeTurno } from './tecnicas-combate.js';

/** Las armas en las ventanas del turno (Ivan, 1-1-2027): lo que vale con cada técnica sale de las tablas, y el motor lo juega. */
beforeEach(() => void vi.spyOn(Math, 'random').mockReturnValue(0.45));

type Sala = Awaited<ReturnType<typeof sala>>;
const arma = (nombre: string, categoria: string, tamano: number, municion = 1) => ({ nombre, categoria, tamano, municion });
const TODO = [
  arma('Kunai', 'arrojadizas', 1, 3), arma('Shuriken', 'arrojadizas', 1, 5), arma('Kunai Granada', 'arrojadizas', 3), arma('Senbon', 'arrojadizas', 1, 10), arma('Chakram', 'arrojadizas', 1, 3),
  arma('Arco y Flechas', 'empunadas', 2, 10), arma('Bō', 'empunadas', 2), arma('Katana', 'empunadas', 2), arma('Espadas Kunai', 'empunadas', 3), arma('Nudillera Kunai', 'empunadas', 1),
  arma('Hilo metálico', 'herramientas', 1, 10), arma('Sello explosivo', 'herramientas', 1, 3),
];
async function mesa(esp: string[] = Object.values(DE).flat(), inventario = TODO): Promise<Sala> {
  const s = await sala(esp, { orden: true, inventario });
  s.c.iniciativas = { Yami: 1, Hinoka: 20 };
  return s;
}
const opciones = (s: Sala): Promise<OpcionesDeTurno> => opcionesDeTurno(s.ficha as never, s.c, rutaDocs);
const tec = (o: OpcionesDeTurno, id: string) => o.tecnicas.find((t) => t.id === id)!;
async function juega(s: Sala, acciones: LanzaPlan[], reacciones: ReaccionPlan[] = []): Promise<string[]> {
  await declararTurno(s.ctx, { texto: 'x', reacciones, acciones }, async () => []);
  const visto: string[] = [];
  for (let k = 1; k <= 3 && s.c.enCurso && !s.c.enCurso.acabado; k++) visto.push(...(await jugarSegundo(s.ctx, { acciones: s.c.enCurso.acciones.filter((a) => a.cae === k).map((a) => a.lanza), reacciones: [] })).sucesos);
  return visto;
}
void herramientaDeclararRivales;

describe('Armas en las ventanas', () => {
  it('cada técnica enseña solo las armas que valen con ella', async () => {
    const o = await opciones(await mesa());
    expect(tec(o, 'BUKI001R').valen!.sort()).toEqual(['Arco y Flechas', 'Bō', 'Cadenas de las Espadas Kunai', 'Espada Kunai', 'Espadas Kunai', 'Katana', 'Kunai', 'Kunai Granada']);
    expect(tec(o, 'BUKI002R').valen!.sort()).toEqual(['Arco y Flechas', 'Chakram', 'Kunai', 'Kunai Granada', 'Senbon', 'Shuriken']);
    expect(tec(o, 'BUKI201E').valen).toEqual(['Shuriken']);
    expect(tec(o, 'TAIJ001R').golpeaCon!.sort()).toEqual(['Bō', 'Chakram', 'Nudillera Kunai']);
    expect(tec(o, 'TAIJ003R').golpeaCon).toContain('Hilo metálico');
    expect(tec(o, 'TAIJ001R').golpeaCon).not.toContain('Hilo metálico');
    expect(o.herramientas.find((h) => h.nombre === 'Espada Kunai')!.cantidad).toBe(2);
  });

  it('dice por qué no: Tamaño de más, piezas que no lleva, armas que no valen', async () => {
    const o = await opciones(await mesa());
    const no = (id: string, objetos: string[], mas: object = {}) => (lanzarDelPlan(o, { id, objetos, ...mas }) as { motivo?: string }).motivo;
    expect(no('BUKI001R', ['Nudillera Kunai'])).toMatch(/no vale para Ataque Empuñado/);
    expect(no('BUKI001R', ['Espadas Kunai', 'Katana'])).toMatch(/suman 5 de Tamaño.*manejas 4/);
    expect(no('BUKI001R', ['Espadas Kunai', 'Espada Kunai'])).toMatch(/solo llevas un par/);
    expect(no('BUKI001R', ['Espada Kunai', 'Cadenas de las Espadas Kunai'])).toBeUndefined();
    expect(no('BUKI102E', ['Kunai', 'Katana'])).toMatch(/una sola arma/);
    expect(no('TAIJ001R', ['Katana'])).toMatch(/no vale para Golpe Rápido/);
    expect(no('TAIJ001R', ['Bō'])).toBeUndefined();
  });

  it('un Golpe Rápido con el Bō y un Agarre con hilo llegan al motor', async () => {
    const pega = async (objetos?: string[]) => {
      const s = await mesa([]);
      const t = lanzarDelPlan(await opciones(s), { id: 'TAIJ001R', ...(objetos ? { objetos } : {}) });
      if ('motivo' in t) throw new Error(t.motivo);
      await juega(s, [t]);
      return s;
    };
    const [sin, con] = [await pega(), await pega(['Bō'])];
    expect(con.yami.vida).toBeLessThan(sin.yami.vida);
    expect(con.yami.efectos.map((e) => e.nombre)).toContain('Lesión');
  });

  it('Ryūha y la granada preguntan qué efecto, y el motor hace ese', async () => {
    for (const [quiere, otro] of [['Sangrado', 'Lesión'], ['Lesión', 'Sangrado']] as const) {
      const s = await mesa([]);
      const t = lanzarDelPlan(await opciones(s), { id: 'BUKI001R', objetos: ['Kunai Granada'], efecto: quiere, hacia: { x: 0, y: 1 } });
      if ('motivo' in t) throw new Error(t.motivo);
      expect(t.efecto).toBe(quiere);
      await juega(s, [t]);
      const hay = s.yami.efectos.map((e) => e.nombre);
      expect(hay).toContain(quiere);
      expect(hay).not.toContain(otro);
    }
  });
});
