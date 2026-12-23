import { fileURLToPath } from 'node:url';
import {
  anotarDeclaracion,
  cerrarTurno,
  desactivarMantenida,
  empezarCombate,
  faltaPorResolver,
  motivoDragones,
  motivoQuieto,
  panelCombate,
  prepararEscenario,
  registrarTecnica,
  repartosDeDragones,
  resolverAtaque,
  usoDeTecnica,
} from '@shinobi/motor';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { conVariante, lanzada } from './herramientas/sesion.js';
import { tecnicaParaUso } from './uso-tecnica.js';

// Suiryū No Haha (TERU203E; Ivan, 23-12-2026), con las técnicas de los documentos.
const azar = vi.spyOn(Math, 'random');
beforeEach(() => void azar.mockReturnValue(0)); // sin críticos
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
// CCK 60: 60 de Daño, 15 m de Rango y 3 puntos para dragones.
const atr = { FUE: 20, DES: 40, CCK: 60, INT: 60 };
const cuerpo = { salud: 6, velocidad: 20, tenketsu: 20, sigilo: 20 };

function preparar(radio: number | 'lago' = 8, dePJ = false) {
  const c = empezarCombate({ nombre: 'Mei', atributos: atr, cuerpo }, [{ nombre: 'Ren', atributos: atr, cuerpo }]);
  for (const p of c.participantes) {
    p.vida = p.vidaMax = 2000;
    p.chakra = p.chakraMax = 5000;
  }
  prepararEscenario(c, { posiciones: [{ nombre: 'Mei', x: 0, y: 0 }, { nombre: 'Ren', x: 0, y: 12 }], elementos: radio === 'lago' ? [{ nombre: 'Lago', tipo: 'agua', x: 0, y: -3, radio: 6 }] : [] });
  const de = (n: string) => c.participantes.find((p) => p.nombre === n)!;
  const m = de(dePJ ? 'Mei' : 'Ren');
  const o = de(dePJ ? 'Ren' : 'Mei');
  if (radio !== 'lago') c.mapa!.elementos.push({ nombre: 'Agua', tipo: 'agua', x: m.pos!.x, y: m.pos!.y, radio, jutsu: { de: m.nombre, id: 'FUENTE', turno: 0, turnos: null } });
  m.especialidades = ['TERU203E'];
  const lanza = async (variante: string, mejoras: string[] = []) => {
    const t = await tecnicaParaUso(rutaDocs, 'TERU002R', true);
    if ('motivo' in t) throw new Error(t.motivo);
    const v = conVariante(t, variante);
    const uso = usoDeTecnica(v, mejoras.map((n) => v.mejorasRama.find((x) => x.nombre.startsWith(n))!), 'activar', atr);
    if ('motivo' in uso) throw new Error(uso.motivo);
    const notas = registrarTecnica(m, lanzada(v, uso, atr), { combate: c, porTurno: v.datos.coste.porTurno });
    anotarDeclaracion(c, m);
    return notas.join(' ');
  };
  const golpe = (id: string, defensa: 'ninguna' | 'fuera_de_alcance' = 'ninguna') => {
    const antes = o.vida;
    const r = resolverAtaque(c, m.nombre, o.nombre, defensa, { tecnica: id });
    if ('motivo' in r) throw new Error(r.motivo);
    return { r, quita: antes - o.vida };
  };
  return { c, m, o, lanza, golpe };
}

describe('Suiryū No Haha (TERU203E)', () => {
  it('cuántos le caben: 3 puntos con Modificador 3, y el agua que gastan', () => {
    const { c, m } = preparar(8);
    expect(repartosDeDragones(c, m, 'TERU002R')).toEqual(['Sin dividir', '1 mediano y 1 pequeño', '1 mediano', '3 pequeños', '2 pequeños', '1 pequeño']);
    expect(motivoDragones(c, m, 'TERU002R', '2 medianos')).toMatch(/3 puntos.*esos son 4/);
    c.mapa!.elementos.find((e) => e.tipo === 'agua')!.radio = 1;
    expect(motivoDragones(c, m, 'TERU002R', '1 mediano')).toMatch(/gastan 2 m.*hay 1\./);
    m.especialidades = [];
    expect(motivoDragones(c, m, 'TERU002R', '1 pequeño')).toMatch(/Solo divide/);
  });

  it('encoge el agua de jutsus y no gasta la de un lago', async () => {
    const a = preparar(8);
    expect(await a.lanza('1 mediano y 1 pequeño')).toMatch(/1 dragón mediano y 1 dragón pequeño, que gastan 3 m de radio de agua/);
    expect(a.c.mapa!.elementos.find((e) => e.tipo === 'agua')!.radio).toBe(5);
    const b = preparar('lago', true);
    await b.lanza('3 pequeños');
    expect(b.c.mapa!.elementos.find((e) => e.nombre === 'Lago')!.radio).toBe(6);
  });

  it('el grande no cambia; el mediano lleva la mitad del daño base y el pequeño, solo el de las mejoras', async () => {
    const { lanza, golpe, c, m, o } = preparar(8);
    o.pos = { x: 0, y: 6 }; // el grande la empuja: que no se salga del Rango de los otros
    await lanza('1 mediano y 1 pequeño', ['[MCCKx1] Daño']);
    expect(faltaPorResolver(c)).toMatch(/TERU002R.*TERU203E:1.*TERU203E:2/);
    expect(golpe('TERU002R').quita).toBe(63);
    expect(golpe('TERU203E:1').quita).toBe(33);
    expect(golpe('TERU203E:2').quita).toBe(3);
    // Los dos se han disipado al chocar.
    expect(m.dragones).toBeUndefined();
    expect(panelCombate(c).mapa!.dragones).toBeUndefined();
  });

  it('con un mediano no se mueve; con solo pequeños, sí', async () => {
    for (const [v, quieto] of [['1 mediano', true], ['2 pequeños', false]] as const) {
      const { lanza, m } = preparar(8);
      await lanza(v);
      desactivarMantenida(m, 'TERU002R'); // el grande ya no está
      expect(!!motivoQuieto(m)).toBe(quieto);
    }
  });

  it('si lo esquivan se queda a su lado y ataca otra vez desde ahí, sin gastar nada', async () => {
    const { c, m, o, lanza, golpe } = preparar(8);
    await lanza('1 pequeño');
    golpe('TERU002R', 'fuera_de_alcance');
    o.esquiva = { nivel: 3, potencial: 20 } as never;
    expect(resolverAtaque(c, m.nombre, o.nombre, 'esquiva', { tecnica: 'TERU203E:1', hacia: { x: 6, y: 0 } })).toMatchObject({ resumen: expect.stringMatching(/esquiva/) });
    const d = m.dragones![0]!;
    expect(Math.hypot(d.x, d.y)).toBeCloseTo(1.5, 0);
    const chakra = m.chakra;
    desactivarMantenida(m, 'TERU002R');
    expect(cerrarTurno(c).avisos.join(' ')).toMatch(/Dragones de Ren: «TERU203E:1» \(pequeño/);
    expect(m.chakra).toBeGreaterThanOrEqual(chakra);
    // A 40 m de su dueño, pero cerca del dragón.
    m.pos = { x: 0, y: 46 };
    expect(golpe('TERU203E:1').r.receptor).toBe(o.nombre);
  });

  it('los del jugador atacan si él los manda: no hacen esperar al turno', async () => {
    const { c, m, lanza, golpe } = preparar(8, true);
    await lanza('2 pequeños');
    golpe('TERU002R', 'fuera_de_alcance');
    expect(faltaPorResolver(c)).toBeNull();
    expect(panelCombate(c).mapa!.dragones).toHaveLength(2);
    desactivarMantenida(m, 'TERU203E');
    expect(cerrarTurno(c).avisos.join(' ')).toMatch(/Los dragones de Mei se deshacen/);
    expect(m.dragones).toBeUndefined();
  });
});
