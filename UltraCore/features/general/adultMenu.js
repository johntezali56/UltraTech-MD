import { DateTime } from 'luxon';
import { getSettings } from '../../database/config.js';
import { getCommandCategories, formatCommandList, formatMenuHeader, formatMenuFooter } from '../../libraries/menuCommands.js';

export default {
  name: 'nsfwmenu',
  aliases: [],
  description: 'Displays only the +18 menu',
  run: async (context) => {
    const { client, m, pict } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });
    const botname = '𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃';

    const settings = await getSettings();
    const effectivePrefix = settings.prefix || '';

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

    let menuText = await formatMenuHeader('+18 MENU', effectivePrefix);

    const { categories } = await getCommandCategories();
    const registeredCommands = categories.find(category => category.key === 'Adult')?.commands || [];
    const commandFiles = [...new Set([...registeredCommands, ...["ass","boobs","hentai","xvideos","googleimg","bingimg","pinsearch","pornpics","imagefap","erome","sexcom","redgifs","pornhub","redtube","youporn","xhamster"]])].sort((a, b) => a.localeCompare(b));
    menuText += (await formatCommandList(commandFiles)) + '\n';

    menuText += await formatMenuFooter();
    menuText += `> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;

    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });
    await client.sendMessage(m.chat, {
      text: menuText,
      contextInfo: {
        externalAdReply: {
          showAdAttribution: false,
          title: `UltraTech-MD WA bot`,
          body: `𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`,
          thumbnail: pict,
          sourceUrl: `https://github.com/johntezali56/UltraTech-MD`,
          mediaType: 1,
          renderLargerThumbnail: true
        }
      }
    });
  }
};
