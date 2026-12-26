export default {
  name: 'groq',
  aliases: [],
  category: 'AI Menu',
  description: 'Disabled',
  run: async ({ client, m }) => {
    await client.sendMessage(m.chat, { text: 'Groq has been removed from this bot.' }, { quoted: m }).catch(() => {});
  }
};
