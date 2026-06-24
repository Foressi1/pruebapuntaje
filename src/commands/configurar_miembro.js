const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags,
} = require("discord.js");
const { setServerMemberRole } = require("../services/factionRegistryService");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("configurar_miembro")
    .setDescription(
      'Asigna cuál es el rol de "Miembro" en el servidor de esta facción',
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addRoleOption((option) =>
      option.setName("rol").setDescription("Rol de Miembro").setRequired(true),
    ),
  async execute(interaction) {
    const rol = interaction.options.getRole("rol");
    await setServerMemberRole(interaction.guildId, rol.id);
    await interaction.reply({
      content: `✅ El rol ${rol} quedó registrado como el rol oficial de miembros para este servidor.`,
      flags: MessageFlags.Ephemeral,
    });
  },
};
