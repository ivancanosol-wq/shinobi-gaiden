import { fileURLToPath } from 'node:url';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { panelCombate, type Combate } from '@shinobi/motor';
import { herramientasSesion } from '../src/herramientas/sesion.js';
import { cerrarAlTerminar } from '../src/herramientas/combate.js';
const rutaDocs = fileURLToPath(new URL('../../../docs', import.meta.url));
const m = (...i: number[]) => i.map((indice) => ({ indice }));
const A = 'tecnicas-academia';
const arboles = [
  { arbol: 'Taijutsu', documento: A, ramas: [{ rama: 3, nivel: 2, mejoras: m(0, 1) }], especialidades: [], tecnicasConocidas: [1, 2, 3] },
  { arbol: 'Defensivo', documento: A, ramas: [{ rama: 1, nivel: 2, mejoras: m(0, 1) }], especialidades: ['Kawamawari'], tecnicasConocidas: [1, 2, 3] },
  { arbol: 'Bukijutsu', documento: A, ramas: [{ rama: 3, nivel: 2, mejoras: m(3, 0) }], especialidades: ['Kōgu No Ketsugō'], tecnicasConocidas: [1, 2, 3] },
  { arbol: 'Resistencia', documento: A, ramas: [{ rama: 2, nivel: 2, mejoras: m(0, 1) }], especialidades: [], tecnicasConocidas: [1, 2, 3] },
  { arbol: 'Clan Nara', documento: 'clan-konoha-nara', ramas: [{ rama: 1, nivel: 2, mejoras: m(3, 4) }], especialidades: ['Junbi'] },
];
const ficha = { nombre: 'Takeo Nara', aldea: 'KONOHA', clan: 'Nara', rango: 'GENIN', exp: 120, ryos: 950, bingo: 0, vidaActual: 220, chakraActual: 259, atributos: { FUE: 1, DES: 1, CCK: 30, INT: 1 }, cuerpo: { salud: 9, velocidad: 9, tenketsu: 10, sigilo: 10 }, datos: { arboles, inventario: [{ nombre: 'Kunai', categoria: 'Arrojadizas', tamano: 'Chico', municion: 3 }, { nombre: 'Kunai', categoria: 'Arrojadizas', tamano: 'Chico', municion: 3 }, { nombre: 'Kunai', categoria: 'Arrojadizas', tamano: 'Chico', municion: 3 }, { nombre: 'Shuriken', categoria: 'Arrojadizas', tamano: 'Chico', municion: 5 }, { nombre: 'Shuriken', categoria: 'Arrojadizas', tamano: 'Chico', municion: 5 }, { nombre: 'Hilo metálico', categoria: 'Herramientas', tamano: 'Chico', municion: 10 }, { nombre: 'Hilo metálico', categoria: 'Herramientas', tamano: 'Chico', municion: 10 }, { nombre: 'Sello explosivo', categoria: 'Herramientas', tamano: 'Chico', municion: 3 }, { nombre: 'Sello explosivo', categoria: 'Herramientas', tamano: 'Chico', municion: 3 }, { nombre: 'Bomba de humo', categoria: 'Herramientas', tamano: 'Chico', municion: 3 }], virtudesDefectos: [], tecnicasAldea: [{ nombre: 'Doton: Kage Bunshin', nivel: 2 }] } };

/**
 * Mesa de combates de prueba, sin API. Uso: npx tsx scripts/mesa-prueba.ts <estado.json> <respuesta.json> [fin]
 * respuesta.json: [{ "h": "usar_tecnica", ...entrada }, ...] = una respuesta del narrador entera.
 */
const [, , archivo, pedido] = process.argv as string[];
const previo = existsSync(archivo!) ? JSON.parse(readFileSync(archivo!, 'utf8')) : null;
let n = previo?.n ?? 0;
const sesion = new Proxy({}, { get: (_o, k) => async (...a: any[]) => (k === 'empezarMision' ? { id: `m${++n}`, tipo: a[1], rangoInicial: a[2], rangoFinal: a[2], estado: {} } : k === 'hechosDe' ? [] : k === 'guardarNpc' ? { id: `x${++n}`, ...a[1] } : { id: `x${++n}` }) }) as any;
const partida = previo?.partida ?? { id: 'p1', contadorAprendizaje: 0, diaMundo: 1, estacionMundo: 'PRIMAVERA', anioMundo: 100, misionActiva: null, borradorCreacion: null, ficha };
const estado: any = previo?.estado ?? { mision: null, npcs: [], diario: [], historia: [], marcaBingo: 0, antecedentes: null };
const combate = (): Combate | undefined => estado.mision?.estado.combate;
// Sin «fin», la respuesta queda abierta y la siguiente llamada la continúa.
const respuesta: any = previo?.abierta ?? { id: `r${++n}`, cerrar: !!combate(), cerrado: false };
const ctx = { sesion, partida, estado, rutaDocs, respuesta } as any;
const hs = herramientasSesion(ctx);
for (const { h, ...e } of JSON.parse(readFileSync(pedido!, 'utf8'))) {
  try {
    console.log(`> ${h} ${JSON.stringify(e)}\n`, JSON.stringify(await hs.find((x) => x.definicion.name === h)!.ejecutar(e), null, 1));
  } catch (x) {
    console.log(`> ${h} ${JSON.stringify(e)}\n RECHAZADO: ${(x as Error).message}`);
    break;
  }
  if (respuesta.corte) { console.log('CORTE:', respuesta.corte); break; }
}
if (process.argv[4] === 'fin') console.log('AL TERMINAR:', await cerrarAlTerminar(ctx));
const c = combate();
if (c) {
  const p = panelCombate(c);
  console.log(JSON.stringify({ turno: p.turno, contraTi: p.contraTi, avisos: p.avisos, luchadores: p.luchadores }));
  console.log(c.participantes.map((x) => `${x.nombre}: Vida ${x.vida}/${x.vidaMax}, Chakra ${x.chakra}/${x.chakraMax}, pos ${JSON.stringify(x.pos)}`).join('\n'));
  writeFileSync('/tmp/mapa.json', JSON.stringify(p.mapa ?? null));
}
writeFileSync(archivo!, JSON.stringify({ n, partida, estado, ...(process.argv[4] === 'fin' || !respuesta.cerrar ? {} : { abierta: respuesta }) }));
