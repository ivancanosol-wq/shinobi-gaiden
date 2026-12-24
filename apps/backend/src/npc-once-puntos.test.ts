import { fileURLToPath } from 'node:url';
import {
  accionesLibres, aplicarCuracion, atributosEnCombate, buscarParticipante, caerBajoControl, cierraGraves, dispararCargas, empezarCombate, esOrdenDeEscudo, estadoCombate, estaInconsciente, finDeTurno, golpeDeInvocacion, motivoControl,
  motivoControlado, motivoCooldown, motivoCuraSaibou, motivoInmovilizado, motivoNiji, motivoSer, motivoTensei, mover, movimientosLibres, ordenarASer, pagarChakra, quienGasta, registrarTecnica, resolverAtaque, sinComparar, soltarDe, usoDeTecnica,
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
  c.mapa = { ancho: 100, alto: 100, elementos: [] } as never;
  const [s, r, k] = c.participantes as [Participante, Participante, Participante];
  c.participantes.forEach((p, i) => {
    p.vida = p.vidaMax = 1000;
    p.chakra = p.chakraMax = 5000;
    p.pos = { x: 50 + i, y: 50 };
  });
  const lanza = async (p: Participante, id: string, variante?: string, mas: Partial<TecnicaLanzada> = {}, aliados?: Participante[]) => {
    const t0 = await tecnicaParaUso(rutaDocs, id, true);
    if ('motivo' in t0) throw new Error(t0.motivo);
    const t = conVariante(t0, variante);
    const uso = usoDeTecnica(t, [], 'activar', atributosEnCombate(p));
    if ('motivo' in uso) throw new Error(`${id}: ${uso.motivo}`);
    const l = { ...lanzada(t, uso, atributosEnCombate(p)), ...mas };
    const notas = registrarTecnica(p, l, { combate: c, porTurno: t.datos.coste.porTurno, aliados });
    return { l, notas, chakra: uso.chakra, porTurno: t.datos.coste.porTurno };
  };
  const golpe = (p: Participante, valor: number, naturaleza = 'Taijutsu', mas: Partial<TecnicaLanzada> = {}) =>
    registrarTecnica(p, { id: `X${valor}R`, nombre: 'Golpe', naturaleza, nivel: 1, efectos: [{ valor, tipo: 'de Daño' }], ...mas }, { combate: c });
  const da = (a: Participante, o: Participante | string, d: Defensa = 'ninguna') => {
    const x = resolverAtaque(c, a.nombre, typeof o === 'string' ? o : o.nombre, d);
    if ('motivo' in x) throw new Error(x.motivo);
    return x;
  };
  const turno = () => {
    for (const p of c.participantes) p.chakra = p.chakraMax = Math.max(p.chakraMax, p.chakra);
    return finDeTurno(c);
  };
  const ser = (n: string) => buscarParticipante(c, n)!;
  const orden = (n: string, o?: string) => {
    const x = ordenarASer(c, n, o);
    if ('motivo' in x) throw new Error(x.motivo);
    return x.resumen;
  };
  return { c, s, r, k, lanza, golpe, da, turno, ser, orden };
}

describe('mandan en el cuerpo o la mente de otro (22-12-2026)', () => {
  it('Nitari Ishi: piernas, torso y entero; sale con un golpe de más Daño que la Inteligencia', async () => {
    const { r, s, k, lanza, golpe, da, turno } = preparar();
    const { l } = await lanza(r, 'NAGA301E');
    expect(resolverAtaque({ participantes: [r, s], turno: 1 } as never, 'Ren', 'Sala', 'ninguna')).toHaveProperty('motivo');
    expect(caerBajoControl(r, s, l)).toMatch(/piernas/);
    expect(motivoInmovilizado(s, 'Taijutsu')).toBeNull();
    turno();
    expect(s.efectos[0]?.valor).toBe(1);
    turno();
    expect(motivoInmovilizado(s, 'Taijutsu')).toMatch(/torso/);
    expect(motivoInmovilizado(s, 'Ninjutsu')).toBeNull();
    turno();
    expect(motivoInmovilizado(s, 'Ninjutsu')).toMatch(/todo el cuerpo/);
    golpe(k, 60);
    da(k, s);
    expect(s.efectos).toHaveLength(1);
    golpe(k, 61);
    da(k, s);
    expect(s.efectos).toHaveLength(0);
    expect(motivoInmovilizado(s)).toBeNull();
  });

  it('Aikou Ishi: ni choque ni bloqueo; al turno 4 estatua; romperla libera sin herir; acaba al caer quien la lanza', async () => {
    const { c, r, s, k, lanza, golpe, da, turno } = preparar();
    await lanza(r, 'NAGA302E');
    expect(resolverAtaque(c, 'Ren', 'Sala', 'bloqueo')).toHaveProperty('motivo');
    da(r, s);
    expect(mover(c, 'Sala', { x: 40, y: 50 } as never)).toHaveProperty('motivo');
    for (let i = 0; i < 4; i++) turno();
    expect(s.efectos[0]?.valor).toBe(4);
    const vida = s.vida;
    golpe(k, 80);
    da(k, s);
    expect(s.vida).toBe(vida);
    expect(s.efectos).toHaveLength(0);
    delete r.cooldowns.NAGA302E;
    await lanza(r, 'NAGA302E');
    da(r, s);
    expect(s.efectos).toHaveLength(1);
    golpe(k, 5000);
    da(k, r);
    expect(s.efectos).toHaveLength(0);
  });

  it('Hebi Aikyou: controla ese turno y los 2 siguientes, y no contra su vida', async () => {
    const { c, r, s, lanza, golpe, turno } = preparar();
    const { l } = await lanza(r, 'NAGA103E');
    caerBajoControl(r, s, l);
    expect(motivoControlado(s)).toMatch(/Ren controla/);
    golpe(s, 50);
    expect(resolverAtaque(c, 'Sala', 'Sala', 'ninguna')).toHaveProperty('motivo');
    turno();
    turno();
    expect(motivoControlado(s)).not.toBeNull();
    turno();
    expect(motivoControlado(s)).toBeNull();
  });

  it('Shihai No Enshuu: solo a quien ya tocó un jutsu Kujaku y no puede moverse', async () => {
    const { r, s, k, lanza } = preparar();
    const { l } = await lanza(r, 'KUJA301E');
    expect(motivoControl(r, s, l)).toMatch(/Kujaku/);
    s.kujaku = true;
    expect(motivoControl(r, s, l)).toMatch(/paralizado/);
    s.efectos.push({ nombre: 'Parálisis', valor: 4, nivel: null, turnos: 1 });
    expect(motivoControl(r, s, l)).toBeNull();
    expect(sinComparar(s, l)).toBe('atacante');
    caerBajoControl(r, s, l);
    expect(motivoInmovilizado(s)).toMatch(/marioneta/);
    expect(motivoControl(r, k, l)).not.toBeNull();
    expect(soltarDe(r, s)).toMatch(/Shihai/);
    expect(motivoInmovilizado(s)).toBeNull();
  });

  it('Sunekosuri: posee, no ataca mientras tanto y sale con un golpe de [CCKx1]', async () => {
    const { r, s, k, lanza, golpe, da } = preparar();
    const { l } = await lanza(r, 'IZUN302E');
    caerBajoControl(r, s, l);
    expect(motivoControlado(s)).toMatch(/Ren/);
    golpe(k, 79);
    da(k, s);
    expect(motivoControlado(s)).not.toBeNull();
    golpe(k, 80);
    da(k, s);
    expect(motivoControlado(s)).toBeNull();
  });

  it('Kioku: olvida la técnica mientras se mantenga', async () => {
    const { c, r, s, lanza } = preparar();
    await expect(lanza(r, 'SHII103E')).rejects.toThrow(/ID/);
    const { l } = await lanza(r, 'SHII103E', 'kato101e');
    caerBajoControl(r, s, l);
    expect(motivoCooldown(s, 'KATO101E')).toMatch(/no recuerda/);
    expect(motivoCooldown(s, 'KATO102E')).toBeNull();
    r.chakra = r.chakraMax = 1;
    finDeTurno(c);
    expect(motivoCooldown(s, 'KATO101E')).toBeNull();
  });

  it('Hebikimo: brazo −1 acción, pierna −1 de movimiento, 2 turnos', async () => {
    const { r, s, lanza, da, turno } = preparar();
    turno();
    const [a, m] = [accionesLibres(s), movimientosLibres(s)];
    await lanza(r, 'NAGA201E', 'Brazo');
    da(r, s);
    expect([accionesLibres(s), movimientosLibres(s)]).toEqual([a - 1, m]);
    expect(s.vida).toBe(960);
    delete r.cooldowns.NAGA201E;
    await lanza(r, 'NAGA201E', 'Pierna');
    da(r, s);
    expect([accionesLibres(s), movimientosLibres(s)]).toEqual([a - 1, m - 1]);
    turno();
    turno();
    expect(accionesLibres(s)).toBe(a - 1);
    turno();
    expect([accionesLibres(s), movimientosLibres(s)]).toEqual([a, m]);
  });

  it('Kai Denpa: siente el daño sin perder Vida y cae inconsciente, no muere', async () => {
    const { r, s, k, lanza, golpe, da } = preparar();
    r.vida = r.vidaMax = 5000;
    const { l } = await lanza(r, 'SUZU302E');
    caerBajoControl(r, s, l);
    golpe(k, 600);
    da(k, r);
    expect([s.vida, estaInconsciente(s)]).toEqual([1000, false]);
    golpe(k, 601);
    da(k, r);
    expect([s.vida, estaInconsciente(s)]).toEqual([1000, true]);
  });

  it('Koshi Tandan: un turno dibujando; al sellado no le llega nada y un aliado lo libera con [CCKx1]', async () => {
    const { c, r, s, lanza, golpe, da, turno } = preparar();
    await lanza(r, 'EMAK302E');
    expect(resolverAtaque(c, 'Ren', 'Sala', 'ninguna')).toHaveProperty('motivo');
    turno();
    expect(dispararCargas(c).join()).toMatch(/suelta el tigre/);
    da(r, s);
    expect(motivoInmovilizado(s)).not.toBeNull();
    golpe(r, 50);
    expect(resolverAtaque(c, 'Ren', 'Sala', 'ninguna')).toHaveProperty('motivo');
    const aliada = c.participantes[2]!;
    aliada.aliado = true;
    golpe(aliada, 80);
    da(aliada, 'presa de Ren');
    expect(motivoInmovilizado(s)).toBeNull();
  });
});

describe('seres creados por técnicas de clan (22-12-2026)', () => {
  it('león de tinta: Vida [CCKx1], acción del usuario, a 25 m, 5 turnos y dos como mucho', async () => {
    const { c, r, s, lanza, da, turno, ser, orden } = preparar();
    const antes = accionesLibres(r);
    await lanza(r, 'EMAK002R');
    const leon = ser('León de tinta');
    expect(leon.vida).toBe(80);
    expect(quienGasta(c, leon)).toBe(r);
    leon.pos = { ...s.pos! };
    orden('León de tinta');
    expect(accionesLibres(r)).toBe(antes - 1);
    da(leon, s);
    expect(s.vida).toBe(920);
    expect(motivoSer(c, r, 'EMAK002R')).toBeNull();
    await lanza(r, 'EMAK002R');
    expect(ser('León de tinta 2').vida).toBe(80);
    expect(motivoSer(c, r, 'EMAK002R')).toMatch(/ya tiene 2/);
    expect(mover(c, 'León de tinta', { x: 90, y: 50 } as never)).toHaveProperty('motivo');
    for (let i = 0; i < 5; i++) turno();
    expect(ser('León de tinta')).toBeUndefined();
  });

  it('dragón de tinta: 140 de Vida, Kui sangra; ni con leones ni más de 6 turnos', async () => {
    const { c, r, s, lanza, da, turno, ser, orden } = preparar();
    await lanza(r, 'EMAK003R');
    const d = ser('Dragón de tinta');
    expect(d.vida).toBe(140);
    d.pos = { ...s.pos! };
    orden('Dragón de tinta', 'Kui');
    da(d, s);
    expect(s.vida).toBe(920);
    expect(s.efectos.some((e) => e.nombre === 'Sangrado')).toBe(true);
    expect(motivoSer(c, r, 'EMAK003R')).toMatch(/ya tiene/);
    for (let i = 0; i < 6; i++) turno();
    expect(ser('Dragón de tinta')).toBeUndefined();
    expect(r.mantenidas).toEqual([]);
  });

  it('Chousin Giga: Angyo protege con Fuusa y mientras duran no hay otra invocación', async () => {
    const { c, r, s, lanza, golpe, da, turno, ser, orden } = preparar();
    await lanza(r, 'EMAK301E');
    expect([ser('Angyo').vida, ser('Ungyo').vida]).toEqual([120, 80]);
    expect(motivoSer(c, r, 'EMAK002R')).toMatch(/Angyo y Ungyo/);
    expect(esOrdenDeEscudo(ser('Angyo'), 'fuusa')).toBe(true);
    expect(ordenarASer(c, 'Ungyo', 'fuusa')).toHaveProperty('motivo');
    golpe(s, 100, 'Ninjutsu');
    orden('Angyo', 'fuusa');
    da(s, r, 'choque');
    expect(r.vida).toBe(980);
    for (let i = 0; i < 3; i++) turno();
    expect(ser('Angyo')).toBeUndefined();
    expect(motivoSer(c, r, 'EMAK002R')).toBeNull();
  });

  it('bestia Kujaku: una orden por turno, cae con un golpe, inmune a arrojadizas; Gou exige Kemono', async () => {
    const { c, r, s, lanza, golpe, da, turno, ser, orden } = preparar();
    expect(motivoSer(c, r, 'KUJA003R', 'Gou')).toMatch(/Kemono/);
    const k1 = await lanza(r, 'KUJA003R', 'Kemono');
    expect([k1.chakra, k1.porTurno]).toEqual([50, 40]);
    const b = ser('Bestia Kujaku');
    b.pos = { ...s.pos! };
    orden('Bestia Kujaku', 'Hitto');
    da(b, s);
    expect(s.vida).toBe(920);
    expect(s.kujaku).toBe(true);
    expect(ordenarASer(c, 'Bestia Kujaku', 'Takku')).toHaveProperty('motivo');
    golpe(s, 30, 'Bukijutsu', { arma: 'arrojadiza' });
    da(s, b);
    expect(b.vida).toBe(1);
    turno();
    delete r.cooldowns.KUJA003R;
    const g = await lanza(r, 'KUJA003R', 'Gou');
    expect([g.chakra, g.porTurno]).toEqual([65, 50]);
    expect(ser('Bestia Kujaku')).toBeUndefined();
    const gou = ser('Bestia Kujaku Gou');
    expect(gou.vida).toBe(80);
    gou.pos = { ...s.pos! };
    const antes = s.vida;
    orden('Bestia Kujaku Gou', 'Takku');
    da(gou, s);
    expect(antes - s.vida).toBe(94); // CCK 90 + MCCK 4
  });

  it('Kamu agarra y suelta al desaparecer la bestia', async () => {
    const { r, s, k, lanza, golpe, da, turno, ser, orden } = preparar();
    await lanza(r, 'KUJA003R', 'Kemono');
    const b = ser('Bestia Kujaku');
    b.pos = { ...s.pos! };
    orden('Bestia Kujaku', 'Kamu');
    da(b, s);
    expect(motivoInmovilizado(s)).not.toBeNull();
    golpe(k, 10, 'Ninjutsu');
    da(k, b);
    turno();
    expect(ser('Bestia Kujaku')).toBeUndefined();
    expect(motivoInmovilizado(s)).toBeNull();
    expect(r.mantenidas).toEqual([]);
  });

  it('dragón Kujaku: sobrevive a 3 golpes, segunda orden por 65 de Chakra', async () => {
    const { c, r, s, k, lanza, golpe, da, ser, orden } = preparar();
    await lanza(r, 'KUJA302E');
    const d = ser('Dragón Kujaku');
    d.pos = { ...s.pos! };
    orden('Dragón Kujaku', 'Zan');
    da(d, s);
    expect(s.vida).toBe(1000 - 120);
    const chakra = r.chakra;
    expect(orden('Dragón Kujaku', 'Tsubasa')).toMatch(/vuela/);
    expect(chakra - r.chakra).toBe(65);
    expect(ordenarASer(c, 'Dragón Kujaku', 'Zan')).toHaveProperty('motivo');
    for (let i = 0; i < 3; i++) {
      golpe(k, 300, 'Ninjutsu', { id: `Y${i}R` });
      da(k, d);
    }
    expect(d.vida).toBe(1);
    golpe(k, 300, 'Ninjutsu', { id: 'Y9R' });
    da(k, d);
    expect(d.vida).toBe(0);
  });

  it('Aokuchinawa: hasta 2 serpientes, cada una con su Vida y su toxina', async () => {
    const { r, s, lanza, da, ser, orden } = preparar();
    await lanza(r, 'NAGA202E', undefined, { golpes: 2 });
    expect([ser('Aokuchinawa').vida, ser('Aokuchinawa 2').vida]).toEqual([80, 80]);
    ser('Aokuchinawa').pos = { ...s.pos! };
    orden('Aokuchinawa');
    da(ser('Aokuchinawa'), s);
    expect(s.vida).toBe(880);
    expect(s.cuerpoActual).toMatchObject({ velocidad: 16, sigilo: 16 });
    expect(atributosEnCombate(s).DES).toBe(36);
  });

  it('Doki: cada uno hace lo suyo con la acción y el Chakra del usuario, y la flauta los refuerza', async () => {
    const { c, r, s, lanza, golpe, da, ser } = preparar();
    await lanza(r, 'SHII003R');
    const [m, k, i] = [ser('Mizaru'), ser('Kikazaru'), ser('Iwazaru')];
    expect([m.vida, k.vida, i.vida]).toEqual([80, 80, 80]);
    expect(motivoSer(c, r, 'SHII301E', 'Kikazaru')).toMatch(/La lanza el Doki/);
    expect(motivoSer(c, k, 'SHII301E', 'Mizaru')).toMatch(/solo hace lo suyo/);
    expect(motivoSer(c, k, 'SHII301E', 'Kikazaru')).toBeNull();
    await lanza(r, 'SHII302E');
    expect(k.vidaMax).toBe(84);
    k.pos = i.pos = { ...s.pos! };
    await lanza(k, 'SHII301E', 'Kikazaru');
    da(k, s);
    expect(s.vida).toBe(1000 - 84);
    expect(s.efectos.some((e) => e.nombre === 'Parálisis' && e.valor === 4)).toBe(true);
    golpe(s, 100, 'Ninjutsu');
    await lanza(m, 'SHII301E', 'Mizaru');
    da(s, r, 'choque');
    expect(r.vida).toBe(980);
    await lanza(i, 'SHII301E', 'Iwazaru');
    da(i, s);
    expect(motivoInmovilizado(s)).not.toBeNull();
    golpe(r, 10);
    expect(r.mantenidas.some((x) => x.id === 'SHII302E')).toBe(false);
    expect(k.vidaMax).toBe(80);
    expect(estadoCombate(c)).toMatch(/ser de Ren/);
    expect(golpeDeInvocacion(c, 'Mizaru')).toHaveProperty('motivo');
  });

  it('Youkai: al caer sale un ente con el Chakra sellado como Vida y solo técnicas Kujaku', async () => {
    const { r, k, lanza, golpe, da, ser } = preparar();
    await lanza(r, 'KUJA303E', undefined, { coste: 300 });
    golpe(k, 5000);
    da(k, r);
    const e = ser('Ente de Ren');
    expect([e.vida, e.chakra]).toEqual([300, 300]);
    expect(motivoCooldown(e, 'KATO101E')).toMatch(/Kujaku/);
    expect(motivoCooldown(e, 'KUJA001R')).toBeNull();
    pagarChakra(e, 50);
    expect([e.vida, e.chakra]).toEqual([250, 250]);
    golpe(k, 100, 'Ninjutsu');
    da(k, e);
    expect([e.vida, e.chakra]).toEqual([150, 150]);
  });
});

describe('Niji Shutsugen y Saibou Haishutsu (22-12-2026)', () => {
  it('Niji: con el altar, el siguiente jutsu con Chakra lleva +[CCKx1,5]', async () => {
    const { c, r, s, k, lanza, golpe, da } = preparar();
    expect(motivoNiji(c, r, 'HYOT303E')).toMatch(/altar/);
    await lanza(r, 'HYOT302E');
    expect(motivoNiji(c, r, 'HYOT303E')).toBeNull();
    k.pos = { x: 60, y: 50 };
    expect(motivoNiji(c, r, 'HYOT303E', [k])).toMatch(/5 m/);
    k.pos = { x: 52, y: 50 };
    await lanza(r, 'HYOT303E', undefined, {}, [k]);
    golpe(k, 50);
    da(k, s);
    const trasPuño = 1000 - s.vida;
    golpe(k, 50, 'Ninjutsu', { coste: 20, id: 'Z1R' });
    da(k, s);
    expect(1000 - s.vida - trasPuño - trasPuño).toBe(120);
  });

  it('Saibou Haishutsu: 50 de Vida y −10 a sus estadísticas; cura a otro y cierra lo grave', async () => {
    const { r, k, lanza } = preparar();
    k.vida = 100;
    k.efectos.push({ nombre: 'Sangrado', valor: 5, nivel: 'crítico' as never, turnos: null });
    const { l, chakra } = await lanza(r, 'TENB301E');
    expect([chakra, r.vida]).toEqual([0, 950]);
    expect(r.cuerpoActual).toEqual({ salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 });
    expect(motivoCuraSaibou(r, r)).toMatch(/a sí mismo/);
    expect(motivoCuraSaibou(r, k)).toBeNull();
    aplicarCuracion(k, l.efectos, cierraGraves(l));
    expect(k.vida).toBeGreaterThan(100);
    expect(k.efectos).toEqual([]);
    delete r.cooldowns.TENB301E;
    await lanza(r, 'TENB301E');
    expect(r.cuerpoActual.velocidad).toBe(10);
    await lanza(r, 'TENB302E');
    expect(r.cuerpoActual).toEqual({ salud: 20, velocidad: 20, tenketsu: 20, sigilo: 20 });
  });
});

describe('Tenrou Tensei (Ivan, 23-12-2026: la resurrección no es narrada)', () => {
  it('el caído vuelve con media Vida y el Chakra que quedaba; el usuario muere', async () => {
    const { c, r, s, k, lanza, golpe, da } = preparar();
    expect(motivoTensei(r, 'TENR102E', 'Tensei', [k])).toMatch(/no está caído/);
    k.efectos.push({ nombre: 'Sangrado', valor: 5, nivel: null, turnos: null });
    golpe(s, 5000, 'Ninjutsu');
    da(s, k);
    expect(estaInconsciente(k)).toBe(true);
    expect(motivoTensei(r, 'TENR102E', 'Tensei')).toMatch(/aliados/);
    expect(motivoTensei(r, 'TENR102E', 'Tenrou')).toBeNull();
    r.pos = { x: 60, y: 50 };
    expect(motivoTensei(r, 'TENR102E', 'Tensei', [k])).toMatch(/tocarlo/);
    r.pos = { x: 51, y: 50 };
    r.chakra = 85;
    expect(motivoTensei(r, 'TENR102E', 'Tensei', [k])).toMatch(/no le quedaría/);
    r.chakra = 385;
    expect(motivoTensei(r, 'TENR102E', 'Tensei', [k])).toBeNull();
    pagarChakra(r, 85);
    const x = await lanza(r, 'TENR102E', 'Tensei', {}, [k]);
    expect(x.chakra).toBe(85);
    expect(x.notas.join()).toMatch(/da su vida por Kiba/);
    expect([k.vida, k.chakra, k.efectos.length, estaInconsciente(k)]).toEqual([500, 300, 0, false]);
    expect([r.vida, r.chakra, r.muerto]).toEqual([0, 0, true]);
    finDeTurno(c);
    expect(estaInconsciente(r)).toBe(true);
  });
});
