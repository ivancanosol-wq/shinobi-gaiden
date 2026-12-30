import { fileURLToPath } from 'node:url';
import {
  atributosEnCombate, chasquido, costeEnCombate, empezarCombate, enAgua, finDeTurno, liberar, materialDe, metrosQueVe, motivoClima, motivoInmovilizado, motivoLiberarse, motivoNoLoVe, motivoHono, mover, reduccionVision, anotarDeclaracion, registrarTecnica, resistir, resolverAtaque, terrenoHumedo, usoDeTecnica,
  type Atr, type Combate, type Participante, type TecnicaLanzada,
} from '@shinobi/motor';
import { describe, expect, it, vi } from 'vitest';

import { conVariante, lanzada } from './herramientas/sesion.js';
import { tieneElementoNPC, tieneElementoPJ } from './especialidades.js';
import { mejorasPedidas, tecnicaParaUso } from './uso-tecnica.js';

// Sin críticos: el dado siempre saca 1.
vi.spyOn(Math, 'random').mockReturnValue(0);

const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
// CCK 80: MCCK 4, CCK/2 40. FUE 40: MFUE 2. DES 40: MDES 2. INT 60: MINT 3.
const atr: Atr = { FUE: 40, DES: 40, CCK: 80, INT: 60 };

async function preparar() {
  const cuerpo = { salud: 20, velocidad: 20, tenketsu: 20, sigilo: 20 };
  const c = empezarCombate({ nombre: 'Sala', atributos: atr, cuerpo }, [{ nombre: 'Ren', atributos: atr, cuerpo }]);
  const [s, r] = c.participantes as [Participante, Participante];
  for (const p of [s, r]) {
    p.vida = p.vidaMax = 1000;
    p.chakra = p.chakraMax = 5000;
  }
  const lanza = async (p: Participante, id: string, variante?: string, nivel?: number) => {
    const t0 = await tecnicaParaUso(rutaDocs, id, true);
    if ('motivo' in t0) throw new Error(t0.motivo);
    const t = conVariante(t0, variante);
    const uso = usoDeTecnica(t, [], 'activar', atributosEnCombate(p));
    if ('motivo' in uso) throw new Error(`${id}: ${uso.motivo}`);
    const l = lanzada(t, { ...uso, ...(nivel ? { nivel } : {}) }, atributosEnCombate(p));
    const notas = registrarTecnica(p, l, { combate: c, porTurno: t.datos.coste.porTurno });
    return { l, notas, chakra: uso.chakra, porTurno: t.datos.coste.porTurno };
  };
  const golpe = (p: Participante, naturaleza: string, valor = 100, mas: Partial<TecnicaLanzada> = {}) => registrarTecnica(p, { id: `X${Math.floor(valor)}R`, nombre: 'Golpe', naturaleza, nivel: 1, efectos: [{ valor, tipo: 'de Daño' }], ...mas }, { combate: c });
  const da = (a: Participante, o: Participante, d: 'ninguna' | 'choque' = 'ninguna') => {
    const x = resolverAtaque(c, a.nombre, o.nombre, d);
    if ('motivo' in x) throw new Error(x.motivo);
    return x;
  };
  return { c, s, r, lanza, golpe, da };
}

describe('agarres de los clanes de NPC (Ivan, 22-12-2026)', () => {
  it('Ichidan Damu: Fuerza contra Fuerza +10, +10 por turno, y asfixia desde nivel 3', async () => {
    const { s, r, lanza, da } = await preparar();
    await lanza(r, 'NAGA002R', undefined, 3);
    da(r, s);
    expect(motivoInmovilizado(s)).toMatch(/apresado por Ichidan Damu/);
    expect(atributosEnCombate(s).FUE).toBe(30);
    expect(resistir(r, s, 'control_fisico', true)).toMatchObject({ atacante: 50, defensor: 30, gana: 'atacante' });
    s.atrapado = 2;
    expect(resistir(r, s, 'control_fisico', true)).toMatchObject({ atacante: 50, defensor: 50, gana: 'defensor' });
    liberar(s);
    expect(motivoInmovilizado(s)).toBeNull();
    expect(atributosEnCombate(s).FUE).toBe(40);
  });

  it('Nagai Ude apresa aunque no sume nada', async () => {
    const { s, r, lanza, da } = await preparar();
    await lanza(r, 'TENB002R');
    da(r, s);
    expect(motivoInmovilizado(s)).toMatch(/Nagai Ude/);
    expect(resistir(r, s, 'control_fisico', true)).toMatchObject({ atacante: 40, defensor: 40, gana: 'defensor' });
  });

  it('Kubire: contra el Control de Chakra, daño cada turno mientras dure y se rompe desde fuera', async () => {
    const { c, s, r, lanza, da, golpe } = await preparar();
    await lanza(r, 'KUJA201E');
    da(r, s);
    expect(resistir(r, s, 'control_fisico', true)).toMatchObject({ atacante: 80, defensor: 40 });
    for (let i = 0; i < 5; i++) finDeTurno(c);
    expect(s.vida).toBe(1000 - 5 * 80);
    golpe(r, 'Taijutsu', 80);
    expect(da(r, { nombre: 'presa de Ren' } as Participante).resumen).toMatch(/queda libre/);
    finDeTurno(c);
    expect(s.vida).toBe(600);
  });

  it('Supotto Denki: +10, +20 con Moku y sin liberarse con Kongou', async () => {
    for (const [material, atacante] of [[null, 90], ['Moku', 100], ['Kongou', null]] as const) {
      const { s, r, lanza, da } = await preparar();
      if (material) await lanza(r, 'DOKA101B', material);
      await lanza(r, 'DOKA201E');
      da(r, s);
      if (atacante) expect(resistir(r, s, 'control_fisico', true).atacante).toBe(atacante);
      else expect(motivoLiberarse(r, s)).toMatch(/80 de Resistencia/);
    }
  });

  it('Yukinadare para encerrar: pide clima Nevado y solo se rompe', async () => {
    const { c, s, r, lanza, da } = await preparar();
    expect(motivoClima(c, r, 'OTEN202E')).toMatch(/Nevado/);
    await lanza(r, 'OTEN101B', 'Nevado');
    expect(motivoClima(c, r, 'OTEN202E')).toBeNull();
    await lanza(r, 'OTEN202E', 'Encerrar');
    da(r, s);
    expect(motivoLiberarse(r, s)).toMatch(/no puede liberarse solo/);
  });
});

describe('Inmovilización que solo decía el texto (Ivan, 30-12-2026: «Agarre ya es inmovilizar»)', () => {
  it('Supaidāshiruku: Fuerza contra Control de Chakra −15, +10 por turno atrapado', async () => {
    const { s, r, lanza, da } = await preparar();
    await lanza(r, 'INAR003R');
    expect(da(r, s).resumen).toMatch(/Control de Chakra de Ren −15/);
    expect(motivoInmovilizado(s)).toMatch(/apresado por Supaidāshiruku/);
    expect(resistir(r, s, 'control_fisico', true)).toMatchObject({ atacante: 65, defensor: 40, gana: 'atacante' });
    s.atrapado = 3;
    expect(resistir(r, s, 'control_fisico', true)).toMatchObject({ atacante: 65, defensor: 70, gana: 'defensor' });
  });

  it('Presa firme y Presa fuerte suman a su comparativa', async () => {
    const t = await tecnicaParaUso(rutaDocs, 'INAR003R', true);
    if ('motivo' in t) throw new Error(t.motivo);
    const { s, r, c, da } = await preparar();
    const m = mejorasPedidas(t, [0, 1]);
    if ('motivo' in m) throw new Error(m.motivo);
    const uso = usoDeTecnica(t, m, 'activar', atributosEnCombate(r));
    if ('motivo' in uso) throw new Error(uso.motivo);
    registrarTecnica(r, lanzada(t, uso, atributosEnCombate(r)), { combate: c });
    da(r, s);
    expect(resistir(r, s, 'control_fisico', true).atacante).toBe(80);
  });

  it('Kurosutorappu: suelta sola a los 3 turnos', async () => {
    const { c, s, r, lanza, da } = await preparar();
    await lanza(r, 'INAR302E');
    da(r, s);
    expect(resistir(r, s, 'control_fisico', true).atacante).toBe(65);
    for (let i = 0; i < 3; i++) {
      finDeTurno(c);
      expect(motivoInmovilizado(s)).toMatch(/Kurosutorappu/);
    }
    finDeTurno(c);
    expect(motivoInmovilizado(s)).toBeNull();
  });

  it('Gomurōpu: golpea o atrapa, con −10', async () => {
    const { s, r, lanza, da } = await preparar();
    await lanza(r, 'KAZA001R', 'Golpear');
    da(r, s);
    expect(s.vida).toBe(960);
    expect(motivoInmovilizado(s)).toBeNull();
    await lanza(r, 'KAZA001R', 'Atrapar');
    da(r, s);
    expect(s.vida).toBe(960);
    expect(resistir(r, s, 'control_fisico', true).atacante).toBe(70);
  });

  it('Kasugai Saru: 2 segundos del turno siguiente sin moverse', async () => {
    const { s, r, lanza, da } = await preparar();
    await lanza(r, 'INMO302E');
    da(r, s);
    expect(s.efectos.find((e) => e.nombre === 'Inmovilizado unos segundos')?.valor).toBe(2);
  });
});

describe('coste extra de Chakra y Nekomata (Ivan, 22-12-2026)', () => {
  it('Chakra No Seiyaku: +20 el turno siguiente y se acaba', async () => {
    const { c, s, r, lanza, da } = await preparar();
    await lanza(r, 'TENR301E');
    da(r, s);
    finDeTurno(c);
    expect(costeEnCombate(c, s, { naturaleza: 'Taijutsu' }, 30).coste).toBe(50);
    expect(costeEnCombate(c, s, { naturaleza: 'Taijutsu' }, 0).coste).toBe(0);
    finDeTurno(c);
    expect(costeEnCombate(c, s, { naturaleza: 'Taijutsu' }, 30).coste).toBe(30);
  });

  it('Shinkirou Doku: solo si cae en la ilusión', async () => {
    const { caerEnIlusion, salirDeIlusion } = await import('@shinobi/motor');
    const { c, s, r, lanza } = await preparar();
    const { l } = await lanza(r, 'NAGA102E');
    caerEnIlusion(r, s, l);
    expect(costeEnCombate(c, s, { naturaleza: 'Taijutsu' }, 30).coste).toBe(40);
    finDeTurno(c);
    expect(s.vida).toBe(997);
    salirDeIlusion(s);
    expect(costeEnCombate(c, s, { naturaleza: 'Taijutsu' }, 30).coste).toBe(30);
  });

  it('Nekomata Mode: Vida y Chakra por cada golpe que hace daño', async () => {
    const { s, r, lanza, golpe, da } = await preparar();
    await lanza(r, 'IZUN303E');
    r.vida = 500;
    r.chakra = 100;
    s.chakra = 10;
    golpe(r, 'Taijutsu', 50);
    da(r, s);
    expect([r.vida, r.chakra, s.chakra, s.vida]).toEqual([540, 110, 0, 950]);
  });
});

describe('materiales de Dōka (Ivan, 22-12-2026)', () => {
  it('cada material: coste, estadísticas y daño recibido', async () => {
    const casos: [string, number, number, number, [string, number, Partial<TecnicaLanzada>?][]][] = [
      // material, por turno, Velocidad, Fuerza, golpes de 100 → daño
      ['Kami 3', 25, 30, 40, [['Katon', 160], ['Taijutsu', 110]]],
      ['Moku', 15, 20, 40, [['Suiton', 75], ['Katon', 100]]],
      ['Sekkai', 15, 10, 50, [['Katon', 65], ['Raiton', 140], ['Taijutsu', 90]]],
      ['Gomu 5', 65, 20, 40, [['Taijutsu', 50], ['Bukijutsu', 50, { arma: 'empuñada' }], ['Suiton', 100]]],
      ['Tetsu', 25, 10, 55, [['Taijutsu', 85]]],
      ['Kongou', 65, 10, 40, [['Katon', 45], ['Taijutsu', 70]]],
    ];
    for (const [material, porTurno, velocidad, fuerza, golpes] of casos) {
      const { s, r, lanza, golpe, da } = await preparar();
      expect((await lanza(r, 'DOKA101B', material)).porTurno, material).toBe(porTurno);
      expect(materialDe(r)?.nombre).toBe(material.split(' ')[0]);
      expect(r.cuerpoActual.velocidad, material).toBe(velocidad);
      expect(atributosEnCombate(r).FUE, material).toBe(fuerza);
      for (const [naturaleza, daño, mas] of golpes) {
        const antes = r.vida;
        golpe(s, naturaleza, 100, mas);
        da(s, r);
        expect(antes - r.vida, `${material} contra ${naturaleza}`).toBe(daño);
      }
    }
  });

  it('las técnicas del clan siguen al material y una Velocidad baja no llega a 0', async () => {
    const { r, lanza } = await preparar();
    r.cuerpoActual.velocidad = r.cuerpo.velocidad = 6;
    await lanza(r, 'DOKA101B', 'Kongou');
    expect(r.cuerpoActual.velocidad).toBe(1);
    const { l } = await lanza(r, 'DOKA001R');
    expect(l.efectos.filter((e) => e.tipo === 'de Daño').reduce((s, e) => s + e.valor!, 0)).toBe(44);
    await lanza(r, 'DOKA101B', 'Moku');
    expect(r.cuerpoActual.velocidad).toBe(6);
    expect((await lanza(r, 'DOKA001R')).l.ventajaContra).toEqual(['suiton', 'doton']);
  });
});

describe('clima de los Otenki (Ivan, 22-12-2026)', () => {
  const daño = (c: Combate, p: Participante, elemento: string) => {
    const t: TecnicaLanzada = { id: 'X001R', nombre: 'X', naturaleza: elemento, nivel: 1, efectos: [{ valor: 100, tipo: 'de Daño' }] };
    registrarTecnica(p, t, { combate: c });
    return t.efectos[0]!.valor;
  };

  it('Soleado: daño y coste para todos, y se acaba a los 3 turnos', async () => {
    const { c, s, r, lanza } = await preparar();
    await lanza(r, 'OTEN101B', 'Soleado');
    expect([daño(c, s, 'Katon'), daño(c, s, 'Suiton'), daño(c, r, 'Raiton')]).toEqual([125, 75, 100]);
    expect(['Doton', 'Fuuton', 'Katon'].map((naturaleza) => costeEnCombate(c, s, { naturaleza }, 30).coste)).toEqual([20, 40, 30]);
    for (let i = 0; i < 3; i++) finDeTurno(c);
    expect(c.clima).toBeUndefined();
    expect(daño(c, s, 'Katon')).toBe(100);
  });

  it('extremo (Kageki Kishou): ×1,5, ×0,5 y 15 de Chakra', async () => {
    const { c, s, r, lanza } = await preparar();
    expect(motivoClima(c, r, 'OTEN302E')).toMatch(/ningún clima/);
    await lanza(r, 'OTEN101B', 'Soleado');
    await lanza(r, 'OTEN302E');
    expect([daño(c, s, 'Katon'), daño(c, s, 'Suiton')]).toEqual([150, 50]);
    expect(costeEnCombate(c, s, { naturaleza: 'Fuuton' }, 30).coste).toBe(45);
  });

  it('Lluvioso moja el suelo; Ventoso frena a todos; Caluroso quita Chakra', async () => {
    const { c, s, r, lanza } = await preparar();
    await lanza(r, 'OTEN101B', 'Lluvioso');
    expect([c.escena?.clima, terrenoHumedo(c, s)]).toEqual(['lluvia', true]);
    await lanza(r, 'OTEN101B', 'Ventoso');
    expect(c.escena?.clima).toBeNull();
    expect(s.cuerpoActual.velocidad).toBe(16); // Fuerza 40: [MDESx2]
    await lanza(r, 'OTEN101B', 'Caluroso');
    expect(s.cuerpoActual.velocidad).toBe(20);
    finDeTurno(c);
    expect(s.chakra).toBe(4995);
  });

  it('potenciado (Kishoujouhou): suma a los suyos y no toca a los rivales, o al revés', async () => {
    const { c, s, r, lanza } = await preparar();
    await lanza(r, 'OTEN101B', 'Soleado');
    await lanza(r, 'OTEN301E');
    expect([r.cuerpoActual.salud, s.cuerpoActual.salud]).toEqual([25, 20]);
    await lanza(r, 'OTEN101B', 'Tormentoso');
    expect(r.cuerpoActual.salud).toBe(20);
    finDeTurno(c);
    expect([s.vida, r.vida]).toEqual([960, 1000]);
    r.vida = 0;
    finDeTurno(c);
    expect(c.clima).toBeUndefined();
  });

  it('niebla: a qué distancia se ve, también con dōjutsu', async () => {
    const { c, s, r, lanza } = await preparar();
    s.pos = { x: 0, y: 0 };
    r.pos = { x: 12, y: 0 };
    expect(metrosQueVe(c, s)).toBe(Infinity);
    await lanza(r, 'OTEN101B', 'Brumoso');
    expect(motivoNoLoVe(c, s, r)).toBeNull();
    r.pos = { x: 16, y: 0 };
    expect(motivoNoLoVe(c, s, r)).toMatch(/15 m/);
    await lanza(r, 'OTEN301E');
    expect([metrosQueVe(c, s), metrosQueVe(c, r)]).toEqual([10, 25]);
    s.mantenidas.push({ id: 'HYUG101B', nombre: 'Byakugan', porTurno: 0, efectos: [] });
    expect([metrosQueVe(c, s), reduccionVision(s)]).toEqual([Infinity, 0]);
    await lanza(r, 'OTEN302E');
    expect([metrosQueVe(c, s), reduccionVision(s)]).toEqual([1, 10]);
  });

  it('Diluvio y Sequía: el campo se inunda y se seca', async () => {
    const { c, s, r, lanza } = await preparar();
    s.pos = { x: 0, y: 0 };
    c.mapa = { elementos: [{ nombre: 'Río', tipo: 'agua', x: 50, y: 0, radio: 5 }] };
    await lanza(r, 'OTEN101B', 'Lluvioso');
    await lanza(r, 'OTEN302E');
    expect(enAgua(c, s.pos)).toBe(false);
    finDeTurno(c);
    finDeTurno(c);
    expect([c.inundado, enAgua(c, s.pos)]).toEqual([2, true]);
    s.sumergido = true;
    await lanza(r, 'OTEN101B', 'Soleado');
    finDeTurno(c);
    expect([c.inundado, c.mojado, s.sumergido, c.mapa.elementos.length, terrenoHumedo(c, s)]).toEqual([undefined, undefined, undefined, 0, false]);
  });

  it('Tempestad: −20 % a lo que está en pie, una vez, y a lo que se levante', async () => {
    const { c, s, r, lanza } = await preparar();
    s.bloqueo = { resistencia: 100 };
    await lanza(r, 'OTEN101B', 'Nublado');
    await lanza(r, 'OTEN302E');
    await lanza(r, 'OTEN101B', 'Tormentoso');
    expect(s.bloqueo.resistencia).toBe(80);
    const muro: TecnicaLanzada = { id: 'M001R', nombre: 'Muro', naturaleza: 'Doton', nivel: 1, efectos: [{ valor: 100, tipo: 'de Resistencia' }, { valor: 10, tipo: 'de Resistencia a efectos secundarios' }] };
    registrarTecnica(s, muro, { combate: c });
    expect(muro.efectos.map((e) => e.valor)).toEqual([80, 10]);
  });

  it('Huracán: o se mueve o actúa, y con 50 de Fuerza o menos no se mueve', async () => {
    const { c, s, r, lanza } = await preparar();
    s.pos = { x: 0, y: 0 };
    r.pos = { x: 20, y: 0 };
    await lanza(r, 'OTEN101B', 'Ventoso');
    await lanza(r, 'OTEN302E');
    const mueve = () => mover(c, 'Sala', { punto: { x: 5, y: 0 }, segundos: 1 });
    expect(mueve()).toMatchObject({ motivo: expect.stringMatching(/50 de Fuerza/) });
    s.atributos.FUE = 60;
    s.acciones = 1;
    expect(mueve()).toMatchObject({ motivo: expect.stringMatching(/mismo turno/) });
    s.acciones = 0;
    expect(mueve()).toHaveProperty('resumen');
    expect(motivoClima(c, s, 'X001R')).toMatch(/desplazado/);
  });

  it('Taki Nobori deja un estanque', async () => {
    const { c, s, r, lanza, da } = await preparar();
    s.pos = { x: 5, y: 0 };
    r.pos = { x: 0, y: 0 };
    c.mapa = { elementos: [] };
    await lanza(r, 'OTEN101B', 'Lluvioso');
    await lanza(r, 'OTEN002R');
    expect(da(r, s).resumen).toMatch(/estanque de 10 m/);
    expect(enAgua(c, s.pos)).toBe(true);
  });
});

describe('Dōka: lo que faltaba (Ivan, 22-12-2026)', () => {
  it('el daño del clima le quita 15 menos', async () => {
    const { c, s, r, lanza } = await preparar();
    await lanza(s, 'DOKA101B', 'Moku');
    await lanza(r, 'OTEN101B', 'Tormentoso');
    await lanza(r, 'OTEN301E');
    finDeTurno(c);
    expect(s.vida).toBe(975);
  });

  it('Dai Kaiten: ×1,5 con Kongou contra armas y +10 de Velocidad con Moku sobre el agua', async () => {
    const { c, s, r, lanza, golpe, da } = await preparar();
    await lanza(r, 'DOKA101B', 'Kongou');
    golpe(s, 'Bukijutsu', 50, { arma: 'empuñada' });
    await lanza(r, 'DOKA101E');
    expect(da(s, r, 'choque').resumen).toMatch(/\(60\) gana/);
    const x = await preparar();
    x.c.mapa = { elementos: [{ nombre: 'Lago', tipo: 'agua', x: 0, y: 0, radio: 5 }] };
    x.r.pos = { x: 0, y: 0 };
    await x.lanza(x.r, 'DOKA101B', 'Moku');
    await x.lanza(x.r, 'DOKA101E');
    expect(x.r.cuerpoActual.velocidad).toBe(30);
    expect(c.turno).toBe(1);
  });

  it('Koujin con Kami, Kouseitani Soeki con Kongou y Kaimetsu con Moku', async () => {
    const { c, s, r, lanza, da } = await preparar();
    await lanza(r, 'DOKA103E', 'Kami');
    expect(r.cuerpoActual.velocidad).toBe(35);
    finDeTurno(c);
    expect(r.cuerpoActual.velocidad).toBe(20);
    await lanza(r, 'DOKA101B', 'Kongou');
    await lanza(r, 'DOKA102E');
    da(r, s);
    expect(s.efectos.some((e) => e.nombre === 'Desarmado')).toBe(true);
    c.mapa = { elementos: [{ nombre: 'Lago', tipo: 'agua', x: 10, y: 0, radio: 5 }, { nombre: 'Mar', tipo: 'agua', x: 90, y: 0, radio: 5 }] };
    r.pos = { x: 0, y: 0 };
    await lanza(r, 'DOKA101B', 'Moku');
    await lanza(r, 'DOKA003R');
    expect(c.mapa.elementos.map((e) => e.nombre)).toEqual(['Mar']);
  });
});

describe('ceniza de los Sarutobi con el texto de la técnica (Ivan, 22-12-2026)', () => {
  it('Haisekishō: nube de [MCCKx3] sin daño y, con el chasquido, [CCKx1] con Quemadura', async () => {
    const { c, s, r, lanza } = await preparar();
    s.pos = { x: 0, y: 0 };
    r.pos = { x: 8, y: 0 };
    s.conKaton = true;
    const { l } = await lanza(s, 'SARU002R');
    expect(l.efectos).toEqual([{ valor: 12, tipo: 'de Radio' }]);
    expect(c.nubes).toMatchObject([{ radio: 12, centro: { x: 8, y: 0 }, turnos: 2 }]);
    expect(chasquido(c, s)).toHaveProperty('resumen');
    expect(resolverAtaque(c, 'Sala', 'Ren', 'ninguna', { tecnica: 'SARU002R' })).toMatchObject({ daño: 80 });
    expect(r.efectos.some((e) => e.nombre === 'Lesión')).toBe(true);
  });
});

describe('especialidades de la ceniza de los Sarutobi (Ivan, 22-12-2026)', () => {
  const daños = (l: TecnicaLanzada) => l.efectos.map((e) => `${e.valor} ${e.tipo}`);
  /** Ren también es de Konoha: Kai, el enemigo. MCCK 4. */
  async function equipo() {
    const cuerpo = { salud: 20, velocidad: 20, tenketsu: 20, sigilo: 20 };
    const c = empezarCombate({ nombre: 'Sala', atributos: atr, cuerpo }, [{ nombre: 'Kai', atributos: atr, cuerpo }, { nombre: 'Ren', atributos: atr, cuerpo, aliado: true }] as never);
    const de = (n: string) => c.participantes.find((p) => p.nombre === n)!;
    const [s, kai, ren] = [de('Sala'), de('Kai'), de('Ren')];
    s.especialidades = ['SARU201E', 'SARU203E'];
    for (const p of c.participantes) p.vida = p.vidaMax = 1000;
    s.pos = { x: 0, y: 0 };
    kai.pos = { x: 15, y: 0 };
    ren.pos = { x: 0, y: 3 };
    const lanza = async (p: Participante, id: string, variante?: string, mejoras: number[] = []) => {
      const t0 = await tecnicaParaUso(rutaDocs, id, true);
      if ('motivo' in t0) throw new Error(t0.motivo);
      const t = conVariante(t0, variante, p.especialidades);
      const elegidas = mejorasPedidas(t, mejoras);
      if ('motivo' in elegidas) throw new Error(elegidas.motivo);
      const uso = usoDeTecnica(t, elegidas, 'activar', atributosEnCombate(p));
      if ('motivo' in uso) throw new Error(uso.motivo);
      const l = lanzada(t, uso, atributosEnCombate(p));
      const notas = registrarTecnica(p, l, { combate: c });
      anotarDeclaracion(c, p);
      return { l, notas, chakra: uso.chakra };
    };
    return { c, s, kai, ren, lanza };
  }

  it('Fūjin No Jutsu: sin nube, en línea recta con [MCCKx5] de Rango y su Daño al impactar', async () => {
    const { c, s, kai, lanza } = await equipo();
    const { l } = await lanza(s, 'SARU002R', 'Fūjin No Jutsu', [0]);
    expect(daños(l)).toEqual(['84 de Daño', '20 de Rango', '4 de Sangrado por Ráfaga']);
    expect(c.nubes ?? []).toEqual([]);
    expect(l.tiro).toBeDefined();
    expect(resolverAtaque(c, 'Sala', 'Kai', 'ninguna')).toMatchObject({ daño: 84 });
    expect(kai.efectos.map((e) => e.nombre)).toContain('Sangrado');
    expect(c.pendientes!.filter((x) => !x.resueltoContra.length)).toEqual([]);
  });

  it('con Fuuton y Katon, las dos formas llevan Quemadura y Ráfaga, y la Ráfaga gana el Empuje de Hien No Tsubame', async () => {
    const { c, s, lanza } = await equipo();
    s.especialidades!.unshift('SARU101E');
    s.conKaton = s.conFuuton = true;
    const { l } = await lanza(s, 'SARU002R', 'Fūjin No Jutsu');
    expect(daños(l)).toEqual(['80 de Daño', '20 de Rango', '4 de Sangrado por Ráfaga', '4 de Lesión por Quemadura', '4 de Empuje por Ráfaga']);
    await lanza(s, 'SARU002R');
    expect(c.nubes![0]!.carga!.efectos.map((e) => e.tipo)).toEqual(['de Daño', 'de Radio', 'de Lesión por Quemadura', 'de Sangrado por Ráfaga', 'de Empuje por Ráfaga']);
  });

  it('sin la especialidad no hay otra forma, y con ella solo valen las suyas', async () => {
    const { s, lanza } = await equipo();
    await expect(lanza(s, 'SARU002R', 'Otra')).rejects.toThrow(/puede ir como: Haisekishō, Fūjin No Jutsu, Honō No Renkei/);
    s.especialidades = [];
    const { l } = await lanza(s, 'SARU002R', 'Fūjin No Jutsu');
    expect(l.variante).toBeUndefined();
  });

  it('Honō No Renkei: las mejoras pasan al Katon del compañero sin subirle el nivel ni crear nube', async () => {
    const { c, s, ren, lanza } = await equipo();
    expect(motivoHono(c, s)).toMatch(/ningún compañero/);
    await lanza(ren, 'FUUT001R');
    expect(motivoHono(c, s)).toMatch(/ningún compañero/);
    const { l: suya } = await lanza(ren, 'KATO003R');
    const antes = { nivel: suya.nivel, daño: suya.efectos.find((e) => e.tipo === 'de Daño')!.valor! };
    expect(motivoHono(c, s, undefined, 0)).toMatch(/elige al menos una/);
    expect(motivoHono(c, s)).toBeNull();
    const pendientes = c.pendientes!.length;
    const { notas, chakra } = await lanza(s, 'SARU002R', 'Honō No Renkei', [1, 3]);
    expect(notas.join()).toMatch(/Ren gana 8 de Daño y 1 de Sigilo, sin subir de nivel/);
    expect(suya).toMatchObject({ nivel: antes.nivel, conCeniza: 'Sala' });
    expect(suya.efectos.find((e) => e.tipo === 'de Daño')!.valor).toBe(antes.daño + 8);
    expect([c.nubes ?? [], c.pendientes!.length, chakra, s.cooldowns.SARU002R]).toEqual([[], pendientes, 75, 2]);
    expect(motivoHono(c, s)).toMatch(/ningún compañero/);
  });

  it('el nombre de la técnica no cuenta como tener el elemento', () => {
    const ficha = { tecnicas: ['Katon: Haisekishō', 'Fuuton: Fūjin No Jutsu'] };
    expect([tieneElementoNPC(ficha, 'Katon'), tieneElementoNPC(ficha, 'Fuuton')]).toEqual([false, false]);
    expect([tieneElementoNPC({ ...ficha, elementos: 'Futon' }, 'Fuuton'), tieneElementoPJ({ elementos: ['Katon'] }, 'Katon')]).toEqual([true, true]);
  });
});
