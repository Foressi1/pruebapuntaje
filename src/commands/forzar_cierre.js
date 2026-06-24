const {
  SlashCommandBuilder,
  MessageFlags,
  PermissionFlagsBits,
} = require("discord.js");
const { rolloverPanel } = require("../services/cronManager");
const prisma = require("../database");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("forzar_cierre")
    .setDescription("Fuerza el cierre y rotación de un panel para testear")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((option) =>
      option
        .setName("tipo")
        .setDescription("Tipo de panel a cerrar")
        .setRequired(true)
        .addChoices(
          { name: "Semanal", value: "Semanal" },
          { name: "Mensual", value: "Mensual" },
        ),
    ),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const tipo = interaction.options.getString("tipo");
    const config = await prisma.cortesConfig.findUnique({
      where: { guildId: interaction.guildId },
    });

    if (!config) {
      return interaction.editReply(
        "❌ No hay configuraciones de cortes activas en este servidor.",
      );
    }

    await rolloverPanel(interaction.client, config, new Date(), tipo);

    return interaction.editReply(
      `✅ Cierre **${tipo}** forzado correctamente. Revisá el canal para ver el recambio.`,
    );
  },
};
