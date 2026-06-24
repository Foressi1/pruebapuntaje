const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
} = require("discord.js");
const { getBlacklistEntry } = require("../services/blacklistService");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("blacklist-buscar")
    .setDescription(
      "Busca la información detallada de un usuario en la blacklist",
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((option) =>
      option
        .setName("usuario")
        .setDescription("Nombre_Apellido IC")
        .setRequired(true),
    ),
  async execute(interaction) {
    const usuario = interaction.options.getString("usuario");
    const entry = await getBlacklistEntry(usuario);

    if (!entry) {
      return interaction.reply({
        content: `❌ El personaje **${usuario}** no se encuentra en ninguna Blacklist.`,
        ephemeral: false,
      });
    }

    const embed = new EmbedBuilder()
      .setTitle(`Expediente Blacklist: ${entry.characterName}`)
      .setColor(
        entry.type === "Permanentes"
          ? "#ff0000"
          : entry.type === "Temporales"
            ? "#ffa500"
            : "#ffff00",
      )
      .addFields(
        { name: "📌 Tipo de Sanción", value: entry.type, inline: true },
        { name: "👮 Añadido por", value: `<@${entry.addedBy}>`, inline: true },
        {
          name: "⏱️ Tiempo transcurrido",
          value: `<t:${Math.floor(entry.createdAt.getTime() / 1000)}:R>`,
          inline: true,
        },
        { name: "📝 Razón", value: entry.reason, inline: false },
      )
      .setTimestamp(entry.createdAt);

    if (entry.type === "Temporales" && entry.endDate) {
      embed.addFields({
        name: "⏳ Fecha de finalización",
        value: entry.endDate,
        inline: false,
      });
    }

    await interaction.reply({ embeds: [embed] });
  },
};
