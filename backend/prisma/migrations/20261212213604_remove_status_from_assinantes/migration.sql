-- AlterTable
ALTER TABLE "Assinantes" DROP COLUMN "status";

-- The status field is no longer part of the application schema.
DROP TYPE "StatusAssinante";
