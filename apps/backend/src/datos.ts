import { Prisma, PrismaClient, type ModoChat } from '@prisma/client';
import type { Atributos, Cuerpo } from '@shinobi/motor';

import type { FichaParaEstado, PartidaParaEstado } from './estado.js';
import type { FechaMundo, FichaParaTexto } from './ficha-texto.js';
import type { Borrador } from './herramientas/ficha.js';
import type { Enviado } from './contexto-narrador.js';

/**
 * Acceso a la base de datos. Las rutas solo usan esta interfaz, así las pruebas
 * pueden usar una versión en memoria sin tocar Neon.
 */

export const MODOS = ['CREACION', 'SESION', 'APRENDIZAJE', 'TIENDA', 'FICHA', 'NORMAS'] as const;

export interface MensajeChat {
  id: string;
  autor: 'JUGADOR' | 'CLAUDE' | 'SISTEMA';
  contenido: string;
  creadoEn: string;
}

export interface PartidaCargada extends PartidaParaEstado, FechaMundo {
  id: string;
  ficha: (FichaParaTexto & FichaParaEstado) | null;
  /** Parte mecánica de la creación ya elegida en los formularios. */
  borradorCreacion: Borrador | null;
}

export interface Datos {
  /** La partida en curso del jugador; si no tiene, se crea (normas 13.2: una por PJ). */
  partidaDe(jugadorId: string): Promise<PartidaCargada>;
  /** Historial visible de un chat, del más antiguo al más nuevo. */
  mensajes(partidaId: string, modo: ModoChat): Promise<MensajeChat[]>;
  /** Contexto que leyó Claude antes de cada respuesta suya, por id de mensaje (contexto-narrador.ts). */
  enviados(partidaId: string, modo: ModoChat): Promise<Record<string, Enviado>>;
  /** Guarda varios mensajes seguidos, en orden y todos o ninguno. */
  guardarMensajes(partidaId: string, modo: ModoChat, nuevos: MensajeNuevo[]): Promise<MensajeChat[]>;
  /** Guarda la ficha recién creada (ya comprobada con el motor). */
  guardarFicha(partidaId: string, ficha: FichaNueva): Promise<void>;
  /** Guarda la parte mecánica de la creación (ya comprobada con el motor). */
  guardarBorrador(partidaId: string, borrador: Borrador): Promise<void>;
  /** Clave de Anthropic (cifrada) y gasto del jugador; null si nunca la ha puesto. */
  jugador(jugadorId: string): Promise<DatosJugador | null>;
  guardarClave(jugadorId: string, claveCifrada: string, claveFinal: string): Promise<void>;
  borrarClave(jugadorId: string): Promise<void>;
  /** Borrar personaje: la partida en curso pasa a terminada y la próxima vez se crea otra. */
  terminarPartida(jugadorId: string): Promise<void>;
  /** Suma al gasto y, si juega sin clave propia, lo descuenta de su saldo. */
  /** Gasto en millonésimas de dólar; `saldoMicro` es lo que se descuenta del saldo, en millonésimas de euro. */
  sumarGasto(jugadorId: string, micro: number, saldoMicro?: number): Promise<void>;
  /** Crea la fila del jugador si no existe (para que se le pueda recargar saldo). */
  asegurarJugador(jugadorId: string): Promise<void>;
  /** Todos los usuarios (también los que aún no han abierto la app), para la administración. */
  listaJugadores(): Promise<ResumenJugador[]>;
  /** Sin tope o pausado (pantalla de administración). */
  cambiarJugador(jugadorId: string, cambios: { sinTope?: boolean; bloqueado?: boolean }): Promise<void>;
  /** Ajustes del servidor guardados en la base de datos (null si no hay). */
  ajuste(clave: string): Promise<string | null>;
  guardarAjuste(clave: string, valor: string | null): Promise<void>;
  /** Suma (o resta) saldo; devuelve el nuevo, en millonésimas. */
  recargarSaldo(jugadorId: string, micro: number): Promise<number>;
  /** Recompensa off-rol: el jugador ha llevado un PJ a nivel 10 (se queda para siempre). */
  desbloquearTemaLibre(jugadorId: string): Promise<void>;
}

export interface DatosJugador {
  claveCifrada: string | null;
  claveFinal: string | null;
  /** Millonésimas de dólar. */
  gastoMicro: number;
  /** Ha llevado alguna vez un PJ a nivel 10: puede elegir el tema de la app. */
  temaLibre: boolean;
  /** Saldo para la clave del servidor, en millonésimas de EURO (Ivan, 23-12-2026). */
  saldoMicro: number;
  /** Juega con la clave del servidor sin gastar saldo. */
  sinTope?: boolean;
  /** Pausado por un administrador. */
  bloqueado?: boolean;
  /** Puede abrir la administración (por cuenta). */
  administrador?: boolean;
}

export interface ResumenJugador {
  id: string;
  clavePropia: boolean;
  gastoMicro: number;
  saldoMicro: number;
  /** El PJ de su partida viva, si tiene. */
  nombrePJ: string | null;
  expPJ?: number | null;
  correo?: string | null;
  nombre?: string | null;
  sinTope?: boolean;
  bloqueado?: boolean;
  administrador?: boolean;
  /** Cuándo se dio de alta (ISO). */
  alta?: string | null;
}

/** Ficha nueva de nivel 1, rango Academia y 0 EXP (normas 5.3). */
export interface FichaNueva {
  nombre: string;
  aldea: 'KONOHA' | 'KIRI' | 'SUNA' | 'IWA' | 'KUMO';
  clan: string;
  ryos: number;
  bingo: number;
  vidaActual: number;
  chakraActual: number;
  atributos: Atributos;
  cuerpo: Cuerpo;
  /** Normas 8.1: lo que queda por repartir en la Ficha. Sin él, nada. */
  pendientes?: { atributo: number; cuerpo: number; ramaGratis: number };
  datos: Record<string, unknown>;
}

export interface MensajeNuevo {
  autor: MensajeChat['autor'];
  contenido: string;
  /** Solo backend: llamadas a herramientas, uso de tokens… Nunca va a la app. */
  interno?: Record<string, unknown>;
}

export function crearDatosPrisma(prisma = new PrismaClient()): Datos & { cerrar(): Promise<void> } {
  const incluir = {
    ficha: true,
    misiones: { where: { activa: true }, take: 1, orderBy: { creadaEn: 'desc' as const } },
  };

  return {
    async partidaDe(jugadorId) {
      const partida =
        (await prisma.partida.findFirst({
          where: { jugadorId, terminada: false },
          orderBy: { creadaEn: 'desc' },
          include: incluir,
        })) ?? (await prisma.partida.create({ data: { jugadorId }, include: incluir }));
      const mision = partida.misiones[0];
      return {
        id: partida.id,
        contadorAprendizaje: partida.contadorAprendizaje,
        borradorCreacion: (partida.borradorCreacion as Borrador | null) ?? null,
        diaMundo: partida.diaMundo,
        estacionMundo: partida.estacionMundo,
        anioMundo: partida.anioMundo,
        ficha: partida.ficha,
        misionActiva: mision ? { enPausaExamen: mision.enPausaExamen, tipo: mision.tipo } : null,
        // Panel de combate de la app (Ivan, 18-12-2026): el estado no se escribe en el chat.
        combate: ((mision?.estado ?? {}) as { combate?: unknown }).combate ?? null,
      };
    },

    async mensajes(partidaId, modo) {
      const filas = await prisma.mensaje.findMany({
        where: { partidaId, modo },
        orderBy: { creadoEn: 'asc' },
        // Las llamadas a herramientas nunca se mandan a la app (solo backend).
        select: { id: true, autor: true, contenido: true, creadoEn: true },
      });
      return filas.map((m) => ({ ...m, creadoEn: m.creadoEn.toISOString() }));
    },

    async enviados(partidaId, modo) {
      const filas = await prisma.mensaje.findMany({
        where: { partidaId, modo, autor: 'CLAUDE' },
        select: { id: true, herramientas: true },
      });
      const r: Record<string, Enviado> = {};
      for (const f of filas) {
        const e = (f.herramientas as { enviado?: Enviado } | null)?.enviado;
        if (e) r[f.id] = e;
      }
      return r;
    },

    async guardarMensajes(partidaId, modo, nuevos) {
      const ahora = Date.now();
      const filas = await prisma.$transaction(
        nuevos.map((m, i) =>
          prisma.mensaje.create({
            data: {
              partidaId,
              modo,
              autor: m.autor,
              contenido: m.contenido,
              herramientas: (m.interno as Prisma.InputJsonValue | undefined) ?? Prisma.JsonNull,
              // Un milisegundo de diferencia para que el orden sea estable.
              creadoEn: new Date(ahora + i),
            },
            select: { id: true, autor: true, contenido: true, creadoEn: true },
          }),
        ),
      );
      return filas.map((m) => ({ ...m, creadoEn: m.creadoEn.toISOString() }));
    },

    async guardarBorrador(partidaId, borrador) {
      await prisma.partida.update({
        where: { id: partidaId },
        data: { borradorCreacion: borrador as unknown as Prisma.InputJsonValue },
      });
    },

    async guardarFicha(partidaId, ficha) {
      await prisma.fichaPJ.create({
        data: {
          partidaId,
          nombre: ficha.nombre,
          aldea: ficha.aldea,
          clan: ficha.clan,
          ryos: ficha.ryos,
          bingo: ficha.bingo,
          vidaActual: ficha.vidaActual,
          chakraActual: ficha.chakraActual,
          atributos: { ...ficha.atributos },
          cuerpo: { ...ficha.cuerpo },
          // Normas 8.1: los puntos del nivel 1 que no se repartieron al crear se reparten en la Ficha.
          pendientes: { ...(ficha.pendientes ?? { atributo: 0, cuerpo: 0, ramaGratis: 0 }) },
          datos: ficha.datos as Prisma.InputJsonValue,
        },
      });
    },

    async jugador(jugadorId) {
      const j = await prisma.jugador.findUnique({ where: { id: jugadorId } });
      return j
        ? { claveCifrada: j.claveCifrada, claveFinal: j.claveFinal, gastoMicro: Number(j.gastoMicro), temaLibre: j.temaLibre, saldoMicro: Number(j.saldoMicro), sinTope: j.sinTope, bloqueado: j.bloqueado, administrador: j.administrador }
        : null;
    },

    async guardarClave(jugadorId, claveCifrada, claveFinal) {
      await prisma.jugador.upsert({
        where: { id: jugadorId },
        create: { id: jugadorId, claveCifrada, claveFinal },
        update: { claveCifrada, claveFinal },
      });
    },

    async terminarPartida(jugadorId) {
      // No se borra nada: queda guardada como terminada (por si hubiera que recuperarla).
      await prisma.partida.updateMany({ where: { jugadorId, terminada: false }, data: { terminada: true } });
    },

    async borrarClave(jugadorId) {
      await prisma.jugador.updateMany({ where: { id: jugadorId }, data: { claveCifrada: null, claveFinal: null } });
    },

    async desbloquearTemaLibre(jugadorId) {
      await prisma.jugador.upsert({
        where: { id: jugadorId },
        create: { id: jugadorId, temaLibre: true },
        update: { temaLibre: true },
      });
    },

    async sumarGasto(jugadorId, micro, saldoMicro = micro) {
      await prisma.jugador.upsert({
        where: { id: jugadorId },
        create: { id: jugadorId, gastoMicro: BigInt(micro) },
        update: { gastoMicro: { increment: BigInt(micro) } },
      });
      // Todos juegan con la clave del servidor: se descuenta del saldo salvo sin tope (puede quedar un poco por debajo de 0 en el último turno; el siguiente
      // ya no se deja empezar).
      await prisma.jugador.updateMany({ where: { id: jugadorId, sinTope: false }, data: { saldoMicro: { decrement: BigInt(saldoMicro) } } });
    },

    async asegurarJugador(jugadorId) {
      await prisma.jugador.upsert({ where: { id: jugadorId }, create: { id: jugadorId }, update: {} });
    },

    async listaJugadores() {
      // Con el correo y el nombre de Neon Auth si se puede leer (esquema neon_auth); si no, solo los jugadores.
      try {
        const filas = await prisma.$queryRaw<
          { id: string; correo: string | null; nombre: string | null; alta: Date | null; propia: boolean; gasto: bigint; saldo: bigint; sintope: boolean; bloqueado: boolean; admin: boolean; pj: string | null; exp: number | null }[]
        >`SELECT COALESCE(j.id, u.id::text) AS id, u.email AS correo, u.name AS nombre, COALESCE(u."createdAt", j."creadoEn") AS alta,
                 (j."claveCifrada" IS NOT NULL) AS propia, COALESCE(j."gastoMicro", 0) AS gasto, COALESCE(j."saldoMicro", 0) AS saldo,
                 COALESCE(j."sinTope", false) AS sintope, COALESCE(j."bloqueado", false) AS bloqueado, COALESCE(j."administrador", false) AS admin, f.nombre AS pj, f.exp AS exp
            FROM neon_auth."user" u
            FULL OUTER JOIN "Jugador" j ON j.id = u.id::text
            LEFT JOIN "Partida" p ON p."jugadorId" = COALESCE(j.id, u.id::text) AND p.terminada = false
            LEFT JOIN "FichaPJ" f ON f."partidaId" = p.id
           ORDER BY alta ASC NULLS LAST`;
        return filas.map((f) => ({
          id: f.id,
          correo: f.correo,
          nombre: f.nombre,
          alta: f.alta ? new Date(f.alta).toISOString() : null,
          clavePropia: f.propia,
          gastoMicro: Number(f.gasto),
          saldoMicro: Number(f.saldo),
          sinTope: f.sintope,
          bloqueado: f.bloqueado,
          administrador: f.admin,
          nombrePJ: f.pj,
          expPJ: f.exp,
        }));
      } catch {
        const jugadores = await prisma.jugador.findMany({ orderBy: { creadoEn: 'asc' } });
        const partidas = await prisma.partida.findMany({
          where: { jugadorId: { in: jugadores.map((j) => j.id) }, terminada: false },
          select: { jugadorId: true, ficha: { select: { nombre: true, exp: true } } },
        });
        return jugadores.map((j) => {
          const f = partidas.find((p) => p.jugadorId === j.id)?.ficha;
          return {
            id: j.id,
            alta: j.creadoEn.toISOString(),
            clavePropia: Boolean(j.claveCifrada),
            gastoMicro: Number(j.gastoMicro),
            saldoMicro: Number(j.saldoMicro),
            sinTope: j.sinTope,
            bloqueado: j.bloqueado,
            administrador: j.administrador,
            nombrePJ: f?.nombre ?? null,
            expPJ: f?.exp ?? null,
          };
        });
      }
    },

    async cambiarJugador(jugadorId, cambios) {
      await prisma.jugador.upsert({ where: { id: jugadorId }, create: { id: jugadorId, ...cambios }, update: cambios });
    },

    async ajuste(clave) {
      return (await prisma.ajuste.findUnique({ where: { clave } }))?.valor ?? null;
    },

    async guardarAjuste(clave, valor) {
      if (valor === null) await prisma.ajuste.deleteMany({ where: { clave } });
      else await prisma.ajuste.upsert({ where: { clave }, create: { clave, valor }, update: { valor } });
    },

    async recargarSaldo(jugadorId, micro) {
      const j = await prisma.jugador.upsert({
        where: { id: jugadorId },
        create: { id: jugadorId, saldoMicro: BigInt(micro) },
        update: { saldoMicro: { increment: BigInt(micro) } },
      });
      return Number(j.saldoMicro);
    },

    cerrar: () => prisma.$disconnect(),
  };
}
