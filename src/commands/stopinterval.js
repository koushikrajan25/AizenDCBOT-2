// src/commands/stopinterval.js
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { intervals } = require('../utils/database');
const { stopInterval, pauseInterval, resumeInterval } = require('../utils/scheduler');
const { successEmbed, errorEmbed, warningEmbed, isAdmin } = require('../utils/helpers');

const stop = {
  data: new SlashCommandBuilder()
    .setName('stopinterval')
    .setDescription('Stop the automatic message interval for this server')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!isAdmin(interaction)) {
      return interaction.reply({
        embeds: [errorEmbed('No Permission', 'Only admins can stop the interval.')],
        ephemeral: true,
      });
    }

    const cfg = intervals.get(interaction.guildId);
    if (!cfg || !cfg.is_active) {
      return interaction.reply({
        embeds: [warningEmbed('Not Running', 'There is no active interval to stop.')],
        ephemeral: true,
      });
    }

    stopInterval(interaction.guildId);

    return interaction.reply({
      embeds: [successEmbed('Interval Stopped', 'Auto-messages have been stopped.\nUse `/setinterval` to start a new one.')],
    });
  },
};

const pause = {
  data: new SlashCommandBuilder()
    .setName('pauseinterval')
    .setDescription('Pause or resume the automatic message interval')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!isAdmin(interaction)) {
      return interaction.reply({
        embeds: [errorEmbed('No Permission', 'Only admins can pause/resume the interval.')],
        ephemeral: true,
      });
    }

    const cfg = intervals.get(interaction.guildId);
    if (!cfg || !cfg.is_active) {
      return interaction.reply({
        embeds: [warningEmbed('Not Running', 'There is no active interval. Use `/setinterval` first.')],
        ephemeral: true,
      });
    }

    if (cfg.is_paused) {
      await resumeInterval(interaction.client, interaction.guildId);
      return interaction.reply({
        embeds: [successEmbed('Interval Resumed', `Auto-messages will resume every **${cfg.minutes} minute(s)**.`)],
      });
    } else {
      pauseInterval(interaction.guildId);
      return interaction.reply({
        embeds: [warningEmbed('Interval Paused', 'Auto-messages are paused. Use `/pauseinterval` again to resume.')],
      });
    }
  },
};

module.exports = { stop, pause };
