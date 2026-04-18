// src/utils/database.js
// SQLite database manager using better-sqlite3 (synchronous, fast, zero-config)

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Ensure data directory exists
const DATA_DIR = path.join(__dirname, '../../data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'bot.db');
const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent read performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ─── Schema Migrations ────────────────────────────────────────────────────────

db.exec(`
  CREATE TABLE IF NOT EXISTS messages (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    content   TEXT    NOT NULL UNIQUE,
    added_at  TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS triggers (
    trigger_id  INTEGER PRIMARY KEY,
    message     TEXT NOT NULL,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS intervals (
    guild_id    TEXT PRIMARY KEY,
    channel_id  TEXT NOT NULL,
    minutes     INTEGER NOT NULL,
    is_active   INTEGER NOT NULL DEFAULT 1,
    is_paused   INTEGER NOT NULL DEFAULT 0,
    last_sent   TEXT
  );

  CREATE TABLE IF NOT EXISTS cooldowns (
    user_id     TEXT PRIMARY KEY,
    last_used   TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

// ─── Messages ─────────────────────────────────────────────────────────────────

const messages = {
  add(content) {
    try {
      db.prepare(`INSERT INTO messages (content) VALUES (?)`).run(content);
      return { success: true };
    } catch (e) {
      if (e.message.includes('UNIQUE')) return { success: false, reason: 'duplicate' };
      throw e;
    }
  },

  remove(id) {
    const result = db.prepare(`DELETE FROM messages WHERE id = ?`).run(id);
    return result.changes > 0;
  },

  list() {
    return db.prepare(`SELECT * FROM messages ORDER BY id`).all();
  },

  getRandom(excludeId = null) {
    const rows = db.prepare(`SELECT * FROM messages`).all();
    if (!rows.length) return null;
    if (rows.length === 1) return rows[0];

    // Avoid repeating last sent message
    const pool = excludeId ? rows.filter(r => r.id !== excludeId) : rows;
    return pool[Math.floor(Math.random() * pool.length)];
  },

  count() {
    return db.prepare(`SELECT COUNT(*) as n FROM messages`).get().n;
  }
};

// ─── Triggers ─────────────────────────────────────────────────────────────────

const triggers = {
  set(triggerId, message) {
    db.prepare(`
      INSERT INTO triggers (trigger_id, message)
      VALUES (?, ?)
      ON CONFLICT(trigger_id) DO UPDATE SET message = excluded.message
    `).run(triggerId, message);
  },

  remove(triggerId) {
    const result = db.prepare(`DELETE FROM triggers WHERE trigger_id = ?`).run(triggerId);
    return result.changes > 0;
  },

  get(triggerId) {
    return db.prepare(`SELECT * FROM triggers WHERE trigger_id = ?`).get(triggerId);
  },

  list() {
    return db.prepare(`SELECT * FROM triggers ORDER BY trigger_id`).all();
  }
};

// ─── Intervals ────────────────────────────────────────────────────────────────

const intervals = {
  set(guildId, channelId, minutes) {
    db.prepare(`
      INSERT INTO intervals (guild_id, channel_id, minutes, is_active, is_paused)
      VALUES (?, ?, ?, 1, 0)
      ON CONFLICT(guild_id) DO UPDATE SET
        channel_id = excluded.channel_id,
        minutes    = excluded.minutes,
        is_active  = 1,
        is_paused  = 0
    `).run(guildId, channelId, minutes);
  },

  get(guildId) {
    return db.prepare(`SELECT * FROM intervals WHERE guild_id = ?`).get(guildId);
  },

  stop(guildId) {
    db.prepare(`UPDATE intervals SET is_active = 0 WHERE guild_id = ?`).run(guildId);
  },

  pause(guildId) {
    db.prepare(`UPDATE intervals SET is_paused = 1 WHERE guild_id = ?`).run(guildId);
  },

  resume(guildId) {
    db.prepare(`UPDATE intervals SET is_paused = 0 WHERE guild_id = ?`).run(guildId);
  },

  updateLastSent(guildId, lastMessageId) {
    db.prepare(`UPDATE intervals SET last_sent = ? WHERE guild_id = ?`).run(
      String(lastMessageId),
      guildId
    );
  },

  all() {
    return db.prepare(`SELECT * FROM intervals WHERE is_active = 1`).all();
  }
};

// ─── Cooldowns ────────────────────────────────────────────────────────────────

const cooldowns = {
  DURATION_MS: 10 * 60 * 1000, // 10 minutes

  check(userId) {
    const row = db.prepare(`SELECT last_used FROM cooldowns WHERE user_id = ?`).get(userId);
    if (!row) return { onCooldown: false };

    const elapsed = Date.now() - new Date(row.last_used).getTime();
    if (elapsed < this.DURATION_MS) {
      const remaining = Math.ceil((this.DURATION_MS - elapsed) / 1000);
      return { onCooldown: true, remainingSeconds: remaining };
    }
    return { onCooldown: false };
  },

  set(userId) {
    db.prepare(`
      INSERT INTO cooldowns (user_id, last_used)
      VALUES (?, datetime('now'))
      ON CONFLICT(user_id) DO UPDATE SET last_used = datetime('now')
    `).run(userId);
  }
};

// ─── Settings ─────────────────────────────────────────────────────────────────

const settings = {
  get(key) {
    const row = db.prepare(`SELECT value FROM settings WHERE key = ?`).get(key);
    return row ? row.value : null;
  },

  set(key, value) {
    db.prepare(`
      INSERT INTO settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `).run(key, String(value));
  }
};

module.exports = { db, messages, triggers, intervals, cooldowns, settings };
