const prisma = require("../database");

async function setNameChangeChannel(guildId, channelId) {
  return await prisma.nameChangeConfig.upsert({
    where: { guildId },
    update: { channelId },
    create: { guildId, channelId },
  });
}

async function getNameChangeChannel(guildId) {
  return await prisma.nameChangeConfig.findUnique({
    where: { guildId },
  });
}

module.exports = {
  setNameChangeChannel,
  getNameChangeChannel,
};
