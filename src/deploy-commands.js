// src/deploy-commands.js
// Run this once to register slash commands with Discord
// Usage: node src/deploy-commands.js
require('dotenv').config();

const { REST, Routes } = require('discord.js');

const { addMessage, removeMessage, listMessages } = require('./commands/messages');
const { trigger, setTrigger, removeTrigger, listTriggers } = require('./commands/triggers');
const setIntervalCmd = require('./commands/setinterval');
const { stop: stopInterval, pause: pauseInterval } = require('./commands/stopinterval');

const commands = [
  addMessage,
  removeMessage,
  listMessages,
  trigger,
  setTrigger,
  removeTrigger,
  listTriggers,
  setIntervalCmd,
  stopInterval,
  pauseInterval,
].map(cmd => cmd.data.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    console.log(`🔄  Registering ${commands.length} slash command(s)...`);

    let data;
    if (process.env.GUILD_ID) {
      // Guild-specific: instant registration (great for development)
      data = await rest.put(
        Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
        { body: commands }
      );
      console.log(`✅  Registered ${data.length} command(s) to guild ${process.env.GUILD_ID}`);
      console.log('   (Guild commands are available immediately)');
    } else {
      // Global: up to 1 hour to propagate
      data = await rest.put(
        Routes.applicationCommands(process.env.CLIENT_ID),
        { body: commands }
      );
      console.log(`✅  Registered ${data.length} global command(s)`);
      console.log('   (Global commands may take up to 1 hour to appear)');
    }

    console.log('\nRegistered commands:');
    data.forEach(cmd => console.log(`  /${cmd.name} — ${cmd.description}`));
  } catch (err) {
    console.error('❌  Failed to register commands:', err);
    process.exit(1);
  }
})();
