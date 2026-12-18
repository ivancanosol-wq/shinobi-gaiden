import type Anthropic from '@anthropic-ai/sdk';
import type { ModoChat } from '@prisma/client';

import { ErrorNarrador, MODELO, MODELO_CONSULTAS, MODELO_CREACION, type Herramienta, type Narrador, type PeticionNarrador } from './claude.js';
import { opcionesCreacion, textoBorrador } from './creacion.js';
import type { Datos, MensajeChat, PartidaCargada } from './datos.js';
import { textoFicha } from './ficha-texto.js';
import { pasivasDelPJ, textoPasivas } from './pasivas.js';
import { gastoMicro } from './gasto.js';
import { leerDocumento, leerNorma, leerTecnica } from './herramientas/documentos.js';
import { comprobarBorrador, guardarFicha } from './herramientas/ficha.js';
import { buscarSeccion, seccionesDe } from './documentos.js';
import type { DatosSesion, EntradaDiario } from './datos-sesion.js';
import { diarioParaNarrador, pedidoAntecedentes, tocaRehacerAntecedentes, type Antecedentes, type MisionDiario } from './memoria.js';
import { herramientasSesion, RANGO_MOTOR, type RespuestaEnCurso } from './herramientas/sesion.js';
import { cerrarAlTerminar } from './herramientas/combate.js';
import { aperturaCreacion, sistemaCreacion, sistemaFicha, sistemaNormas, sistemaSesion } from './prompts.js';
import { calcularEstado } from './estado.js';
import { estadoCombate, textoObjetivo, textoSecuelas, tieneCuracion, type Secuelas, tratoPorVinculo, type Combate, type ObjetivoAprendizaje } from '@shinobi/motor';

/**
 * Un turno de chat: monta el prompt del modo, llama a Claude y guarda el
 * mensaje del jugador y la respuesta juntos (si Claude falla, no se guarda nada
 * y el jugador puede reenviar).
 */

/** Mensajes de la sesión que ve el chat de Normas para dudas sobre lo ocurrido. */
const MENSAJES_DE_SESION_EN_NORMAS = 30;

/** Modos que ya hablan con Claude. Los demás contestan 503. */
/** La Tienda no tiene chat: es automática, sin IA (decisión del usuario, 6-12-2026). */
export const MODOS_CONECTADOS = ['NORMAS', 'FICHA', 'CREACION', 'SESION', 'APRENDIZAJE'] as const;


/** Modelo del narrador: Opus 5.5, elegido por Ivan tras compararlo con Sonnet (04-12-2026). */
export const MODELO_SESION = MODELO;
/** Mensajes de la sesión que se mandan a Claude; lo anterior está resumido en la memoria (<historia>). */
// 20 (antes 40) por decisión de Ivan, 13-12-2026: menos mensajes largos que imitar.
const MENSAJES_DE_SESION = 20;
/** Lo que recibe el narrador cuando el jugador pulsa «Entrar a la sesión» sin escribir nada. */
export const ORDEN_DE_INICIO = '(El jugador entra en la sesión. Empieza una historia nueva: abre la escena.)';
/** Lo que recibe el narrador al empezar una misión de aprendizaje elegida en el formulario. */
/** Reintento tras una apertura que falló cuando la misión ya estaba empezada. */
export const ORDEN_DE_REAPERTURA = '(El jugador entra en la sesión. La misión ya está empezada pero aún no has abierto la escena: ábrela ahora, sin volver a empezar la misión.)';
export const ORDEN_DE_APRENDIZAJE = '(El jugador empieza la misión de aprendizaje que ha elegido. Abre la escena del entrenamiento.)';
export type ModoConectado = (typeof MODOS_CONECTADOS)[number];

export function estaConectado(modo: string): modo is ModoConectado {
  return (MODOS_CONECTADOS as readonly string[]).includes(modo);
}

export interface ContextoTurno {
  datos: Datos;
  narrador: Narrador;
  rutaDocs: string;
  partida: PartidaCargada;
  /** Para apuntar el gasto del jugador. */
  jugadorId: string;
  /** Solo la Sesión: misión, NPC y memoria de la partida. */
  sesion?: DatosSesion;
}

/** Ficha en texto con sus pasivas ya calculadas por el motor. */
async function fichaConPasivas(f: NonNullable<PartidaCargada['ficha']>, ctx: ContextoTurno): Promise<string> {
  const pasivas = await pasivasDelPJ(f, ctx.rutaDocs);
  return `${textoFicha(f, ctx.partida)}\n\nPasivas (números calculados por el motor con sus atributos; tú decides si la escena cumple la condición):\n${textoPasivas(pasivas)}`;
}

/** El historial guardado pasa a la API como turnos de jugador y de Claude. */
export function historialParaClaude(
  previos: MensajeChat[],
  nuevo: string,
): Anthropic.MessageParam[] {
  const turnos: Anthropic.MessageParam[] = [];
  for (const m of previos) {
    if (m.autor === 'SISTEMA') continue;
    const role = m.autor === 'JUGADOR' ? 'user' : 'assistant';
    const ultimo = turnos.at(-1);
    // La API pide turnos alternos: dos seguidos del mismo autor se juntan.
    if (ultimo && ultimo.role === role && typeof ultimo.content === 'string') {
      ultimo.content += `\n\n${m.contenido}`;
    } else {
      turnos.push({ role, content: m.contenido });
    }
  }
  // La API pide que la conversación empiece por el jugador. Si empieza Claude
  // (la apertura de Creación), se pone delante un turno que la presenta.
  if (turnos[0]?.role === 'assistant') {
    turnos.unshift({ role: 'user', content: '(El jugador abre este chat.)' });
  }
  const ultimo = turnos.at(-1);
  if (ultimo?.role === 'user' && typeof ultimo.content === 'string') {
    ultimo.content += `\n\n${nuevo}`;
  } else {
    turnos.push({ role: 'user', content: nuevo });
  }
  return turnos;
}

/** El borrador de la creación en texto, o null si el jugador no ha terminado los formularios. */
async function borradorEnTexto(ctx: Omit<ContextoTurno, 'narrador' | 'jugadorId'>) {
  const b = ctx.partida.borradorCreacion;
  if (!b) return null;
  const { resumen } = await comprobarBorrador(b, ctx.rutaDocs);
  if (!resumen) return null;
  const texto = textoBorrador(b, resumen, await opcionesCreacion(ctx.rutaDocs));
  const clan = buscarSeccion(await seccionesDe(ctx.rutaDocs, 'resumen-clanes.md'), resumen.clan)?.texto ?? resumen.clan;
  return { texto, clan };
}

/**
 * Al abrir un chat vacío, Claude habla primero si el modo lo pide: el chat
 * final de la creación empieza resumiendo el borrador (app.md 3). Devuelve el historial.
 */
export async function abrirChat(
  ctx: Omit<ContextoTurno, 'narrador' | 'jugadorId'>,
  modo: ModoChat,
): Promise<MensajeChat[]> {
  const mensajes = await ctx.datos.mensajes(ctx.partida.id, modo);
  if (mensajes.length === 0 && modo === 'CREACION' && !ctx.partida.ficha) {
    const borrador = await borradorEnTexto(ctx);
    // Sin borrador, la app enseña antes los formularios.
    if (!borrador) return [];
    return ctx.datos.guardarMensajes(ctx.partida.id, 'CREACION', [
      { autor: 'CLAUDE', contenido: aperturaCreacion(borrador.texto) },
    ]);
  }
  return mensajes;
}

async function peticionNormas(ctx: ContextoTurno, previos: MensajeChat[], contenido: string): Promise<PeticionNarrador> {
  const sesion = await ctx.datos.mensajes(ctx.partida.id, 'SESION');
  const sistema = await sistemaNormas({
    rutaDocs: ctx.rutaDocs,
    ficha: ctx.partida.ficha ? textoFicha(ctx.partida.ficha, ctx.partida) : null,
    ultimaSesion: sesion.filter((m) => m.autor !== 'SISTEMA').slice(-MENSAJES_DE_SESION_EN_NORMAS),
  });
  return { sistema, mensajes: historialParaClaude(previos, contenido), modelo: MODELO_CONSULTAS };
}

/** Mensajes del chat de Ficha que se mandan a Claude: son consultas sueltas. */
const MENSAJES_DE_FICHA = 20;

async function peticionFicha(ctx: ContextoTurno, previos: MensajeChat[], contenido: string): Promise<PeticionNarrador> {
  const f = ctx.partida.ficha;
  if (!f) throw new ErrorNarrador(409, 'Primero crea tu personaje');
  const estado = calcularEstado(ctx.partida);
  const p = ((f as { pendientes?: unknown }).pendientes ?? {}) as Record<string, unknown>;
  const n = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const progreso = [
    estado.puntosSinRepartir
      ? `Puntos sin repartir: ${n(p.atributo)} de atributos, ${n(p.cuerpo)} de cuerpo, ${n(p.ramaGratis)} niveles de rama gratis y ${n(p.mejoraSuelta)} mejoras sueltas (se reparten con «Repartir ahora»).`
      : 'No tiene puntos sin repartir.',
    estado.misionActiva ? 'Tiene una misión en curso.' : 'No tiene ninguna misión en curso.',
    estado.puedeAprender
      ? 'Ya puede hacer una misión de aprendizaje.'
      : estado.misionesParaAprender > 0
        ? `Le ${estado.misionesParaAprender === 1 ? 'falta 1 misión normal' : `faltan ${estado.misionesParaAprender} misiones normales`} para la siguiente misión de aprendizaje.`
        : 'Ahora no puede hacer una misión de aprendizaje.',
  ].join('\n');
  return {
    sistema: await sistemaFicha({ rutaDocs: ctx.rutaDocs, ficha: await fichaConPasivas(f, ctx), progreso }),
    mensajes: historialParaClaude(previos.slice(-MENSAJES_DE_FICHA), contenido),
    modelo: MODELO_CONSULTAS,
    herramientas: [leerNorma(ctx.rutaDocs), leerDocumento(ctx.rutaDocs), leerTecnica(ctx.rutaDocs)],
  };
}

async function peticionCreacion(ctx: ContextoTurno, previos: MensajeChat[], contenido: string): Promise<PeticionNarrador> {
  if (ctx.partida.ficha) throw new ErrorNarrador(409, 'Tu personaje ya está creado');
  const borrador = await borradorEnTexto(ctx);
  if (!borrador) throw new ErrorNarrador(409, 'Termina antes los pasos de la creación');
  let guardada = false;
  return {
    sistema: await sistemaCreacion(ctx.rutaDocs, borrador.texto, borrador.clan),
    mensajes: historialParaClaude(previos, contenido),
    modelo: MODELO_CREACION,
    herramientas: [
      leerNorma(ctx.rutaDocs),
      leerDocumento(ctx.rutaDocs),
      guardarFicha({
        datos: {
          ...ctx.datos,
          guardarFicha: async (id, ficha) => {
            await ctx.datos.guardarFicha(id, ficha);
            guardada = true;
          },
        },
        rutaDocs: ctx.rutaDocs,
        partidaId: ctx.partida.id,
        borrador: () => ctx.partida.borradorCreacion,
        yaTieneFicha: () => guardada || ctx.partida.ficha !== null,
      }),
    ],
  };
}

/** Texto de la misión de aprendizaje para el narrador (normas 11). */
function textoAprendizaje(m: { rangoInicial: string; rangoFinal: string | null; objetivoAprendizaje?: Record<string, unknown> | null }): string {
  const o = (m.objetivoAprendizaje ?? {}) as ObjetivoAprendizaje & { maestro?: { nombre?: string | null; papel?: string } | null };
  const rango = m.rangoFinal ?? m.rangoInicial;
  return [
    `En curso: misión de aprendizaje, rango ${rango}${rango === 'E' ? ' (entrenamiento, sin peligro)' : ''}. El rango lo fija la tabla de normas 11 y no se cambia.`,
    `Lo que aprende si aprueba (lo eligió el jugador; el motor lo apunta en la ficha al cerrar con éxito): ${textoObjetivo(o)}.`,
    o.maestro?.nombre ? `Maestro obligatorio en el equipo: ${o.maestro.nombre} (${o.maestro.papel === 'titular_pacto' ? 'titular del pacto' : 'maestro de clan'}, normas 11).` : 'No hace falta maestro: entrena por su cuenta, aunque un NPC puede aparecer si la historia lo pide.',
    'Narra el entrenamiento con la dificultad real de su rango y que el aprendizaje se gane con lo que hace el PJ. Consume 30 días del mundo (el motor avanza la fecha al cerrarla). Al acabar, terminar_mision con «exito» o «fracaso» (si fracasa no aprende nada).',
  ].join('\n');
}

async function peticionAprendizaje(ctx: ContextoTurno, previos: MensajeChat[], contenido: string): Promise<PeticionNarrador> {
  return peticionSesion(ctx, previos, contenido, 'APRENDIZAJE');
}

function misionDelDiario(d: EntradaDiario): MisionDiario {
  const titulo = d.tipo === 'ACADEMIA' ? 'misión de academia' : d.tipo === 'APRENDIZAJE' ? `misión de aprendizaje ${d.rangoFinal}` : `misión ${d.rangoFinal}`;
  return { titulo, fechaMundo: d.recompensa.fechaMundo, resultado: d.resultado.toLowerCase(), resumen: d.resumen, notasSecretas: d.notasSecretas };
}

/** Junta las misiones viejas en un párrafo con una llamada barata a Claude y lo guarda. */
async function rehacerAntecedentes(ctx: ContextoTurno, diario: MisionDiario[], previos: Antecedentes | null): Promise<Antecedentes | null> {
  const { texto, hasta } = pedidoAntecedentes(diario, previos);
  try {
    const r = await ctx.narrador({
      modelo: MODELO_CONSULTAS,
      sistema: [
        {
          type: 'text',
          text: 'Eres el narrador de una partida de rol de Shinobi y llevas tu propia memoria. Junta los antecedentes que ya tenías y las misiones nuevas en un solo párrafo de 6 a 10 frases: lo que sigue importando para la historia (relaciones, promesas, deudas, enemigos, secretos y ganchos abiertos, cambios del PJ). Deja fuera lo que ya no tiene consecuencias. Puedes incluir secretos: solo lo lees tú. Texto plano, en español, sin introducción.',
        },
      ],
      mensajes: [{ role: 'user', content: texto }],
    });
    await ctx.datos.sumarGasto(ctx.jugadorId, gastoMicro(r.modelo ?? MODELO_CONSULTAS, r.uso));
    await ctx.sesion!.guardarAntecedentes(ctx.partida.id, r.texto, hasta);
    return { texto: r.texto, hasta };
  } catch (error) {
    // Si falla, se sigue con lo que había: las misiones viejas salen en una línea.
    if (error instanceof ErrorNarrador) return previos;
    throw error;
  }
}

/**
 * Guías de cada momento (normas, detrás de la sección 1; petición de Ivan,
 * 10-12-2026): solo van en el prompt cuando tocan.
 */
export function guiasDelMomento(
  m: { tipo: string; estado: Record<string, unknown> } | null | undefined,
  contenido: string,
  modo: 'SESION' | 'APRENDIZAJE',
): string[] {
  const guias: string[] = [];
  if (!m || contenido === ORDEN_DE_INICIO || contenido === ORDEN_DE_APRENDIZAJE) guias.push('Guía: empezar una escena');
  if (modo === 'APRENDIZAJE') guias.push('Guía: misión de aprendizaje');
  if (m?.estado.combate) guias.push('Guía: combate');
  return guias;
}

async function peticionSesion(
  ctx: ContextoTurno,
  previos: MensajeChat[],
  contenido: string,
  modo: 'SESION' | 'APRENDIZAJE' = 'SESION',
): Promise<PeticionNarrador> {
  const f = ctx.partida.ficha;
  if (!f) throw new ErrorNarrador(409, 'Primero crea tu personaje');
  if (!ctx.sesion) throw new Error('Falta el acceso a los datos de la sesión');
  const estado = await ctx.sesion.contexto(ctx.partida.id);
  const diario = estado.diario.map(misionDelDiario);
  estado.antecedentes ??= null;
  // Cada cinco misiones viejas, Claude (Haiku) las junta en el párrafo de antecedentes.
  if (tocaRehacerAntecedentes(diario.length, estado.antecedentes ?? null)) {
    estado.antecedentes = await rehacerAntecedentes(ctx, diario, estado.antecedentes ?? null);
  }
  const datos = (f.datos ?? {}) as { origenes?: { bloque: string; nombre: string; significado: string; gancho?: string }[] };
  const m = estado.mision;
  // La misión de aprendizaje va en su propia pantalla (app.md 5).
  if (modo === 'SESION' && m?.tipo === 'APRENDIZAJE') {
    throw new ErrorNarrador(409, 'Tienes una misión de aprendizaje en curso: síguela en «Misión de aprendizaje».');
  }
  if (modo === 'APRENDIZAJE' && m?.tipo !== 'APRENDIZAJE') {
    throw new ErrorNarrador(409, 'Primero elige qué quieres aprender en «Misión de aprendizaje».');
  }
  const sistema = await sistemaSesion({
    rutaDocs: ctx.rutaDocs,
    fecha: `día ${ctx.partida.diaMundo}, ${ctx.partida.estacionMundo.toLowerCase()}, año ${ctx.partida.anioMundo}`,
    ficha: await fichaConPasivas(f, ctx),
    origenes: (datos.origenes ?? []).map((o) => `- ${o.bloque}: ${o.nombre}. ${o.significado}${o.gancho ? ` Gancho secreto: ${o.gancho}` : ''}`).join('\n') || 'Sin orígenes.',
    mision: m
      ? (m.tipo === 'APRENDIZAJE'
          ? textoAprendizaje(m)
          : `En curso: ${m.tipo === 'ACADEMIA' ? 'misión de academia' : 'misión normal'}, rango ${m.rangoFinal ?? m.rangoInicial}.`) +
        (m.estado.combate ? `\n${textoCombateParaNarrador(m.estado.combate as Combate)}` : '') +
        (!m.estado.combate && m.estado.secuelasPJ ? `\nEl PJ sigue con ${textoSecuelas(m.estado.secuelasPJ as Secuelas)} de un combate anterior (normas 13.10).` : '')
      : `No hay misión en curso. El PJ es de rango ${RANGO_MOTOR[(f as { rango: keyof typeof RANGO_MOTOR }).rango]}.`,
    npcs:
      estado.npcs
        // Solo quién es y cómo trata al PJ; la ficha completa se pide con consultar_npc.
        .map((n) => `- ${n.nombre} (${n.papel}, ${n.rango}, ${n.estado}). Vínculo ${n.vinculo}: ${tratoPorVinculo(n.vinculo)}.`)
        .join('\n') || 'Todavía ninguno.',
    // Memoria que envejece: la última misión entera, las 4 anteriores en una línea, el resto en antecedentes.
    diario: diarioParaNarrador(diario, estado.antecedentes ?? null),
    historia: estado.historia.map((h) => `- ${h.fechaMundo}: ${h.resumen}`).join('\n') || 'Nada anotado todavía en esta misión.',
    guias: guiasDelMomento(m, contenido, modo),
  });
  // Turnos por el motor (Ivan, 18-12-2026): si ya había combate, en esta respuesta se cierra un turno.
  const respuesta: RespuestaEnCurso = { id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, cerrar: Boolean(m?.estado.combate), cerrado: false };
  const ctxHerramientas = { sesion: ctx.sesion, partida: ctx.partida, estado, rutaDocs: ctx.rutaDocs, respuesta };
  const todas = [
    ...herramientasSesion(ctxHerramientas),
    leerNorma(ctx.rutaDocs, 'normas-juego-shinobi.md'),
    leerDocumento(ctx.rutaDocs, { narrador: true }),
    leerTecnica(ctx.rutaDocs),
  ];
  // estado.mision se actualiza dentro del turno (empezar_combate, terminar_combate).
  const faseDe = (): FaseNarrador => (estado.mision?.estado.combate ? 'combate' : 'fuera');
  return {
    sistema,
    mensajes: historialParaClaude(previos.slice(-MENSAJES_DE_SESION), contenido),
    modelo: MODELO_SESION,
    herramientas: herramientasNarrador(todas, faseDe(), hayCuracion(estado.mision), haySenjutsu(estado.mision), hayInvocacion(estado.mision)),
    // Al empezar o terminar un combate, las de la nueva fase llegan en la siguiente ronda del mismo turno;
    // aplicar_curacion, en cuanto alguien lanza una técnica que cura.
    herramientasTras: () => herramientasNarrador(todas, faseDe(), hayCuracion(estado.mision), haySenjutsu(estado.mision), hayInvocacion(estado.mision)),
    // Si el PJ gana la iniciativa, la respuesta acaba con «Empiezas tú» sin otra ronda de Claude.
    cortarTras: () => respuesta.corte ?? null,
    // El turno se cierra aunque ningún NPC declare nada; si falta algo, Claude lo arregla antes.
    antesDeTerminar: () => cerrarAlTerminar(ctxHerramientas),
  };
}

/**
 * El combate tal como lo lee el narrador (no se escribe en el chat: la app tiene su panel,
 * Ivan 18-12-2026): el estado, lo que pasó al cerrar el turno anterior y lo que espera la
 * reacción del jugador.
 */
export function textoCombateParaNarrador(c: Combate): string {
  const partes = [`Combate en curso, turno ${c.turno} (el motor lo cierra solo en tu respuesta):`, estadoCombate(c)];
  if (c.ultimoCierre?.avisos.length) partes.push(`Al cerrar el turno ${c.ultimoCierre.turno}: ${c.ultimoCierre.avisos.join(' ')}`);
  const pendientes = (c.pendientes ?? []).filter((p) => !p.resueltoContra.length);
  if (pendientes.length) {
    partes.push(
      `Ataques pendientes (resuélvelos ahora con la reacción que declara el jugador, antes de que los NPC declaren lo nuevo): ${pendientes.map((p) => `${p.tecnica.nombre} (${p.tecnica.id}) de ${p.atacante}`).join(', ')}.`,
    );
  }
  return partes.join('\n');
}

/**
 * Herramientas del narrador por fases (propuesta aceptada por Ivan, 12-12-2026).
 * La API admite como mucho 20 herramientas `strict` por petición, 24 parámetros
 * opcionales entre todas y una gramática compilada de tamaño limitado (con las
 * 27 a la vez contestaba 400 «compiled grammar is too large»). Así que el
 * narrador solo recibe las de su momento:
 * - fuera de combate, las de misión y empezar_combate, sin las de combate;
 * - en combate, las de combate, sin empezar ni cambiar la misión.
 * Cambian dentro del mismo turno (petición de Ivan, 12-12-2026): tras
 * empezar_combate, la siguiente ronda ya lleva las de combate, para resolver
 * en ese mismo mensaje la acción del jugador que lo empezó.
 */
export type FaseNarrador = 'fuera' | 'combate';

/** Solo existen dentro de un combate (enCombate en herramientas/combate.ts). */
const SOLO_COMBATE = new Set([
  'senjutsu',
  'huir_o_respirar',
  'resolver_ataque',
  'resistir_control',
  'desactivar_tecnica',
  'regenerar_chakra',
  'terminar_combate',
  'cambiar_tamano',
  'entablar_taijutsu',
  'invocacion',
]);
/** No tienen sentido con un combate en curso. */
const SOLO_FUERA = new Set(['empezar_combate', 'empezar_mision', 'cambiar_rango_mision', 'pasar_dias']);

/**
 * Van sin strict (claude.ts comprueba su entrada contra el esquema): las de
 * consulta, las de texto libre y las de esquema grande que no caben en la
 * gramática de su fase.
 */
export const SIN_STRICT: Record<FaseNarrador, Set<string>> = {
  fuera: new Set([
    'empezar_mision',
    'prueba_atributo',
    'cambiar_bingo',
    'pasar_dias',
    'leer_norma',
    'leer_documento',
    'leer_tecnica',
    'consultar_npc',
    'anotar_historia',
    'cambiar_rango_mision',
    'tirada_sigilo',
    'guardar_npc',
    'tecnica_npc',
    'cambiar_inventario',
  ]),
  combate: new Set([
    'prueba_atributo',
    'cambiar_vida_chakra',
    'leer_norma',
    'leer_documento',
    'leer_tecnica',
    'consultar_npc',
    'anotar_historia',
    'cambiar_inventario',
    'tirada_sigilo',
    'desactivar_tecnica',
    'terminar_combate',
    'terminar_mision',
    'guardar_npc',
    'cambiar_tamano',
    'entablar_taijutsu',
    'regenerar_chakra',
    'tecnica_npc',
  ]),
};
export const MAX_STRICT = 20;

/**
 * aplicar_curacion solo aparece cuando hay una cura que aplicar (idea de Ivan,
 * 13-12-2026): en combate, si la última técnica de alguien cura; fuera, si se
 * acaba de lanzar una técnica sanadora.
 */
export function hayCuracion(mision: { estado: Record<string, unknown> } | null | undefined): boolean {
  const c = mision?.estado.combate as Combate | undefined;
  if (c) return c.participantes.some((p) => p.ultima && tieneCuracion(p.ultima.efectos));
  return Boolean(mision?.estado.curacion);
}

/** La herramienta senjutsu solo aparece si alguien del combate tiene Senjutsu. */
export function haySenjutsu(mision: { estado: Record<string, unknown> } | null | undefined): boolean {
  const c = mision?.estado.combate as Combate | undefined;
  return Boolean(c?.participantes.some((p) => p.senjutsu));
}

/** La herramienta invocacion solo aparece si alguien del combate tiene pacto o ya hay una invocación. */
export function hayInvocacion(mision: { estado: Record<string, unknown> } | null | undefined): boolean {
  const c = mision?.estado.combate as Combate | undefined;
  return Boolean(c?.participantes.some((p) => p.pacto || p.invocador));
}

export function herramientasNarrador(lista: Herramienta[], fase: FaseNarrador = 'fuera', curacion = true, senjutsu = true, invocacion = true): Herramienta[] {
  const fuera = fase === 'combate' ? SOLO_FUERA : SOLO_COMBATE;
  return lista
    .filter(
      (h) =>
        !fuera.has(h.definicion.name) &&
        (curacion || h.definicion.name !== 'aplicar_curacion') &&
        (senjutsu || h.definicion.name !== 'senjutsu') &&
        (invocacion || h.definicion.name !== 'invocacion'),
    )
    .map((h) =>
      SIN_STRICT[fase].has(h.definicion.name) ? { ...h, definicion: { ...h.definicion, strict: false } } : h,
    );
}

const PETICIONES: Record<
  ModoConectado,
  (ctx: ContextoTurno, previos: MensajeChat[], contenido: string) => Promise<PeticionNarrador>
> = {
  NORMAS: peticionNormas,
  FICHA: peticionFicha,
  CREACION: peticionCreacion,
  SESION: (ctx, previos, contenido) => peticionSesion(ctx, previos, contenido),
  APRENDIZAJE: peticionAprendizaje,
};

export async function turno(
  ctx: ContextoTurno,
  modo: ModoConectado,
  contenido: string,
  /** true: el mensaje es la orden de inicio, no algo que escribió el jugador; no se guarda. */
  inicio = false,
): Promise<MensajeChat[]> {
  // Un turno a la vez por chat: si llega otro mientras el narrador contesta (doble toque,
  // reenvío tras un corte), no se gasta otro turno (petición de Ivan, 12-12-2026).
  const clave = `${ctx.partida.id}:${modo}`;
  if (EN_CURSO.has(clave)) throw new ErrorNarrador(409, 'El narrador todavía está contestando a tu mensaje anterior. Espera a su respuesta.');
  EN_CURSO.add(clave);
  try {
    const previos = await abrirChat(ctx, modo);
    if (!inicio && esRepetido(previos, contenido)) {
      throw new ErrorNarrador(409, 'Ese mensaje es igual que el anterior y el narrador ya lo contestó, así que no se ha enviado otra vez. Escribe lo que hace tu personaje ahora.');
    }
    return await turnoSinBloqueo(ctx, modo, contenido, inicio, previos);
  } finally {
    EN_CURSO.delete(clave);
  }
}

const EN_CURSO = new Set<string>();

/** El último mensaje del jugador es el mismo texto, ya contestado, y de hace menos de 10 minutos. */
export function esRepetido(previos: MensajeChat[], contenido: string): boolean {
  const igual = (t: string) => t.trim().replace(/\s+/g, ' ').toLowerCase();
  const visibles = previos.filter((m) => m.autor !== 'SISTEMA');
  const i = visibles.map((m) => m.autor).lastIndexOf('JUGADOR');
  if (i < 0 || igual(visibles[i]!.contenido) !== igual(contenido)) return false;
  const contestado = visibles.slice(i + 1).some((m) => m.autor === 'CLAUDE');
  const reciente = Date.now() - new Date(visibles[i]!.creadoEn).getTime() < 10 * 60 * 1000;
  return contestado && reciente;
}

async function turnoSinBloqueo(
  ctx: ContextoTurno,
  modo: ModoConectado,
  contenido: string,
  inicio: boolean,
  previos: MensajeChat[],
): Promise<MensajeChat[]> {
  const peticion = await PETICIONES[modo](ctx, previos, contenido);
  const respuesta = await ctx.narrador(peticion);
  // Lo que ha costado este turno, para enseñárselo al jugador en Ajustes.
  const micro = gastoMicro(respuesta.modelo ?? peticion.modelo ?? MODELO, respuesta.uso);
  await ctx.datos.sumarGasto(ctx.jugadorId, micro);
  return ctx.datos.guardarMensajes(ctx.partida.id, modo, [
    ...(inicio ? [] : [{ autor: 'JUGADOR' as const, contenido }]),
    {
      autor: 'CLAUDE',
      contenido: respuesta.texto,
      interno: { uso: respuesta.uso, gastoMicro: micro, ...(respuesta.llamadas?.length ? { llamadas: respuesta.llamadas } : {}) },
    },
  ]);
}

/**
 * Botón «Entrar a la sesión» (petición de Ivan, 01-12-2026): si no hay misión
 * en curso, el narrador abre una historia nueva sin que el jugador escriba nada.
 * Si ya hay una misión a medias, no hace nada y se sigue donde se dejó (app.md 4).
 */
export async function iniciarSesion(ctx: ContextoTurno): Promise<MensajeChat[]> {
  if (!ctx.partida.ficha) throw new ErrorNarrador(409, 'Primero crea tu personaje');
  if (ctx.partida.misionActiva) {
    // Si la apertura anterior falló después de empezar_mision, la misión quedó sin escena:
    // se abre ahora (petición de Ivan, 12-12-2026). Si no, la sesión sigue donde estaba.
    const mision = ctx.sesion ? (await ctx.sesion.contexto(ctx.partida.id)).mision : null;
    if (!mision?.estado.sinAbrir || !ctx.sesion) return [];
    const mensajes = await turno(ctx, 'SESION', ORDEN_DE_REAPERTURA, true);
    const { mision: sigue } = await ctx.sesion.contexto(ctx.partida.id);
    if (sigue?.id === mision.id) {
      const { sinAbrir: _, ...estado } = sigue.estado;
      await ctx.sesion.actualizarMision(mision.id, { estado });
    }
    return mensajes;
  }
  try {
    return await turno(ctx, 'SESION', ORDEN_DE_INICIO, true);
  } catch (error) {
    // Si el narrador llegó a empezar la misión antes de fallar, se marca para abrirla al reintentar.
    const mision = ctx.sesion ? (await ctx.sesion.contexto(ctx.partida.id).catch(() => null))?.mision : null;
    if (mision && ctx.sesion) await ctx.sesion.actualizarMision(mision.id, { estado: { ...mision.estado, sinAbrir: true } }).catch(() => {});
    throw error;
  }
}

/**
 * Al empezar la misión de aprendizaje (formulario de app.md 5), el narrador
 * abre la escena sin que el jugador escriba. Solo una vez por misión.
 */
export async function iniciarAprendizaje(ctx: ContextoTurno): Promise<MensajeChat[]> {
  if (!ctx.partida.ficha) throw new ErrorNarrador(409, 'Primero crea tu personaje');
  if (!ctx.sesion) throw new Error('Falta el acceso a los datos de la sesión');
  const { mision } = await ctx.sesion.contexto(ctx.partida.id);
  if (mision?.tipo !== 'APRENDIZAJE') throw new ErrorNarrador(409, 'Primero elige qué quieres aprender.');
  if (mision.estado.abierta) return [];
  const mensajes = await turno(ctx, 'APRENDIZAJE', ORDEN_DE_APRENDIZAJE, true);
  // Puede que el narrador haya cerrado ya la misión; si sigue, se marca abierta.
  const { mision: sigue } = await ctx.sesion.contexto(ctx.partida.id);
  if (sigue?.id === mision.id) await ctx.sesion.actualizarMision(mision.id, { estado: { ...sigue.estado, abierta: true } });
  return mensajes;
}
