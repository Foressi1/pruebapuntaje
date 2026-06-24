const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags,
} = require("discord.js");
const prisma = require("../database");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("configurar_infracciones")
    .setDescription(
      "Asigna el canal de infracciones para el servidor de una facción específica",
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addRoleOption((option) =>
      option
        .setName("faccion")
        .setDescription("Selecciona el rol de la facción")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("id_canal")
        .setDescription(
          "ID del canal de texto del servidor secundario de esa facción",
        )
        .setRequired(true),
    ),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const faccionRol = interaction.options.getRole("faccion");
    const idCanal = interaction.options.getString("id_canal");

    const faccionDb = await prisma.factionRegistry.findUnique({
      where: { roleId: faccionRol.id },
    });

    if (!faccionDb) {
      return interaction.editReply(
        "❌ Esa facción no se encuentra registrada en el sistema. Usá `/general registrar_faccion` primero.",
      );
    }

    await prisma.factionRegistry.update({
      where: { roleId: faccionRol.id },
      data: { infractionsChannelId: idCanal },
    });

    return interaction.editReply(
      `✅ Canal de infracciones vinculado con éxito a la facción **${faccionDb.name}**.\n> ID Canal Registrado: \`${idCanal}\``,
    );
  },
};
