const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
} = require("discord.js");
const {
  updateFactionStat,
  getAllRegisteredFactions,
} = require("../services/factionRegistryService");
const { updateSancionesPanels } = require("../services/panelSancionesService");
const { sendInfractionReport } = require("../services/infractionReportService");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("sancion")
    .setDescription(
      "Gestiona las sanciones manuales de los miembros de facciones",
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((subcommand) =>
      subcommand
        .setName("aplicar")
        .setDescription(
          "Aplica una sanción a un miembro y suma al contador de la facción",
        )
        .addRoleOption((option) =>
          option
            .setName("faccion")
            .setDescription("Rol de la facción")
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("usuario")
            .setDescription("Nombre_Apellido del usuario")
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("tipo")
            .setDescription("Tipo de sanción")
            .setRequired(true)
            .addChoices(
              { name: "Jail", value: "jails" },
              { name: "Baneo", value: "bans" },
            ),
        )
        .addIntegerOption((option) =>
          option
            .setName("cantidad")
            .setDescription("Cantidad a sumar")
            .setRequired(true)
            .setMinValue(1),
        )
        .addStringOption((option) =>
          option
            .setName("razon")
            .setDescription("Motivo de la sanción")
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("retirar")
        .setDescription("Resta sanciones del contador de una facción por error")
        .addRoleOption((option) =>
          option
            .setName("faccion")
            .setDescription("Rol de la facción")
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("tipo")
            .setDescription("Tipo de sanción a retirar")
            .setRequired(true)
            .addChoices(
              { name: "Jail", value: "jails" },
              { name: "Baneo", value: "bans" },
            ),
        )
        .addIntegerOption((option) =>
          option
            .setName("cantidad")
            .setDescription("Cantidad a restar")
            .setRequired(true)
            .setMinValue(1),
        ),
    ),
  async execute(interaction) {
    await interaction.deferReply();

    const subcomando = interaction.options.getSubcommand();
    const faccionRol = interaction.options.getRole("faccion");
    const tipoDb = interaction.options.getString("tipo");
    const cantidad = interaction.options.getInteger("cantidad");
    const tipoNombre = tipoDb === "jails" ? "Jail(s)" : "Baneo(s)";

    const facciones = await getAllRegisteredFactions();
    const faccionEnDb = facciones.find((f) => f.roleId === faccionRol.id);

    if (!faccionEnDb) {
      return interaction.editReply(
        "❌ Esa facción no está registrada en el sistema. Usá `/general registrar_faccion` primero.",
      );
    }

    if (subcomando === "aplicar") {
      const usuario = interaction.options.getString("usuario");
      const razon = interaction.options.getString("razon");

      await sendInfractionReport(
        interaction.client,
        faccionRol.id,
        usuario,
        tipoNombre,
        razon,
      );
      await updateFactionStat(faccionRol.id, tipoDb, cantidad);

      const embed = new EmbedBuilder()
        .setTitle(`⚖️ Nueva Sanción Aplicada - ${faccionEnDb.name}`)
        .setColor(tipoDb === "bans" ? "#ff0000" : "#ffa500")
        .addFields(
          { name: "👤 Usuario", value: usuario, inline: true },
          { name: "📌 Tipo", value: tipoNombre, inline: true },
          { name: "🔢 Cantidad", value: cantidad.toString(), inline: true },
          { name: "📝 Razón", value: razon, inline: false },
          {
            name: "👮 Aplicado por",
            value: `<@${interaction.user.id}>`,
            inline: false,
          },
        )
        .setTimestamp();

      await updateSancionesPanels(interaction.client);
      return interaction.editReply({ embeds: [embed] });
    }

    if (subcomando === "retirar") {
      const cantidadActual = faccionEnDb[tipoDb];

      if (cantidadActual - cantidad < 0) {
        return interaction.editReply(
          `❌ No podés restar ${cantidad} ${tipoNombre}. La facción solo tiene ${cantidadActual} en total.`,
        );
      }

      await updateFactionStat(faccionRol.id, tipoDb, -cantidad);
      await updateSancionesPanels(interaction.client);

      return interaction.editReply(
        `✅ Se han restado **${cantidad} ${tipoNombre}** del contador de **${faccionEnDb.name}**. Realizado por <@${interaction.user.id}>.`,
      );
    }
  },
};
