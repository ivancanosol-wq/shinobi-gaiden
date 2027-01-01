import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { empezarCombate, prepararEscenario, registrarTecnica } from '@shinobi/motor';
import { describe, expect, it } from 'vitest';

import { lanzarDelPlan, loQueLleva, opcionesDeTurno, tecnicaConMejoras } from './tecnicas-combate.js';

const rutaDocs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../docs');
const atributos = { FUE: 14, DES: 14, INT: 14, CCK: 14 };
const cuerpo = { velocidad: 10, sigilo: 10, salud: 10, tenketsu: 10 };
const ficha = {
  exp: 2250,
  atributos,
  datos: {
    arboles: [
      ...['Taijutsu', 'Defensivo', 'Bukijutsu', 'Resistencia'].map((arbol) => ({ arbol, documento: 'tecnicas-academia', ramas: [] })),
      { arbol: 'Katon', documento: 'elemento-katon', ramas: [{ rama: 1, nivel: 1, mejoras: [] }] },
    ],
    inventario: ['Kunai'],
  },
};
const combate = () => {
  const c = empezarCombate({ nombre: 'Kenta', atributos, cuerpo }, [{ nombre: 'Ren', atributos, cuerpo }]);
  prepararEscenario(c, { posiciones: [{ nombre: 'Kenta', x: 0, y: 0 }, { nombre: 'Ren', x: 0, y: 5 }], elementos: [] });
  return c;
};

describe('técnicas de las ventanas del turno (Ivan, 22-12-2026)', () => {
  it('solo las suyas; se apunta si llega a distancia o usa herramientas', async () => {
    const o = await opcionesDeTurno(ficha, combate(), rutaDocs);
    const de = (id: string) => o.tecnicas.find((t) => t.id === id);
    expect(de('TAIJ001R')).toMatchObject({ apunta: false, chakra: 5 });
    expect(de('BUKI002R')).toMatchObject({ apunta: true, herramientas: true, recta: true });
    expect(de('KATO001R')).toMatchObject({ apunta: true, arbol: expect.stringMatching(/katon/i) });
    expect(de('KATO002R')).toBeUndefined();
    for (const id of ['DEFE001R', 'DEFE002R', 'DEFE103E']) expect(de(id)).toBeUndefined();
    // Choque se lanza como una técnica más (Ivan, 25-12-2026); un ninjutsu lo pide para defenderse con él, un golpe no.
    expect(de('DEFE003R')).toMatchObject({ apunta: false });
    expect(de('TAIJ001R')).not.toHaveProperty('choca');
    // El Hōenka solo hace daño con sus mejoras: si las tiene, puede chocar.
    expect(de('KATO001R')).not.toHaveProperty('choca');
    const conMejoras = { ...ficha, datos: { ...ficha.datos, arboles: ficha.datos.arboles.map((a) => (a.arbol === 'Katon' ? { ...a, ramas: [{ rama: 1, nivel: 3, mejoras: [0, 1, 2, 3, 4, 5].map((indice) => ({ indice })) }] } : a)) } };
    expect((await opcionesDeTurno(conMejoras, combate(), rutaDocs)).tecnicas.find((t) => t.id === 'KATO001R')).toMatchObject({ choca: true });
    expect(o.herramientas).toEqual([{ nombre: 'Kunai', cantidad: 3, arroja: true, arma: true, peso: 1 }]);
  });
  it('Ōgata No Kiryū: un ninjutsu puede ir por el arma grande, y entonces ni se apunta ni choca (Ivan, 25-12-2026)', async () => {
    const arboles = [...ficha.datos.arboles, { arbol: 'Bukijutsu', documento: 'tecnicas-academia', ramas: [{ rama: 1, nivel: 3, mejoras: [] }], especialidades: ['Ōgata No Kiryū'] }];
    const f = { ...ficha, datos: { ...ficha.datos, arboles: arboles.filter((a) => a.arbol !== 'Bukijutsu' || 'especialidades' in a).map((a) => (a.arbol === 'Katon' ? { ...a, ramas: [{ rama: 3, nivel: 3, mejoras: [] }] } : a)), inventario: ['Kanabō no Samehada', 'Kunai'] } };
    const o = await opcionesDeTurno(f, combate(), rutaDocs);
    expect(o.tecnicas.find((t) => t.id === 'KATO003R')).toMatchObject({ apunta: true, canaliza: ['Kanabō no Samehada'] });
    expect(o.tecnicas.find((t) => t.id === 'TAIJ001R')).not.toHaveProperty('canaliza');
    const va = lanzarDelPlan(o, { id: 'KATO003R', objetos: ['Kanabō no Samehada'], hacia: { x: 0, y: 5 } });
    expect(va).toMatchObject({ apunta: false, objetos: ['Kanabō no Samehada'] });
    expect(va).not.toHaveProperty('hacia');
    // Sin canalizarla, como siempre; un kunai no vale.
    expect(lanzarDelPlan(o, { id: 'KATO003R', hacia: { x: 0, y: 5 } })).toMatchObject({ apunta: true, hacia: { x: 0, y: 5 } });
    expect(lanzarDelPlan(o, { id: 'KATO003R', objetos: ['Kunai'], hacia: { x: 0, y: 5 } })).not.toHaveProperty('objetos');
  });
  it('conserva el segundo al que espera el jugador, si es del turno (Ivan, 25-12-2026)', async () => {
    const o = await opcionesDeTurno(ficha, combate(), rutaDocs);
    const id = o.tecnicas.find((t) => t.apunta && !t.motivo && !t.variantes)!.id;
    expect(lanzarDelPlan(o, { id, hacia: { x: 0, y: 5 }, segundo: 3 })).toMatchObject({ segundo: 3 });
    for (const segundo of [0, 4, 1.5]) expect(lanzarDelPlan(o, { id, hacia: { x: 0, y: 5 }, segundo })).not.toHaveProperty('segundo');
  });
  it('herramientas: atar cuesta 1 acción si no lo lleva preparado, el sello estalla al llegar y las clavadas salen en la lista', async () => {
    const c = combate();
    const conSello = { ...ficha, datos: { ...ficha.datos, inventario: ['Kunai', 'Sello explosivo'] } };
    c.clavadas = [
      { id: 1, desde: 1, nombre: 'Kunai con Sello explosivo', de: 'Kenta', x: 0, y: 8 },
      { id: 2, desde: 1, nombre: 'Kunai', de: 'Ren', x: 60, y: 60 },
    ];
    const o = await opcionesDeTurno(conSello, c, rutaDocs);
    // La recoge si se acerca antes; la otra está muy lejos y no es suya.
    expect(o.tecnicas.filter((x) => x.arbol === 'Armas clavadas').map((x) => x.id)).toEqual(['CLAVADA:detonar:1', 'CLAVADA:recoger:1']);
    const lanza = { id: 'BUKI002R', objetos: ['Kunai', 'Sello explosivo'], hacia: { x: 0, y: 5 } };
    expect(lanzarDelPlan(o, lanza)).toMatchObject({ atar: 1, sello: 'al_llegar' });
    expect(lanzarDelPlan(o, { ...lanza, sello: 'clavado' })).toMatchObject({ sello: 'clavado' });
    // Suelto no se lanza: se coloca, a 2 m (Ivan, 25-12-2026).
    expect(lanzarDelPlan(o, { ...lanza, objetos: ['Sello explosivo'] })).toEqual({ motivo: expect.stringContaining('no se lanza suelto') });
    expect(lanzarDelPlan(o, { ...lanza, id: 'BUKI003R', objetos: ['Sello explosivo'] })).toMatchObject({ alcance: 2, apunta: true });
    c.participantes[0]!.atadas = ['Kunai con Sello explosivo'];
    expect(lanzarDelPlan(await opcionesDeTurno(conSello, c, rutaDocs), lanza)).not.toHaveProperty('atar');
  });
  it('Kage Shuriken y la ventaja de la Chakura Tō se eligen en las ventanas (Ivan, 25-12-2026)', async () => {
    const c = combate();
    Object.assign(c.participantes[0]!.atributos, { DES: 25, FUE: 50 });
    const suya = (inventario: unknown[], especialidades: string[] = []) => ({ ...ficha, datos: { ...ficha.datos, inventario, arboles: ficha.datos.arboles.map((a) => (a.arbol === 'Bukijutsu' ? { ...a, ramas: [{ rama: 2, nivel: 2, mejoras: [] }], especialidades } : a)) } });
    const o = await opcionesDeTurno(suya(['Kunai', { nombre: 'Chakura Tō: Katana', categoria: 'empunadas', tamano: 2, municion: 1 }, 'Sello explosivo'], ['Kage Shuriken No Jutsu']), c, rutaDocs);
    const kunai = { id: 'BUKI002R', objetos: ['Kunai'], hacia: { x: 0, y: 5 } };
    expect(lanzarDelPlan(o, { ...kunai, sombra: true })).toMatchObject({ sombra: true });
    expect(lanzarDelPlan(o, { ...kunai, objetos: ['Kunai', 'Kunai'], sombra: true })).toEqual({ motivo: expect.stringContaining('doble') });
    expect(lanzarDelPlan(o, { ...kunai, objetos: ['Kunai', 'Sello explosivo'], sombra: true })).toEqual({ motivo: expect.stringContaining('atado') });
    expect(lanzarDelPlan(o, { ...kunai, ventaja: 'Sangrado' })).toHaveProperty('motivo');
    const corte = { id: 'BUKI001R', objetos: ['Chakura Tō: Katana'], hacia: { x: 0, y: 1 } };
    for (const ventaja of ['Daño', 'Sangrado', 'Lesión', 'ninjutsu']) expect(lanzarDelPlan(o, { ...corte, ventaja })).toMatchObject({ ventaja });
    expect(lanzarDelPlan(o, { ...corte, ventaja: 'Veneno' })).toHaveProperty('motivo');
    // Sin la especialidad, no; ni si pesan demasiado.
    expect(lanzarDelPlan(await opcionesDeTurno(suya(['Kunai']), c, rutaDocs), { ...kunai, sombra: true })).toHaveProperty('motivo');
    c.participantes[0]!.atributos.DES = 10;
    expect(lanzarDelPlan(await opcionesDeTurno(suya(['Kunai'], ['Kage Shuriken No Jutsu']), c, rutaDocs), { ...kunai, sombra: true })).toEqual({ motivo: expect.stringContaining('Valor de Tamaño') });
  });
  it('concentrarse sale en la lista con sus segundos, y con clones sólidos, lo que pueden hacer ellos (Ivan, 24-12-2026)', async () => {
    const c = combate();
    const yo = c.participantes[0]!;
    const o = await opcionesDeTurno(ficha, c, rutaDocs);
    expect(o.tecnicas.find((t) => t.id === 'CONCENTRARSE')).toMatchObject({ nombre: 'Concentrarse (+40 de Chakra; +20 cada segundo más)', unidad: { maximo: 3 } });
    expect(o.tecnicas.some((t) => t.clones || t.id === 'CONCENTRARSE:CLON')).toBe(false);
    expect(lanzarDelPlan(o, { id: 'KATO001R', clon: 'Clon de Kenta' })).toHaveProperty('motivo');
    registrarTecnica(yo, { id: 'KONDOT', nombre: 'Doton: Kage Bunshin', naturaleza: 'Yin', nivel: 3, efectos: [] }, { combate: c });
    const con = await opcionesDeTurno(ficha, c, rutaDocs);
    expect(con.tecnicas.find((t) => t.id === 'CONCENTRARSE:CLON')).toMatchObject({ unidad: { maximo: 3 } });
    expect(lanzarDelPlan(con, { id: 'KATO001R', clon: 'Clon de Kenta', hacia: { x: 0, y: 5 } })).toMatchObject({ clon: 'Clon de Kenta' });
    // Ya ha actuado: quedan los otros dos.
    c.participantes.find((p) => p.nombre === 'Clon de Kenta')!.acciones = 1;
    expect((await opcionesDeTurno(ficha, c, rutaDocs)).tecnicas.find((t) => t.id === 'KATO001R')!.clones).toEqual(['Clon 2 de Kenta', 'Clon 3 de Kenta']);
    yo.aturdido = true;
    expect((await opcionesDeTurno(ficha, c, rutaDocs)).tecnicas.find((t) => t.id === 'CONCENTRARSE')!.motivo).toMatch(/aturdido/);
  });
  it('en cooldown lo dice; y no deja lo que no tiene', async () => {
    const c = combate();
    registrarTecnica(c.participantes[0]!, { id: 'KATO001R', nombre: 'x', naturaleza: 'Katon', nivel: 1, efectos: [{ valor: 10, tipo: 'de Daño' }] }, { combate: c });
    const o = await opcionesDeTurno(ficha, c, rutaDocs);
    expect(lanzarDelPlan(o, { id: 'KATO001R' })).toEqual({ motivo: expect.stringContaining('cooldown') });
    expect(lanzarDelPlan(o, { id: 'RAIT001R' })).toHaveProperty('motivo');
    expect(lanzarDelPlan(o, { id: 'BUKI002R', objetos: ['Katana'] })).toHaveProperty('motivo');
    expect(lanzarDelPlan(o, { id: 'BUKI002R', objetos: ['Kunai'], hacia: { x: 0, y: 5 } })).toMatchObject({ objetos: ['Kunai'], hacia: { x: 0, y: 5 }, apunta: true });
  });
  it('lo que llevaba preparado: solo lo que tiene en el inventario (Ivan, 22-12-2026)', async () => {
    const o = await opcionesDeTurno({ ...ficha, datos: { ...ficha.datos, inventario: ['Kunai', 'Sello explosivo', 'Hilo metálico'] } }, combate(), rutaDocs);
    const uno = { arma: 'Kunai', lleva: ['Sello explosivo', 'Hilo metálico'] };
    expect(loQueLleva(o, [uno, uno, uno])).toEqual({ armas: [uno, uno, uno] });
    expect(loQueLleva(o, [uno, uno, uno, uno])).toEqual({ motivo: 'Solo llevas 3 de Kunai.' });
    expect(loQueLleva(o, [{ arma: 'Shuriken', lleva: ['Hilo metálico'] }])).toEqual({ motivo: expect.stringContaining('No llevas') });
    expect(loQueLleva(o, [{ arma: 'Sello explosivo', lleva: ['Hilo metálico'] }])).toHaveProperty('motivo');
    expect(loQueLleva(o, [])).toEqual({ armas: [] });
    expect(loQueLleva(o, 'x')).toHaveProperty('motivo');
  });
  it('Shuriken Kage Bunshin solo copia shurikens (Ivan, 22-12-2026)', async () => {
    const base = await opcionesDeTurno({ ...ficha, datos: { ...ficha.datos, inventario: ['Kunai', 'Shuriken'] } }, combate(), rutaDocs);
    const o = { ...base, tecnicas: [{ id: 'BUKI201E', nombre: 'Shuriken Kage Bunshin No Jutsu', arbol: 'Bukijutsu', chakra: 30, apunta: true, herramientas: true as const }] };
    expect(lanzarDelPlan(o, { id: 'BUKI201E', objetos: ['Kunai'], hacia: { x: 0, y: 5 } })).toEqual({ motivo: expect.stringContaining('solo copia shurikens') });
    expect(lanzarDelPlan(o, { id: 'BUKI201E', objetos: ['Shuriken'], hacia: { x: 0, y: 5 } })).toMatchObject({ objetos: ['Shuriken'] });
  });
  it('varios proyectiles: cuántos manda la técnica y cuántas armas caben', async () => {
    const mejor = { FUE: 14, DES: 34, INT: 14, CCK: 34 };
    const c = empezarCombate({ nombre: 'Kenta', atributos: mejor, cuerpo }, [{ nombre: 'Ren', atributos, cuerpo }]);
    const o = await opcionesDeTurno({ ...ficha, atributos: mejor }, c, rutaDocs);
    const de = (id: string) => o.tecnicas.find((t) => t.id === id)!;
    expect(de('KATO001R')).toMatchObject({ recta: true, proyectiles: 2 });
    expect(de('BUKI002R').maximoArmas).toBeGreaterThan(1);
    const con = (n: number) => lanzarDelPlan(o, { id: 'BUKI002R', objetos: Array(n).fill('Kunai'), hacia: { x: 0, y: 5 } });
    expect(con(2)).toMatchObject({ objetos: ['Kunai', 'Kunai'] });
    expect(con(4)).toEqual({ motivo: expect.stringMatching(/Solo te quedan 3/) });
  });
  it('mejoras: solo las compradas; cambian el Chakra y el alcance, y respetan el nivel máximo', async () => {
    const con = { ...ficha, datos: { ...ficha.datos, arboles: [{ arbol: 'Bukijutsu', documento: 'tecnicas-academia', ramas: [{ rama: 2, nivel: 1, mejoras: [{ indice: 0 }, { indice: 3 }] }] }, ficha.datos.arboles[4]!] } };
    const c = combate();
    const o = await opcionesDeTurno(con, c, rutaDocs);
    const base = o.tecnicas.find((t) => t.id === 'BUKI002R')!;
    expect(base.mejoras).toMatchObject([{ indice: 0, chakra: 10 }, { indice: 3, chakra: 10 }]);
    expect(base.mejoras!.every((m) => !m.nombre.includes('['))).toBe(true);
    expect(o.tecnicas.find((t) => t.id === 'KATO001R')!.mejoras).toBeUndefined();
    const t = await tecnicaConMejoras(con, c, rutaDocs, { id: 'BUKI002R', mejoras: [3], prestadas: [] });
    if ('motivo' in t && !('id' in t)) throw new Error(t.motivo);
    const mejor = t as typeof base;
    expect(mejor.chakra).toBe(base.chakra + 10);
    expect(mejor.alcance).toBeGreaterThan(base.alcance!);
    // Al arrojar varias armas no se usan mejoras (BUKI002R).
    expect(mejor.maximoArmas).toBe(1);
    expect(lanzarDelPlan({ ...o, tecnicas: [mejor] }, { id: 'BUKI002R', objetos: ['Kunai'], mejoras: [3], hacia: { x: 0, y: 5 } })).toMatchObject({ alcance: mejor.alcance, mejoras: [{ indice: 3 }] });
    expect(await tecnicaConMejoras(con, c, rutaDocs, { id: 'BUKI002R', mejoras: [1], prestadas: [] })).toEqual({ motivo: expect.stringContaining('no tiene comprada') });
    expect(await tecnicaConMejoras(con, c, rutaDocs, { id: 'BUKI002R', mejoras: [], prestadas: [0] })).toEqual({ motivo: expect.stringContaining('presta') });
    const novato = { ...con, exp: 0, datos: { ...con.datos, arboles: [con.datos.arboles[0], { arbol: 'Katon', documento: 'elemento-katon', ramas: [{ rama: 1, nivel: 1, mejoras: [2, 3, 4].map((indice) => ({ indice })) }] }] } };
    expect(await tecnicaConMejoras(novato, c, rutaDocs, { id: 'KATO001R', mejoras: [2, 3, 4], prestadas: [] })).toEqual({ motivo: expect.stringMatching(/máximo/) });
  });
});
