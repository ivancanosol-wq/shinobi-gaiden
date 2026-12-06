import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import type { CambiosFicha, DatosSesion } from './datos-sesion.js';
import { fichaParaApp } from './ficha-datos.js';
import { comprarEnTienda, estadoTienda } from './tienda.js';

const rutaDocs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'docs');

function ficha(cambios: Record<string, unknown> = {}) {
  return {
    nombre: 'Kenta',
    aldea: 'KONOHA',
    clan: 'Nara',
    rango: 'GENIN',
    exp: 50,
    ryos: 1000,
    bingo: 0,
    vidaActual: 200,
    chakraActual: 190,
    atributos: { FUE: 5, DES: 0, CCK: 10, INT: 0 },
    cuerpo: { salud: 9, velocidad: 9, tenketsu: 9, sigilo: 9 },
    datos: {
      virtudesDefectos: [{ nombre: 'Adinerado', valor: 2 }, { nombre: 'Ignorante', valor: -2 }],
      inventario: ['Bandana Ninja', 'Porta-Kunais', 'Porta-Utilidades Ninja'],
    },
    ...cambios,
  };
}

function sesionFalsa() {
  const cambios: CambiosFicha[] = [];
  const sesion = { actualizarFicha: async (_p: string, c: CambiosFicha) => void cambios.push(c) } as unknown as DatosSesion;
  return { sesion, cambios };
}

describe('Tienda en el servidor (app.md 9, normas 15)', () => {
  it('estanterías: precio con Adinerado, equipo de rango fuera del inventario', async () => {
    const e = await estadoTienda({ misionActiva: null, ficha: ficha() }, rutaDocs);
    expect(e.abierta).toBe(true);
    expect(e.lugar).toBe('Konoha');
    expect(e.ajuste).toEqual({ porcentaje: -10, motivo: 'Adinerado' });
    const kunai = e.objetos.find((o) => o.nombre === 'Kunai')!;
    expect(kunai.precio).toBe(Math.ceil((Math.floor(kunai.precioCatalogo / 4) * 90) / 100));
    // Normas 15.2: el equipo por rango es estético y no ocupa espacio.
    expect(e.inventario).toEqual({ arrojadizas: [], empunadas: [], herramientas: [] });
  });

  it('cerrada con una misión a medias, abierta en los 30 días de un examen (15.6, 8.4)', async () => {
    expect((await estadoTienda({ misionActiva: { enPausaExamen: false }, ficha: ficha() }, rutaDocs)).abierta).toBe(false);
    expect((await estadoTienda({ misionActiva: { enPausaExamen: true }, ficha: ficha() }, rutaDocs)).abierta).toBe(true);
  });

  it('comprar: descuenta los Ryos, guarda los objetos y el vendedor contesta con una frase fija', async () => {
    const f = ficha();
    const { sesion, cambios } = sesionFalsa();
    const r = await comprarEnTienda(sesion, { id: 'p1', misionActiva: null, ficha: f }, { objeto: 'kunai', cantidad: 2 }, rutaDocs);
    expect(r.ryos).toBe(1000 - r.precio);
    expect(r.mensaje).toContain('2 de Kunai');
    expect(cambios[0]!.ryos).toBe(r.ryos);
    const datos = cambios[0]!.datos as typeof f.datos;
    const app = await fichaParaApp({ ...f, datos, pendientes: {} } as never, { diaMundo: 1, estacionMundo: 'PRIMAVERA', anioMundo: 100 }, rutaDocs);
    expect(app.inventario.arrojadizas.map((o) => o.nombre)).toEqual(['Kunai', 'Kunai']);
    expect(app.equipo).toEqual(['Bandana Ninja', 'Porta-Kunais', 'Porta-Utilidades Ninja']);
  });

  it('comprar: rechaza sin dinero, con deudas, sin espacio, cerrada o si no existe, sin cambiar nada', async () => {
    const { sesion, cambios } = sesionFalsa();
    const comprar = (f: ReturnType<typeof ficha>, pedido: { objeto?: unknown; cantidad?: unknown }, mision: { enPausaExamen: boolean } | null = null) =>
      comprarEnTienda(sesion, { id: 'p1', misionActiva: mision, ficha: f }, pedido, rutaDocs);
    await expect(comprar(ficha({ ryos: 1 }), { objeto: 'Katana' })).rejects.toThrow(/Te faltan/);
    await expect(comprar(ficha({ ryos: -10 }), { objeto: 'Kunai' })).rejects.toThrow(/deudas/);
    await expect(comprar(ficha({ ryos: 99999 }), { objeto: 'Kunai', cantidad: 6 })).rejects.toThrow(/No cabe/);
    await expect(comprar(ficha(), { objeto: 'Katana', cantidad: 2 })).rejects.toThrow(/de uno en uno/);
    await expect(comprar(ficha(), { objeto: 'Kunai', cantidad: 0 })).rejects.toThrow(/Cantidad/);
    await expect(comprar(ficha(), { objeto: 'Rasengan' })).rejects.toThrow(/catálogo/);
    await expect(comprar(ficha(), { objeto: 'Kunai' }, { enPausaExamen: false })).rejects.toThrow(/cerrada/);
    expect(cambios).toEqual([]);
  });
});
