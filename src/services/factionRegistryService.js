const prisma = require("../database");

async function registerFaction(roleId, name, guildId) {
  return await prisma.factionRegistry.upsert({
    where: { roleId },
    update: { name, guildId },
    create: { roleId, name, guildId },
  });
}

async function deleteFaction(roleId) {
  return await prisma.factionRegistry
    .delete({
      where: { roleId },
    })
    .catch(() => null);
}

async function resetFactionStats(roleId) {
  return await prisma.factionRegistry.update({
    where: { roleId },
    data: { jails: 0, bans: 0, strikes: 0, warnings: 0 },
  });
}

async function getAllRegisteredFactions() {
  return await prisma.factionRegistry.findMany();
}

async function updateFactionStat(roleId, statType, amount) {
  return await prisma.factionRegistry.update({
    where: { roleId },
    data: { [statType]: { increment: amount } },
  });
}

async function setServerMemberRole(guildId, roleId) {
  return await prisma.serverMemberRole.upsert({
    where: { guildId },
    update: { roleId },
    create: { guildId, roleId },
  });
}

async function getServerMemberRole(guildId) {
  return await prisma.serverMemberRole.findUnique({
    where: { guildId },
  });
}

module.exports = {
  registerFaction,
  deleteFaction,
  resetFactionStats,
  getAllRegisteredFactions,
  updateFactionStat,
  setServerMemberRole,
  getServerMemberRole,
};
