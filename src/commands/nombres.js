const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  MessageFlags,
} = require("discord.js");
const { setNameChangeChannel } = require("../services/nameChangeService");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("nombres")
    .setDescription("Configuración del sistema automático de nombres")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((subcommand) =>
      subcommand
        .setName("setup")
        .setDescription(
          "Asigna el canal donde los usuarios enviarán su nuevo nombre",
        )
        .addChannelOption((option) =>
          option
            .setName("canal")
            .setDescription("Canal de texto a monitorear")
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true),
        ),
    ),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const canal = interaction.options.getChannel("canal");

    await setNameChangeChannel(interaction.guildId, canal.id);

    return interaction.editReply(
      `✅ El canal ${canal} fue configurado con éxito para el cambio automático de nombres en este servidor.`,
    );
  },
};
