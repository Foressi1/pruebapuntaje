const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  MessageFlags,
  ChannelType,
} = require("discord.js");
const formService = require("../services/cuestionarioService");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("cuestionario")
    .setDescription("Constructor de formularios para líderes de facción")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((sub) =>
      sub
        .setName("setup")
        .setDescription("Define el canal donde llegarán las respuestas")
        .addChannelOption((opt) =>
          opt
            .setName("canal")
            .setDescription("Canal de destino")
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true),
        ),
    )
    .addSubcommandGroup((group) =>
      group
        .setName("seccion")
        .setDescription("Gestión de secciones")
        .addSubcommand((sub) =>
          sub
            .setName("crear")
            .setDescription("Crea una nueva sección")
            .addStringOption((opt) =>
              opt
                .setName("nombre")
                .setDescription("Nombre de la sección")
                .setRequired(true),
            ),
        )
        .addSubcommand((sub) =>
          sub
            .setName("eliminar")
            .setDescription("Elimina una sección entera (reordena el resto)")
            .addIntegerOption((opt) =>
              opt
                .setName("numero")
                .setDescription("Número de la sección a eliminar")
                .setRequired(true),
            ),
        )
        .addSubcommand((sub) =>
          sub
            .setName("texto_intro")
            .setDescription(
              "Agrega un texto previo con botón OK para esta sección",
            )
            .addIntegerOption((opt) =>
              opt
                .setName("numero")
                .setDescription("Número de la sección")
                .setRequired(true),
            )
            .addStringOption((opt) =>
              opt
                .setName("texto")
                .setDescription("El texto introductorio")
                .setRequired(true),
            ),
        )
        .addSubcommand((sub) =>
          sub
            .setName("vaciar")
            .setDescription(
              "Elimina todas las preguntas de una sección (mantiene la sección)",
            )
            .addIntegerOption((opt) =>
              opt
                .setName("numero")
                .setDescription("Número de la sección a vaciar")
                .setRequired(true),
            ),
        ),
    )
    .addSubcommandGroup((group) =>
      group
        .setName("pregunta")
        .setDescription("Gestión de preguntas")
        .addSubcommand((sub) =>
          sub
            .setName("crear")
            .setDescription("Agrega una pregunta a una sección")
            .addIntegerOption((opt) =>
              opt
                .setName("seccion")
                .setDescription("Número de la sección")
                .setRequired(true),
            )
            .addStringOption((opt) =>
              opt
                .setName("texto")
                .setDescription("La pregunta")
                .setRequired(true),
            ),
        )
        .addSubcommand((sub) =>
          sub
            .setName("eliminar")
            .setDescription("Elimina una pregunta específica")
            .addIntegerOption((opt) =>
              opt
                .setName("seccion")
                .setDescription("Número de la sección")
                .setRequired(true),
            )
            .addIntegerOption((opt) =>
              opt
                .setName("numero")
                .setDescription("Número de la pregunta a borrar")
                .setRequired(true),
            ),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("ver")
        .setDescription("Muestra cómo está armado el cuestionario actualmente"),
    ),

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const guildId = interaction.guildId;

    // --- SETUP ---
    if (interaction.options.getSubcommand() === "setup") {
      const canal = interaction.options.getChannel("canal");
      await formService.setCanalRespuestas(guildId, canal.id);
      return interaction.editReply(
        `✅ Las respuestas del cuestionario se enviarán a ${canal}.`,
      );
    }

    // --- VER ESTRUCTURA ---
    if (interaction.options.getSubcommand() === "ver") {
      const estructura = await formService.getEstructuraCompleta(guildId);
      if (estructura.length === 0)
        return interaction.editReply("❌ El cuestionario está vacío.");

      const embed = new EmbedBuilder()
        .setTitle("📋 Estructura del Cuestionario")
        .setColor("#2b2d31");
      let desc = "";

      estructura.forEach((sec) => {
        desc += `**Sección ${sec.orden}: ${sec.nombre}**\n`;
        if (sec.textoIntro)
          desc += `*ℹ️ Intro: "${sec.textoIntro.substring(0, 50)}..."*\n`;
        if (sec.preguntas.length === 0) desc += `> *(Sin preguntas)*\n`;
        sec.preguntas.forEach((p) => {
          desc += `> **${p.orden}.** ${p.pregunta}\n`;
        });
        desc += "\n";
      });

      embed.setDescription(desc || "Vacío");
      return interaction.editReply({ embeds: [embed] });
    }

    // --- SECCIONES ---
    const subGroup = interaction.options.getSubcommandGroup();
    const subCmd = interaction.options.getSubcommand();

    if (subGroup === "seccion") {
      if (subCmd === "crear") {
        const nombre = interaction.options.getString("nombre");
        await formService.crearSeccion(guildId, nombre);
        return interaction.editReply(`✅ Sección **${nombre}** creada.`);
      }
      if (subCmd === "eliminar") {
        const res = await formService.eliminarSeccion(
          guildId,
          interaction.options.getInteger("numero"),
        );
        return interaction.editReply(
          res
            ? "✅ Sección eliminada y números reordenados."
            : "❌ Sección no encontrada.",
        );
      }
      if (subCmd === "texto_intro") {
        const res = await formService.setTextoIntro(
          guildId,
          interaction.options.getInteger("numero"),
          interaction.options.getString("texto"),
        );
        return interaction.editReply(
          res
            ? "✅ Texto introductorio guardado."
            : "❌ Sección no encontrada.",
        );
      }
      if (subCmd === "vaciar") {
        const res = await formService.vaciarSeccion(
          guildId,
          interaction.options.getInteger("numero"),
        );
        return interaction.editReply(
          res
            ? "✅ Todas las preguntas de esa sección fueron eliminadas."
            : "❌ Sección no encontrada.",
        );
      }
    }

    // --- PREGUNTAS ---
    if (subGroup === "pregunta") {
      if (subCmd === "crear") {
        const res = await formService.crearPregunta(
          guildId,
          interaction.options.getInteger("seccion"),
          interaction.options.getString("texto"),
        );
        return interaction.editReply(
          res
            ? "✅ Pregunta añadida a la sección."
            : "❌ Sección no encontrada.",
        );
      }
      if (subCmd === "eliminar") {
        const res = await formService.eliminarPregunta(
          guildId,
          interaction.options.getInteger("seccion"),
          interaction.options.getInteger("numero"),
        );
        return interaction.editReply(
          res
            ? "✅ Pregunta eliminada y números reordenados."
            : "❌ Pregunta o sección no encontrada.",
        );
      }
    }
  },
};
