import { sendInteractive } from '../../libraries/sendInteractive.js';
import { searchSiputWeb } from '../../libraries/siputSearch.js';

export default {
  name: 'brave',
  aliases: ['bravesearch'],
  description: 'Search the web using the public Brave search endpoint',
  run: async (context) => {
    const { client, m, text = '' } = context;
    const query = String(text).trim().slice(0, 180);
    const reply = (lines) => `╭─❏ 「 BRAVE SEARCH 」\n${lines.map(line => `│ ${line}`).join('\n')}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;
    if (!query) return sendInteractive(client, m, reply(['Enter a search phrase.', 'Example: .brave Node.js documentation']));
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});
    try {
      const items = await searchSiputWeb(query, 5);
      const lines = items.map((item, i) => `${i + 1}. ${item.title}\n${item.snippet ? item.snippet + '\n' : ''}${item.url}`);
      await sendInteractive(client, m, reply(lines));
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
    } catch (error) {
      await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
      await sendInteractive(client, m, reply([`Search failed: ${String(error.message || error).slice(0, 140)}`]));
    }
  }
};
