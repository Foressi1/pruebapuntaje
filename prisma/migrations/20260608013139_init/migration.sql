-- CreateTable
CREATE TABLE "BlacklistEntry" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "characterName" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "addedBy" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "BlacklistChannel" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "guildId" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "messageId" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "FactionConfig" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "guildId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "threadChannelId" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "CortesConfig" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "guildId" TEXT NOT NULL,
    "reportChannelId" TEXT NOT NULL,
    "scheduleDay" INTEGER NOT NULL,
    "scheduleHour" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "CortesConfig_guildId_key" ON "CortesConfig"("guildId");
