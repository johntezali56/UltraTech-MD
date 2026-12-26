import { getSettings, updateSetting } from '../../database/config.js';
import ownerGuard from '../../utilities/botUtil/ownerAccess.js';
import { MENU_STYLES } from '../../libraries/menuCommands.js';

export default {
  name: 'menustyle',
  aliases: ['menutheme', 'liststyle'],
  description: 'Change the command menu listing style',
  run: async (context) => ownerGuard(context, async () => {
    const { client, m, args, prefix = '.' } = context;
    const settings = await getSettings();
    const current = Number(settings.menuStyle || 1);
    const requested = String(args?.[0] || '').toLowerCase();
    if (!requested || requested === 'list') {
      const lines = MENU_STYLES.map(style => `│ ${style.id}. ${style.name}${style.id === current ? '  ← active' : ''}`).join('\n');
      return client.sendMessage(m.chat, { text: `╭─「 MENU STYLES 」\n${lines}\n╰────────────\nUse ${prefix}menustyle <1-11> to select a style.` }, { quoted: m });
    }
    const selected = MENU_STYLES.find(style => String(style.id) === requested || style.name.toLowerCase() === requested);
    if (!selected) return client.sendMessage(m.chat, { text: `Choose a style from 1 to 11. Use ${prefix}menustyle list.` }, { quoted: m });
    await updateSetting('menuStyle', selected.id);
    return client.sendMessage(m.chat, { text: `Menu style updated: ${selected.id}. ${selected.name}\nIt will be used by supported command category menus.` }, { quoted: m });
  })
};
