const { EmbedBuilder } = require("discord.js");
const prisma = require("../database");
const {
  getAllRegisteredFactions,
} = require("../services/factionRegistryService");

const TARGET_CHANNEL_ID = "937224067210158091";
const LIDER_ROLE_ID = "937218078926856192";
const SUBLIDER_ROLE_ID = "937218079090425908";
const USUARIO_ROLE_ID = "971358708103806987";

module.exports = {
  name: "messageCreate",
  async execute(message, client) {
    if (message.channelId !== TARGET_CHANNEL_ID || message.author.bot) return;

    const guild = message.guild;
    const member = message.member;

    const lines = message.content.split("\n");
    let nombreChar = "";
    let faccionInput = "";
    let rangoInput = "";

    lines.forEach((line) => {
      const lowerLine = line.toLowerCase();
      if (lowerLine.startsWith("nombre:"))
        nombreChar = line.split(":")[1]?.trim();
      if (lowerLine.startsWith("facción:") || lowerLine.startsWith("faccion:"))
        faccionInput = line.split(":")[1]?.trim();
      if (lowerLine.startsWith("rango:"))
        rangoInput = line.split(":")[1]?.trim();
    });

    if (nombreChar && faccionInput && rangoInput) {
      const facciones = await getAllRegisteredFactions();
      const faccionEncontrada = facciones.find(
        (f) => f.name.toLowerCase() === faccionInput.toLowerCase(),
      );

      if (!faccionEncontrada) {
        const errorMsg = await message.reply(
          `❌ **Error:** La facción \`${faccionInput}\` no coincide con ninguna de las facciones registradas oficialmente.`,
        );
        setTimeout(() => errorMsg.delete().catch(() => null), 10000);
      } else {
        let rangoRoleId = null;
        const lowerRango = rangoInput.toLowerCase();

        if (
          lowerRango.includes("sublider") ||
          lowerRango.includes("sublíder")
        ) {
          rangoRoleId = SUBLIDER_ROLE_ID;
        } else if (
          lowerRango.includes("líder") ||
          lowerRango.includes("lider")
        ) {
          rangoRoleId = LIDER_ROLE_ID;
        }

        if (!rangoRoleId) {
          const errorMsg = await message.reply(
            `❌ **Error:** El rango \`${rangoInput}\` no es válido. Debe ser exactamente \`Líder\` o \`Sublider\`.`,
          );
          setTimeout(() => errorMsg.delete().catch(() => null), 10000);
        } else {
          try {
            const nuevoNick = `[${faccionEncontrada.name}] ${nombreChar}`;
            await member.setNickname(nuevoNick.substring(0, 32));

            await member.roles.add([
              faccionEncontrada.roleId,
              rangoRoleId,
              USUARIO_ROLE_ID,
            ]);

            await message.react("✅").catch(() => null);

            const exitoMsg = await message.channel.send(
              `✅ **Verificación Exitosa:** <@${member.id}> ha sido verificado como **${rangoInput}** de **${faccionEncontrada.name}**.`,
            );
            setTimeout(() => exitoMsg.delete().catch(() => null), 10000);
          } catch (err) {
            console.error(
              `[Verificación] Error al aplicar cambios: ${err.message}`,
            );
            const errorMsg = await message.channel.send(
              `⚠️ **Aviso:** No pude cambiarle el nombre o roles a <@${member.id}> (Puede deberse a jerarquía de roles o ser el dueño del servidor).`,
            );
            setTimeout(() => errorMsg.delete().catch(() => null), 10000);
          }
        }
      }
    }

    const stickyConfig = await prisma.verificationSticky.findUnique({
      where: { channelId: TARGET_CHANNEL_ID },
    });

    if (stickyConfig && stickyConfig.lastMessageId) {
      const oldMessage = await message.channel.messages
        .fetch(stickyConfig.lastMessageId)
        .catch(() => null);
      if (oldMessage) {
        await oldMessage.delete().catch(() => null);
      }
    }

    const listaFacciones = await getAllRegisteredFactions();
    const nombresFacciones =
      listaFacciones.length > 0
        ? listaFacciones.map((f) => `\`${f.name}\``).join(", ")
        : "*Ninguna facción registrada aún*";

    const guideEmbed = new EmbedBuilder()
      .setTitle("📋 Verificación Oficial de Altos Mandos")
      .setColor("#2b2d31")
      .setDescription(
        "Si sos el **Líder** o **Sublíder** de una facción registrada, por favor completá el siguiente formato enviando un mensaje normal en este canal para recibir tus accesos y tu formato de nombre correspondiente.\n\n" +
          "**⚠️ FORMATO REQUERIDO (Copiar y pegar):**\n" +
          "```text\n" +
          "Nombre: Nombre_Apellido\n" +
          "Facción: Nombre exacto de tu facción\n" +
          "Rango: Líder o Sublider\n" +
          "```\n" +
          `🏢 **Facciones Válidas registradas:**\n> ${nombresFacciones}\n\n` +
          "*Nota: Escribí los nombres tal cual aparecen en la lista de arriba para que el bot pueda procesar tu registro.*",
      )
      .setFooter({ text: "Faction Team Automated System" });

    const newStickyMessage = await message.channel.send({
      embeds: [guideEmbed],
    });

    await prisma.verificationSticky.upsert({
      where: { channelId: TARGET_CHANNEL_ID },
      update: { lastMessageId: newStickyMessage.id },
      create: {
        channelId: TARGET_CHANNEL_ID,
        lastMessageId: newStickyMessage.id,
      },
    });
  },
};
