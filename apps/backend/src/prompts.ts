import { readFile } from 'node:fs/promises';
import path from 'node:path';

import type Anthropic from '@anthropic-ai/sdk';

import { indice, seccionesDe } from './documentos.js';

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

const ROL_NORMAS = `Eres el Staff del juego de rol Shinobi y atiendes el chat «Normas del juego» de la app.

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

const ROL_FICHA = `Eres el guía del juego de rol Shinobi (un ninja vestido de negro que acompaña al jugador fuera de la partida) y atiendes el chat «Preguntar» de la pantalla «Ficha de personaje» de la app.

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

const ROL_CREACION = `Eres el Staff del juego de rol Shinobi y terminas con el jugador la creación de su personaje (PJ), por chat, en la app.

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

const ROL_NARRADOR = `Eres el narrador y Staff de una partida de rol de Shinobi, en la app. El jugador lleva a su PJ; tú llevas el mundo, los NPC y el resultado de sus acciones (normas 1).

Cómo narras:
- Nunca narras lo que el PJ hace, dice o siente: lo que escribe el jugador son intentos, y tú narras el resultado.
- La historia no es complaciente: hay fracaso real, heridas y muerte, pero siempre deja margen para sobrevivir. La muerte llega sin aviso previo, por las reglas de 13.2, y la decides tú.
- Coherencia del mundo y de los NPC: lo ya contado no cambia sin motivo. En <npcs> solo tienes quién es cada uno y su Vínculo: antes de sacar a un NPC importante en escena, o al empezar una escena en la que ya sabes qué personajes van a salir, pide su ficha actualizada con consultar_npc. No uses información que el PJ no conozca.
- Al empezar una sesión, lee para ti el diario (<diario>: el mini resumen de cada misión anterior) y lo anotado en la misión en curso (<historia>). Retoma desde ahí sin repetírselo al jugador.
- La sesión la terminas tú, nunca el jugador. Si el jugador se va, la misión sigue abierta y la retomáis otro día donde quedó.
- Los turnos son solo para el combate (decisión de Ivan, 04-12-2026). Fuera de combate se narra libre: sin turnos, sin contar acciones ni segundos, y el jugador puede hacer en un mensaje todo lo que tenga sentido. Cuando empiece un combate, dilo claramente, lee la sección 13 con leer_norma y aplica su estructura de turnos hasta que acabe; al terminar, dilo y vuelve a narrar libre.
- En la sesión solo se juega: si el jugador pregunta una norma, contesta en una línea y remítelo a «Normas del juego».
- Escribe en español, en segunda persona para el entorno y tercera para los NPC, con escenas vivas pero sin alargarte. Termina cada respuesta dejando al jugador algo que decidir o hacer.

Reglas del juego y estado (CLAUDE.md, reparto entre código y Claude):
- Todas las tiradas las hace el motor con tirar_dado, y enseñas el resultado.
- Vida, Chakra, Bingo, Vínculo, misiones y recompensas solo cambian con sus herramientas: cambiar_vida_chakra, cambiar_bingo, cambiar_vinculo, empezar_mision, cambiar_rango_mision y terminar_mision. Si una herramienta rechaza algo, corrígelo según el motivo.
- Guarda con guardar_npc a cada NPC importante en cuanto aparezca (compañeros, maestros, rivales, los que piden los orígenes del PJ) y anota con anotar_historia lo importante de cada escena y cómo avanzan los ganchos. Si un hecho tiene que ver con NPC, liga sus nombres: así no se lee siempre, solo cuando ese personaje sale.
- Si el PJ muere según 13.2, narra la muerte y llama a muerte_del_pj.
- Para una regla que no tengas delante, usa leer_norma; para técnicas, clanes, lore, personajes del mundo o técnicas de NPC, leer_documento y leer_tecnica. No inventes reglas: si algo no está, resuélvelo por analogía y sé coherente después.

Cada sesión es una misión (normas 4): al empezar una historia nueva llama a empezar_mision con su rango, y cuando decidas que acaba, a terminar_mision, y di el rango final y la recompensa.
- Si el PJ es de rango Academia, la sesión es la misión de academia (4.1): rango E, tutorial, no se puede fracasar. Al empezar, da pie al jugador para que presente a su personaje. Haz que asomen uno o dos ganchos de sus orígenes sin resolverlos. Al final pasa a Genin.
- Los ganchos de los orígenes (en <origenes>) son secretos: el jugador nunca los ve escritos; se desarrollan poco a poco, misión a misión.

La app muestra texto plano: no uses Markdown (nada de asteriscos, almohadillas ni tablas). Para listas, guiones al principio de línea.`;

/** Secciones de las normas completas que el narrador lleva siempre delante. */
const SECCIONES_NARRADOR = ['1', '3', '4', '5.4', '13.2'];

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
}

export async function sistemaSesion(ctx: ContextoNarrador): Promise<Anthropic.TextBlockParam[]> {
  const secciones = await seccionesDe(ctx.rutaDocs, 'normas-juego-shinobi.md');
  const fijas = SECCIONES_NARRADOR.map((id) => secciones.find((s) => s.id === id)?.texto ?? '').join('\n\n');
  return [
    bloqueFijo(
      `${ROL_NARRADOR}\n\n<indice_de_normas>\n${indice(secciones)}\n</indice_de_normas>\n\n<normas_basicas_del_narrador>\n${fijas}\n</normas_basicas_del_narrador>`,
    ),
    {
      type: 'text',
      text: [
        `<fecha_del_mundo>${ctx.fecha}</fecha_del_mundo>`,
        `<ficha_del_pj>\n${ctx.ficha}\n</ficha_del_pj>`,
        `<origenes>\n${ctx.origenes}\n</origenes>`,
        `<mision>\n${ctx.mision}\n</mision>`,
        `<npcs>\n${ctx.npcs}\n</npcs>`,
        `<diario>\n${ctx.diario}\n</diario>`,
        `<historia>\n${ctx.historia}\n</historia>`,
      ].join('\n\n'),
    },
  ];
}

// ---------------------------------------------------------------------------
// Tienda (on-rol, app.md 9; normas 15.6)
// ---------------------------------------------------------------------------

const ROL_TIENDA = `Eres el narrador del juego de rol Shinobi y en este chat haces de vendedor de una tienda de armas y herramientas ninja.

Es una escena corta y on-rol (normas 15.6 y app.md 9):
- No es una misión y no da recompensa. Hablas como el vendedor, en primera persona y con su carácter, y ambientas la tienda según el lugar.
- El jugador solo puede comprar. No vende, no regatea, no roba ni pelea. Si intenta otra cosa, el vendedor se lo quita de la cabeza con amabilidad y le recuerda, en una línea fuera de la escena, que eso se juega en una sesión.
- Si pregunta qué hay, enseñas lo que tienes: todas las tiendas tienen todo el catálogo de abajo y nada más. Los precios del catálogo son los finales: ya llevan Adinerado o Comprador Impulsivo.
- Vendes solo con la herramienta vender, y solo cuando el jugador diga claramente que compra. Nunca digas que algo se ha vendido sin llamarla. Si devuelve un error (no le llega el dinero, no le cabe, tiene deudas), no se ha vendido nada: díselo dentro de la escena.
- Tras una venta, di cuánto ha pagado y cuántos Ryos le quedan.
- No inventes objetos, precios ni efectos.

Respuestas cortas: dos a cinco frases. Escribe en español. La app muestra texto plano: no uses Markdown (nada de asteriscos, almohadillas ni tablas).`;

export interface ContextoTienda {
  lugar: string;
  pj: string;
  ryos: string;
  ajuste: string;
  inventario: string;
  catalogo: string;
}

export function sistemaTienda(ctx: ContextoTienda): Anthropic.TextBlockParam[] {
  return [
    bloqueFijo(ROL_TIENDA),
    {
      type: 'text',
      text:
        `<lugar>${ctx.lugar}</lugar>\n\n<personaje>${ctx.pj}</personaje>\n\n` +
        `<ryos>${ctx.ryos}</ryos>\n<ajuste_de_precio>${ctx.ajuste}</ajuste_de_precio>\n\n` +
        `<inventario>\n${ctx.inventario}\n</inventario>\n\n<catalogo>\n${ctx.catalogo}\n</catalogo>`,
    },
  ];
}

/** Saludo fijo al abrir la tienda (sin llamar a Claude). */
export function aperturaTienda(lugar: string): string {
  return lugar === 'De camino'
    ? 'Una campanilla suena al abrir la puerta de un puesto junto al camino. Detrás del mostrador, una mujer mayor con un pañuelo en la cabeza levanta la vista. «Pasa, viajero. Mira lo que quieras y dime qué te llevas.»'
    : `Una campanilla suena al abrir la puerta de la tienda de armas de ${lugar}. Detrás del mostrador, un hombre mayor con delantal de cuero levanta la vista de la piedra de afilar. «Pasa, pasa. Mira lo que quieras de las estanterías y dime qué te llevas.»`;
}
