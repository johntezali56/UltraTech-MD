import { getSettings, updateSetting } from '../../database/config.js';
import ownerGuard from '../../utilities/botUtil/ownerAccess.js';

const THEMES = ['emerald', 'ocean', 'violet', 'crimson', 'amber'];

export default {
  name: 'menutheme',
  aliases: [],
  description: 'Change the menu colour theme independently from its layout style',
  run: async (context) => ownerGuard(context, async () => {
    const { client, m, args, prefix = '.' } = context;
    const settings = await getSettings();
    const current = String(settings.menuTheme || 'emerald').toLowerCase();
    const requested = String(args?.[0] || '').toLowerCase();
    if (!requested || requested === 'list') {
      const lines = THEMES.map((theme, index) => `${index + 1}. ${theme}${theme === current ? '  ← active' : ''}`).join('\n');
      return client.sendMessage(m.chat, { text: `╭─❏ 「 MENU THEMES 」\n${lines}\n╰────────────\nUse ${prefix}menutheme <name> to choose a theme.` }, { quoted: m });
    }
    if (!THEMES.includes(requested)) {
      return client.sendMessage(m.chat, { text: `Choose: ${THEMES.join(', ')}.\nUse ${prefix}menutheme list.` }, { quoted: m });
    }
    await updateSetting('menuTheme', requested);
    return client.sendMessage(m.chat, { text: `Menu theme changed to ${requested}. Layout remains controlled by .menustyle.` }, { quoted: m });
  })
};
