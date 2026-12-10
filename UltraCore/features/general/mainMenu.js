import fs from 'fs';
import path from 'path';
import { ButtonV2 } from '@whiskeysockets/baileys';
import { getGreeting } from '../../libraries/language.js';
import { sendInteractive } from '../../libraries/sendInteractive.js';
import { config } from '../../configuration/settings.js';
import { DateTime } from 'luxon';
import { fileURLToPath } from 'url';
import { getMenuFont, transformMenuText, getMenuStyle, formatMenuTitle, MENU_CATEGORY_ORDER, MENU_CATEGORY_DETAILS } from '../../libraries/menuCommands.js';

const getBotVersion = () => {
  const moduleDir = path.dirname(fileURLToPath(import.meta.url));
  // Resolve the version from this bot installation first. process.cwd() can
  // point at a parent/launcher directory containing an older package.json.
  for (const candidate of [
    path.resolve(moduleDir, '../../..', 'package.json'),
    path.resolve(process.cwd(), 'package.json')
  ]) {
    try {
      const version = JSON.parse(fs.readFileSync(candidate, 'utf8')).version;
      if (version) return String(version);
    } catch {}
  }
  return 'unknown';
};
const BOT_VERSION = getBotVersion();

const getTimeGreeting = () => {
  try { return getGreeting(); } catch {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Good morning';
    if (hour >= 12 && hour < 17) return 'Good afternoon';
    if (hour >= 17 && hour < 21) return 'Good evening';
    return 'Good night';
  }
};

const getOnlineDuration = () => {
  const elapsedSeconds = globalThis.ultratechConnectedAt
    ? Math.max(0, Math.floor((Date.now() - globalThis.ultratechConnectedAt) / 1000))
    : Math.floor(process.uptime());
  const mins = Math.floor(elapsedSeconds / 60);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  return days ? `${days}d ${hours % 24}h ${mins % 60}m` : hours ? `${hours}h ${mins % 60}m` : `${mins}m`;
};

const getBotTime = () => DateTime.now().setZone(config.timezone || 'Africa/Nairobi').toLocaleString(DateTime.TIME_SIMPLE);

function loadMenuImage(pict) {
  const moduleDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(process.cwd(), 'UltraCore', 'ultramd.jpg'),
    path.resolve(moduleDir, '../../ultramd.jpg')
  ];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const image = fs.readFileSync(candidate);
        if (image.length) return image;
      }
    } catch (error) {
      console.warn(`[MENU] Optional image unavailable: ${candidate} (${error.message})`);
    }
  }
  return Buffer.isBuffer(pict) && pict.length ? pict : null;
}

export default {
  name: 'menu',
  aliases: ['commands', 'list', 'cmds', 'm', 'cmd', 'commandlist', 'allcmds'],
  description: 'Displays the ULTRATECH-MD command menu',
  run: async (context) => {
    const { client, m, mode, pict, totalCommands } = context;
    const prefix = context.prefix || '.';
    const font = await getMenuFont();
    const style = await getMenuStyle();
    const image = loadMenuImage(pict);
    await client.sendMessage(m.chat, { react: { text: '🤖', key: m.key } }).catch(() => {});

    const bodyText = m.body || '';
    const cleanText = bodyText.trimStart().slice(prefix.length).trimStart();
    const firstWord = cleanText.split(' ')[0].toLowerCase();
    if (cleanText !== '' && !['menu', 'commands', 'list', 'cmds', 'm', 'help', 'cmd', 'commandlist', 'allcmds'].includes(firstWord)) {
      return sendInteractive(client, m, `╭─❏ 「 MENU 」\n│ Type *${prefix}menu* to open the main menu.\n╰───────────────\n> ULTRATECH-MD`);
    }

    const greeting = getTimeGreeting();
    const userTag = m.sender.split('@')[0].split(':')[0];
    const categories = MENU_CATEGORY_ORDER.map(key => {
      const item = MENU_CATEGORY_DETAILS[key];
      return `│ ${item.emoji} ${style.bullet} *${transformMenuText(item.label, font.key)}*`;
    }).join('\n');

    const menuText =
      `*${await formatMenuTitle(transformMenuText('ULTRATECH-MD', font.key))}*\n` +
      `│ ${greeting}, @${userTag}\n` +
      `│ 👤 *User:* @${userTag}\n` +
      `│ 📳 *Mode:* ${mode || 'private'}\n` +
      `│ ⌨️ *Prefix:* ${prefix}\n` +
      `│ 📦 *Commands:* ${totalCommands}\n` +
      `│ ⏱️ *Uptime:* ${getOnlineDuration()}\n` +
      `│ 🕒 *Time:* ${getBotTime()}\n` +
      `${style.footer}\n\n` +
      `*${await formatMenuTitle(transformMenuText('MAIN CATEGORIES', font.key))}*\n` +
      `${categories}\n` +
      `${style.footer}\n\n` +
      `_UltraTech-MD · v${BOT_VERSION}_`;

    try {
      const button = new ButtonV2(client);
      button.setBody(menuText).setFooter(`> ULTRATECH-MD · v${BOT_VERSION}`);
      if (image) button.setThumbnail(image);
      button.addButton('👥 Community', `${prefix}groups`)
        .addButton('🛡️ Admin', `${prefix}owner`)
        .addButton('⚙️ Settings', `${prefix}configuration`);
      await button.send(m.chat, { userJid: client.user.id, mentions: [m.sender] });
    } catch {
      const content = image
        ? { image, caption: menuText, mentions: [m.sender] }
        : { text: menuText, mentions: [m.sender] };
      await client.sendMessage(m.chat, content, { quoted: m });
    }
  }
};
