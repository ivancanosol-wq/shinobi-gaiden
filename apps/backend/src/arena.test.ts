import { clonesDe } from '@shinobi/motor';
import { fileURLToPath } from 'node:url';
import {
  aldeaDelLugar,
  anotarDeclaracion,
  escenarioDe,
  costeDeReparar,
  desactivarMantenida,
  empezarCombate,
  enArena,
  fijarCentro,
  finDeTurno,
  frenoDeArena,
  metrosPorSegundo,
  motivoLiberarse,
  motivoSatetsu,
  motivoTormenta,
  movimientosLibres,
  panelCombate,
  prepararEscena,
  prepararEscenario,
  reduccionVision,
  reduccionDeteccion,
  registrarTecnica,
  resistir,
  resolverAtaque,
  trasDesactivar,
  unidadesLibres,
  usoDeTecnica,
  usoTecnicaSuelta,
  type Participante,
  type TecnicaLanzada,
} from '@shinobi/motor';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { conVariante, lanzada, lanzadaSuelta } from './herramientas/sesion.js';
import { tecnicaSuelta } from './tecnicas-sueltas.js';
import { tecnicaParaUso } from './uso-tecnica.js';

// La arena como terreno y la Satetsu de los Jiki, tal como están en los documentos (Ivan, 23-12-2026).
const azar = vi.spyOn(Math, 'random');
beforeEach(() => void azar.mockReturnValue(0)); // sin críticos
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
// CCK 60: MCCK 3, CCK/2 30.
const atr = { FUE: 20, DES: 40, CCK: 60, INT: 60 };
const cuerpo = { salud: 60, velocidad: 20, tenketsu: 20, sigilo: 20 };

function preparar(suelo?: 'arena') {
  const c = empezarCombate({ nombre: 'Gaara', atributos: atr, cuerpo }, [{ nombre: 'Ren', atributos: atr, cuerpo }, { nombre: 'Kiba', atributos: atr, cuerpo }]);
  for (const p of c.participantes) {
    p.vida = p.vidaMax = 2000;
    p.chakra = p.chakraMax = 5000;
  }
  const [g, r, k] = c.participantes as [Participante, Participante, Participante];
  g.aldea = 'suna';
  prepararEscena(g, [{ id: 'JIKI101B', efectos: [] }]);
  prepararEscenario(c, { posiciones: [{ nombre: 'Gaara', x: 0, y: 0 }, { nombre: 'Ren', x: 0, y: 8 }, { nombre: 'Kiba', x: 0, y: 60 }], elementos: [], ...(suelo ? { suelo } : {}) });
  const lanza = async (id: string, variante?: string, mas: Partial<TecnicaLanzada> = {}, p = g) => {
    const t0 = await tecnicaParaUso(rutaDocs, id, true);
    if ('motivo' in t0) throw new Error(t0.motivo);
    const t = conVariante(t0, variante);
    const uso = usoDeTecnica(t, [], 'activar', atr);
    if ('motivo' in uso) throw new Error(uso.motivo);
    const l: TecnicaLanzada = { ...lanzada(t, uso, atr), ...mas };
    const notas = registrarTecnica(p, l, { combate: c, porTurno: t.datos.coste.porTurno });
    anotarDeclaracion(c, p);
    return { l, notas: notas.join(' ') };
  };
  const aldea = async (id: string, nivel: number, variante: string | null = null, p = g) => {
    const t = (await tecnicaSuelta(rutaDocs, id))!;
    const uso = usoTecnicaSuelta(t, { nivel, variante }, null, atr);
    if ('motivo' in uso) throw new Error(uso.motivo);
    const l = lanzadaSuelta(t, uso);
    const notas = registrarTecnica(p, l, { combate: c, porTurno: uso.porTurno });
    anotarDeclaracion(c, p);
    return { l, notas: notas.join(' ') };
  };
  const golpea = (daño: number, objetivo: string, id = 'KATO001R', a = r) => {
    registrarTecnica(a, { id, nombre: 'Golpe', naturaleza: id.startsWith('TAIJ') ? 'Taijutsu' : 'Katon', nivel: 1, efectos: [{ valor: daño, tipo: 'de Daño' }, { valor: 100, tipo: 'de Rango' }] }, { combate: c });
    return resolverAtaque(c, a.nombre, objetivo, 'ninguna');
  };
  const cierra = () => {
    c.pendientes = [];
    return finDeTurno(c).join(' ');
  };
  const libres = () => unidadesLibres(c, g)!;
  return { c, g, r, k, lanza, aldea, golpea, cierra, libres };
}
const presa = (p: Participante) => p.efectos.find((e) => e.nombre === 'Inmovilización');
const lesion = (p: Participante) => p.efectos.find((e) => e.nombre === 'Lesión')?.valor;

describe('Suelo de arena', () => {
  it('frena una cuarta parte a quien no es de Suna y da 5 de Control de Chakra a los Jiki', () => {
    const { c, g, r } = preparar('arena');
    expect(enArena(c, r.pos)).toBe(true);
    expect([frenoDeArena(c, g), frenoDeArena(c, r)]).toEqual([1, 0.75]);
    expect(metrosPorSegundo(r, c)).toBeCloseTo(metrosPorSegundo(r) * 0.75, 1);
    expect(g.efectos.find((e) => e.nombre === 'Sobre arena')).toMatchObject({ aumento: { CCK: 5 } });
    expect(r.efectos).toEqual([]);
    expect(panelCombate(c).mapa!.suelo).toBe('arena');
  });

  it('en Suna y su desierto todo es arena; en otros lugares hay zonas', () => {
    const lugar = (n: string) => ({ n, a: aldeaDelLugar(n, escenarioDe(n)!) });
    expect(lugar('Desierto').a).toBe('suna');
    expect(escenarioDe('Costa')!.elementos.some((e) => e.tipo === 'arena')).toBe(true);
  });

  it('un incendio sobre arena dura un turno', async () => {
    const { c, r, aldea } = preparar('arena');
    await aldea('KONKAT', 4, null, r);
    resolverAtaque(c, 'Ren', 'Gaara', 'ninguna');
    expect(c.zonas?.[0]?.turnos).toBe(1);
  });
});

describe('Clima', () => {
  it('la tormenta de arena solo cabe en Suna, y ciega como el humo', () => {
    const { c, r } = preparar('arena');
    expect(motivoTormenta(c, { clima: 'tormenta de arena' })).toBeNull();
    c.escena = { clima: 'tormenta de arena' };
    finDeTurno(c);
    expect(reduccionVision(r)).toBe(10);
    expect(panelCombate(c).mapa!.velo).toBe('tormenta');
    expect(motivoTormenta(preparar().c, { clima: 'tormenta de arena' })).toMatch(/Suna/);
  });

  it('en Kiri hay niebla y no estorba a los de Kiri', () => {
    const { c, g, r } = preparar();
    r.aldea = 'kiri';
    prepararEscenario(c, { posiciones: [], elementos: [], lugar: { nombre: 'Puerto', elementos: 0 }, niebla: true });
    expect(c.escena?.niebla).toBe('niebla_clara');
    expect([reduccionVision(g), reduccionVision(r)]).toEqual([5, 0]);
    c.escena = { niebla: 'humo' };
    finDeTurno(c);
    expect(reduccionVision(r)).toBe(10);
  });
});

describe('Unidades de Satetsu', () => {
  it('empieza con dos, las técnicas las ocupan y la que no cabe se rechaza', async () => {
    const { c, g, lanza, libres } = preparar();
    expect(libres()).toEqual({ libres: 2, total: 2 });
    expect(motivoSatetsu(c, g, 'JIKI303E')).toMatch(/Necesita 5 Unidades/);
    await lanza('JIKI001R');
    expect(libres()).toEqual({ libres: 1, total: 2 });
    expect(motivoSatetsu(c, g, 'JIKI003R', 'Arma de arena')).toMatch(/ya usa este turno 1/);
    expect(panelCombate(c).luchadores.find((x) => x.nombre === 'Gaara')!.efectos).toContain('Satetsu: 1 de 2 Unidades libres');
  });

  it('la nueva sustituye a la de un turno anterior', async () => {
    const { c, g, lanza, cierra } = preparar();
    await lanza('JIKI001R');
    cierra();
    expect(motivoSatetsu(c, g, 'JIKI003R', 'Arma de arena')).toBeNull();
    const { notas } = await lanza('JIKI003R', 'Arma de arena');
    expect(notas).toMatch(/usa 2 de sus 2.*se deshace Sensa Kaibyō/);
    expect(g.mantenidas).toEqual([]);
  });

  it('Sabakuha suma una por turno', async () => {
    const { g, lanza, cierra, libres } = preparar();
    await lanza('JIKI102E');
    expect(cierra()).toMatch(/3 Unidades/);
    cierra();
    expect(libres()).toEqual({ libres: 3, total: 4 });
    desactivarMantenida(g, 'JIKI102E');
    expect(libres()).toEqual({ libres: 4, total: 4 });
  });

  it('una Unidad por cada tres proyectiles', async () => {
    const { g, lanza, libres } = preparar();
    const { l } = await lanza('JIKI003R', 'Proyectiles de arena');
    expect(l.efectos.find((e) => /Proyectiles/.test(e.tipo))?.valor).toBe(3);
    expect(libres().libres).toBe(1);
    expect(g.ultima).toBe(l);
  });
});

describe('Sabaku No Yoroi', () => {
  // [CCKx1] y el Rocoso de todo Doton, [CCK/2].
  it('la armadura para el daño, se repara y se paga por forma', async () => {
    const { c, g, lanza, golpea, cierra } = preparar();
    await lanza('JIKI002R', 'Armadura');
    expect(g.coraza).toEqual({ valor: 90, entera: 90 });
    golpea(40, 'Gaara');
    expect(g.vida).toBe(2000);
    expect(g.coraza!.valor).toBe(50);
    await lanza('JIKI002R', 'Escudo');
    const muro = c.mapa!.elementos.find((e) => e.aspecto === 'arena')!;
    expect(muro).toMatchObject({ tipo: 'obstaculo', jutsu: { resistencia: 90 } });
    expect(g.mantenidas).toEqual([expect.objectContaining({ id: 'JIKI002R', porTurno: 40 })]);
    const antes = g.chakra;
    cierra();
    expect(antes - g.chakra).toBe(40);
    expect(motivoSatetsu(c, g, 'JIKI002R', 'Reparar')).toBeNull();
    expect(costeDeReparar(c, g)).toBe(40);
    await lanza('JIKI002R', 'Reparar', { unidades: 30 });
    expect(g.coraza!.valor).toBe(80);
    expect(g.mantenidas[0]!.porTurno).toBe(40);
  });

  it('al romperse la última forma, se deja de mantener', async () => {
    const { g, lanza, golpea, cierra } = preparar();
    await lanza('JIKI002R', 'Armadura');
    golpea(100, 'Gaara');
    expect(g.vida).toBe(1990);
    expect(g.coraza).toBeUndefined();
    cierra();
    expect(g.mantenidas).toEqual([]);
  });

  it('escudo y cúpula conviven', async () => {
    const { c, lanza } = preparar();
    await lanza('JIKI002R', 'Escudo');
    await lanza('JIKI002R', 'Cúpula');
    expect(c.mapa!.elementos.map((e) => e.tipo).sort()).toEqual(['cupula', 'obstaculo']);
  });
});

describe('Prisión, ola y onda de choque', () => {
  it('Sabaku Kyū encierra, se dibuja, cada Unidad de más suma 10 y Sōsō comprime', async () => {
    const { c, g, r, lanza, cierra } = preparar();
    expect(motivoSatetsu(c, g, 'JIKI301E', 'Sabaku Sōsō')).toMatch(/no tiene a nadie/);
    await lanza('JIKI301E', 'Sabaku Kyū', { unidades: 2 });
    const res = resolverAtaque(c, 'Gaara', 'Ren', 'ninguna');
    expect('motivo' in res ? res.motivo : res.resumen).toMatch(/queda apresado/);
    expect(presa(r)).toMatchObject({ valor: 10, vida: 6, compara: 'CCK', lanzador: 'Gaara' });
    expect(panelCombate(c).mapa!.areas).toContainEqual(expect.objectContaining({ burbuja: true, aspecto: 'arena', x: 0, y: 8 }));
    cierra();
    expect(motivoLiberarse(g, r)).toBeNull();
    expect(resistir(g, r, 'control_fisico', true)).toMatchObject({ gana: 'atacante', atacante: 70 });
    expect(motivoSatetsu(c, g, 'JIKI301E', 'Sabaku Sōsō')).toBeNull();
    const { notas } = await lanza('JIKI301E', 'Sabaku Sōsō');
    expect(notas).toMatch(/comprime a Ren/);
    expect(lesion(r)).toBe(3);
    expect(c.pendientes).toEqual([]);
    expect(motivoSatetsu(c, g, 'JIKI301E', 'Sabaku Sōsō')).toMatch(/ya ha comprimido/);
    expect(presa(r)).toBeDefined();
  });

  it('se rompe desde fuera, y sin mantenerla se abre', async () => {
    const uno = preparar();
    await uno.lanza('JIKI301E', 'Sabaku Kyū');
    resolverAtaque(uno.c, 'Gaara', 'Ren', 'ninguna');
    uno.golpea(10, 'presa de Gaara', 'KATO001R', uno.k);
    expect(presa(uno.r)).toBeUndefined();
    expect(uno.cierra()).toMatch(/no tiene a nadie dentro/);
    const dos = preparar();
    await dos.lanza('JIKI301E', 'Sabaku Kyū');
    resolverAtaque(dos.c, 'Gaara', 'Ren', 'ninguna');
    desactivarMantenida(dos.g, 'JIKI301E');
    expect(trasDesactivar(dos.c).join(' ')).toMatch(/Ren queda libre/);
  });

  it('la ola sepulta y deja arena; Taisō comprime a los sepultados', async () => {
    const { c, g, r, k, lanza, cierra, libres } = preparar();
    expect(motivoSatetsu(c, g, 'JIKI302E', 'Ryūsa Bakuryū')).toMatch(/Necesita 3/);
    g.satetsu = { extra: 1, usos: [] };
    await lanza('JIKI302E', 'Ryūsa Bakuryū');
    resolverAtaque(c, 'Gaara', 'Ren', 'ninguna');
    expect(r.vida).toBe(1940);
    expect(presa(r)).toMatchObject({ origen: 'JIKI302E', compara: 'CCK' });
    // El turno se cierra con lo pendiente: la arena queda donde ha pasado la ola.
    const { cerrarTurno } = await import('@shinobi/motor');
    expect(cerrarTurno(c).avisos.join(' ')).toMatch(/15 m de radio en el mapa, alrededor de \(0, 15\)/);
    expect(enArena(c, r.pos)).toBe(true);
    expect(libres().libres).toBe(0);
    expect(motivoSatetsu(c, g, 'JIKI302E', 'Sabaku Taisō')).toBeNull();
    await lanza('JIKI302E', 'Sabaku Taisō');
    expect(lesion(r)).toBe(6);
    expect(lesion(k)).toBeUndefined();
    cierra();
  });
});

describe('Clon, plataforma y objetivo marcado', () => {
  it('el clon y la plataforma tienen Resistencia', async () => {
    const { c, g, lanza, golpea, libres } = preparar();
    await lanza('JIKI201E');
    expect(clonesDe(c, g).map((x) => x.vida)).toEqual([6]);
    golpea(4, 'clon de Gaara');
    expect(clonesDe(c, g)[0]!.vida).toBe(2);
    golpea(4, 'clon de Gaara');
    expect(clonesDe(c, g)).toEqual([]);
    expect(libres().libres).toBe(2);
    await lanza('JIKI202E');
    expect(g.efectos.some((e) => e.nombre === 'Volando')).toBe(true);
    golpea(30, 'plataforma de Gaara');
    expect(g.mantenidas).toEqual([]);
    expect(g.efectos.some((e) => e.nombre === 'Volando')).toBe(false);
    expect(c.participantes).toHaveLength(3);
  });

  it('Sabaku Tansaku marca al que golpea', async () => {
    const { c, g, r, lanza } = preparar();
    g.especialidades = ['JIKI101E'];
    await lanza('JIKI003R', 'Arma de arena');
    const res = resolverAtaque(c, 'Gaara', 'Ren', 'ninguna');
    expect('motivo' in res ? res.motivo : res.resumen).toMatch(/marcado por la arena/);
    expect(r.efectos.find((e) => e.nombre === 'Marcado por la arena')).toMatchObject({ lanzador: 'Gaara', turnos: 3 });
  });

  it('Sensa Kaibyō solo nota a quien está en su campo', async () => {
    const { g, r, k, lanza } = preparar();
    await lanza('JIKI001R'); // 15 m
    expect(reduccionDeteccion(g, 1, r)).toBe(3);
    expect(reduccionDeteccion(g, 1, k)).toBe(0);
  });
});

describe('Técnicas de aldea', () => {
  it('Tenkkenro a nivel 2 deja quieto un turno y a nivel 3 frena la mitad a los rivales', async () => {
    const { c, g, r, aldea } = preparar();
    const { l } = await aldea('SUNDOT', 2);
    expect(l.centroUsuario).toBe(true);
    const res = resolverAtaque(c, 'Gaara', 'Ren', 'ninguna');
    expect('motivo' in res).toBe(false);
    expect(resolverAtaque(c, 'Gaara', 'Kiba', 'ninguna')).toHaveProperty('motivo');
    finDeTurno(c);
    expect(movimientosLibres(r)).toBe(0);
    const tres = preparar();
    await tres.aldea('SUNDOT', 3);
    expect([frenoDeArena(tres.c, tres.g), frenoDeArena(tres.c, tres.r), frenoDeArena(tres.c, tres.k)]).toEqual([1, 0.5, 1]);
    expect(g.nombre).toBe('Gaara');
  });

  it('Tenkkenro a nivel 4: 36 muros a 90 m y todo arena; los árboles caen', async () => {
    const { c, k, aldea } = preparar();
    c.mapa!.elementos.push({ nombre: 'Árbol 1', tipo: 'obstaculo', x: 10, y: 10, radio: 1, altura: 5 });
    const { notas } = await aldea('SUNDOT', 4);
    expect(notas).toMatch(/destruye Árbol 1/);
    expect(c.mapa!.elementos.filter((e) => e.nombre.startsWith('Muro de kanji'))).toHaveLength(36);
    expect(enArena(c, k.pos)).toBe(true);
  });

  it('Fūjin No Ibuki: radio de 30 m y tres turnos a nivel 5', async () => {
    const { l } = await preparar().aldea('SUNGEN', 5);
    expect(l.centroUsuario).toBe(true);
    expect(l.efectos).toContainEqual({ valor: 9, tipo: 'de Reducción de Velocidad (3 turnos)' });
    expect(l.efectos.find((e) => /de Radio/i.test(e.tipo))?.valor).toBe(30);
  });

  it('Choetsu: reaparece a 10 m y ese turno los golpes blancos no le hacen nada', async () => {
    const { c, g, r, aldea, golpea, cierra } = preparar();
    await aldea('SUNNIN', 3, 'Ninpo: Choetsu');
    expect(fijarCentro(c, g, '20, 0')).toHaveProperty('motivo');
    expect(fijarCentro(c, g, '0, 6.5')).toMatchObject({ resumen: expect.stringContaining('reaparece') });
    golpea(50, 'Gaara', 'TAIJ001R');
    expect(g.vida).toBe(2000);
    golpea(50, 'Gaara');
    expect(g.vida).toBe(1950);
    cierra();
    golpea(50, 'Gaara', 'TAIJ002R');
    expect(g.vida).toBe(1900);
    expect(r.nombre).toBe('Ren');
  });
});
