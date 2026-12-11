import { sendInteractive } from '../../libraries/sendInteractive.js';
import { nyxWormgpt } from '../../libraries/nyxApi.js';

export default {
    name: 'wormgpt',
    aliases: ['darkgpt', 'darkai', 'evilai', 'worm'],
    description: 'Chat with Nyx WormGPT',
    run: async (context) => {
        const { client, m, text, prefix } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

        if (!String(text || '').trim()) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            return sendInteractive(client, m, `╭─❏ 「 WᴏʀᴍGPT 」
│ Example: ${prefix || '.'}wormgpt Explain how APIs work.
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        }

        try {
            const reply = await nyxWormgpt(text);
            await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
            return sendInteractive(client, m, `╭─❏ 「 WᴏʀᴍGPT 」
${reply}
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        } catch (error) {
            console.error('WormGPT error:', error?.message || error);
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            return sendInteractive(client, m, `╭─❏ 「 WᴏʀᴍGPT ERROR 」
│ ${error?.message || 'The request could not be completed.'}
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        }
    }
};
