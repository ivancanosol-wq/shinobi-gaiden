import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  caerEnLaIlusion,
  accionSenjutsu,
  ordenarASer,
  cambiarEscena,
  momentoDe,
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
  motivoSellos,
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
  COSTE_POR_CIENTO,
  caerBajoControl,
  costeEnCombate,
  fijarCentro,
  motivoLiberarse,
  motivoPiton,
  motivoReparar,
  maximoDeNinken,
  motivoFin,
  entablarTaijutsu,
  motivoCooldown,
  desactivarTecnica,
  motivoNinken,
  motivoTecnicaDeNinken,
  tamanoDeNinken,
  sacarNinken,
} from '@shinobi/motor';
import { conVariante, lanzada, lanzadaSuelta } from './herramientas/sesion.js';
import { tecnicaSuelta } from './tecnicas-sueltas.js';
import { segunSexo, tecnicaParaUso } from './uso-tecnica.js';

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
    const t = conVariante(t0, opciones.variante, p.especialidades);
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
    expect(motivoSellos(s, { id: 'KATO001R', naturaleza: 'Katon' })).toMatch(/sellos/);
    expect(motivoSellos(s, { id: 'TAIJ001R', naturaleza: 'Taijutsu' })).toBeNull();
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

describe('Segunda parte (Ivan, 24-12-2026: «Si»): daño y efectos que solo decía el texto', () => {
  const efecto = (p: Participante, nombre: string) => p.efectos.find((e) => e.nombre === nombre);

  it('las que no hacían su daño', async () => {
    const casos: [string, string | undefined, number, string[]][] = [
      ['RYOT102E', undefined, 80, ['Lesión']],
      ['KIDO303E', 'Akuma Ryoushi Kinya', 82, ['Lesión']],
      ['CHIN101E', 'Lanza', 20, []],
      ['CHIN101E', 'Chorros', 20, []],
      ['TAJU303E', 'Chou-No-Yō-Ni-Mae', 80, []],
      ['ARAS302E', 'Rayo Único', 80, ['Lesión']],
      ['HIGA202E', undefined, 40, ['Lesión']],
      ['TENB202E', undefined, 40, ['Lesión']],
      ['TENR001R', undefined, 20, ['Lesión']],
    ];
    for (const [id, variante, daño, efectos] of casos) {
      const { s, r, lanza, da } = preparar([], 1.5);
      await lanza(s, id, variante ? { variante } : {});
      expect(da(s, 'Ren').daño, id).toBe(daño);
      for (const e of efectos) expect(efecto(r, e), `${id} ${e}`).toBeDefined();
    }
  });

  it('Kumo No Akumu y Jigoku No Wāgu: ilusiones que dañan y encarecen el Chakra', async () => {
    for (const id of ['INAR202E', 'INLO202E']) {
      const { c, s, r, lanza } = preparar([], 1.5);
      await lanza(s, id);
      const antes = r.vida;
      caerEnLaIlusion(c, s, r, s.ultima!);
      expect(antes - r.vida, id).toBe(40);
      expect(efecto(r, COSTE_POR_CIENTO), id).toBeDefined();
    }
  });

  it('el Onigumo suma dos pares de brazos a la flecha', async () => {
    const { s, lanza, da } = preparar();
    s.mantenidas.push({ id: 'KIDO101B', nombre: 'Onigumo', porTurno: 10 });
    await lanza(s, 'KIDO303E', { variante: 'Akuma Ryoushi Kinya' });
    expect(da(s, 'Ren').daño).toBe(86);
  });

  it('Renzokusen son cinco rayos, uno tras otro', async () => {
    const { s, lanza, da } = preparar();
    await lanza(s, 'ARAS302E', { variante: 'Cinco rayos' });
    for (let i = 0; i < 5; i++) expect(da(s, 'Ren').daño).toBe(20);
    expect(() => da(s, 'Ren')).toThrow(/ya se han resuelto los 5 golpes/);
  });

  it('Juuteki Gokou derriba: pierde 1 segundo del turno siguiente', async () => {
    const { s, r, lanza, da, turno } = preparar([], 1.5);
    await lanza(s, 'INOS001R');
    expect(da(s, 'Ren').daño).toBe(40);
    turno();
    expect(r.segundosPerdidos).toBe(1);
  });

  it('Yochu según el sexo: veneno 2 turnos, o drenar a todos menos a los Kamizuru', async () => {
    const { s, r, k, c, da, turno } = preparar([], 1.5);
    const t = await tecnicaParaUso(rutaDocs, 'KAMI102E', true);
    if ('motivo' in t) throw new Error(t.motivo);
    const usa = (sexo: 'masculino' | 'femenino') => {
      const con = segunSexo(t, sexo);
      if ('motivo' in con) throw new Error(con.motivo);
      const uso = usoDeTecnica(con, [], 'activar', atributosEnCombate(s));
      if ('motivo' in uso) throw new Error(uso.motivo);
      registrarTecnica(s, lanzada(con, uso, atributosEnCombate(s)), { combate: c });
      anotarDeclaracion(c, s);
    };
    usa('masculino');
    expect(da(s, 'Ren').daño).toBe(40);
    expect(efecto(r, 'Daño por Turno')).toMatchObject({ valor: 2, turnos: 2 });
    turno();
    s.cooldowns = {};
    usa('femenino');
    da(s, 'Ren');
    expect(efecto(r, 'Chakra drenado')).toMatchObject({ valor: 20, porTurno: true });
    k.recursos = { Enjambres: { valor: 2, max: 2 } };
    expect(da(s, 'Kiba').resumen).toMatch(/es Kamizuru/);
  });

  it('Ratto Rendan: el impacto en su área y los golpes aéreos a quien se cruza en el salto', async () => {
    const { c, s, lanza, da } = preparar([], 5);
    await lanza(s, 'TAJU203E');
    fijarCentro(c, s, '0, 18');
    expect(da(s, 'Ren').daño).toBe(20);
    const b = preparar([], 5);
    await b.lanza(b.s, 'TAJU203E');
    fijarCentro(b.c, b.s, '0, 8');
    expect(b.da(b.s, 'Ren').daño).toBe(40);
  });

  it('Nukui y Hitoaka Sakebi quitan Velocidad y Esquiva; Manzen Shotto, Esquiva contra la flecha', async () => {
    for (const id of ['INTO102E', 'INMO203E']) {
      const { s, r, lanza } = preparar();
      await lanza(s, id);
      caerBajoControl(s, r, s.ultima, 'ilusion');
      expect(r.cuerpoActual.velocidad, id).toBe(18);
      expect(efecto(r, 'Reducción de Esquiva')?.valor, id).toBe(2);
      s.ultima = null;
    }
    const { c, s, r, lanza } = preparar();
    r.esquiva = { nivel: 5, potencial: 6 };
    await lanza(s, 'YOIC301E');
    await lanza(s, 'YOIC001R');
    expect(s.ultima?.zigzag).toBe(2);
    expect(resolverAtaque(c, 'Sala', 'Ren', 'esquiva')).toHaveProperty('motivo', expect.stringMatching(/2 menos por la Reducción de Esquiva/));
  });

  it('Akumu No Koe, Sakkaku y Kami No Ame llegan al rival', async () => {
    const a = preparar();
    await a.lanza(a.s, 'INMU301E');
    a.da(a.s, 'Ren');
    expect(efecto(a.r, 'Reducción de Velocidad')?.valor).toBe(2);
    expect(efecto(a.r, 'Reducción de Destreza')?.valor).toBe(2);
    const b = preparar();
    await b.lanza(b.s, 'INGT201E');
    caerBajoControl(b.s, b.r, b.s.ultima, 'ilusion');
    expect(b.r.cuerpoActual.sigilo).toBe(18);
    expect(motivoLiberarse(b.s, b.r)).toMatch(/no puede salir por sí mismo/);
    b.turno();
    b.turno();
    expect(motivoLiberarse(b.s, b.r)).toBeNull();
    const d = preparar();
    await d.lanza(d.s, 'HIGA302E');
    d.da(d.s, 'Ren');
    expect(efecto(d.r, 'Daño por Turno')?.valor).toBe(4);
    d.golpe(d.k, 'Ninjutsu', { efectos: [{ valor: 100, tipo: 'de Daño' }] });
    const antes = d.r.vida;
    d.da(d.k, 'Ren');
    expect(antes - d.r.vida).toBe(106); // [MCCKx3] % más, con MCCK 2
  });

  it('Seigen solo atrapa si su Control de Chakra supera la Fuerza', async () => {
    const { s, r, lanza, da } = preparar();
    await lanza(s, 'KONJ003R');
    da(s, 'Ren');
    expect(efecto(r, 'Reducción de Velocidad')?.valor).toBe(2);
    const b = preparar();
    b.r.atributos.FUE = 40;
    await b.lanza(b.s, 'KONJ003R');
    expect(b.da(b.s, 'Ren').resumen).toMatch(/se quita las cadenas/);
    expect(efecto(b.r, 'Reducción de Velocidad')).toBeUndefined();
  });

  it('Rensa Nenshou quema con las técnicas de cadena, y a quien las lleva', async () => {
    const { s, r, lanza, da } = preparar([], 1.5);
    const t0 = await tecnicaParaUso(rutaDocs, 'KUSA102E', true);
    if ('motivo' in t0) throw new Error(t0.motivo);
    const t = conVariante(t0, 'Rensa Nenshou');
    expect(t.datos.coste.porTurno).toBe(15);
    registrarTecnica(s, { id: 'KUSA102E', nombre: 'Rensa Nenshou', naturaleza: 'Especialidad', nivel: 2, efectos: [{ valor: 2, tipo: 'de Lesión en golpes de cadena' }] }, { porTurno: 15 });
    expect(efecto(s, 'Lesión')).toBeDefined();
    await lanza(s, 'KUSA002R');
    da(s, 'Ren');
    expect(efecto(r, 'Lesión')?.valor).toBe(2);
  });

  it('Chishi Doku y Surudoi Ha: lo que viene después', async () => {
    const { s, r, lanza, da, turno } = preparar([], 1.5);
    await lanza(s, 'INAR002R');
    expect(da(s, 'Ren').daño).toBe(40);
    turno();
    expect([r.vida, r.chakra]).toEqual([960, 1000]);
    turno();
    expect([r.vida, r.chakra]).toEqual([950, 990]);
    turno();
    expect([r.vida, r.chakra]).toEqual([950, 990]);
    const b = preparar([], 1.5);
    await b.lanza(b.s, 'INLO002R');
    b.da(b.s, 'Ren');
    for (let i = 0; i < 4; i++) b.turno();
    expect(b.r.vida).toBe(1000 - 40 - 6);
  });

  it('Kuro Mibōjin drena por turno; Hoshoku y Dorobō No Hitto le pasan el Chakra a quien ataca', async () => {
    const { s, r, lanza, da, turno } = preparar([], 1.5);
    await lanza(s, 'INAR203E');
    da(s, 'Ren');
    turno();
    expect(r.chakra).toBe(980);
    for (const [id, variante, n] of [['KUJA103E', undefined, 4], ['SPLO301E', 'Dorobō No Hitto', 2]] as const) {
      const b = preparar([], 1.5);
      b.s.chakra = 500;
      await b.lanza(b.s, id, variante ? { variante } : {});
      b.da(b.s, 'Ren');
      expect([b.s.chakra, b.r.chakra], id).toEqual([500 + n, 1000 - n]);
    }
  });

  it('Saibou Kyuoin pasa Salud de la víctima al usuario, sin bajar de 1', async () => {
    const { s, r, lanza, da, turno } = preparar([], 1.5);
    s.cuerpoActual.salud = 10;
    await lanza(s, 'TENB302E');
    da(s, 'Ren');
    turno();
    expect([s.cuerpoActual.salud, r.cuerpoActual.salud]).toEqual([14, 16]);
    r.cuerpoActual.salud = 3;
    turno();
    expect([s.cuerpoActual.salud, r.cuerpoActual.salud]).toEqual([16, 1]);
  });

  it('un 20 % más de Chakra el turno siguiente', () => {
    const { c, s } = preparar();
    s.efectos.push({ nombre: COSTE_POR_CIENTO, valor: 20, nivel: null, turnos: 2, tecnica: 'Kumo No Akumu' });
    expect(costeEnCombate(c, s, { naturaleza: 'Yang' }, 45).coste).toBe(54);
  });
});

describe('Armaduras que paran solas y se gastan', () => {
  const queda = (p: Participante) => p.armaduras?.map((x) => x.valor) ?? [];
  const golpea = (x: ReturnType<typeof preparar>, valor: number, naturaleza = 'Ninjutsu', mas: Partial<TecnicaLanzada> = {}) => {
    x.golpe(x.r, naturaleza, { efectos: [{ valor, tipo: 'de Daño' }, { valor: 3, tipo: 'de Sangrado' }], ...mas });
    return x.da();
  };

  it('cada una para lo suyo antes que la Vida, y con ella no entran los efectos', async () => {
    for (const [id, variante, entera] of [
      ['KONJ002R', undefined, 40], ['KONJ203E', undefined, 80], ['TOKA003R', undefined, 40], ['IBUR001R', undefined, 40], ['AKIM002R', 'Baika', 40], ['SHOK002R', undefined, 20],
      ['RYOT301E', undefined, 40], ['SPLO003R', undefined, 20], ['SPSA003R', undefined, 20], ['SPMO003R', 'Resistencia', 20], ['RAKA002R', undefined, 40], ['RAKA203E', undefined, 20], ['MAKI103E', undefined, 20],
    ] as const) {
      const x = preparar();
      await x.lanza(x.s, id, variante ? { variante } : {});
      expect(queda(x.s), id).toEqual([entera]);
      const g = golpea(x, 15);
      expect(x.s.vida, id).toBe(1000);
      expect(g.efectos, id).toEqual([]);
      expect(queda(x.s), id).toEqual([entera - 15]);
      golpea(x, entera);
      expect(x.s.vida, id).toBe(985);
      expect(queda(x.s), id).toEqual([]);
      expect(x.s.efectos.some((e) => e.nombre === 'Sangrado'), id).toBe(true);
    }
  });

  it('declararla contra el golpe es ponérsela: no cuenta dos veces', async () => {
    const x = preparar();
    x.golpe(x.r, 'Ninjutsu', { efectos: [{ valor: 60, tipo: 'de Daño' }] });
    await x.lanza(x.s, 'KONJ002R');
    expect(x.da(x.r, 'Sala', 'choque').manta).toMatch(/para 40 de daño y se rompe; pasan 20/);
    expect(x.s.vida).toBe(980);
    expect(x.s.mantenidas).toEqual([]);
  });

  it('el daño a defensas y armaduras las gasta sin quitar más Vida', async () => {
    const x = preparar();
    await x.lanza(x.s, 'KONJ002R');
    golpea(x, 10, 'Ninjutsu', { efectos: [{ valor: 10, tipo: 'de Daño' }, { valor: 25, tipo: 'de Daño contra Barreras y Armaduras' }] });
    expect([x.s.vida, ...queda(x.s)]).toEqual([1000, 5]);
    golpea(x, 10, 'Ninjutsu', { efectos: [{ valor: 10, tipo: 'de Daño' }, { valor: 25, tipo: 'de Daño contra Barreras y Armaduras' }] });
    expect([x.s.vida, ...queda(x.s)]).toEqual([995]);
  });

  it('Kerumi No Henka: ni golpes ni armas; el doble de Fuuton y la mitad de lo sólido', async () => {
    const x = preparar([], 1.5);
    await x.lanza(x.s, 'IBUR001R');
    golpea(x, 60, 'Taijutsu');
    expect([x.s.vida, ...queda(x.s)]).toEqual([1000, 40]);
    golpea(x, 10, 'Fuuton', { elemento: 'Fuuton' });
    expect(queda(x.s)).toEqual([20]);
    golpea(x, 10, 'Doton', { elemento: 'Doton' });
    expect(queda(x.s)).toEqual([15]);
  });

  it('Kame Koura, solo por la espalda; Hoshi No Tate, solo por delante; Samehada, solo lo físico', async () => {
    for (const [id, atras, delante] of [['INTO001R', 6, 10], ['SHOK002R', 10, 0]] as const) {
      for (const [mira, daño] of [[{ x: 0, y: -1 }, atras], [{ x: 0, y: 1 }, delante]] as const) {
        const x = preparar();
        await x.lanza(x.s, id);
        x.s.mira = mira;
        golpea(x, 10);
        expect(1000 - x.s.vida, `${id} ${mira.y}`).toBe(daño);
      }
    }
    const x = preparar([], 1.5);
    await x.lanza(x.s, 'HOSH001R');
    golpea(x, 10);
    expect(x.s.vida).toBe(990);
    golpea(x, 10, 'Taijutsu');
    expect(x.s.vida).toBe(984);
  });

  it('Utsugi se rehace cada turno; sin mantenerla, se va', async () => {
    const x = preparar();
    await x.lanza(x.s, 'RAKA002R');
    golpea(x, 30);
    x.turno();
    expect(queda(x.s)).toEqual([40]);
    x.s.mantenidas = [];
    x.turno();
    expect(queda(x.s)).toEqual([]);
  });

  it('Numa No Dansu y Gōruden Ozaru suben la Esquiva; Chiri No Yoroi desgasta a quien la golpea', async () => {
    const x = preparar([], 1.5);
    x.s.esquiva = { nivel: 2, potencial: 4 };
    await x.lanza(x.s, 'INSA301E');
    expect([x.s.esquiva.potencial, ...queda(x.s)]).toEqual([6, 2]);
    const o = preparar();
    await o.lanza(o.s, 'INMO303E', { variante: 'Gōruden Ozaru' });
    expect(queda(o.s)).toEqual([4]);
    expect(o.s.cuerpoActual.sigilo).toBe(24);
    expect(atributosEnCombate(o.s).FUE).toBe(34);
    const y = preparar([], 1.5);
    await y.lanza(y.s, 'RYOT301E');
    golpea(y, 10, 'Taijutsu');
    expect(y.r.vida).toBe(998);
  });
});

describe('Barreras, cúpulas y prisiones en el mapa', () => {
  const muroDe = (x: ReturnType<typeof preparar>, id: string) => x.c.mapa!.elementos.find((e) => e.jutsu?.id === id);
  const golpea = (x: ReturnType<typeof preparar>, daño: number, naturaleza = 'Ninjutsu', mas: Partial<TecnicaLanzada> = {}) => {
    x.golpe(x.r, naturaleza, { nivel: 5, efectos: [{ valor: daño, tipo: 'de Daño' }, { valor: 60, tipo: 'de Rango' }], ...mas });
    return x.da(x.r, 'Sala');
  };

  it('todas se levantan con su forma, sus medidas y su Resistencia, y paran', async () => {
    for (const [id, variante, tipo, medida, resistencia] of [
      ['ONIK202E', undefined, 'obstaculo', 1, 40], ['ARAS002R', 'Reizāmaku, barrera', 'obstaculo', 3, 40], ['ARAS002R', 'Reizāmaku, cubo', 'cupula', 1, 40],
      ['OTEN202E', 'Muro', 'obstaculo', 3, 40], ['SUZU201E', undefined, 'obstaculo', 3, 40], ['SPMO303E', 'Kongō Rōheki', 'cupula', 2, 80],
      ['HYOT203E', 'Nivel 2', 'cupula', 1.5, 20], ['HYOT203E', 'Nivel 5', 'cupula', 1.5, 80], ['TENR101E', 'Kadate', 'cupula', 1, 20],
      ['SPBA303E', 'Barrera', 'cupula', 50, 80], ['SPMU303E', undefined, 'cupula', 125, 80], ['HYUG101E', undefined, 'cupula', 2, 42], ['INOS103E', undefined, 'cupula', 3, 8],
    ] as const) {
      const x = preparar([], 5);
      await x.lanza(x.s, id, variante ? { variante } : {});
      const e = muroDe(x, id)!;
      const cual = `${id} ${variante ?? ''}`;
      expect([e?.tipo, e?.radio ?? Math.max(e?.ancho ?? 0, e?.largo ?? 0), e?.jutsu?.resistencia], cual).toEqual([tipo, medida, resistencia]);
      if (medida >= 50) continue; // el rival queda dentro
      x.c.pendientes = [];
      golpea(x, 5);
      expect(x.s.vida, cual).toBe(1000);
    }
  });

  it('Kerumi No Keimusho encierra a quien está en la nube, y nadie sale', async () => {
    const x = preparar([], 12);
    x.s.mantenidas.push({ id: 'IBUR002R', nombre: 'Kerumi No Jutsu', porTurno: 15 });
    await x.lanza(x.s, 'IBUR202E');
    const e = muroDe(x, 'IBUR202E')!;
    expect([e.radio, e.y, e.jutsu!.resistencia]).toEqual([10, 12, 40]);
    golpea(x, 30);
    expect([x.s.vida, e.jutsu!.resistencia]).toEqual([1000, 10]);
  });

  it('Kaiten se rehace tras cada golpe, devuelve lo que sobra y acaba con el turno', async () => {
    const x = preparar([], 1.5);
    await x.lanza(x.s, 'HYUG101E');
    golpea(x, 30, 'Taijutsu');
    expect([x.s.vida, x.r.vida, muroDe(x, 'HYUG101E')!.jutsu!.resistencia]).toEqual([1000, 988, 42]); // [CCKx1] y el Jūken, [MDESx1]
    golpea(x, 55);
    expect([x.s.vida, muroDe(x, 'HYUG101E')]).toEqual([987, undefined]);
    await x.lanza(x.s, 'HYUG101E');
    x.turno();
    expect(muroDe(x, 'HYUG101E')).toBeUndefined();
  });

  it('Kaiten dura un segundo más por cada punto de visión: con 3, llega al turno siguiente', async () => {
    const x = preparar([], 5);
    const puntos = (n: number) => (x.s.mantenidas = [{ id: 'HYUG101B', nombre: 'Byakugan', porTurno: 10, efectos: [{ valor: n, tipo: 'de Puntos de Visión' }] }]);
    puntos(2);
    await x.lanza(x.s, 'HYUG101E');
    x.turno();
    expect(muroDe(x, 'HYUG101E')).toBeUndefined();
    puntos(3);
    x.s.cooldowns = {};
    await x.lanza(x.s, 'HYUG101E');
    x.turno();
    expect(muroDe(x, 'HYUG101E')!.jutsu!.resistencia).toBe(42);
    x.turno();
    expect(muroDe(x, 'HYUG101E')).toBeUndefined();
  });

  it('Kadate quema a quien la toca y Otakebi lo aturde', async () => {
    const k = preparar([], 1.5);
    await k.lanza(k.s, 'TENR101E', { variante: 'Kadate' });
    golpea(k, 5, 'Taijutsu');
    expect(k.r.efectos.some((e) => e.nombre === 'Lesión')).toBe(true);
    const o = preparar([], 1.5);
    await o.lanza(o.s, 'SUZU201E');
    golpea(o, 5, 'Taijutsu');
    expect(o.r.efectos.some((e) => e.nombre === 'Aturdido')).toBe(true);
  });

  it('Kumo Tate para el primer golpe entero y suelta su niebla', async () => {
    const x = preparar();
    await x.lanza(x.s, 'HEIZ203E');
    expect(golpea(x, 300).resumen).toMatch(/lo para entero y estalla/);
    expect(x.s.vida).toBe(1000);
    expect(muroDe(x, 'HEIZ203E')).toBeUndefined();
    expect(x.c.nubes).toEqual([expect.objectContaining({ tipo: 'niebla_heizu', radio: 1 })]);
  });

  it('Ichigun Keibi se lleva a los rivales hasta los 50 m sin daño y desaparece', async () => {
    const x = preparar();
    await x.lanza(x.s, 'INOS103E');
    x.turno();
    expect(x.r.pos!.y).toBeCloseTo(50, 0);
    expect([x.r.vida, x.k.pos, muroDe(x, 'INOS103E')]).toEqual([1000, { x: 2, y: 0 }, undefined]);
  });

  it('Kyūkyoku No Shōheki se repara una vez por turno', async () => {
    const x = preparar();
    expect(motivoReparar(x.c, x.s, 'SPBA303E', 'Reparar')).toMatch(/no tiene en pie/);
    await x.lanza(x.s, 'SPBA303E', { variante: 'Barrera' });
    const e = muroDe(x, 'SPBA303E')!;
    e.jutsu!.resistencia = 10;
    await x.lanza(x.s, 'SPBA303E', { variante: 'Reparar' });
    expect(e.jutsu!.resistencia).toBe(80);
    expect(motivoReparar(x.c, x.s, 'SPBA303E', 'Reparar')).toMatch(/una vez por turno/);
    expect(x.s.cooldowns.SPBA303E).toBeUndefined();
  });

  it('dentro del Souran Hora no se oye, hasta que cae', async () => {
    const x = preparar();
    await x.lanza(x.s, 'SPMU303E');
    expect(x.r.efectos.some((e) => e.nombre === 'Sordera')).toBe(true);
    muroDe(x, 'SPMU303E')!.jutsu!.turnos = 1;
    x.turno();
    expect(x.r.efectos.some((e) => e.nombre === 'Sordera')).toBe(false);
  });

  it('Kakusei Seikaku levanta muros y cúpulas de su material', async () => {
    for (const [variante, tipo] of [['Muro', 'obstaculo'], ['Cúpula', 'cupula']] as const) {
      const x = preparar();
      x.s.mantenidas.push({ id: 'DOKA101B', nombre: 'Dōka', porTurno: 25, forma: 'Tetsu', efectos: [] });
      await x.lanza(x.s, 'DOKA301E', { variante });
      const e = muroDe(x, 'DOKA301E')!;
      expect([e.tipo, e.aspecto, e.jutsu!.resistencia]).toEqual([tipo, 'acero', 60]);
    }
  });

  it('Kashikoi Hebi para lo que puede de un golpe y se va; una vez por combate', async () => {
    const x = preparar();
    await x.lanza(x.s, 'INSE001R');
    golpea(x, 10);
    expect([x.s.vida, x.s.mantenidas]).toEqual([994, []]);
    expect(motivoPiton(x.s, 'INSE001R', [])).toMatch(/una vez/);
    expect(motivoPiton(x.s, 'INSE001R', ['Segundo grito'])).toBeNull();
  });

  it('Kouten: 2 turnos, ni armas de metal ni un Taijutsu por turno; el Fuuton la ignora', async () => {
    const x = preparar([], 1.5);
    await x.lanza(x.s, 'ARAS002R', { variante: 'Kouten' });
    golpea(x, 30, 'Taijutsu', { nivel: 2 });
    golpea(x, 30, 'Bukijutsu', { arma: 'empuñada' });
    expect(x.s.vida).toBe(1000);
    golpea(x, 30, 'Taijutsu', { nivel: 2 });
    expect([x.s.vida, x.s.armaduras![0]!.valor]).toEqual([1000, 10]);
    golpea(x, 7, 'Fuuton', { elemento: 'Fuuton' });
    expect(x.s.vida).toBe(993);
    x.turno();
    expect(x.s.armaduras).toHaveLength(1);
    x.turno();
    expect(x.s.armaduras).toBeUndefined();
  });
});

describe('Gases, ciénagas y nidos con sitio', () => {
  it('Dokugiri Kotaro: −1 de Velocidad por turno dentro; fuera, la recupera', async () => {
    const x = preparar([], 3);
    await x.lanza(x.s, 'KODO001R');
    const v = x.r.cuerpoActual.velocidad;
    x.c.gases![0]!.turnos = 3;
    x.turno();
    x.turno();
    expect(x.r.cuerpoActual.velocidad).toBe(v - 2);
    x.r.pos = { x: 0, y: 40 };
    x.turno();
    expect(x.r.cuerpoActual.velocidad).toBe(v);
  });

  it('Doku-Kyū Shotto: nubes de 5 m y 4 turnos, sin daño doble; un Fuuton se las lleva', async () => {
    const x = preparar([], 20);
    await x.lanza(x.s, 'SPSA302E');
    expect(x.c.gases).toEqual([expect.objectContaining({ x: 0, y: 20, radio: 5, turnos: 4, valor: 2 })]);
    expect(reduccionVision(x.r)).toBe(4);
    x.turno();
    expect(x.r.vida).toBe(998);
    fijarCentro(x.c, x.s, '0,18; 0,22');
    expect(x.c.gases).toHaveLength(2);
    x.turno();
    expect(x.r.vida).toBe(996);
    x.golpe(x.k, 'Fuuton', { elemento: 'Fuuton' });
    x.da(x.k, 'Ren');
    expect([x.c.gases, reduccionVision(x.r)]).toEqual([undefined, 0]);
  });

  it('Doku Kikan No Gisei: 35 m, 2 turnos, a todos menos a él', async () => {
    const x = preparar([], 30);
    await x.lanza(x.s, 'SPSA303E', { variante: 'Doku Kikan No Gisei' });
    x.turno();
    x.turno();
    x.turno();
    expect([x.s.vida, x.r.vida, x.k.vida]).toEqual([1000, 920, 920]);
  });

  it('Yuka No Kaensa frena mientras se está dentro, 3 turnos', async () => {
    const x = preparar();
    const { velocidad, sigilo } = x.r.cuerpoActual;
    await x.lanza(x.s, 'INSA102E');
    expect(x.c.gases![0]!.radio).toBe(10);
    expect([x.r.cuerpoActual.velocidad, x.r.cuerpoActual.sigilo]).toEqual([velocidad - 2, sigilo - 2]);
    for (let i = 0; i < 3; i++) x.turno();
    expect([x.r.cuerpoActual.velocidad, x.r.cuerpoActual.sigilo]).toEqual([velocidad, sigilo]);
  });

  it('Okufukai Nesuto: Velocidad, Velocidad, Inmovilización y Parálisis; al dejarlo, libre', async () => {
    const x = preparar();
    await x.lanza(x.s, 'KIDO303E', { variante: 'Okufukai Nesuto' });
    const v = x.r.cuerpoActual.velocidad;
    x.turno();
    expect(x.r.cuerpoActual.velocidad).toBe(v - 6);
    x.turno();
    expect(x.r.cuerpoActual.velocidad).toBe(v - 12);
    x.turno();
    expect(x.r.efectos.some((e) => e.nombre === 'Inmovilización')).toBe(true);
    x.turno();
    expect(x.r.cuerpoActual.velocidad).toBe(0);
    x.s.mantenidas = [];
    x.turno();
    expect([x.r.cuerpoActual.velocidad, x.r.efectos]).toEqual([v, []]);
  });

  it('Shikan Bakudan deja la niebla donde da y Kiri Idō la mueve', async () => {
    const x = preparar();
    await x.lanza(x.s, 'HEIZ002R');
    expect(x.c.nubes ?? []).toEqual([]);
    x.da(x.s, 'Ren');
    expect(x.c.nubes![0]).toMatchObject({ centro: { x: 0, y: 5 }, radio: 1 });
    expect(reduccionVision(x.r)).toBe(10);
    await x.lanza(x.s, 'HEIZ202E');
    const f = fijarCentro(x.c, x.s, '0,20');
    expect('motivo' in f ? f.motivo : x.c.nubes![0]!.centro).toMatchObject({ x: 0, y: 9 });
    expect(reduccionVision(x.r)).toBe(0);
  });
});

describe('Reaparecer en otro sitio', () => {
  const muro: ElementoMapa = { nombre: 'Muro', tipo: 'obstaculo', x: 0, y: -5, ancho: 60, largo: 1, altura: 5 };
  it.each([['IBUR102E', 20], ['RYOT203E', 20], ['ORIG203E', 20], ['JINS102E', 10], ['MAKI301E', 20]])('%s: hasta %i m, a través de un muro y sin gastar movimiento', async (id, metros) => {
    const x = preparar([muro], 5);
    const t = await x.lanza(x.s, id);
    expect(fijarCentro(x.c, x.s, `0,${-metros - 1}`)).toMatchObject({ motivo: expect.stringContaining(`a ${metros} m como mucho`) });
    expect(fijarCentro(x.c, x.s, `0,${-metros + 1}`)).toMatchObject({ resumen: expect.stringContaining('reaparece') });
    expect(x.s.pos).toMatchObject({ x: 0, y: -metros + 1 });
    expect(x.s.segundosMovidos ?? 0).toBe(0);
    expect(fijarCentro(x.c, x.s, '0,0')).toMatchObject({ motivo: expect.stringContaining('ya ha reaparecido') });
    expect(x.k.pos).toMatchObject(id === 'MAKI301E' ? { x: 2, y: -metros + 1 } : { x: 2, y: 0 });
    expect(t.saltado).toBe(true);
  });

  it('Nunogakure no deja aparecer a menos de 10 m de un enemigo', async () => {
    const x = preparar([], 5);
    await x.lanza(x.s, 'MAKI301E');
    expect(fijarCentro(x.c, x.s, '0,14')).toMatchObject({ motivo: expect.stringContaining('a menos de 10 m') });
  });

  it('Hiru To Yoru cambia la hora solo en su zona y mientras se mantiene', async () => {
    const x = preparar([], 25);
    cambiarEscena(x.c, { momento: 'dia' });
    await x.lanza(x.s, 'SHOK003R');
    expect([momentoDe(x.c, x.s), momentoDe(x.c, x.r)]).toEqual(['noche', 'dia']);
    expect([reduccionVision(x.k), reduccionVision(x.r)]).toEqual([5, 0]);
    expect(panelCombate(x.c).mapa!.areas).toContainEqual(expect.objectContaining({ nombre: 'Hiru To Yoru', radio: 20 }));
    cambiarEscena(x.c, { momento: 'noche' });
    expect([momentoDe(x.c, x.s), reduccionVision(x.s), reduccionVision(x.r)]).toEqual(['dia', 0, 5]);
    x.s.mantenidas = [];
    x.turno();
    expect([momentoDe(x.c, x.s), reduccionVision(x.s)]).toEqual(['noche', 5]);
  });
});

describe('Seres que no estaban en el combate', () => {
  const ordena = (x: ReturnType<typeof preparar>, nombre: string, orden: string) => {
    const r = ordenarASer(x.c, nombre, orden);
    if ('motivo' in r) throw new Error(r.motivo);
    const ser = x.c.participantes.find((p) => p.nombre === nombre)!;
    ser.pos = { x: 0, y: x.r.pos!.y - 1 };
    anotarDeclaracion(x.c, ser);
    return x.da(ser, 'Ren');
  };
  const de = (x: ReturnType<typeof preparar>) => x.c.participantes.filter((p) => p.invocador === 'Sala');

  it('Kusari Hebi: [CCKx2] de Vida, más lenta, y aplastar inmoviliza', async () => {
    const x = preparar();
    await x.lanza(x.s, 'KUSA203E');
    const [h] = de(x) as [Participante];
    expect([h.vida, h.cuerpoActual.velocidad]).toEqual([80, 18]);
    expect(ordena(x, h.nombre, 'aplastar').daño).toBe(40);
    x.turno();
    expect(x.r.segundosPerdidos).toBe(3);
    x.s.mantenidas = x.s.mantenidas.filter((m) => m.id !== 'KUSA203E');
    x.turno();
    expect(de(x)).toHaveLength(0);
  });

  it('Senshi No Neko: atributos −10 y [MCCKx2] de Resistencia', async () => {
    const x = preparar();
    await x.lanza(x.s, 'INGT001R');
    const [g] = de(x) as [Participante];
    expect([g.vida, g.atributos.FUE, ordena(x, g.nombre, 'katana').daño]).toEqual([4, 20, 30]);
  });

  it('Chiouken: dos medianos con la mitad de su Vida, o uno grande', async () => {
    const x = preparar();
    await x.lanza(x.s, 'INMU001R', { variante: 'Dos medianos' });
    expect(de(x).map((p) => p.vida)).toEqual([200, 200]);
    expect(ordena(x, 'Quiróptero', 'mordisco').daño).toBe(4);
    const y = preparar();
    await y.lanza(y.s, 'INMU001R', { variante: 'Quiróptero Mayor' });
    expect(de(y).map((p) => p.vida)).toEqual([700]);
  });

  it('Ōkami No Mure: seis lobos, 4 turnos o un golpe', async () => {
    const x = preparar();
    await x.lanza(x.s, 'INLO102E');
    expect(de(x)).toHaveLength(6);
    expect([de(x)[0]!.cuerpoActual.velocidad, de(x)[0]!.atributos.DES]).toEqual([16, 26]);
    expect(ordena(x, 'Lobo 1', 'golpe').daño).toBe(10);
    de(x)[1]!.pos = { x: 0, y: 4 };
    x.golpe(x.r);
    x.da(x.r, 'Lobo 2');
    x.turno();
    expect(de(x)).toHaveLength(5);
    for (let i = 0; i < 3; i++) x.turno();
    expect(de(x)).toHaveLength(0);
  });
});

describe('Ninken', () => {
  const con = (especialidades: string[] = [], nombres = ['Kuro'], yRen = 5) => {
    const x = preparar([], yRen);
    x.s.especialidades = especialidades;
    const [kuro, otro] = sacarNinken(x.c, x.s, nombres) as [Participante, Participante];
    return { ...x, kuro, otro };
  };

  it('Entra junto a su dueño con su ficha: 50 % de la Vida, 80 % del Chakra, −5 y −3, y más Velocidad que él', () => {
    const { kuro, s } = con();
    expect([kuro.vida, kuro.chakra, kuro.atributos.FUE, kuro.cuerpoActual.velocidad, kuro.invocador]).toEqual([500, 800, 25, 22, 'Sala']);
    expect(Math.hypot(kuro.pos!.x - s.pos!.x, kuro.pos!.y - s.pos!.y)).toBeLessThanOrEqual(2);
    expect([maximoDeNinken(atributos), maximoDeNinken(atributos, ['INUZ202E'])]).toEqual([1, 2]);
  });

  it('Un golpe lo desestabiliza un turno entero, y al caer sigue en el combate', () => {
    const { c, r, kuro, golpe, da, turno } = con();
    expect(motivoTecnicaDeNinken(kuro, 'TAIJ001R')).toBeNull();
    golpe(r, 'Ninjutsu');
    da(r, 'Kuro');
    expect(motivoTecnicaDeNinken(kuro, 'TAIJ001R')).toMatch(/desestabilizado/);
    expect(motivoTecnicaDeNinken(kuro, 'INUZ201E')).toBeNull();
    turno();
    expect(motivoTecnicaDeNinken(kuro, 'TAIJ001R')).toMatch(/desestabilizado/);
    turno();
    expect(motivoTecnicaDeNinken(kuro, 'TAIJ001R')).toBeNull();
    golpe(r, 'Ninjutsu', { efectos: [{ valor: 500, tipo: 'de Daño' }, { valor: 60, tipo: 'de Rango' }] });
    da(r, 'Kuro');
    turno();
    expect(kuro.vida).toBe(0);
    expect(c.participantes).toContain(kuro);
  });

  it('Solo usa lo suyo: ni ninjutsu ni las técnicas que hace el Inuzuka con él', () => {
    const { kuro } = con();
    expect(motivoTecnicaDeNinken(kuro, 'KATO001R')).toMatch(/solo usa/);
    expect(motivoTecnicaDeNinken(kuro, 'BUKI001R')).toMatch(/INUZ102E/);
    expect(motivoTecnicaDeNinken(kuro, 'INUZ102E')).toMatch(/la hace Sala/);
    expect(motivoTecnicaDeNinken(kuro, 'INUZ003R')).toMatch(/Enshō/);
    expect(motivoTecnicaDeNinken(con(['INUZ301E']).kuro, 'INUZ003R')).toBeNull();
  });

  it('Según su tamaño hace más cosas, que se suman; sin especialidades de academia ni entablar', () => {
    expect([1, 47, 48, 71, 72, 100].map(tamanoDeNinken)).toEqual(['pequeño', 'pequeño', 'mediano', 'mediano', 'grande', 'grande']);
    const { c, r, kuro } = con(['TAIJ103E', 'INUZ102E']);
    expect([kuro.invocacion!.ninken!.tamano, kuro.especialidades]).toEqual(['pequeño', ['INUZ102E']]);
    const puede = () => ['TAIJ001R', 'DEFE001R', 'TAIJ002R', 'DEFE003R', 'TAIJ003R', 'DEFE002R'].filter((id) => !motivoTecnicaDeNinken(kuro, id)).length;
    expect(puede()).toBe(2);
    expect(motivoTecnicaDeNinken(kuro, 'TAIJ002R')).toMatch(/tiene que ser mediano/);
    for (const [tamano, n] of [['mediano', 4], ['grande', 6]] as const) {
      kuro.invocacion!.ninken!.tamano = tamano;
      expect(puede()).toBe(n);
    }
    expect(motivoTecnicaDeNinken(kuro, 'TAIJ103E')).toMatch(/sin especialidades/);
    expect(entablarTaijutsu(c, kuro.nombre, r.nombre)).toEqual({ motivo: expect.stringMatching(/no entabla/) });
  });

  it('Al morder hace sangrar con el modificador de Destreza de su dueño, y las mejoras del Shikyaku se suman', async () => {
    const { s, r, kuro, lanza, da } = con([], ['Kuro'], 1);
    kuro.pos = { x: 1, y: 1 };
    // La de Sala da modificador 2; la del Ninken, 1.
    kuro.atributos = { ...kuro.atributos, DES: 24 };
    s.mantenidas.push({ id: 'INUZ001R', nombre: 'Shikyaku', porTurno: 10, efectos: [{ valor: 2, tipo: 'de Sangrado en ataques cuerpo a cuerpo' }] });
    await lanza(kuro, 'TAIJ001R');
    da(kuro, 'Ren');
    expect(r.efectos.filter((e) => /^Sangrado/.test(e.nombre)).map((e) => e.valor)).toEqual([4]);
    expect((await lanza(s, 'TAIJ001R')).efectos.filter((e) => e.tipo === 'de Sangrado').map((e) => e.valor)).toEqual([2, 2]);
  });

  it('Shikyaku: a cuatro patas gana Velocidad y Sangrado, y solo usa lo del clan, Taijutsu, defensa y Bukijutsu', async () => {
    const { c, s, r, lanza, da } = con([], ['Kuro'], 1);
    expect(motivoCooldown(s, 'KATO001R')).toBeNull();
    const antes = s.cuerpoActual.velocidad;
    await lanza(s, 'INUZ001R');
    expect([s.cuerpoActual.velocidad - antes, c.pendientes ?? []]).toEqual([2, []]);
    for (const id of ['KATO001R', 'KONFUU', 'YANG001R']) expect(motivoCooldown(s, id), id).toMatch(/cuatro patas/);
    for (const id of ['INUZ002R', 'TAIJ001R', 'DEFE001R', 'BUKI001R', 'TAIJ103E']) expect(motivoCooldown(s, id), id).toBeNull();
    await lanza(s, 'TAIJ001R');
    da(s, 'Ren');
    expect(r.efectos.filter((e) => /^Sangrado/.test(e.nombre)).map((e) => e.valor)).toEqual([2]);
    expect(entablarTaijutsu(c, 'Sala', 'Ren')).toEqual({ motivo: expect.stringMatching(/cuatro patas.*no entabla/) });
    desactivarTecnica(s, 'INUZ001R');
    expect([s.cuerpoActual.velocidad, motivoCooldown(s, 'KATO001R')]).toEqual([antes, null]);
  });

  it('Tsūga: Velocidad más Sangrado; en el Gatsūga se suma el del Ninken y gasta su acción', async () => {
    const x = con();
    const t = await x.lanza(x.s, 'INUZ003R', { variante: 'Tsūga' });
    expect([t.coste, t.dañoBase]).toEqual([25, 24]);
    const y = con();
    const g = await y.lanza(y.s, 'INUZ003R', { variante: 'Gatsūga' });
    expect([g.coste, g.dañoBase]).toEqual([50, 48]); // con los 4 de Velocidad de la técnica y los 2 de Sangrado de los colmillos del Ninken
    expect(motivoNinken(y.c, y.s, 'INUZ003R', 'Gatsūga')).toMatch(/Tsūga/);
    y.turno();
    expect(motivoNinken(y.c, y.s, 'INUZ003R', 'Gatsūga')).toBeNull();
  });

  it('Se transforma en copia de su dueño, y se funden y se separan', async () => {
    const x = con(['INUZ102E']);
    x.kuro.pos = { x: 10, y: 0 };
    expect(motivoNinken(x.c, x.s, 'INUZ102E')).toMatch(/tocar/);
    x.kuro.pos = { x: 1, y: 0 };
    await x.lanza(x.s, 'INUZ102E');
    expect(x.kuro.invocacion!.ninken!.copia).toBe(true);
    const y = con(['INUZ103E']);
    expect(motivoNinken(y.c, y.s, 'INUZ103E', 'Santoro')).toMatch(/transformar/);
    await y.lanza(y.s, 'INUZ102E');
    expect(motivoNinken(y.c, y.s, 'INUZ103E', 'Santoro')).toMatch(/tres/);
    await y.lanza(y.s, 'INUZ103E', { variante: 'Sotoro' });
    expect([y.kuro.invocacion!.ninken!.fundido, y.kuro.pos]).toEqual([true, undefined]);
    y.s.mantenidas = [];
    y.turno();
    expect([y.kuro.invocacion!.ninken!.fundido, !!y.kuro.pos]).toEqual([undefined, true]);
  });

  it('Transformado despista como un clon hasta que lo delatan, y al caer recupera su forma', async () => {
    const { c, s, r, kuro, lanza, turno } = con(['INUZ102E']);
    expect(sinDelatar(c, r, s).solidos).toEqual([]);
    await lanza(s, 'INUZ102E');
    expect(sinDelatar(c, r, s).solidos).toEqual([kuro]);
    r.despiste = { Sala: { turno: 0, clones: ['Kuro'], ilusiones: 0, nota: '' } };
    expect(sinDelatar(c, r, s).solidos).toEqual([]);
    delete r.despiste;
    r.mantenidas.push({ id: 'UCHI101B', nombre: 'Sharingan', porTurno: 0 });
    expect(sinDelatar(c, r, s).solidos).toEqual([]);
    r.mantenidas = [];
    kuro.vida = 0;
    expect(sinDelatar(c, r, s).solidos).toEqual([]);
    turno();
    expect(kuro.invocacion!.ninken!.copia).toBeUndefined();
  });

  it('El de un rival: el PJ ve a dos iguales y, al delatarlo, a su Ninken', async () => {
    const { c, s, r, lanza } = preparar();
    r.especialidades = ['INUZ102E'];
    const [aka] = sacarNinken(c, r, ['Aka']) as [Participante];
    await lanza(r, 'INUZ102E');
    s.despiste = { Ren: { turno: c.turno, clones: [], ilusiones: 0, nota: '' } };
    expect(panelCombate(c).mapa!.posiciones.map((p) => p.nombre).sort()).toEqual(['Kiba', 'Ren', 'Ren', 'Sala']);
    expect(panelCombate(c).luchadores.find((l) => l.nombre === 'Ren')!.iguales).toBe(2);
    s.despiste.Ren!.clones = [aka.nombre];
    expect(panelCombate(c).mapa!.posiciones.map((p) => p.nombre).sort()).toEqual(['Aka', 'Kiba', 'Ren', 'Sala']);
  });

  it('Su bando no cae hasta que caen los dos', () => {
    const { c, s, k, kuro } = con();
    s.vida = 0;
    k.vida = 0;
    expect(motivoFin(c)).toBeNull();
    kuro.vida = 0;
    expect(motivoFin(c)).not.toBeNull();
  });
});

describe('Būdo Ūsureddo une dos corazones', () => {
  it('Lo que pierde uno lo pierde el otro, hasta que se separan más de 20 m', async () => {
    const { c, s, r, lanza, golpe, da, turno } = preparar();
    await lanza(s, 'FUUM303E');
    expect(da(s, 'Ren').resumen).toMatch(/unen el corazón/);
    golpe(s, 'Ninjutsu');
    const suyo = da(s, 'Ren').daño;
    expect(suyo).toBeGreaterThan(0);
    expect([r.vida, s.vida]).toEqual([1000 - suyo, 1000 - suyo]);
    golpe(r, 'Ninjutsu');
    const mio = da(r).daño;
    expect([r.vida, s.vida]).toEqual([1000 - suyo - mio, 1000 - suyo - mio]);
    r.pos = { x: 0, y: 30 };
    expect(turno()).toMatch(/se rompe: están a más de 20 m/);
    golpe(r, 'Ninjutsu');
    da(r);
    expect(r.vida).toBeGreaterThan(s.vida);
    expect(c.participantes.some((p) => p.dolorDeNexo)).toBe(false);
  });

  it('Si lo esquiva, no hay nexo', async () => {
    const { r, s, lanza, da } = preparar();
    await lanza(s, 'FUUM303E');
    r.esquiva = { nivel: 5, potencial: 20 };
    da(s, 'Ren', 'esquiva');
    expect(r.efectos).toEqual([]);
  });
});
