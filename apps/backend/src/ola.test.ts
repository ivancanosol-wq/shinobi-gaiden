import { fileURLToPath } from 'node:url';
import {
  ALTO_OLA,
  anotarDeclaracion,
  cerrarTurno,
  empezarCombate,
  faltaPorResolver,
  fijarCentro,
  motivoOla,
  panelCombate,
  prepararEscenario,
  registrarTecnica,
  resolverAtaque,
  usoDeTecnica,
  type Combate,
  type Participante,
} from '@shinobi/motor';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { conVariante, lanzada } from './herramientas/sesion.js';
import { tecnicaParaUso } from './uso-tecnica.js';

// La gran ola del Kaihō Suishō (Ivan, 23-12-2026), con la técnica de los documentos.
const azar = vi.spyOn(Math, 'random');
beforeEach(() => void azar.mockReturnValue(0)); // sin críticos
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
// CCK 60: 60 de Daño y 15 m por turno.
const atr = { FUE: 20, DES: 40, CCK: 60, INT: 60 };
const cuerpo = { salud: 6, velocidad: 20, tenketsu: 20, sigilo: 20 };
const FRONTAL = 'Ola frontal';
const CIRCULAR = 'Ola en todas direcciones';

type Sitio = { x: number; y: number };
function preparar(sitios: { Ren?: Sitio; Kiba?: Sitio; Aiko?: Sitio } = {}, radio = 10, elementos: NonNullable<Parameters<typeof prepararEscenario>[1]['elementos']> = []) {
  const c = empezarCombate({ nombre: 'Kisa', atributos: atr, cuerpo }, ['Ren', 'Kiba', 'Aiko'].map((nombre) => ({ nombre, atributos: atr, cuerpo, ...(nombre === 'Aiko' ? { aliado: true } : {}) })));
  for (const p of c.participantes) {
    p.vida = p.vidaMax = 2000;
    p.chakra = p.chakraMax = 5000;
  }
  const en = { Ren: { x: 0, y: 10 }, Kiba: { x: 40, y: 40 }, Aiko: { x: -40, y: -40 }, ...sitios };
  prepararEscenario(c, { posiciones: [{ nombre: 'Kisa', x: 0, y: 0 }, ...Object.entries(en).map(([nombre, q]) => ({ nombre, ...q }))], elementos: [...(radio ? [{ nombre: 'Estanque', tipo: 'agua' as const, x: 0, y: 0, radio }] : []), ...elementos] });
  const de = (n: string) => c.participantes.find((p) => p.nombre === n)!;
  const lanza = async (variante?: string, mejoras: string[] = [], centro?: string) => {
    const k = de('Kisa');
    const t = await tecnicaParaUso(rutaDocs, 'SUIT002R', true);
    if ('motivo' in t) throw new Error(t.motivo);
    const v = conVariante(t, variante);
    const uso = usoDeTecnica(v, mejoras.map((n) => v.mejorasRama.find((x) => x.nombre.startsWith(n))!), 'activar', atr);
    if ('motivo' in uso) throw new Error(uso.motivo);
    const l = lanzada(v, uso, atr);
    const notas = registrarTecnica(k, l, { combate: c });
    anotarDeclaracion(c, k);
    const puesto = centro ? fijarCentro(c, k, centro) : null;
    return { l, notas: notas.join(' '), puesto };
  };
  return { c, de, lanza };
}
const golpea = (c: Combate, a: string, defensa: 'ninguna' | 'fuera_de_alcance' = 'ninguna') => {
  const r = resolverAtaque(c, 'Kisa', a, defensa);
  if ('motivo' in r) throw new Error(r.motivo);
  return r;
};
const perdido = (p: Participante) => p.vidaMax - p.vida;

describe('gran ola del Kaihō Suishō (SUIT002R)', () => {
  it('pide 5 m de radio de agua para la frontal y 10 en todas direcciones; el chorro, nada', () => {
    const pide = (radio: number, v?: string) => {
      const { c, de } = preparar({}, radio);
      return motivoOla(c, de('Kisa'), 'SUIT002R', v);
    };
    expect(pide(4, FRONTAL)).toMatch(/necesita 5 m de radio.*mide 4\./);
    expect(pide(5, FRONTAL)).toBeNull();
    expect(pide(9, CIRCULAR)).toMatch(/necesita 10 m/);
    expect(pide(10, CIRCULAR)).toBeNull();
    expect(pide(0, FRONTAL)).toMatch(/no está en el agua/);
    expect(pide(0)).toBeNull();
  });

  it('sin decir variante sale el chorro, que va recto hacia donde se apunta', async () => {
    const { c, lanza } = preparar();
    const { l } = await lanza(undefined, [], 'Ren');
    expect(l.ola).toBeUndefined();
    expect(l.tiro).toBeDefined();
    expect(panelCombate(c).mapa!.olas).toBeUndefined();
  });

  it('la frontal: 20 m de frente con 10 m de agua, pilla a todos los de delante, también a los suyos', async () => {
    const { c, de, lanza } = preparar({ Kiba: { x: 9, y: 5 }, Aiko: { x: -9, y: 14 } });
    const { notas, l } = await lanza(FRONTAL);
    expect(l.ola).toMatchObject({ hacia: { x: 0, y: 1 }, ancho: 20, avance: 15, hecho: 0 });
    expect(notas).toMatch(/pilla a Kiba y a Ren y a Aiko/);
    expect(faltaPorResolver(c)).toMatch(/Kiba y Ren y Aiko/);
    golpea(c, 'Ren');
    // Arrastrado hasta donde acaba la ola este turno (15 m) y los 3 m de Empuje de todo Suiton ofensivo.
    expect(de('Ren')).toMatchObject({ vida: 1940, pos: { x: 0, y: 18 } });
    golpea(c, 'Kiba');
    expect(de('Kiba').pos).toEqual({ x: 9, y: 18 });
    expect(faltaPorResolver(c)).toMatch(/contra Aiko/);
    golpea(c, 'Aiko');
    expect(faltaPorResolver(c)).toBeNull();
    // Quien está a un lado o detrás no la recibe.
    expect(de('Kisa').pos).toEqual({ x: 0, y: 0 });
  });

  it('avanza 15 m cada turno, con dos tercios y un tercio del daño, y se deshace al tercero', async () => {
    const { c, de, lanza } = preparar({ Ren: { x: 0, y: 10 }, Kiba: { x: 3, y: 25 }, Aiko: { x: 0, y: 40 } });
    await lanza(FRONTAL);
    golpea(c, 'Ren');
    expect(cerrarTurno(c).avisos.join(' ')).toMatch(/sigue avanzando.*con 40 de Daño.*pilla a Kiba/);
    // A Ren ya le ha golpeado: no le vuelve a dar.
    expect(resolverAtaque(c, 'Kisa', 'Ren', 'ninguna')).toMatchObject({ motivo: expect.stringMatching(/ya ha pasado por Ren/) });
    golpea(c, 'Kiba');
    expect(perdido(de('Kiba'))).toBe(40);
    expect(de('Kiba').pos).toEqual({ x: 3, y: 33 });
    expect(cerrarTurno(c).avisos.join(' ')).toMatch(/con 20 de Daño.*Es su último turno/);
    golpea(c, 'Aiko');
    expect(perdido(de('Aiko'))).toBe(20);
    expect(cerrarTurno(c).avisos.join(' ')).toMatch(/pierde su fuerza y se deshace/);
    expect(c.pendientes).toEqual([]);
    // Solo se pagó una vez y no gastó más acciones.
    expect(perdido(de('Ren'))).toBe(60);
  });

  it('con la mejora de Empuje arrastra más allá', async () => {
    const { c, de, lanza } = preparar();
    await lanza(FRONTAL, ['[MCCKx2] Empuje']);
    golpea(c, 'Ren');
    expect(de('Ren').pos).toEqual({ x: 0, y: 21 });
    expect(perdido(de('Ren'))).toBe(60);
  });

  it('se libra quien sale de su frente, vuela o está subido a 4 m', async () => {
    const { c, de, lanza } = preparar({ Kiba: { x: 5, y: 5 }, Aiko: { x: -5, y: 5 } });
    await lanza(FRONTAL);
    de('Ren').pos = { x: 12, y: 10 };
    de('Kiba').pos = { x: 5, y: 5, z: ALTO_OLA };
    de('Aiko').pos = { x: -5, y: -1 };
    expect(faltaPorResolver(c)).toBeNull();
    expect(resolverAtaque(c, 'Kisa', 'Ren', 'ninguna')).toMatchObject({ motivo: expect.stringMatching(/no pilla a Ren/) });
  });

  it('un muro de jutsu cubre a quien tiene detrás mientras aguante; si se rompe, pasa lo que sobra', async () => {
    for (const [resistencia, daño, queda] of [[100, 0, 40], [25, 35, undefined]] as const) {
      const { c, de, lanza } = preparar({ Kiba: { x: 5, y: 10 } });
      c.mapa!.elementos.push({ nombre: 'Muro', tipo: 'obstaculo', x: 0, y: 8, ancho: 3, largo: 0.5, altura: 2, aspecto: 'roca', jutsu: { de: 'Ren', id: 'DOTO001R', turno: 0, turnos: null, resistencia, entera: resistencia } });
      await lanza(FRONTAL);
      golpea(c, 'Ren');
      expect(perdido(de('Ren'))).toBe(daño);
      expect(c.mapa!.elementos.find((e) => e.nombre === 'Muro')?.jutsu!.resistencia).toBe(queda);
      // Kiba no está detrás del muro.
      golpea(c, 'Kiba');
      expect(perdido(de('Kiba'))).toBe(60);
    }
  });

  it('rompe el muro que pilla aunque no tape a nadie', async () => {
    const { c, lanza } = preparar({ Ren: { x: 0, y: 30 } });
    c.mapa!.elementos.push({ nombre: 'Muro', tipo: 'obstaculo', x: 0, y: 8, ancho: 3, largo: 0.5, altura: 2, aspecto: 'roca', jutsu: { de: 'Ren', id: 'DOTO001R', turno: 0, turnos: null, resistencia: 50, entera: 50 } });
    await lanza(FRONTAL);
    expect(cerrarTurno(c).avisos.join(' ')).toMatch(/choca contra Muro con 60 de daño: Muro se rompe/);
  });

  it('del escenario, un árbol no cubre; una casa sí, y si lo estampa le hace daño', async () => {
    const con = async (e: object) => {
      const { c, de, lanza } = preparar({}, 10, [{ tipo: 'obstaculo', x: 0, y: 7, radio: 1, altura: 6, ...e } as never]);
      await lanza(FRONTAL);
      return { r: golpea(c, 'Ren'), ren: de('Ren') };
    };
    expect(perdido((await con({ nombre: 'Árbol' })).ren)).toBe(60);
    expect(perdido((await con({ nombre: 'Casa' })).ren)).toBe(0);
    const contra = await con({ nombre: 'Casa', y: 13 });
    expect(contra.r.resumen).toMatch(/contra Casa/);
    expect(perdido(contra.ren)).toBeGreaterThan(60);
  });

  it('en todas direcciones pilla también a los de detrás, y con centro no se mueve de quien la lanza', async () => {
    const { c, de, lanza } = preparar({ Ren: { x: 0, y: 10 }, Aiko: { x: 0, y: -10 } });
    const { puesto } = await lanza(CIRCULAR, [], '5, 5');
    expect(puesto).toMatchObject({ resumen: expect.stringMatching(/sale de Kisa en todas direcciones/) });
    golpea(c, 'Ren');
    golpea(c, 'Aiko');
    expect([de('Ren').pos, de('Aiko').pos]).toEqual([{ x: 0, y: 18 }, { x: 0, y: -18 }]);
    cerrarTurno(c);
    expect(panelCombate(c).mapa!.olas).toEqual([{ nombre: expect.stringMatching(/todas direcciones/), x: 0, y: 0, radio: 15, rival: false }]);
  });

  it('Mizukaze Uzu: nace a distancia y arrastra hacia su centro', async () => {
    const { c, de, lanza } = preparar({ Ren: { x: 0, y: 10 } });
    de('Kisa').especialidades = ['SUIT203E'];
    expect((await lanza(CIRCULAR, [], '0, 30')).puesto).toMatchObject({ motivo: expect.stringMatching(/a 4 m como mucho/) });
    c.pendientes = [];
    await lanza(CIRCULAR, [], '0, 4');
    golpea(c, 'Ren');
    expect(de('Ren').pos).toEqual({ x: 0, y: 4 });
  });

  it('se deshace si cae quien la lanzó', async () => {
    const { c, de, lanza } = preparar({ Ren: { x: 0, y: 30 } });
    await lanza(FRONTAL);
    de('Kisa').chakra = 0;
    de('Kisa').vida = 0;
    expect(cerrarTurno(c).avisos.join(' ')).toMatch(/se deshace/);
    expect(c.pendientes).toEqual([]);
  });

  it('el mapa enseña la cresta y por dónde pasa este turno; `centro` dice hacia dónde va', async () => {
    const { c, lanza } = preparar();
    await lanza(FRONTAL, [], '20, 0');
    const m = panelCombate(c).mapa!;
    expect(m.olas).toEqual([{ nombre: 'Kaihō Suishō No Jutsu (ola frontal)', x: 0, y: 0, hacia: { x: 1, y: 0 }, ancho: 20, rival: false }]);
    expect(m.areas[0]!.puntos).toEqual([{ x: 0, y: 10 }, { x: 15, y: 10 }, { x: 15, y: -10 }, { x: 0, y: -10 }]);
  });
});
