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

            const _ON  = new Set(['on','enable','enabled','activate','activated','true','1','yes','start']);
            const _OFF = new Set(['off','disable','disabled','deactivate','deactivated','false','0','no','stop']);

            if (_ON.has(value) || _OFF.has(value)) {
                const action = _ON.has(value);
                if (settings.antidm === action) {
                    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
                    return await sendInteractive(client, m, fmt('ANTI-DM', `Anti-DM is already ${value.toUpperCase()}.\n│ \n│ 📌 Usage: ${prefix}antidm on | ${prefix}antidm off`));
                }

                await updateSetting('antidm', action);
                await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
                return await sendInteractive(client, m, fmt('ANTI-DM', `Anti-DM ${value.toUpperCase()}! ${action ? 'Anyone who DMs me who is not the owner/sudo gets blocked automatically. 😈' : 'People can DM me freely now.'}\n│ \n│ 📌 Usage: ${prefix}antidm on | ${prefix}antidm off`));
            }

            await client.sendMessage(m.chat, { react: { text: '📋', key: m.reactKey } });
            await sendInteractive(client, m, `╭─❏ 「 ANTI-DM」\n│ Status: ${settings.antidm ? 'ON ✅' : 'OFF ❌'}\n│ \n│ To turn ON:  ${prefix}antidm on\n│ To turn OFF: ${prefix}antidm off\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);

        } catch (error) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            await sendInteractive(client, m, fmt('ANTI-DM', `Something broke: ${error.message || 'Try again later.'}`));
        }
    });
};
