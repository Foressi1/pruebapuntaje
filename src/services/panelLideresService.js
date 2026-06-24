const { EmbedBuilder } = require("discord.js");
const prisma = require("../database");
const { getAllRegisteredFactions } = require("./factionRegistryService");

const MAIN_SERVER_ID = "937199845570142218";
const LIDER_GEN = "937218078926856192";
const SUBLIDER_GEN = "937218079090425908";

const SPECIFIC_GUILD_ID = "1206679266335399966";
const LIDER_ESP = "1206679266365018168";
const SUBLIDER_ESP = "1260303989841592330";
const GANADOR_MES = "1206679266365018170";

const FACCIONES_ESP = [
  { nombre: "SAFA", rol: "1206679266365018167" },
  { nombre: "CIA", rol: "1224187242881355776" },
  { nombre: "FBI", rol: "1206679266365018166" },
  { nombre: "LSPD", rol: "1206679266365018165" },
  { nombre: "LVPD", rol: "1206679266365018164" },
  { nombre: "SFPD", rol: "1206679266365018163" },
  { nombre: "SASD", rol: "1398104370062692432" },
  { nombre: "IGTV", rol: "1206679266335399974" },
  { nombre: "WEAZEL", rol: "1212864884501381191" },
  { nombre: "GOBIERNO", rol: "1271456671562076182" },
  { nombre: "LCN", rol: "1206679266335399972" },
  { nombre: "YAKUZA", rol: "1206679266335399971" },
  { nombre: "BRATVA", rol: "1215127417870491648" },
  { nombre: "CSA", rol: "1206679266335399970" },
  { nombre: "VLA", rol: "1206679266335399969" },
  { nombre: "LSV", rol: "1212865093188980836" },
  { nombre: "MERRYWEATHER", rol: "1486177611410575571" },
];

async function setPanelConfig(guildId, channelId, messageId, tipo) {
  return await prisma.panelLideresConfig.create({
    data: { guildId, channelId, messageId, tipo },
  });
}

async function updatePanelesLideres(client) {
  const configs = await prisma.panelLideresConfig.findMany();
  if (configs.length === 0) return;

  for (const config of configs) {
    try {
      const guildLocal = await client.guilds
        .fetch(config.guildId)
        .catch(() => null);
      if (!guildLocal) continue;

      const channel = await guildLocal.channels
        .fetch(config.channelId)
        .catch(() => null);
      if (!channel) continue;

      const message = await channel.messages
        .fetch(config.messageId)
        .catch(() => null);
      if (!message) continue;

      // PANEL GENERAL
      if (config.tipo === "general") {
        const mainGuild = await client.guilds
          .fetch(MAIN_SERVER_ID)
          .catch(() => null);
        if (!mainGuild) continue;
        await mainGuild.members.fetch();

        const faccionesDb = await getAllRegisteredFactions();
        let desc = "";

        for (const fac of faccionesDb) {
          const miembrosFac = mainGuild.members.cache.filter((m) =>
            m.roles.cache.has(fac.roleId),
          );
          const lideres = miembrosFac
            .filter((m) => m.roles.cache.has(LIDER_GEN))
            .map((m) => `<@${m.id}>`);
          const sublideres = miembrosFac
            .filter((m) => m.roles.cache.has(SUBLIDER_GEN))
            .map((m) => `<@${m.id}>`);
          desc += `**${fac.name}** (<@&${fac.roleId}>)\n> 👑 **Líderes:** ${lideres.join(", ") || "*Vacante*"}\n> 🛡️ **Sublíderes:** ${sublideres.join(", ") || "*Vacante*"}\n\n`;
        }

        const embed = new EmbedBuilder()
          .setTitle("👑 Alto Mando de Facciones")
          .setColor("#2b2d31")
          .setDescription(desc || "*Sin registros.*")
          .setTimestamp();
        await message.edit({ embeds: [embed] });
      }

      if (config.tipo === "especifico") {
        const espGuild = await client.guilds
          .fetch(SPECIFIC_GUILD_ID)
          .catch(() => null);
        if (!espGuild) continue;
        await espGuild.members.fetch();

        let desc = "";
        for (const fac of FACCIONES_ESP) {
          const miembrosFac = espGuild.members.cache.filter((m) =>
            m.roles.cache.has(fac.rol),
          );
          const lideres = miembrosFac
            .filter((m) => m.roles.cache.has(LIDER_ESP))
            .map((m) => `<@${m.id}>`);
          const sublideres = miembrosFac
            .filter((m) => m.roles.cache.has(SUBLIDER_ESP))
            .map((m) => `<@${m.id}>`);
          desc += `**${fac.nombre}** (<@&${fac.rol}>)\n> 👑 **Líderes:** ${lideres.join(", ") || "*Vacante*"}\n> 🛡️ **Sublíderes:** ${sublideres.join(", ") || "*Vacante*"}\n\n`;
        }

        desc += `\n━━━━━━━━━━━━━━━━━━━━\n\n`;

        const ganadoresMes = espGuild.members.cache
          .filter((m) => m.roles.cache.has(GANADOR_MES))
          .map((m) => `<@${m.id}>`);
        desc += `🏆 **ÚLTIMO GANADOR FACCIÓN DEL MES** (<@&${GANADOR_MES}>)\n> ${ganadoresMes.join(", ") || "*Nadie*"}\n`;

        const embed = new EmbedBuilder()
          .setTitle("⭐ Directorio Oficial de Líderes")
          .setColor("#ffd700")
          .setDescription(desc)
          .setTimestamp();
        await message.edit({ embeds: [embed] });
      }
    } catch (error) {
      console.log(`[Panel Lideres] Error editando el panel: ${error.message}`);
    }
  }
}

module.exports = { setPanelConfig, updatePanelesLideres };
