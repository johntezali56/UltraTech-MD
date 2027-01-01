import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pkg = require('../../../package.json');

export default async ({ client, m }) => {
    const chat = m.chat;
    const reactKey = m.reactKey || m.key;

    try {
        if (reactKey) {
            await client.sendMessage(chat, { react: { text: '⌛', key: reactKey } });
        }

        const version = pkg?.version || '1.0.0';

        const credits = [
            '╭─❏ 「 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃 」',
            `│ Version : v${version}`,
            '│ Creator : Ali the King 👑',
            '│',
            '│ Developed and maintained by',
            '│ Ali the King.',
            '│',
            '│ Built with open-source libraries and',
            '│ upstream projects. Their original',
            '│ authors retain credit for their work.',
            '╰───────────────',
            '> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃'
        ].join('\n');

        await client.sendMessage(chat, { text: credits }, { quoted: m });

        if (reactKey) {
            await client.sendMessage(chat, { react: { text: '✅', key: reactKey } });
        }
    } catch (error) {
        if (reactKey) {
            await client.sendMessage(chat, { react: { text: '❌', key: reactKey } }).catch(() => {});
        }
        console.error('Error in credits command:', error);
        await client.sendMessage(
            chat,
            {
                text: '╭─❏ 「 Error 」\n│ Could not display credits. Please try again later.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃'
            },
            { quoted: m }
        );
    }
};
