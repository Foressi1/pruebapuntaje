const { REST, Routes } = require("discord.js");
require("dotenv").config();

const rest = new REST().setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    console.log("⏳ Borrando TODOS los comandos fantasma de Discord...");

    await rest.put(Routes.applicationCommands(process.env.DISCORD_CLIENT_ID), {
      body: [],
    });
    console.log("✅ Comandos globales eliminados.");

    if (process.env.GUILD_ID) {
      await rest.put(
        Routes.applicationGuildCommands(
          process.env.DISCORD_CLIENT_ID,
          process.env.GUILD_ID,
        ),
        { body: [] },
      );
      console.log("✅ Comandos del servidor eliminados.");
    }

    console.log("🚀 ¡Pizarra en blanco! Ahora podés correr tu deploy.js");
  } catch (error) {
    console.error("❌ Error al borrar:", error);
  }
})();
