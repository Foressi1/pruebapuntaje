const cron = require("node-cron");
const { EmbedBuilder } = require("discord.js");
const prisma = require("../database");
const {
  countThreadsInRange,
  getNextOccurrence,
} = require("../utils/threadCounter");

function getPreviousOccurrence(dayOfWeek, hourString, fromDate = new Date()) {
  const [hour, minute] = hourString.split(":").map(Number);
  const targetDay = dayOfWeek === 7 ? 0 : dayOfWeek; // 7=Domingo -> 0

  // Clonamos la fecha para no modificar la original
  const d = new Date(fromDate.getTime());

  // Retrocedemos día por día hasta encontrar el día de la semana objetivo
  // que sea anterior a la fecha actual.
  d.setDate(d.getDate() - 1);
  while (d.getDay() !== targetDay) {
    d.setDate(d.getDate() - 1);
  }

  // Establecemos la hora y minutos del corte en esa fecha encontrada.
  d.setHours(hour, minute, 0, 0);
  return d;
}

function startCronJobs(client) {
  cron.schedule("*/15 * * * *", async () => {
    const now = new Date();
    const configs = await prisma.cortesConfig.findMany();

    for (const config of configs) {
      await updateActivePanels(client, config, now);
    }
  });

  cron.schedule("* * * * *", async () => {
    const now = new Date();
    const configs = await prisma.cortesConfig.findMany();

    for (const config of configs) {
      if (
        now.getDate() === 1 &&
        now.getHours() === 0 &&
        now.getMinutes() === 0
      ) {
        await rolloverPanel(client, config, now, "Mensual");
      }

      if (config.scheduleDay && config.scheduleHour) {
        const [hour, minute] = config.scheduleHour.split(":").map(Number);
        const targetDay = config.scheduleDay === 7 ? 0 : config.scheduleDay;

        if (
          now.getDay() === targetDay &&
          now.getHours() === hour &&
          now.getMinutes() === minute
        ) {
          await rolloverPanel(client, config, now, "Semanal");
        }
      }
    }
  });
}

async function updateActivePanels(client, config, now) {
  const guild = await client.guilds.fetch(config.guildId).catch(() => null);
  if (!guild) return;

  const factions = await prisma.factionConfig.findMany({
    where: { guildId: config.guildId },
  });

  if (config.monthlyChannelId && config.monthlyMessageId) {
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    await renderPanel(
      guild,
      factions,
      config.monthlyChannelId,
      config.monthlyMessageId,
      "Mensual",
      startOfMonth,
      now,
      null,
      false,
    );
  }

  if (
    config.weeklyChannelId &&
    config.weeklyMessageId &&
    config.scheduleDay &&
    config.scheduleHour
  ) {
    const startOfWeek = getPreviousOccurrence(
      config.scheduleDay,
      config.scheduleHour,
    );

    const nextCut = getNextOccurrence(config.scheduleDay, config.scheduleHour);
    await renderPanel(
      guild,
      factions,
      config.weeklyChannelId,
      config.weeklyMessageId,
      "Semanal",
      startOfWeek,
      now,
      nextCut,
      false,
    );
  }
}

async function renderPanel(
  guild,
  factions,
  channelId,
  messageId,
  type,
  startDate,
  endDate,
  nextCut,
  isFinal,
) {
  try {
    const channel = await guild.channels.fetch(channelId).catch(() => null);
    if (!channel) return;

    const message = await channel.messages.fetch(messageId).catch(() => null);
    if (!message) return;

    let description = "";
    if (isFinal) {
      description = `Roles contabilizados desde <t:${Math.floor(startDate.getTime() / 1000)}:d> hasta <t:${Math.floor(endDate.getTime() / 1000)}:d>\n\n`;
    } else {
      description = `Roles contabilizados desde <t:${Math.floor(startDate.getTime() / 1000)}:d> (Ciclo en curso)\n\n`;
    }

    for (const faction of factions) {
      const threadChannel = await guild.channels
        .fetch(faction.threadChannelId)
        .catch(() => null);
      if (threadChannel) {
        const count = await countThreadsInRange(
          threadChannel,
          startDate,
          endDate,
        );
        description += `> <@&${faction.roleId}>: **${count}** roles\n`;
      } else {
        description += `> <@&${faction.roleId}>: ⚠️ *Canal no encontrado*\n`;
      }
    }

    if (!isFinal && nextCut) {
      description += `\n⏳ **Próximo corte:** <t:${Math.floor(nextCut.getTime() / 1000)}:R>`;
    }

    const embed = new EmbedBuilder()
      .setTitle(
        isFinal ? `📁 Registro Histórico ${type}` : `📊 Panel Activo ${type}`,
      )
      .setColor(isFinal ? "#808080" : "#2b2d31")
      .setDescription(description)
      .setTimestamp();

    await message.edit({ embeds: [embed] });
  } catch (error) {}
}

async function rolloverPanel(client, config, now, type) {
  const guild = await client.guilds.fetch(config.guildId).catch(() => null);
  if (!guild) return;

  const channelId =
    type === "Mensual" ? config.monthlyChannelId : config.weeklyChannelId;
  const messageId =
    type === "Mensual" ? config.monthlyMessageId : config.weeklyMessageId;

  if (!channelId || !messageId) return;

  const factions = await prisma.factionConfig.findMany({
    where: { guildId: config.guildId },
  });

  let startDate;
  if (type === "Mensual") {
    let prevMonthDate = new Date(now);
    prevMonthDate.setMonth(prevMonthDate.getMonth() - 1);
    startDate = new Date(
      prevMonthDate.getFullYear(),
      prevMonthDate.getMonth(),
      1,
    );
  } else {
    // Semanal
    startDate = getPreviousOccurrence(
      config.scheduleDay,
      config.scheduleHour,
      now,
    );
  }

  await renderPanel(
    guild,
    factions,
    channelId,
    messageId,
    type,
    startDate,
    now,
    null,
    true,
  );

  const channel = await guild.channels.fetch(channelId).catch(() => null);
  if (!channel) return;

  const nextCut =
    type === "Semanal"
      ? getNextOccurrence(config.scheduleDay, config.scheduleHour)
      : null;

  if (type === "Semanal" && nextCut) {
    const embedAnuncio = new EmbedBuilder()
      .setTitle("🔔 ¡Corte Semanal Finalizado!")
      .setColor("#00ff00")
      .setDescription(
        `La semana ha cerrado oficialmente y los paneles históricos fueron guardados.\nArranca el nuevo ciclo.\n\n⏳ **Próximo cierre:** <t:${Math.floor(nextCut.getTime() / 1000)}:f>`,
      );

    for (const faction of factions) {
      const threadChannel = await guild.channels
        .fetch(faction.threadChannelId)
        .catch(() => null);
      if (threadChannel) {
        await threadChannel
          .send({
            content: "<@&937218078926856192> <@&937218079090425908>",
            embeds: [embedAnuncio],
          })
          .catch(() => null);
      }
    }
  }

  const newEmbed = new EmbedBuilder()
    .setTitle(`📊 Panel Activo ${type}`)
    .setColor("#2b2d31")
    .setDescription("Generando nuevo ciclo...");

  const newMessage = await channel.send({ embeds: [newEmbed] });

  if (type === "Mensual") {
    await prisma.cortesConfig.update({
      where: { guildId: config.guildId },
      data: { monthlyMessageId: newMessage.id },
    });
  } else {
    await prisma.cortesConfig.update({
      where: { guildId: config.guildId },
      data: { weeklyMessageId: newMessage.id },
    });
  }

  const newStartDate = new Date(now);
  await renderPanel(
    guild,
    factions,
    channelId,
    newMessage.id,
    type,
    newStartDate,
    now,
    nextCut,
    false,
  );
}

async function forcePanelUpdate(client, guildId) {
  const config = await prisma.cortesConfig.findUnique({ where: { guildId } });
  if (config) {
    await updateActivePanels(client, config, new Date());
  }
}

module.exports = { startCronJobs, forcePanelUpdate, rolloverPanel };
