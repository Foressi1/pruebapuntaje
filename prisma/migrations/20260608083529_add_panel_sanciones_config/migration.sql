-- CreateTable
CREATE TABLE "PanelSancionesConfig" (
    "guildId" TEXT NOT NULL PRIMARY KEY,
    "miembrosChannelId" TEXT,
    "miembrosMessageId" TEXT,
    "faccionesChannelId" TEXT,
    "faccionesMessageId" TEXT
);
