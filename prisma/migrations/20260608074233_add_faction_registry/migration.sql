-- CreateTable
CREATE TABLE "FactionRegistry" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "roleId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sanctions" INTEGER NOT NULL DEFAULT 0
);

-- CreateIndex
CREATE UNIQUE INDEX "FactionRegistry_roleId_key" ON "FactionRegistry"("roleId");
