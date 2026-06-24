-- AlterTable
ALTER TABLE "FactionRegistry" ADD COLUMN "guildId" TEXT;

-- CreateTable
CREATE TABLE "ServerMemberRole" (
    "guildId" TEXT NOT NULL PRIMARY KEY,
    "roleId" TEXT NOT NULL
);
