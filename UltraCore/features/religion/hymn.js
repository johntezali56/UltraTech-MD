import axios from 'axios';

const BASE = 'https://catholichymn.officialhectormanuel.workers.dev';

export default async ({ client, m, text }) => {
  const input = String(text || '').trim();
  if (!input) {
    return client.sendMessage(m.chat, { text: '✝️ Usage: .hymn <number or title>\nExample: .hymn 1\nExample: .hymn Amazing Grace' }, { quoted: m });
  }

  try {
    if (/^\\d+$/.test(input)) {
      const number = Number(input);
      if (number < 1 || number > 508) {
        return client.sendMessage(m.chat, { text: '❌ Choose a hymn number between 1 and 508.' }, { quoted: m });
      }
      const { data } = await axios.get(`${BASE}/hymns/${number}`, { timeout: 15000 });
      const hymn = data?.data;
      if (!hymn) return client.sendMessage(m.chat, { text: '❌ Hymn not found.' }, { quoted: m });
      return client.sendMessage(m.chat, { text: `✝️ *Hymn #${hymn.number}*\n📖 *${hymn.title}*\n\n${hymn.lyrics || ''}` }, { quoted: m });
    }

    const { data } = await axios.get(`${BASE}/hymns/search?q=${encodeURIComponent(input)}`, { timeout: 15000 });
    const results = data?.data || [];
    if (!results.length) return client.sendMessage(m.chat, { text: '❌ No hymns matched your search.' }, { quoted: m });

    if (results.length === 1) {
      const detail = await axios.get(`${BASE}/hymns/${results[0].number}`, { timeout: 15000 });
      const hymn = detail.data?.data;
      if (!hymn) throw new Error('Hymn details were not returned.');
      return client.sendMessage(m.chat, { text: `✝️ *Hymn #${hymn.number}*\n📖 *${hymn.title}*\n\n${hymn.lyrics || ''}` }, { quoted: m });
    }

    const list = results.slice(0, 15).map(h => `• *#${h.number}* — ${h.title}`).join('\n');
    const total = data?.total || results.length;
    const more = total > 15 ? `\n\nShowing 15 of ${total}. Use .hymn <number> for the full hymn.` : '';
    return client.sendMessage(m.chat, { text: `✝️ *Hymn search: ${input}*\n\n${list}${more}` }, { quoted: m });
  } catch (error) {
    console.error('[hymn]', error.message);
    return client.sendMessage(m.chat, { text: '❌ Could not retrieve the hymn right now. Try again later.' }, { quoted: m });
  }
};
