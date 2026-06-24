require("dotenv").config();
const {
  Client,
  GatewayIntentBits,
  Collection,
  EmbedBuilder,
} = require("discord.js");
const fs = require("fs");
const path = require("path");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
});

client.commands = new Collection();

const commandsPath = path.join(__dirname, "commands");
if (fs.existsSync(commandsPath)) {
  const commandFiles = fs
    .readdirSync(commandsPath)
    .filter((file) => file.endsWith(".js"));
  for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    // Validamos que el archivo tenga la estructura correcta
    if ("data" in command && "execute" in command) {
      client.commands.set(command.data.name, command);
    }
  }
}

const eventsPath = path.join(__dirname, "events");
if (fs.existsSync(eventsPath)) {
  const eventFiles = fs
    .readdirSync(eventsPath)
    .filter((file) => file.endsWith(".js"));

  for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    const event = require(filePath);
    if (event.once) {
      client.once(event.name, (...args) => event.execute(...args, client));
    } else {
      client.on(event.name, (...args) => event.execute(...args, client));
    }
  }
}

const { startCronJobs } = require("./services/cronManager");
const { updatePanelesLideres } = require("./services/panelLideresService");
const prisma = require("./database");
const {
  getAllRegisteredFactions,
} = require("./services/factionRegistryService");

client.once("ready", async () => {
  console.log(`Logueado como ${client.user.tag}`);
  startCronJobs(client);

  setInterval(() => {
    updatePanelesLideres(client);
  }, 300000);

  const VERIF_CHANNEL_ID = "937224067210158091";
  const channel = await client.channels
    .fetch(VERIF_CHANNEL_ID)
    .catch(() => null);

  if (channel) {
    const config = await prisma.verificationSticky.findUnique({
      where: { channelId: VERIF_CHANNEL_ID },
    });
    let existeMensaje = false;

    if (config && config.lastMessageId) {
      const msg = await channel.messages
        .fetch(config.lastMessageId)
        .catch(() => null);
      if (msg) existeMensaje = true;
    }

    if (!existeMensaje) {
      const listaFacciones = await getAllRegisteredFactions();
      const nombresFacciones =
        listaFacciones.length > 0
          ? listaFacciones.map((f) => `\`${f.name}\``).join(", ")
          : "*Ninguna*";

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

      const initialMsg = await channel.send({ embeds: [guideEmbed] });
      await prisma.verificationSticky.upsert({
        where: { channelId: VERIF_CHANNEL_ID },
        update: { lastMessageId: initialMsg.id },
        create: { channelId: VERIF_CHANNEL_ID, lastMessageId: initialMsg.id },
      });
    }
  }
});

client.login(process.env.DISCORD_TOKEN);
