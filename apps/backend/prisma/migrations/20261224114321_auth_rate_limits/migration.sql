/*
  Warnings:

  - You are about to drop the column `csrf_secret_hash` on the `sessions` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "sessions" DROP COLUMN "csrf_secret_hash";

-- CreateTable
CREATE TABLE "rate_limits" (
    "key" VARCHAR(100) NOT NULL,
    "points" INTEGER NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "rate_limits_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "rate_limits_expires_at_idx" ON "rate_limits"("expires_at");

GRANT SELECT, INSERT, UPDATE, DELETE ON "rate_limits" TO "atc_app";
