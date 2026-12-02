-- CreateTable
CREATE TABLE "Jugador" (
    "id" TEXT NOT NULL,
    "claveCifrada" TEXT,
    "claveFinal" TEXT,
    "gastoMicro" BIGINT NOT NULL DEFAULT 0,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Jugador_pkey" PRIMARY KEY ("id")
);
