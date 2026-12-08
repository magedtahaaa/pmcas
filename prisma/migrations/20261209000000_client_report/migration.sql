-- Client-facing report versions for consulting audits. Additive only.
CREATE TYPE "ClientReportStatus" AS ENUM ('APPROVED', 'PUBLISHED', 'WITHDRAWN');

CREATE TABLE "ClientReport" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "auditId" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "status" "ClientReportStatus" NOT NULL DEFAULT 'APPROVED',
    "document" JSONB NOT NULL,
    "approvedByName" TEXT,
    "approvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClientReport_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ClientReport_reference_key" ON "ClientReport"("reference");
CREATE UNIQUE INDEX "ClientReport_auditId_version_key" ON "ClientReport"("auditId", "version");
CREATE INDEX "ClientReport_brandId_idx" ON "ClientReport"("brandId");
CREATE INDEX "ClientReport_status_idx" ON "ClientReport"("status");

ALTER TABLE "ClientReport" ADD CONSTRAINT "ClientReport_auditId_fkey" FOREIGN KEY ("auditId") REFERENCES "Audit"("id") ON DELETE CASCADE ON UPDATE CASCADE;
