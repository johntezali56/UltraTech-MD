import { sendInteractive } from '../../libraries/sendInteractive.js';
import { resolveNexrayDownload, mediaBuffer } from '../../libraries/downloaderChain.js';

export default async (context) => {
  const { client, m, text, prefix } = context;
  await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});
  const fmt = (msg) => `╭─❏ 「 APPLE MUSIC」\n│ ${msg}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;
  if (!text) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
    return sendInteractive(client, m, fmt(`Example: ${prefix}applemusic https://music.apple.com/us/song/...`));
  }
  if (!text.includes('music.apple.com')) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
    return sendInteractive(client, m, fmt("That's not an Apple Music link."));
  }
  try {
    const media = await resolveNexrayDownload('/downloader/applemusic', text.trim(), { prefer: 'audio', timeout: 90000 });
    const buf = await mediaBuffer(media);
    const title = media.raw?.name || media.title || 'Apple Music';
    await client.sendMessage(m.chat, { audio: buf, mimetype: 'audio/mpeg', ptt: false, fileName: `${title.slice(0, 60)}.mp3` });
    await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
  } catch (e) {
    console.error('applemusic error:', e);
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
    sendInteractive(client, m, fmt(`Failed: ${e.message}`));
  }
};
