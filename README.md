# 🤖 Discord Bot

A feature-rich Discord bot built with **discord.js v14** and **SQLite** (via `better-sqlite3`).  
All interactions use **slash commands** — no prefix system.

---

## ✨ Features

| Feature | Commands |
|---|---|
| **Auto-Messages** | `/setinterval`, `/stopinterval`, `/pauseinterval` |
| **Message Pool** | `/addmessage`, `/removemessage`, `/listmessages` |
| **DM Triggers** | `/trigger`, `/settrigger`, `/removetrigger`, `/listtriggers` |

- 🔁 Scheduled random messages with no-repeat logic
- 📬 Predefined DM triggers with 10-minute user cooldown
- 🔐 Owner-only and admin-only permission guards
- 📋 DM trigger activity logged to a dedicated channel
- 💾 SQLite persistence — survives bot restarts
- 🛡️ Full error handling (DMs disabled, bad permissions, etc.)
- 🎨 Rich embed responses throughout

---

## 📁 Project Structure

```
discord-bot/
├── src/
│   ├── index.js                  # Entry point — client setup & event wiring
│   ├── deploy-commands.js        # One-time slash command registration
│   ├── commands/
│   │   ├── messages.js           # /addmessage, /removemessage, /listmessages
│   │   ├── triggers.js           # /trigger, /settrigger, /removetrigger, /listtriggers
│   │   ├── setinterval.js        # /setinterval
│   │   └── stopinterval.js       # /stopinterval, /pauseinterval
│   ├── events/
│   │   ├── ready.js              # Bot ready — restores intervals from DB
│   │   └── interactionCreate.js  # Routes slash commands with error handling
│   └── utils/
│       ├── database.js           # SQLite schema + all DB queries
│       ├── helpers.js            # Embed builders + permission helpers
│       └── scheduler.js          # Per-guild interval timer manager
├── data/
│   └── bot.db                    # SQLite database (auto-created on first run)
├── .env                          # Your secrets (never commit this)
├── .env.example                  # Template to copy from
├── .gitignore
└── package.json
```

---

## 🚀 Setup & Installation

### 1. Prerequisites

- **Node.js v18+** — [Download](https://nodejs.org)
- A Discord account + a created application at the [Discord Developer Portal](https://discord.com/developers/applications)

### 2. Create Your Discord Bot

1. Go to [discord.com/developers/applications](https://discord.com/developers/applications)
2. Click **New Application** → give it a name
3. Navigate to **Bot** → click **Add Bot**
4. Under **Token**, click **Reset Token** and copy it — you'll need this
5. Enable these **Privileged Gateway Intents**:
   - ✅ `SERVER MEMBERS INTENT`
   - ✅ `MESSAGE CONTENT INTENT`
6. Navigate to **OAuth2 → URL Generator**:
   - Scopes: `bot`, `applications.commands`
   - Bot Permissions: `Send Messages`, `Embed Links`, `Read Message History`
7. Copy the generated URL and invite the bot to your server

### 3. Clone & Install

```bash
git clone <your-repo-url> discord-bot
cd discord-bot
npm install
```

### 4. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and fill in all values:

```env
DISCORD_TOKEN=your_bot_token_here
CLIENT_ID=your_application_client_id
OWNER_ID=your_discord_user_id
GUILD_ID=your_server_id          # Optional: for instant dev registration
LOG_CHANNEL_ID=channel_id_for_logs
```

**How to find IDs:** Enable **Developer Mode** in Discord settings (`Advanced → Developer Mode`), then right-click any user/server/channel and click **Copy ID**.

### 5. Register Slash Commands

This only needs to run **once** (or after adding new commands):

```bash
npm run deploy
```

With `GUILD_ID` set → commands appear **instantly** in that server.  
Without `GUILD_ID` → commands are global and take **up to 1 hour** to propagate.

### 6. Start the Bot

```bash
npm start
```

For development with auto-restart on file changes:
```bash
npm run dev
```

---

## 📖 Command Reference

### 🔁 Auto-Messages

#### `/setinterval time:<minutes> channel:<#channel>`
Start sending random messages from the pool at a set interval.
- **Permission:** Server Administrator
- **Example:** `/setinterval time:30 channel:#general`

#### `/stopinterval`
Permanently stop the auto-message interval.
- **Permission:** Server Administrator

#### `/pauseinterval`
Toggle pause/resume on the interval without losing settings.
- **Permission:** Server Administrator

---

### 📝 Message Pool

#### `/addmessage message:<text>`
Add a message to the random pool.
- **Permission:** Bot Owner only

#### `/removemessage id:<number>`
Remove a message by its ID (see IDs with `/listmessages`).
- **Permission:** Bot Owner only

#### `/listmessages`
View all messages in the pool with their IDs.
- **Permission:** Anyone

---

### 📬 DM Triggers

#### `/trigger id:<number> [user:<@user>]`
Send a predefined DM to a user. Defaults to yourself if no user is specified.
- **Cooldown:** 10 minutes per user
- **Permission:** Anyone

#### `/settrigger id:<number> message:<text>`
Create or update a trigger mapping.
- **Permission:** Bot Owner only
- **Example:** `/settrigger id:1 message:Hello! Welcome to the server!`

#### `/removetrigger id:<number>`
Delete a trigger mapping.
- **Permission:** Bot Owner only

#### `/listtriggers`
View all configured trigger IDs and previews.
- **Permission:** Anyone

---

## 🗄️ Database (SQLite)

The bot uses **`better-sqlite3`** — a fast, synchronous SQLite wrapper. The database file is created automatically at `data/bot.db` on first run.

### Schema Overview

```sql
-- Auto-message content pool
messages    (id, content, added_at)

-- DM trigger mappings: id → message
triggers    (trigger_id, message, created_at)

-- Per-guild interval configuration
intervals   (guild_id, channel_id, minutes, is_active, is_paused, last_sent)

-- Per-user cooldown tracking for /trigger
cooldowns   (user_id, last_used)

-- Generic key-value settings store
settings    (key, value)
```

### Backup

To back up your data:
```bash
cp data/bot.db data/bot.db.backup
```

To inspect the database directly:
```bash
npx sqlite3 data/bot.db
sqlite> .tables
sqlite> SELECT * FROM messages;
```

---

## 🔐 Permission Levels

| Level | Who | What they can do |
|---|---|---|
| **Bot Owner** | User with `OWNER_ID` | Everything below + message pool + triggers config |
| **Admin** | Server Administrators | Interval management (`/setinterval`, `/stop`, `/pause`) |
| **Everyone** | All users | `/trigger`, `/listmessages`, `/listtriggers` |

---

## 📋 Logging

When a `/trigger` is used, a detailed log embed is sent to the `LOG_CHANNEL_ID` channel containing:
- Who triggered it
- Who the recipient was
- The trigger ID and message content
- Whether the DM succeeded or failed

---

## 🛠️ Troubleshooting

**Commands not appearing?**
- Run `npm run deploy` again
- For global commands, wait up to 1 hour
- Ensure the bot has `applications.commands` scope in its invite URL

**"Missing Access" errors?**
- Make sure the bot role is above any roles it needs to interact with
- Check that the bot has `Send Messages` + `Embed Links` in the target channel

**DM failures?**
- The target user has DMs from server members disabled
- The bot is blocked by the user
- The bot handles both cases gracefully and logs the failure

**Database errors?**
- Ensure the `data/` directory is writable
- Delete `data/bot.db` to reset (⚠️ erases all stored data)
