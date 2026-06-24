/*
  Warnings:

  - Added the required column `reason` to the `BlacklistEntry` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_BlacklistEntry" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "characterName" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "endDate" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "addedBy" TEXT NOT NULL
);
INSERT INTO "new_BlacklistEntry" ("addedBy", "characterName", "createdAt", "id", "type") SELECT "addedBy", "characterName", "createdAt", "id", "type" FROM "BlacklistEntry";
DROP TABLE "BlacklistEntry";
ALTER TABLE "new_BlacklistEntry" RENAME TO "BlacklistEntry";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
