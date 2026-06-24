const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} = require("discord.js");
const prisma = require("../database");
const { getEstructuraCompleta } = require("../services/cuestionarioService");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("enviar_cuestionario")
    .setDescription(
      "Inicia el cuestionario activo en el canal actual (ideal para tickets)",
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const guildId = interaction.guildId;
    const channel = interaction.channel;

    const config = await prisma.cuestionarioConfig.findUnique({
      where: { guildId },
    });
    if (!config || !config.respuestasCanal) {
      return interaction.reply({
        content:
          "❌ Falta configurar el canal de destino. Usá `/cuestionario setup`.",
        ephemeral: true,
      });
    }

    const estructura = await getEstructuraCompleta(guildId);
    if (estructura.length === 0) {
      return interaction.reply({
        content: "❌ El cuestionario no tiene secciones ni preguntas creadas.",
        ephemeral: true,
      });
    }

    const btnStart = new ButtonBuilder()
      .setCustomId("start_cuestionario")
      .setLabel("Comenzar Postulación")
      .setStyle(ButtonStyle.Success)
      .setEmoji("📝");

    const row = new ActionRowBuilder().addComponents(btnStart);

    const msgInicio = await interaction.reply({
      content:
        "📋 **Cuestionario para Líder de Facción**\nEl postulante debe hacer clic en el botón de abajo cuando esté listo para comenzar. *Tiene 1 hora máximo para completarlo en su totalidad.* *No podrá editar las respuestas una vez lo envíe.*",
      components: [row],
      fetchReply: true,
    });

    const filterStart = (i) => i.customId === "start_cuestionario";
    const collectorStart = msgInicio.createMessageComponentCollector({
      filter: filterStart,
      max: 1,
      time: 3600000,
    });

    collectorStart.on("collect", async (i) => {
      const user = i.user;
      await i.update({
        content: `✅ Cuestionario iniciado por <@${user.id}>. A partir de ahora, por favor respondé cada pregunta enviando un mensaje normal en este canal.`,
        components: [],
      });

      let respuestasRecopiladas = "";

      for (const seccion of estructura) {
        if (seccion.textoIntro) {
          const btnOk = new ButtonBuilder()
            .setCustomId("ok_seccion")
            .setLabel("OK, Continuar")
            .setStyle(ButtonStyle.Primary);
          const rowOk = new ActionRowBuilder().addComponents(btnOk);

          const embedIntro = new EmbedBuilder()
            .setTitle(`📂 Sección: ${seccion.nombre}`)
            .setDescription(seccion.textoIntro)
            .setColor("#ffcc00");

          const introMsg = await channel.send({
            content: `<@${user.id}>`,
            embeds: [embedIntro],
            components: [rowOk],
          });

          try {
            const confirmacion = await introMsg.awaitMessageComponent({
              filter: (int) =>
                int.user.id === user.id && int.customId === "ok_seccion",
              time: 3600000,
            });
            await confirmacion.update({ components: [] });
          } catch (error) {
            return channel.send(
              `❌ <@${user.id}> tardó demasiado en avanzar. Cuestionario cancelado.`,
            );
          }
        }

        respuestasRecopiladas += `\n\n**━━━ 📂 ${seccion.nombre.toUpperCase()} ━━━**\n`;

        for (const preg of seccion.preguntas) {
          await channel.send(`> **${preg.orden}.** ${preg.pregunta}`);

          try {
            const collected = await channel.awaitMessages({
              filter: (m) => m.author.id === user.id,
              max: 1,
              time: 3600000,
            });
            const respuestaMensaje = collected.first().content;

            respuestasRecopiladas += `\n**P:** ${preg.pregunta}\n**R:** ${respuestaMensaje}\n`;
          } catch (error) {
            return channel.send(
              `❌ <@${user.id}> tardó demasiado en responder. Cuestionario cancelado.`,
            );
          }
        }
      }

      await channel.send(
        `🎉 **¡Cuestionario finalizado!** Muchas gracias <@${user.id}>. Tus respuestas han sido enviadas a la administración para su evaluación.`,
      );

      const targetChannel = await interaction.client.channels
        .fetch(config.respuestasCanal)
        .catch(() => null);
      if (targetChannel) {
        const MAX_LENGTH = 4096;
        const embeds = [];

        if (respuestasRecopiladas.length <= MAX_LENGTH) {
          const logEmbed = new EmbedBuilder()
            .setTitle(`📝 Nueva Postulación: ${user.username}`)
            .setAuthor({ name: user.tag, iconURL: user.displayAvatarURL() })
            .setColor("#2b2d31")
            .setDescription(respuestasRecopiladas)
            .setFooter({ text: `User ID: ${user.id}` })
            .setTimestamp();
          embeds.push(logEmbed);
        } else {
          const chunks = [];
          let currentChunk = "";
          const lines = respuestasRecopiladas.split("\n");

          for (const line of lines) {
            if (currentChunk.length + line.length + 1 > MAX_LENGTH) {
              chunks.push(currentChunk);
              currentChunk = "";
            }
            currentChunk += line + "\n";
          }
          chunks.push(currentChunk);

          const firstEmbed = new EmbedBuilder()
            .setTitle(
              `📝 Nueva Postulación: ${user.username} (Parte 1/${chunks.length})`,
            )
            .setAuthor({ name: user.tag, iconURL: user.displayAvatarURL() })
            .setColor("#2b2d31")
            .setDescription(chunks[0])
            .setFooter({ text: `User ID: ${user.id}` })
            .setTimestamp();
          embeds.push(firstEmbed);

          for (let i = 1; i < chunks.length; i++) {
            const followupEmbed = new EmbedBuilder()
              .setDescription(chunks[i])
              .setColor("#2b2d31");
            embeds.push(followupEmbed);
          }
        }

        if (embeds.length > 0) {
          // Send the first embed with the introductory content
          await targetChannel.send({
            content: `🔔 Nueva respuesta de cuestionario enviada desde el canal <#${channel.id}>`,
            embeds: [embeds[0]],
          });

          // Send the rest of the embeds in separate, subsequent messages
          for (let i = 1; i < embeds.length; i++) {
            await targetChannel
              .send({
                embeds: [embeds[i]],
              })
              .catch(console.error); // Add catch for robustness
          }
        }
      }
    });
  },
};
