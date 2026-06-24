const { getNameChangeChannel } = require("../services/nameChangeService");

module.exports = {
  name: "messageCreate",
  async execute(message) {
    if (!message.guild || message.author.bot) return;

    const config = await getNameChangeChannel(message.guildId);
    if (!config || message.channelId !== config.channelId) return;

    const nuevoNombre = message.content.trim();

    if (nuevoNombre.length === 0) return;

    try {
      await message.member.setNickname(nuevoNombre.substring(0, 32));

      await message.react("✅").catch(() => null);
    } catch (error) {
      console.error(
        `[NameChange] No se pudo cambiar el apodo a ${message.author.tag} en ${message.guild.name}: ${error.message}`,
      );
      await message.react("❌").catch(() => null);
    }
  },
};
