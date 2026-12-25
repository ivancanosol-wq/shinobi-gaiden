import { clonesDe } from '@shinobi/motor';
import { fileURLToPath } from 'node:url';
import {
  caerEnLaIlusion,
  accionesMaximas,
  anotarDeclaracion,
  caerBajoControl,
  desactivarMantenida,
  esOfensiva,
  intentarHuir,
  motivoNoAtaca,
  motivoUnaVez,
  soltarDe,
  atributosEnCombate,
  empezarCombate,
  fijarCentro,
  finDeTurno,
  motivoKaigan,
  motivoSer,
  motivoTecnicaDeInvocacion,
  movimientosLibres,
  quienGasta,
  motivoVirus,
  registrarTecnica,
  resistir,
  resolverAtaque,
  topeRestriccion,
  usoDeTecnica,
  usoTecnicaSuelta,
  type Atr,
  type Defensa,
  type Participante,
  type TecnicaLanzada,
} from '@shinobi/motor';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { conVariante, lanzada, lanzadaSuelta } from './herramientas/sesion.js';
import { esTenro } from './pasivas.js';
import { tecnicaSuelta } from './tecnicas-sueltas.js';
import { tecnicaParaUso } from './uso-tecnica.js';

// Técnicas que quedaban sueltas, tal como están en los documentos (Ivan, 23-12-2026).
const azar = vi.spyOn(Math, 'random');
beforeEach(() => void azar.mockReturnValue(0)); // el dado siempre saca 1: sin críticos

const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
// CCK 80: MCCK 4, CCK/2 40. DES y FUE 40: M 2.
const atr: Atr = { FUE: 40, DES: 40, CCK: 80, INT: 60 };
const golpe = (extra: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id: 'TAIJ001R', nombre: 'Golpe Rápido', naturaleza: 'Taijutsu', nivel: 0, efectos: [{ valor: 10, tipo: 'de Daño' }], ...extra });

function preparar() {
  const cuerpo = { salud: 20, velocidad: 20, tenketsu: 20, sigilo: 20 };
  const c = empezarCombate({ nombre: 'Sala', atributos: atr, cuerpo }, [{ nombre: 'Ren', atributos: atr, cuerpo }, { nombre: 'Kiba', atributos: atr, cuerpo }]);
  const [s, r, k] = c.participantes as [Participante, Participante, Participante];
  for (const p of c.participantes) {
    p.vida = p.vidaMax = 2000;
    p.chakra = p.chakraMax = 5000;
  }
  const lanza = async (p: Participante, id: string, variante?: string, aliados?: Participante[], mejoras: string[] = []) => {
    const t0 = await tecnicaParaUso(rutaDocs, id, true);
    if ('motivo' in t0) throw new Error(t0.motivo);
    const t = conVariante(t0, variante);
    const elegidas = mejoras.map((n) => {
      const m = t.mejorasRama.find((x) => x.nombre.startsWith(n));
      if (!m) throw new Error(`${id} no tiene la mejora ${n}: ${t.mejorasRama.map((x) => x.nombre).join(', ')}`);
      return m;
    });
    const uso = usoDeTecnica(t, elegidas, 'activar', atributosEnCombate(p));
    if ('motivo' in uso) throw new Error(`${id}: ${uso.motivo}`);
    const l = lanzada(t, uso, atributosEnCombate(p));
    return { l, t, notas: registrarTecnica(p, l, { combate: c, porTurno: t.datos.coste.porTurno, aliados }) };
  };
  const pegar = (de: Participante, a: Participante, defensa: Defensa = 'ninguna') => {
    const antes = a.vida;
    const x = resolverAtaque(c, de.nombre, a.nombre, defensa);
    if ('motivo' in x) throw new Error(x.motivo);
    return { perdida: antes - a.vida, resumen: x.resumen };
  };
  const golpear = (de: Participante, a: Participante, extra: Partial<TecnicaLanzada> = {}) => {
    registrarTecnica(de, golpe(extra), { combate: c });
    return pegar(de, a).perdida;
  };
  return { c, s, r, k, lanza, pegar, golpear };
}
const efecto = (p: Participante, n: string) => p.efectos.find((e) => e.nombre === n);

describe('Kaigan (TENR101B)', () => {
  it('las técnicas de miedo y emociones no le hacen nada; al resto, sí', async () => {
    const { c, r, k, s, lanza, pegar } = preparar();
    r.kaigan = true;
    const { l: onitsuki } = await lanza(s, 'ONIK203E');
    expect(motivoKaigan(r, onitsuki, true)).toMatch(/Ren tiene Kaigan: el pánico de Onitsuki/);
    // Iatsu No Kao, sobre el Henge: cada uno la resiste como una ilusión (Ivan, 25-12-2026).
    await lanza(s, 'YIN003R');
    const { l: iatsu } = await lanza(s, 'YIN303E');
    expect(motivoKaigan(r, iatsu, true)).toMatch(/Kaigan/);
    caerEnLaIlusion(c, s, k, iatsu);
    expect(topeRestriccion(k)).toBe(4);
    const { l: menor } = await lanza(s, 'SHIJ301E');
    expect(motivoKaigan(r, menor, true)).toMatch(/tristeza/);
    const { l: fuka } = await lanza(s, 'MIRO301E', 'Fuka Kanjou');
    expect(motivoKaigan(r, fuka)).toMatch(/Fuka Kanjou/);
    const { l: asagao } = await lanza(s, 'MIRO301E', 'Asagao Tera');
    expect(motivoKaigan(r, asagao)).toBeNull();
    // Kiriri Kyōsatsu: el terror no; el ataque desde el sigilo, sí.
    const kiriri = golpe({ id: 'TERU103E', nombre: 'Kiriri Kyōsatsu' });
    expect(motivoKaigan(r, kiriri, true)).toMatch(/terror/);
    expect(motivoKaigan(r, kiriri)).toBeNull();
    // Shironitsune No Shin hace su daño: su texto no habla de miedo.
    const { l: miedo } = await lanza(s, 'INOS203E');
    expect(motivoKaigan(r, miedo, true)).toBeNull();
    const antes = r.vida;
    caerEnLaIlusion(c, s, r, miedo);
    expect(antes - r.vida).toBe(40);
  });

  it('lo tiene todo Tenrō, por su apellido, su clan o una técnica de su ficha', () => {
    expect(esTenro('Muku Tenrō', undefined)).toBe(true);
    expect(esTenro('Muku', { clan: 'Tenrou' })).toBe(true);
    expect(esTenro('Muku', { tecnicas: ['TENR001R'] })).toBe(true);
    expect(esTenro('Yuki Hyōten', { notas: 'lucha contra los Tenrō' })).toBe(false);
  });
});

describe('miedo, emociones y Confusión (Ivan, 23-12-2026)', () => {
  const cae = (de: Participante, a: Participante, tipo: 'ilusion' | 'control_mental' = 'ilusion') => caerBajoControl(de, a, de.ultima, tipo);

  it('Onitsuki: pánico; ni ataca, salvo para chocar, ni huye, y se acaba al dejar de mantenerlo', async () => {
    const { c, s, r, lanza } = preparar();
    await lanza(s, 'ONIK203E');
    expect(resolverAtaque(c, 'Sala', 'Ren', 'ninguna')).toHaveProperty('motivo');
    expect(cae(s, r)).toMatch(/pánico/);
    expect(r.cuerpoActual.velocidad).toBe(18);
    expect(motivoNoAtaca(r, true)).toMatch(/no puede atacar/);
    expect(motivoNoAtaca(r, true, true)).toBeNull();
    expect(motivoNoAtaca(r, false)).toBeNull();
    r.cuerpo.velocidad = r.cuerpoActual.velocidad = 90;
    expect(intentarHuir(r, c)).toMatchObject({ resumen: expect.stringMatching(/siempre es más rápido/) });
    finDeTurno(c);
    expect(r.escapado).toBeFalsy();
    desactivarMantenida(s, 'ONIK203E');
    finDeTurno(c);
    expect(r.efectos).toEqual([]);
  });

  it('Onitsuki: al liberarse recupera la Velocidad', async () => {
    const { s, r, lanza } = preparar();
    await lanza(s, 'ONIK203E');
    cae(s, r);
    expect(soltarDe(s, r)).toMatch(/Onitsuki/);
    expect(r.efectos).toEqual([]);
    expect(r.cuerpoActual.velocidad).toBe(20);
  });

  it('Senritsu: Menor: sin atacar [MINTx1] turnos', async () => {
    const { c, s, r, lanza } = preparar();
    await lanza(s, 'SHIJ301E');
    cae(s, r);
    for (let i = 0; i < 3; i++) finDeTurno(c);
    expect(motivoNoAtaca(r, true)).toMatch(/Decaimiento/);
    finDeTurno(c);
    expect(motivoNoAtaca(r, true)).toBeNull();
  });

  it('Fuka Kanjou: menos daño en sus dos próximas ofensivas, contra todos a los que alcancen', async () => {
    const { c, s, r, k, lanza, pegar } = preparar();
    await lanza(s, 'MIRO301E', 'Fuka Kanjou');
    pegar(s, r);
    const ataca = () => {
      registrarTecnica(r, golpe(), { combate: c });
      anotarDeclaracion(c, r);
    };
    ataca();
    expect([pegar(r, s).perdida, pegar(r, k).perdida]).toEqual([2, 2]);
    ataca();
    expect(pegar(r, s).perdida).toBe(2);
    ataca();
    expect(pegar(r, s).perdida).toBe(10);
  });

  it('Kiriri Kyōsatsu: la Confusión sale de la diferencia de Sigilo', () => {
    for (const [sigilo, queda] of [[20, 15], [21, 13], [40, 10]] as const) {
      const { s, r } = preparar();
      s.cuerpoActual.sigilo = sigilo;
      s.ultima = golpe({ id: 'TERU103E', nombre: 'Kiriri Kyōsatsu', efectos: [] });
      cae(s, r, 'control_mental');
      expect(r.cuerpoActual.sigilo).toBe(queda);
    }
  });

  it('una ilusión deja sus efectos al perder la comparativa, una sola vez', async () => {
    const { c, s, r, lanza } = preparar();
    await lanza(s, 'SHII001R');
    expect(cae(s, r)).toMatch(/Confusión básico, Reducción de Velocidad 3/);
    expect(r.cuerpoActual).toMatchObject({ sigilo: 15, velocidad: 17 });
    expect(resolverAtaque(c, 'Sala', 'Ren', 'ninguna')).toMatchObject({ motivo: expect.stringMatching(/es una ilusión/) });
    expect(cae(s, r)).toBeNull();
    expect(r.cuerpoActual.sigilo).toBe(15);
  });

  it('Sasayaki No Mure: una vez por combate', async () => {
    const { s, r } = preparar();
    s.ultima = golpe({ id: 'YIN201E', nombre: 'Sasayaki', naturaleza: 'Yin', efectos: [{ valor: 3, tipo: 'de Confusión' }] });
    cae(s, r);
    expect(motivoUnaVez(r, s.ultima)).toMatch(/ya afectó/);
  });

  it('las que solo lo dicen en el texto: Tsubasa Ni, Nigeki y Bachi en la cabeza', async () => {
    for (const [id, variante] of [['KAMI003R', 'Hachi No Tsubasa Ni'], ['AMAG101E', undefined]] as const) {
      const { s, r, lanza, pegar } = preparar();
      await lanza(s, id, variante);
      expect(pegar(s, r).resumen).toMatch(/Confusión de nivel básico/);
      expect(r.cuerpoActual.sigilo).toBe(15);
    }
    const { s, r, lanza, pegar } = preparar();
    await lanza(s, 'RAKA101E');
    pegar(s, r);
    expect(r.cuerpoActual.sigilo).toBe(20);
    await lanza(s, 'RAKA101E');
    azar.mockReturnValue(0.99);
    pegar(s, r);
    expect(r.cuerpoActual.sigilo).toBe(15);
  });

  it('Terumi: Kyōatsu Tenka si no iba oculto y no la resiste; Sairento Kiringu desde un punto ciego', async () => {
    const { s, r, lanza, golpear } = preparar();
    s.especialidades = ['TERU102E'];
    golpear(s, r);
    expect(r.cuerpoActual.sigilo).toBe(15);
    r.sorpresa = { de: 'Sala', valor: 3 };
    golpear(s, r);
    expect(r.cuerpoActual.sigilo).toBe(15);
    const { l } = await lanza(s, 'TERU001R');
    expect(esOfensiva(l)).toBe(false);
    r.sorpresa = { de: 'Sala', valor: 3 };
    golpear(s, r);
    expect(r.cuerpoActual.sigilo).toBe(10);
  });

  it('Shinten Kugutsu Jūin: una carga por turno, todas al acabar el Shintenshin', async () => {
    const { c, s, r, lanza } = preparar();
    await lanza(s, 'YAMA101B');
    s.ultima = golpe({ id: 'YAMA202E', nombre: 'Shinten Kugutsu Jūin No Jutsu', naturaleza: 'Yin', efectos: [{ valor: 3, tipo: 'de Confusión' }] });
    cae(s, r, 'control_mental');
    for (let i = 0; i < 4; i++) finDeTurno(c);
    expect(r.cuerpoActual.sigilo).toBe(20);
    desactivarMantenida(s, 'YAMA101B');
    // La quinta carga: 15, Confusión media.
    expect(finDeTurno(c).join(' ')).toMatch(/Confusión de nivel medio/);
    expect(r.cuerpoActual.sigilo).toBe(13);
  });
});

describe('Bubun Baika No Jutsu (AKIM001R)', () => {
  it('potencia los Taijutsus y las defensas mientras se mantiene, no los demás jutsus', async () => {
    const { s, r, lanza, golpear } = preparar();
    await lanza(s, 'AKIM001R');
    expect(golpear(s, r)).toBe(18);
    expect(golpear(s, r, { id: 'KATO001R', naturaleza: 'Katon' })).toBe(10);
    const muro = golpe({ id: 'DOTO001R', naturaleza: 'Doton', efectos: [{ valor: 40, tipo: 'de Resistencia' }] });
    registrarTecnica(s, muro);
    expect(muro.efectos.reduce((n, e) => n + e.valor!, 0)).toBe(48);
  });
});

describe('Invocaciones', () => {
  it('Sekiryoku empuja, y si estrella al rival contra algo hace daño extra', async () => {
    const { c, s, r, lanza, pegar } = preparar();
    c.mapa = { elementos: [{ nombre: 'muro', tipo: 'obstaculo', x: 10, y: 0, ancho: 1, largo: 20, altura: 6 }] };
    s.pos = { x: 0, y: 0 };
    r.pos = { x: 2, y: 0 };
    await lanza(s, 'INAV002R');
    const x = pegar(s, r);
    expect(x.resumen).toMatch(/contra muro.*4 de Daño extra por el choque/);
    expect(x.perdida).toBeGreaterThan(164);
  });

  it('Tsume con «Garra doble»: los golpes blancos son dos', async () => {
    const { s, r, lanza, golpear, pegar } = preparar();
    await lanza(s, 'INTO002R', undefined, undefined, ['Garra doble']);
    const uno = golpear(s, r);
    expect(s.ultima!.golpes).toBe(2);
    expect(pegar(s, r).perdida).toBe(uno);
  });

  it('Yūdokuna Tatchi «Duradero»: los dos primeros turnos no se pagan', async () => {
    const { c, s, lanza } = preparar();
    const { t } = await lanza(s, 'INSA003R', undefined, undefined, ['Duradero']);
    const antes = s.chakra;
    finDeTurno(c);
    finDeTurno(c);
    expect(s.chakra).toBe(antes);
    finDeTurno(c);
    expect(antes - s.chakra).toBe(t.datos.coste.porTurno);
  });

  it('Doku Mizumi con «Nube persistente»: quema otra vez a quien siga dentro', async () => {
    const { c, s, r, k, lanza } = preparar();
    c.mapa = { elementos: [] };
    s.pos = { x: 0, y: 0 };
    r.pos = { x: 8, y: 0 };
    k.pos = { x: 300, y: 0 };
    await lanza(s, 'INSA002R', undefined, undefined, ['Nube persistente']);
    const antes = r.vida;
    finDeTurno(c);
    expect(r.vida).toBe(antes);
    finDeTurno(c);
    expect(r.vida).toBeLessThan(antes);
    expect(k.vida).toBe(k.vidaMax);
    expect(c.babas).toEqual([]);
  });

  it('Gaidoku Kanshou: exige un murciélago, infecta 2 turnos y a las 11 mordeduras es pleno', async () => {
    const { c, s, r, lanza, pegar } = preparar();
    expect(motivoVirus(c, s, 'INMU002R')).toMatch(/necesita un murciélago/);
    expect(motivoVirus(c, s, 'INMU201E')).toMatch(/necesita Gaidoku Kanshou/);
    await lanza(s, 'INMU002R');
    const fuerza = atributosEnCombate(r).FUE;
    const murci = { ...structuredClone(s), nombre: 'Murciélago', invocador: 'Sala', mantenidas: [], invocacion: { familia: 'Murciélagos', tamano: 'pequeño', arboles: [] } } as unknown as Participante;
    c.participantes.push(murci);
    expect(motivoVirus(c, s, 'INMU002R')).toBeNull();
    const morder = () => {
      registrarTecnica(murci, golpe({ id: 'GOLPE:Murciélagos' }));
      return pegar(murci, r).resumen;
    };
    expect(morder()).toMatch(/infecta a Ren.*2 turnos/);
    expect(atributosEnCombate(r).FUE).toBeLessThan(fuerza);
    expect(efecto(r, 'Reducción de Fuerza')!.turnos).toBe(3);
    for (let i = 0; i < 9; i++) morder();
    expect(efecto(r, 'Reducción de Fuerza')!.turnos).toBe(3);
    expect(morder()).toMatch(/infectado pleno/);
    expect(efecto(r, 'Reducción de Fuerza')!.turnos).toBeNull();
    // Se renueva, no se suma.
    expect(r.efectos.filter((e) => e.origen === 'INMU002R' && e.nombre === 'Reducción de Fuerza')).toHaveLength(1);
  });
});

describe('Aldeas y clanes de NPC', () => {
  it('Funshashiki Kasoku Kōgeki: aturde un turno solo con un crítico', async () => {
    const { c, s, r, lanza, pegar } = preparar();
    await lanza(s, 'TENB102E');
    expect(pegar(s, r).resumen).not.toMatch(/aturdido/);
    azar.mockReturnValue(0.999);
    await lanza(s, 'TENB102E');
    expect(pegar(s, r).resumen).toMatch(/aturdido 1 turno/);
    finDeTurno(c);
    expect(r.aturdido).toBe(true);
    expect(accionesMaximas(r)).toBe(1);
    finDeTurno(c);
    expect(r.aturdido).toBeUndefined();
  });

  it('Aberración sube las tres estadísticas elegidas y resta 20 a cada golpe; Taren Fujizuho cuesta 125', async () => {
    const { s, r, lanza, golpear } = preparar();
    const antes = { ...s.cuerpoActual };
    const { t } = await lanza(s, 'TENB303E', 'Aberración salvo Sigilo');
    expect(t.datos.coste).toMatchObject({ activacion: 75, porTurno: 65 });
    expect(s.cuerpoActual).toMatchObject({ velocidad: antes.velocidad + 20, tenketsu: antes.tenketsu + 20, sigilo: antes.sigilo });
    expect(golpear(r, s, { efectos: [{ valor: 50, tipo: 'de Daño' }] })).toBe(30);
    const k = await lanza(r, 'TENB303E', 'Taren Fujizuho');
    expect(k.t.datos.coste).toMatchObject({ activacion: 125, porTurno: null });
    expect(k.l.efectos).toContainEqual({ valor: 160, tipo: 'de Daño' });
  });

  it('Doku Hebi: veneno y −10 durante 5 turnos', async () => {
    const { s, r, lanza, pegar } = preparar();
    await lanza(s, 'NAGA003R', 'Doku Hebi');
    expect(pegar(s, r).perdida).toBe(40);
    expect(efecto(r, 'Daño por Turno')).toMatchObject({ valor: 8, turnos: 5 });
    for (const x of ['Velocidad', 'Destreza', 'Sigilo']) expect(efecto(r, `Reducción de ${x}`)).toMatchObject({ valor: 10, turnos: 5 });
  });

  it('Ai Samui: el brazo queda incapacitado y la zona recibe un 20 % más', async () => {
    const { c, s, r, k, lanza, pegar, golpear } = preparar();
    await lanza(s, 'NAGA003R', 'Ai Samui brazo');
    expect(pegar(s, r).perdida).toBe(40);
    expect(efecto(r, 'Brazo incapacitado')).toBeTruthy();
    expect(golpear(k, r)).toBe(12);
    finDeTurno(c);
    finDeTurno(c);
    expect(efecto(r, 'Brazo incapacitado')).toBeUndefined();
    finDeTurno(c);
    expect(golpear(k, r)).toBe(10);
  });

  it('Hebi No Okurimono: +5 para liberarse', async () => {
    const { s, r, lanza } = preparar();
    const antes = resistir(s, r, 'control_fisico', true).defensor;
    await lanza(r, 'NAGA101B', 'Rasgos');
    expect(resistir(s, r, 'control_fisico', true).defensor).toBe(antes + 5);
  });

  it('Chakura No Saisei: el aliado recupera Chakra 3 turnos', async () => {
    const { c, r, k, lanza } = preparar();
    k.chakra = 100;
    await lanza(r, 'SHII201E', undefined, [k]);
    for (let i = 0; i < 5; i++) finDeTurno(c);
    expect(k.chakra).toBe(112);
  });

  it('Shokyou No Kaihi: con Butou-Ka, el que baila tiene el mismo escudo', async () => {
    const { r, k, lanza } = preparar();
    await lanza(r, 'SHII202E');
    expect(k.escudo ?? 0).toBe(0);
    await lanza(r, 'SHII002R', undefined, [k]);
    await lanza(r, 'SHII202E');
    expect(k.escudo).toBe(80);
  });

  it('Bakuretsu Hyouzankuzushi rompe el hielo que aguanta 80 o menos', async () => {
    const { s, r, k, lanza } = preparar();
    const hielo = (valor: number) => golpe({ id: 'HYOT203E', nombre: 'Muro', naturaleza: 'Hyōton', efectos: [{ valor, tipo: 'de Resistencia' }] });
    registrarTecnica(r, hielo(60));
    registrarTecnica(k, hielo(90));
    const { notas } = await lanza(s, 'HYOT202E');
    expect(notas.join()).toMatch(/Muro de Ren se rompe; Muro de Kiba aguanta \(90\)/);
    expect(r.ultima!.efectos[0]!.valor).toBe(0);
  });

  it('Sumi Bunshin deja un clon; Sumigasumi, humo 4 turnos y más daño si no lo ven venir', async () => {
    const { c, s, r, lanza, golpear } = preparar();
    await lanza(r, 'EMAK202E', 'Sumi Bunshin');
    expect(clonesDe(c, r)).toHaveLength(1);
    await lanza(s, 'EMAK202E', 'Sumigasumi');
    expect(c.nubes).toHaveLength(1);
    expect(golpear(s, r)).toBe(10);
    r.sorpresa = { de: 'Sala', valor: 3 };
    expect(golpear(s, r)).toBe(12);
    for (let i = 0; i < 4; i++) finDeTurno(c);
    expect(c.nubes).toHaveLength(0);
    expect(s.mantenidas).toHaveLength(0);
  });
});

describe('Las tres sin números en su texto (Ivan, 23-12-2026)', () => {
  const suelta = async (c: ReturnType<typeof preparar>['c'], p: Participante, id: string, nivel: number, variante?: string) => {
    const t = (await tecnicaSuelta(rutaDocs, id))!;
    const uso = usoTecnicaSuelta(t, { nivel, variante }, null, atributosEnCombate(p));
    if ('motivo' in uso) throw new Error(uso.motivo);
    return registrarTecnica(p, lanzadaSuelta(t, uso), { combate: c });
  };

  it('Shishi Dojo: cinco guerreros con la mitad de todo, 1 acción y su propio Chakra, 3 turnos', async () => {
    const { c, s, r, lanza, pegar } = preparar();
    await suelta(c, s, 'SUNDOT', 5, 'Shishi Dojo');
    const g = c.participantes.filter((p) => p.invocador === 'Sala');
    expect(g.map((x) => x.nombre)).toEqual([1, 2, 3, 4, 5].map((n) => `Guerrero ${n}`));
    expect(g[0]).toMatchObject({ vida: 1000, vidaMax: 1000, chakra: 2500, atributos: { FUE: 20, DES: 20, CCK: 40, INT: 30 }, cuerpoActual: { velocidad: 10 } });
    expect(accionesMaximas(g[0]!)).toBe(1);
    expect(movimientosLibres(g[0]!)).toBe(3);
    expect(quienGasta(c, g[0]!)).toBe(g[0]);
    expect(motivoSer(c, s, 'SUNDOT', 'Shishi Dojo')).toMatch(/ya tiene/);
    // Solo técnicas de academia de Taijutsu y defensivas.
    const puede = (id: string) => motivoTecnicaDeInvocacion(g[0]!.invocacion!, { id, nombre: id, documento: 'tecnicas-academia.md' });
    expect(puede('TAIJ002R')).toBeNull();
    expect(puede('DEFE001R')).toBeNull();
    expect(puede('KATO001R')).toMatch(/Solo lanza/);
    await lanza(g[0]!, 'TAIJ001R');
    expect(pegar(g[0]!, r).perdida).toBeGreaterThan(0);
    // El Bloqueo que mantiene lo paga él.
    await lanza(g[1]!, 'DEFE002R');
    const antes = s.chakra;
    finDeTurno(c);
    expect(g[1]!.chakra).toBeLessThan(2500);
    expect(s.chakra).toBe(antes);
    finDeTurno(c);
    finDeTurno(c);
    expect(c.participantes.some((p) => p.invocador === 'Sala')).toBe(false);
  });

  it('Shinkū Renpa: [CCKx1,5] de Daño y [MCCKx1] de Sangrado 2 turnos', async () => {
    const { c, s, r, pegar } = preparar();
    await suelta(c, s, 'KONFUU', 4);
    expect(pegar(s, r).perdida).toBe(120);
    expect(efecto(r, 'Sangrado')).toMatchObject({ valor: 4, turnos: 2 });
  });

  it('Kekkaimon Gofuu Jutsu: cuatro puertas en el mapa; pagan cuatro, y los clones los paga el usuario', async () => {
    const { c, s, k, lanza } = preparar();
    c.mapa = { elementos: [] };
    s.pos = { x: 0, y: 0 };
    k.pos = { x: 5, y: 0 };
    const [antes, suyo] = [s.chakra, k.chakra];
    await lanza(s, 'TENR303E', undefined, [k]);
    expect(suyo - k.chakra).toBe(80);
    expect(antes - s.chakra).toBe(160); // dos clones; los 80 suyos los cobra la herramienta al lanzarla
    expect(c.mapa.elementos).toHaveLength(4);
    expect(c.mapa.elementos).toContainEqual({ nombre: 'Puerta norte de Sala', tipo: 'obstaculo', x: 0, y: 40, ancho: 80, largo: 1, altura: 10 });
    expect(fijarCentro(c, s, '100, 0')).not.toHaveProperty('motivo');
    expect(c.mapa.elementos).toContainEqual({ nombre: 'Puerta oeste de Sala', tipo: 'obstaculo', x: 60, y: 0, ancho: 1, largo: 80, altura: 10 });
  });
});
