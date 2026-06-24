const { Events } = require("discord.js");

module.exports = {
  name: "clientReady",
  once: true,
  execute(client) {
    console.log("=================================");
    console.log(`🤖 ¡Bot encendido con éxito!`);
    console.log(`📡 Logueado como: ${client.user.tag}`);
    console.log("=================================");
  },
};
