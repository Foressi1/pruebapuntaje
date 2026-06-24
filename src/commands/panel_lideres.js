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
    .setName("panel_lideres")
    .setDescription(
      "Ancla un panel auto-actualizable con los líderes de las facciones registradas",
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
      .setTitle("⏳ Sincronizando datos generales...")
      .setColor("#2b2d31");
    const message = await canal.send({ embeds: [embedTemporal] });

    // Guardamos en la base de datos con el tag 'general'
    await setPanelConfig(interaction.guildId, canal.id, message.id, "general");

    // Forzamos la primera actualización
    await updatePanelesLideres(interaction.client);

    return interaction.editReply(
      `✅ Panel general anclado correctamente en ${canal}.`,
    );
  },
};
