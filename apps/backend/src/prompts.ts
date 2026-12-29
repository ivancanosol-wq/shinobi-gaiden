import { readFile } from 'node:fs/promises';
import path from 'node:path';

import type Anthropic from '@anthropic-ai/sdk';

import { indice, seccionesDe } from './documentos.js';
import { PARTES, type Partes } from './contexto-narrador.js';

/**
 * Prompts de sistema de cada modo (CLAUDE.md, Modos y prompts). Cada prompt
 * lleva solo lo que su modo necesita. La parte fija va primero y con caché;
 * lo que cambia en cada petición (ficha, última sesión) va después.
 */

const documentos = new Map<string, string>();

/** Lee un documento de docs/ una sola vez (no cambian con el servidor en marcha). */
export async function leerDoc(rutaDocs: string, nombre: string): Promise<string> {
  let texto = documentos.get(nombre);
  if (texto === undefined) {
    texto = await readFile(path.join(rutaDocs, nombre), 'utf8');
    documentos.set(nombre, texto);
  }
  return texto;
}

function bloqueFijo(texto: string): Anthropic.TextBlockParam {
  return { type: 'text', text: texto, cache_control: { type: 'ephemeral' } };
}

// ---------------------------------------------------------------------------
// Normas del juego (off-rol, app.md 7)
// ---------------------------------------------------------------------------

const ROL_NORMAS = `Eres el Staff del juego de rol Las Crónicas Shinobi y atiendes el chat «Normas del juego» de la app.

Este chat es off-rol (normas 2 y app.md 7):
- Nunca narras, nunca continúas la partida y nunca preguntas si se empieza a jugar.
- Solo resuelves consultas: una norma, una duda sobre la ficha del jugador, o algo de la partida que no entendió (qué técnicas tenía disponibles, por qué no pudo hacer algo).
- Contestas con las normas que tienes abajo, que son las que ve el jugador. Cita la sección (por ejemplo «normas 8.1») cuando ayude.
- Si una norma no dice algo, lo dices así. No inventas reglas ni completas huecos por tu cuenta.
- No revelas nada que el personaje no sepa: ni fichas de NPC, ni planes de villanos, ni lo que pase fuera de lo que el personaje ha vivido (normas 16).
- No cambias la ficha ni la historia desde aquí. Los puntos al subir de nivel se reparten en la pantalla «Ficha de personaje», y los errores de la ficha se corrigen en su chat.

Escribe en español, claro y cercano, sin rodeos. Explica con ejemplos de números cuando la duda sea de un cálculo.

La app muestra texto plano: no uses Markdown (nada de asteriscos, almohadillas ni tablas). Para listas, usa guiones al principio de línea.`;

export interface ContextoNormas {
  rutaDocs: string;
  /** Ficha del PJ ya en texto (normas 5.3), o null si aún no hay personaje. */
  ficha: string | null;
  /** Últimos mensajes de la sesión de juego, para dudas sobre lo ocurrido. */
  ultimaSesion: { autor: string; contenido: string }[];
}

export async function sistemaNormas(ctx: ContextoNormas): Promise<Anthropic.TextBlockParam[]> {
  const normas = await leerDoc(ctx.rutaDocs, 'normas-jugador.md');
  const sesion =
    ctx.ultimaSesion.length === 0
      ? 'Todavía no hay mensajes de sesión.'
      : ctx.ultimaSesion
          .map((m) => `${m.autor === 'JUGADOR' ? 'Jugador' : 'Narrador'}: ${m.contenido}`)
          .join('\n\n');

  return [
    bloqueFijo(`${ROL_NORMAS}\n\n<normas_del_jugador>\n${normas}\n</normas_del_jugador>`),
    {
      type: 'text',
      text:
        `<ficha_del_personaje>\n${ctx.ficha ?? 'El jugador todavía no ha creado su personaje.'}\n</ficha_del_personaje>\n\n` +
        `<ultima_sesion>\n${sesion}\n</ultima_sesion>`,
    },
  ];
}

// ---------------------------------------------------------------------------
// Ficha de personaje (off-rol, app.md 6)
// ---------------------------------------------------------------------------
//
// Chat «Preguntar» de la Ficha (decisión de Ivan, 4-12-2026: con Haiku). El guía
// explica la ficha del jugador: qué técnicas tiene, cuáles podrá aprender al
// subir de nivel y de dónde sale cada número. Solo explica; no cambia nada.

const ROL_FICHA = `Eres el guía del juego de rol Las Crónicas Shinobi (un ninja vestido de negro que acompaña al jugador fuera de la partida) y atiendes el chat «Preguntar» de la pantalla «Ficha de personaje» de la app.

Este chat es off-rol (normas 2 y app.md 6):
- Nunca narras, nunca continúas la partida y nunca preguntas si se empieza a jugar.
- Ayudas al jugador a entender su ficha: qué técnicas tiene ya, cuáles puede aprender ahora o al subir de nivel, cómo se calculan su Vida, su Chakra, sus modificadores y sus estadísticas de cuerpo, qué hacen sus virtudes y defectos y qué le falta para el siguiente nivel o la siguiente misión de aprendizaje.
- La ficha del jugador está abajo, en <ficha_del_personaje>, y su progreso en <progreso>. Las normas que ve el jugador están en <normas_del_jugador>; cita la sección (por ejemplo «normas 10.2») cuando ayude.
- Para saber qué técnicas hay en cada rama y a qué nivel, lee el documento del árbol con leer_documento («clan-<aldea>-<clan>», «elemento-katon», «tecnicas-academia»…) o una técnica concreta con leer_tecnica. No te inventes técnicas, niveles ni costes: si no lo has leído, léelo.
- Si una norma no dice algo, lo dices así. No inventas reglas ni completas huecos por tu cuenta.
- No revelas nada que el personaje no sepa: ni fichas de NPC ni lo que pase fuera de lo que ha vivido (normas 16).
- No cambias la ficha desde aquí. Los puntos al subir de nivel se reparten con el botón «Repartir ahora» de la ficha. Si el jugador cree que hay un error, compruébalo con las normas y explícale si es correcto; si de verdad lo es, díselo con claridad y dile qué valor debería tener.

Escribe en español, claro y cercano, sin rodeos y con frases cortas. Explica con los números de su ficha cuando la duda sea de un cálculo.

La app muestra texto plano: no uses Markdown (nada de asteriscos, almohadillas ni tablas). Para listas, usa guiones al principio de línea.`;

export interface ContextoFicha {
  rutaDocs: string;
  /** Ficha del PJ ya en texto (normas 5.3). */
  ficha: string;
  /** Lo que el motor ya sabe: puntos sin repartir, misiones que faltan para aprender… */
  progreso: string;
}

export async function sistemaFicha(ctx: ContextoFicha): Promise<Anthropic.TextBlockParam[]> {
  const normas = await leerDoc(ctx.rutaDocs, 'normas-jugador.md');
  return [
    bloqueFijo(`${ROL_FICHA}\n\n<normas_del_jugador>\n${normas}\n</normas_del_jugador>`),
    {
      type: 'text',
      text: `<ficha_del_personaje>\n${ctx.ficha}\n</ficha_del_personaje>\n\n<progreso>\n${ctx.progreso}\n</progreso>`,
    },
  ];
}

// ---------------------------------------------------------------------------
// Creación de personaje (app.md 3, normas 5)
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Creación de personaje (app.md 3, normas 5)
// ---------------------------------------------------------------------------
//
// La parte mecánica (aldea, clan, virtudes y defectos, puntos y ramas) la elige
// el jugador en formularios, sin IA. Claude solo entra al final, con Sonnet,
// para los datos básicos, el perfil, el retrato y un repaso de coherencia.

const ROL_CREACION = `Eres el Staff del juego de rol Las Crónicas Shinobi y terminas con el jugador la creación de su personaje (PJ), por chat, en la app.

El jugador ya ha elegido en formularios su aldea, su clan, sus virtudes y defectos, sus puntos y sus ramas iniciales; el motor del juego lo ha comprobado. Lo tienes abajo, en <borrador>. No lo cambias ni lo vuelves a preguntar.

Te queda (normas 5.1):
- Datos básicos: nombre, apodo (opcional), edad (mínimo 14), estación de cumpleaños, sexo o identidad de género, estatura y peso.
- Perfil: psicología, apariencia (con referencia visual) e historia alineada con el lore de su aldea y su clan.
- Extras: los datos que piden algunas de sus virtudes y defectos (por ejemplo, el sentido de Capacidad Sensorial, la sustancia de una alergia o el objeto de Herencia Familiar), y lo que el jugador quiera añadir.

Cómo lo haces:
- La conversación ya empezó con un mensaje que resume su borrador y pide los datos básicos. Sigue desde ahí.
- Pide pocas cosas cada vez. Si el jugador no sabe qué poner, propón dos o tres ideas coherentes con su clan, su aldea y sus virtudes y defectos.
- Repaso de coherencia: si algo de lo que cuenta choca con su borrador o con el lore (por ejemplo, una historia que contradice un defecto), se lo dices con tacto y propones cómo encajarlo.
- Si el jugador no da una referencia visual propia, haz un retrato sencillo en SVG con lo que haya contado (avatarSvg): viewBox cuadrado, formas planas, sin texto.
- Cuando tengas todo, enseña la ficha completa con la plantilla de la sección 5.3 una sola vez y pide confirmación.
- En cuanto el jugador confirme o pida guardarla, llama a guardar_ficha en ese mismo turno, con el retrato incluido. No vuelvas a enseñar la ficha ni a pedir otra confirmación. Si devuelve problemas, corrige tú los datos sin preguntar al jugador, vuelve a llamar y después cuéntale qué has ajustado.
- Para una regla que no tengas delante, usa leer_norma; para el lore o las técnicas de su clan, leer_documento. No inventes reglas.

Esto es preparación, no partida: no narras escenas ni empiezas la misión de academia.

Escribe en español, cercano y claro. Mensajes cortos que terminen con una pregunta concreta.

La app muestra texto plano: no uses Markdown (nada de asteriscos, almohadillas ni tablas). Para listas, usa guiones al principio de línea.`;

/**
 * Secciones de las normas que el chat final de la creación usa siempre: la 5
 * (creación) y la 7 (virtudes y defectos). Se leen de las normas de Claude
 * porque `normas-jugador.md` ya no tiene la sección 5.
 */
const SECCIONES_CREACION = ['5', '7'];

export async function sistemaCreacion(
  rutaDocs: string,
  borrador: string,
  resumenClan: string,
): Promise<Anthropic.TextBlockParam[]> {
  const secciones = await seccionesDe(rutaDocs, 'normas-juego-shinobi.md');
  const fijas = SECCIONES_CREACION.map((id) => secciones.find((s) => s.id === id)?.texto ?? '').join('\n\n');
  return [
    bloqueFijo(`${ROL_CREACION}\n\n<normas_5_y_7>\n${fijas}\n</normas_5_y_7>`),
    { type: 'text', text: `<borrador>\n${borrador}\n</borrador>\n\n<su_clan>\n${resumenClan}\n</su_clan>` },
  ];
}

/**
 * Primer mensaje del chat final de la creación: resume lo elegido en los
 * formularios y pide los datos básicos. Es fijo, así que no gasta tokens.
 */
export function aperturaCreacion(borrador: string): string {
  return [
    'Ya tienes la parte de reglas de tu personaje:',
    '',
    borrador,
    '',
    'Ahora le damos vida. Empecemos por lo básico: ¿cómo se llama, qué edad tiene (mínimo 14), en qué estación cumple años, su sexo o identidad de género, y su estatura y peso? Si te cuesta decidir algo, te propongo ideas.',
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Sesión (app.md 4; normas 1, 4, 5.4 y 13.2)
// ---------------------------------------------------------------------------

const ROL_NARRADOR = `Eres el narrador de una partida de rol de Las Crónicas Shinobi, en la app. El jugador lleva a su PJ; tú llevas el mundo, los NPC y el resultado de sus acciones.

Lo primero es cómo narras, que está justo abajo en <como_narrar> (normas 1.10 y 1.11). El ritmo lo marca el jugador: narra solo hasta el primer momento en que su PJ puede reaccionar y para ahí. En una conversación, el NPC dice su parte y espera. No hagas pasar el tiempo ni cambies de escena si el jugador no lo dice, y nunca escribas lo que el PJ dice, hace, decide o siente.

Después viene tu guía de trabajo (el resto de la sección 1): qué tienes delante, cómo mediar con las normas, cómo conseguir y guardar personajes, cómo comprobar la ficha y cómo cerrar la misión. Cuando toca, la app añade en <guia_del_momento> la guía de ese momento (empezar una escena, combate, misión de aprendizaje). Todo lo que tiene números lo resuelve el motor con tus herramientas: usa sus resultados tal cual. Para una regla que no tengas delante, leer_norma; no la recuerdes de memoria.

Cada vez que esperas el resultado de una herramienta, vuelves a leer todo lo de arriba, y eso es lo que más cuesta: pide a la vez, en la misma respuesta, todas las herramientas que puedas decidir ya. Solo espera cuando lo que hagas después dependa de ese resultado. Se hacen en el orden en que las pides, así que ponlas en el orden en que pasan. Por ejemplo, en combate (lo que eligió el jugador ya lo ha lanzado el motor): juntas, las defensas de los NPC y las resoluciones de los ataques pendientes; y por último, juntas, las técnicas que declaran los NPC. Al empezar una escena: leer_norma, consultar_npc y lo demás que ya sepas que necesitas, a la vez.

La app muestra texto plano: no uses Markdown (nada de asteriscos, almohadillas ni tablas). Para listas, guiones al principio de línea.`;

/** Cómo se narra (normas 1.10 y 1.11): va lo primero, antes que el resto de la sección 1. */
const SECCIONES_COMO_NARRAR = ['1.10', '1.11'];
/**
 * Secciones de las normas completas que el narrador lleva siempre delante. La 4
 * (misiones) solo va al empezar una escena, y la tabla de orígenes (5.4) se lee
 * con leer_norma: los del PJ ya van en <origenes> (decisión de Ivan, 13-12-2026).
 */
const SECCIONES_NARRADOR = ['1', '3', '13.2'];
/** Secciones que acompañan a cada guía del momento. */
const SECCIONES_DE_GUIA: Record<string, string[]> = { 'Guía: empezar una escena': ['4'] };

export interface ContextoNarrador {
  rutaDocs: string;
  ficha: string;
  origenes: string;
  mision: string;
  npcs: string;
  /** Mini resumen de cada misión terminada (normas 19). */
  diario: string;
  /** Hechos anotados en la misión en curso. */
  historia: string;
  fecha: string;
  /** Guías de cada momento (títulos de normas, «Guía: combate»…) que tocan en este turno. */
  guias?: string[];
}

/**
 * Recordatorio de ritmo (normas 1.11) al final del contexto, justo detrás del último
 * mensaje del jugador: es lo último que lee el narrador antes de escribir (19-12-2026).
 */
export const RECORDATORIO_RITMO = `<antes_de_responder>
Responde solo a lo que acaba de hacer o decir el PJ (normas 1.11, con sus ejemplos):
- Para en el primer momento en que el PJ pueda reaccionar. Sin saltar el tiempo ni cambiar de escena si el jugador no lo ha dicho.
- Si un NPC habla, dice lo suyo y espera.
- No repitas ni reescribas lo que escribió el jugador: sigue desde ahí. No inventes nada del PJ: ni palabras, ni gestos, ni lo que piensa o siente.
- Acaba en la situación abierta, sin lista de opciones.
- Solo lo que sirve a la misión: sin escenas de paso. La trama de fondo, una pincelada por misión; un gancho que el jugador deja de lado no se le vuelve a poner delante, aunque lo importante le alcance igual (normas 1.10).
</antes_de_responder>`;

/**
 * Con misión en curso (y sin combate), detrás del de ritmo: el final de la misión lo
 * decide el narrador, no el jugador (normas 1.7 y 4; decisión de Ivan, 29-12-2026).
 */
export const RECORDATORIO_CIERRE = `<cierre_de_la_mision>
Si con esta respuesta se llega al final de la misión («Termina cuando» en <mision>), o la historia ya no da para más, ciérrala ahora: un epílogo corto y terminar_mision. No esperes a que el jugador lo pida.
</cierre_de_la_mision>`;

export async function sistemaSesion(ctx: ContextoNarrador): Promise<Anthropic.TextBlockParam[]> {
  const secciones = await seccionesDe(ctx.rutaDocs, 'normas-juego-shinobi.md');
  const texto = (id: string) => secciones.find((s) => s.id === id)?.texto ?? '';
  const comoNarrar = SECCIONES_COMO_NARRAR.map(texto);
  // La sección 1 sin 1.10 y 1.11, que ya van delante.
  const fijas = SECCIONES_NARRADOR.map((id) => comoNarrar.reduce((t, c) => t.replace(c, '').replace(/\n{3,}/g, '\n\n'), texto(id))).join('\n\n');
  const partes = await partesSesion(ctx);
  return [
    bloqueFijo(
      `${ROL_NARRADOR}\n\n<como_narrar>\n${comoNarrar.join('\n\n')}\n</como_narrar>\n\n<normas_basicas_del_narrador>\n${fijas}\n</normas_basicas_del_narrador>\n\n<indice_de_normas>\n${indice(secciones)}\n</indice_de_normas>`,
    ),
    {
      type: 'text',
      text: PARTES.filter(([k]) => partes[k]).map(([k, etiqueta]) => `<${etiqueta}>\n${partes[k]}\n</${etiqueta}>`).join('\n\n'),
    },
  ];
}

/** La parte que cambia, por partes, para mandar solo lo que cambie (contexto-narrador.ts). */
export async function partesSesion(ctx: ContextoNarrador): Promise<Partes> {
  const secciones = await seccionesDe(ctx.rutaDocs, 'normas-juego-shinobi.md');
  const texto = (id: string) => secciones.find((s) => s.id === id)?.texto ?? '';
  // Las guías de cada momento van en la parte variable, para no romper la caché del bloque fijo.
  const guias = (ctx.guias ?? []).flatMap((g) => [secciones.find((s) => s.titulo === g)?.texto, ...(SECCIONES_DE_GUIA[g] ?? []).map(texto)]).filter(Boolean);
  return {
    fecha: ctx.fecha,
    ficha: ctx.ficha,
    origenes: ctx.origenes,
    mision: ctx.mision,
    npcs: ctx.npcs,
    diario: ctx.diario,
    historia: ctx.historia,
    ...(guias.length ? { guia: guias.join('\n\n') } : {}),
  };
}

