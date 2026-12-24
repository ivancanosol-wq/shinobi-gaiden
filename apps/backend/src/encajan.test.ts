import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  accionSenjutsu,
  anotarDeclaracion,
  ataquesContraPJ,
  atributosEnCombate,
  clonesDe,
  conoceMonosEnFicha,
  costeDeSanpo,
  desinvocar,
  empezarCombate,
  finDeTurno,
  juntarTodos,
  motivoCopias,
  motivoSanpo,
  motivoZanzo,
  noLlega,
  panelCombate,
  posicionEntre,
  prepararEscenario,
  reduccionVision,
  registrarTecnica,
  resolverAtaque,
  retirarInvocaciones,
  sinDelatar,
  type ElementoMapa,
  type Participante,
  type TecnicaLanzada,
  usoDeTecnica,
  usoTecnicaSuelta,
  CONGELADO,
} from '@shinobi/motor';
import { conVariante, lanzada, lanzadaSuelta } from './herramientas/sesion.js';
import { tecnicaSuelta } from './tecnicas-sueltas.js';
import { tecnicaParaUso } from './uso-tecnica.js';

// Técnicas que no encajaban con las normas o con lo nuevo (Ivan, 24-12-2026: «Vale a todo»).
const rutaDocs = fileURLToPath(new URL('../../../docs/', import.meta.url));
beforeEach(() => void vi.spyOn(Math, 'random').mockReturnValue(0)); // sin críticos

const atributos = { FUE: 30, DES: 30, CCK: 40, INT: 30 }; // MCCK 2
const cuerpo = { salud: 20, velocidad: 20, tenketsu: 20, sigilo: 20 };

function preparar(elementos: ElementoMapa[] = [], yRen = 5) {
  const c = empezarCombate({ nombre: 'Sala', atributos, cuerpo }, [{ nombre: 'Ren', atributos, cuerpo }, { nombre: 'Kiba', atributos, cuerpo, aliado: true }]);
  prepararEscenario(c, { posiciones: [{ nombre: 'Sala', x: 0, y: 0 }, { nombre: 'Ren', x: 0, y: yRen }, { nombre: 'Kiba', x: 2, y: 0 }], elementos });
  const [s, r, k] = c.participantes as [Participante, Participante, Participante];
  for (const p of [s, r, k]) p.vida = p.vidaMax = p.chakra = p.chakraMax = 1000;
  const lanza = async (p: Participante, id: string, opciones: { variante?: string; aliados?: Participante[] } = {}): Promise<TecnicaLanzada> => {
    const t0 = await tecnicaParaUso(rutaDocs, id, true);
    if ('motivo' in t0) throw new Error(t0.motivo);
    const t = conVariante(t0, opciones.variante);
    const uso = usoDeTecnica(t, [], 'activar', atributosEnCombate(p));
    if ('motivo' in uso) throw new Error(`${id}: ${uso.motivo}`);
    const l = lanzada(t, uso, atributosEnCombate(p));
    registrarTecnica(p, l, { combate: c, porTurno: t.datos.coste.porTurno, aliados: opciones.aliados });
    anotarDeclaracion(c, p);
    return l;
  };
  const aldea = async (p: Participante, id: string, nivel: number, variante: string | null = null, aliados?: Participante[]) => {
    const t = (await tecnicaSuelta(rutaDocs, id))!;
    const uso = usoTecnicaSuelta(t, { nivel, variante }, null, atributosEnCombate(p));
    if ('motivo' in uso) throw new Error(uso.motivo);
    const l = lanzadaSuelta(t, uso);
    registrarTecnica(p, l, { combate: c, porTurno: uso.porTurno, aliados });
    anotarDeclaracion(c, p);
    return l;
  };
  const golpe = (p: Participante, naturaleza = 'Taijutsu', mas: Partial<TecnicaLanzada> = {}) => {
    const l: TecnicaLanzada = { id: `X${naturaleza}`, nombre: 'Golpe', naturaleza, nivel: 1, efectos: [{ valor: 10, tipo: 'de Daño' }, { valor: 60, tipo: 'de Rango' }], ...mas };
    registrarTecnica(p, l, { combate: c });
    anotarDeclaracion(c, p);
    return l;
  };
  const da = (a = r, o = 'Sala', defensa: Parameters<typeof resolverAtaque>[3] = 'ninguna') => {
    const x = resolverAtaque(c, a.nombre, o, defensa);
    if ('motivo' in x) throw new Error(x.motivo);
    return x;
  };
  const turno = () => {
    c.pendientes = [];
    return finDeTurno(c).join(' ');
  };
  return { c, s, r, k, lanza, aldea, golpe, da, turno };
}

describe('Fallos de lectura', () => {
  it('Shinshoku a nivel 3 hace [CCKx1] y su polvo quita visión donde está; a nivel 5, más grande y [CCKx1,5]', async () => {
    const { c, s, r, aldea, da, turno } = preparar();
    const t = await aldea(s, 'IWAFUU', 3);
    expect(t.efectos).toContainEqual({ valor: 40, tipo: 'de Daño' });
    expect(c.nubes).toEqual([expect.objectContaining({ tipo: 'humo', radio: 5 })]);
    expect([reduccionVision(r), reduccionVision(s)]).toEqual([10, 0]);
    expect(da(s, 'Ren').daño).toBe(40);
    turno();
    turno();
    expect(c.nubes).toHaveLength(1);
    turno();
    expect(c.nubes ?? []).toHaveLength(0);
    const cinco = await aldea(s, 'IWAFUU', 5);
    expect(cinco.efectos).toContainEqual({ valor: 60, tipo: 'de Daño' });
    expect(c.nubes![0]!.radio).toBe(15);
  });

  it('Tsuya Akari y Futtosui ciegan', async () => {
    for (const [id, nivel, variante] of [['KONNIN', 5, 'Tsuya Akari'], ['SUNSUI', 1, null]] as const) {
      const { s, r, aldea, da } = preparar([], 2);
      await aldea(s, id, nivel, variante);
      da(s, 'Ren');
      expect(reduccionVision(r), id).toBe(10);
    }
  });

  it('Bachi levanta 5 m; Kara Hasamu lanza 10 m o sostiene la presa', async () => {
    const a = preparar([], 1);
    await a.lanza(a.s, 'ORIG001R');
    a.da(a.s, 'Ren');
    expect(a.r.cayendo ?? a.r.pos!.z).toBeTruthy();
    const b = preparar([], 1);
    await b.lanza(b.s, 'TOKA002R', { variante: 'Lanzar' });
    b.da(b.s, 'Ren');
    expect(b.r.pos!.y).toBeCloseTo(11, 0);
    const d = preparar([], 1);
    await d.lanza(d.s, 'TOKA002R', { variante: 'Presa' });
    d.da(d.s, 'Ren');
    expect(d.r.efectos.some((e) => e.nombre === 'Inmovilización')).toBe(true);
  });
});

describe('Lo que chocaba con el terreno y los estados', () => {
  it('la lava y el Shakuton descongelan', () => {
    for (const naturaleza of ['Yōton', 'Shakuton', 'Katon']) {
      const { s, r, golpe, da } = preparar();
      s.efectos.push({ nombre: CONGELADO, valor: 0, nivel: null, turnos: 3, origen: 'X', tecnica: 'Hielo' });
      golpe(r, naturaleza, { elemento: naturaleza });
      da();
      expect(s.efectos.some((e) => e.nombre === CONGELADO), naturaleza).toBe(false);
    }
  });

  it('bajo tierra no quema la lava del suelo ni llega un Katon; un Doton y el Raiden, sí', async () => {
    const { c, s, r, lanza, golpe, turno } = preparar([{ nombre: 'Lava', tipo: 'suelo', aspecto: 'lava', x: 0, y: 0, radio: 3 }]);
    await lanza(s, 'DOTO003R');
    turno();
    expect(s.vida).toBe(1000);
    const llega = (t: TecnicaLanzada) => noLlega(c, r, s, t, posicionEntre(c, r, s));
    expect(llega(golpe(r, 'Katon', { elemento: 'Katon' }))).toMatch(/bajo tierra/);
    expect(llega(golpe(r, 'Doton', { elemento: 'Doton' }))).toBeNull();
    expect(llega(await lanza(r, 'RAIT002R')) ?? '').not.toMatch(/bajo tierra/);
  });

  it('el Raiden no alcanza a quien vuela', async () => {
    const { c, s, r, lanza } = preparar();
    const t = await lanza(r, 'RAIT002R');
    expect(noLlega(c, r, s, t, posicionEntre(c, r, s)) ?? '').not.toMatch(/suelo/);
    s.efectos.push({ nombre: 'Volando', valor: 1, nivel: null, turnos: null, origen: 'X', tecnica: 'Alas' });
    expect(noLlega(c, r, s, t, posicionEntre(c, r, s))).toMatch(/corre por el suelo/);
  });
});

describe('Imágenes con su propia regla', () => {
  it('Zanzo Bunshin: el golpe da a una imagen salvo que se defienda, no se gastan, y las áreas sí le dan', async () => {
    const { c, s, r, lanza, golpe, da, turno } = preparar([], 2);
    await lanza(s, 'JINS203E');
    expect(s.clones).toMatchObject({ cantidad: 2 });
    golpe(r);
    const directo = resolverAtaque(c, 'Ren', 'Sala', 'ninguna');
    expect('motivo' in directo && directo.motivo).toMatch(/clon de Sala/);
    expect(ataquesContraPJ(c)).toHaveLength(0);
    expect(da(r, 'clon de Sala').resumen).toMatch(/imagen residual/);
    expect(s.clones!.cantidad).toBe(2);
    r.mantenidas.push({ id: 'UCHI101B', nombre: 'Sharingan', porTurno: 0 });
    turno();
    expect(sinDelatar(c, r, s).ilusiones).toBe(0); // con el Sharingan puesto cree saberlo…
    golpe(r);
    expect(resolverAtaque(c, 'Ren', 'Sala', 'ninguna')).toHaveProperty('motivo'); // …pero sigue eligiendo ella
    expect(da(r, 'Sala', 'choque')).toBeTruthy();
    turno();
    golpe(r, 'Ninjutsu', { id: 'AREA', efectos: [{ valor: 10, tipo: 'de Daño' }, { valor: 5, tipo: 'de Radio' }, { valor: 20, tipo: 'de Rango' }] });
    expect(da().daño).toBe(10);
    expect(motivoZanzo(s, { id: 'KATO001R', naturaleza: 'Katon' })).toMatch(/sellos/);
    expect(motivoZanzo(s, { id: 'TAIJ001R', naturaleza: 'Taijutsu' })).toBeNull();
  });

  it('Zanzo Bunshin: sus golpes salen de cualquier imagen, 10 m más allá', async () => {
    const { c, s, r, lanza } = preparar([], 9);
    const t: TecnicaLanzada = { id: 'TAIJ001R', nombre: 'Golpe', naturaleza: 'Taijutsu', nivel: 1, efectos: [{ valor: 10, tipo: 'de Daño' }] };
    expect(noLlega(c, s, r, t, posicionEntre(c, s, r))).toMatch(/cuerpo a cuerpo/);
    await lanza(s, 'JINS203E');
    expect(noLlega(c, s, r, t, posicionEntre(c, s, r))).toBeNull();
  });

  it('Gōsuto Daibu: sin dōjutsu ni sensores no hay tirada que valga, y cada réplica se va de un golpe', async () => {
    const { c, s, r, lanza, golpe, da, turno } = preparar();
    await lanza(r, 'OTEN201E');
    expect(sinDelatar(c, s, r).ilusiones).toBe(2);
    turno();
    expect(sinDelatar(c, s, r).ilusiones).toBe(2);
    s.mantenidas.push({ id: 'HYUG101B', nombre: 'Byakugan', porTurno: 0 });
    expect(sinDelatar(c, s, r).ilusiones).toBe(0);
    s.mantenidas = [];
    golpe(s);
    da(s, s.ultima!.blanco?.nombre ?? 'clon de Ren');
    golpe(s, 'Ninjutsu', { blanco: { nombre: 'clon de Ren', de: 'Ren', ilusorio: true, nota: '' } });
    if (r.clones) da(s, 'clon de Ren');
  });

  it('Bunshin Meisō: meditan en el mapa y dan lo suyo al deshacerse', () => {
    const { c, s, turno } = preparar();
    s.senjutsu = { puntos: 0, modo: null, reserva: 0 };
    s.especialidades = ['SENJ201E'];
    expect(accionSenjutsu(s, { tipo: 'meditar', clones: 2 }, c)).toHaveProperty('resumen');
    const [a, b] = clonesDe(c, s) as [Participante, Participante];
    turno();
    turno();
    turno();
    expect([s.senjutsu.puntos, a.invocacion!.clon!.medita!.puntos]).toEqual([1, 2]); // [MCCKx1] como mucho
    expect(desinvocar(c, a.nombre)).toMatchObject({ resumen: expect.stringMatching(/recibe 2 de chakra natural/) });
    b.vida = 0;
    retirarInvocaciones(c);
    expect(s.senjutsu.puntos).toBe(5);
    expect(clonesDe(c, s)).toHaveLength(0);
  });
});

describe('Copias que luchan', () => {
  it('Mizukagami: copia al rival más cercano, con los números de su nivel', async () => {
    const { c, s, r, aldea, lanza } = preparar();
    await aldea(s, 'KIRSUI', 3);
    const tres = c.participantes.find((x) => x.nombre === 'Copia de agua de Ren')!;
    expect(tres).toMatchObject({ vida: 200, chakra: 200, invocador: 'Sala', atributos: { FUE: 15, CCK: 20 }, cuerpo: { velocidad: 17 } });
    await lanza(r, 'KATO001R');
    await aldea(s, 'KIRSUI', 5);
    const cinco = c.participantes.find((x) => x.nombre === 'Copia de agua de Ren (2)')!;
    expect(cinco).toMatchObject({ vida: 110, atributos: { FUE: 21, CCK: 28 } });
    expect(cinco.invocacion!.tecnicas).toContain('KATO001R');
    expect(tres.invocacion!.tecnicas).not.toContain('KATO001R');
    expect(panelCombate(c).luchadores.some((x) => x.nombre === cinco.nombre)).toBe(true);
  });

  const partir = async () => {
    const x = preparar();
    x.s.vida = 800;
    await x.aldea(x.s, 'IWANIN', 5, 'Bunretsu');
    return { ...x, otro: x.c.participantes.find((q) => q.nombre === 'Segundo cuerpo de Sala')! };
  };
  it('Bunretsu: la mitad de Vida y Chakra y −5 de cuerpo en cada uno; al juntarse se suman', async () => {
    const { c, s, r, otro } = await partir();
    for (const p of [s, otro]) expect(p).toMatchObject({ vida: 400, vidaMax: 500, chakra: 500, cuerpo: { velocidad: 15 }, atributos });
    expect(motivoCopias(s, 'IWANIN', 'Bunretsu')).toMatch(/ya está dividido/);
    expect(sinDelatar(c, r, s).solidos).toHaveLength(0); // no despista: los dos son él
    otro.vida = 100;
    desinvocar(c, otro.nombre);
    expect(s).toMatchObject({ vida: 500, vidaMax: 1000, chakra: 1000, chakraMax: 1000, cuerpo: { velocidad: 20 }, cuerpoActual: { velocidad: 20 } });
  });
  it('Bunretsu: si cae uno sigue el otro, y al acabar el combate vuelve a ser uno', async () => {
    const a = await partir();
    a.otro.pos = { x: 9, y: 9 };
    a.golpe(a.r, 'Ninjutsu', { efectos: [{ valor: 450, tipo: 'de Daño' }, { valor: 60, tipo: 'de Rango' }] });
    expect(a.da().resumen).toMatch(/sigue el otro/);
    expect(a.s).toMatchObject({ vida: 400, vidaMax: 1000, pos: { x: 9, y: 9 }, cuerpo: { velocidad: 20 } });
    expect(a.c.participantes).toHaveLength(3);
    const b = await partir();
    juntarTodos(b.c);
    expect(b.s).toMatchObject({ vida: 800, vidaMax: 1000 });
  });
});

describe('Sanpō Fūin', () => {
  it('vale un Hari Bunshin con un clon de otra técnica: 20 de Chakra cada uno, y deja un agujero', async () => {
    const { c, s, r, lanza, aldea, da } = preparar([], 4);
    expect(motivoSanpo(c, s, 'INMO202E')).toMatch(/lo hacen tres/);
    await lanza(s, 'INMO102E');
    expect(motivoSanpo(c, s, 'INMO202E')).toMatch(/lo hacen tres/);
    await aldea(s, 'KONDOT', 1);
    expect(clonesDe(c, s)).toHaveLength(2);
    expect(motivoSanpo(c, s, 'INMO202E')).toBeNull();
    expect(costeDeSanpo(c, s, 'INMO202E', 45)).toBe(20);
    const antes = clonesDe(c, s).map((x) => x.chakra);
    await lanza(s, 'INMO202E');
    expect(clonesDe(c, s).map((x) => x.chakra)).toEqual(antes.map((n) => n - 20));
    expect(da(s, 'Ren').daño).toBe(80);
    expect(c.mapa!.elementos.some((e) => e.hondo && e.jutsu?.id === 'INMO202E')).toBe(true);
    void r;
  });
  it('un aliado, solo si le han enseñado el pacto de los monos', async () => {
    const { c, s, k, lanza } = preparar();
    await lanza(s, 'INMO102E');
    expect(motivoSanpo(c, s, 'INMO202E', [k])).toMatch(/no conoce el pacto/);
    k.conoceMonos = true;
    expect(motivoSanpo(c, s, 'INMO202E', [k])).toBeNull();
    expect(costeDeSanpo(c, s, 'INMO202E', 45, [k])).toBe(45);
    await lanza(s, 'INMO202E', { aliados: [k] });
    expect([k.chakra, k.acciones]).toEqual([955, 1]);
    expect(conoceMonosEnFicha({ tecnicas: 'El Hokage le enseñó el pacto de los Monos' })).toBe(true);
    expect(conoceMonosEnFicha({ tecnicas: 'Pacto de los sapos' })).toBe(false);
  });
});
