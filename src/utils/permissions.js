const ABSOLUTE_ADMINS = [
  "1189289786410807476",
  "409470114669264916",
  "1212618873916882964",
];

/**
 * Verifica si un usuario tiene permiso para usar comandos ADMIN
 * @param {import('discord.js').Interaction} interaction
 * @returns {boolean}
 */
async function isAuthorizedAdmin(interaction) {
  if (ABSOLUTE_ADMINS.includes(interaction.user.id)) {
    return true;
  }

  return false;
}

module.exports = {
  ABSOLUTE_ADMINS,
  isAuthorizedAdmin,
};
