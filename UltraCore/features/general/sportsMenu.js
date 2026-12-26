import { sendSubMenu } from '../../libraries/menuImage.js';
import { getSettings } from '../../database/config.js';
import { getCommandCategories, formatCommandList, formatMenuHeader, formatMenuFooter } from '../../libraries/menuCommands.js';

export default {
  name: 'sportsmenu',
  aliases: [],
  description: 'Displays only the Sports menu',
  run: async (context) => {
    const { client, m } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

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

    let menuText = await formatMenuHeader('SPORTS MENU', effectivePrefix);

    const { categories } = await getCommandCategories();
    const commandFiles = categories.find(category => category.key === 'Sports')?.commands || [];
    menuText += (await formatCommandList(commandFiles)) + '\n';

    menuText += `│ \n│ Leagues: epl, laliga, seriea,\n│ bundesliga, ligue1, ucl, kpl, nba\n│ Example: .livescore kpl\n${await formatMenuFooter()}\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;

    await sendSubMenu(client, m, menuText, 'Sports', context.prefix || '.');
    await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
  }
};
