CREATE TABLE "WorkbenchState" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "state" JSONB NOT NULL,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WorkbenchState_object" CHECK (jsonb_typeof("state") = 'object')
);
