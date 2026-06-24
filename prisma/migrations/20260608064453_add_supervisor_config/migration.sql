-- CreateTable
CREATE TABLE "SupervisorConfig" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "guildId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "SupervisorConfig_guildId_key" ON "SupervisorConfig"("guildId");
