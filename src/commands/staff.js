const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const prisma = require("../database");
const { ABSOLUTE_ADMINS } = require("../utils/permissions");
module.exports = {
  data: new SlashCommandBuilder()
    .setName("staff")
    .setDescription(
      "Gestiona los permisos de los Encargados y Supervisores del bot",
    )
    .setDefaultMemberPermissions(0)
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("Añade o actualiza un miembro del staff")
        .addStringOption((opt) =>
          opt
            .setName("id_usuario")
            .setDescription("ID de Discord del usuario")
            .setRequired(true),
        )
        .addStringOption((opt) =>
          opt
            .setName("nivel")
            .setDescription("Nivel de acceso")
            .setRequired(true)
            .addChoices(
              { name: "Encargado (Acceso Total)", value: "encargado" },
              { name: "Supervisor Superior", value: "supervisor_superior" },
              { name: "Supervisor", value: "supervisor" },
            ),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("Quita todos los permisos de un usuario")
        .addStringOption((opt) =>
          opt
            .setName("id_usuario")
            .setDescription("ID de Discord del usuario")
            .setRequired(true),
        ),
    ),

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const subcomando = interaction.options.getSubcommand();
    const targetId = interaction.options.getString("id_usuario");

    const isAdmin = ABSOLUTE_ADMINS.includes(interaction.user.id);

    let miNivel = "ninguno";
    if (!isAdmin) {
      const miData = await prisma.botStaff.findUnique({
        where: { userId: interaction.user.id },
      });
      if (miData) miNivel = miData.nivel;
    }

    if (!isAdmin && miNivel !== "encargado") {
      return interaction.editReply(
        "❌ **Acceso Denegado:** Solo los Administradores Absolutos y Encargados pueden usar este comando.",
      );
    }

    if (subcomando === "add") {
      const nivelElegido = interaction.options.getString("nivel");

      if (!isAdmin && nivelElegido === "encargado") {
        return interaction.editReply(
          "❌ **Permisos Insuficientes:** Solo un Administrador Absoluto puede otorgar el rango de Encargado.",
        );
      }

      await prisma.botStaff.upsert({
        where: { userId: targetId },
        update: { nivel: nivelElegido },
        create: { userId: targetId, nivel: nivelElegido },
      });
      return interaction.editReply(
        `✅ El usuario con ID \`${targetId}\` ahora tiene nivel de **${nivelElegido.replace("_", " ").toUpperCase()}**.`,
      );
    }

    if (subcomando === "remove") {
      const targetData = await prisma.botStaff.findUnique({
        where: { userId: targetId },
      });

      if (!targetData) {
        return interaction.editReply(
          "❌ Ese usuario no forma parte del staff del bot.",
        );
      }

      if (!isAdmin && targetData.nivel === "encargado") {
        return interaction.editReply(
          "❌ **Permisos Insuficientes:** No podés remover a un usuario que tiene rango de Encargado.",
        );
      }

      await prisma.botStaff.delete({ where: { userId: targetId } });
      return interaction.editReply(
        `✅ Permisos eliminados correctamente para el usuario \`${targetId}\`.`,
      );
    }
  },
};
