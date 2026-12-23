import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { cuerpoDeRangos, fichaParaApp } from './ficha-datos.js';
import { comprobarFicha, type EntradaFicha } from './herramientas/ficha.js';

const rutaDocs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'docs');

const entrada: EntradaFicha = {
  nombre: 'Hinoka',
  apodo: '',
  edad: 15,
  estacionCumple: 'Otoño',
  sexoGenero: 'Mujer',
  estatura: '1,60 m',
  peso: '50 kg',
  aldea: 'Konoha',
  clan: 'Hyuga',
  atributos: { FUE: 0, DES: 5, CCK: 10, INT: 0 },
  cuerpo: { salud: 9, velocidad: 9, tenketsu: 10, sigilo: 9 },
  virtudesDefectos: [
    { nombre: 'Adinerado', valor: 2 },
    { nombre: 'Sinceridad', valor: -2 },
  ],
  eleccionElemental: ['Katon'],
  ramasIniciales: { Taijutsu: 1, Defensivo: 2, Bukijutsu: 1, Resistencia: 3, Clan: 3, Elemento: 1 },
  mejorasIniciales: { Taijutsu: [0, 3], Defensivo: [0, 1], Bukijutsu: [1, 4], Resistencia: [0, 3] },
  especialidadesIniciales: { Taijutsu: 'Uke Nagashi' },
  origenes: { Familia: 'Normal', Infancia: 'Normal', Academia: 'Normal', 'Marca del pasado': 'Normal', Vínculo: 'Normal' },
  inventario: ['Kunai', 'Bomba de humo', 'Amuleto de la abuela'],
  perfil: { psicologia: 'Seria y tenaz', apariencia: 'Pelo negro largo', historia: 'Rama secundaria' },
  extras: 'Sentido: vista\nFrase: «Nunca retrocedo»',
  avatarSvg: '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>',
};

const fecha = { diaMundo: 12, estacionMundo: 'PRIMAVERA', anioMundo: 100 };

describe('ficha con datos para la app (GET /ficha)', () => {
  it('convierte la ficha guardada al formato de la pantalla de Ficha', async () => {
    const { ficha: nueva } = await comprobarFicha(entrada, rutaDocs);
    const f = await fichaParaApp({ ...nueva!, rango: 'ACADEMIA', exp: 0, pendientes: { atributo: 0, cuerpo: 0, ramaGratis: 1 } }, fecha, rutaDocs);
    expect(f).toMatchObject({
      nombre: 'Hinoka',
      apodo: null,
      edad: 15,
      estacionCumpleanos: 'Otoño',
      estatura: '1,60 m',
      peso: '50 kg',
      aldea: 'KONOHA',
      clan: 'Hyūga',
      renegado: false,
      rango: 'Academia',
      nivel: 1,
      ryos: 3500,
      fechaMundo: 'día 12 de primavera, año 100',
      cuerpoRango: { salud: 0, velocidad: 0, tenketsu: 0, sigilo: 0 },
      pendientes: { atributos: 0, cuerpo: 0, nivelesRama: 1 },
      virtudes: [{ nombre: 'Adinerado', valor: 2 }],
      defectos: [{ nombre: 'Sinceridad', valor: -2 }],
      capacidad: 5,
      extras: ['Sentido: vista', 'Frase: «Nunca retrocedo»'],
    });
    expect(f.vidaMax).toBe(f.vida);
    expect(f.avatarUrl).toMatch(/^data:image\/svg\+xml/);
    // Normas 10: nombres de rama y jutsu base sacados de los documentos.
    const taijutsu = f.arboles.find((a) => a.nombre === 'Taijutsu')!;
    expect(taijutsu).toMatchObject({ tipo: 'ACADEMIA', base: 'Entablar Taijutsu' });
    expect(taijutsu.ramas[0]).toEqual({ nombre: 'Golpe Rápido', nivel: 2, mejoras: ['[MDESx1] Daño', '[1] Comparativa en entablar taijutsu'] });
    const clan = f.arboles.find((a) => a.tipo === 'CLAN')!;
    expect(clan.nombre).toBe('Hyūga');
    expect(clan.base).toContain('Byakugan');
    expect(clan.ramas[0]!.nombre).not.toMatch(/^Rama /);
    // Normas 15.1: el inventario se clasifica con objetos.md.
    expect(f.inventario.arrojadizas).toEqual([{ nombre: 'Kunai', tamano: 1, municion: 3 }]);
    expect(f.inventario.herramientas.map((o) => o.nombre)).toEqual(['Bomba de humo', 'Amuleto de la abuela']);
  });

  it('suma las mejoras de cuerpo de los rangos recorridos (normas 8.3)', () => {
    expect(cuerpoDeRangos({ rangosRecorridos: ['Academia', 'Genin', 'Chūnin', 'Jōnin'] })).toEqual({ salud: 1, velocidad: 1, tenketsu: 1, sigilo: 1 });
    expect(cuerpoDeRangos({ rangosRecorridos: ['Tokubetsu Jōnin'] })).toEqual({ salud: 0, velocidad: 0, tenketsu: 0, sigilo: 0 });
  });
});
