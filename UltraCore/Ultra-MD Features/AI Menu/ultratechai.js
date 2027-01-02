import { developerGuard } from '../../libraries/developerAccess.js';
import { getSettings, updateSetting } from '../../database/config.js';
import { sendInteractive } from '../../libraries/sendInteractive.js';


export default {
    name: 'ultratechai',
    aliases: ['devai', 'ultratechagent'],
    description: 'Toggle UltraTechAgent GitHub AI (dev only)',
    run: async (context) => developerGuard(context, async () => {
        const { client, m, args, prefix } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

        const fmt = (title, lines) => {
            const body = (Array.isArray(lines) ? lines : [lines]).map(l => `│ ${l}`).join('\n');
            return `╭─❏ 「 ${title}」\n│\n${body}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;
        };

        try {
            const settings = await getSettings();
            const value = (args[0] || '').toLowerCase();

            if (value === 'on' || value === 'off') {
                const newState = value === 'on';
                await updateSetting('ultratechagent', newState);
                await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
                return client.sendMessage(m.chat, {
                    text: fmt('ULTRATECHAGENT', newState
                        ? ['Status: ✅ ON', 'GitHub AI agent active. Just text me GitHub tasks.']
                        : ['Status: ❌ OFF', 'GitHub AI disabled.'])
                });
            }

            const isOn = settings.ultratechagent === true || settings.ultratechagent === 'true';

          await client.sendMessage(m.chat, { react: { text: '📋', key: m.reactKey } });
          await sendInteractive(client, m, `╭─❏ 「 ULTRATECHAI」
│ Status: ${isOn ? 'ON ✅' : 'OFF ❌'}\n│ \n│ Options:\n│ ${prefix}ultratechai on\n│ ${prefix}ultratechai off\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);

        } catch {
            client.sendMessage(m.chat, { text: fmt('ULTRATECHAGENT', 'something broke. try again.') });
        }
    })
};
