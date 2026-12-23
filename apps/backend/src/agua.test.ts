import { fileURLToPath } from 'node:url';
import {
  anotarDeclaracion,
  caerBajoControl,
  desactivarMantenida,
  estaInundado,
  empezarCombate,
  estaInconsciente,
  finDeTurno,
  liberar,
  motivoAgua,
  motivoGigante,
  motivoNoAtaca,
  motivoSuiro,
  mover,
  noLlega,
  panelCombate,
  porElAgua,
  prepararEscenario,
  registrarTecnica,
  resistir,
  resolverAtaque,
  tamanoDelAgua,
  trasDesactivar,
  usoDeTecnica,
  type Participante,
  type TecnicaLanzada,
} from '@shinobi/motor';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { lanzada } from './herramientas/sesion.js';
import { tecnicaParaUso } from './uso-tecnica.js';

// Suiatsu No Ori y Suirō, tal como están en los documentos (Ivan, 23-12-2026).
const azar = vi.spyOn(Math, 'random');
beforeEach(() => void azar.mockReturnValue(0)); // sin críticos
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
// CCK 60: MCCK 3, CCK/2 30.
const atr = { FUE: 20, DES: 40, CCK: 60, INT: 60 };
const cuerpo = { salud: 6, velocidad: 20, tenketsu: 20, sigilo: 20 };

function preparar(agua = true) {
  const c = empezarCombate({ nombre: 'Kisa', atributos: atr, cuerpo }, [{ nombre: 'Ren', atributos: atr, cuerpo }, { nombre: 'Kiba', atributos: { ...atr, FUE: 200 }, cuerpo }]);
  for (const p of c.participantes) {
    p.vida = p.vidaMax = 2000;
    p.chakra = p.chakraMax = 5000;
  }
  prepararEscenario(c, { posiciones: [{ nombre: 'Kisa', x: 0, y: 0 }, { nombre: 'Ren', x: 0, y: 1.5 }, { nombre: 'Kiba', x: 0, y: 40 }], elementos: agua ? [{ nombre: 'Lago', tipo: 'agua', x: 0, y: 0, radio: 8 }] : [] });
  const [k, r, b] = c.participantes as [Participante, Participante, Participante];
  const lanza = async (p: Participante, id: string, mejoras: string[] = []) => {
    const t = await tecnicaParaUso(rutaDocs, id, true);
    if ('motivo' in t) throw new Error(t.motivo);
    const uso = usoDeTecnica(t, mejoras.map((n) => t.mejorasRama.find((x) => x.nombre.startsWith(n))!), 'activar', atr);
    if ('motivo' in uso) throw new Error(uso.motivo);
    const l = lanzada(t, uso, atr);
    return { l, notas: registrarTecnica(p, l, { combate: c, porTurno: t.datos.coste.porTurno }) };
  };
  const encerrar = async (mejoras: string[] = []) => {
    const { l } = await lanza(k, 'SUIT301E', mejoras);
    return caerBajoControl(k, r, l, 'control_fisico');
  };
  return { c, k, r, b, lanza, encerrar };
}
const burbujas = (c: ReturnType<typeof preparar>['c']) => panelCombate(c).mapa!.areas.filter((a) => a.burbuja);
const infeccion = (p: Participante) => p.efectos.find((e) => e.nombre === 'Infección')?.valor;

describe('Suiatsu No Ori (HOSH302E)', () => {
  it('rodea a quien la lanza, va con él y lo de dentro cuenta como sumergido', async () => {
    const { c, k, r, lanza } = preparar(false);
    const { notas } = await lanza(k, 'HOSH302E');
    expect(notas.join(' ')).toMatch(/15 m de radio.*sumergido: Kisa, Ren$/);
    expect(burbujas(c)).toEqual([expect.objectContaining({ x: 0, y: 0, radio: 15, aspecto: 'agua', rival: false })]);
    expect(panelCombate(c).mapa!.posiciones.map((p) => !!p.sumergido)).toEqual([true, true, false]);
    // No es un obstáculo: no está entre los elementos.
    expect(panelCombate(c).mapa!.elementos).toEqual([]);
    mover(c, 'Kisa', { punto: { x: 0, y: -20 }, segundos: 3 });
    expect(burbujas(c)[0]).toMatchObject({ x: 0, y: -20 });
    expect(panelCombate(c).mapa!.posiciones.find((p) => p.nombre === r.nombre)!.sumergido).toBeUndefined();
  });

  it('su Rango crece con las mejoras y se va al dejarla', async () => {
    const { c, k, lanza } = preparar(false);
    await lanza(k, 'HOSH302E', ['[MCCKx2] Rango']);
    expect(burbujas(c)[0]!.radio).toBe(21);
    desactivarMantenida(k, 'HOSH302E');
    trasDesactivar(c);
    expect(burbujas(c)).toEqual([]);
  });

  it('es agua: un Raiton que la toca alcanza a quien esté dentro', async () => {
    const { c, k, r, b, lanza } = preparar(false);
    await lanza(k, 'HOSH302E');
    r.pos = { x: 5, y: 1.5 };
    const rayo: TecnicaLanzada = { id: 'RAIT001R', nombre: 'Rayo', naturaleza: 'Raiton', nivel: 1, efectos: [{ valor: 10, tipo: 'de Daño' }, { valor: 60, tipo: 'de Rango' }] };
    registrarTecnica(b, rayo, { combate: c });
    anotarDeclaracion(c, b);
    const x = c.pendientes!.at(-1)!;
    x.tocaAgua = [{ x: 0, y: 0 }];
    x.resueltoContra = ['Kisa'];
    expect(porElAgua(c, x)).toEqual([r]);
  });
});

describe('Suirō (SUIT301E)', () => {
  it('solo sobre una fuente de agua y a mano', async () => {
    const seco = preparar(false);
    expect(motivoSuiro(seco.c, seco.k, 'SUIT301E')).toMatch(/fuente de agua/);
    const { c, k, r, b, lanza } = preparar();
    expect(motivoSuiro(c, k, 'SUIT301E')).toBeNull();
    const { l } = await lanza(k, 'SUIT301E');
    anotarDeclaracion(c, k);
    expect(c.pendientes).toHaveLength(1);
    expect(noLlega(c, k, b, l, { distancia: 40 })).toMatch(/solo llega a 2 metros/);
    expect(noLlega(c, k, r, l, { distancia: 1.5 })).toBeNull();
    expect(resolverAtaque(c, 'Kisa', 'Ren', 'ninguna')).toMatchObject({ motivo: expect.stringMatching(/resistir_control \(tipo control_fisico\)/) });
  });

  it('encierra, quita Velocidad, se dibuja y ahoga 1 por turno hasta la inconsciencia', async () => {
    const { c, r, encerrar } = preparar();
    expect(await encerrar()).toMatch(/pierde 3 de Velocidad.*Inteligencia de Kisa.*30 de Resistencia/);
    expect(r.cuerpoActual.velocidad).toBe(17);
    expect(burbujas(c)).toEqual([expect.objectContaining({ x: 0, y: 1.5, aspecto: 'agua' })]);
    expect(panelCombate(c).mapa!.posiciones[1]!.estados).toEqual(expect.arrayContaining(['inmovil', 'asfixia']));
    expect(mover(c, 'Ren', { punto: { x: 0, y: 5 }, segundos: 1 })).toHaveProperty('motivo');
    for (const n of [1, 2, 3, 4, 5]) {
      finDeTurno(c);
      expect(infeccion(r)).toBe(n);
      expect(estaInconsciente(r)).toBe(false);
    }
    expect(finDeTurno(c).join(' ')).toMatch(/pierde la conciencia/);
    expect(estaInconsciente(r)).toBe(true);
  });

  it('se libera con Fuerza contra Inteligencia, +10 por turno, y medio ahogado pasa un turno sin atacar', async () => {
    const { c, k, r, encerrar } = preparar();
    await encerrar();
    expect(resistir(k, r, 'control_fisico', true)).toMatchObject({ atacante: 60, defensor: 20, gana: 'atacante' });
    r.atrapado = 5;
    expect(resistir(k, r, 'control_fisico', true).gana).toBe('defensor');
    for (let i = 0; i < 4; i++) finDeTurno(c);
    liberar(r);
    expect(r.cuerpoActual.velocidad).toBe(20);
    expect(burbujas(c)).toEqual([]);
    expect(motivoNoAtaca(r, true)).toMatch(/recupera el aliento/);
    finDeTurno(c);
    expect(motivoNoAtaca(r, true)).toMatch(/recupera el aliento/);
    expect(motivoNoAtaca(r, false)).toBeNull();
    finDeTurno(c);
    expect(motivoNoAtaca(r, true)).toBeNull();
  });

  it('se rompe desde fuera, si se deja de mantener o si quien la sostiene cae', async () => {
    const a = preparar();
    await a.encerrar();
    a.b.pos = { x: 0, y: 3 };
    registrarTecnica(a.b, { id: 'TAIJ001R', nombre: 'Golpe', naturaleza: 'Taijutsu', nivel: 0, efectos: [{ valor: 30, tipo: 'de Daño' }] }, { combate: a.c });
    expect(resolverAtaque(a.c, 'Kiba', 'presa de Kisa', 'ninguna')).toMatchObject({ resumen: expect.stringMatching(/queda libre/) });
    expect(burbujas(a.c)).toEqual([]);

    const d = preparar();
    await d.encerrar();
    desactivarMantenida(d.k, 'SUIT301E');
    expect(trasDesactivar(d.c).join(' ')).toMatch(/Ren queda libre/);

    const e = preparar();
    await e.encerrar();
    e.k.vida = 0;
    finDeTurno(e.c);
    expect(burbujas(e.c)).toEqual([]);
    expect(infeccion(e.r)).toBeUndefined();
  });

  it('sus mejoras de Resistencia aguantan más', async () => {
    const { encerrar } = preparar();
    expect(await encerrar(['[MCCKx1] Resistencia'])).toMatch(/33 de Resistencia/);
  });

  it('si no atrapa a nadie, se deshace al cerrar el turno', async () => {
    const { c, k, lanza } = preparar();
    await lanza(k, 'SUIT301E');
    const antes = k.chakra;
    finDeTurno(c);
    expect(k.mantenidas).toEqual([]);
    expect(k.chakra).toBe(antes);
  });
});

describe('Agua por tamaño (Ivan, 23-12-2026)', () => {
  const agua = (c: ReturnType<typeof preparar>['c']) => c.mapa!.elementos.filter((e) => e.tipo === 'agua');

  it('Bakusui Shōha deja [MCCKx1] m, se suman y con 10 permite la esfera', async () => {
    const { c, k, lanza } = preparar(false);
    expect(motivoAgua(c, k, 'HOSH302E')).toMatch(/10 m de radio.*no está en el agua/);
    await lanza(k, 'HOSH003R');
    expect(tamanoDelAgua(c, k.pos)).toBe(3);
    expect(motivoAgua(c, k, 'HOSH302E')).toMatch(/la suya mide 3\./);
    await lanza(k, 'HOSH301E'); // Gekiryū Suiiki: el doble
    expect([tamanoDelAgua(c, k.pos), estaInundado(c, k.pos)]).toEqual([9, false]);
    const { notas } = await lanza(k, 'HOSH003R');
    expect(notas.join(' ')).toMatch(/Agua de Kisa: 12 m de radio.*inundado/);
    expect(agua(c)).toHaveLength(1);
    expect(motivoAgua(c, k, 'HOSH302E')).toBeNull();
  });

  it('un lago del escenario vale por su tamaño y el agua que lo toca suma', async () => {
    const { c, k, lanza } = preparar(); // 8 m
    expect(motivoAgua(c, k, 'HOSH302E')).toMatch(/mide 8\./);
    await lanza(k, 'HOSH003R');
    expect(tamanoDelAgua(c, k.pos)).toBe(11);
    expect(motivoAgua(c, k, 'HOSH302E')).toBeNull();
    k.pos = { x: 60, y: 60 };
    expect(motivoAgua(c, k, 'HOSH302E')).toMatch(/no está en el agua/);
  });

  it('el Suiryūdan pide agua natural o 5 m; el Tate Eboshi, 5 m', async () => {
    const { c, k, lanza } = preparar(false);
    const eboshi = () => motivoGigante(c, k, { id: 'HOZU201E', nombre: 'Tate Eboshi', naturaleza: 'Suiton' });
    expect(motivoAgua(c, k, 'TERU002R')).toMatch(/no la hay/);
    await lanza(k, 'HOSH003R');
    expect(motivoAgua(c, k, 'TERU002R')).toMatch(/la mayor mide 3/);
    expect(eboshi()).toMatch(/un agua de 5 m/);
    await lanza(k, 'HOSH003R');
    expect(motivoAgua(c, k, 'TERU002R')).toBeNull();
    expect(eboshi()).toBeNull();
    c.mapa!.elementos = [{ nombre: 'Arroyo', tipo: 'agua', x: 0, y: 10, ancho: 6, largo: 2 }];
    expect(motivoAgua(c, k, 'TERU002R')).toBeNull();
    k.pos = { x: 0, y: -20 };
    expect(motivoAgua(c, k, 'TERU002R')).toMatch(/no la hay/);
  });

  it('Suigen Kyōka deja 1 m con cada Suiton: al lanzarlo o al dejar de mantenerlo', async () => {
    const { c, k, lanza } = preparar(false);
    k.especialidades = ['SUIT201E'];
    registrarTecnica(k, { id: 'KIRSUI', nombre: 'Suiton: Mizukagami', naturaleza: 'Suiton', nivel: 3, efectos: [] }, { combate: c });
    expect(tamanoDelAgua(c, k.pos)).toBe(1);
    await lanza(k, 'SUIT003R');
    expect(tamanoDelAgua(c, k.pos)).toBe(1);
    desactivarMantenida(k, 'SUIT003R');
    finDeTurno(c);
    expect(tamanoDelAgua(c, k.pos)).toBe(2);
    await lanza(k, 'SUIT002R'); // necesita agua: no deja otra
    expect(tamanoDelAgua(c, k.pos)).toBe(2);
  });

  it('en un charco no se sumerge nadie, salvo con Suichū Kakure', async () => {
    const { c, k, lanza } = preparar(false);
    await lanza(k, 'HOSH003R');
    const baja = () => mover(c, 'Kisa', { punto: { x: 0, y: 0.5 }, segundos: 1, sumergirse: true });
    expect(baja()).toMatchObject({ motivo: expect.stringMatching(/poco profunda.*3 m/) });
    k.especialidades = ['SUIT103E'];
    expect(baja()).not.toHaveProperty('motivo');
  });

  it('con Suiatsu No Ori y sin agua en el terreno, el Suirō crea la suya', async () => {
    const { c, k, lanza } = preparar(false);
    expect(motivoAgua(c, k, 'SUIT301E')).toMatch(/fuente de agua/);
    k.especialidades = ['HOSH302E'];
    expect(motivoAgua(c, k, 'SUIT301E')).toBeNull();
    await lanza(k, 'SUIT301E');
    expect(tamanoDelAgua(c, k.pos)).toBe(1);
  });
});
