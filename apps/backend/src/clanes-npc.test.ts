import { fileURLToPath } from 'node:url';
import {
  accionesLibres, aplicarCuracion, atributosEnCombate, empezarCombate, finDeTurno, maximoDeLaTecnica, motivoCooldown, motivoInmovilizado, motivoTerreno, pagarChakra, registrarTecnica, resistir, resolverAtaque, usoDeTecnica, costePorUnidad,
  type Atr, type Defensa, type Participante, type TecnicaLanzada,
} from '@shinobi/motor';
import { describe, expect, it, vi } from 'vitest';

import { conVariante, lanzada } from './herramientas/sesion.js';
import { tecnicaParaUso } from './uso-tecnica.js';

// Sin críticos: el dado siempre saca 1.
vi.spyOn(Math, 'random').mockReturnValue(0);

const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
// CCK 80: MCCK 4, CCK/2 40. FUE 40: MFUE 2.
const atr: Atr = { FUE: 40, DES: 40, CCK: 80, INT: 60 };

function preparar() {
  const cuerpo = { salud: 20, velocidad: 20, tenketsu: 20, sigilo: 20 };
  const c = empezarCombate({ nombre: 'Sala', atributos: atr, cuerpo }, [{ nombre: 'Ren', atributos: atr, cuerpo }, { nombre: 'Kiba', atributos: atr, cuerpo }]);
  const [s, r, k] = c.participantes as [Participante, Participante, Participante];
  for (const p of c.participantes) {
    p.vida = p.vidaMax = 1000;
    p.chakra = p.chakraMax = 5000;
  }
  const lee = async (id: string, variante?: string) => {
    const t0 = await tecnicaParaUso(rutaDocs, id, true);
    if ('motivo' in t0) throw new Error(t0.motivo);
    return conVariante(t0, variante);
  };
  const lanza = async (p: Participante, id: string, variante?: string, mas: Partial<TecnicaLanzada> = {}, aliados?: Participante[]) => {
    const t = await lee(id, variante);
    const uso = usoDeTecnica(t, [], 'activar', atributosEnCombate(p));
    if ('motivo' in uso) throw new Error(`${id}: ${uso.motivo}`);
    const l = { ...lanzada(t, uso, atributosEnCombate(p)), ...mas };
    const notas = registrarTecnica(p, l, { combate: c, porTurno: t.datos.coste.porTurno, aliados });
    return { l, notas, chakra: uso.chakra, porTurno: t.datos.coste.porTurno };
  };
  const golpe = (p: Participante, naturaleza: string, valor = 100, mas: Partial<TecnicaLanzada> = {}) =>
    registrarTecnica(p, { id: `X${valor}R`, nombre: 'Golpe', naturaleza, nivel: 1, efectos: [{ valor, tipo: 'de Daño' }], ...mas }, { combate: c });
  const da = (a: Participante, o: Participante, d: Defensa = 'ninguna') => {
    const x = resolverAtaque(c, a.nombre, o.nombre, d);
    if ('motivo' in x) throw new Error(x.motivo);
    return x;
  };
  return { c, s, r, k, lee, lanza, golpe, da };
}

describe('clanes de NPC con los patrones del motor (22-12-2026)', () => {
  it('Rakanken: cambia Control de Chakra por Fuerza o Resistencia según el nivel del árbol', async () => {
    const { r, s, lanza, golpe, da } = preparar();
    const x = await lanza(r, 'RAKA101B', 'Lanza 4');
    expect([x.chakra, x.porTurno]).toEqual([25, 15]);
    expect(atributosEnCombate(r)).toMatchObject({ FUE: 60, CCK: 60 });
    const y = await lanza(r, 'RAKA101B', 'Armadura 5');
    expect([y.chakra, y.porTurno]).toEqual([25, 25]);
    expect(atributosEnCombate(r)).toMatchObject({ FUE: 40, CCK: 50 });
    golpe(s, 'Taijutsu');
    expect(da(s, r).daño).toBeGreaterThan(0);
    expect(r.vida).toBe(1000 - (100 - 30 - 5)); // Armadura 5 y la pasiva Rakan
    golpe(s, 'Katon');
    da(s, r);
    expect(r.vida).toBe(935 - 70);
  });

  it('Shishi Gekko desvía Taijutsu si gana en Fuerza, hasta nivel 2 (3 desde el nivel 4 del árbol)', async () => {
    const { r, s, lanza, golpe, da, c } = preparar();
    r.atributos = { ...atr, FUE: 41 };
    golpe(s, 'Taijutsu');
    await lanza(r, 'RAKA201E');
    expect(da(s, r, 'reflejo').resumen).toMatch(/desvía/);
    expect(r.vida).toBe(1000);
    golpe(s, 'Taijutsu', 90, { nivel: 3 });
    await lanza(r, 'RAKA201E');
    expect(resolverAtaque(c, 'Sala', 'Ren', 'reflejo')).toHaveProperty('motivo');
    await lanza(r, 'RAKA201E', undefined, { nivelArbol: 4 });
    expect(da(s, r, 'reflejo').receptor).toBeNull();
    r.atributos = atr; // igualados: no gana
    golpe(s, 'Taijutsu', 80);
    await lanza(r, 'RAKA201E');
    expect(da(s, r, 'reflejo').resumen).toMatch(/no gana en Fuerza/);
    expect(r.vida).toBe(1000 - 75);
  });

  it('Bakuonpa saca de los 15 metros y deja un 12 % de Daño aumentado 2 turnos', async () => {
    const { c, r, s, lanza, golpe, da } = preparar();
    c.mapa = { ancho: 100, alto: 100, elementos: [] } as never;
    r.pos = { x: 50, y: 50 };
    s.pos = { x: 55, y: 50 };
    await lanza(r, 'SUZU101E');
    da(r, s);
    expect(s.vida).toBe(960);
    expect(s.pos.x).toBeCloseTo(65, 1);
    golpe(r, 'Katon', 50, { suelta: true });
    da(r, s);
    expect(s.vida).toBe(960 - 56);
    for (let i = 0; i < 3; i++) finDeTurno(c);
    expect(s.efectos).toEqual([]);
  });

  it('Nagai Kugi: Sangrado en los golpes blancos desde el nivel 3 del árbol, no en otros Taijutsus', async () => {
    const { r, s, lanza, golpe, da } = preparar();
    await lanza(r, 'IZUN001R');
    golpe(r, 'Taijutsu', 10, { id: 'TAIJ001R' });
    da(r, s);
    expect(s.efectos).toEqual([]);
    await lanza(r, 'IZUN001R', undefined, { nivelArbol: 3 });
    golpe(r, 'Taijutsu', 10);
    da(r, s);
    expect(s.efectos).toEqual([]);
    golpe(r, 'Taijutsu', 10, { id: 'TAIJ002R' });
    da(r, s);
    expect(s.efectos.map((e) => [e.nombre, e.valor])).toEqual([['Sangrado', 4]]);
  });

  it('Suto Rakki evade una ofensiva desde el turno siguiente, y se pierde si gasta en otra cosa', async () => {
    const { c, r, s, lanza, golpe, da } = preparar();
    expect((await lanza(r, 'IZUN301E', 'Suto Rakki')).chakra).toBe(40);
    golpe(s, 'Katon', 10);
    da(s, r);
    expect(r.vida).toBe(990);
    finDeTurno(c);
    golpe(s, 'Katon', 20);
    expect(da(s, r).resumen).toMatch(/evade/);
    golpe(s, 'Katon', 30);
    da(s, r);
    expect(r.vida).toBe(960);
    finDeTurno(c);
    finDeTurno(c);
    await lanza(r, 'IZUN301E', 'Suto Rakki');
    golpe(r, 'Katon', 10);
    finDeTurno(c);
    golpe(s, 'Katon', 40);
    da(s, r);
    expect(r.vida).toBe(920);
  });

  it('Houshoku Bakemono devora un ninjutsu de hasta [CCKx1] y suma la mitad a la siguiente', async () => {
    const { c, r, s, lanza, golpe, da } = preparar();
    golpe(s, 'Katon', 81);
    expect((await lanza(r, 'IZUN301E', 'Houshoku Bakemono')).chakra).toBe(80);
    expect(resolverAtaque(c, 'Sala', 'Ren', 'reflejo')).toHaveProperty('motivo');
    c.pendientes = [];
    golpe(s, 'Katon', 80);
    da(s, r, 'reflejo');
    expect(r.vida).toBe(1000);
    golpe(r, 'Katon', 10);
    da(r, s);
    golpe(r, 'Katon', 11);
    da(r, s);
    expect(s.vida).toBe(1000 - 50 - 11);
  });

  it('Koya Kahi quita Veneno, Quemadura y Sangrado, y cura', async () => {
    const { r, s, lanza, golpe, da } = preparar();
    golpe(r, 'Katon', 100, { efectos: [{ valor: 100, tipo: 'de Daño' }, { valor: 30, tipo: 'de Sangrado' }, { valor: 30, tipo: 'de Lesión por Quemadura' }, { valor: 5, tipo: 'de Veneno' }] });
    da(r, s);
    expect(s.efectos).toHaveLength(3);
    const { l } = await lanza(s, 'NAGA203E');
    expect(aplicarCuracion(s, l.efectos).curadas).toHaveLength(3);
    expect(s.efectos).toEqual([]);
    expect(s.cuerpoActual).toEqual(s.cuerpo);
    expect(s.vida).toBeGreaterThan(900);
  });

  it('Tenrou: el sello quema la mitad del Chakra gastado, todo en el nivel 5', async () => {
    const { c, r, s, lanza, golpe, da } = preparar();
    expect((await lanza(r, 'TENR102E', 'Tenrou')).chakra).toBe(70);
    da(r, s);
    expect(s.vida).toBe(880);
    pagarChakra(s, 41);
    expect(s.vida).toBe(860);
    expect(golpe(s, 'Katon', 10).join()).toMatch(/20 de Daño/);
    await lanza(r, 'TENR102E', 'Tenrou', { nivelArbol: 5 });
    da(r, s);
    pagarChakra(s, 40);
    expect(s.vida).toBe(860 - 120 - 40);
    for (let i = 0; i < 3; i++) finDeTurno(c);
    const vida = s.vida;
    pagarChakra(s, 40);
    expect(s.vida).toBe(vida);
  });

  it('Butou-Ka sube a un solo aliado, y nada si está solo', async () => {
    const { c, s, r, k, lanza } = preparar();
    await lanza(r, 'SHII002R');
    expect(k.cuerpoActual.velocidad).toBe(24);
    expect(k.efectos.some((e) => e.bono && e.valor === 4)).toBe(true);
    expect(r.efectos).toEqual([]);
    await lanza(s, 'SHII002R');
    expect(c.participantes.map((p) => p.cuerpoActual.velocidad)).toEqual([20, 20, 24]);
  });

  it('Sousai No Ne anula los genjutsus del campo', async () => {
    const { c, s, r, lanza } = preparar();
    s.clones = { tecnica: 'Bunshin', cantidad: 2 };
    registrarTecnica(s, { id: 'Y1', nombre: 'Ilusión', naturaleza: 'Genjutsu', nivel: 2, efectos: [] }, { combate: c, porTurno: 10 });
    await lanza(r, 'SHII203E');
    expect(s.clones).toBeUndefined();
    expect(s.mantenidas).toEqual([]);
  });

  it('animales de tinta: cada sanguijuela cobra y golpea aparte; Batto ciega; Tori Bakuha suma al sello', async () => {
    const { s, r, lee, lanza, da } = preparar();
    const hiru = await lee('EMAK101B', 'Hiru');
    expect(costePorUnidad(hiru.datos.coste.texto)).toBe(20);
    expect(costePorUnidad((await lee('EMAK101B', 'Nezumi')).datos.coste.texto)).toBe(15);
    expect((await lee('EMAK101B', 'Sakana')).datos.coste.porTurno).toBe(10);
    expect(maximoDeLaTecnica('EMAK101B', 0)).toBe(10);
    await lanza(r, 'EMAK001R');
    da(r, s);
    expect(s.efectos.map((e) => [e.nombre, e.valor])).toEqual([['Reducción de Visión', 10]]);
    await lanza(r, 'EMAK102E');
    da(r, s);
    expect(s.vida).toBe(1000 - 64);
  });

  it('Kakusei Seikaku: se despierta con un material y cada orden cuesta 15, sin cooldown', async () => {
    const { r, s, lanza, golpe, da } = preparar();
    expect(motivoTerreno(r, 'DOKA301E', 'Despertar')).toMatch(/material/);
    await lanza(r, 'DOKA101B', 'Moku');
    expect(motivoTerreno(r, 'DOKA301E', 'Atacar')).toMatch(/Despertar/);
    expect(motivoTerreno(r, 'DOKA301E', 'Despertar')).toBeNull();
    expect((await lanza(r, 'DOKA301E', 'Despertar')).chakra).toBe(110);
    expect(r.mantenidas.find((m) => m.id === 'DOKA301E')!.porTurno).toBe(40);
    await lanza(r, 'DOKA101B', 'Kongou');
    const x = await lanza(r, 'DOKA301E', 'Atacar');
    expect([x.chakra, x.porTurno]).toEqual([15, null]);
    expect(motivoCooldown(r, 'DOKA301E')).toBeNull();
    da(r, s);
    expect(s.vida).toBe(840);
    await lanza(r, 'DOKA301E', 'Atrapar');
    da(r, s);
    expect(motivoInmovilizado(s)).toMatch(/Kakusei/);
    expect(resistir(r, s, 'control_fisico', true)).toMatchObject({ atacante: 100, defensor: 40 });
    expect(s.efectos.find((e) => e.nombre === 'Daño por Turno')).toMatchObject({ valor: 8, turnos: null });
    const muro = await lanza(r, 'DOKA301E', 'Muro');
    expect(muro.l.efectos.filter((e) => e.tipo === 'de Resistencia').reduce((n, e) => n + e.valor!, 0)).toBe(132);
    expect(accionesLibres(r)).toBe(3);
    golpe(s, 'Katon', 130);
    da(s, r, 'choque');
    expect(r.vida).toBe(1000);
  });
});
