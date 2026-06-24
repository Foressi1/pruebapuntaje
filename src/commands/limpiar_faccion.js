const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags,
} = require("discord.js");
const {
  getAllRegisteredFactions,
  getServerMemberRole,
  resetFactionStats,
} = require("../services/factionRegistryService");
const { updateSancionesPanels } = require("../services/panelSancionesService");

const MAIN_SERVER_ID = "937199845570142218";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("limpiar_faccion")
    .setDescription(
      "Formatea las stats de una facción y expulsa a todos sus miembros de ambos servidores",
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addRoleOption((option) =>
      option
        .setName("faccion")
        .setDescription("Rol de la facción a limpiar")
        .setRequired(true),
    ),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const faccionRol = interaction.options.getRole("faccion");
    const facciones = await getAllRegisteredFactions();
    const faccionDb = facciones.find((f) => f.roleId === faccionRol.id);

    if (!faccionDb) {
      return interaction.editReply("❌ Esa facción no está registrada.");
    }

    let expulsadosSecundario = 0;
    let expulsadosPrincipal = 0;

    await resetFactionStats(faccionRol.id);
    await updateSancionesPanels(interaction.client);

    if (faccionDb.guildId) {
      const memberRoleConfig = await getServerMemberRole(faccionDb.guildId);
      if (memberRoleConfig) {
        const secondaryGuild = await interaction.client.guilds
          .fetch(faccionDb.guildId)
          .catch(() => null);
        if (secondaryGuild) {
          await secondaryGuild.members.fetch(); // Cachear miembros
          const membersToKick = secondaryGuild.members.cache.filter((m) =>
            m.roles.cache.has(memberRoleConfig.roleId),
          );

          for (const [id, member] of membersToKick) {
            try {
              await member.kick(
                "Limpieza general de facción (Servidor Secundario)",
              );
              expulsadosSecundario++;
            } catch (e) {}
          }
        }
      }
    }

    const mainGuild = await interaction.client.guilds
      .fetch(MAIN_SERVER_ID)
      .catch(() => null);
    if (mainGuild) {
      await mainGuild.members.fetch();
      const membersToKickMain = mainGuild.members.cache.filter((m) =>
        m.roles.cache.has(faccionRol.id),
      );

      for (const [id, member] of membersToKickMain) {
        try {
          await member.kick("Limpieza general de facción (Servidor Principal)");
          expulsadosPrincipal++;
        } catch (e) {}
      }
    }

    return interaction.editReply(
      `✅ **Limpieza de ${faccionDb.name} completada:**\n` +
        `> 📊 Estadísticas (Jails, Bans, Strikes, Warns) reseteadas a 0 y paneles actualizados.\n` +
        `> 🚪 Expulsados del servidor de su facción: **${expulsadosSecundario}** usuarios.\n` +
        `> 🚪 Expulsados del servidor Principal: **${expulsadosPrincipal}** usuarios.`,
    );
  },
};
