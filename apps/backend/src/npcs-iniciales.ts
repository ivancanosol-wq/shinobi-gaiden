import type Anthropic from '@anthropic-ai/sdk';
import type { RangoShinobi } from '@prisma/client';
import { ATRIBUTO_BASE, mejorasAcumuladas, vinculoInicial, type PapelNPC, type RangoShinobi as RangoMotor } from '@shinobi/motor';

import type { Datos } from './datos.js';
import type { NpcSesion } from './datos-sesion.js';

import { buscarSeccion, normalizar, seccionesDe } from './documentos.js';
import { gastoMicro } from './gasto.js';
import type { ResumenBorrador } from './herramientas/ficha.js';
import { leerDoc } from './prompts.js';
import type { Redactor } from './redactor.js';

/**
 * NPC importantes preparados al crear el personaje (decisión de Ivan,
 * 10-12-2026; normas 16 y 17): la clase (el equipo del PJ y los otros cuatro
 * equipos con sus maestros), el maestro de clan, uno de los dos Sannin de su
 * aldea (con la ficha de personajes-del-mundo.md) y los NPC que piden sus
 * orígenes. Una llamada a Claude con salida JSON; el código comprueba las
 * fichas y los guarda sin que el jugador los vea. Si falla, la creación sigue:
 * el narrador los crea sobre la marcha.
 */

const PAPELES: PapelNPC[] = ['maestro_clan', 'companero_equipo', 'maestro_equipo', 'villano', 'otro'];
const RANGOS: RangoShinobi[] = ['ACADEMIA', 'GENIN', 'CHUNIN', 'TOKUBETSU_JONIN', 'JONIN', 'ANBU', 'KAGE'];
const MOTOR: Record<RangoShinobi, RangoMotor> = {
  ACADEMIA: 'Academia',
  GENIN: 'Genin',
  CHUNIN: 'Chunin',
  TOKUBETSU_JONIN: 'Tokubetsu Jonin',
  JONIN: 'Jonin',
  ANBU: 'ANBU',
  SANNIN: 'Sannin',
  KAGE: 'Kage',
};
/** Rangos por los que ha pasado alguien de cada rango (normas 8.3: las mejoras de cuerpo se acumulan). */
const RECORRIDO: Record<RangoShinobi, RangoMotor[]> = {
  ACADEMIA: [],
  GENIN: [],
  CHUNIN: ['Chunin'],
  TOKUBETSU_JONIN: ['Chunin', 'Tokubetsu Jonin'],
  JONIN: ['Chunin', 'Jonin'],
  ANBU: ['Chunin', 'Jonin', 'ANBU'],
  SANNIN: ['Chunin', 'Jonin', 'ANBU', 'Sannin'],
  KAGE: ['Chunin', 'Jonin', 'ANBU', 'Kage'],
};
/** Normas 8.3: nivel mínimo de cada rango. */
const NIVEL_MINIMO: Partial<Record<RangoShinobi, number>> = { CHUNIN: 10, TOKUBETSU_JONIN: 15, JONIN: 15, ANBU: 15, KAGE: 17 };

const NUMEROS = ['FUE', 'DES', 'CCK', 'INT', 'salud', 'velocidad', 'tenketsu', 'sigilo'] as const;

const ESQUEMA_NPC = {
  type: 'object',
  properties: {
    nombre: { type: 'string' },
    papel: { type: 'string', enum: PAPELES },
    rango: { type: 'string', enum: RANGOS },
    nivel: { type: 'integer' },
    descripcion: { type: 'string' },
    notas: { type: 'string' },
    conocido: { type: 'boolean' },
    muerto: { type: 'boolean' },
    combate: {
      type: 'object',
      properties: Object.fromEntries(NUMEROS.map((k) => [k, { type: 'integer' }])),
      required: [...NUMEROS],
      additionalProperties: false,
    },
  },
  required: ['nombre', 'papel', 'rango', 'nivel', 'descripcion', 'notas', 'conocido', 'muerto', 'combate'],
  additionalProperties: false,
};

export const ESQUEMA_NPCS_INICIALES = {
  type: 'object',
  properties: {
    npcs: { type: 'array', items: ESQUEMA_NPC },
    sannin: {
      type: 'object',
      properties: { nombre: { type: 'string' }, descripcion: { type: 'string' }, notas: { type: 'string' } },
      required: ['nombre', 'descripcion', 'notas'],
      additionalProperties: false,
    },
  },
  required: ['npcs', 'sannin'],
  additionalProperties: false,
};

const ROL = `Eres el narrador del juego de rol Las Crónicas Shinobi. El jugador acaba de crear su personaje (PJ), un estudiante de la academia a punto de hacer su misión de academia. Antes de la primera escena preparas sus NPC importantes (normas 16 y 17, abajo), que guardarás sin que el jugador los vea. Devuelve en JSON:

npcs, en este orden:
1. Su equipo: 2 compañeros (papel companero_equipo) y su maestro (maestro_equipo, Jōnin como mínimo). Los compañeros todavía son de la academia, como el PJ (rango ACADEMIA); en «notas», que serán su equipo cuando se formen los equipos.
2. El resto de la clase: 4 equipos más de 3 estudiantes (rango ACADEMIA) con su maestro (Jōnin como mínimo), todos con papel otro. En «notas», a qué equipo irá cada uno.
3. Su maestro de clan (maestro_clan): un NPC importante de su propio clan, el líder, un familiar o ambos, elegido según su historia y sus virtudes y defectos (normas 17).
4. Solo si sus orígenes piden a alguien que no puede ser ninguno de los de arriba (un familiar, quien le marcó…): ese NPC, como mucho 3, con papel villano solo si lo es de verdad y otro en los demás casos. Si un origen encaja con alguien de arriba, usa ese mismo NPC. Son unos 20 en total: los otros 10 NPC importantes se crearán sobre la marcha en la historia.

Para cada uno:
- nombre: nombre y apellido; el apellido de los que son de clan es el del clan (normas 5.1). Los estudiantes son de clanes de su aldea (lista abajo) o sin clan. Sin nombres de personajes del mundo ni repetidos.
- rango y nivel acordes a su papel (normas 16 y 8.3): los estudiantes, nivel 1 (uno de la clase puede ser superior a la media, nivel 2 o 3); los maestros de equipo, Jōnin de nivel 15 o más; el resto, lo que pida su papel.
- combate: sus atributos y su cuerpo, hechos con <como_crear_fichas> (abajo).
- descripcion: quién es, su personalidad, sus motivaciones y su relación con el PJ (para ti).
- notas: sus árboles y técnicas, virtudes y defectos (según <como_crear_fichas>), secretos, planes y cómo encaja con los ganchos del PJ (solo para ti). Solo el resultado, sin borradores ni correcciones; el nivel no, que ya va en su campo.
- conocido: true si el PJ ya lo conoce (la clase, su familia, su maestro de clan); false si todavía no ha aparecido ante él.
- muerto: true si ya ha fallecido cuando empieza la partida (por ejemplo, el padre caído de sus orígenes); false en los demás.

sannin: elige cuál de los dos Sannin de su aldea (abajo) será uno de sus NPC importantes, y escribe su descripcion y sus notas respecto al PJ. Su ficha ya existe y no se cambia.

En español y en texto plano. Coherente con el lore de su aldea y su clan. No inventes reglas.`;

interface NpcPropuesto {
  nombre: string;
  papel: PapelNPC;
  rango: RangoShinobi;
  nivel: number;
  descripcion: string;
  notas: string;
  conocido: boolean;
  muerto?: boolean;
  combate: Record<(typeof NUMEROS)[number], number>;
}

/** Comprueba una ficha propuesta con las normas 6, 8.3 y 16. Devuelve los problemas. */
export function problemasNpc(n: NpcPropuesto): string[] {
  const p: string[] = [];
  const quien = n.nombre || 'Un NPC';
  if (!n.nombre?.trim()) p.push('Hay un NPC sin nombre');
  if (!PAPELES.includes(n.papel)) p.push(`${quien}: papel no válido`);
  if (!RANGOS.includes(n.rango)) p.push(`${quien}: rango no válido`);
  if (!Number.isInteger(n.nivel) || n.nivel < 1 || n.nivel > 20) p.push(`${quien}: el nivel va de 1 a 20`);
  const minimo = NIVEL_MINIMO[n.rango] ?? 1;
  if (n.nivel < minimo) p.push(`${quien}: un ${MOTOR[n.rango] ?? n.rango} es de nivel ${minimo} o más (normas 8.3)`);
  if (n.papel === 'maestro_equipo' && !['JONIN', 'ANBU', 'KAGE'].includes(n.rango)) p.push(`${quien}: el maestro del equipo es Jōnin como mínimo (normas 17)`);
  const c = n.combate ?? ({} as NpcPropuesto['combate']);
  const atributos = ['FUE', 'DES', 'CCK', 'INT'] as const;
  // Normas 6.1 y 8.1 (Ivan, 18-12-2026): cada atributo empieza en 1; 14 puntos en el nivel 1 y 15 en cada nivel siguiente.
  const topeAtr = 4 * ATRIBUTO_BASE + 15 * n.nivel - 1;
  if (atributos.some((k) => !Number.isInteger(c[k]) || c[k] < ATRIBUTO_BASE || c[k] > 100)) p.push(`${quien}: cada atributo va de ${ATRIBUTO_BASE} a 100`);
  else if (atributos.reduce((s, k) => s + c[k], 0) > topeAtr) p.push(`${quien}: sus atributos suman más de ${topeAtr} (1 de base en cada uno, 14 en el nivel 1 y 15 por nivel siguiente)`);
  const cuerpo = ['salud', 'velocidad', 'tenketsu', 'sigilo'] as const;
  const extra = MOTOR[n.rango] ? mejorasAcumuladas(RECORRIDO[n.rango]) : { salud: 0, velocidad: 0, tenketsu: 0, sigilo: 0 };
  if (cuerpo.some((k) => !Number.isInteger(c[k]) || c[k] < 9 || c[k] > 20 + extra[k])) {
    p.push(`${quien}: cada estadística de cuerpo empieza en 9 y no pasa de 20 más las mejoras de su rango`);
  } else {
    const tope = 36 + n.nivel + cuerpo.reduce((s, k) => s + extra[k], 0);
    if (cuerpo.reduce((s, k) => s + c[k], 0) > tope) p.push(`${quien}: su cuerpo suma más de ${tope} (9 por estadística, +1 por nivel y las mejoras de su rango)`);
  }
  return p;
}

/** Los Sannin de una aldea en personajes-del-mundo.md, con los números de su ficha. */
export function sanninDe(texto: string, aldea: string): { nombre: string; texto: string; combate: Record<(typeof NUMEROS)[number], number> | null }[] {
  const ini = texto.indexOf('## 3. Sannin');
  const fin = texto.indexOf('\n## 4.', ini);
  if (ini < 0) return [];
  const bloque = texto.slice(ini, fin < 0 ? undefined : fin);
  const fichas = bloque.split(/\n(?=#### )/).slice(1);
  const res = [];
  for (const f of fichas) {
    const nombre = /^#### (.+)$/m.exec(f)?.[1]?.trim();
    const de = /^\*Sannin de ([^.*]+)/m.exec(f)?.[1]?.trim();
    if (!nombre || !de || normalizar(de) !== normalizar(aldea)) continue;
    const atr = /\| Atributos \| FUE (\d+).*?DES (\d+).*?CCK (\d+).*?INT (\d+)/.exec(f);
    const cue = /\| Cuerpo[^|]*\| Salud (\d+) · Velocidad (\d+) · Tenketsu (\d+) · Sigilo (\d+)/.exec(f);
    const combate =
      atr && cue
        ? { FUE: +atr[1]!, DES: +atr[2]!, CCK: +atr[3]!, INT: +atr[4]!, salud: +cue[1]!, velocidad: +cue[2]!, tenketsu: +cue[3]!, sigilo: +cue[4]! }
        : null;
    res.push({ nombre, texto: f.trim(), combate });
  }
  return res;
}

/** Propone y comprueba los NPC iniciales; no guarda nada (se guardan cuando la ficha del PJ ya existe). */
export async function proponerNpcsIniciales(ctx: {
  datos: Datos;
  redactor: Redactor;
  rutaDocs: string;
  jugadorId: string;
  /** Nombre, edad, perfil… del PJ en texto. */
  pj: string;
  resumen: ResumenBorrador;
}): Promise<Omit<NpcSesion, 'id'>[]> {
  const normas = await seccionesDe(ctx.rutaDocs, 'normas-juego-shinobi.md');
  const seccion = (id: string) => normas.find((s) => s.id === id)?.texto ?? '';
  const clanes = await seccionesDe(ctx.rutaDocs, 'resumen-clanes.md');
  const aldea = buscarSeccion(clanes, ctx.resumen.aldea)?.texto ?? ctx.resumen.aldea;
  const clan = buscarSeccion(clanes, ctx.resumen.clan)?.texto ?? ctx.resumen.clan;
  const sannin = sanninDe(await leerDoc(ctx.rutaDocs, 'personajes-del-mundo.md'), ctx.resumen.aldea);

  const sistema: Anthropic.TextBlockParam[] = [
    { type: 'text', text: `${ROL}\n\n<como_crear_fichas>\n${await leerDoc(ctx.rutaDocs, 'fichas-npc.md')}\n</como_crear_fichas>\n\n<normas_16_y_17>\n${seccion('16')}\n\n${seccion('17')}\n</normas_16_y_17>\n\n<normas_8_3>\n${seccion('8.3')}\n</normas_8_3>` },
    {
      type: 'text',
      text: [
        `<pj>\n${ctx.pj}\n</pj>`,
        `<origenes>\n${ctx.resumen.origenes.map((o) => `- ${o.bloque}: ${o.nombre}. ${o.significado} Gancho secreto: ${o.gancho}`).join('\n')}\n</origenes>`,
        `<su_clan>\n${clan}\n</su_clan>`,
        `<clanes_de_su_aldea>\n${aldea}\n</clanes_de_su_aldea>`,
        `<sannin_de_su_aldea>\n${sannin.map((s) => s.texto).join('\n\n') || 'Ninguno.'}\n</sannin_de_su_aldea>`,
      ].join('\n\n'),
    },
  ];

  let ultimo: string[] = [];
  for (let intento = 0; intento < 2; intento++) {
    const contenido: Anthropic.Beta.BetaContentBlockParam[] = [
      { type: 'text', text: 'Prepara sus NPC importantes.' },
      ...(ultimo.length ? [{ type: 'text' as const, text: `Tu respuesta anterior no pasó la comprobación:\n- ${ultimo.join('\n- ')}\nCorrígelo.` }] : []),
    ];
    const r = await ctx.redactor({ sistema, contenido, esquema: ESQUEMA_NPCS_INICIALES });
    await ctx.datos.sumarGasto(ctx.jugadorId, gastoMicro(r.modelo, r.uso));
    const d = r.datos as { npcs?: NpcPropuesto[]; sannin?: { nombre: string; descripcion: string; notas: string } };
    const npcs = Array.isArray(d.npcs) ? d.npcs : [];
    const problemas = npcs.flatMap(problemasNpc);
    if (npcs.length < 20) problemas.push(`Faltan NPC: la clase son 19 (normas 17) más el maestro de clan, y hay ${npcs.length}`);
    if (npcs.length > 23) problemas.push(`Sobran NPC: son unos 20 (${npcs.length}); el resto se crea en la historia`);
    const nombres = npcs.map((n) => normalizar(n.nombre ?? ''));
    if (new Set(nombres).size !== nombres.length) problemas.push('Hay nombres repetidos');
    if (!npcs.some((n) => n.papel === 'maestro_clan')) problemas.push('Falta el maestro de clan');
    if (npcs.filter((n) => n.papel === 'companero_equipo').length !== 2) problemas.push('El equipo del PJ tiene 2 compañeros');
    if (npcs.filter((n) => n.papel === 'maestro_equipo').length !== 1) problemas.push('El equipo del PJ tiene un maestro');
    const elegido = sannin.find((s) => normalizar(s.nombre) === normalizar(d.sannin?.nombre ?? ''));
    if (sannin.length && !elegido) problemas.push(`El Sannin tiene que ser uno de estos: ${sannin.map((s) => s.nombre).join(', ')}`);
    if (problemas.length) {
      ultimo = problemas;
      continue;
    }
    const listos: Omit<NpcSesion, 'id'>[] = npcs.map((n) => ({
      nombre: n.nombre.trim(),
      papel: n.papel,
      rango: n.rango,
      vinculo: vinculoInicial(n.papel),
      estado: n.muerto ? 'MUERTO' : 'VIVO',
      ficha: { descripcion: n.descripcion, notas: `Nivel ${n.nivel}. ${n.notas.replace(/^\s*Nivel \d+\.\s*/i, '')}`, conocido: n.conocido, combate: n.combate },
    }));
    if (elegido && d.sannin) {
      listos.push({
          nombre: elegido.nombre,
          papel: 'otro',
          rango: 'SANNIN',
          vinculo: vinculoInicial('otro'),
          estado: 'VIVO',
          ficha: {
            descripcion: d.sannin.descripcion,
            notas: `${d.sannin.notas} Ficha completa en personajes-del-mundo.md (leer_documento).`,
            conocido: false,
            ...(elegido.combate ? { combate: elegido.combate } : {}),
          },
      });
    }
    return listos;
  }
  throw new Error(`Los NPC iniciales no pasaron la comprobación: ${ultimo.join('. ')}`);
}
