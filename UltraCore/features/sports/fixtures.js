import { sendInteractive } from '../../libraries/sendInteractive.js';
import { resolveLeague, leagueHelp, getFixtures, formatMatch } from '../../libraries/sportsApi.js';

export default {
    name: 'fixtures',
    aliases: ['fixture', 'upcoming', 'nextmatches'],
    description: 'Upcoming fixtures for a league',
    run: async (context) => {
        const { client, m, text } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });
        try {
            const league = resolveLeague((text || '').trim());
            if (!league) {
                await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
                return sendInteractive(client, m, `╭─❏ 「 FIXTURES」
│ Unknown league. Try one of these:\n│ ${leagueHelp()}\n│ Example: .fixtures kpl\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
            }

            const matches = await getFixtures(league);
            await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
            if (!matches.length) {
                return sendInteractive(client, m, `╭─❏ 「 FIXTURES」
│ No upcoming ${league.name} fixtures found.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
            }

            let body = `│ ${league.name}\n│ \n`;
            matches.slice(0, 12).forEach(mt => { body += `│ ${formatMatch(mt)}\n`; });
            return sendInteractive(client, m, `╭─❏ 「 FIXTURES」
${body}╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        } catch (err) {
            console.error('Fixtures error:', err.message);
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            return sendInteractive(client, m, `╭─❏ 「 FIXTURES」
│ Fixtures are unreachable right now.\n│ Try again in a bit.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        }
    }
};
