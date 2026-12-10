import axios from 'axios';
import { herokuAppName, getHerokuApiKey } from '../../configuration/settings.js';
import ownerGuard from '../../utilities/botUtil/ownerAccess.js'; 
import { sendInteractive } from '../../libraries/sendInteractive.js';

export default async (context) => {
    await ownerGuard(context, async () => {
        const herokuApiKey = getHerokuApiKey();
        const { client, m, text, Owner, prefix } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

        if (!herokuAppName || !herokuApiKey) {
            await sendInteractive(client, m, `╭─❏ 「 SETVAR」\n│ Heroku app name or API key not set.\n│ Set HEROKU_APP_NAME and HEROKU_API_KEY first.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
            return;
        }

        if (!text) {
            await sendInteractive(client, m, `╭─❏ 「 SETVAR」
│ Provide a var and value.\n│ Format: ${prefix}setvar VAR_NAME=VALUE\n│ Example: ${prefix}setvar MYCODE=254\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
            return;
        }

        async function setHerokuConfigVar(varName, value) {
            try {
                const response = await axios.patch(
                    `https://api.heroku.com/apps/${herokuAppName}/config-vars`,
                    {
                        [varName]: value
                    },
                    {
                        headers: {
                            Authorization: `Bearer ${herokuApiKey}`,
                            Accept: "application/vnd.heroku+json; version=3" } }
                );

                if (response.status === 200) {
                    await sendInteractive(client, m, `╭─❏ 「 SETVAR」
│ ${varName} updated to "${value}"\n│ Wait 2min for bot to restart, be patient.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
                } else {
                    await sendInteractive(client, m, `│ Failed to update the config var. Please try again.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
                }
            } catch (error) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
                const errorMessage = error.response?.data || error.message;
                await sendInteractive(client, m, `╭─❏ 「 HEROKU ERROR」
│ Failed to set config var.\n│ ${errorMessage}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
                console.error("Error updating config var:", errorMessage);
            }
        }

        const parts = text.split("=");
        if (parts.length !== 2) {
            await sendInteractive(client, m, `╭─❏ 「 SETVAR」\n│ Invalid format.\n│ Use: ${prefix}setvar VAR_NAME=VALUE\n│ Example: ${prefix}setvar MYCODE=254\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
            return;
        }

        const varName = parts[0].trim();
        const value = parts[1].trim();

        await setHerokuConfigVar(varName, value);
    });
};
