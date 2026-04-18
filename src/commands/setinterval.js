// src/commands/setinterval.js
const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { intervals, messages } = require('../utils/database');
const { startInterval } = require('../utils/scheduler');
const { successEmbed, errorEmbed, isAdmin } = require('../utils/helpers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setinterval')
    .setDescription('Set an interval for automatic random messages in a channel')
    .addIntegerOption(opt =>
      opt.setName('time')
        .setDescription('Interval in minutes (min: 1, max: 10080 / 1 week)')
        .setMinValue(1)
        .setMaxValue(10080)
        .setRequired(true)
    )
    .addChannelOption(opt =>
      opt.setName('channel')
        .setDescription('Channel to send messages in')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!isAdmin(interaction)) {
      return interaction.reply({
        embeds: [errorEmbed('No Permission', 'Only admins can set the message interval.')],
        ephemeral: true,
      });
    }

    const msgCount = messages.count();
    if (msgCount === 0) {
      return interaction.reply({
        embeds: [errorEmbed('No Messages', 'Add messages first with `/addmessage` before setting an interval.')],
        ephemeral: true,
      });
    }

    const minutes = interaction.options.getInteger('time');
    const channel = interaction.options.getChannel('channel');

    // Check bot can send in that channel
    const perms = channel.permissionsFor(interaction.guild.members.me);
    if (!perms?.has('SendMessages') || !perms?.has('EmbedLinks')) {
      return interaction.reply({
        embeds: [errorEmbed('Missing Permissions', `I need **Send Messages** and **Embed Links** permissions in ${channel}.`)],
        ephemeral: true,
      });
    }

    intervals.set(interaction.guildId, channel.id, minutes);
    await startInterval(interaction.client, interaction.guildId);

    const timeStr = minutes >= 60
      ? `${Math.floor(minutes / 60)}h ${minutes % 60}m`.replace(' 0m', '')
      : `${minutes}m`;

    return interaction.reply({
      embeds: [successEmbed(
        'Interval Set',
        `Auto-messages will be sent to ${channel} every **${timeStr}**.\n\nPool: **${msgCount}** message(s) available.\nUse \`/stopinterval\` or \`/pauseinterval\` to control it.`
      )],
    });
  },
};
