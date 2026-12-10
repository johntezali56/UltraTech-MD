import { sendInteractive } from '../../libraries/sendInteractive.js';

const API_URL = 'https://media.cypherx.site/download';
const MAX_MEDIA_BYTES = 60 * 1024 * 1024;

function formatDuration(value) {
  const seconds = Number(value);
  if (!Number.isFinite(seconds) || seconds <= 0) return '';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = Math.floor(seconds % 60);
  return hours
    ? [hours, String(minutes).padStart(2, '0'), String(rest).padStart(2, '0')].join(':')
    : [minutes, String(rest).padStart(2, '0')].join(':');
}

function safeFileName(value, extension) {
  const name = String(value || 'download')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || 'download';
  return name + extension;
}

async function readLimitedBody(response) {
  const declaredSize = Number(response.headers.get('content-length') || 0);
  if (declaredSize > MAX_MEDIA_BYTES) {
    throw new Error('Media exceeds the 60 MB WhatsApp upload limit.');
  }
  if (!response.body) throw new Error('The media server returned an empty response.');

  const chunks = [];
  let total = 0;
  for await (const chunk of response.body) {
    const part = Buffer.from(chunk);
    total += part.length;
    if (total > MAX_MEDIA_BYTES) {
      throw new Error('Media exceeds the 60 MB WhatsApp upload limit.');
    }
    chunks.push(part);
  }
  if (!total) throw new Error('The downloaded media is empty.');
  return Buffer.concat(chunks, total);
}

export default async function universalDownload({ client, m, text }) {
  const chat = m?.chat;
  const reactKey = m?.reactKey || m?.key;
  const react = async (emoji) => {
    if (chat && reactKey) {
      await client.sendMessage(chat, { react: { text: emoji, key: reactKey } }).catch(() => {});
    }
  };

  const source = String(text || '').trim();
  if (!source) {
    return sendInteractive(client, m,
      '╭─❏ 「 UNIVERSAL DOWNLOAD 」\n│ Send a supported media URL.\n│ Example: +download https://youtu.be/xxxx\n╰───────────────');
  }

  let sourceUrl;
  try {
    sourceUrl = new URL(source);
    if (!['http:', 'https:'].includes(sourceUrl.protocol)) throw new Error('Invalid protocol');
  } catch {
    return sendInteractive(client, m, 'Please send a valid http or https media URL.');
  }

  await react('⌛');
  try {
    const apiUrl = new URL(API_URL);
    apiUrl.searchParams.set('url', sourceUrl.toString());
    apiUrl.searchParams.set('type', 'auto');

    const apiResponse = await fetch(apiUrl, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(120000)
    });
    const payload = await apiResponse.json().catch(() => null);

    if (!apiResponse.ok || payload?.success !== true || !payload?.result?.download_url) {
      const reason = payload?.message || payload?.error ||
        ('Downloader API returned HTTP ' + apiResponse.status + '.');
      throw new Error(reason);
    }

    const result = payload.result;
    const downloadUrl = new URL(result.download_url);
    if (downloadUrl.protocol !== 'https:' ||
        !(downloadUrl.hostname === 'cypherx.site' || downloadUrl.hostname.endsWith('.cypherx.site'))) {
      throw new Error('The API returned an untrusted media download host.');
    }

    const mediaResponse = await fetch(downloadUrl, {
      headers: { Accept: 'video/*,audio/*,application/octet-stream' },
      signal: AbortSignal.timeout(180000)
    });
    if (!mediaResponse.ok) {
      throw new Error('Media server returned HTTP ' + mediaResponse.status + '.');
    }

    const contentType = (mediaResponse.headers.get('content-type') || '').split(';')[0].toLowerCase();
    if (contentType.includes('text/html') || contentType.includes('application/json')) {
      throw new Error('The download server returned a webpage instead of media.');
    }

    const buffer = await readLimitedBody(mediaResponse);
    const isAudio = result.type === 'audio' || contentType.startsWith('audio/');
    const extension = isAudio ? '.mp3' : '.mp4';
    const title = String(result.title || 'Downloaded media').slice(0, 100);
    const metadata = result.metadata || {};
    const duration = formatDuration(metadata.duration);
    const quality = result.quality ? ' • ' + result.quality : '';
    const author = result.author ? '\nBy: ' + String(result.author).slice(0, 80) : '';
    const caption = '*' + title + '*' + author +
      (duration ? '\nDuration: ' + duration : '') + quality +
      '\n\nDownloaded via UltraTech-MD';

    if (isAudio) {
      await client.sendMessage(chat, {
        audio: buffer,
        mimetype: contentType.startsWith('audio/') ? contentType : 'audio/mpeg',
        fileName: safeFileName(title, extension),
        ptt: false,
        caption
      }, { quoted: m });
    } else {
      await client.sendMessage(chat, {
        video: buffer,
        mimetype: contentType.startsWith('video/') ? contentType : 'video/mp4',
        fileName: safeFileName(title, extension),
        caption
      }, { quoted: m });
    }

    await react('✅');
  } catch (error) {
    console.error('[Universal Download]', error);
    await react('❌');
    await sendInteractive(client, m,
      'Download failed: ' + String(error?.message || error).slice(0, 300));
  }
}
