const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("rastrear")
    .setDescription(
      "Busca en qué servidores (donde está el bot) se encuentra un usuario",
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((option) =>
      option
        .setName("usuario")
        .setDescription("El usuario a buscar")
        .setRequired(true),
    ),

  async execute(interaction) {
    await interaction.deferReply();
    const user = interaction.options.getUser("usuario");
    const guilds = interaction.client.guilds.cache;

    let servidoresEncontrados = [];

    for (const guild of guilds.values()) {
      try {
        const member = await guild.members.fetch(user.id).catch(() => null);
        if (member) {
          servidoresEncontrados.push(
            `> 📌 **${guild.name}**\n> 🔗 [Acceso Rápido](https://discord.com/channels/${guild.id})\n`,
          );
        }
      } catch (error) {}
    }

    const embed = new EmbedBuilder()
      .setTitle(`🔍 Rastreo de Usuario: ${user.username}`)
      .setThumbnail(user.displayAvatarURL())
      .setColor("#2b2d31");

    if (servidoresEncontrados.length === 0) {
      embed.setDescription(
        `❌ El usuario <@${user.id}> no comparte ningún servidor con el bot.`,
      );
    } else {
      embed.setDescription(
        `El usuario fue encontrado en **${servidoresEncontrados.length}** servidores:\n\n` +
          servidoresEncontrados.join("\n"),
      );
    }

    return interaction.editReply({ embeds: [embed] });
  },
};
