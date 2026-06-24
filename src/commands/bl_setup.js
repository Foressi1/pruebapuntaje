const {
  SlashCommandBuilder,
  EmbedBuilder,
  ChannelType,
  PermissionFlagsBits,
} = require("discord.js");
const { setBlacklistChannel } = require("../services/blacklistService");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("bl_setup")
    .setDescription("Configura el canal donde se mostrará la Blacklist")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption((option) =>
      option
        .setName("canal")
        .setDescription("Selecciona el canal de texto")
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true),
    ),
  async execute(interaction) {
    const channel = interaction.options.getChannel("canal");

    const embed = new EmbedBuilder()
      .setTitle("📜 Blacklist Activa")
      .setColor("#2b2d31")
      .setDescription("Sincronizando datos...");

    const message = await channel.send({ embeds: [embed] });

    await setBlacklistChannel(interaction.guildId, channel.id, message.id);

    await interaction.reply({
      content: `✅ Sistema de Blacklist anclado correctamente en ${channel}.`,
      ephemeral: true,
    });
  },
};
