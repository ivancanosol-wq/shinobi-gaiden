import { fileURLToPath } from 'node:url';
import {
  CONGELADO, DORMIDO, EN_ILUSION, caerEnLaIlusion, motivoInmune, ESPUMA, SILENCIO, SORDO, atributosEnCombate, caerBajoControl, cansar, empezarCombate, esOfensiva, estadosDelMapa, finDeTurno, motivoControl, motivoCooldown, motivoInmovilizado, motivoLiberarse,
  motivoNoSeMueve, motivoSinVoz, enVuelo, registrarTecnica, resistir, resolverAtaque, sinComparar, trasAlterar, usoDeTecnica, type Atr, type Participante, type TecnicaLanzada,
} from '@shinobi/motor';
import { describe, expect, it, vi } from 'vitest';

import { conVariante, lanzada } from './herramientas/sesion.js';
import { tecnicaParaUso } from './uso-tecnica.js';

// Ivan, 24-12-2026: «añade todo con sus interacciones, sus técnicas y sus iconos bien situados».
const dado = vi.spyOn(Math, 'random').mockReturnValue(0);
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
const atr: Atr = { FUE: 40, DES: 40, CCK: 80, INT: 30 };

function preparar(suyos: Partial<Atr> = {}) {
  const cuerpo = { salud: 60, velocidad: 60, tenketsu: 60, sigilo: 60 };
  const c = empezarCombate({ nombre: 'Sala', atributos: { ...atr, ...suyos }, cuerpo }, [{ nombre: 'Ren', atributos: atr, cuerpo }]);
  c.mapa = { ancho: 100, alto: 100, elementos: [] } as never;
  const [s, r] = c.participantes as [Participante, Participante];
  [s, r].forEach((p, i) => {
    p.vida = p.vidaMax = p.chakra = p.chakraMax = 5000;
    p.pos = { x: 50 + i, y: 50 };
  });
  const lanza = async (p: Participante, id: string, variante?: string, con: string[] = []): Promise<TecnicaLanzada> => {
    const t0 = await tecnicaParaUso(rutaDocs, id, true);
    if ('motivo' in t0) throw new Error(t0.motivo);
    const t = conVariante(t0, variante);
    const uso = usoDeTecnica(t, [], 'activar', atributosEnCombate(p));
    if ('motivo' in uso) throw new Error(`${id}: ${uso.motivo}`);
    const l = lanzada(t, uso, atributosEnCombate(p));
    registrarTecnica(p, l, { combate: c, con, porTurno: t.datos.coste.porTurno });
    return l;
  };
  const golpe = (naturaleza: string, efectos: TecnicaLanzada['efectos'] = [{ valor: 10, tipo: 'de Daño' }]) =>
    registrarTecnica(r, { id: `X${naturaleza}`, nombre: 'Golpe', naturaleza, nivel: 1, efectos }, { combate: c });
  const da = (a = r, o = s) => {
    const x = resolverAtaque(c, a.nombre, o.nombre, 'ninguna');
    if ('motivo' in x) throw new Error(x.motivo);
    return x;
  };
  const tiene = (nombre: string) => s.efectos.find((e) => e.nombre === nombre);
  return { c, s, r, lanza, golpe, da, tiene, turno: () => finDeTurno(c).join(' ') };
}

describe('Congelado', () => {
  it.each([['Shimei No Banpan', 2], ['Shimei No Banpan: apodo', 1]])('%s: %i turnos enteros sin moverse ni actuar', async (variante, n) => {
    const { s, r, lanza, da, tiene, turno } = preparar();
    await lanza(r, 'ICHI303E', variante);
    expect(da().daño).toBe(160);
    expect(motivoInmovilizado(s)).toMatch(/congelado/);
    expect(motivoNoSeMueve(s)).toMatch(/congelado/);
    expect(motivoLiberarse(r, s)).toMatch(/congelado/);
    for (let i = 0; i < n; i++) {
      turno();
      expect(tiene(CONGELADO)).toBeDefined();
    }
    turno();
    expect(motivoInmovilizado(s)).toBeNull();
  });

  it('Shi no congela', async () => {
    const { r, lanza, da, tiene } = preparar();
    await lanza(r, 'ICHI303E', 'Shi');
    da();
    expect(tiene(CONGELADO)).toBeUndefined();
  });

  it('un golpe de fuego lo descongela; uno de otra cosa, no', async () => {
    const { r, lanza, golpe, da, tiene } = preparar();
    await lanza(r, 'ICHI303E', 'Shimei No Banpan');
    da();
    golpe('Taijutsu');
    da();
    expect(tiene(CONGELADO)).toBeDefined();
    golpe('Ninjutsu Katon');
    expect(da().resumen).toBeTruthy();
    expect(tiene(CONGELADO)).toBeUndefined();
  });

  it.each([['HYOT103E', 2], ['HYOT201E', 3]])('%s: sus %i segundos son de hielo y el fuego los quita', async (id, n) => {
    const { s, r, lanza, golpe, da, turno } = preparar();
    await lanza(r, id);
    da();
    expect(estadosDelMapa(s)).toContain('congelado');
    turno();
    expect(s.segundosPerdidos).toBe(n);
    expect(estadosDelMapa(s)).toEqual(expect.arrayContaining(['congelado']));
    expect(estadosDelMapa(s)).not.toContain('inmovil');
    golpe('Ninjutsu Katon');
    da();
    expect(s.segundosPerdidos).toBeUndefined();
    expect(estadosDelMapa(s)).not.toContain('congelado');
  });
});

describe('Arder', () => {
  const llamas = [{ valor: 5, tipo: 'de Daño por Turno' }];
  it.each(['Ninjutsu Hyōton', 'Ninjutsu Suiton'])('%s lo apaga', (elemento) => {
    const { golpe, da, tiene } = preparar();
    golpe('Ninjutsu Katon', llamas);
    da();
    expect(tiene('Daño por Turno')).toBeDefined();
    golpe(elemento);
    expect(da().manta).toMatch(/deja de arder/);
    expect(tiene('Daño por Turno')).toBeUndefined();
  });
  it('el veneno no se apaga con agua, y bajo el agua no se arde', () => {
    const { s, golpe, da, tiene, turno } = preparar();
    golpe('Ninjutsu', [{ valor: 5, tipo: 'de veneno por turno' }]);
    da();
    golpe('Ninjutsu Suiton');
    da();
    expect(tiene('Daño por Turno')?.veneno).toBe(true);
    s.efectos = [];
    golpe('Ninjutsu Katon', llamas);
    da();
    s.sumergido = true;
    expect(turno()).toMatch(/deja de arder/);
  });
});

describe('Senritsu: Morpheo', () => {
  it('duerme sin comparativa a quien no pasa de 35 de Inteligencia, como poco 2 turnos; se despierta solo y no se repite', async () => {
    const { s, r, lanza, tiene, turno } = preparar();
    const t = await lanza(r, 'SHIJ302E');
    expect(esOfensiva(t)).toBe(true);
    expect(sinComparar(s, t)).toBe('atacante');
    expect(caerBajoControl(r, s, t, 'ilusion')).toMatch(/se duerme/);
    expect(motivoInmovilizado(s)).toMatch(/dormido/);
    turno();
    turno();
    expect(tiene(DORMIDO)).toBeDefined();
    expect(turno()).toMatch(/se despierta/);
    for (let i = 0; i < 3; i++) {
      expect(motivoControl(r, s, t)).toMatch(/hace poco/);
      turno();
    }
    expect(motivoControl(r, s, t)).toBeNull();
  });
  it('quien pasa de 35 resiste, cansado', async () => {
    const { s, r, lanza } = preparar({ INT: 36 });
    const t = await lanza(r, 'SHIJ302E');
    expect(sinComparar(s, t)).toBe('defensor');
    const antes = atributosEnCombate(s).DES;
    expect(cansar(r, s, t)).toMatch(/cansado/);
    expect(atributosEnCombate(s).DES).toBeLessThan(antes);
  });
  it('cualquier daño lo despierta, también el veneno', async () => {
    const { s, r, lanza, golpe, da, tiene, turno } = preparar();
    caerBajoControl(r, s, await lanza(r, 'SHIJ302E'), 'ilusion');
    golpe('Taijutsu');
    expect(da().resumen).toMatch(/despierta a Sala/);
    expect(tiene(DORMIDO)).toBeUndefined();
    s.efectos = [{ nombre: DORMIDO, valor: 2, nivel: null, turnos: 3 }, { nombre: 'Daño por Turno', valor: 5, nivel: null, turnos: 3, veneno: true }];
    expect(turno()).toMatch(/despierta a Sala/);
  });
});

describe('Sordo', () => {
  it.each([['INGT202E', undefined, 4], ['SUZU102E', 'Nakigoe', 2], ['SUZU301E', undefined, 2], ['SPSE303E', undefined, 2]])('%s %s: %i turnos', async (id, variante, n) => {
    const { r, lanza, da, tiene } = preparar();
    await lanza(r, id, variante);
    da();
    expect(tiene(SORDO)).toMatchObject({ turnos: n + 1 });
  });
  it('no le entra lo que se oye y se libra de lo que ya sufría', async () => {
    const { c, s, r, lanza, tiene } = preparar();
    const t = await lanza(r, 'SHIJ003R');
    const antes = s.cuerpoActual.velocidad;
    caerEnLaIlusion(c, r, s, t);
    expect(s.cuerpoActual.velocidad).toBeLessThan(antes);
    s.efectos.push({ nombre: SORDO, valor: 2, nivel: null, turnos: 3 });
    expect(trasAlterar(c, s).join()).toMatch(/se libra de Senritsu: Adagio/);
    expect(s.cuerpoActual.velocidad).toBe(antes);
    expect(tiene(EN_ILUSION)).toBeUndefined();
    expect(motivoInmune(s, await lanza(r, 'SHIJ003R'))).toMatch(/está sordo/);
    expect(tiene('Reducción de Velocidad')).toBeUndefined();
  });
});

describe('En silencio', () => {
  it('Shinkan: solo con [MINT] igual o superior, y mientras se mantenga', async () => {
    const { s, r, lanza, tiene, turno } = preparar();
    const t = await lanza(r, 'ICHI002R');
    expect(esOfensiva(t)).toBe(true);
    expect(motivoControl(r, s, t)).toBeNull();
    s.atributos.INT = 60;
    expect(motivoControl(r, s, t)).toMatch(/no calla/);
    s.atributos.INT = 30;
    caerBajoControl(r, s, t, 'control_mental');
    expect(motivoCooldown(s, 'SUZU001R')).toMatch(/necesita la voz/);
    expect(motivoCooldown(s, 'KATO001R')).toBeNull();
    turno();
    expect(tiene(SILENCIO)).toBeDefined();
    r.mantenidas = [];
    turno();
    expect(tiene(SILENCIO)).toBeUndefined();
  });
  it('Ake No Kiwa: 2 turnos, y corta la voz que mantenía', async () => {
    const { c, s, r, lanza, tiene } = preparar();
    await lanza(s, 'SUZU202E');
    expect(s.mantenidas).toHaveLength(1);
    caerEnLaIlusion(c, r, s, await lanza(r, 'CHIN302E'));
    expect(trasAlterar(c, s).join()).toMatch(/no puede seguir manteniendo/);
    expect(tiene(SILENCIO)).toMatchObject({ turnos: 3 });
    expect(motivoSinVoz(s, 'ICHI101B')).not.toBeNull();
    expect(s.mantenidas).toHaveLength(0);
  });
});

describe('Ciego', () => {
  it.each([['PAKU302E', 2], ['SPSE303E', 3]])('%s: 10 de Reducción de Visión', async (id, turnos) => {
    const { r, lanza, da, tiene } = preparar();
    await lanza(r, id);
    da();
    expect(tiene('Reducción de Visión')).toMatchObject({ valor: 10, turnos });
  });
  it('Hi No Me protege de Hoshasen', async () => {
    const { s, r, lanza, da } = preparar();
    await lanza(s, 'PAKU301E');
    await lanza(r, 'PAKU302E');
    expect(da().resumen).toMatch(/Hi No Me/);
  });
  it('Toshutsu, solo si le da en la cara (crítico)', async () => {
    const { r, lanza, da, tiene } = preparar();
    await lanza(r, 'INTO201E');
    da();
    expect(tiene('Reducción de Visión')).toBeUndefined();
    dado.mockReturnValue(0.99);
    await lanza(r, 'INTO201E');
    expect(da().resumen).toMatch(/en la cara/);
    dado.mockReturnValue(0);
    expect(tiene('Reducción de Visión')).toMatchObject({ valor: 10 });
  });
});

describe('De piedra y enterrado', () => {
  it('Kame Suihou: 3 turnos en la espuma, sin mantener nada', async () => {
    const { s, r, lanza, da, tiene, turno } = preparar();
    await lanza(s, 'PAKU301E');
    await lanza(r, 'INTO103E');
    da();
    expect(motivoInmovilizado(s)).toMatch(/espuma/);
    expect(s.mantenidas).toHaveLength(0);
    expect(estadosDelMapa(s)).toEqual(['piedra']);
    for (let i = 0; i < 3; i++) turno();
    expect(tiene(ESPUMA)).toBeDefined();
    turno();
    expect(tiene(ESPUMA)).toBeUndefined();
  });
  it('Shinjūzanshu, con el Moguragakure: se sale con Fuerza contra la Resistencia del Rocoso', async () => {
    const { s, r, lanza, da, turno } = preparar({ FUE: 39 });
    await lanza(r, 'DOTO003R', undefined, ['DOTO303E']);
    expect(da().resumen).toMatch(/Shinjūzanshu.*40/);
    turno();
    expect(motivoInmovilizado(s)).toMatch(/apresado/);
    expect(motivoLiberarse(r, s)).toBeNull();
    s.atrapado = 0;
    expect(resistir(r, s, 'control_fisico', true)).toMatchObject({ atacante: 40, defensor: 39, gana: 'atacante' });
    s.atributos.FUE = 45;
    expect(resistir(r, s, 'control_fisico', true).gana).toBe('defensor');
  });
  it('sin declararla, el Moguragakure no entierra a nadie', async () => {
    const { r, lanza } = preparar();
    expect(esOfensiva(await lanza(r, 'DOTO003R'))).toBe(false);
  });
});

describe('Lo demás que se anula', () => {
  const efecto = (nombre: string, mas = {}) => ({ nombre, valor: 5, nivel: null, turnos: 3, ...mas });
  it('inconsciente: sin pánico, decaimiento ni confusión, y recupera el Sigilo', () => {
    const { s, golpe, da } = preparar();
    s.efectos.push(efecto('Pánico'), efecto('Decaimiento'), efecto('Confusión', { nivel: 'medio' }), efecto('Sangrado', { nivel: 'básico' }));
    s.cuerpoActual.sigilo -= 7;
    s.vida = 5;
    golpe('Taijutsu');
    expect(da().resumen).toMatch(/deja de sufrir/);
    expect(s.efectos.map((e) => e.nombre)).toEqual(['Sangrado']);
    expect(s.cuerpoActual.sigilo).toBe(60);
  });
  it('volando y congelado: cae', () => {
    const { c, s } = preparar();
    s.efectos.push(efecto('Volando', { turnos: null }));
    s.pos = { x: 50, y: 50, z: 20 };
    expect(enVuelo(s)).toBe(true);
    s.efectos.push(efecto(CONGELADO));
    expect(enVuelo(s)).toBe(false);
    expect(trasAlterar(c, s).join()).toMatch(/cae/);
    expect(s.cayendo).toBeDefined();
  });
  it('los que dejan quieto no se suman: se ve el que manda, y repetirlo no lo alarga', () => {
    const { s } = preparar();
    const ver = (...n: string[]) => {
      s.efectos = n.map((x) => efecto(x));
      return estadosDelMapa(s);
    };
    expect(ver('Aturdido', 'Inmovilización', DORMIDO, CONGELADO, ESPUMA)).toEqual(['piedra']);
    expect(ver('Aturdido', 'Inmovilización', DORMIDO, CONGELADO)).toEqual(['congelado']);
    expect(ver('Aturdido', 'Inmovilización', DORMIDO)).toEqual(['dormido']);
    expect(ver('Aturdido', 'Inmovilización')).toEqual(['inmovil']);
    expect(ver('Aturdido', 'Sangrado', SORDO, SILENCIO)).toEqual(['aturdido', 'sangrado', 'silencio', 'sordo']);
  });
});
