-- CreateEnum
CREATE TYPE "Estacion" AS ENUM ('PRIMAVERA', 'VERANO', 'OTONO', 'INVIERNO');

-- CreateEnum
CREATE TYPE "Aldea" AS ENUM ('KONOHA', 'KIRI', 'SUNA', 'IWA', 'KUMO');

-- CreateEnum
CREATE TYPE "RangoShinobi" AS ENUM ('ACADEMIA', 'GENIN', 'CHUNIN', 'TOKUBETSU_JONIN', 'JONIN', 'ANBU', 'SANNIN', 'KAGE');

-- CreateEnum
CREATE TYPE "RangoMision" AS ENUM ('E', 'D', 'C', 'B', 'A', 'A_PLUS', 'S');

-- CreateEnum
CREATE TYPE "TipoMision" AS ENUM ('ACADEMIA', 'NORMAL', 'EXAMEN', 'APRENDIZAJE');

-- CreateEnum
CREATE TYPE "ResultadoMision" AS ENUM ('EXITO', 'FRACASO', 'ABANDONO');

-- CreateEnum
CREATE TYPE "EstadoNpc" AS ENUM ('VIVO', 'MUERTO', 'VILLANO', 'DESAPARECIDO');

-- CreateEnum
CREATE TYPE "ModoChat" AS ENUM ('CREACION', 'SESION', 'APRENDIZAJE', 'TIENDA', 'FICHA', 'NORMAS');

-- CreateEnum
CREATE TYPE "Autor" AS ENUM ('JUGADOR', 'CLAUDE', 'SISTEMA');

-- CreateTable
CREATE TABLE "Partida" (
    "id" TEXT NOT NULL,
    "jugadorId" TEXT NOT NULL,
    "creadaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadaEn" TIMESTAMP(3) NOT NULL,
    "terminada" BOOLEAN NOT NULL DEFAULT false,
    "diaMundo" INTEGER NOT NULL DEFAULT 1,
    "estacionMundo" "Estacion" NOT NULL DEFAULT 'PRIMAVERA',
    "anioMundo" INTEGER NOT NULL DEFAULT 100,
    "contadorAprendizaje" INTEGER NOT NULL DEFAULT 0,
    "marcaBingo" INTEGER NOT NULL DEFAULT 0,
    "decisionesAnalogia" JSONB NOT NULL DEFAULT '[]',

    CONSTRAINT "Partida_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FichaPJ" (
    "id" TEXT NOT NULL,
    "partidaId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "aldea" "Aldea" NOT NULL,
    "clan" TEXT NOT NULL,
    "rango" "RangoShinobi" NOT NULL DEFAULT 'ACADEMIA',
    "exp" INTEGER NOT NULL DEFAULT 0,
    "ryos" INTEGER NOT NULL,
    "bingo" INTEGER NOT NULL DEFAULT 0,
    "vidaActual" INTEGER NOT NULL,
    "chakraActual" INTEGER NOT NULL,
    "atributos" JSONB NOT NULL,
    "cuerpo" JSONB NOT NULL,
    "pendientes" JSONB NOT NULL DEFAULT '{"atributo":0,"cuerpo":0,"ramaGratis":0}',
    "datos" JSONB NOT NULL,
    "actualizadaEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FichaPJ_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NpcImportante" (
    "id" TEXT NOT NULL,
    "partidaId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "papel" TEXT NOT NULL,
    "rango" "RangoShinobi" NOT NULL,
    "vinculo" INTEGER NOT NULL DEFAULT 0,
    "estado" "EstadoNpc" NOT NULL DEFAULT 'VIVO',
    "ficha" JSONB NOT NULL,
    "delMundo" BOOLEAN NOT NULL DEFAULT false,
    "esCivil" BOOLEAN NOT NULL DEFAULT false,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NpcImportante_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EntradaHistoria" (
    "id" TEXT NOT NULL,
    "partidaId" TEXT NOT NULL,
    "fechaMundo" TEXT NOT NULL,
    "resumen" TEXT NOT NULL,
    "creadaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EntradaHistoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Mision" (
    "id" TEXT NOT NULL,
    "partidaId" TEXT NOT NULL,
    "tipo" "TipoMision" NOT NULL,
    "rangoInicial" "RangoMision" NOT NULL,
    "rangoFinal" "RangoMision",
    "resultado" "ResultadoMision",
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "estado" JSONB NOT NULL DEFAULT '{}',
    "objetivoAprendizaje" JSONB,
    "enPausaExamen" BOOLEAN NOT NULL DEFAULT false,
    "creadaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "terminadaEn" TIMESTAMP(3),

    CONSTRAINT "Mision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Mensaje" (
    "id" TEXT NOT NULL,
    "partidaId" TEXT NOT NULL,
    "misionId" TEXT,
    "modo" "ModoChat" NOT NULL,
    "autor" "Autor" NOT NULL,
    "contenido" TEXT NOT NULL,
    "herramientas" JSONB,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Mensaje_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Partida_jugadorId_idx" ON "Partida"("jugadorId");

-- CreateIndex
CREATE UNIQUE INDEX "FichaPJ_partidaId_key" ON "FichaPJ"("partidaId");

-- CreateIndex
CREATE INDEX "NpcImportante_partidaId_idx" ON "NpcImportante"("partidaId");

-- CreateIndex
CREATE INDEX "EntradaHistoria_partidaId_creadaEn_idx" ON "EntradaHistoria"("partidaId", "creadaEn");

-- CreateIndex
CREATE INDEX "Mision_partidaId_activa_idx" ON "Mision"("partidaId", "activa");

-- CreateIndex
CREATE INDEX "Mensaje_partidaId_modo_creadoEn_idx" ON "Mensaje"("partidaId", "modo", "creadoEn");

-- AddForeignKey
ALTER TABLE "FichaPJ" ADD CONSTRAINT "FichaPJ_partidaId_fkey" FOREIGN KEY ("partidaId") REFERENCES "Partida"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NpcImportante" ADD CONSTRAINT "NpcImportante_partidaId_fkey" FOREIGN KEY ("partidaId") REFERENCES "Partida"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EntradaHistoria" ADD CONSTRAINT "EntradaHistoria_partidaId_fkey" FOREIGN KEY ("partidaId") REFERENCES "Partida"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mision" ADD CONSTRAINT "Mision_partidaId_fkey" FOREIGN KEY ("partidaId") REFERENCES "Partida"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mensaje" ADD CONSTRAINT "Mensaje_partidaId_fkey" FOREIGN KEY ("partidaId") REFERENCES "Partida"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mensaje" ADD CONSTRAINT "Mensaje_misionId_fkey" FOREIGN KEY ("misionId") REFERENCES "Mision"("id") ON DELETE SET NULL ON UPDATE CASCADE;
