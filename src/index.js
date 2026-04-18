// src/index.js
// Discord Bot — Entry Point
require('dotenv').config();

const { Client, GatewayIntentBits, Collection } = require('discord.js');

// ─── Validate Environment ─────────────────────────────────────────────────────
const required = ['DISCORD_TOKEN', 'CLIENT_ID', 'OWNER_ID'];
const missing = required.filter(k => !process.env[k]);
if (missing.length) {
  console.error(`❌  Missing required env vars: ${missing.join(', ')}`);
  console.error('   Copy .env.example → .env and fill in the values.');
  process.exit(1);
}

// ─── Client Setup ─────────────────────────────────────────────────────────────
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.DirectMessages,
  ],
});

// ─── Load Commands ────────────────────────────────────────────────────────────
client.commands = new Collection();

const { addMessage, removeMessage, listMessages } = require('./commands/messages');
const { trigger, setTrigger, removeTrigger, listTriggers } = require('./commands/triggers');
const setInterval_ = require('./commands/setinterval');
const { stop: stopInterval, pause: pauseInterval } = require('./commands/stopinterval');

const allCommands = [
  addMessage,
  removeMessage,
  listMessages,
  trigger,
  setTrigger,
  removeTrigger,
  listTriggers,
  setInterval_,
  stopInterval,
  pauseInterval,
];

for (const cmd of allCommands) {
  client.commands.set(cmd.data.name, cmd);
}

console.log(`📦  Loaded ${client.commands.size} command(s): ${[...client.commands.keys()].join(', ')}`);

// ─── Load Events ──────────────────────────────────────────────────────────────
const readyEvent = require('./events/ready');
const interactionEvent = require('./events/interactionCreate');

client.once(readyEvent.name, (...args) => readyEvent.execute(...args, client));
client.on(interactionEvent.name, (...args) => interactionEvent.execute(...args, client.commands));

// ─── Global Error Handlers ────────────────────────────────────────────────────
process.on('unhandledRejection', err => {
  console.error('[Process] Unhandled rejection:', err);
});

process.on('uncaughtException', err => {
  console.error('[Process] Uncaught exception:', err);
});

// ─── Login ────────────────────────────────────────────────────────────────────
client.login(process.env.DISCORD_TOKEN).catch(err => {
  console.error('❌  Failed to login:', err.message);
  process.exit(1);
});
