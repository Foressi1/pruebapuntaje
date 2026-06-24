const { EmbedBuilder, MessageFlags } = require("discord.js");
const {
  updateFactionStat,
  getAllRegisteredFactions,
} = require("../services/factionRegistryService");
const { updateSancionesPanels } = require("../services/panelSancionesService");
const { sendInfractionReport } = require("../services/infractionReportService");

module.exports = {
  name: "interactionCreate",
  async execute(interaction) {
    if (!interaction.isStringSelectMenu()) return;
    if (interaction.customId !== "sanction_select") return;

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const roleId = interaction.values[0];
    const facciones = await getAllRegisteredFactions();
    const faccion = facciones.find((f) => f.roleId === roleId);

    if (!faccion) {
      return interaction.editReply(
        "❌ Hubo un error al buscar la facción en la base de datos.",
      );
    }

    let usuarioSancionado = "Desconocido";
    let tipoSancion = "Jail";
    let razonSancion = "No especificada";

    if (interaction.message.embeds && interaction.message.embeds.length > 0) {
      const embedOriginal = interaction.message.embeds[0];

      if (embedOriginal.fields && embedOriginal.fields.length > 0) {
        for (const field of embedOriginal.fields) {
          const fieldName = field.name.toLowerCase();
          const fieldValue = field.value;

          if (
            fieldName.includes("usuario") ||
            fieldName.includes("jugador") ||
            fieldName.includes("nombre")
          ) {
            usuarioSancionado = fieldValue;
          }
          if (
            fieldName.includes("razon") ||
            fieldName.includes("motivo") ||
            fieldName.includes("razón")
          ) {
            razonSancion = fieldValue;
          }
        }
      }

      if (embedOriginal.description && usuarioSancionado === "Desconocido") {
        const lineas = embedOriginal.description.split("\n");
        for (const linea of lineas) {
          const lineaBaja = linea.toLowerCase();

          if (
            lineaBaja.includes("usuario:") ||
            lineaBaja.includes("jugador:")
          ) {
            usuarioSancionado =
              linea.split(":")[1]?.trim() || usuarioSancionado;
          }
          if (
            lineaBaja.includes("razón:") ||
            lineaBaja.includes("razon:") ||
            lineaBaja.includes("motivo:")
          ) {
            razonSancion = linea.split(":")[1]?.trim() || razonSancion;
          }
        }
      }
    }

    await updateFactionStat(roleId, "jails", 1);

    await sendInfractionReport(
      interaction.client,
      roleId,
      usuarioSancionado,
      tipoSancion,
      razonSancion,
    );

    const updatedEmbed = EmbedBuilder.from(interaction.message.embeds[0]);

    await interaction.message.edit({
      content: `✅ **Jail procesado y asignado a:** <@&${roleId}> por <@${interaction.user.id}>.`,
      embeds: [updatedEmbed],
      components: [],
    });

    await updateSancionesPanels(interaction.client);

    return interaction.editReply(
      `✅ Jail sumado correctamente al contador de **${faccion.name}** y reporte enviado.`,
    );
  },
};
