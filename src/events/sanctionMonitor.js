const {
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} = require("discord.js");
const {
  getAllRegisteredFactions,
} = require("../services/factionRegistryService");

const SOURCE_CHANNEL_ID = "1345299498246602815";
const TARGET_CHANNEL_ID = "1513445868890751066";
const TARGET_ROLE_ID = "1397962190966886511";
module.exports = {
  name: "messageCreate",
  async execute(message) {
    if (message.channelId === SOURCE_CHANNEL_ID) {
      console.log("=========================================");
      console.log(`- Autor: ${message.author?.tag}`);
      console.log(`- Webhook ID: ${message.webhookId || "No es webhook"}`);
      console.log(`- Contenido texto: "${message.content}"`);
      console.log(`- Cantidad Embeds: ${message.embeds?.length || 0}`);

      const content = message.content || "";
      const hasRole =
        content.includes(TARGET_ROLE_ID) ||
        content.toLowerCase().includes("miembro faction team");
      console.log(`- ¿Contiene tagueo/nombre válido?: ${hasRole}`);

      if (!message.webhookId && !message.author?.bot) {
        console.log("❌ FILTRO: Ignorado porque no es Bot ni Webhook.");
        console.log("=========================================");
        return;
      }

      if (!hasRole) {
        console.log("❌ FILTRO: Ignorado porque no tiene el tagueo del rol.");
        console.log("=========================================");
        return;
      }

      if (!message.embeds || message.embeds.length === 0) {
        console.log("❌ FILTRO: Ignorado porque no tiene embeds.");
        console.log("=========================================");
        return;
      }

      console.log(
        "✅ TODO OK. Buscando canal de destino en el otro servidor...",
      );

      const targetChannel = await message.client.channels
        .fetch(TARGET_CHANNEL_ID)
        .catch((err) => {
          console.log(`❌ ERROR al buscar canal destino: ${err.message}`);
          return null;
        });

      if (!targetChannel) {
        console.log(
          "❌ ERROR: El bot no tiene acceso al canal destino (¿Está en el otro servidor?).",
        );
        console.log("=========================================");
        return;
      }

      const facciones = await getAllRegisteredFactions();

      const options = facciones
        .slice(0, 25)
        .map((f) =>
          new StringSelectMenuOptionBuilder()
            .setLabel(f.name)
            .setValue(f.roleId),
        );

      const selectMenu = new StringSelectMenuBuilder()
        .setCustomId("sanction_select")
        .setPlaceholder("Asignar sanción a facción...")
        .addOptions(options);

      const row = new ActionRowBuilder().addComponents(selectMenu);

      await targetChannel
        .send({
          content:
            "🔔 **Nueva Sanción Detectada**\nPor favor, asigná esta sanción a la facción correspondiente <@&1480845077755461773>:",
          embeds: message.embeds,
          components: facciones.length > 0 ? [row] : [],
        })
        .catch((err) =>
          console.log(`❌ Error al enviar el mensaje: ${err.message}`),
        );

      console.log("🚀 ¡ENVIADO CON ÉXITO AL OTRO SERVIDOR!");
      console.log("=========================================");
    }
  },
};
