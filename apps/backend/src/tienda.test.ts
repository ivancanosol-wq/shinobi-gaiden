import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import type { CambiosFicha, DatosSesion } from './datos-sesion.js';
import { fichaParaApp } from './ficha-datos.js';
import { estadoTienda, herramientaVender } from './tienda.js';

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

  it('vender: descuenta los Ryos y guarda los objetos; la ficha los enseña en su categoría', async () => {
    const f = ficha();
    const { sesion, cambios } = sesionFalsa();
    const vender = herramientaVender({ sesion, rutaDocs, partidaId: 'p1', ficha: f });
    const r = (await vender.ejecutar({ objeto: 'kunai', cantidad: 2 })) as { precio: number; ryosQuedan: number };
    expect(r.ryosQuedan).toBe(1000 - r.precio);
    expect(cambios[0]!.ryos).toBe(r.ryosQuedan);
    const app = await fichaParaApp({ ...f, pendientes: {} } as never, { diaMundo: 1, estacionMundo: 'PRIMAVERA', anioMundo: 100 }, rutaDocs);
    expect(app.inventario.arrojadizas.map((o) => o.nombre)).toEqual(['Kunai', 'Kunai']);
    expect(app.equipo).toEqual(['Bandana Ninja', 'Porta-Kunais', 'Porta-Utilidades Ninja']);
  });

  it('vender: rechaza sin dinero, con deudas, sin espacio o si no existe, sin cambiar nada', async () => {
    const { sesion, cambios } = sesionFalsa();
    const vender = (f: ReturnType<typeof ficha>) => herramientaVender({ sesion, rutaDocs, partidaId: 'p1', ficha: f });
    await expect(vender(ficha({ ryos: 1 })).ejecutar({ objeto: 'Katana' })).rejects.toThrow(/Te faltan/);
    await expect(vender(ficha({ ryos: -10 })).ejecutar({ objeto: 'Kunai' })).rejects.toThrow(/deudas/);
    await expect(vender(ficha({ ryos: 99999 })).ejecutar({ objeto: 'Kunai', cantidad: 6 })).rejects.toThrow(/No cabe/);
    await expect(vender(ficha()).ejecutar({ objeto: 'Katana', cantidad: 2 })).rejects.toThrow(/de uno en uno/);
    await expect(vender(ficha()).ejecutar({ objeto: 'Rasengan' })).rejects.toThrow(/catálogo/);
    expect(cambios).toEqual([]);
  });
});
