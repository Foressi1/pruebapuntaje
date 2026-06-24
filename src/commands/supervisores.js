const {
  SlashCommandBuilder,
  MessageFlags,
  EmbedBuilder,
  PermissionFlagsBits,
} = require("discord.js");
const {
  setSupervisorRole,
  getAllSupervisorConfigs,
} = require("../services/supervisorService");
const prisma = require("../database");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("supervisores")
    .setDescription("Gestión global de roles y usuarios en los servidores")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((subcommand) =>
      subcommand
        .setName("set_rol")
        .setDescription("Asigna el rol de supervisor para este servidor")
        .addRoleOption((option) =>
          option
            .setName("rol")
            .setDescription("Rol de supervisor local")
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("dar")
        .setDescription(
          "Otorga el rol de supervisor en todos los servidores registrados",
        )
        .addStringOption((option) =>
          option
            .setName("id_usuario")
            .setDescription("ID de Discord del usuario")
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("quitar")
        .setDescription(
          "Remueve el rol de supervisor en todos los servidores registrados",
        )
        .addStringOption((option) =>
          option
            .setName("id_usuario")
            .setDescription("ID de Discord del usuario")
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("dar_especifico")
        .setDescription("Otorga el rol de supervisor en un servidor específico")
        .addStringOption((option) =>
          option
            .setName("id_usuario")
            .setDescription("ID de Discord del usuario")
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("id_servidor")
            .setDescription("ID del servidor (Guild ID)")
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("quitar_especifico")
        .setDescription(
          "Remueve el rol de supervisor en un servidor específico",
        )
        .addStringOption((option) =>
          option
            .setName("id_usuario")
            .setDescription("ID de Discord del usuario")
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("id_servidor")
            .setDescription("ID del servidor (Guild ID)")
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("expulsar_global")
        .setDescription(
          "Expulsa (Kick) a un usuario de todos los servidores de la red",
        )
        .addStringOption((option) =>
          option
            .setName("id_usuario")
            .setDescription("ID de Discord del usuario")
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("razon")
            .setDescription("Motivo de la expulsión")
            .setRequired(false),
        ),
    ),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const subcomando = interaction.options.getSubcommand();

    if (subcomando === "set_rol") {
      const rol = interaction.options.getRole("rol");
      await setSupervisorRole(interaction.guildId, rol.id);
      return interaction.editReply(
        `✅ El rol ${rol} ha sido registrado como el rol de supervisor para este servidor.`,
      );
    }

    if (subcomando === "expulsar_global") {
      const userIdStr = interaction.options.getString("id_usuario");
      const razon =
        interaction.options.getString("razon") ||
        "Expulsión global requerida por la Administración.";

      const user = await interaction.client.users
        .fetch(userIdStr)
        .catch(() => null);

      if (!user) {
        return interaction.editReply(
          "❌ No se encontró ningún usuario de Discord con esa ID.",
        );
      }

      const guilds = interaction.client.guilds.cache;
      let expulsados = [];
      let fallados = [];

      for (const guild of guilds.values()) {
        try {
          const member = await guild.members.fetch(user.id).catch(() => null);
          if (member) {
            await member.kick(razon);
            expulsados.push(`✅ **${guild.name}**`);
          }
        } catch (error) {
          fallados.push(`❌ **${guild.name}**`);
        }
      }

      const embed = new EmbedBuilder()
        .setTitle(`🛑 Protocolo de Expulsión Global`)
        .setColor("#ff0000")
        .setDescription(
          `Reporte de expulsión para el usuario <@${user.id}> (${user.tag}).`,
        )
        .setThumbnail(user.displayAvatarURL())
        .setTimestamp();

      if (expulsados.length > 0) {
        embed.addFields({
          name: "Expulsado con éxito en:",
          value: expulsados.join("\n"),
        });
      }
      if (fallados.length > 0) {
        embed.addFields({
          name: "Fallo de expulsión (Permisos insuficientes):",
          value: fallados.join("\n"),
        });
      }

      if (expulsados.length === 0 && fallados.length === 0) {
        embed.setDescription(
          `❌ El usuario <@${user.id}> no se encontraba en ningún servidor donde el bot esté activo.`,
        );
        embed.setColor("#eadd00");
      }

      return interaction.editReply({ embeds: [embed] });
    }

    if (subcomando === "dar_especifico" || subcomando === "quitar_especifico") {
      const userId = interaction.options.getString("id_usuario");
      const guildId = interaction.options.getString("id_servidor");

      const config = await prisma.supervisorConfig.findUnique({
        where: { guildId },
      });
      if (!config) {
        return interaction.editReply(
          "❌ Ese servidor no tiene un rol de supervisor configurado.",
        );
      }

      try {
        const guild = await interaction.client.guilds
          .fetch(guildId)
          .catch(() => null);
        if (!guild)
          return interaction.editReply(
            "❌ El bot no se encuentra en ese servidor.",
          );

        const member = await guild.members.fetch(userId).catch(() => null);
        if (!member)
          return interaction.editReply(
            "❌ El usuario no está en ese servidor.",
          );

        if (subcomando === "dar_especifico") {
          await member.roles.add(config.roleId);
          return interaction.editReply(
            "✅ Rol de supervisor otorgado correctamente en ese servidor.",
          );
        } else {
          await member.roles.remove(config.roleId);
          return interaction.editReply(
            "✅ Rol de supervisor removido correctamente en ese servidor.",
          );
        }
      } catch (error) {
        return interaction.editReply(
          "❌ Hubo un error de permisos al intentar modificar los roles del usuario.",
        );
      }
    }

    const userIdStr = interaction.options.getString("id_usuario");
    const configs = await getAllSupervisorConfigs();

    if (configs.length === 0) {
      return interaction.editReply(
        "❌ No hay roles de supervisor configurados en la base de datos para ningún servidor.",
      );
    }

    const user = await interaction.client.users
      .fetch(userIdStr)
      .catch(() => null);

    if (!user) {
      return interaction.editReply(
        "❌ No se encontró ningún usuario de Discord con esa ID.",
      );
    }

    let exitosos = [];
    let sin_permisos = [];
    let no_en_servidor = [];

    for (const config of configs) {
      const guild = await interaction.client.guilds
        .fetch(config.guildId)
        .catch(() => null);

      if (!guild) continue;

      const member = await guild.members.fetch(user.id).catch(() => null);

      if (!member) {
        no_en_servidor.push(`- **${guild.name}**`);
        continue;
      }

      try {
        if (subcomando === "dar") {
          await member.roles.add(config.roleId);
        } else if (subcomando === "quitar") {
          await member.roles.remove(config.roleId);
        }
        exitosos.push(`✅ **${guild.name}**`);
      } catch (error) {
        sin_permisos.push(`❌ **${guild.name}**`);
      }
    }

    const accionTexto = subcomando === "dar" ? "Otorgado" : "Removido";
    const colorEmbed = subcomando === "dar" ? "#00ff00" : "#ff9900";

    const embed = new EmbedBuilder()
      .setTitle(`🌐 Reporte Global: Rol de Supervisor ${accionTexto}`)
      .setColor(colorEmbed)
      .setDescription(`Resultados para el usuario <@${user.id}> (${user.tag}).`)
      .setThumbnail(user.displayAvatarURL())
      .setTimestamp();

    if (exitosos.length > 0) {
      embed.addFields({
        name: "Operación Exitosa:",
        value: exitosos.join("\n"),
      });
    }

    if (sin_permisos.length > 0) {
      embed.addFields({
        name: "Fallo por Permisos (El bot necesita rango más alto):",
        value: sin_permisos.join("\n"),
      });
    }

    if (no_en_servidor.length > 0) {
      const displayNoEnServidor =
        no_en_servidor.slice(0, 15).join("\n") +
        (no_en_servidor.length > 15
          ? `\n... y ${no_en_servidor.length - 15} más.`
          : "");
      embed.addFields({
        name: "Usuario no encontrado en:",
        value: displayNoEnServidor,
      });
    }

    if (
      exitosos.length === 0 &&
      sin_permisos.length === 0 &&
      no_en_servidor.length === 0
    ) {
      embed.setDescription(
        "❌ No se pudo procesar en ningún servidor. Verifica que el bot tenga acceso.",
      );
      embed.setColor("#ff0000");
    }

    return interaction.editReply({ embeds: [embed] });
  },
};
