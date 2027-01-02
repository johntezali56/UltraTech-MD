import ownerGuard from '../../utilities/botUtil/ownerAccess.js';
import { getBannedUsers } from '../../database/config.js';
import { sendInteractive } from '../../libraries/sendInteractive.js';

export default async (context) => {
    await ownerGuard(context, async () => {
        const { m } = context;

        const bannedUsers = await getBannedUsers();

        if (!bannedUsers || bannedUsers.length === 0) {
            await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            return await sendInteractive(client, m, 
                `` +
                `╭─❏ 「 BAN LIST」
` +
                `│ \n` +
                `│ There are no banned users at the moment.\n` +
                `╰───────────────\n` +
                `> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`
            );
        }

        const list = bannedUsers.map((num, index) => `│ ${index + 1}. ${num}`).join('\n');
        await sendInteractive(client, m, 
            `` +
            `╭─❏ 「 BAN LIST」
` +
            `│ \n` +
            `${list}\n` +
            `╰───────────────\n` +
            `> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`
        );
        await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
    });
};
