import axios from 'axios';

export default async ({ client, m, text }) => {
  const query = String(text || '').trim();
  if (!query) {
    return client.sendMessage(m.chat, { text: '📖 Usage: .bible <book chapter:verse>\nExample: .bible John 3:16' }, { quoted: m });
  }

  try {
    const { data } = await axios.get(
      `https://hector-bible-api.officialhectormanuel.workers.dev/?q=${encodeURIComponent(query)}`,
      { timeout: 15000 }
    );
    if (!data?.status) {
      return client.sendMessage(m.chat, { text: '❌ Bible reference not found. Check the book, chapter and verse.' }, { quoted: m });
    }
    const reference = data.reference || query;
    const translation = data.translation ? ` (${data.translation})` : '';
    const verse = String(data.text || '').trim();
    if (!verse) throw new Error('The Bible API returned an empty verse.');
    return client.sendMessage(m.chat, { text: `📖 *${reference}*${translation}\n\n${verse}` }, { quoted: m });
  } catch (error) {
    console.error('[bible]', error.message);
    return client.sendMessage(m.chat, { text: '❌ Could not retrieve that Bible verse right now. Try again later.' }, { quoted: m });
  }
};
