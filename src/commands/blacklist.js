const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  MessageFlags,
} = require("discord.js");
const {
  addBlacklistEntry,
  removeBlacklistEntry,
  updateAllBlacklistMessages,
} = require("../services/blacklistService");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("blacklist")
    .setDescription("Gestiona la lista negra de facciones")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((subcommand) =>
      subcommand
        .setName("add")
        .setDescription("Añade un usuario a la blacklist")
        .addStringOption((option) =>
          option
            .setName("usuario")
            .setDescription("Nombre_Apellido IC")
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("tipo")
            .setDescription("Tipo de sanción")
            .setRequired(true)
            .addChoices(
              { name: "Permanentes", value: "Permanentes" },
              { name: "Temporales", value: "Temporales" },
              { name: "Rangos", value: "Rangos" },
            ),
        )
        .addStringOption((option) =>
          option
            .setName("razon")
            .setDescription("Motivo de la sanción")
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("fecha_fin")
            .setDescription(
              "Fecha de finalización (Obligatorio si es Temporal)",
            )
            .setRequired(false),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("remove")
        .setDescription("Elimina a un usuario de la blacklist")
        .addStringOption((option) =>
          option
            .setName("usuario")
            .setDescription("Nombre_Apellido IC")
            .setRequired(true),
        ),
    ),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const subcomando = interaction.options.getSubcommand();
    const usuario = interaction.options.getString("usuario");

    if (subcomando === "add") {
      const tipo = interaction.options.getString("tipo");
      const razon = interaction.options.getString("razon");
      const fechaFin = interaction.options.getString("fecha_fin");

      if (tipo === "Temporales" && !fechaFin) {
        return interaction.editReply(
          "❌ **Error:** Debes especificar la `fecha_fin` cuando la sanción es de tipo Temporal.",
        );
      }

      await addBlacklistEntry(
        usuario,
        tipo,
        razon,
        fechaFin || null,
        interaction.user.id,
      );
      await updateAllBlacklistMessages(interaction.client);

      const embed = new EmbedBuilder()
        .setTitle("🚨 Nuevo Ingreso a Blacklist")
        .setColor(
          tipo === "Permanentes"
            ? "#ff0000"
            : tipo === "Temporales"
              ? "#ffa500"
              : "#ffff00",
        )
        .addFields(
          { name: "👤 Personaje", value: usuario, inline: true },
          { name: "📌 Tipo", value: tipo, inline: true },
          {
            name: "👮 Añadido por",
            value: `<@${interaction.user.id}>`,
            inline: true,
          },
          { name: "📝 Razón", value: razon, inline: false },
        )
        .setTimestamp();

      if (tipo === "Temporales" && fechaFin) {
        embed.addFields({
          name: "⏳ Fecha de finalización",
          value: fechaFin,
          inline: false,
        });
      }

      return interaction.editReply({
        content: "✅ Registro procesado y paneles actualizados.",
        embeds: [embed],
      });
    }

    if (subcomando === "remove") {
      const deleted = await removeBlacklistEntry(usuario);
      if (deleted.count === 0) {
        return interaction.editReply(
          `❌ **${usuario}** no se encontró en la blacklist.`,
        );
      }
      await updateAllBlacklistMessages(interaction.client);
      return interaction.editReply(
        `✅ El usuario **${usuario}** fue eliminado de la blacklist exitosamente. Los paneles han sido actualizados.`,
      );
    }
  },
};
