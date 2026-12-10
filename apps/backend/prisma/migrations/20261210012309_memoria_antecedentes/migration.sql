-- AlterTable
ALTER TABLE "Partida" ADD COLUMN     "antecedentes" TEXT,
ADD COLUMN     "antecedentesHasta" INTEGER NOT NULL DEFAULT 0;
