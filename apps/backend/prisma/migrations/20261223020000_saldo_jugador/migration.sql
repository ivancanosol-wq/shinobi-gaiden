-- Saldo por jugador para la clave del servidor (Ivan, 23-12-2026).
ALTER TABLE "Jugador" ADD COLUMN "saldoMicro" BIGINT NOT NULL DEFAULT 0;
