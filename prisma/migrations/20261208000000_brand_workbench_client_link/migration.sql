-- Link a consulting brand to its client in the client-performance workspace. Additive only.
ALTER TABLE "Brand" ADD COLUMN "workbenchClientId" TEXT;

CREATE UNIQUE INDEX "Brand_workbenchClientId_key" ON "Brand"("workbenchClientId");
