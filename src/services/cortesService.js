const prisma = require("../database");

async function setFactionChannel(guildId, roleId, threadChannelId) {
  const existing = await prisma.factionConfig.findFirst({
    where: { guildId, roleId },
  });

  if (existing) {
    return await prisma.factionConfig.update({
      where: { id: existing.id },
      data: { threadChannelId },
    });
  }

  return await prisma.factionConfig.create({
    data: { guildId, roleId, threadChannelId },
  });
}

async function setPanelConfig(guildId, type, channelId, messageId) {
  const data =
    type === "mensual"
      ? { monthlyChannelId: channelId, monthlyMessageId: messageId }
      : { weeklyChannelId: channelId, weeklyMessageId: messageId };

  return await prisma.cortesConfig.upsert({
    where: { guildId },
    update: data,
    create: { guildId, ...data },
  });
}

async function setCortesSchedule(guildId, scheduleDay, scheduleHour) {
  return await prisma.cortesConfig.upsert({
    where: { guildId },
    update: { scheduleDay, scheduleHour },
    create: { guildId, scheduleDay, scheduleHour },
  });
}

async function removeFactionChannel(guildId, roleId) {
  return await prisma.factionConfig.deleteMany({
    where: { guildId, roleId },
  });
}

module.exports = {
  setFactionChannel,
  setPanelConfig,
  setCortesSchedule,
  removeFactionChannel,
};
