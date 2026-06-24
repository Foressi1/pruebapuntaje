const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const prisma = require("../database");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("informe")
    .setDescription("Envía un informe de supervisión al canal de una facción.")
    .setDefaultMemberPermissions(0)
    .addRoleOption((option) =>
      option
        .setName("faccion")
        .setDescription("El rol de la facción a la que va dirigido el informe")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("tiempo")
        .setDescription("Tiempo de supervisión (Ej: 7 días, 2 semanas)")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("mensaje")
        .setDescription("El contenido del informe para la facción")
        .setRequired(true),
    ),

  async execute(interaction) {
    // Deferimos la respuesta para que sea pública y las menciones funcionen
    await interaction.deferReply();

    const rolFaccion = interaction.options.getRole("faccion");
    const tiempo = interaction.options.getString("tiempo");
    const mensaje = interaction.options.getString("mensaje");

    try {
      // 1. Buscamos la facción en la BD
      const registroFaccion = await prisma.factionRegistry.findUnique({
        where: {
          roleId: rolFaccion.id,
        },
      });

      if (!registroFaccion || !registroFaccion.infractionsChannelId) {
        return interaction.editReply(
          `❌ No hay un canal de infracciones configurado en la base de datos para la facción ${rolFaccion}.`,
        );
      }

      // 2. Buscamos el canal de destino
      const canalDestino = await interaction.client.channels
        .fetch(registroFaccion.infractionsChannelId)
        .catch(() => null);

      if (!canalDestino) {
        return interaction.editReply(
          "❌ El bot no pudo encontrar el canal de destino. Verifica que siga dentro de ese servidor y tenga permisos.",
        );
      }

      // 3. Armamos el embed
      const nombreFaccionTexto = registroFaccion.name || rolFaccion.name;
      const nombreSupervisorTexto = interaction.user.username;

      const embedInforme = new EmbedBuilder()
        .setTitle("INFORME DE SUPERVISOR FACCIONARIO")
        .setColor(rolFaccion.color || "#2b2d31")
        .setDescription(`**📋 Informe**\n${mensaje}`)
        .addFields(
          {
            name: "🏢 Facción",
            value: `\`${nombreFaccionTexto}\``,
            inline: true,
          },
          {
            name: "⏱️ Tiempo Supervisado",
            value: `\`${tiempo}\``,
            inline: true,
          },
          {
            name: "📝 Supervisor",
            value: `\`${nombreSupervisorTexto}\``,
            inline: false,
          },
        )
        .setFooter({ text: "Sistema de Supervisión de Facciones" })
        .setTimestamp();

      // 4. Enviamos el informe a la facción
      await canalDestino.send({ embeds: [embedInforme] });

      // 5. NUEVO: Buscamos en la base de datos todos los usuarios con nivel "encargado"
      const encargados = await prisma.botStaff.findMany({
        where: {
          nivel: "encargado",
        },
      });

      // Mapeamos los IDs de esos usuarios y los convertimos en menciones (<@ID>)
      // Si por alguna razón no hay encargados cargados en la BD, usamos un texto por defecto
      const mencionesEncargados =
        encargados.length > 0
          ? encargados.map((staff) => `<@${staff.userId}>`).join(" ")
          : "@Encargados";

      // 6. Lanzamos el mensaje público con las menciones
      return interaction.editReply(
        `> El supervisor <@${interaction.user.id}> envió su informe semanal de la facción: ${rolFaccion}. ${mencionesEncargados}`,
      );
    } catch (error) {
      console.error("Error ejecutando el comando /informe:", error);
      return interaction.editReply(
        "❌ Hubo un error interno al intentar procesar el informe. Revisa la consola.",
      );
    }
  },
};
