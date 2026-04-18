// src/events/ready.js
const { restoreAll } = require('../utils/scheduler');

module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    console.log(`\n✅  Logged in as ${client.user.tag}`);
    console.log(`📡  Serving ${client.guilds.cache.size} guild(s)\n`);

    // Restore all persisted intervals
    await restoreAll(client);
  },
};
