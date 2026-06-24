const {
  SlashCommandBuilder,
  ChannelType,
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits,
} = require("discord.js");
const {
  setFactionChannel,
  setPanelConfig,
  setCortesSchedule,
  removeFactionChannel,
} = require("../services/cortesService");
const { forcePanelUpdate } = require("../services/cronManager");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("cortes")
    .setDescription("Configura el sistema de cortes semanales y mensuales")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((subcommand) =>
      subcommand
        .setName("faccion")
        .setDescription("Vincula un rol de facción con su canal de hilos")
        .addRoleOption((option) =>
          option
            .setName("rol")
            .setDescription("Rol de la facción")
            .setRequired(true),
        )
        .addChannelOption((option) =>
          option
            .setName("canal")
            .setDescription("Canal donde se crean los hilos")
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildForum)
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("quitar_faccion")
        .setDescription("Desvincula una facción de los paneles")
        .addRoleOption((option) =>
          option
            .setName("rol")
            .setDescription("Rol de la facción a quitar")
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("panel")
        .setDescription("Configura un panel activo (Semanal o Mensual)")
        .addStringOption((option) =>
          option
            .setName("tipo")
            .setDescription("Tipo de panel a configurar")
            .setRequired(true)
            .addChoices(
              { name: "Semanal", value: "semanal" },
              { name: "Mensual", value: "mensual" },
            ),
        )
        .addChannelOption((option) =>
          option
            .setName("canal")
            .setDescription("Canal donde se enviarán los paneles")
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("horario")
        .setDescription("Configura cuándo finaliza la semana para los cortes")
        .addIntegerOption((option) =>
          option
            .setName("dia")
            .setDescription("Día de la semana (1=Lunes, 7=Domingo)")
            .setMinValue(1)
            .setMaxValue(7)
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("hora")
            .setDescription("Hora en formato HH:mm (ej: 23:00)")
            .setRequired(true),
        ),
    ),
  async execute(interaction) {
    const subcomando = interaction.options.getSubcommand();

    if (subcomando === "horario") {
      await interaction.deferReply();
    } else {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    }

    if (subcomando === "faccion") {
      const rol = interaction.options.getRole("rol");
      const canal = interaction.options.getChannel("canal");

      await setFactionChannel(interaction.guildId, rol.id, canal.id);
      await forcePanelUpdate(interaction.client, interaction.guildId);
      return interaction.editReply(
        `✅ El rol ${rol} registrará sus hilos en el canal ${canal}.`,
      );
    }

    if (subcomando === "quitar_faccion") {
      const rol = interaction.options.getRole("rol");
      await removeFactionChannel(interaction.guildId, rol.id);
      await forcePanelUpdate(interaction.client, interaction.guildId);
      return interaction.editReply(
        `✅ El rol ${rol} fue desvinculado. Los paneles se han actualizado.`,
      );
    }

    if (subcomando === "panel") {
      const tipo = interaction.options.getString("tipo");
      const canal = interaction.options.getChannel("canal");

      const embed = new EmbedBuilder()
        .setTitle(
          `📊 Panel Activo ${tipo === "mensual" ? "Mensual" : "Semanal"}`,
        )
        .setColor("#2b2d31")
        .setDescription("Sincronizando datos...");

      const message = await canal.send({ embeds: [embed] });
      await setPanelConfig(interaction.guildId, tipo, canal.id, message.id);

      await forcePanelUpdate(interaction.client, interaction.guildId);

      return interaction.editReply(
        `✅ Panel ${tipo} anclado correctamente en ${canal}. A partir de ahora se actualizará automáticamente y se renovará al finalizar su ciclo.`,
      );
    }

    if (subcomando === "horario") {
      const dia = interaction.options.getInteger("dia");
      const hora = interaction.options.getString("hora");

      const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
      if (!timeRegex.test(hora)) {
        return interaction.editReply(
          "❌ Formato de hora inválido. Usa el formato HH:mm (ej: 23:00).",
        );
      }

      await setCortesSchedule(interaction.guildId, dia, hora);
      await forcePanelUpdate(interaction.client, interaction.guildId);

      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth();
      const targetDay = dia === 7 ? 0 : dia;
      const [h, m] = hora.split(":").map(Number);

      const dates = [];
      const dateIterator = new Date(year, month, 1, h, m, 0);

      while (dateIterator.getMonth() === month) {
        if (dateIterator.getDay() === targetDay) {
          dates.push(new Date(dateIterator));
        }
        dateIterator.setDate(dateIterator.getDate() + 1);
      }

      let scheduleDetails = `✅ Horario configurado exitosamente.\n\n📅 **Cortes programados para el mes actual:**\n`;
      let weekStart = new Date(year, month, 1);

      dates.forEach((d, i) => {
        scheduleDetails += `> **Semana ${i + 1}:** <t:${Math.floor(weekStart.getTime() / 1000)}:d> al <t:${Math.floor(d.getTime() / 1000)}:d>\n`;
        weekStart = new Date(d);
      });

      const lastDayOfMonth = new Date(year, month + 1, 0, 23, 59, 59);
      if (weekStart < lastDayOfMonth) {
        scheduleDetails += `> **Resto del mes:** <t:${Math.floor(weekStart.getTime() / 1000)}:d> al <t:${Math.floor(lastDayOfMonth.getTime() / 1000)}:d>\n`;
      }

      return interaction.editReply(scheduleDetails);
    }
  },
};
