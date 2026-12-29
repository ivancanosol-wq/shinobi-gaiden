import type { Atributos, Cuerpo } from '@shinobi/motor';
import { Prisma, type Estacion, type PrismaClient, type RangoMision, type RangoShinobi, type TipoMision } from '@prisma/client';

/**
 * Acceso a la base de datos para la Sesión: la misión en curso, los NPC
 * importantes con su Vínculo (normas 16), el resumen de la historia
 * (normas 19) y los cambios de la ficha que hace el narrador con herramientas.
 * Las fichas de NPC nunca se mandan a la app.
 */

export interface MisionSesion {
  id: string;
  tipo: TipoMision;
  rangoInicial: RangoMision;
  rangoFinal: RangoMision | null;
  /** Estado libre de la misión: Vínculo cambiado en esta misión, notas… */
  estado: Record<string, unknown>;
  /** Misión de aprendizaje: lo que se aprende al aprobar (normas 11), elegido en el formulario. */
  objetivoAprendizaje?: Record<string, unknown> | null;
}

export interface NpcSesion {
  id: string;
  nombre: string;
  papel: string;
  rango: RangoShinobi;
  vinculo: number;
  estado: string;
  ficha: Record<string, unknown>;
}

/** Una misión terminada en el diario de la partida (normas 19). */
export interface EntradaDiario {
  tipo: TipoMision;
  rangoFinal: RangoMision;
  resultado: 'EXITO' | 'FRACASO' | 'ABANDONO';
  resumen: string;
  /** Solo para el narrador: nunca se mandan a la app. */
  notasSecretas: string;
  /** Lo que dio el motor y la fecha del mundo en que acabó. */
  recompensa: { exp: number; ryos: number; fechaMundo: string; nuevoRango?: string };
  terminadaEn: string;
}

export interface ContextoSesion {
  mision: MisionSesion | null;
  npcs: NpcSesion[];
  /** Diario: resumen de cada misión terminada, de la más antigua a la última. */
  diario: EntradaDiario[];
  /** Hechos anotados desde que terminó la última misión (la misión en curso). */
  historia: { fechaMundo: string; resumen: string }[];
  marcaBingo: number;
  /** Párrafo con las misiones antiguas (memoria que envejece). */
  antecedentes?: { texto: string; hasta: number } | null;
}

export interface CambiosFicha {
  vidaActual?: number;
  chakraActual?: number;
  bingo?: number;
  exp?: number;
  ryos?: number;
  rango?: RangoShinobi;
  pendientes?: Record<string, number>;
  /** Reparto al subir de nivel (normas 8.1): atributos y cuerpo base. */
  atributos?: Atributos;
  cuerpo?: Cuerpo;
  datos?: Record<string, unknown>;
}

export interface DatosSesion {
  contexto(partidaId: string): Promise<ContextoSesion>;
  empezarMision(partidaId: string, tipo: TipoMision, rango: RangoMision, objetivoAprendizaje?: Record<string, unknown>): Promise<MisionSesion>;
  actualizarMision(misionId: string, cambios: { rangoFinal?: RangoMision; estado?: Record<string, unknown> }): Promise<void>;
  /** Cierra la misión y aplica a la ficha y a la partida lo que ganó, todo junto. */
  terminarMision(
    partidaId: string,
    misionId: string,
    fin: {
      resultado: 'EXITO' | 'FRACASO' | 'ABANDONO';
      rangoFinal: RangoMision;
      ficha: CambiosFicha;
      contadorAprendizaje: number;
      /** Fecha del mundo nueva (normas 4.3 y 11: 30 días por aprendizaje). */
      fecha?: { diaMundo: number; estacionMundo: 'PRIMAVERA' | 'VERANO' | 'OTONO' | 'INVIERNO'; anioMundo: number };
      resumen: string;
      notasSecretas: string;
      recompensa: EntradaDiario['recompensa'];
    },
  ): Promise<void>;
  actualizarFicha(partidaId: string, cambios: CambiosFicha): Promise<void>;
  actualizarPartida(partidaId: string, cambios: { marcaBingo?: number; terminada?: boolean; diaMundo?: number; estacionMundo?: Estacion; anioMundo?: number }): Promise<void>;
  guardarNpc(partidaId: string, npc: Omit<NpcSesion, 'id'>): Promise<NpcSesion>;
  actualizarNpc(npcId: string, cambios: { vinculo?: number; estado?: string; ficha?: Record<string, unknown> }): Promise<void>;
  /** Anota un hecho; si se refiere a NPC, va ligado a ellos y solo se lee cuando salen. */
  anotarHistoria(partidaId: string, fechaMundo: string, resumen: string, personajes?: string[]): Promise<void>;
  /** Guarda el párrafo de antecedentes rehecho (memoria que envejece). */
  guardarAntecedentes(partidaId: string, texto: string, hasta: number): Promise<void>;
  /** Hechos ligados a estos NPC, de toda la partida (para cuando van a salir en escena). */
  hechosDe(partidaId: string, nombres: string[]): Promise<{ fechaMundo: string; resumen: string; personajes: string[] }[]>;
}

const json = (v: unknown) => v as Prisma.InputJsonValue;

export function crearDatosSesionPrisma(prisma: PrismaClient): DatosSesion {
  const aMision = (m: { id: string; tipo: TipoMision; rangoInicial: RangoMision; rangoFinal: RangoMision | null; estado: unknown; objetivoAprendizaje?: unknown }): MisionSesion => ({
    id: m.id,
    tipo: m.tipo,
    rangoInicial: m.rangoInicial,
    rangoFinal: m.rangoFinal,
    estado: (m.estado as Record<string, unknown>) ?? {},
    objetivoAprendizaje: (m.objetivoAprendizaje as Record<string, unknown> | null) ?? null,
  });
  const aNpc = (n: { id: string; nombre: string; papel: string; rango: RangoShinobi; vinculo: number; estado: string; ficha: unknown }): NpcSesion => ({
    id: n.id,
    nombre: n.nombre,
    papel: n.papel,
    rango: n.rango,
    vinculo: n.vinculo,
    estado: n.estado,
    ficha: (n.ficha as Record<string, unknown>) ?? {},
  });
  const aDiario = (m: { tipo: TipoMision; rangoFinal: RangoMision | null; rangoInicial: RangoMision; resultado: string | null; resumen: string | null; recompensa: unknown; estado: unknown; terminadaEn: Date | null }): EntradaDiario => ({
    tipo: m.tipo,
    rangoFinal: m.rangoFinal ?? m.rangoInicial,
    resultado: (m.resultado ?? 'EXITO') as EntradaDiario['resultado'],
    resumen: m.resumen ?? '',
    notasSecretas: String(((m.estado as Record<string, unknown>) ?? {}).notasSecretas ?? ''),
    recompensa: (m.recompensa as EntradaDiario['recompensa']) ?? { exp: 0, ryos: 0, fechaMundo: '' },
    terminadaEn: (m.terminadaEn ?? new Date(0)).toISOString(),
  });
  const datosFicha = (c: CambiosFicha) => ({
    ...(c.vidaActual !== undefined ? { vidaActual: c.vidaActual } : {}),
    ...(c.chakraActual !== undefined ? { chakraActual: c.chakraActual } : {}),
    ...(c.bingo !== undefined ? { bingo: c.bingo } : {}),
    ...(c.exp !== undefined ? { exp: c.exp } : {}),
    ...(c.ryos !== undefined ? { ryos: c.ryos } : {}),
    ...(c.rango !== undefined ? { rango: c.rango } : {}),
    ...(c.pendientes !== undefined ? { pendientes: json(c.pendientes) } : {}),
    ...(c.atributos !== undefined ? { atributos: json(c.atributos) } : {}),
    ...(c.cuerpo !== undefined ? { cuerpo: json(c.cuerpo) } : {}),
    ...(c.datos !== undefined ? { datos: json(c.datos) } : {}),
  });

  return {
    async contexto(partidaId) {
      const [partida, mision, npcs, terminadas] = await Promise.all([
        prisma.partida.findUniqueOrThrow({ where: { id: partidaId }, select: { marcaBingo: true, antecedentes: true, antecedentesHasta: true } }),
        prisma.mision.findFirst({ where: { partidaId, activa: true }, orderBy: { creadaEn: 'desc' } }),
        prisma.npcImportante.findMany({ where: { partidaId }, orderBy: { actualizadoEn: 'desc' } }),
        prisma.mision.findMany({ where: { partidaId, activa: false, terminadaEn: { not: null } }, orderBy: { terminadaEn: 'asc' } }),
      ]);
      // Lo de misiones ya cerradas está en su resumen: solo se pasan los hechos posteriores.
      const desde = terminadas.at(-1)?.terminadaEn ?? new Date(0);
      // Solo los hechos generales: los ligados a un NPC se leen con su ficha (consultar_npc).
      const historia = await prisma.entradaHistoria.findMany({
        where: { partidaId, creadaEn: { gt: desde }, personajes: { isEmpty: true } },
        orderBy: { creadaEn: 'asc' },
      });
      return {
        mision: mision ? aMision(mision) : null,
        npcs: npcs.map(aNpc),
        diario: terminadas.map(aDiario),
        historia: historia.map((h) => ({ fechaMundo: h.fechaMundo, resumen: h.resumen })),
        marcaBingo: partida.marcaBingo,
        antecedentes: partida.antecedentes ? { texto: partida.antecedentes, hasta: partida.antecedentesHasta } : null,
      };
    },

    async empezarMision(partidaId, tipo, rango, objetivoAprendizaje) {
      return aMision(
        await prisma.mision.create({
          data: { partidaId, tipo, rangoInicial: rango, rangoFinal: rango, ...(objetivoAprendizaje ? { objetivoAprendizaje: json(objetivoAprendizaje) } : {}) },
        }),
      );
    },

    async actualizarMision(misionId, cambios) {
      await prisma.mision.update({
        where: { id: misionId },
        data: {
          ...(cambios.rangoFinal ? { rangoFinal: cambios.rangoFinal } : {}),
          ...(cambios.estado ? { estado: json(cambios.estado) } : {}),
        },
      });
    },

    async terminarMision(partidaId, misionId, fin) {
      await prisma.$transaction([
        prisma.mision.update({
          where: { id: misionId },
          data: {
            activa: false,
            resultado: fin.resultado,
            rangoFinal: fin.rangoFinal,
            terminadaEn: new Date(),
            resumen: fin.resumen,
            recompensa: json(fin.recompensa),
            estado: json({ notasSecretas: fin.notasSecretas }),
          },
        }),
        prisma.fichaPJ.update({ where: { partidaId }, data: datosFicha(fin.ficha) }),
        prisma.partida.update({ where: { id: partidaId }, data: { contadorAprendizaje: fin.contadorAprendizaje, ...(fin.fecha ?? {}) } }),
      ]);
    },

    async actualizarFicha(partidaId, cambios) {
      await prisma.fichaPJ.update({ where: { partidaId }, data: datosFicha(cambios) });
    },

    async actualizarPartida(partidaId, cambios) {
      await prisma.partida.update({ where: { id: partidaId }, data: cambios });
    },

    async guardarNpc(partidaId, npc) {
      const existente = await prisma.npcImportante.findFirst({ where: { partidaId, nombre: npc.nombre } });
      const data = { nombre: npc.nombre, papel: npc.papel, rango: npc.rango, ficha: json(npc.ficha) };
      return aNpc(
        existente
          ? await prisma.npcImportante.update({ where: { id: existente.id }, data })
          : await prisma.npcImportante.create({ data: { ...data, partidaId, vinculo: npc.vinculo, estado: npc.estado as never } }),
      );
    },

    async actualizarNpc(npcId, cambios) {
      await prisma.npcImportante.update({
        where: { id: npcId },
        data: {
          ...(cambios.vinculo !== undefined ? { vinculo: cambios.vinculo } : {}),
          ...(cambios.estado !== undefined ? { estado: cambios.estado as never } : {}),
          ...(cambios.ficha !== undefined ? { ficha: json(cambios.ficha) } : {}),
        },
      });
    },

    async guardarAntecedentes(partidaId, texto, hasta) {
      await prisma.partida.update({ where: { id: partidaId }, data: { antecedentes: texto, antecedentesHasta: hasta } });
    },

    async anotarHistoria(partidaId, fechaMundo, resumen, personajes = []) {
      await prisma.entradaHistoria.create({ data: { partidaId, fechaMundo, resumen, personajes } });
    },

    async hechosDe(partidaId, nombres) {
      if (nombres.length === 0) return [];
      const filas = await prisma.entradaHistoria.findMany({
        where: { partidaId, personajes: { hasSome: nombres } },
        orderBy: { creadaEn: 'asc' },
      });
      return filas.map((h) => ({ fechaMundo: h.fechaMundo, resumen: h.resumen, personajes: h.personajes }));
    },
  };
}
