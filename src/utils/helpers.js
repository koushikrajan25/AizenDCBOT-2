// src/utils/helpers.js
// Shared helper functions used across commands

const { EmbedBuilder, Colors } = require('discord.js');

// ─── Permission Checks ────────────────────────────────────────────────────────

/**
 * Returns true if the interaction user is the bot owner
 */
function isOwner(interaction) {
  return interaction.user.id === process.env.OWNER_ID;
}

/**
 * Returns true if the member has Administrator permission
 */
function isAdmin(interaction) {
  return (
    isOwner(interaction) ||
    interaction.member?.permissions?.has('Administrator')
  );
}

// ─── Embed Builders ───────────────────────────────────────────────────────────

function successEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(Colors.Green)
    .setTitle(`✅  ${title}`)
    .setDescription(description)
    .setTimestamp();
}

function errorEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(Colors.Red)
    .setTitle(`❌  ${title}`)
    .setDescription(description)
    .setTimestamp();
}

function infoEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(Colors.Blurple)
    .setTitle(`ℹ️  ${title}`)
    .setDescription(description)
    .setTimestamp();
}

function warningEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(Colors.Yellow)
    .setTitle(`⚠️  ${title}`)
    .setDescription(description)
    .setTimestamp();
}

function listEmbed(title, items, emptyText = 'No items found.') {
  const description = items.length
    ? items.join('\n')
    : `_${emptyText}_`;

  return new EmbedBuilder()
    .setColor(Colors.Blurple)
    .setTitle(`📋  ${title}`)
    .setDescription(description)
    .setFooter({ text: `${items.length} item(s)` })
    .setTimestamp();
}

// ─── Auto-Message Embed ───────────────────────────────────────────────────────

function autoMessageEmbed(content) {
  return new EmbedBuilder()
    .setColor(Colors.Aqua)
    .setDescription(content)
    .setFooter({ text: '📢 Scheduled message' })
    .setTimestamp();
}

// ─── DM Embed ─────────────────────────────────────────────────────────────────

function dmEmbed(message, fromGuild) {
  return new EmbedBuilder()
    .setColor(Colors.Purple)
    .setTitle('📬  You have a message!')
    .setDescription(message)
    .setFooter({ text: `Sent from ${fromGuild}` })
    .setTimestamp();
}

// ─── Log Embed ────────────────────────────────────────────────────────────────

function triggerLogEmbed(triggerId, sender, targetUser, message, success) {
  return new EmbedBuilder()
    .setColor(success ? Colors.Green : Colors.Orange)
    .setTitle(`📨  DM Trigger #${triggerId} ${success ? 'Sent' : 'Failed'}`)
    .addFields(
      { name: 'Triggered by', value: `${sender.tag} (${sender.id})`, inline: true },
      { name: 'Recipient',    value: `${targetUser.tag} (${targetUser.id})`, inline: true },
      { name: 'Message',      value: message.length > 200 ? message.slice(0, 200) + '…' : message }
    )
    .setTimestamp();
}

// ─── Misc ─────────────────────────────────────────────────────────────────────

function formatSeconds(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

module.exports = {
  isOwner,
  isAdmin,
  successEmbed,
  errorEmbed,
  infoEmbed,
  warningEmbed,
  listEmbed,
  autoMessageEmbed,
  dmEmbed,
  triggerLogEmbed,
  formatSeconds,
};
