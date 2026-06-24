const { EmbedBuilder } = require("discord.js");
const prisma = require("../database");

async function setBlacklistChannel(guildId, channelId, messageId) {
  const existing = await prisma.blacklistChannel.findFirst({
    where: { guildId },
  });

  if (existing) {
    return await prisma.blacklistChannel.update({
      where: { id: existing.id },
      data: { channelId, messageId },
    });
  }

  return await prisma.blacklistChannel.create({
    data: { guildId, channelId, messageId },
  });
}

async function addBlacklistEntry(
  characterName,
  type,
  reason,
  endDate,
  addedBy,
) {
  return await prisma.blacklistEntry.create({
    data: { characterName, type, reason, endDate, addedBy },
  });
}

async function removeBlacklistEntry(characterName) {
  return await prisma.blacklistEntry.deleteMany({
    where: { characterName },
  });
}

async function getBlacklistEntry(characterName) {
  return await prisma.blacklistEntry.findFirst({
    where: { characterName },
  });
}

async function updateAllBlacklistMessages(client) {
  const channels = await prisma.blacklistChannel.findMany();
  if (channels.length === 0) return;

  const entries = await prisma.blacklistEntry.findMany();

  const formatEntries = (type) => {
    const filtered = entries.filter((e) => e.type === type);
    if (filtered.length === 0) return "Nadie en esta lista.";
    return filtered
      .map(
        (e) =>
          `**${e.characterName}** - Añadido: <t:${Math.floor(e.createdAt.getTime() / 1000)}:R>`,
      )
      .join("\n");
  };

  const embed = new EmbedBuilder()
    .setTitle("📜 Registro de Blacklist - Faction Team")
    .setColor("#2b2d31")
    .addFields(
      { name: "🔴 Permanentes", value: formatEntries("Permanentes") },
      { name: "🟠 Temporales", value: formatEntries("Temporales") },
      { name: "🟡 Rangos", value: formatEntries("Rangos") },
    )
    .setTimestamp();

  for (const config of channels) {
    try {
      const guild = await client.guilds.fetch(config.guildId).catch(() => null);
      if (!guild) continue;

      const channel = await guild.channels
        .fetch(config.channelId)
        .catch(() => null);
      if (!channel) continue;

      const message = await channel.messages
        .fetch(config.messageId)
        .catch(() => null);
      if (!message) continue;

      await message.edit({ embeds: [embed] });
    } catch (error) {}
  }
}

module.exports = {
  setBlacklistChannel,
  addBlacklistEntry,
  removeBlacklistEntry,
  getBlacklistEntry,
  updateAllBlacklistMessages,
};
