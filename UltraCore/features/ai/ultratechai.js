import { developerGuard } from '../../libraries/developerAccess.js';
import { getSettings, updateSetting } from '../../database/config.js';
import { sendInteractive } from '../../libraries/sendInteractive.js';


export default {
    name: 'techai',
    aliases: ['ultratechai', 'devai', 'ultratechagent'],
    description: 'Toggle TechAI personal developer assistant (dev only)',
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
                await updateSetting('techai', newState);
                await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
                return client.sendMessage(m.chat, {
                    text: fmt('TECHAI', newState
                        ? ['Status: ✅ ON', 'GitHub AI agent active. Just text me GitHub tasks.']
                        : ['Status: ❌ OFF', 'GitHub AI disabled.'])
                });
            }

            const isOn = settings.techai === true || settings.techai === 'true';

          await client.sendMessage(m.chat, { react: { text: '📋', key: m.reactKey } });
          await sendInteractive(client, m, `╭─❏ 「 TECHAI」
│ Status: ${isOn ? 'ON ✅' : 'OFF ❌'}\n│ \n│ Options:\n│ ${prefix}techai on\n│ ${prefix}techai off\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);

        } catch {
            client.sendMessage(m.chat, { text: fmt('ULTRATECHAGENT', 'something broke. try again.') });
        }
    })
};
