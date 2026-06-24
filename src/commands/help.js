const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ComponentType,
  MessageFlags,
} = require("discord.js");
const prisma = require("../database");
const { ABSOLUTE_ADMINS } = require("../utils/permissions");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("help")
    .setDescription(
      "Muestra el panel de comandos interactivo del Faction Team BOT.",
    )
    .setDefaultMemberPermissions(0), // Oculto por defecto

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    // 1. Identificar nivel de acceso
    const isAdmin = ABSOLUTE_ADMINS.includes(interaction.user.id);
    let nivelUsuario = "ninguno";

    if (isAdmin) {
      nivelUsuario = "admin";
    } else {
      const staffData = await prisma.botStaff.findUnique({
        where: { userId: interaction.user.id },
      });
      if (staffData) nivelUsuario = staffData.nivel;
    }

    if (nivelUsuario === "ninguno") {
      return interaction.editReply(
        "❌ No tenés permisos para visualizar el panel de ayuda.",
      );
    }

    // 2. Construir las opciones del menú de forma dinámica
    const opcionesMenu = [];

    // --- Módulos para TODO EL STAFF ---
    opcionesMenu.push(
      new StringSelectMenuOptionBuilder()
        .setLabel("Sanciones")
        .setDescription("Gestión de Jails y Strikes")
        .setValue("help_sanciones")
        .setEmoji("⚖️"),
      new StringSelectMenuOptionBuilder()
        .setLabel("Cuestionarios")
        .setDescription("Gestión de postulaciones")
        .setValue("help_cuestionarios")
        .setEmoji("📝"),
      new StringSelectMenuOptionBuilder()
        .setLabel("Blacklist")
        .setDescription("Gestión de listas negras")
        .setValue("help_blacklist")
        .setEmoji("📜"),
    );

    // --- Módulos para SUPERVISOR SUPERIOR en adelante ---
    if (["supervisor_superior", "encargado", "admin"].includes(nivelUsuario)) {
      opcionesMenu.push(
        new StringSelectMenuOptionBuilder()
          .setLabel("Herramientas Extra")
          .setDescription("Rastreo y utilidades")
          .setValue("help_herramientas")
          .setEmoji("🧰"),
      );
    }

    // --- Módulos EXCLUSIVOS para ENCARGADOS y ADMINS ---
    if (["encargado", "admin"].includes(nivelUsuario)) {
      opcionesMenu.push(
        new StringSelectMenuOptionBuilder()
          .setLabel("General")
          .setDescription("Configuración de facciones")
          .setValue("help_general")
          .setEmoji("⚙️"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Cortes Semanales")
          .setDescription("Hilos, roles y reportes")
          .setValue("help_cortes")
          .setEmoji("📊"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Supervisores")
          .setDescription("Gestión global de roles")
          .setValue("help_supervisores")
          .setEmoji("👁️"),
      );
    }

    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId("help_menu")
      .setPlaceholder("Selecciona un módulo...")
      .addOptions(opcionesMenu);

    const row = new ActionRowBuilder().addComponents(selectMenu);

    const embedInicial = new EmbedBuilder()
      .setTitle("🛠️ Panel de Control - Faction Team")
      .setColor("#2b2d31")
      .setThumbnail(interaction.client.user.displayAvatarURL())
      .setDescription(
        `Hola <@${interaction.user.id}>, tu nivel es **${nivelUsuario.replace("_", " ").toUpperCase()}**.\nSelecciona una categoría en el menú para ver tus comandos disponibles.`,
      )
      .setFooter({ text: "Sistema de Seguridad - Faction Team" });

    const response = await interaction.editReply({
      embeds: [embedInicial],
      components: [row],
    });

    // 3. Lógica del recolector (Collector)
    const collector = response.createMessageComponentCollector({
      componentType: ComponentType.StringSelect,
      time: 300000,
    });

    collector.on("collect", async (i) => {
      const seleccion = i.values[0];
      const embedActualizado = new EmbedBuilder()
        .setColor("#2b2d31")
        .setFooter({ text: `Acceso: ${nivelUsuario.toUpperCase()}` });

      // --- CATEGORÍA: SANCIONES ---
      if (seleccion === "help_sanciones") {
        embedActualizado.setTitle("⚖️ Comandos de Sanciones");
        embedActualizado.addFields({
          name: "`/sancion aplicar`",
          value: "Aplica un Jail/Ban.",
        });

        if (
          ["supervisor_superior", "encargado", "admin"].includes(nivelUsuario)
        ) {
          embedActualizado.addFields({
            name: "`/sancion retirar`",
            value: "Retira una sanción.",
          });
        }
        if (["encargado", "admin"].includes(nivelUsuario)) {
          embedActualizado.addFields(
            {
              name: "`/sancion_faccion aplicar` / `retirar`",
              value: "Strikes y Advertencias.",
            },
            {
              name: "`/configurar_infracciones`",
              value: "Vincula canal secundario.",
            },
            {
              name: "`/panel_sanciones miembros`",
              value: "Panel en vivo de Jails.",
            },
            {
              name: "`/panel_sanciones facciones`",
              value: "Panel en vivo de Strikes.",
            },
          );
        }
      }

      // --- CATEGORÍA: CUESTIONARIOS ---
      else if (seleccion === "help_cuestionarios") {
        embedActualizado.setTitle("📝 Comandos de Cuestionarios");
        embedActualizado.addFields(
          {
            name: "`/cuestionario ver`",
            value: "Muestra la estructura completa.",
          },
          {
            name: "`/enviar_cuestionario`",
            value: "Inicia el cuestionario activo en el ticket.",
          },
        );

        if (["encargado", "admin"].includes(nivelUsuario)) {
          embedActualizado.addFields(
            {
              name: "`/cuestionario setup`",
              value: "Define el canal destino.",
            },
            {
              name: "`/cuestionario seccion`",
              value: "Gestión de las secciones.",
            },
            {
              name: "`/cuestionario pregunta`",
              value: "Gestión de preguntas.",
            },
          );
        }
      }

      // --- CATEGORÍA: BLACKLIST ---
      else if (seleccion === "help_blacklist") {
        embedActualizado.setTitle("📜 Comandos de Blacklist");
        embedActualizado.addFields({
          name: "`/blacklist-buscar`",
          value: "Muestra el expediente de un usuario.",
        });

        if (
          ["supervisor_superior", "encargado", "admin"].includes(nivelUsuario)
        ) {
          embedActualizado.addFields(
            { name: "`/blacklist add`", value: "Añade un personaje." },
            { name: "`/blacklist remove`", value: "Elimina un personaje." },
          );
        }
        if (["encargado", "admin"].includes(nivelUsuario)) {
          embedActualizado.addFields({
            name: "`/bl_setup`",
            value: "Ancla el panel visual.",
          });
        }
      }

      // --- CATEGORÍA: HERRAMIENTAS ---
      else if (seleccion === "help_herramientas") {
        embedActualizado.setTitle("🧰 Herramientas Extra");
        embedActualizado.addFields({
          name: "`/rastrear`",
          value: "Busca a un usuario en la red.",
        });

        if (["encargado", "admin"].includes(nivelUsuario)) {
          embedActualizado.addFields(
            {
              name: "`/decir`",
              value: "El bot enviará un mensaje en tu nombre.",
            },
            { name: "`/supertag`", value: "Spamea menciones y borra pruebas." },
            { name: "`/nombres setup`", value: "Canal de cambio de apodos." },
            {
              name: "`/informe`",
              value:
                "Envia el informe de la semana a la facción que te corresponda.",
            },
          );
        }
      }

      // --- CATEGORÍAS ADMINISTRATIVAS (Solo Admins y Encargados llegan acá) ---
      else if (seleccion === "help_general") {
        embedActualizado.setTitle("⚙️ Comandos Generales").addFields(
          {
            name: "`/general registrar_faccion`",
            value: "Guarda una facción.",
          },
          { name: "`/general borrar_faccion`", value: "Elimina una facción." },
          {
            name: "`/general listar_facciones`",
            value: "Muestra todas las facciones.",
          },
          {
            name: "`/configurar_miembro`",
            value: "Asigna el rol oficial de Miembro.",
          },
          { name: "`/limpiar_faccion`", value: "Resetea las stats a 0." },
          {
            name: "`/panel_lideres`",
            value: "Directorio general de facciones.",
          },
          { name: "`/panel_especifico`", value: "Ganadores del mes." },
          { name: "`/staff`", value: "Gestión de permisos del bot." }, // <-- Agregado el nuevo
        );
      } else if (seleccion === "help_cortes") {
        embedActualizado.setTitle("📊 Comandos de Cortes").addFields(
          {
            name: "`/cortes faccion`",
            value: "Vincula una facción con su canal.",
          },
          {
            name: "`/cortes quitar_faccion`",
            value: "Desvincula una facción.",
          },
          { name: "`/cortes panel`", value: "Genera panel dinámico." },
          { name: "`/cortes horario`", value: "Define horario de cierre." },
          { name: "`/forzar_cierre`", value: "Ejecuta rotado manual." },
        );
      } else if (seleccion === "help_supervisores") {
        embedActualizado.setTitle("👁️ Comandos de Supervisores").addFields(
          { name: "`/supervisores set_rol`", value: "Define rol local." },
          { name: "`/supervisores dar`", value: "Otorga rol globalmente." },
          { name: "`/supervisores quitar`", value: "Quita rol globalmente." },
          {
            name: "`/supervisores dar_especifico`",
            value: "Otorga rol en un servidor.",
          },
          {
            name: "`/supervisores quitar_especifico`",
            value: "Quita rol en un servidor.",
          },
          {
            name: "`/supervisores expulsar_global`",
            value: "Expulsa de TODOS los servidores.",
          },
        );
      }

      await i.update({ embeds: [embedActualizado], components: [row] });
    });
  },
};
