import { sendInteractive } from '../../libraries/sendInteractive.js';

export default {
    name: 'clearchat',
    aliases: ['clear', 'wipe'],
    description: 'Clear the current chat from the linked bot account',
    run: async (context) => {
        const { client, m, itsMe } = context;
        if (!(itsMe || m?.key?.fromMe || m?.fromMe)) {
            await m?.reply?.(`╭─❏ 「 ACCESS DENIED 」\n│ This command can only be used by the linked bot account.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
            return;
        }

        await client.sendMessage(m.chat, { react: { text: '🧹', key: m.reactKey } }).catch(() => {});
        try {
            const lastMessages = m?.key ? [{
                key: m.key,
                messageTimestamp: m.messageTimestamp || Math.floor(Date.now() / 1000)
            }] : undefined;
            await client.chatModify({ clear: true, lastMessages }, m.chat);
            await sendInteractive(client, m, `╭─❏ 「 CHAT CLEARED 」\n│ This chat was cleared from the linked bot account.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        } catch (error) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            await sendInteractive(client, m, `╭─❏ 「 CLEAR FAILED 」\n│ ${String(error?.message || error).slice(0, 180)}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        }
    }
};
