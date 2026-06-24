/*
  Warnings:

  - You are about to drop the column `sanctions` on the `FactionRegistry` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_FactionRegistry" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "roleId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "jails" INTEGER NOT NULL DEFAULT 0,
    "bans" INTEGER NOT NULL DEFAULT 0,
    "strikes" INTEGER NOT NULL DEFAULT 0,
    "warnings" INTEGER NOT NULL DEFAULT 0
);
INSERT INTO "new_FactionRegistry" ("id", "name", "roleId") SELECT "id", "name", "roleId" FROM "FactionRegistry";
DROP TABLE "FactionRegistry";
ALTER TABLE "new_FactionRegistry" RENAME TO "FactionRegistry";
CREATE UNIQUE INDEX "FactionRegistry_roleId_key" ON "FactionRegistry"("roleId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
