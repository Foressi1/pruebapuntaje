const prisma = require("../database");

async function setSupervisorRole(guildId, roleId) {
  return await prisma.supervisorConfig.upsert({
    where: { guildId },
    update: { roleId },
    create: { guildId, roleId },
  });
}

async function getAllSupervisorConfigs() {
  return await prisma.supervisorConfig.findMany();
}

module.exports = {
  setSupervisorRole,
  getAllSupervisorConfigs,
};
