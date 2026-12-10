import { getSettings, updateSetting } from '../../database/config.js';
import ownerGuard from '../../utilities/botUtil/ownerAccess.js';

const THEMES = [
  ['boldserif', 'Bold Serif', '𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃'],
  ['italicserif', 'Italic Serif', '𝑈𝑙𝑡𝑟𝑎𝑇𝑒𝑐ℎ-𝑀𝐷'],
  ['bolditalic', 'Bold Italic', '𝙐𝙡𝙩𝙧𝙖𝙏𝙚𝙘𝙝-𝙈𝘿'],
  ['gothicbold', 'Gothic Bold', '𝖀𝖑𝖙𝖗𝖆𝕿𝖊𝖈𝖍-𝕸𝕯'],
  ['negativecircle', 'Negative Circle', '🅤🅛🅣🅡🅐🅣🅔🅒🅗-🅜🅓'],
  ['fullwidth', 'Fullwidth', 'ＵｌｔｒａＴｅｃｈ－ＭＤ'],
  ['subscript', 'Subscript', 'ᵤₗₜᵣₐₜₑ꜀ₕ-ₘD'],
  ['gothicframe', 'Gothic Frame', '《𝔘𝔩𝔱𝔯𝔞𝔗𝔢𝔠𝔥》'],
  ['starframe', 'Star Frame', '✦ UltraTech-MD ✦'],
  ['minimal', 'Minimal', 'ultratech.md']
];
const DEFAULT_THEME = 'boldserif';

export default {
  name: 'menutheme',
  aliases: [],
  description: 'Choose the font used for menu headings, categories and command names',
  run: async (context) => ownerGuard(context, async () => {
    const { client, m, args, prefix = '.' } = context;
    const settings = await getSettings();
    const stored = String(settings.menuTheme || DEFAULT_THEME).toLowerCase();
    const current = THEMES.some(([id]) => id === stored) ? stored : DEFAULT_THEME;
    const rawRequested = String(args?.[0] || '').trim().toLowerCase();
    // Numeric selection follows the numbered list shown by `.menutheme list`.
    const numericIndex = /^\\d+$/.test(rawRequested) ? Number(rawRequested) - 1 : -1;
    const requested = numericIndex >= 0 && numericIndex < THEMES.length ? THEMES[numericIndex][0] : rawRequested;
    if (!requested || requested === 'list') {
      const lines = THEMES.map(([id, name, sample], index) => `${index + 1}. *${name}* — ${sample}${id === current ? '  ← active' : ''}`).join('\n');
      return client.sendMessage(m.chat, { text: `╭─❏ 「 MENU FONTS 」\n${lines}\n╰────────────\nUse ${prefix}menutheme <name> to choose.\nUse ${prefix}menutheme reset for the default font.` }, { quoted: m });
    }
    if (requested === 'reset' || requested === 'default') {
      await updateSetting('menuTheme', DEFAULT_THEME);
      return client.sendMessage(m.chat, { text: 'Menu font reset to Bold Serif. Your .menustyle layout is unchanged.' }, { quoted: m });
    }
    const selected = THEMES.find(([id, name]) => id === requested || name.toLowerCase() === requested);
    if (!selected) return client.sendMessage(m.chat, { text: `Unknown font. Use ${prefix}menutheme list.` }, { quoted: m });
    await updateSetting('menuTheme', selected[0]);
    return client.sendMessage(m.chat, { text: `Menu font changed to ${selected[1]}. Your .menustyle layout is unchanged.` }, { quoted: m });
  })
};