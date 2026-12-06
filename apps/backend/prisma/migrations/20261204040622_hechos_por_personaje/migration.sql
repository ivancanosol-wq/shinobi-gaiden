-- AlterTable
ALTER TABLE "EntradaHistoria" ADD COLUMN     "personajes" TEXT[] DEFAULT ARRAY[]::TEXT[];
