import { getSettings, updateSetting } from '../../database/config.js';
import ownerGuard from '../../utilities/botUtil/ownerAccess.js';
import { sendInteractive } from '../../libraries/sendInteractive.js';

export default async (context) => {
    await ownerGuard(context, async () => {
        const { client, m, args, prefix } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

        const fmt = (title, msg) =>
            `╭─❏ 「 ${title}」\n│ ${msg}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;

        try {
            const settings = await getSettings();
            const value = args.join(' ').toLowerCase();
            const on = new Set(['on','enable','enabled','activate','activated','true','1','yes','start']);
            const off = new Set(['off','disable','disabled','deactivate','deactivated','false','0','no','stop']);

            if (on.has(value) || off.has(value)) {
                const action = on.has(value);
                if (Boolean(settings.antidm) === action) {
                    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
                    return sendInteractive(client, m, fmt('ANTI-DM', `Anti-DM is already ${value.toUpperCase()}.\n│\n│ Usage: ${prefix}antidm on | ${prefix}antidm off`));
                }
                await updateSetting('antidm', action);
                await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
                return sendInteractive(client, m, fmt('ANTI-DM', `Anti-DM ${action ? 'ENABLED' : 'DISABLED'}. ${action ? 'Non-owner/non-sudo private senders will be blocked.' : 'Private messages are allowed.'}\n│\n│ Usage: ${prefix}antidm on | ${prefix}antidm off`));
            }

            return sendInteractive(client, m, fmt('ANTI-DM', `Status: ${settings.antidm ? 'ON ✅' : 'OFF ❌'}\n│\n│ Enable: ${prefix}antidm on\n│ Disable: ${prefix}antidm off`));
        } catch (error) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            return sendInteractive(client, m, fmt('ANTI-DM', `Error: ${error.message || 'Please try again.'}`));
        }
    });
};
