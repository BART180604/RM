-- Activation d'invitation : seul le hash du jeton est stocké, avec expiration
ALTER TABLE "User" ADD COLUMN     "activationExpiresAt" TIMESTAMP(3),
ADD COLUMN     "activationTokenHash" TEXT;

CREATE INDEX "User_activationTokenHash_idx" ON "User"("activationTokenHash");
