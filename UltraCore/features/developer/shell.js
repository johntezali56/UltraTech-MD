import { developerGuard } from '../../libraries/developerAccess.js';
import { exec } from 'child_process';
import { promisify } from 'util';
import { sendInteractive } from '../../libraries/sendInteractive.js';

const execAsync = promisify(exec);

export default async (context) => {
    await developerGuard(context, async () => {
        const { client, m, text } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

        const cmd = (text || (m.quoted && (m.quoted.text || m.quoted.caption)) || '').trim();

        if (!cmd) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } });
            return sendInteractive(client, m, `╭─❏ 「 EXEC 」\n│ No command provided. Provide a valid shell command.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        }

        try {
            const { stdout, stderr } = await execAsync(cmd, { timeout: 30000 });
            const rawOutput = stdout || stderr || '(no output)';
            const output = rawOutput.length > 3500 ? rawOutput.slice(0, 3500) + '\n… output truncated …' : rawOutput;
            await client.sendMessage(m.chat, { react: { text: stderr && !stdout ? '❌' : '✅', key: m.reactKey } });
            await sendInteractive(client, m, `╭─❏ 「 SHELL OUTPUT」\n${output.split('\n').map(l => `│ ${l}`).join('\n')}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        } catch (error) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } });
            await sendInteractive(client, m, `╭─❏ 「 SHELL ERROR」\n│ ${error.message}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        }
    });
};
