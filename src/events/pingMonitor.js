const { EmbedBuilder } = require("discord.js");
const {
  getAllRegisteredFactions,
} = require("../services/factionRegistryService");

const LOG_CHANNEL_ID = "1513810387655458946";

module.exports = {
  name: "messageCreate",
  async execute(message) {
    if (!message.guild || message.author.bot) return;

    const hasPing = message.mentions.everyone;

    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const links = message.content.match(urlRegex) || [];

    let hasSpamLink = false;

    if (links.length > 0) {
      const linksSospechosos = links.filter((link) => {
        const lowerLink = link.toLowerCase();
        if (
          lowerLink.includes("tenor.com") ||
          lowerLink.includes("giphy.com") ||
          lowerLink.includes("gfycat.com") ||
          lowerLink.split("?")[0].endsWith(".gif")
        ) {
          return false;
        }
        return true;
      });

      if (linksSospechosos.length > 0) {
        hasSpamLink = true;
      }
    }

    if (!hasPing && !hasSpamLink) return;

    const facciones = await getAllRegisteredFactions();
    const faccionAsociada = facciones.find(
      (f) => f.guildId === message.guildId,
    );

    if (!faccionAsociada) return;

    const logChannel = await message.client.channels
      .fetch(LOG_CHANNEL_ID)
      .catch(() => null);
    if (!logChannel) return;

    let titulo = "🚨 Alerta de Actividad";
    let descripcion = "";
    let color = "#ff0000";

    if (hasPing && hasSpamLink) {
      titulo = "☢️ ALERTA CRÍTICA: Posible Raideo / Spam";
      descripcion =
        "Se detectó un ping general (`@everyone`/`@here`) **acompañado de un enlace externo**.";
      color = "#ff0000";
    } else if (hasPing) {
      titulo = "🔔 Alerta de Mención General";
      descripcion = "Se ha detectado el uso de `@everyone` o `@here`.";
      color = "#ff8c00";
    } else if (hasSpamLink) {
      titulo = "🔗 Alerta de Enlace Sospechoso";
      descripcion = "Se ha detectado un enlace externo (posible SPAM).";
      color = "#eadd00";
    }

    const embedAlert = new EmbedBuilder()
      .setTitle(titulo)
      .setColor(color)
      .setDescription(descripcion)
      .addFields(
        {
          name: "👤 Usuario",
          value: `<@${message.author.id}> (${message.author.tag})`,
          inline: true,
        },
        { name: "🏢 Facción", value: faccionAsociada.name, inline: true },
        {
          name: "📍 Ubicación",
          value: `<#${message.channelId}> en el servidor **${message.guild.name}**`,
          inline: false,
        },
        {
          name: "🔗 Mensaje Original",
          value: `[Ir al mensaje](${message.url})`,
          inline: false,
        },
      )
      .setTimestamp()
      .setFooter({ text: `Guild ID: ${message.guildId}` });

    if (hasSpamLink) {
      embedAlert.addFields({
        name: "📝 Contenido del mensaje",
        value: `\`\`\`${message.content.substring(0, 1000)}\`\`\``,
        inline: false,
      });
    }

    await logChannel.send({ embeds: [embedAlert] });
  },
};
