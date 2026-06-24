const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags,
  EmbedBuilder,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("decir")
    .setDescription("El bot hablará en tu nombre en el canal actual")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((option) =>
      option
        .setName("mensaje")
        .setDescription("Lo que quieres que diga")
        .setRequired(false),
    )
    .addStringOption((option) =>
      option
        .setName("link_imagen")
        .setDescription(
          "Link DIRECTO de un GIF o imagen (terminado en .gif, .png)",
        )
        .setRequired(false),
    )
    .addAttachmentOption((option) =>
      option
        .setName("archivo")
        .setDescription("Sube un GIF/Imagen directamente desde tu dispositivo")
        .setRequired(false),
    ),
  async execute(interaction) {
    await interaction.reply({
      content: "⏳ Procesando mensaje...",
      flags: MessageFlags.Ephemeral,
    });

    const mensaje = interaction.options.getString("mensaje");
    const linkImagen = interaction.options.getString("link_imagen");
    const archivo = interaction.options.getAttachment("archivo");

    if (!mensaje && !linkImagen && !archivo) {
      return interaction.editReply(
        "❌ Debes incluir al menos un mensaje, un link de imagen o subir un archivo.",
      );
    }

    const payload = {};

    if (mensaje) {
      payload.content = mensaje;
    }

    if (linkImagen) {
      const embed = new EmbedBuilder().setColor("#2b2d31").setImage(linkImagen);

      payload.embeds = [embed];
    }

    if (archivo) {
      payload.files = [archivo];
    }

    try {
      await interaction.channel.send(payload);
      await interaction.editReply("✅ Mensaje enviado.");
    } catch (error) {
      console.error(error);
      await interaction.editReply("❌ Hubo un error al enviar el mensaje.");
    }
  },
};
