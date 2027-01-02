import { DateTime } from 'luxon';
import { getSettings } from '../../libraries/fastSettings.js';
import { getDeviceMode } from '../../libraries/deviceMode.js';
import { ButtonV2 } from '@whiskeysockets/baileys';
import { getCommandCategories, formatCommandList, formatMenuLabel } from '../../libraries/menuCommands.js';

export default {
  name: 'fullmenu',
  aliases: ['allmenu', 'commandslist', 'allcommands', 'fullcmds', 'fcmds', 'fm'],
  description: 'Displays the full bot command menu by category',
  run: async (context) => {
    const { client, m, totalCommands, mode, pict } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });
    const botname = '𝐓𝐨𝐱𝐢𝐜-𝐌𝐃';

    const settings = await getSettings();
    const effectivePrefix = settings.prefix || '';

    const { categories: liveCategories } = await getCommandCategories();
    const categories = liveCategories;

    const getGreeting = () => {
      const currentHour = DateTime.now().setZone(process.env.BOT_TIMEZONE || process.env.TZ || 'Africa/Nairobi').hour;
      if (currentHour >= 5 && currentHour < 12) return 'Good Morning';
      if (currentHour >= 12 && currentHour < 18) return 'Good Afternoon';
      if (currentHour >= 18 && currentHour < 22) return 'Good Evening';
      return 'Good Night';
    };

    const getCurrentTimeInNairobi = () => {
      return DateTime.now().setZone(process.env.BOT_TIMEZONE || process.env.TZ || 'Africa/Nairobi').toLocaleString(DateTime.TIME_SIMPLE);
    };

    const toFancyFont = (text, isUpperCase = false) => {
      const fonts = {
        'A': '𝘼', 'B': '𝘽', 'C': '𝘾', 'D': '𝙿', 'E': '𝙀', 'F': '𝙁', 'G': '𝙂', 'H': '𝙃', 'I': '𝙄', 'J': '𝙅', 'K': '𝙆', 'L': '𝙇', 'M': '𝙈',
        'N': '𝙉', 'O': '𝙊', 'P': '𝙋', 'Q': '𝙌', 'R': '𝙍', 'S': '𝙎', 'T': '𝙏', 'U': '𝙐', 'V': '𝙑', 'W': '𝙒', 'X': '𝙓', 'Y': '𝙔', 'Z': '𝙕',
        'a': '𝙖', 'b': '𝙗', 'c': '𝙘', 'd': '𝙙', 'e': '𝙚', 'f': '𝙛', 'g': '𝙜', 'h': '𝙝', 'i': '𝙞', 'j': '𝙟', 'k': '𝙠', 'l': '𝙡', 'm': '𝙢',
        'n': '𝙣', 'o': '𝙤', 'p': '𝙥', 'q': '𝙦', 'r': '𝙧', 's': '𝙨', 't': '𝙩', 'u': '𝙪', 'v': '𝙫', 'w': '𝙬', 'x': '𝙭', 'y': '𝙮', 'z': '𝙯'
      };
      return (isUpperCase ? text.toUpperCase() : text.toLowerCase())
        .split('')
        .map(char => fonts[char] || char)
        .join('');
    };

    let menuText = `╭─❏ 「 ${await formatMenuLabel('FULL MENU')}」\n│ Greetings, @${m.sender.split('@')[0].split(':')[0]}\n│ \n│ Bot: ${botname}\n│ Total Commands: ${totalCommands}\n│ Time: ${getCurrentTimeInNairobi()}\n│ Prefix: ${effectivePrefix || 'None'}\n│ Mode: ${mode}\n│ Library: Baileys\n╰───────────────\n\n`;

    for (const category of categories) {
      if (!category.commands.length) continue;
      menuText += `╭─❏ 「 ${await formatMenuLabel(category.name)}」\n`;
      menuText += (await formatCommandList(category.commands)) + '\n';
      menuText += `╰───────────────\n\n`;
    }

    menuText += `> ${await formatMenuLabel('UltraTech-MD')}`;

    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });
    await client.sendMessage(m.chat, {
      text: menuText,
      contextInfo: { mentionedJid: [m.sender] }
    });

    const device = await getDeviceMode();

    if (device === 'ios') {
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
      return;
    }

    try {
      const btnV2 = new ButtonV2(client);
      btnV2.setBody(`╭─❏ 「 ${await formatMenuLabel('QUICK NAV')}」\n│ Tap a category to jump to it\n╰───────────────`)
          .setFooter('> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃')
          .addButton('📜 General', `${effectivePrefix}general`)
          .addButton('🛠️ Configuration', `${effectivePrefix}configuration`)
          .addButton('👥 Groups', `${effectivePrefix}groups`);
      await btnV2.send(m.chat, { userJid: client.user?.id || '', mentions: [m.sender] });
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
    } catch {
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
    }
  }
};
