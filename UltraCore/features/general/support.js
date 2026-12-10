import { sendInteractive } from '../../libraries/sendInteractive.js';

const DEVELOPER_NUMBER = '254716637803';
const DEVELOPER_LINK = `https://wa.me/${DEVELOPER_NUMBER}`;
const SUPPORT_GROUP = 'https://chat.whatsapp.com/BC6xTiWShXI14dXSxxdUsN?s=cl&p=a&iam=2';

export default async (context) => {
  const { client, m } = context;
  try {
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });
    const message =
      `╭─❏ 「 ULTRATECH SUPPORT 」\n` +
      `│ 👨‍💻 *Developer:* +${DEVELOPER_NUMBER}\n` +
      `│ 💬 *Contact:* ${DEVELOPER_LINK}\n` +
      `│ 👥 *Support Group:*\n` +
      `${SUPPORT_GROUP}\n` +
      `│\n` +
      `│ *Need help?* DM the developer with:\n` +
      `│ 1. Your bot name and hosting platform\n` +
      `│ 2. What you were trying to do\n` +
      `│ 3. The exact error or a screenshot\n` +
      `│ 4. Relevant logs with secrets removed\n` +
      `│\n` +
      `│ Never send your session folder, pairing code,\n` +
      `│ .env file, passwords or API keys.\n` +
      `╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;
    await client.sendMessage(m.chat, { text: message, detectLink: true });
    await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
  } catch (error) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
    console.error('Support command error:', error);
    await sendInteractive(client, m, `╭─❏ 「 SUPPORT ERROR 」\n│ Failed to send support details. Please try again.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
  }
};
