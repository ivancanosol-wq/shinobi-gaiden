import type Anthropic from '@anthropic-ai/sdk';
import type { ModoChat } from '@prisma/client';

import { ErrorHerramienta, ErrorNarrador, MODELO, MODELO_CONSULTAS, MODELO_CREACION, type Herramienta, type Narrador, type PeticionNarrador } from './claude.js';
import { opcionesCreacion, textoBorrador } from './creacion.js';
import type { Datos, MensajeChat, PartidaCargada } from './datos.js';
import { textoFicha } from './ficha-texto.js';
import { pasivasDelPJ, textoPasivas } from './pasivas.js';
import { gastoMicro } from './gasto.js';
import { olvidarCache, vigilarCache } from './cache-viva.js';
import { contextoNuevo, loQueSabe, type Enviado, type Partes } from './contexto-narrador.js';
import { CABECERA_ESCENA, lineasDeNpc, npcsNombrados, npcsYaEnEscena } from './npcs-escena.js';
import { leerDocumento, leerNorma, leerTecnica } from './herramientas/documentos.js';
import { comprobarBorrador, guardarFicha } from './herramientas/ficha.js';
import { buscarSeccion, seccionesDe } from './documentos.js';
import type { ContextoSesion, DatosSesion, EntradaDiario, NpcSesion } from './datos-sesion.js';
import { diarioParaNarrador, hechosParaNarrador, pedidoAntecedentes, tocaRehacerAntecedentes, type Antecedentes, type MisionDiario } from './memoria.js';
import { sinIngles } from './sin-ingles.js';
import { guardarNotas, herramientasSesion, RANGO_MOTOR, type RespuestaEnCurso } from './herramientas/sesion.js';
import { cerrarAlTerminar } from './herramientas/combate.js';
import { declararTurno, herramientaDeclararRivales, textoDeclarar, textoTurnoJugado } from './segundo-a-segundo.js';
import { jugarTurnoDelPJ, textoTurnoDelPJ } from './turno-pj.js';
import { academiaDe, enLeccion, faseParaNarrador, herramientaEmpezarExamen, responderLeccion } from './leccion.js';
import { aperturaCreacion, partesSesion, RECORDATORIO_RITMO, RECORDATORIO_CIERRE, sistemaCreacion, sistemaFicha, sistemaNormas, sistemaSesion } from './prompts.js';
import { calcularEstado } from './estado.js';
import {
  cerrarConversacion,
  conversacionDe,
  herramientaEmpezarConversacion,
  MAX_REPLICAS,
  notaParaNarrador,
  peticionConversacion,
  type ConversacionTerminada,
} from './conversacion.js';
import { describirEscenario, describirClima, describirPlan, describirForcejeo, juntosCon, declaraDespues, enGuardia, ordenAlDeclarar, porSegundos, describirTrayectoria, faltanEnCamino, estadoCombate, textoObjetivo, textoSecuelas, type Secuelas, tratoPorVinculo, type Combate, type LanzaPlan, type ObjetivoAprendizaje, type PlanDeNpc, type ReaccionPlan } from '@shinobi/motor';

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
/**
 * Mensajes de la sesión que se mandan a Claude; lo anterior está resumido en la memoria (<historia>).
 * Unos 20 (antes 40) por decisión de Ivan, 13-12-2026: menos mensajes largos que imitar.
 * El recorte va por bloques y no de uno en uno: si cada turno se cae
 * el mensaje más antiguo, cambia el principio de la conversación y la caché se escribe entera
 * otra vez (18-12-2026). Bloques de 24 (entre 15 y 38 mensajes; Ivan, 1-1-2027): cada recorte
 * reescribe unos 25.000 tokens y costaba el 13 % de la partida del 27-12-2026 cuando era cada
 * 5 turnos; cada 12 cuesta la mitad, y leer los mensajes de más en caché es barato.
 */
const MENSAJES_DE_SESION_MIN = 15;
const MENSAJES_DE_SESION_BLOQUE = 24;

/** Los últimos mensajes, recortados por bloques para que el principio no cambie en cada turno. */
export function ventanaDeHistorial<T>(previos: T[], minimo = MENSAJES_DE_SESION_MIN, bloque = MENSAJES_DE_SESION_BLOQUE): T[] {
  const sobran = Math.max(0, previos.length - minimo);
  return previos.slice(Math.floor(sobran / bloque) * bloque);
}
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

/**
 * Historial del narrador con lo que Claude leyó en cada turno (contexto-narrador.ts):
 * delante de cada respuesta suya va, como mensaje de sistema, el contexto que se le
 * añadió ese turno, igual que entonces, para que la conversación siga en caché.
 * Devuelve también lo que Claude ya sabe con esa conversación.
 */
export function historialConContexto(
  previos: MensajeChat[],
  nuevo: string,
  enviados: Record<string, Enviado>,
): { mensajes: Anthropic.Beta.BetaMessageParam[]; sabe: Partes } {
  const turnos = historialParaClaude(previos, nuevo);
  // Respuestas de Claude que empiezan un turno suyo, en orden, con su contexto si lo tuvo.
  const respuestas: (Enviado | undefined)[] = [];
  let anterior: MensajeChat['autor'] | null = null;
  for (const m of previos) {
    if (m.autor === 'SISTEMA') continue;
    if (m.autor === 'CLAUDE' && anterior !== 'CLAUDE') respuestas.push(enviados[m.id]);
    anterior = m.autor;
  }
  const mensajes: Anthropic.Beta.BetaMessageParam[] = [];
  const leidos: Enviado[] = [];
  let i = 0;
  for (const t of turnos) {
    const e = t.role === 'assistant' ? respuestas[i++] : undefined;
    // Solo detrás de un turno del jugador, como cuando se mandó.
    if (e && mensajes.at(-1)?.role === 'user') {
      mensajes.push({ role: 'system', content: e.texto });
      leidos.push(e);
    }
    mensajes.push(t as Anthropic.Beta.BetaMessageParam);
  }
  return { mensajes, sabe: loQueSabe(leidos) };
}

/** Lo último que narró Claude en este chat. */
function ultimaNarracion(previos: MensajeChat[]): string {
  return [...previos].reverse().find((m) => m.autor === 'CLAUDE')?.contenido ?? '';
}

/**
 * Parte «NPC en escena» del contexto: los que ya tenía Claude en la conversación y los
 * que se nombran ahora (npcs-escena.ts), como mucho 8, con su ficha y sus hechos al día.
 */
async function fichasEnEscena(
  sesion: DatosSesion,
  partidaId: string,
  npcs: NpcSesion[],
  pj: { nombre: string; clan: string },
  textos: string[],
  yaTenia: string | undefined,
): Promise<string | undefined> {
  const previos = npcsYaEnEscena(yaTenia).flatMap((n) => npcs.filter((x) => x.nombre === n));
  const nuevos = npcsNombrados(npcs, textos, pj).filter((x) => !previos.some((p) => p.id === x.id));
  const lista = [...previos, ...nuevos].slice(-8);
  if (!lista.length) return undefined;
  const hechos = await sesion.hechosDe(partidaId, lista.map((n) => n.nombre));
  const bloques = lista.map((n) => lineasDeNpc(n, hechosParaNarrador(hechos.filter((h) => h.personajes.includes(n.nombre)))));
  return [CABECERA_ESCENA, ...bloques].join('\n\n');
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
      ? `Puntos sin repartir: ${n(p.atributo)} de atributos, ${n(p.cuerpo)} de cuerpo y ${n(p.ramaGratis)} niveles de rama gratis (se reparten con «Repartir ahora»).`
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
          text: 'Eres el narrador de una partida de rol de Las Crónicas Shinobi y llevas tu propia memoria. Junta los antecedentes que ya tenías y las misiones nuevas en un solo párrafo de 6 a 10 frases: lo que sigue importando para la historia (relaciones, promesas, deudas, enemigos, secretos y ganchos abiertos, cambios del PJ). Deja fuera lo que ya no tiene consecuencias. Puedes incluir secretos: solo lo lees tú. Texto plano, en español, sin introducción.',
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
  rango?: string,
): string[] {
  const guias: string[] = [];
  if (!m || contenido === ORDEN_DE_INICIO || contenido === ORDEN_DE_APRENDIZAJE) guias.push('Guía: empezar una escena');
  if (modo === 'APRENDIZAJE') guias.push('Guía: misión de aprendizaje');
  // Las misiones de academia de antes del 26-12-2026 no tienen fases: siguen como empezaron.
  if (modo === 'SESION' && (m ? academiaDe(m) : rango === 'ACADEMIA')) guias.push('Guía: examen de la academia');
  if (m?.estado.combate) guias.push('Guía: combate');
  return guias;
}

/** Objetivo y final de la misión (empezar_mision, 29-12-2026). */
export function textoHistoria(h: unknown): string {
  const x = h as { objetivo?: string; final?: string } | undefined;
  return x?.objetivo && x.final ? `\nObjetivo: ${x.objetivo}\nTermina cuando: ${x.final}` : '';
}

/** Recordatorio del final de cada turno: ritmo y, con misión en curso, su cierre. */
export function recordatorio(m: { estado: Record<string, unknown> } | null | undefined): string {
  return m && !m.estado.combate ? `${RECORDATORIO_RITMO}\n\n${RECORDATORIO_CIERRE}` : RECORDATORIO_RITMO;
}

async function peticionSesion(
  ctx: ContextoTurno,
  previos: MensajeChat[],
  contenido: string,
  modo: 'SESION' | 'APRENDIZAJE' = 'SESION',
  /** Solo declaran los que van después que el jugador, sobre este estado sin guardar (segundo-a-segundo.ts). */
  solo?: { estado: ContextoSesion; declarar: (planes: PlanDeNpc[]) => void },
): Promise<PeticionNarrador> {
  const f = ctx.partida.ficha;
  if (!f) throw new ErrorNarrador(409, 'Primero crea tu personaje');
  if (!ctx.sesion) throw new Error('Falta el acceso a los datos de la sesión');
  const estado = solo?.estado ?? (await ctx.sesion.contexto(ctx.partida.id));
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
  // Modo conversación (conversacion.ts, 19-12-2026): mientras dure, contesta Sonnet.
  const conversacion = conversacionDe(estado);
  if (conversacion && conversacion.replicas >= MAX_REPLICAS) {
    await cerrarConversacion(ctx.sesion, ctx.partida, estado, 'tope', 'Se cerró sola al llegar al tope de réplicas; lo hablado está en el historial.');
  } else if (conversacion) {
    const sesion = ctx.sesion;
    const peticion = await peticionConversacion({
      sesion,
      partida: ctx.partida,
      estado,
      rutaDocs: ctx.rutaDocs,
      previos,
      contenido,
      conversacion,
      historial: historialParaClaude,
    });
    peticion.alTerminar = async () => {
      const { mision } = await sesion.contexto(ctx.partida.id);
      const sigue = mision ? conversacionDe({ ...estado, mision }) : null;
      if (mision && sigue) await sesion.actualizarMision(mision.id, { estado: { ...mision.estado, conversacion: { ...sigue, replicas: sigue.replicas + 1 } } });
    };
    return peticion;
  }
  // Recién terminada una conversación, el narrador recibe su resumen una vez.
  const terminada = m?.estado.conversacionTerminada as ConversacionTerminada | undefined;
  // Turnos por el motor (Ivan, 18-12-2026): si ya había combate, en esta respuesta se cierra un turno.
  const respuesta: RespuestaEnCurso = { id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, cerrar: Boolean(m?.estado.combate), cerrado: false };
  const ctxHerramientas = { sesion: ctx.sesion, partida: ctx.partida, estado, rutaDocs: ctx.rutaDocs, respuesta };
  // Lo que eligió el jugador en las ventanas lo juega el motor antes que el narrador (turno-pj.ts; Ivan, 29-12-2026).
  const delMotor = m?.estado.combate && !solo ? await jugarTurnoDelPJ(ctxHerramientas) : null;
  const combate = estado.mision?.estado.combate as Combate | undefined;
  // Un choque en el que el jugador va perdiendo espera a que diga si lo refuerza (choque.ts del motor).
  if (combate?.enCurso && !solo) for (const x of combate.pendientes ?? []) if (x.forcejeo) x.forcejeo.respuesta = respuesta.id;
  const datosNarrador = {
    rutaDocs: ctx.rutaDocs,
    fecha: `día ${ctx.partida.diaMundo}, ${ctx.partida.estacionMundo.toLowerCase()}, año ${ctx.partida.anioMundo}`,
    ficha: await fichaConPasivas(f, ctx),
    origenes: (datos.origenes ?? []).map((o) => `- ${o.bloque}: ${o.nombre}. ${o.significado}${o.gancho ? ` Gancho secreto: ${o.gancho}` : ''}`).join('\n') || 'Sin orígenes.',
    mision: m
      ? (m.tipo === 'APRENDIZAJE'
          ? textoAprendizaje(m)
          : `En curso: ${m.tipo === 'ACADEMIA' ? 'misión de academia' : 'misión normal'}, rango ${m.rangoFinal ?? m.rangoInicial}.`) +
        faseParaNarrador(m) +
        textoHistoria(m.estado.historia) +
        (combate ? '\nCombate en curso: su estado va aparte, en <combate>.' : '') +
        (!combate && m.estado.secuelasPJ ? `\nEl PJ sigue con ${textoSecuelas(m.estado.secuelasPJ as Secuelas)} de un combate anterior (normas 13.10).` : '')
      : `No hay misión en curso. El PJ es de rango ${RANGO_MOTOR[(f as { rango: keyof typeof RANGO_MOTOR }).rango]}.`,
    npcs:
      estado.npcs
        // Solo quién es y cómo trata al PJ; la ficha completa se pide con consultar_npc.
        .map((n) => `- ${n.nombre} (${n.papel}, ${n.rango}, ${n.estado}). Vínculo ${n.vinculo}: ${tratoPorVinculo(n.vinculo)}.`)
        .join('\n') || 'Todavía ninguno.',
    // Memoria que envejece: la última misión entera, las 4 anteriores en una línea, el resto en antecedentes.
    diario: diarioParaNarrador(diario, estado.antecedentes ?? null),
    historia: estado.historia.map((h) => `- ${h.fechaMundo}: ${h.resumen}`).join('\n') || 'Nada anotado todavía en esta misión.',
    guias: guiasDelMomento(m, contenido, modo, (f as { rango?: string }).rango),
  };
  const [fijo] = await sistemaSesion(datosNarrador);
  // Solo lo que ha cambiado desde lo que Claude ya tiene en la conversación
  // (contexto-narrador.ts, 19-12-2026); en combate la ficha se queda quieta.
  const enviados = await ctx.datos.enviados(ctx.partida.id, modo);
  const { mensajes, sabe } = historialConContexto(ventanaDeHistorial(previos), contenido, enviados);
  // Fichas de los NPC que se nombran, sin que tenga que pedirlas (npcs-escena.ts, 19-12-2026).
  const escena = await fichasEnEscena(ctx.sesion, ctx.partida.id, estado.npcs, { nombre: f.nombre, clan: f.clan }, [contenido, ultimaNarracion(previos)], sabe.escena);
  const nuevo = contextoNuevo({ ...(await partesSesion(datosNarrador)), ...(escena ? { escena } : {}) }, sabe, combate ? ['ficha'] : []);
  // El estado del combate cambia cada turno: va siempre, el último, y no se guarda.
  const textoCombate = combate ? `<combate>\n${textoCombateParaNarrador(combate)}\n</combate>` : '';
  // El recordatorio de ritmo (normas 1.11) va siempre el último y no se guarda con la respuesta.
  // Marcas <vinculo> de la respuesta anterior que el motor rechazó (se dicen una vez).
  const avisos = Array.isArray(m?.estado.avisosMarcas) ? (m!.estado.avisosMarcas as string[]) : [];
  const textoAvisos = avisos.length ? `<avisos_marcas>\n${avisos.join('\n')}\n</avisos_marcas>` : '';
  const contexto = [nuevo?.texto, textoCombate, terminada ? notaParaNarrador(terminada) : '', textoAvisos, solo && combate ? textoDeclarar(combate) : recordatorio(m)].filter(Boolean).join('\n\n');
  const todas = [
    ...herramientasSesion(ctxHerramientas),
    leerNorma(ctx.rutaDocs, 'normas-juego-shinobi.md'),
    leerDocumento(ctx.rutaDocs, { narrador: true }),
    leerTecnica(ctx.rutaDocs),
    herramientaEmpezarConversacion({ sesion: ctx.sesion, estado }),
    herramientaEmpezarExamen(ctxHerramientas),
    herramientaDeclararRivales(ctxHerramientas, { ...(solo ? { declarar: solo.declarar } : {}) }),
  ];
  const sesion = ctx.sesion;
  if (solo) {
    let hecho = false;
    // Las mismas herramientas, para leer la caché del narrador; solo valen las de consultar y declarar.
    const paraDeclarar = todas.map((h): Herramienta =>
      h.definicion.name === 'declarar_rivales'
        ? { ...h, ejecutar: async (e, ...r) => { const x = await h.ejecutar(e, ...r); hecho = true; return x; } }
        : /^(leer_|consultar_)/.test(h.definicion.name)
          ? h
          : { ...h, ejecutar: async () => { throw new ErrorHerramienta('Ahora solo declaras por los rivales: usa declarar_rivales.'); } },
    );
    return {
      sistema: [fijo!],
      ...(contexto ? { contexto } : {}),
      mensajes,
      modelo: MODELO_SESION,
      herramientas: herramientasNarrador(paraDeclarar),
      cortarTras: () => (hecho ? '' : null),
      antesDeTerminar: async () => (hecho ? null : 'Falta lo que declaran: llama a declarar_rivales.'),
    };
  }
  return {
    // Lo que cambia en cada turno (ficha, misión, combate, NPC, diario) va al final, detrás del
    // mensaje del jugador, para que la conversación anterior siga en caché (18-12-2026).
    sistema: [fijo!],
    ...(contexto ? { contexto } : {}),
    ...(nuevo ? { enviado: nuevo } : {}),
    // Las notas <anotar> del narrador se guardan y se quitan del texto (sin ronda extra).
    limpiarTexto: (texto) => guardarNotas(ctxHerramientas, texto),
    ...(delMotor?.llamadas.length ? { llamadasDelMotor: delMotor.llamadas } : {}),
    mensajes,
    modelo: MODELO_SESION,
    // Siempre las mismas: cambiarlas obligaría a escribir otra vez toda la caché.
    herramientas: herramientasNarrador(todas),
    // Si el PJ gana la iniciativa, la respuesta acaba con «Empiezas tú» sin otra ronda de Claude.
    cortarTras: () => respuesta.corte ?? null,
    detras: () => respuesta.sensei ?? null,
    // El turno se cierra aunque ningún NPC declare nada; si falta algo, Claude lo arregla antes.
    antesDeTerminar: () => cerrarAlTerminar(ctxHerramientas),
    ...(terminada
      ? {
          alTerminar: async () => {
            const { mision } = await sesion.contexto(ctx.partida.id);
            if (!mision?.estado.conversacionTerminada) return;
            const { conversacionTerminada: _, ...resto } = mision.estado;
            await sesion.actualizarMision(mision.id, { estado: resto });
          },
        }
      : {}),
  };
}

/** Quién declara cuándo, quién está en Postura y quién se va a mover (segundos.ts del motor; Ivan, 25-12-2026). */
function comoVaElTurno(c: Combate): string[] {
  const pj = c.participantes.find((p) => p.esPJ)!;
  const nombres = (l: { nombre: string }[]) => l.map((p) => p.nombre).join(', ');
  const despues = ordenAlDeclarar(c).filter((p) => declaraDespues(c, p, pj));
  const luego = ordenAlDeclarar(c, c.turno + 1).filter((p) => !p.esPJ && declaraDespues(c, pj, p, c.turno + 1));
  const guardia = c.participantes.filter((p) => enGuardia(c, p));
  const seMueven = (c.movimientos ?? []).filter((m) => m.quien !== pj.nombre);
  return [
    `Orden al declarar este turno, de menos a más iniciativa: ${nombres(ordenAlDeclarar(c))}. En esta respuesta: ${[
      'primero lanza todo lo que hace el jugador (usar_tecnica), sin resolver nada',
      despues.length ? `luego declara lo que hacen ${nombres(despues)} este turno (van después que el jugador: ven lo que ya está declarado, salvo lo sigiloso, y pueden reaccionar a ello)` : null,
      'después resuelve todo segundo a segundo',
      luego.length ? `y al final declara lo que hacen ${nombres(luego)} en el turno nuevo, que queda pendiente para el jugador` : 'y acaba preguntando al jugador qué hace en el turno nuevo',
    ].filter(Boolean).join('; ')}. Solo una defensa con técnica se lanza justo antes de resolver el ataque que para.`,
    ...(guardia.length ? [`En Postura Defensiva este turno: ${nombres(guardia)}. Contra cada ataque, defensa «ninguna»: el motor esquiva o bloquea solo.`] : []),
    ...(seMueven.length ? [`Van a moverse (los mueve el motor): ${seMueven.map((m) => `${m.quien}, en el segundo ${m.segundo}`).join('; ')}.`] : []),
  ];
}

/**
 * El combate tal como lo lee el narrador (no se escribe en el chat: la app tiene su panel,
 * Ivan 18-12-2026): el estado, lo que pasó al cerrar el turno anterior y lo que espera la
 * reacción del jugador.
 */
export function textoCombateParaNarrador(c: Combate): string {
  const partes = [`Combate en curso, turno ${c.turno} (el motor lo cierra solo en tu respuesta):`, estadoCombate(c)];
  // Escenario (posiciones.ts, Ivan 19-12-2026): dónde está cada uno y qué hay.
  partes.push(c.mapa ? `Escenario (metros; el PJ empezó en 0,0, «y» al norte):\n${describirEscenario(c, { breve: true }).join('\n')}` : 'Sin escenario: colócalos con escenario antes de resolver nada.');
  // El jugador mueve a su PJ desde el mapa (Ivan, 20-12-2026): ya está hecho, no lo repitas con mover.
  // Ventanas del turno (Ivan, 22-12-2026; motor plan.ts): lo que ha elegido el jugador.
  const plan = describirPlan(c);
  if (c.planPJ?.jugado) partes.push(textoTurnoDelPJ(c.planPJ.jugado));
  if (plan.length) partes.push(`${c.planPJ?.jugado ? 'Lo que queda de lo que eligió en las ventanas' : 'El jugador ha elegido en las ventanas del turno'} (manda sobre su texto; el motor lo mueve solo, no uses mover para eso):\n${plan.join('\n')}`);
  if (c.movidoPJ?.length) partes.push(`El jugador ya ha movido a su PJ desde el mapa este turno (no uses mover para eso):\n${c.movidoPJ.join('\n')}`);
  if (c.clima) partes.push(`Clima ${c.clima.nombre} de ${c.clima.de} (${c.clima.turnos === null ? 'todo el combate' : `quedan ${c.clima.turnos} turnos`}; el motor lo aplica): ${describirClima(c)}`);
  if (c.ultimoCierre?.avisos.length) partes.push(`Al cerrar el turno ${c.ultimoCierre.turno}: ${c.ultimoCierre.avisos.join(' ')}`);
  const pendientes = (c.pendientes ?? []).filter((p) => !p.forcejeo && (!p.resueltoContra.length || faltanEnCamino(c, p).length));
  const choques = (c.pendientes ?? []).flatMap((p) => (p.forcejeo ? (describirForcejeo(c, p) ?? []) : []));
  if (choques.length) partes.push(`Choques que siguen (13.7; resuélvelos antes de que los NPC declaren lo nuevo): ${choques.join('. ')}.`);
  if (pendientes.length) {
    const lista = pendientes.map((p) => `${p.tecnica.nombre} (${p.tecnica.id}) de ${p.atacante}${describirTrayectoria(c, p)}${porSegundos(c) ? `, en el segundo ${p.segundo ?? 1}` : ''}${juntosCon(c, p).length ? ` (a la vez que ${juntosCon(c, p).map((x) => `${x.tecnica.nombre} de ${x.atacante}`).join(' y ')}: una sola defensa)` : ''}`).join('; ');
    partes.push(`Ataques pendientes (resuélvelos ahora${porSegundos(c) ? ', segundo a segundo,' : ''} con la reacción que declara el jugador o la que decidas para cada NPC, antes de que los NPC declaren lo del turno nuevo): ${lista}.`);
  }
  if (c.enCurso) partes.push(...(c.enCurso.segundo ? textoTurnoJugado(c) : []));
  else if (porSegundos(c)) partes.push(...comoVaElTurno(c));
  return partes.join('\n');
}

/**
 * Herramientas del narrador: van siempre todas (decisión de Ivan, 18-12-2026).
 * Antes iban por fases (12-12-2026: fuera de combate / en combate) porque la API
 * admite como mucho 20 herramientas `strict`, 24 parámetros opcionales entre ellas y
 * una gramática compilada de tamaño limitado (con 27 strict a la vez contestaba 400
 * «compiled grammar is too large»). Pero cada cambio de herramientas obliga a escribir
 * otra vez toda la caché. Las que van sin strict no cuentan para esos límites, así que
 * ahora solo van con strict las de STRICT y el resto se comprueba en claude.ts contra
 * su esquema (validar-entrada.ts); resistir_control salió de STRICT al ganar `reflejar`
 * (Gyakuten No Kagami, 18-12-2026) para no pasar de 60 nodos. Si el narrador usa una de combate sin combate, o
 * empezar_combate con uno en curso, la herramienta lo rechaza con el motivo.
 */
const STRICT = new Set([
  'usar_tecnica',
  'tirar_dado',
  'resolver_ataque',
  'cambiar_vida_chakra',
  'aplicar_curacion',
  'terminar_mision',
  'cambiar_bingo',
  'muerte_del_pj',
]);
export const MAX_STRICT = 20;

/**
 * Todas, siempre, también aplicar_curacion, senjutsu e invocacion (antes solo salían
 * cuando hacían falta: 13 y 14-12-2026). Cada una rechaza el uso si no toca (no hay
 * cura lanzada, nadie tiene Senjutsu o pacto), y así la lista no cambia nunca.
 */
export function herramientasNarrador(lista: Herramienta[]): Herramienta[] {
  return lista.map((h) => ({ ...h, definicion: { ...h.definicion, strict: STRICT.has(h.definicion.name) } }));
}

/**
 * El turno que se para en cada segundo (Ivan, 29-12-2026): guarda lo que declara el jugador y, si alguien declara después
 * que él, una llamada a Claude decide sus tres segundos. Devuelve si la ha hecho. Mientras tanto no contesta el narrador.
 */
export async function declararEnSegundos(ctx: ContextoTurno, modo: 'SESION' | 'APRENDIZAJE', datos: { texto: string; reacciones: ReaccionPlan[]; acciones: LanzaPlan[] }): Promise<void> {
  if (!ctx.sesion) throw new Error('Falta el acceso a los datos de la sesión');
  const clave = `${ctx.partida.id}:${modo}`;
  if (EN_CURSO.has(clave)) throw new ErrorNarrador(409, 'Ya se está preparando este turno. Espera un momento.');
  EN_CURSO.add(clave);
  try {
    const estado = await ctx.sesion.contexto(ctx.partida.id);
    await declararTurno({ sesion: ctx.sesion, partida: ctx.partida, estado, rutaDocs: ctx.rutaDocs }, datos, async () => {
      let planes: PlanDeNpc[] | null = null;
      const peticion = await peticionSesion(ctx, await abrirChat(ctx, modo), datos.texto, modo, { estado, declarar: (p) => (planes = p) });
      const respuesta = await ctx.narrador(peticion);
      await ctx.datos.sumarGasto(ctx.jugadorId, gastoMicro(respuesta.modelo ?? MODELO_SESION, respuesta.uso));
      if (!planes) throw new ErrorNarrador(502, 'El rival no ha llegado a declarar. Vuelve a enviarlo.');
      return planes;
    });
  } finally {
    EN_CURSO.delete(clave);
  }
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
    // La lección de la academia no gasta IA: contesta Claude sensei con frases fijas (leccion.ts; Ivan, 26-12-2026).
    if (modo === 'SESION' && !inicio && ctx.sesion) {
      const estado = await ctx.sesion.contexto(ctx.partida.id);
      if (enLeccion(estado.mision)) {
        const respuesta: RespuestaEnCurso = { id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, cerrar: true, cerrado: false };
        const dicho = await responderLeccion({ sesion: ctx.sesion, partida: ctx.partida, estado, rutaDocs: ctx.rutaDocs, respuesta });
        return await ctx.datos.guardarMensajes(ctx.partida.id, modo, [
          { autor: 'JUGADOR', contenido },
          { autor: 'CLAUDE', contenido: dicho },
        ]);
      }
    }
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
  // Las réplicas de una conversación no usan la caché del narrador: la dejan viva.
  if (!peticion.conversacion) olvidarCache(ctx.jugadorId);
  const inicioTurno = Date.now();
  const respuesta = await ctx.narrador(peticion);
  // Lo que ha costado este turno, para enseñárselo al jugador en Ajustes.
  const modelo = respuesta.modelo ?? peticion.modelo ?? MODELO;
  const micro = gastoMicro(modelo, respuesta.uso);
  await ctx.datos.sumarGasto(ctx.jugadorId, micro);
  // Mientras la app siga abierta, la caché no caduca (cache-viva.ts, 19-12-2026).
  if (respuesta.mantenerCache) {
    vigilarCache(ctx.jugadorId, inicioTurno, respuesta.mantenerCache, (uso) =>
      ctx.datos.sumarGasto(ctx.jugadorId, gastoMicro(modelo, uso)),
    );
  }
  if (peticion.conversacion) {
    // El PJ hizo algo que no es hablar (o la réplica salió vacía): la conversación
    // está cerrada y el mismo mensaje lo contesta el narrador.
    const accion = respuesta.llamadas?.some(
      (l) => l.nombre === 'terminar_conversacion' && !l.error && (l.entrada as { motivo?: string })?.motivo === 'accion',
    );
    if (accion || !respuesta.texto.trim()) {
      if (!accion) {
        const estado = await ctx.sesion!.contexto(ctx.partida.id);
        await cerrarConversacion(ctx.sesion!, ctx.partida, estado, 'despedida', 'La conversación se cortó sin resumen; lo hablado está en el historial.');
      }
      return turnoSinBloqueo(ctx, modo, contenido, inicio, previos);
    }
  }
  const detras = peticion.detras?.() ?? null;
  const texto = sinIngles(peticion.limpiarTexto ? await peticion.limpiarTexto(respuesta.texto) : respuesta.texto) || (detras ? 'Claude sensei cruza el patio de la Academia y se para delante de ti.' : '');
  const guardados = await ctx.datos.guardarMensajes(ctx.partida.id, modo, [
    ...(inicio ? [] : [{ autor: 'JUGADOR' as const, contenido }]),
    {
      autor: 'CLAUDE',
      contenido: texto,
      interno: {
        uso: respuesta.uso,
        gastoMicro: micro,
        ...(respuesta.llamadas?.length || peticion.llamadasDelMotor?.length ? { llamadas: [...(peticion.llamadasDelMotor ?? []), ...(respuesta.llamadas ?? [])] } : {}),
        // Lo que se le añadió a Claude este turno; vuelve a ir delante de esta respuesta.
        ...(peticion.enviado ? { enviado: peticion.enviado } : {}),
      },
    },
    ...(detras ? [{ autor: 'CLAUDE' as const, contenido: detras }] : []),
  ]);
  await peticion.alTerminar?.();
  return guardados;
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
