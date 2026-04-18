// src/commands/messages.js
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { messages } = require('../utils/database');
const { successEmbed, errorEmbed, warningEmbed, listEmbed, isOwner } = require('../utils/helpers');

// ─── /addmessage ──────────────────────────────────────────────────────────────

const addMessage = {
  data: new SlashCommandBuilder()
    .setName('addmessage')
    .setDescription('[Owner only] Add a message to the auto-message pool')
    .addStringOption(opt =>
      opt.setName('message')
        .setDescription('The message content to add (max 2000 chars)')
        .setMaxLength(2000)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!isOwner(interaction)) {
      return interaction.reply({
        embeds: [errorEmbed('Owner Only', 'Only the bot owner can manage the message pool.')],
        ephemeral: true,
      });
    }

    const content = interaction.options.getString('message');
    const result = messages.add(content);

    if (!result.success) {
      return interaction.reply({
        embeds: [warningEmbed('Duplicate', 'That exact message already exists in the pool.')],
        ephemeral: true,
      });
    }

    const total = messages.count();
    return interaction.reply({
      embeds: [successEmbed('Message Added', `Message added to the pool.\n\n> ${content}\n\nTotal messages: **${total}**`)],
      ephemeral: true,
    });
  },
};

// ─── /removemessage ───────────────────────────────────────────────────────────

const removeMessage = {
  data: new SlashCommandBuilder()
    .setName('removemessage')
    .setDescription('[Owner only] Remove a message from the auto-message pool')
    .addIntegerOption(opt =>
      opt.setName('id')
        .setDescription('The ID of the message to remove (use /listmessages to see IDs)')
        .setMinValue(1)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!isOwner(interaction)) {
      return interaction.reply({
        embeds: [errorEmbed('Owner Only', 'Only the bot owner can manage the message pool.')],
        ephemeral: true,
      });
    }

    const id = interaction.options.getInteger('id');
    const removed = messages.remove(id);

    if (!removed) {
      return interaction.reply({
        embeds: [errorEmbed('Not Found', `No message with ID **${id}** exists.`)],
        ephemeral: true,
      });
    }

    return interaction.reply({
      embeds: [successEmbed('Message Removed', `Message #${id} has been removed from the pool.`)],
      ephemeral: true,
    });
  },
};

// ─── /listmessages ────────────────────────────────────────────────────────────

const listMessages = {
  data: new SlashCommandBuilder()
    .setName('listmessages')
    .setDescription('List all messages in the auto-message pool'),

  async execute(interaction) {
    const all = messages.list();

    if (!all.length) {
      return interaction.reply({
        embeds: [listEmbed('Auto-Message Pool', [], 'No messages yet. Use /addmessage to add some.')],
        ephemeral: true,
      });
    }

    // Paginate if too long
    const lines = all.map(m => {
      const preview = m.content.length > 80 ? m.content.slice(0, 80) + '…' : m.content;
      return `\`#${m.id}\` ${preview}`;
    });

    // Discord embed description limit is 4096 chars
    const chunks = [];
    let current = [];
    let len = 0;
    for (const line of lines) {
      if (len + line.length > 3800) {
        chunks.push(current);
        current = [line];
        len = line.length;
      } else {
        current.push(line);
        len += line.length;
      }
    }
    if (current.length) chunks.push(current);

    const embed = listEmbed(
      `Auto-Message Pool (${all.length} total)`,
      chunks[0]
    );

    if (chunks.length > 1) {
      embed.setFooter({ text: `Showing ${chunks[0].length} of ${all.length} messages` });
    }

    return interaction.reply({ embeds: [embed], ephemeral: true });
  },
};

module.exports = { addMessage, removeMessage, listMessages };
