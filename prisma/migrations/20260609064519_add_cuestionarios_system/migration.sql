-- CreateTable
CREATE TABLE "CuestionarioConfig" (
    "guildId" TEXT NOT NULL PRIMARY KEY,
    "respuestasCanal" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "SeccionCuestionario" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "guildId" TEXT NOT NULL,
    "orden" INTEGER NOT NULL,
    "nombre" TEXT NOT NULL,
    "textoIntro" TEXT
);

-- CreateTable
CREATE TABLE "PreguntaCuestionario" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "seccionId" INTEGER NOT NULL,
    "orden" INTEGER NOT NULL,
    "pregunta" TEXT NOT NULL,
    CONSTRAINT "PreguntaCuestionario_seccionId_fkey" FOREIGN KEY ("seccionId") REFERENCES "SeccionCuestionario" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
