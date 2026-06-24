require("dotenv").config();
const { REST, Routes } = require("discord.js");
const fs = require("fs");
const path = require("path");

if (!process.env.DISCORD_TOKEN || !process.env.DISCORD_CLIENT_ID) {
  return console.error(
    "❌ ERROR: Faltan variables en el archivo .env (TOKEN o CLIENT_ID).",
  );
}

const commands = [];
const commandsPath = path.join(__dirname, "commands");
const commandFiles = fs
  .readdirSync(commandsPath)
  .filter((file) => file.endsWith(".js"));

for (const file of commandFiles) {
  const command = require(path.join(commandsPath, file));
  commands.push(command.data.toJSON());
}

const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    console.log(
      `⏳ Registrando ${commands.length} comandos (/) GLOBALES en todos los servidores...`,
    );

    const data = await rest.put(
      Routes.applicationCommands(process.env.DISCORD_CLIENT_ID),
      { body: commands },
    );

    console.log(`✅ ¡Éxito! Discord aceptó ${data.length} comandos globales.`);
    console.log(
      "⚠️ Nota: Los comandos globales pueden tardar hasta 1 hora en propagarse a todos los servidores de Discord.",
    );
  } catch (error) {
    console.error("❌ ERROR DE LA API DE DISCORD:", error);
  }
})();
