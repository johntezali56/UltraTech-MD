import { getSettings, updateSetting } from '../../database/config.js';
import ownerGuard from '../../utilities/botUtil/ownerAccess.js';
import { sendInteractive } from '../../libraries/sendInteractive.js';

export default async (context) => {
  await ownerGuard(context, async () => {
    const { client, m, args } = context;
    const newPrefix = args[0];

    const settings = await getSettings();

    if (newPrefix === 'null') {
      if (!settings.prefix) {
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });
        await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
        return await sendInteractive(client, m, 
          `╭─❏ 「 PREFIX 」
│ Already prefixless, you clueless twit! 😈
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`
        );
      }
      await updateSetting('prefix', '');
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
      await sendInteractive(client, m, 
        `╭─❏ 「 PREFIX 」
│ Prefix obliterated! 🔥
│ I’m prefixless now, bow down! 😈
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`
      );
    } else if (newPrefix) {
      if (settings.prefix === newPrefix) {
        await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
        return await sendInteractive(client, m, 
          `╭─❏ 「 PREFIX 」
│ Prefix is already ${newPrefix}.
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`
        );
      }
      await updateSetting('prefix', newPrefix);
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
      await sendInteractive(client, m, 
        `╭─❏ 「 PREFIX 」
│ New prefix set to ${newPrefix}! 🔥
│ Obey the new order, king! 😈
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`
      );
    } else {
      await sendInteractive(client, m, 
        `╭─❏ 「 PREFIX 」
│ Current Prefix: ${settings.prefix || 'No prefix, peasant! 🥶'}
│ Use "${settings.prefix || '.'}prefix null" to go prefixless or "${settings.prefix || '.'}prefix <symbol>" to set one, noob!
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`
      );
    }
  });
};
