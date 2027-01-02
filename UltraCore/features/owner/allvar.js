import ownerGuard from '../../utilities/botUtil/ownerAccess.js';
import axios from 'axios';
import { herokuAppName, getHerokuApiKey } from '../../configuration/settings.js';
import { sendInteractive } from '../../libraries/sendInteractive.js';

const SENSITIVE = ['heroku_api_key', 'api_key', 'database_url', 'session', 'secret', 'password', 'token', 'private_key', 'auth', 'key'];

function isSensitive(key) {
    const lk = key.toLowerCase();
    return SENSITIVE.some(s => lk.includes(s));
}

export default async (context) => {
    await ownerGuard(context, async () => {
        const { client, m } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });
        const herokuApiKey = getHerokuApiKey();

        if (!herokuAppName || !herokuApiKey) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            return await sendInteractive(client, m, `╭─❏ 「 HEROKU VARS」\n│ HEROKU_APP_NAME or HEROKU_API_KEY not set.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        }

        try {
            const response = await axios.get(`https://api.heroku.com/apps/${herokuAppName}/config-vars`, {
                headers: { Authorization: `Bearer ${herokuApiKey}`, Accept: "application/vnd.heroku+json; version=3" }
            });

            const configVars = response.data;
            if (!configVars || Object.keys(configVars).length === 0) {
                await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
                return await sendInteractive(client, m, `╭─❏ 「 HEROKU VARS」\n│ No config vars found.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
            }

            let msg = `╭─❏ 「 HEROKU VARS」
`;
            for (const [key, value] of Object.entries(configVars)) {
                msg += `│ ${key}: ${isSensitive(key) ? '**REDACTED**' : value}\n`;
            }
            msg += `╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;

            const dmJid = typeof m.sender === 'string' && m.sender.endsWith('@s.whatsapp.net') ? m.sender : null;
            if (dmJid) {
                await client.sendMessage(dmJid, { text: msg });
                await sendInteractive(client, m, `╭─❏ 「 HEROKU VARS」\n│ Vars sent to your DM only. 🔒\n│ Sensitive keys are always redacted.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
            } else {
                await sendInteractive(client, m, `╭─❏ 「 HEROKU VARS」\n│ Could not resolve your JID for DM.\n│ Use this command from DM only.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
            }
        } catch (error) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            await sendInteractive(client, m, `╭─❏ 「 HEROKU VARS」\n│ Failed to fetch config vars.\n│ ${error.response?.data || error.message}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        }
    });
};
