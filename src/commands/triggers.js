// src/commands/triggers.js
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { triggers, cooldowns } = require('../utils/database');
const { successEmbed, errorEmbed, warningEmbed, listEmbed, dmEmbed, triggerLogEmbed, isOwner, formatSeconds } = require('../utils/helpers');

// ─── /trigger ─────────────────────────────────────────────────────────────────

const trigger = {
  data: new SlashCommandBuilder()
    .setName('trigger')
    .setDescription('Send a predefined DM to a user via a trigger ID')
    .addIntegerOption(opt =>
      opt.setName('id')
        .setDescription('The trigger ID to use')
        .setMinValue(1)
        .setRequired(true)
    )
    .addUserOption(opt =>
      opt.setName('user')
        .setDescription('The user to send the DM to (defaults to you)')
        .setRequired(false)
    ),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    // Cooldown check
    const cd = cooldowns.check(interaction.user.id);
    if (cd.onCooldown) {
      return interaction.editReply({
        embeds: [warningEmbed(
          'Cooldown Active',
          `You can use \`/trigger\` again in **${formatSeconds(cd.remainingSeconds)}**.`
        )],
      });
    }

    const triggerId = interaction.options.getInteger('id');
    const targetUser = interaction.options.getUser('user') || interaction.user;

    const trig = triggers.get(triggerId);
    if (!trig) {
      return interaction.editReply({
        embeds: [errorEmbed('Unknown Trigger', `No trigger with ID **${triggerId}** exists.\nUse \`/listtriggers\` to see available ones.`)],
      });
    }

    // Set cooldown before sending
    cooldowns.set(interaction.user.id);

    // Try to send DM
    let dmSuccess = false;
    try {
      await targetUser.send({
        embeds: [dmEmbed(trig.message, interaction.guild?.name || 'Discord')],
      });
      dmSuccess = true;
    } catch (err) {
      // User has DMs disabled or blocked the bot
      dmSuccess = false;
    }

    // Log to log channel if configured
    const logChannelId = process.env.LOG_CHANNEL_ID;
    if (logChannelId) {
      try {
        const logChannel = await interaction.client.channels.fetch(logChannelId).catch(() => null);
        if (logChannel) {
          await logChannel.send({
            embeds: [triggerLogEmbed(triggerId, interaction.user, targetUser, trig.message, dmSuccess)],
          });
        }
      } catch (e) {
        console.error('[Trigger] Failed to send log:', e);
      }
    }

    if (dmSuccess) {
      return interaction.editReply({
        embeds: [successEmbed(
          'DM Sent',
          `Trigger **#${triggerId}** was sent to ${targetUser}.\n\nYou can use \`/trigger\` again in **10 minutes**.`
        )],
      });
    } else {
      return interaction.editReply({
        embeds: [errorEmbed(
          'DM Failed',
          `Could not send a DM to ${targetUser}. They may have DMs disabled or have blocked the bot.\n\nCooldown has still been applied.`
        )],
      });
    }
  },
};

// ─── /settrigger ──────────────────────────────────────────────────────────────

const setTrigger = {
  data: new SlashCommandBuilder()
    .setName('settrigger')
    .setDescription('[Owner only] Add or update a DM trigger')
    .addIntegerOption(opt =>
      opt.setName('id')
        .setDescription('Trigger number (e.g. 1, 2, 3)')
        .setMinValue(1)
        .setMaxValue(999)
        .setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName('message')
        .setDescription('The DM message for this trigger (max 2000 chars)')
        .setMaxLength(2000)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!isOwner(interaction)) {
      return interaction.reply({
        embeds: [errorEmbed('Owner Only', 'Only the bot owner can configure triggers.')],
        ephemeral: true,
      });
    }

    const id = interaction.options.getInteger('id');
    const message = interaction.options.getString('message');

    const existing = triggers.get(id);
    triggers.set(id, message);

    return interaction.reply({
      embeds: [successEmbed(
        existing ? 'Trigger Updated' : 'Trigger Created',
        `**Trigger #${id}** ${existing ? 'updated' : 'created'}.\n\n**Message:**\n> ${message}`
      )],
      ephemeral: true,
    });
  },
};

// ─── /removetrigger ───────────────────────────────────────────────────────────

const removeTrigger = {
  data: new SlashCommandBuilder()
    .setName('removetrigger')
    .setDescription('[Owner only] Remove a DM trigger')
    .addIntegerOption(opt =>
      opt.setName('id')
        .setDescription('The trigger ID to remove')
        .setMinValue(1)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!isOwner(interaction)) {
      return interaction.reply({
        embeds: [errorEmbed('Owner Only', 'Only the bot owner can manage triggers.')],
        ephemeral: true,
      });
    }

    const id = interaction.options.getInteger('id');
    const removed = triggers.remove(id);

    if (!removed) {
      return interaction.reply({
        embeds: [errorEmbed('Not Found', `No trigger with ID **${id}** exists.`)],
        ephemeral: true,
      });
    }

    return interaction.reply({
      embeds: [successEmbed('Trigger Removed', `Trigger **#${id}** has been deleted.`)],
      ephemeral: true,
    });
  },
};

// ─── /listtriggers ────────────────────────────────────────────────────────────

const listTriggers = {
  data: new SlashCommandBuilder()
    .setName('listtriggers')
    .setDescription('List all available DM triggers'),

  async execute(interaction) {
    const all = triggers.list();

    if (!all.length) {
      return interaction.reply({
        embeds: [listEmbed('DM Triggers', [], 'No triggers configured yet.')],
        ephemeral: true,
      });
    }

    const lines = all.map(t => {
      const preview = t.message.length > 70 ? t.message.slice(0, 70) + '…' : t.message;
      return `**#${t.trigger_id}** — ${preview}`;
    });

    return interaction.reply({
      embeds: [listEmbed(`DM Triggers (${all.length} total)`, lines)],
      ephemeral: true,
    });
  },
};

module.exports = { trigger, setTrigger, removeTrigger, listTriggers };
