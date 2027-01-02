import { sendInteractive } from '../../libraries/sendInteractive.js';
import { fetchRandomNsfwImage } from '../../libraries/nsfwImage.js';

export default {
    name: 'boobs',
    aliases: ['tits', 'boobies'],
    description: 'Get a random NSFW image',
    run: async (context) => {
        const { client, m } = context;
        try {
            await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});
            const result = await fetchRandomNsfwImage(['boobs', 'hboobs']);
            await client.sendMessage(m.chat, {
                image: { url: result.image },
                caption: `╭─❏ 「 NSFW 」\n│ Type: ${result.type}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`
            });
            await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
        } catch (error) {
            console.error('[BOOBS] image provider failed:', error);
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            await sendInteractive(client, m, `╭─❏ 「 BOOBS ERROR 」\n│ Could not fetch an image right now.\n│ ${String(error.message || error).slice(0, 120)}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        }
    }
};
