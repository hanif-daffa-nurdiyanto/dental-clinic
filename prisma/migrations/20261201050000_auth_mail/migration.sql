-- CreateTable
CREATE TABLE "auth_email" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "url" TEXT,
    "binding" TEXT,
    "status" VARCHAR(16) NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leaseUntil" TIMESTAMPTZ(3),
    "providerId" TEXT,
    "errorCode" VARCHAR(64),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "auth_email_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "auth_email_status_nextAttemptAt_idx" ON "auth_email"("status", "nextAttemptAt");

-- CreateIndex
CREATE INDEX "auth_email_userId_binding_expiresAt_idx" ON "auth_email"("userId", "binding", "expiresAt");

-- AddForeignKey
ALTER TABLE "auth_email" ADD CONSTRAINT "auth_email_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;


ALTER TABLE auth_email ADD CONSTRAINT auth_email_status_check CHECK (status IN ('PENDING','DEMO','ACCEPTED','FAILED','EXPIRED') AND attempts >= 0);
