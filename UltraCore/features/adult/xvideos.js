import xvideos from '@rodrigogs/xvideos';
import { sendInteractive } from '../../libraries/sendInteractive.js';
import { cypherxPlatformDownload, cleanFilename } from '../../libraries/ultratechdownlod.js';

const pendingSearches = new Map();
const activeChats = new Set();
const SEARCH_TTL_MS = 10 * 60 * 1000;
const MAX_VIDEO_BYTES = 80 * 1024 * 1024;
const BLOCKED_TITLE_TERMS = /\b(teen|schoolgirl|schoolboy|school\s+girl|school\s+boy|underage|minor|child|children|kid|loli|shota|barely\s+legal)\b/i;

function chatKey(m) {
  return String(m.chat) + ':' + String(m.sender || m.participant || m.key?.participant || m.chat);
}

function safeResults(items) {
  return items
    .filter(item => {
      if (!item || typeof item.url !== 'string') return false;
      try {
        const url = new URL(item.url);
        return url.protocol === 'https:' &&
          ['xvideos.com', 'www.xvideos.com'].includes(url.hostname.toLowerCase());
      } catch {
        return false;
      }
    })
    .filter(item => !BLOCKED_TITLE_TERMS.test(String(item.title || '')))
    .slice(0, 5)
    .map(item => ({
      title: String(item.title || 'Untitled video').replace(/\s+/g, ' ').slice(0, 140),
      url: item.url,
      duration: String(item.duration || ''),
      thumbnailUrl: item.thumbnailUrl || '',
      watchCount: Number(item.watchCount || 0)
    }));
}

function formatResults(items, prefix) {
  const rows = items.map((item, index) => ({
    title: (index + 1) + '. ' + item.title.slice(0, 60),
    rowId: prefix + 'xvideos ' + (index + 1),
    description: [item.duration, item.watchCount ? item.watchCount.toLocaleString('en-US') + ' views' : ''].filter(Boolean).join(' · ').slice(0, 72)
  }));
  return {
    title: 'XVIDEOS SEARCH',
    text: 'Choose a video by tapping a result below, or reply to this message with its number (1-' + items.length + ').',
    footer: 'Results expire after 10 minutes · UltraTech-MD',
    buttonText: 'Select a video',
    sections: [{ title: 'Search results', rows }]
  };
}

export default {
  name: 'xvideos',
  aliases: ['xv'],
  description: 'Search XVideos and download a selected 480p MP4',
  category: 'Adult',
  run: async ({ client, m, text, prefix }) => {
    const input = String(text || '').trim();
    const commandPrefix = typeof prefix === 'string' ? prefix : (typeof m.prefix === 'string' ? m.prefix : '');
    const key = chatKey(m);

    if (!input) {
      return sendInteractive(client, m,
        'Example: ' + commandPrefix + 'xvideos search terms\nThen select a result with ' + commandPrefix + 'xvideos 1 (up to 5).');
    }

    if (/^[1-5]$/.test(input)) {
      const pending = pendingSearches.get(key);
      if (!pending || Date.now() - pending.createdAt > SEARCH_TTL_MS) {
        pendingSearches.delete(key);
        return sendInteractive(client, m, 'Your XVideos results have expired. Search again with ' + commandPrefix + 'xvideos followed by a search phrase.');
      }

      const selected = pending.items[Number(input) - 1];
      if (!selected) return sendInteractive(client, m, 'That result number is not available. Search again.');

      if (activeChats.has(key)) {
        return sendInteractive(client, m, 'A video request is already running in this chat. Please wait.');
      }

      activeChats.add(key);
      pendingSearches.delete(key);
      await client.sendMessage(m.chat, { react: { text: '⌛', key: m.key } }).catch(() => {});

      try {
        const { buffer, result, resolution } = await cypherxPlatformDownload('xvideos', selected.url, 'video');
        if (buffer.length > MAX_VIDEO_BYTES) throw new Error('Video exceeds the 80 MB WhatsApp upload limit.');

        const title = String(result?.title || selected.title).slice(0, 100);
        const caption = '╭─❏ 「 XVIDEOS 」\n│ ' + title +
          '\n│ Quality: ' + resolution.quality + ' (' + resolution.width + 'x' + resolution.height + ')'+
          '\n╰───────────────\nUltraTech-MD';

        await client.sendMessage(m.chat, {
          video: buffer,
          mimetype: 'video/mp4',
          fileName: cleanFilename(title, '.mp4'),
          caption
        }, { quoted: m });

        await client.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {});
      } catch (error) {
        console.error('[XVideos Download]', error);
        await client.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {});
        await sendInteractive(client, m, 'XVideos download failed: ' + String(error?.message || error).slice(0, 220));
      } finally {
        activeChats.delete(key);
      }
      return;
    }

    if (activeChats.has(key)) {
      return sendInteractive(client, m, 'A video request is already running in this chat. Please wait.');
    }

    activeChats.add(key);
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.key } }).catch(() => {});

    try {
      const response = await xvideos.videos.search({ k: input, page: 1 });
      const videos = Array.isArray(response) ? response : response?.videos;
      const items = safeResults(Array.isArray(videos) ? videos : []);

      if (!items.length) throw new Error('No safe, usable results were returned for that search.');

      pendingSearches.set(key, { items, createdAt: Date.now() });

      // Send one preview image per result. If a thumbnail is unavailable,
      // keep the numbered text result usable.
      for (const [index, item] of items.entries()) {
        if (!item.thumbnailUrl) continue;
        try {
          const thumbnail = new URL(item.thumbnailUrl);
          if (thumbnail.protocol !== 'https:') continue;
          const caption = '「 XVIDEOS RESULT ' + (index + 1) + ' 」\\n' +
            item.title + (item.duration ? '\\nDuration: ' + item.duration : '');
          await client.sendMessage(m.chat, {
            image: { url: thumbnail.href },
            caption
          }, { quoted: m });
        } catch (thumbnailError) {
          console.warn('[XVideos Thumbnail]', index + 1, thumbnailError?.message || thumbnailError);
        }
      }

      await client.sendMessage(m.chat, formatResults(items, commandPrefix), { quoted: m });
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {});
    } catch (error) {
      console.error('[XVideos Search]', error);
      await client.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {});
      await sendInteractive(client, m, 'XVideos search failed: ' + String(error?.message || error).slice(0, 220));
    } finally {
      activeChats.delete(key);
    }
  }
};
