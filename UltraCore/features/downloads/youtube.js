import { sendInteractive } from '../../libraries/sendInteractive.js';
import { cypherxSearch, cypherxDownload, cleanFilename } from '../../libraries/cypherxDownloader.js';

const pending = new Map();

async function sendFormatChoices(client, m, message) {
  try {
    await client.sendMessage(m.chat, {
      text: message,
      title: 'Choose YouTube format',
      footer: 'UltraTech-MD',
      interactiveButtons: [
        { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '1 • Video 480p', id: '.youtube 1' }) },
        { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '2 • Audio MP3', id: '.youtube 2' }) }
      ]
    }, { quoted: m });
  } catch {
    await sendInteractive(client, m, message + '\\n\\nReply with .youtube 1 for video or .youtube 2 for MP3.');
  }
}

export default {
  name: 'youtube',
  aliases: ['yt'],
  description: 'Search YouTube and choose 480p video or MP3 audio',
  category: 'Download Menu',
  run: async ({ client, m, text }) => {
    const input = String(text || '').trim();
    const key = String(m.chat) + ':' + String(m.sender || m.participant || m.key?.participant || m.chat);

    try {
      if (input === '1' || input === '2') {
        const selected = pending.get(key);
        if (!selected) {
          return sendInteractive(client, m, 'No pending YouTube result. Run .youtube followed by a song or video title first.');
        }
        pending.delete(key);
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.key } }).catch(() => {});

        const audio = input === '2';
        const { buffer, contentType, result } = await cypherxDownload(selected.url, audio ? 'audio' : 'video');
        const title = String(result.title || selected.title || 'YouTube media').slice(0, 100);
        const author = result.author || selected.author || '';
        const caption = '*' + title + '*' + (author ? '\nBy: ' + author : '') +
          (audio ? '\nFormat: MP3' : '\nRequested quality: 480p') + '\n\nUltraTech-MD';

        if (audio) {
          await client.sendMessage(m.chat, {
            audio: buffer,
            mimetype: 'audio/mpeg',
            fileName: cleanFilename(title, '.mp3'),
            ptt: false
          }, { quoted: m });
        } else {
          await client.sendMessage(m.chat, {
            video: buffer,
            mimetype: contentType.startsWith('video/') ? contentType : 'video/mp4',
            fileName: cleanFilename(title, '.mp4'),
            caption
          }, { quoted: m });
        }
        await client.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {});
        return;
      }

      if (!input) {
        return sendInteractive(client, m, 'Example: .youtube Wakadinali Last Chance\nThen reply .youtube 1 for video or .youtube 2 for MP3 audio.');
      }

      await client.sendMessage(m.chat, { react: { text: '⌛', key: m.key } }).catch(() => {});
      let item;
      if (/^https?:\/\//i.test(input)) {
        item = { title: input, url: input };
      } else {
        const results = await cypherxSearch('youtube', input, 5);
        if (!results.length) throw new Error('No YouTube results were returned for that search.');
        item = results[0];
      }

      pending.set(key, item);
      const message = '╭─❏ 「 YOUTUBE 」\n│ 🎵 ' + item.title +
        (item.author ? '\n│ 👤 ' + item.author : '') +
        '\n╰───────────────\nReply with:\n1️⃣ Video (480p)\n2️⃣ Audio (MP3)\n\nUse .youtube 1 or .youtube 2.';
      await sendFormatChoices(client, m, message);
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {});
    } catch (error) {
      console.error('[YouTube Search/Download]', error);
      await client.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {});
      await sendInteractive(client, m, 'YouTube failed: ' + String(error?.message || error).slice(0, 250));
    }
  }
};
