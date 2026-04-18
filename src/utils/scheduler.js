// src/utils/scheduler.js
// Manages per-guild auto-message intervals, persisting across restarts

const { intervals, messages } = require('./database');
const { autoMessageEmbed } = require('./helpers');

// In-memory map: guildId → NodeJS.Timeout
const activeTimers = new Map();

/**
 * Start (or restart) the interval for a guild.
 * Called on bot startup (to restore persisted intervals) and after /setinterval.
 */
async function startInterval(client, guildId) {
  // Clear any existing timer first
  clearGuildTimer(guildId);

  const cfg = intervals.get(guildId);
  if (!cfg || !cfg.is_active || cfg.is_paused) return;

  const ms = cfg.minutes * 60 * 1000;

  const timer = setInterval(async () => {
    try {
      // Re-read config each tick in case it was updated
      const current = intervals.get(guildId);
      if (!current || !current.is_active || current.is_paused) {
        clearGuildTimer(guildId);
        return;
      }

      const channel = await client.channels.fetch(current.channel_id).catch(() => null);
      if (!channel) return;

      const lastId = current.last_sent ? parseInt(current.last_sent) : null;
      const msg = messages.getRandom(lastId);
      if (!msg) return;

      await channel.send({ embeds: [autoMessageEmbed(msg.content)] });
      intervals.updateLastSent(guildId, msg.id);
    } catch (err) {
      console.error(`[Scheduler] Error sending auto-message to guild ${guildId}:`, err);
    }
  }, ms);

  activeTimers.set(guildId, timer);
  console.log(`[Scheduler] Started interval for guild ${guildId} (every ${cfg.minutes}m)`);
}

/**
 * Stop and clear the in-memory timer for a guild.
 */
function clearGuildTimer(guildId) {
  if (activeTimers.has(guildId)) {
    clearInterval(activeTimers.get(guildId));
    activeTimers.delete(guildId);
  }
}

/**
 * Stop interval entirely (also marks DB inactive).
 */
function stopInterval(guildId) {
  clearGuildTimer(guildId);
  intervals.stop(guildId);
}

/**
 * Pause — keeps DB entry but stops in-memory timer.
 */
function pauseInterval(guildId) {
  clearGuildTimer(guildId);
  intervals.pause(guildId);
}

/**
 * Resume — re-starts in-memory timer without changing minutes.
 */
async function resumeInterval(client, guildId) {
  intervals.resume(guildId);
  await startInterval(client, guildId);
}

/**
 * On bot startup: restore all active, non-paused intervals.
 */
async function restoreAll(client) {
  const all = intervals.all();
  let count = 0;
  for (const cfg of all) {
    if (cfg.is_active && !cfg.is_paused) {
      await startInterval(client, cfg.guild_id);
      count++;
    }
  }
  console.log(`[Scheduler] Restored ${count} active interval(s).`);
}

module.exports = {
  startInterval,
  clearGuildTimer,
  stopInterval,
  pauseInterval,
  resumeInterval,
  restoreAll,
};
