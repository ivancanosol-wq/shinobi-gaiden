-- Pantalla de administración (Ivan, 23-12-2026).
ALTER TABLE "Jugador" ADD COLUMN "sinTope" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Jugador" ADD COLUMN "bloqueado" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Jugador" ADD COLUMN "administrador" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "Ajuste" (
    "clave" TEXT NOT NULL,
    "valor" TEXT NOT NULL,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Ajuste_pkey" PRIMARY KEY ("clave")
);
