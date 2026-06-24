const { MessageFlags } = require("discord.js");
const prisma = require("../database");
const { ABSOLUTE_ADMINS } = require("../utils/permissions");
const informe = require("../commands/informe");
module.exports = {
  name: "interactionCreate",
  async execute(interaction, client) {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
      const isAdmin = ABSOLUTE_ADMINS.includes(interaction.user.id);
      let tienePermiso = isAdmin;

      if (!isAdmin) {
        const staffData = await prisma.botStaff.findUnique({
          where: { userId: interaction.user.id },
        });

        if (staffData) {
          const nivel = staffData.nivel;
          const cmd = interaction.commandName;
          const sub = interaction.options.getSubcommand(false);
          const cmdCompleto = sub ? `${cmd}:${sub}` : cmd;

          if (nivel === "encargado") {
            tienePermiso = true;
          } else if (nivel === "supervisor_superior") {
            const permitidos = [
              "help",
              "enviar_cuestionario",
              "blacklist-buscar",
              "rastrear",
              "informe",
            ];
            const subsPermitidos = [
              "sancion:aplicar",
              "sancion:retirar",
              "cuestionario:ver",
              "blacklist:add",
              "blacklist:remove",
            ];
            if (
              permitidos.includes(cmd) ||
              (sub && subsPermitidos.includes(cmdCompleto))
            )
              tienePermiso = true;
          } else if (nivel === "supervisor") {
            const permitidos = [
              "help",
              "enviar_cuestionario",
              "blacklist-buscar",
              "informe",
            ];
            const subsPermitidos = ["sancion:aplicar", "cuestionario:ver"];
            if (
              permitidos.includes(cmd) ||
              (sub && subsPermitidos.includes(cmdCompleto))
            )
              tienePermiso = true;
          }
        }
      }

      if (!tienePermiso) {
        return interaction.reply({
          content:
            "❌ **Acceso Denegado:** Tu nivel de jerarquía no te permite utilizar este comando.",
          flags: MessageFlags.Ephemeral,
        });
      }

      await command.execute(interaction);
    } catch (error) {
      console.error(`Error ejecutando ${interaction.commandName}:`, error);
      const errorPayload = {
        content: "❌ Hubo un error crítico al ejecutar el comando.",
        flags: MessageFlags.Ephemeral,
      };
      if (interaction.replied || interaction.deferred)
        await interaction.followUp(errorPayload);
      else await interaction.reply(errorPayload);
    }
  },
};
