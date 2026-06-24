const { EmbedBuilder } = require("discord.js");
const prisma = require("../database");
const { getAllRegisteredFactions } = require("./factionRegistryService");

async function setPanelConfig(guildId, tipo, channelId, messageId) {
  const data =
    tipo === "miembros"
      ? { miembrosChannelId: channelId, miembrosMessageId: messageId }
      : { faccionesChannelId: channelId, faccionesMessageId: messageId };

  return await prisma.panelSancionesConfig.upsert({
    where: { guildId },
    update: data,
    create: { guildId, ...data },
  });
}

async function updateSancionesPanels(client) {
  const configs = await prisma.panelSancionesConfig.findMany();
  const facciones = await getAllRegisteredFactions();

  for (const config of configs) {
    const guild = await client.guilds.fetch(config.guildId).catch(() => null);
    if (!guild) continue;

    if (config.miembrosChannelId && config.miembrosMessageId) {
      try {
        const channel = await guild.channels
          .fetch(config.miembrosChannelId)
          .catch(() => null);
        if (channel) {
          const message = await channel.messages
            .fetch(config.miembrosMessageId)
            .catch(() => null);
          if (message) {
            const embedMiembros = new EmbedBuilder()
              .setTitle("📊 Estadísticas de Sanciones: Miembros")
              .setColor("#ff4500")
              .setDescription(
                "Registro en vivo de las sanciones individuales aplicadas a los miembros de cada facción.\n\n",
              );

            let desc = "";
            facciones.forEach((fac) => {
              desc += `**${fac.name}** (<@&${fac.roleId}>)\n`;
              desc += `> ├ ⛓️ **Jails:** ${fac.jails}\n`;
              desc += `> └ 🔨 **Baneos:** ${fac.bans}\n\n`;
            });

            embedMiembros
              .setDescription(
                embedMiembros.data.description +
                  (desc || "*No hay facciones registradas.*"),
              )
              .setTimestamp();

            await message.edit({ embeds: [embedMiembros] });
          }
        }
      } catch (error) {}
    }

    if (config.faccionesChannelId && config.faccionesMessageId) {
      try {
        const channel = await guild.channels
          .fetch(config.faccionesChannelId)
          .catch(() => null);
        if (channel) {
          const message = await channel.messages
            .fetch(config.faccionesMessageId)
            .catch(() => null);
          if (message) {
            const embedFacciones = new EmbedBuilder()
              .setTitle("🏢 Estadísticas de Sanciones: Facciones")
              .setColor("#ffcc00")
              .setDescription(
                "Registro en vivo de las sanciones administrativas aplicadas a las facciones.\n\n",
              );

            let desc = "";
            facciones.forEach((fac) => {
              desc += `**${fac.name}** (<@&${fac.roleId}>)\n`;
              desc += `> ├ ⚠️ **Advertencias:** ${fac.warnings}\n`;
              desc += `> └ 🛑 **Strikes:** ${fac.strikes}\n\n`;
            });

            embedFacciones
              .setDescription(
                embedFacciones.data.description +
                  (desc || "*No hay facciones registradas.*"),
              )
              .setTimestamp();

            await message.edit({ embeds: [embedFacciones] });
          }
        }
      } catch (error) {}
    }
  }
}

module.exports = {
  setPanelConfig,
  updateSancionesPanels,
};
