const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("supertag")
    .setDescription(
      "Comando troll: Spamea menciones a un usuario y borra las pruebas",
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((option) =>
      option.setName("usuario").setDescription("La víctima").setRequired(true),
    ),
  async execute(interaction) {
    await interaction.reply({
      content: "🤫 Ejecutando protocolo fantasma...",
      flags: MessageFlags.Ephemeral,
    });

    const user = interaction.options.getUser("usuario");
    const channel = interaction.channel;
    const tagSpam = Array(10).fill(`<@${user.id}>`).join(" ");

    for (let i = 0; i < 10; i++) {
      const msg = await channel.send(tagSpam).catch(() => null);
      if (msg) await msg.delete().catch(() => null);
    }
  },
};
