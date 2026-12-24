-- CreateEnum
CREATE TYPE "DocumentPart" AS ENUM ('GEN', 'ENR', 'AD', 'AMDT', 'SUP', 'AIC', 'NOTAM', 'REGULATION', 'ICAO');

-- CreateEnum
CREATE TYPE "DocumentPermission" AS ENUM ('UNKNOWN', 'LINK', 'REDISTRIBUTE');

-- AlterTable
ALTER TABLE "learning_resources" ADD COLUMN     "document_id" UUID;

-- CreateTable
CREATE TABLE "reference_documents" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "key" VARCHAR(80) NOT NULL,
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "scope" "ResourceScope" NOT NULL,
    "part" "DocumentPart" NOT NULL,
    "published_on" DATE,
    "revision" TEXT,
    "effective_on" DATE,
    "follows_airac" BOOLEAN NOT NULL,
    "verified_on" DATE,
    "withdrawn_on" DATE,
    "url" TEXT,
    "permission" "DocumentPermission" NOT NULL,
    "permission_reference" TEXT,

    CONSTRAINT "reference_documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "reference_documents_key_key" ON "reference_documents"("key");

-- CreateIndex
CREATE INDEX "learning_resources_document_id_idx" ON "learning_resources"("document_id");

-- AddForeignKey
ALTER TABLE "learning_resources" ADD CONSTRAINT "learning_resources_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "reference_documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Written by hand from here on.

-- Number 0 holds the subjects outside the three years: the Tunisian aeronautical documentation.
ALTER TABLE "years" DROP CONSTRAINT "years_number_range";
ALTER TABLE "years" ADD CONSTRAINT "years_number_range" CHECK ("number" BETWEEN 0 AND 3);

-- A copy may only be offered with a recorded permission, and a check must name what was read.
ALTER TABLE "reference_documents"
  ADD CONSTRAINT "reference_documents_permission" CHECK (
    "permission" <> 'REDISTRIBUTE' OR "permission_reference" IS NOT NULL
  ),
  ADD CONSTRAINT "reference_documents_verified_revision" CHECK (
    "verified_on" IS NULL OR "revision" IS NOT NULL
  );

GRANT SELECT ON "reference_documents" TO "atc_app";
