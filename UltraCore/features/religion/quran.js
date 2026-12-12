import axios from 'axios';

export default async ({ client, m, text }) => {
  const input = String(text || '').trim();
  if (!input) {
    return client.sendMessage(m.chat, { text: '🕌 Usage: .quran <surah:ayah>\nExample: .quran 2:255\nYou can also use: .quran 2 255' }, { quoted: m });
  }

  const parts = input.includes(':') ? input.split(':') : input.split(/\\s+/);
  const surah = Number.parseInt(parts[0], 10);
  const ayah = Number.parseInt(parts[1], 10);
  if (!Number.isInteger(surah) || !Number.isInteger(ayah) || surah < 1 || surah > 114 || ayah < 1) {
    return client.sendMessage(m.chat, { text: '❌ Invalid reference. Use a valid surah and ayah, e.g. .quran 2:255' }, { quoted: m });
  }

  try {
    const { data } = await axios.get(
      `https://quran-api.officialhectormanuel.workers.dev/?s=${surah}&a=${ayah}`,
      { timeout: 15000 }
    );
    if (!data?.status) {
      return client.sendMessage(m.chat, { text: '❌ Quran verse not found. Check the surah and ayah numbers.' }, { quoted: m });
    }

    const reply = `🕌 *Surah ${surah}, Ayah ${ayah}*\n\n*Arabic:*\n${data.arabic || 'Unavailable'}\n\n*English:*\n${data.english || 'Unavailable'}`;
    await client.sendMessage(m.chat, { text: reply }, { quoted: m });
    if (data.audio) {
      await client.sendMessage(m.chat, { audio: { url: data.audio }, mimetype: 'audio/mp4', ptt: true }, { quoted: m });
    }
  } catch (error) {
    console.error('[quran]', error.message);
    return client.sendMessage(m.chat, { text: '❌ Could not retrieve that Quran verse right now. Try again later.' }, { quoted: m });
  }
};
