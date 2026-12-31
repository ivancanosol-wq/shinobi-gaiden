import { fileURLToPath } from 'node:url';
import { cerrarTurno, type Combate, type Participante } from '@shinobi/motor';

import type { PartidaCargada } from './datos.js';
import type { ContextoSesion, DatosSesion } from './datos-sesion.js';
import { herramientasSesion } from './herramientas/sesion.js';
import type { ContextoHerramientas } from './herramientas/sesion.js';

/**
 * Las técnicas de academia para las pruebas (Ivan, 25-12-2026): se entra por empezar_combate, con las
 * especialidades de la ficha y sin poner nada a mano en el combate.
 */
export const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
const TODAS = [0, 1, 2, 3, 4, 5].map((indice) => ({ indice }));
export const DE: Record<string, string[]> = {
  Taijutsu: ['Uke Nagashi', 'Kensei No Mōi', 'Rensoku Dageki', 'Zutsū Uchi', 'Ichi-Ni', 'Kansetsu Uchi', 'Sekkō Inyō', 'Kansetsu Dageki', 'Kōsoku Shime'],
  Defensivo: ['Kawarimi No Jutsu', 'Mugen Hanshoku', 'Kawamawari', 'Gōtei No Tate', 'Uchi Mawashi', 'Kōgeki No Kōtai', 'Kōgeki Sakidori', 'Ippan No Chikara', 'Utsushi No Kage'],
  Bukijutsu: ['Tōmei Sōbi', 'Ryūha No Chūkei', 'Ōgata No Kiryū', 'Shuriken Kage Bunshin No Jutsu', 'Kage Shuriken No Jutsu', 'Kōshoku No Sōjutsu', 'Shunkan Riyō', 'Senryaku No Ura', 'Kōgu No Ketsugō'],
  Resistencia: ['Tekkō', 'Ugoki', 'Jihi', 'Tōsō', 'Futatsu', 'Ranhansha', 'Gōryū', 'Meikaku', 'Hoshi Kai'],
};
export const ATR = { FUE: 75, DES: 75, CCK: 75, INT: 75 };
export const CUERPO = { salud: 30, velocidad: 20, tenketsu: 60, sigilo: 20 };

/** Hinoka y Yami, iguales, a 1 metro; modificador 4 en todo (75). */
export async function sala(esp: string[] = [], opciones: { npc?: string[]; inventario?: object[]; yami?: object; respuesta?: ContextoHerramientas['respuesta']; orden?: true } = {}) {
  let n = 0;
  const sesion = new Proxy({}, { get: (_o, k) => async (...a: unknown[]) => (k === 'empezarMision' ? { id: `m${++n}`, tipo: a[1], rangoInicial: a[2], rangoFinal: a[2], estado: {} } : k === 'hechosDe' ? [] : { id: `x${++n}` }) }) as DatosSesion;
  const arboles = [
    ...Object.entries(DE).map(([arbol, l]) => ({ arbol, documento: 'tecnicas-academia', ramas: [1, 2, 3].map((rama) => ({ rama, nivel: 3, mejoras: TODAS })), especialidades: l.filter((x) => esp.includes(x)) })),
    { arbol: 'Katon', documento: 'elemento-katon', ramas: [1, 2, 3].map((rama) => ({ rama, nivel: 3, mejoras: TODAS })), especialidades: [] },
  ];
  const ficha = { nombre: 'Hinoka', aldea: 'KONOHA', clan: 'Hyūga', rango: 'ACADEMIA', exp: 20000, ryos: 0, bingo: 0, vidaActual: 500, chakraActual: 500, atributos: ATR, cuerpo: CUERPO, datos: { arboles, inventario: opciones.inventario ?? [] } };
  const partida = { id: 'p1', contadorAprendizaje: 0, diaMundo: 1, estacionMundo: 'PRIMAVERA', anioMundo: 100, misionActiva: null, borradorCreacion: null, ficha } as unknown as PartidaCargada;
  const estado: ContextoSesion = { mision: null, npcs: [], diario: [], historia: [], marcaBingo: 0, antecedentes: null };
  const ctx: ContextoHerramientas = { sesion, partida, estado, rutaDocs, respuesta: opciones.respuesta };
  const hs = herramientasSesion(ctx);
  const h = (nombre: string, e: object) => hs.find((x) => x.definicion.name === nombre)!.ejecutar(e) as Promise<Record<string, unknown>>;
  await h('empezar_mision', { tipo: 'ACADEMIA', rango: 'E' });
  await h('empezar_combate', { rivales: [{ nombre: 'Yami', miembros: 1, ...ATR, ...CUERPO, ...opciones.yami }] });
  const c = estado.mision!.estado.combate as Combate;
  // Aquí se prueba cada técnica, no el orden al declarar: cada uno reacciona a todo (eso, al final, con `orden`).
  if (!opciones.orden) delete c.iniciativas;
  await h('escenario', { posiciones: [{ nombre: 'Hinoka', x: 0, y: 0 }, { nombre: 'Yami', x: 0, y: 1 }], elementos: [] });
  const [yo, yami] = [c.participantes.find((p) => p.esPJ)!, c.participantes.find((p) => !p.esPJ)!];
  for (const p of [yo, yami]) Object.assign(p, { vida: 5000, vidaMax: 5000, chakra: 9000, chakraMax: 9000 });
  delete yo.accionExtra;
  delete yami.accionExtra;
  yami.especialidades = opciones.npc ?? [];
  return {
    ficha,
    estado,
    ctx,
    c,
    yo,
    yami,
    h,
    usa: (id: string, mas: object = {}) => h('usar_tecnica', { id, modo: 'activar', mejoras: [], extra: 0, motivo: 'x', ...mas }),
    el: (id: string, mas: object = {}) => h('tecnica_npc', { npc: 'Yami', id, mejoras: [], ...mas }),
    ataca: (defensa = 'ninguna', de: Participante = yo, a: Participante = yami, mas: object = {}) => h('resolver_ataque', { atacante: de.nombre, objetivo: a.nombre, defensa, ...mas }),
    entabla: () => h('entablar_taijutsu', { accion: 'resolver', a: 'Hinoka', b: 'Yami', tecnicasA: [], tecnicasB: [] }),
    agarra: (de: Participante = yo, a: Participante = yami, liberandose = false) => h('resistir_control', { atacante: de.nombre, objetivo: a.nombre, tipo: 'control_fisico', liberandose }),
    turno: () => cerrarTurno(c),
  };
}
