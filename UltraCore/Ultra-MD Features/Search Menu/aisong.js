import { makeSong } from '../../libraries/ultratechApi.js';
import { getSettings } from '../../database/config.js';
import { sendInteractive } from '../../libraries/sendInteractive.js';

export default {
    name: 'aisong',
    aliases: ['gensong', 'makesong', 'songgenerator'],
    description: 'Generate a song using AI',
    category: 'Search',
    run: async (context) => {
        const { client, m } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });
        const settings = await getSettings();
        const prefix = settings.prefix || '.';

        const prompt = (m.text || '').replace(/^\S+\s*/, '').trim();

        if (!prompt) {
            return sendInteractive(client, m, `╭─❏ 「 Eʀʀoʀ」
│ Give me something to work with.\n│ Example: ${prefix}aisong a sad love song about rain\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        }

        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

        try {
            const result = await makeSong(prompt);
            await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });

            const audioUrl = typeof result === 'string' ? result
                : (result?.audio || result?.url || result?.song || result?.output || '');

            if (audioUrl && audioUrl.startsWith('http')) {
                await client.sendMessage(m.chat, {
                    audio: { url: audioUrl },
                    mimetype: 'audio/mpeg',
                    ptt: false,
                    fileName: 'song.mp3'
                });
                await sendInteractive(client, m, `╭─❏ 「 AI Sᴏɴɢ」
│ Prompt: ${prompt}\n│ Generated successfully.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
            } else {
                const display = typeof result === 'string' ? result : JSON.stringify(result);
                await sendInteractive(client, m, `╭─❏ 「 AI Sᴏɴɢ」
│ Prompt: ${prompt}\n│ \n│ ${display}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
            }
        } catch (error) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            const rawReason = String(error?.message || 'Unknown music service error');
            const reason = rawReason.includes('REPLICATE_API_TOKEN')
                ? 'Music generation is not configured. Add your Replicate token with .setenv REPLICATE_API_TOKEN your_token, then restart the bot.'
                : rawReason.slice(0, 220);
            await sendInteractive(client, m, `╭─❏ 「 SONG GENERATION FAILED 」\n│ ${reason}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        }
    }
};