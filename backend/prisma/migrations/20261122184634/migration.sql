/*
  Warnings:

  - Added the required column `ativo` to the `Contas` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Contas" ADD COLUMN     "ativo" BOOLEAN NOT NULL;
