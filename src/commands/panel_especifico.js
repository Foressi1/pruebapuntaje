const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  ChannelType,
  MessageFlags,
} = require("discord.js");
const {
  setPanelConfig,
  updatePanelesLideres,
} = require("../services/panelLideresService");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("panel_especifico")
    .setDescription(
      "Ancla el panel oficial de líderes y ganadores (Solo Servidor Principal)",
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption((opt) =>
      opt
        .setName("canal")
        .setDescription("Canal de destino")
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true),
    ),

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const canal = interaction.options.getChannel("canal");

    const embedTemporal = new EmbedBuilder()
      .setTitle("⏳ Generando panel oficial...")
      .setColor("#ffd700");
    const message = await canal.send({ embeds: [embedTemporal] });

    await setPanelConfig(
      interaction.guildId,
      canal.id,
      message.id,
      "especifico",
    );

    await updatePanelesLideres(interaction.client);

    return interaction.editReply(
      `✅ Panel específico (con ganadores del mes) anclado en ${canal}.`,
    );
  },
};
