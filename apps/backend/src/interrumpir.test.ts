import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PREPARAN,
  anotarDeclaracion,
  aplicarCuracion,
  atributosEnCombate,
  concentrarse,
  empezarCombate,
  finDeTurno,
  motivoCooldown,
  motivoInmovilizado,
  motivoReaccion,
  ponerAlas,
  registrarTecnica,
  resolverAtaque,
  sePrepara,
  usoDeTecnica,
  variantesDe,
  type Participante,
} from '@shinobi/motor';

import { conVariante, lanzada } from './herramientas/sesion.js';
import { tecnicaParaUso } from './uso-tecnica.js';

// Técnicas que interrumpen, tal como están en los documentos (Ivan, 25-12-2026).
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
beforeEach(() => void vi.spyOn(Math, 'random').mockReturnValue(0.45));

/** Sala y Ren, a 1 m si no se dice; `declara` deja el jutsu pendiente, como en un turno. */
function preparar({ metros = 1, vida = 5000, FUE = 60, mas = [] as string[] } = {}) {
  const atributos = { FUE, DES: 60, CCK: 60, INT: 60 };
  const cuerpo = { salud: 20, velocidad: 20, tenketsu: 20, sigilo: 20 };
  const c = empezarCombate({ nombre: 'Sala', atributos, cuerpo }, ['Ren', ...mas].map((nombre) => ({ nombre, atributos, cuerpo })));
  const [s, r] = c.participantes as [Participante, Participante];
  c.mapa = { elementos: [] };
  c.participantes.forEach((p, i) => Object.assign(p, { vida, vidaMax: vida, chakra: 5000, chakraMax: 5000, pos: { x: i ? metros : 0, y: i > 1 ? i - 1 : 0 } }));
  const lanza = async (p: Participante, id: string, variante?: string, declara = false) => {
    const t0 = await tecnicaParaUso(rutaDocs, id, true);
    if ('motivo' in t0) throw new Error(t0.motivo);
    const t = conVariante(t0, variante, p.especialidades);
    const uso = usoDeTecnica(t, [], 'activar', atributosEnCombate(p));
    if ('motivo' in uso) throw new Error(uso.motivo);
    const l = lanzada(t, uso, atributosEnCombate(p));
    registrarTecnica(p, l, { combate: c, porTurno: t.datos.coste.porTurno });
    if (declara) anotarDeclaracion(c, p);
    return l;
  };
  const da = (a: Participante, o: Participante, defensa: 'ninguna' | 'choque' = 'ninguna') => {
    const x = resolverAtaque(c, a.nombre, o.nombre, defensa);
    if ('motivo' in x) throw new Error(x.motivo);
    return x.resumen;
  };
  return { c, s, r, lanza, da };
}
const de = (p: Participante, nombre: string) => p.efectos.filter((e) => e.nombre === nombre);

describe('interrumpir cancela el jutsu recién lanzado', () => {
  it.each([['YOTS001R', undefined, 1], ['MAKI202E', undefined, 20], ['MAKI303E', undefined, 12], ['HIGA102E', 'Suiton', 25]] as const)('%s %s, a %i m', async (id, variante, metros) => {
    const { c, s, r, lanza, da } = preparar({ metros });
    await lanza(r, 'SUIT002R', undefined, true);
    const l = await lanza(s, id, variante);
    expect(motivoReaccion(c, s, l)).toBeNull();
    expect(da(r, s, 'choque')).toMatch(/se cancela/);
    expect(c.pendientes).toEqual([]);
    expect(s.vida).toBe(5000);
  });

  it('fuera de su alcance no hace nada, y el Mecanismo con otro elemento no interrumpe', async () => {
    const x = preparar({ metros: 10 });
    await x.lanza(x.r, 'SUIT002R', undefined, true);
    await x.lanza(x.s, 'YOTS001R');
    expect(x.da(x.r, x.s, 'choque')).not.toMatch(/se cancela/);
    expect(x.s.vida).toBeLessThan(5000);
    const y = preparar();
    await y.lanza(y.r, 'SUIT002R', undefined, true);
    await y.lanza(y.s, 'HIGA102E', 'Doton');
    expect(y.da(y.r, y.s, 'choque')).not.toMatch(/se cancela/);
  });

  it('le rompe la concentración', async () => {
    const { s, r, lanza, da } = preparar();
    concentrarse(r, 1);
    expect(r.concentrado).toBeDefined();
    await lanza(s, 'YOTS001R');
    expect(da(s, r)).toMatch(/pierde la concentración \(Senkou\)/);
    expect(r.concentrado).toBeUndefined();
  });
});

describe('jutsus de 2 segundos o más de preparación', () => {
  it('los de la tabla existen y se reconocen con sus formas', async () => {
    for (const id of Object.keys(PREPARAN)) {
      const t = await tecnicaParaUso(rutaDocs, id, true);
      if ('motivo' in t) throw new Error(t.motivo);
      const formas = variantesDe(t.efecto);
      expect(formas.length ? formas.some((variante) => sePrepara({ id, variante })) : sePrepara({ id }), id).toBe(true);
    }
  });

  it('se pierden si un golpe rompe la concentración; si es flojo, salen', async () => {
    const x = preparar({ vida: 100 });
    await x.lanza(x.r, 'YOIC103E', undefined, true);
    await x.lanza(x.s, 'TAIJ002R');
    expect(x.da(x.r, x.s, 'choque')).toMatch(/aún lo estaba preparando/);
    expect(x.s.vida).toBe(100);
    const y = preparar();
    await y.lanza(y.r, 'YOIC103E', undefined, true);
    await y.lanza(y.s, 'TAIJ002R');
    expect(y.da(y.r, y.s, 'choque')).toMatch(/aguanta la concentración/);
    expect(y.s.vida).toBeLessThan(5000);
  });

  it('un jutsu sin preparación no se pierde con un golpe fuerte', async () => {
    const { s, r, lanza, da } = preparar({ vida: 100 });
    await lanza(r, 'SUIT002R', undefined, true);
    await lanza(s, 'TAIJ002R');
    expect(da(r, s, 'choque')).not.toMatch(/preparando|se cancela/);
    expect(s.vida).toBeLessThan(100);
  });
});

describe('lo que decía su texto', () => {
  it('Heddo Batto corta las mantenidas de nivel 2 o menos hasta el turno siguiente', async () => {
    const { c, s, r, lanza, da } = preparar();
    await lanza(r, 'YOTS101B');
    r.mantenidas.push({ id: 'INGA303E', nombre: 'Coro', porTurno: 10, nivel: 3 });
    await lanza(s, 'YOTS102E');
    expect(da(s, r)).toMatch(/le corta a Ren Raiton Chakura Mōdo/);
    expect(r.mantenidas.map((m) => m.id)).toEqual(['INGA303E']);
    expect(motivoCooldown(r, 'YOTS101B')).toMatch(/cooldown/);
    finDeTurno(c);
    expect(motivoCooldown(r, 'YOTS101B')).toBeNull();
  });

  it('Nanoshibari lo retiene, y el drenaje se acaba al soltarse', async () => {
    const { s, r, lanza, da } = preparar();
    await lanza(s, 'MAKI202E');
    expect(da(s, r)).toMatch(/queda apresado por Nanoshibari/);
    expect(motivoInmovilizado(r)).toMatch(/Nanoshibari/);
    expect(de(r, 'Chakra drenado')).toMatchObject([{ mientras: 'Inmovilización' }]);
  });

  it('Maki No Uzu atrapa a menos de 10 m, salvo con más de 30 de Fuerza', async () => {
    for (const [FUE, atrapa] of [[30, true], [31, false]] as const) {
      const { c, s, r, lanza, da } = preparar({ FUE });
      await lanza(s, 'MAKI303E');
      da(s, r);
      expect(!!motivoInmovilizado(r)).toBe(atrapa);
      finDeTurno(c);
      finDeTurno(c);
      expect(motivoInmovilizado(r)).toBeNull();
    }
  });

  it('Ni-Iryō inutiliza el brazo o la pierna 3 turnos', async () => {
    const { c, s, r, lanza, da } = preparar();
    await lanza(s, 'INBA302E', 'Pierna');
    da(s, r);
    for (let i = 0; i < 3; i++) finDeTurno(c);
    expect(de(r, 'Pierna incapacitada')).toHaveLength(1);
    finDeTurno(c);
    expect(de(r, 'Pierna incapacitada')).toEqual([]);
  });

  it('Reizā Sākasu: con varios rayos, paralizado del todo; con uno, la zona', async () => {
    const x = preparar();
    await x.lanza(x.s, 'ARAS102E', 'Brazo');
    expect(x.da(x.s, x.r)).toMatch(/paralizado por completo 1 turno/);
    expect(motivoInmovilizado(x.r)).toMatch(/paralizado del todo/);
    expect(de(x.r, 'Brazo incapacitado')).toEqual([]);
    const y = preparar({ metros: 10, mas: ['Kiba', 'Yuu'] });
    const l = await y.lanza(y.s, 'ARAS102E', 'Brazo', true);
    y.c.pendientes!.find((p) => p.tecnica === l)!.resueltoContra = ['Kiba', 'Yuu'];
    y.da(y.s, y.r);
    expect(de(y.r, 'Brazo incapacitado')).toHaveLength(1);
    expect(motivoInmovilizado(y.r)).toBeNull();
  });

  it('Hōyō No Suzaku cura 3 turnos y se corta con el daño', async () => {
    const { c, s, r, lanza, da } = preparar();
    s.vida = 1000;
    const l = await lanza(s, 'INAV301E');
    const { pv } = aplicarCuracion(s, l.efectos);
    ponerAlas(s, l);
    expect(pv).toBe(15);
    for (let i = 0; i < 4; i++) finDeTurno(c);
    expect(s.vida).toBe(1000 + 3 * pv);
    ponerAlas(s, l);
    await lanza(r, 'TAIJ001R');
    expect(da(r, s)).toMatch(/deshace las alas/);
    const antes = s.vida;
    finDeTurno(c);
    finDeTurno(c);
    expect(s.vida).toBe(antes);
  });
});

describe('con el combate segundo a segundo', () => {
  it('un golpe en el segundo 1 quita lo que preparaba para el 2, y solo se cuenta una vez', async () => {
    const { c, s, r, lanza, da } = preparar({ vida: 60 });
    c.iniciativas = { Ren: 5, Sala: 20 };
    r.acciones = 2;
    await lanza(r, 'YOIC103E', undefined, true);
    s.acciones = 1;
    await lanza(s, 'TAIJ001R', undefined, true);
    expect(c.pendientes!.map((x) => [x.atacante, x.segundo])).toEqual([['Sala', 1], ['Ren', 2]]);
    const texto = da(s, r);
    expect(texto.match(/Ame No Ya/g)).toHaveLength(1);
    expect(c.pendientes!.some((x) => x.atacante === 'Ren')).toBe(false);
  });
});
