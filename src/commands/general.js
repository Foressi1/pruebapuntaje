const {
  SlashCommandBuilder,
  MessageFlags,
  EmbedBuilder,
  PermissionFlagsBits,
} = require("discord.js");
const {
  registerFaction,
  getAllRegisteredFactions,
  deleteFaction,
} = require("../services/factionRegistryService");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("general")
    .setDescription("Configuraciones generales del bot")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((subcommand) =>
      subcommand
        .setName("registrar_faccion")
        .setDescription("Añade una facción al registro global")
        .addRoleOption((option) =>
          option
            .setName("rol")
            .setDescription("Rol de la facción")
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("nombre")
            .setDescription("Nombre de la facción")
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("id_servidor")
            .setDescription("Guild ID del Discord de esta facción")
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("borrar_faccion")
        .setDescription("Elimina una facción de la base de datos")
        .addRoleOption((option) =>
          option
            .setName("rol")
            .setDescription("Rol de la facción a borrar")
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("listar_facciones")
        .setDescription(
          "Muestra todas las facciones registradas y sus estadísticas",
        ),
    ),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const subcomando = interaction.options.getSubcommand();

    if (subcomando === "registrar_faccion") {
      const rol = interaction.options.getRole("rol");
      const nombre = interaction.options.getString("nombre");
      const guildId = interaction.options.getString("id_servidor");

      await registerFaction(rol.id, nombre, guildId);
      return interaction.editReply(
        `✅ Facción **${nombre}** (Servidor: ${guildId}) vinculada al rol ${rol} y añadida al registro.`,
      );
    }

    if (subcomando === "borrar_faccion") {
      const rol = interaction.options.getRole("rol");
      const result = await deleteFaction(rol.id);
      if (!result)
        return interaction.editReply("❌ Esa facción no estaba registrada.");
      return interaction.editReply(
        `🗑️ La facción asociada al rol ${rol} fue eliminada de la base de datos.`,
      );
    }

    if (subcomando === "listar_facciones") {
      const facciones = await getAllRegisteredFactions();
      if (facciones.length === 0)
        return interaction.editReply("❌ No hay facciones registradas.");

      const embed = new EmbedBuilder()
        .setTitle("📋 Registro General de Facciones")
        .setColor("#2b2d31");
      let descripcion = "";
      for (const fac of facciones) {
        descripcion += `> **${fac.name}** (<@&${fac.roleId}>)\n`;
        descripcion += `> ├ Servidor: \`${fac.guildId || "No asignado"}\`\n`;
        descripcion += `> ├ Jails: **${fac.jails}** | Bans: **${fac.bans}**\n`;
        descripcion += `> └ Advertencias: **${fac.warnings}** | Strikes: **${fac.strikes}**\n\n`;
      }
      embed.setDescription(descripcion);
      return interaction.editReply({ embeds: [embed] });
    }
  },
};
