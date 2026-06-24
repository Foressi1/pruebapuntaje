const { EmbedBuilder } = require("discord.js");
const prisma = require("../database");

async function sendInfractionReport(
  client,
  factionRoleId,
  usuario,
  tipo,
  razon,
) {
  const faccion = await prisma.factionRegistry.findUnique({
    where: { roleId: factionRoleId },
  });

  if (!faccion || !faccion.guildId || !faccion.infractionsChannelId) {
    return console.log(
      `[Reporte Infracciones] Ignorado para ${faccion?.name || "Desconocida"}: Falta configuración de canales/servidor.`,
    );
  }

  try {
    const targetGuild = await client.guilds
      .fetch(faccion.guildId)
      .catch(() => null);
    if (!targetGuild)
      return console.log(
        `[Reporte Infracciones] El bot no está en el servidor ID: ${faccion.guildId}`,
      );

    const targetChannel = await targetGuild.channels
      .fetch(faccion.infractionsChannelId)
      .catch(() => null);
    if (!targetChannel)
      return console.log(
        `[Reporte Infracciones] Canal ID ${faccion.infractionsChannelId} no encontrado en server ${targetGuild.name}`,
      );

    const embedInforme = new EmbedBuilder()
      .setTitle("📋 INFORME DE MIEMBRO SANCIONADO")
      .setColor(tipo.toLowerCase().includes("ban") ? "#ff0000" : "#ffa500")
      .addFields(
        { name: "👤 Usuario", value: `\`${usuario}\``, inline: true },
        { name: "📌 Tipo de Sanción", value: `\`${tipo}\``, inline: true },
        {
          name: "📝 Razón / Motivo",
          value: razon || "No especificada",
          inline: false,
        },
      )
      .setTimestamp()
      .setFooter({
        text: `Registro Oficial - Faction Team`,
        iconURL: client.user.displayAvatarURL(),
      });

    await targetChannel.send({ embeds: [embedInforme] });
    console.log(
      `[Reporte Infracciones] Informe enviado con éxito a ${faccion.name}`,
    );
  } catch (error) {
    console.error(
      `[Reporte Infracciones] Error al enviar informe: ${error.message}`,
    );
  }
}

module.exports = { sendInfractionReport };
