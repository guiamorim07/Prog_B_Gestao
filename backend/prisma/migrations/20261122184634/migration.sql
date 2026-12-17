-- AlterTable
ALTER TABLE "Contas" ADD COLUMN "ativo" BOOLEAN NOT NULL DEFAULT true;

-- Existing accounts start as active; keep future writes explicit in the application.
ALTER TABLE "Contas" ALTER COLUMN "ativo" DROP DEFAULT;
