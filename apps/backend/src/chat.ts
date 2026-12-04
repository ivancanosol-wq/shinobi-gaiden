import type Anthropic from '@anthropic-ai/sdk';
import type { ModoChat } from '@prisma/client';

import { ErrorNarrador, MODELO, MODELO_CONSULTAS, MODELO_CREACION, type Narrador, type PeticionNarrador } from './claude.js';
import { opcionesCreacion, textoBorrador } from './creacion.js';
import type { Datos, MensajeChat, PartidaCargada } from './datos.js';
import { textoFicha } from './ficha-texto.js';
import { gastoMicro } from './gasto.js';
import { leerDocumento, leerNorma, leerTecnica } from './herramientas/documentos.js';
import { comprobarBorrador, guardarFicha } from './herramientas/ficha.js';
import { buscarSeccion, seccionesDe } from './documentos.js';
import type { DatosSesion } from './datos-sesion.js';
import { herramientasSesion, RANGO_MOTOR } from './herramientas/sesion.js';
import { aperturaCreacion, aperturaTienda, sistemaCreacion, sistemaFicha, sistemaNormas, sistemaSesion, sistemaTienda } from './prompts.js';
import { calcularEstado } from './estado.js';
import { catalogoParaVendedor, compradorDe, estadoTienda, herramientaVender, motivoTiendaCerrada, textoInventario } from './tienda.js';
import { formatoRyos } from '@shinobi/motor';
import { tratoPorVinculo } from '@shinobi/motor';

/**
 * Un turno de chat: monta el prompt del modo, llama a Claude y guarda el
 * mensaje del jugador y la respuesta juntos (si Claude falla, no se guarda nada
 * y el jugador puede reenviar).
 */

/** Mensajes de la sesión que ve el chat de Normas para dudas sobre lo ocurrido. */
const MENSAJES_DE_SESION_EN_NORMAS = 30;

/** Modos que ya hablan con Claude. Los demás contestan 503. */
export const MODOS_CONECTADOS = ['NORMAS', 'FICHA', 'CREACION', 'SESION', 'TIENDA'] as const;

/** Vendedor de la Tienda: escena corta, barata (Haiku). */
export const MODELO_TIENDA = MODELO_CONSULTAS;

/** Modelo del narrador: Opus 5.5, elegido por Ivan tras compararlo con Sonnet (04-12-2026). */
export const MODELO_SESION = MODELO;
/** Mensajes de la sesión que se mandan a Claude; lo anterior está resumido en la memoria (<historia>). */
const MENSAJES_DE_SESION = 40;
/** Lo que recibe el narrador cuando el jugador pulsa «Entrar a la sesión» sin escribir nada. */
export const ORDEN_DE_INICIO = '(El jugador entra en la sesión. Empieza una historia nueva: abre la escena.)';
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
  // La Tienda empieza con el saludo del vendedor, sin llamar a Claude (app.md 9).
  if (mensajes.length === 0 && modo === 'TIENDA' && ctx.partida.ficha) {
    const { lugar } = await estadoTienda(ctx.partida, ctx.rutaDocs);
    return ctx.datos.guardarMensajes(ctx.partida.id, 'TIENDA', [{ autor: 'CLAUDE', contenido: aperturaTienda(lugar) }]);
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
    sistema: await sistemaFicha({ rutaDocs: ctx.rutaDocs, ficha: textoFicha(f, ctx.partida), progreso }),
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

async function peticionSesion(ctx: ContextoTurno, previos: MensajeChat[], contenido: string): Promise<PeticionNarrador> {
  const f = ctx.partida.ficha;
  if (!f) throw new ErrorNarrador(409, 'Primero crea tu personaje');
  if (!ctx.sesion) throw new Error('Falta el acceso a los datos de la sesión');
  const estado = await ctx.sesion.contexto(ctx.partida.id);
  const datos = (f.datos ?? {}) as { origenes?: { bloque: string; nombre: string; significado: string; gancho?: string }[] };
  const m = estado.mision;
  const sistema = await sistemaSesion({
    rutaDocs: ctx.rutaDocs,
    fecha: `día ${ctx.partida.diaMundo}, ${ctx.partida.estacionMundo.toLowerCase()}, año ${ctx.partida.anioMundo}`,
    ficha: textoFicha(f, ctx.partida),
    origenes: (datos.origenes ?? []).map((o) => `- ${o.bloque}: ${o.nombre}. ${o.significado}${o.gancho ? ` Gancho secreto: ${o.gancho}` : ''}`).join('\n') || 'Sin orígenes.',
    mision: m
      ? `En curso: ${m.tipo === 'ACADEMIA' ? 'misión de academia' : 'misión normal'}, rango ${m.rangoFinal ?? m.rangoInicial}.`
      : `No hay misión en curso. El PJ es de rango ${RANGO_MOTOR[(f as { rango: keyof typeof RANGO_MOTOR }).rango]}.`,
    npcs:
      estado.npcs
        // Solo quién es y cómo trata al PJ; la ficha completa se pide con consultar_npc.
        .map((n) => `- ${n.nombre} (${n.papel}, ${n.rango}, ${n.estado}). Vínculo ${n.vinculo}: ${tratoPorVinculo(n.vinculo)}.`)
        .join('\n') || 'Todavía ninguno.',
    diario:
      estado.diario
        .map((d, i) => `${i + 1}. ${d.recompensa.fechaMundo}, ${d.tipo === 'ACADEMIA' ? 'misión de academia' : `misión ${d.rangoFinal}`} (${d.resultado.toLowerCase()}): ${d.resumen}${d.notasSecretas ? ` [Secreto: ${d.notasSecretas}]` : ''}`)
        .join('\n') || 'Todavía no ha terminado ninguna misión.',
    historia: estado.historia.map((h) => `- ${h.fechaMundo}: ${h.resumen}`).join('\n') || 'Nada anotado todavía en esta misión.',
  });
  return {
    sistema,
    mensajes: historialParaClaude(previos.slice(-MENSAJES_DE_SESION), contenido),
    modelo: MODELO_SESION,
    herramientas: [
      ...herramientasSesion({ sesion: ctx.sesion, partida: ctx.partida, estado }),
      leerNorma(ctx.rutaDocs, 'normas-juego-shinobi.md'),
      leerDocumento(ctx.rutaDocs, { narrador: true }),
      leerTecnica(ctx.rutaDocs),
    ],
  };
}

/** Mensajes de la Tienda que se mandan a Claude: es una escena corta. */
const MENSAJES_DE_TIENDA = 20;

async function peticionTienda(ctx: ContextoTurno, previos: MensajeChat[], contenido: string): Promise<PeticionNarrador> {
  const f = ctx.partida.ficha;
  if (!f) throw new ErrorNarrador(409, 'Primero crea tu personaje');
  if (!ctx.sesion) throw new Error('Falta el acceso a los datos de la ficha');
  const cerrada = motivoTiendaCerrada(ctx.partida);
  if (cerrada) throw new ErrorNarrador(409, cerrada);
  const estado = await estadoTienda(ctx.partida, ctx.rutaDocs);
  const c = await compradorDe(f, ctx.rutaDocs);
  const ficha = f as typeof f & { ryos: number; rango?: string };
  return {
    sistema: sistemaTienda({
      lugar: estado.lugar,
      pj: `${f.nombre}, ${ficha.rango ? `${RANGO_MOTOR[ficha.rango as keyof typeof RANGO_MOTOR] ?? ficha.rango} ` : ''}de ${estado.lugar === 'De camino' ? 'ninguna aldea' : estado.lugar}`,
      ryos: `${formatoRyos(ficha.ryos)}${ficha.ryos < 0 ? ' (tiene deudas: no puede comprar, normas 8.2)' : ''}`,
      ajuste: estado.ajuste.motivo ? `${estado.ajuste.motivo}: ${estado.ajuste.porcentaje > 0 ? '+' : ''}${estado.ajuste.porcentaje} % (ya aplicado en el catálogo)` : 'ninguno',
      inventario: textoInventario(c),
      catalogo: await catalogoParaVendedor(ficha, ctx.rutaDocs),
    }),
    mensajes: historialParaClaude(previos.slice(-MENSAJES_DE_TIENDA), contenido),
    modelo: MODELO_TIENDA,
    herramientas: [herramientaVender({ sesion: ctx.sesion, rutaDocs: ctx.rutaDocs, partidaId: ctx.partida.id, ficha })],
  };
}

const PETICIONES: Record<
  ModoConectado,
  (ctx: ContextoTurno, previos: MensajeChat[], contenido: string) => Promise<PeticionNarrador>
> = {
  NORMAS: peticionNormas,
  FICHA: peticionFicha,
  CREACION: peticionCreacion,
  SESION: peticionSesion,
  TIENDA: peticionTienda,
};

export async function turno(
  ctx: ContextoTurno,
  modo: ModoConectado,
  contenido: string,
  /** true: el mensaje es la orden de inicio, no algo que escribió el jugador; no se guarda. */
  inicio = false,
): Promise<MensajeChat[]> {
  const previos = await abrirChat(ctx, modo);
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
  if (ctx.partida.misionActiva) return [];
  return turno(ctx, 'SESION', ORDEN_DE_INICIO, true);
}
