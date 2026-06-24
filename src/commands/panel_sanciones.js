const {
  SlashCommandBuilder,
  ChannelType,
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits,
} = require("discord.js");
const {
  setPanelConfig,
  updateSancionesPanels,
} = require("../services/panelSancionesService");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("panel_sanciones")
    .setDescription("Ancla un panel de estadísticas en vivo de sanciones")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((subcommand) =>
      subcommand
        .setName("miembros")
        .setDescription("Panel de Jails y Bans de miembros")
        .addChannelOption((option) =>
          option
            .setName("canal")
            .setDescription("Canal donde se anclará el panel")
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("facciones")
        .setDescription("Panel de Advertencias y Strikes de la facción")
        .addChannelOption((option) =>
          option
            .setName("canal")
            .setDescription("Canal donde se anclará el panel")
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true),
        ),
    ),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const subcomando = interaction.options.getSubcommand();
    const canal = interaction.options.getChannel("canal");

    const embedTemporal = new EmbedBuilder()
      .setTitle("⏳ Generando Panel...")
      .setColor("#2b2d31")
      .setDescription("Sincronizando datos con la base de datos...");

    const message = await canal.send({ embeds: [embedTemporal] });

    await setPanelConfig(interaction.guildId, subcomando, canal.id, message.id);

    await updateSancionesPanels(interaction.client);

    return interaction.editReply(
      `✅ El panel de **${subcomando}** ha sido anclado correctamente en ${canal}. Se actualizará en vivo cada vez que haya una modificación.`,
    );
  },
};
