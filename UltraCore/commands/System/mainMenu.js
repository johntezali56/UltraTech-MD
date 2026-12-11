// Keep the menu command registered even if the optional rich menu renderer
// cannot be imported after an update (for example, a Baileys ButtonV2 mismatch).
const legacyCategory = 'General Menu';

export default {
  name: 'menu',
  aliases: ['commands', 'list', 'cmds', 'm', 'cmd', 'commandlist', 'allcmds'],
  description: 'Displays the ULTRATECH-MD command menu',
  __legacyCategory: legacyCategory,
  run: async (context) => {
    const { client, m, prefix = '?' } = context;

    try {
      const sourceModule = await import('../../features/general/mainMenu.js');
      const sourcePlugin = sourceModule.default ?? sourceModule;
      if (Array.isArray(sourcePlugin)) {
        const menu = sourcePlugin.find(item => item?.name === 'menu' && typeof item.run === 'function');
        if (!menu) throw new Error('Main menu plugin export was not found.');
        return await menu.run(context);
      }
      if (typeof sourcePlugin?.run !== 'function') {
        throw new Error('Main menu plugin does not expose a run handler.');
      }
      return await sourcePlugin.run(context);
    } catch (error) {
      console.error('[MENU] Rich menu renderer failed; sending safe fallback:', error?.stack || error);

      let categoryLines = [];
      let total = Number(context.totalCommands || 0);
      try {
        const { getCommandCategories } = await import('../../libraries/menuCommands.js');
        const result = await getCommandCategories();
        total = result.total || total;
        categoryLines = (result.categories || []).map(item =>
          '│ ' + (item.emoji || '•') + ' *' + (item.name || item.label || item.key || 'Other') + '*'
        );
      } catch (fallbackError) {
        console.error('[MENU] Category fallback failed:', fallbackError?.message || fallbackError);
      }

      const body = [
        '*ULTRATECH-MD MENU*',
        '│ Prefix: ' + prefix,
        '│ Commands: ' + total,
        '',
        '*MAIN CATEGORIES*',
        ...(categoryLines.length ? categoryLines : ['│ Menu categories are temporarily unavailable.']),
        '',
        '> ULTRATECH-MD'
      ].join('\n');

      return client.sendMessage(m.chat, { text: body, mentions: m.sender ? [m.sender] : [] }, { quoted: m });
    }
  }
};
