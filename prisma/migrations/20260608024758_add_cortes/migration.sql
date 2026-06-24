/*
  Warnings:

  - You are about to drop the column `reportChannelId` on the `CortesConfig` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_CortesConfig" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "guildId" TEXT NOT NULL,
    "weeklyChannelId" TEXT,
    "weeklyMessageId" TEXT,
    "monthlyChannelId" TEXT,
    "monthlyMessageId" TEXT,
    "scheduleDay" INTEGER,
    "scheduleHour" TEXT
);
INSERT INTO "new_CortesConfig" ("guildId", "id", "scheduleDay", "scheduleHour") SELECT "guildId", "id", "scheduleDay", "scheduleHour" FROM "CortesConfig";
DROP TABLE "CortesConfig";
ALTER TABLE "new_CortesConfig" RENAME TO "CortesConfig";
CREATE UNIQUE INDEX "CortesConfig_guildId_key" ON "CortesConfig"("guildId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
