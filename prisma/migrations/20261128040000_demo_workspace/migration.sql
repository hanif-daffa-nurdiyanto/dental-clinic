BEGIN;
ALTER TABLE "user" ADD COLUMN "isDemo" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "clinic" ADD COLUMN "isDemoTemplate" BOOLEAN NOT NULL DEFAULT false;
UPDATE "clinic" SET "isDemoTemplate" = true WHERE "id" = 'seed-core-clinic' AND "slug" = 'seed-toothtrackr-demo';

CREATE TABLE "demo_workspace" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "ownerUserId" TEXT NOT NULL UNIQUE REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "sessionId" TEXT UNIQUE REFERENCES "session"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "clinicId" TEXT NOT NULL UNIQUE REFERENCES "clinic"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  "lastResetAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "demo_workspace_expiry_check" CHECK ("expiresAt" > "createdAt")
);
CREATE INDEX "demo_workspace_expiresAt_idx" ON "demo_workspace"("expiresAt");

-- Fail closed even if a future service attempts to attach a normal principal,
-- another user's session, or the shared template to a workspace.
CREATE FUNCTION "validate_demo_workspace"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "user" WHERE "id" = NEW."ownerUserId" AND "isDemo")
    OR EXISTS (SELECT 1 FROM "clinic" WHERE "id" = NEW."clinicId" AND "isDemoTemplate")
    OR (NEW."sessionId" IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM "session" WHERE "id" = NEW."sessionId" AND "userId" = NEW."ownerUserId"
    )) THEN
    RAISE EXCEPTION 'Invalid demo workspace binding' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'UPDATE' AND (NEW."ownerUserId" <> OLD."ownerUserId" OR NEW."clinicId" <> OLD."clinicId"
    OR NEW."sessionId" IS DISTINCT FROM OLD."sessionId" AND NEW."sessionId" IS NOT NULL) THEN
    RAISE EXCEPTION 'Demo workspace ownership is immutable' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "demo_workspace_binding" BEFORE INSERT OR UPDATE ON "demo_workspace"
  FOR EACH ROW EXECUTE FUNCTION "validate_demo_workspace"();
COMMIT;
