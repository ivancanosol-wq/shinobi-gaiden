import { fileURLToPath } from 'node:url';
import {
  ABSORTO, EN_ILUSION, anotarDeclaracion, atributosEnCombate, caerEnLaIlusion, conDados, desactivarTecnica, empezarCombate, esIlusion, finDeTurno, fueraDelArea, intentarSalir, marcaDe, motivoCampo, motivoDeclaradas,
  motivoInmovilizado, motivoNoSeMueve, motivoSinDefensa, motivoSumar, motivoUnaVez, mover, noLlega, posicionEntre, panelCombate, registrarTecnica, resolverAtaque, romperConcentracion, topeRestriccion, trasDesactivar, usoTecnicaSuelta, usoDeTecnica,
  type Atr, type Participante, type TecnicaLanzada,
} from '@shinobi/motor';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { conVariante, lanzada, lanzadaSuelta } from './herramientas/sesion.js';
import { tecnicaSuelta } from './tecnicas-sueltas.js';
import { tecnicaParaUso } from './uso-tecnica.js';

// Ivan, 25-12-2026: «Sí, arréglalo todo», «cada turno el motor tira todo para resistir», «Tira dado».
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
const atr: Atr = { FUE: 30, DES: 30, CCK: 40, INT: 60 };
const dado = vi.spyOn(Math, 'random');
/** Los próximos 1d20: primero quien lanza la ilusión y luego quien resiste; el último se repite. */
const salen = (...n: number[]) => {
  dado.mockReset().mockReturnValue((n.at(-1)! - 0.5) / 20);
  for (const x of n) dado.mockReturnValueOnce((x - 0.5) / 20);
};
afterEach(() => void dado.mockReset().mockReturnValue(0));

function preparar(suyos: Partial<Atr> = {}) {
  dado.mockReset().mockReturnValue(0);
  const cuerpo = { salud: 60, velocidad: 40, tenketsu: 60, sigilo: 60 };
  const c = empezarCombate({ nombre: 'Sala', atributos: { ...atr, ...suyos }, cuerpo }, ['Ren', 'Kai'].map((nombre) => ({ nombre, atributos: atr, cuerpo })));
  c.mapa = { ancho: 200, alto: 200, elementos: [] } as never;
  const [s, r, k] = c.participantes as [Participante, Participante, Participante];
  [s, r, k].forEach((p, i) => {
    p.vida = p.vidaMax = p.chakra = p.chakraMax = 5000;
    p.pos = { x: 50, y: 50 + 5 * i };
  });
  const lanza = async (p: Participante, id: string, o: { con?: string[]; variante?: string; aliados?: Participante[]; notas?: string[] } = {}): Promise<TecnicaLanzada> => {
    const t0 = await tecnicaParaUso(rutaDocs, id, true);
    if ('motivo' in t0) throw new Error(t0.motivo);
    const t = conVariante(t0, o.variante);
    p.especialidades = [...new Set([...(p.especialidades ?? []), ...(o.con ?? [])])];
    const mal = motivoDeclaradas(p, { id: t.tecnica.id, naturaleza: t.datos.naturaleza }, o.con ?? []) ?? motivoSumar(c, p, t.tecnica.id);
    if (mal) throw new Error(mal);
    const uso = usoDeTecnica(t, [], 'activar', atributosEnCombate(p));
    if ('motivo' in uso) throw new Error(`${id}: ${uso.motivo}`);
    const l = lanzada(t, uso, atributosEnCombate(p));
    const notas = registrarTecnica(p, l, { combate: c, con: o.con ?? [], aliados: o.aliados, porTurno: t.datos.coste.porTurno });
    o.notas?.push(...notas);
    return l;
  };
  const suelta = async (p: Participante, id: string, nivel: number, variante?: string) => {
    const doc = (await tecnicaSuelta(rutaDocs, id))!;
    const uso = usoTecnicaSuelta(doc, { nivel, variante }, null, atributosEnCombate(p));
    if ('motivo' in uso) throw new Error(`${id}: ${uso.motivo}`);
    const l = lanzadaSuelta(doc, uso);
    registrarTecnica(p, l, { combate: c });
    return l;
  };
  const cae = (t: TecnicaLanzada, o = r, a = s) => caerEnLaIlusion(c, a, o, t, 10) ?? '';
  const efecto = (p: Participante, n: string) => p.efectos.find((e) => e.nombre === n);
  return { c, s, r, k, lanza, suelta, cae, efecto, turno: () => finDeTurno(c).join(' ') };
}

describe('La tirada', () => {
  const r = { atacante: 60, defensor: 50, gana: 'atacante' as const };
  it('1d20 en cada lado; en empate resiste, y un 20 suma 5 más', () => {
    salen(5, 15);
    expect(conDados(r)).toMatchObject({ atacante: 65, defensor: 65, gana: 'defensor', dados: { atacante: 5, defensor: 15 } });
    salen(5, 14);
    expect(conDados(r).gana).toBe('atacante');
    salen(14, 20);
    expect(conDados(r)).toMatchObject({ atacante: 74, defensor: 75, gana: 'defensor' });
  });

  it('cada turno el motor vuelve a tirar solo, con +10 por turno dentro, y al salir se va todo', async () => {
    const { r, s, lanza, cae, efecto, turno } = preparar();
    cae(await lanza(s, 'NAGA001R'));
    const con = r.cuerpoActual.velocidad;
    expect(con).toBeLessThan(40);
    // El turno en que cae ya se ha tirado.
    salen(10);
    expect(turno()).not.toMatch(/sigue en/);
    expect(marcaDe(r, s)!.valor).toBe(1);
    // Inteligencia 60 contra 40 + 10.
    salen(11, 20);
    expect(turno()).toMatch(/resiste .* sale de la ilusión: 75 \(dado 20\) contra 71 \(dado 11\)/);
    expect(efecto(r, EN_ILUSION)).toBeUndefined();
    expect(r.cuerpoActual).toMatchObject({ velocidad: 40, sigilo: 60 });
    expect(r.acciones).toBe(0);
  });

  it('si falla, el turno siguiente suma 10 más; el intento con una acción es una tirada de más', async () => {
    const { r, s, lanza, cae, turno } = preparar();
    cae(await lanza(s, 'NAGA001R'));
    turno();
    salen(15, 5);
    expect(turno()).toMatch(/sigue en .*: 55 \(dado 5\) contra 75 \(dado 15\)\. El turno que viene suma 20/);
    salen(10, 9);
    expect(intentarSalir(s, r)).toMatchObject({ atacante: 70, defensor: 69, sale: null });
    salen(10, 10);
    expect(intentarSalir(s, r).sale).toMatch(/Ren sale de/);
    expect(marcaDe(r, s)).toBeUndefined();
  });

  it('deja de mantenerla o cae quien la lanzó: la víctima sale', async () => {
    const { c, r, s, lanza, cae, turno } = preparar();
    cae(await lanza(s, 'NAGA001R'));
    desactivarTecnica(s, 'NAGA001R');
    expect(trasDesactivar(c).join()).toMatch(/Ren sale de/);
    expect(r.cuerpoActual.velocidad).toBe(40);
    s.cooldowns = {};
    cae(await lanza(s, 'NAGA001R'));
    s.vida = 0;
    turno();
    expect(marcaDe(r, s)).toBeUndefined();
  });
});

describe('Entra entera o nada', () => {
  it.each(['CHIN003R', 'CHIN301E', 'CHIN302E', 'CHIN303E:Kouhai', 'CHIN303E:Chisakuretsu', 'SHOK103E', 'INGT002R', 'INAR202E', 'INLO202E', 'INOS203E', 'INSA303E', 'NAGA101E'])('%s hace su daño al perder la tirada', async (cual) => {
    const [id, variante] = cual.split(':') as [string, string | undefined];
    const { c, r, s, lanza, cae } = preparar();
    if (id.startsWith('CHIN')) s.mantenidas.push({ id: 'CHIN101B', nombre: 'Ketsuryugan', porTurno: 0 });
    const t = await lanza(s, id, { variante });
    expect(esIlusion(t)).toBe(true);
    expect(resolverAtaque(c, 'Sala', 'Ren', 'ninguna')).toMatchObject({ motivo: expect.stringMatching(/resistir_control/) });
    const antes = r.vida;
    expect(cae(t)).toMatch(/de Daño/);
    expect(r.vida).toBeLessThan(antes);
    // Una sola vez por lanzamiento.
    const queda = r.vida;
    cae(t);
    expect(r.vida).toBe(queda);
  });

  it('ni se esquiva ni se bloquea, y el jugador lo ve en sus ventanas', async () => {
    const { c, s, r, lanza } = preparar();
    const t = await lanza(r, 'INAR202E');
    anotarDeclaracion(c, r);
    expect(motivoSinDefensa(s, 'esquiva', t)).toMatch(/es una ilusión/);
    expect(motivoSinDefensa(s, 'bloqueo', t)).toMatch(/es una ilusión/);
    expect(panelCombate(c).ataques[0]).toMatchObject({ ilusion: true });
  });
});

describe('Quieto solo donde lo dice', () => {
  it('una ilusión cualquiera deja moverse; las que atrapan, no, pero dejan actuar', async () => {
    const { r, s, lanza, suelta, cae, efecto } = preparar();
    cae(await lanza(s, 'NAGA001R'));
    expect(motivoNoSeMueve(r)).toBeNull();
    cae(await suelta(s, 'KONGEN', 5));
    expect(efecto(r, ABSORTO)).toBeDefined();
    expect(motivoNoSeMueve(r)).toMatch(/atrapado en Uzugensou/);
    expect(motivoInmovilizado(r)).toBeNull();
  });
  it('Gōmon O Otosu y Sandāgoddosutoraiku a nivel 4 quitan sus segundos de moverse', async () => {
    for (const [id, variante] of [['KIRGEN', 'Gōmon O Otosu'], ['KUMGEN', undefined]] as const) {
      const { r, s, suelta, cae } = preparar();
      cae(await suelta(s, id, 4, variante));
      expect(r.efectos.some((e) => /segundos|Inmovilización/i.test(e.nombre)), `${id}: ${r.efectos.map((e) => e.nombre).join()}`).toBe(true);
    }
  });
  it('las de área, solo a quien está dentro', async () => {
    const { c, r, k, s, suelta } = preparar();
    r.pos = { x: 50, y: 69 };
    k.pos = { x: 50, y: 72 };
    for (const [id, n] of [['KONGEN', 4], ['KIRGEN', 3], ['IWAGEN', 2]] as const) {
      const t = await suelta(s, id, n);
      const fuera = (o: Participante) => fueraDelArea(c, s, o, t, []) ?? noLlega(c, s, o, t, posicionEntre(c, s, o));
      expect(fuera(r), id).toBeNull();
      expect(fuera(k), id).not.toBeNull();
    }
  });
});

describe('Las que cambian o se suman a otra', () => {
  it('Sekai No Ishi: el Sōtaishiki como ilusión a distancia; el usuario se mueve y la víctima no; una vez por persona', async () => {
    const { r, s, lanza, cae } = preparar();
    const t = await lanza(s, 'YIN001R', { con: ['YIN101E'] });
    expect(esIlusion(t)).toBe(true);
    cae(t);
    expect(motivoNoSeMueve(r)).toMatch(/atrapado/);
    expect(motivoNoSeMueve(s)).toBeNull();
    expect(motivoUnaVez(r, t)).toMatch(/ya afectó/);
  });
  it('Meisō No Toriko: para salir hay que romper también el Control Mental', async () => {
    const { r, s, lanza, cae } = preparar();
    cae(await lanza(s, 'YIN001R', { con: ['YIN101E', 'YIN103E'] }));
    r.atributos = { ...r.atributos, CCK: 200 };
    salen(10);
    const z = intentarSalir(s, r);
    expect(z).toMatchObject({ gana: 'atacante', mente: { atacante: 60, defensor: 30 } });
    r.atributos = { ...r.atributos, DES: 80 };
    expect(intentarSalir(s, r).sale).not.toBeNull();
  });
  it('Sasayaki No Mure con Memai No Kokuin: Confusión y 1 de Mareo más por turno, que se queda', async () => {
    const { r, s, lanza, cae, efecto, turno } = preparar();
    const t = await lanza(s, 'YIN002R', { con: ['YIN201E'] });
    cae(t);
    expect(efecto(r, 'Confusión')).toBeDefined();
    await lanza(s, 'YIN203E');
    salen(20, 1);
    turno();
    turno();
    expect(efecto(r, 'Mareo')).toMatchObject({ valor: 2 });
    salen(1, 20);
    turno();
    expect(marcaDe(r, s)).toBeUndefined();
    expect(efecto(r, 'Confusión')).toBeUndefined();
    expect(efecto(r, 'Mareo')).toMatchObject({ valor: 3 });
    expect(r.cuerpoActual.sigilo).toBe(57);
  });
  it('Mahi No Shibari, Nanori No Noroi y Meishō Meikō: a la que aún no se ha resuelto o a quien ya está dentro', async () => {
    const { c, r, k, s, lanza, cae, efecto } = preparar();
    await expect(lanza(s, 'YIN102E')).rejects.toThrow(/se suma a una ilusión suya/);
    const t = await lanza(s, 'NAGA001R');
    anotarDeclaracion(c, s);
    await lanza(s, 'YIN202E');
    cae(t);
    expect(efecto(r, 'Confusión')).toBeDefined();
    c.pendientes = [];
    await lanza(s, 'YIN102E');
    expect(efecto(r, 'Parálisis')).toBeDefined();
    await lanza(s, 'UCHI101E');
    expect(marcaDe(r, s)!.dificultad!.mas).toBeGreaterThan(0);
    expect(marcaDe(k, s)).toBeUndefined();
    salen(1, 20);
    marcaDe(r, s)!.valor = 9;
    intentarSalir(s, r);
    expect(r.cuerpoActual).toMatchObject({ velocidad: 40, sigilo: 60 });
  });
  it('Iatsu No Kao: Restricción mientras dure el Henge o Genkei', async () => {
    for (const base of ['YIN003R', 'YIN301E']) {
      const { c, r, s, lanza, cae } = preparar();
      const t = await lanza(s, base);
      if (base === 'YIN301E') anotarDeclaracion(c, s);
      const iatsu = await lanza(s, 'YIN303E');
      cae(base === 'YIN301E' ? t : iatsu);
      expect(topeRestriccion(r), base).not.toBeNull();
      desactivarTecnica(s, base);
      trasDesactivar(c);
      expect(topeRestriccion(r), base).toBeNull();
    }
  });
  it('Yūkei No Jutsu: el ataque siguiente a quien ha caído es sigiloso', async () => {
    const { r, s, lanza, cae } = preparar();
    await expect(lanza(s, 'TAIJ001R', { con: ['YIN302E'] })).rejects.toThrow(/genjutsu/);
    cae(await lanza(s, 'NAGA001R', { con: ['YIN302E'] }));
    expect(r.sorpresa).toEqual({ de: 'Sala', valor: 10 });
  });
  it('Yūgen No Kiri: quien no la resiste no puede salir de la nube', async () => {
    const { c, r, s, lanza, turno } = preparar();
    r.pos = { x: 50, y: 55 };
    await lanza(s, 'KODO001R', { con: ['KODO101E'] });
    c.gases![0]!.turnos = 9;
    salen(20, 1);
    expect(turno()).toMatch(/Ren cae en Yūgen No Kiri/);
    expect(mover(c, 'Ren', { punto: { x: 50, y: 90 }, segundos: 3 })).toMatchObject({ motivo: expect.stringMatching(/rechaza salir de la nube/) });
    expect(motivoNoSeMueve(r)).toBeNull();
    salen(1, 20);
    marcaDe(r, s)!.valor = 5;
    expect(turno()).toMatch(/Ren resiste Yūgen No Kiri/);
    salen(20, 1);
    expect(turno()).not.toMatch(/cae en Yūgen/);
    expect(mover(c, 'Ren', { punto: { x: 50, y: 90 }, segundos: 3 })).toHaveProperty('resumen');
  });
  it('Hoshi Kai: +10 a la propia y saca a quien toca', async () => {
    const { r, k, s, lanza, cae } = preparar();
    const t = await lanza(s, 'NAGA001R');
    cae(t);
    cae(t, k);
    k.pos = { x: 51, y: 55 };
    salen(10);
    k.atributos = { ...k.atributos, CCK: 90 };
    const notas: string[] = [];
    await lanza(k, 'RESI003R', { con: ['RESI303E'], aliados: [r], notas });
    expect(notas.join()).toMatch(/Kai saca a Ren/);
    expect(marcaDe(r, s)).toBeUndefined();
    // Se gasta en ese intento; para el propio, otro.
    expect(intentarSalir(s, k).defensor).toBe(100);
    cae({ ...t, sufrida: [] }, k);
    await lanza(k, 'RESI003R', { con: ['RESI303E'] });
    expect(intentarSalir(s, k).defensor).toBe(110);
  });
});

describe('Lo que las corta', () => {
  it('Genso Tekina Hogo: sin genjutsus de nivel 2 o menos a su alrededor, hasta perder la concentración', async () => {
    const { c, r, s, lanza } = preparar();
    const t = { ...(await lanza(s, 'NAGA001R')), nivel: 2 };
    await lanza(r, 'MAKI102E');
    expect(motivoCampo(c, r, t)).toMatch(/neutraliza/);
    expect(motivoCampo(c, r, { ...t, nivel: 3 })).toBeNull();
    expect(romperConcentracion(r, 'por el golpe')).toMatch(/Hogo/);
    expect(motivoCampo(c, r, t)).toBeNull();
  });
  it('Magen: Shinkarasu se rompe con el daño; las demás, no', async () => {
    const { c, r, k, s, lanza, cae } = preparar();
    cae(await lanza(s, 'NAGA001R'));
    cae(await lanza(s, 'INAV203E'));
    expect(r.efectos.filter((e) => e.nombre === EN_ILUSION)).toHaveLength(2);
    registrarTecnica(k, { id: 'TAIJ001R', nombre: 'Golpe', naturaleza: 'Taijutsu', nivel: 1, efectos: [{ valor: 10, tipo: 'de Daño' }] }, { combate: c });
    k.pos = { x: 51, y: 55 };
    expect(resolverAtaque(c, 'Kai', 'Ren', 'ninguna')).toMatchObject({ resumen: expect.stringMatching(/saca a Ren de Magen: Shinkarasu/) });
    expect(r.efectos.filter((e) => e.nombre === EN_ILUSION)).toHaveLength(1);
  });
  it('Instinto De Supervivencia: ver venir un golpe baja la Inteligencia de quien lo atrapa', async () => {
    const { c, r, k, s, lanza, cae } = preparar();
    r.especialidades = ['RESI101B'];
    cae(await lanza(s, 'NAGA001R'));
    salen(10);
    const antes = intentarSalir(s, r).atacante;
    registrarTecnica(k, { id: 'TAIJ001R', nombre: 'Golpe', naturaleza: 'Taijutsu', nivel: 1, efectos: [{ valor: 10, tipo: 'de Daño' }] }, { combate: c });
    k.pos = { x: 51, y: 55 };
    resolverAtaque(c, 'Kai', 'Ren', 'ninguna');
    // Por sorpresa no se activa.
    expect(intentarSalir(s, r).atacante).toBe(Math.max(0, antes - 10 - 5 * 3) + 10);
  });
  it('Kawazu Gasshō frena mientras se esté dentro del coro', async () => {
    const { r, s, lanza, cae, turno } = preparar();
    cae(await lanza(s, 'INGA303E'));
    expect(r.cuerpoActual.velocidad).toBeLessThan(40);
    r.pos = { x: 199, y: 199 };
    turno();
    expect(r.cuerpoActual).toMatchObject({ velocidad: 40, sigilo: 60 });
  });
});
