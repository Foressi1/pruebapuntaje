const {
  SlashCommandBuilder,
  EmbedBuilder,
  MessageFlags,
} = require("discord.js");
const prisma = require("../database");
const { ABSOLUTE_ADMINS } = require("../utils/permissions");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ver_staff")
    .setDescription(
      "Genera y publica el directorio del staff en el canal actual.",
    )
    .setDefaultMemberPermissions(0),

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      const staffDB = await prisma.botStaff.findMany();

      let adminsText = "";
      let encargadosText = "";
      let supSupText = "";
      let supText = "";

      for (const adminId of ABSOLUTE_ADMINS) {
        const user = await interaction.client.users
          .fetch(adminId)
          .catch(() => null);
        const tag = user ? user.username : `Desconocido`;
        adminsText += `> 👑 <@${adminId}> \`(${tag})\`\n`;
      }

      for (const staff of staffDB) {
        const user = await interaction.client.users
          .fetch(staff.userId)
          .catch(() => null);
        const tag = user ? user.username : `Desconocido`;
        const mencion = `> <@${staff.userId}> \`(${tag})\`\n`;

        if (staff.nivel === "encargado") encargadosText += mencion;
        else if (staff.nivel === "supervisor_superior") supSupText += mencion;
        else if (staff.nivel === "supervisor") supText += mencion;
      }

      const embed = new EmbedBuilder()
        .setTitle("📋 Directorio del Staff - Faction Team")
        .setColor("#2b2d31")
        .setDescription(
          "Lista oficial de usuarios autorizados en la red del bot.",
        )
        .setThumbnail(interaction.client.user.displayAvatarURL());

      embed.addFields({
        name: "Administradores Absolutos",
        value: adminsText || "> Ninguno",
        inline: false,
      });

      if (encargadosText) {
        embed.addFields({
          name: "🛡️ Encargados",
          value: encargadosText,
          inline: false,
        });
      }
      if (supSupText) {
        embed.addFields({
          name: "⚡ Supervisores Superiores",
          value: supSupText,
          inline: false,
        });
      }
      if (supText) {
        embed.addFields({
          name: "👁️ Supervisores",
          value: supText,
          inline: false,
        });
      }

      if (!encargadosText && !supSupText && !supText) {
        embed.addFields({
          name: "Base de datos",
          value: "⚠️ *Todavía no hay Supervisores ni Encargados registrados.*",
        });
      }

      embed.setFooter({ text: "Sistema de Seguridad Global" }).setTimestamp();

      await interaction.channel.send({ embeds: [embed] });

      return interaction.editReply(
        "✅ Directorio de staff publicado exitosamente en este canal.",
      );
    } catch (error) {
      console.error("Error cargando el directorio de staff:", error);
      return interaction.editReply(
        "❌ Hubo un error al intentar consultar la base de datos.",
      );
    }
  },
};
