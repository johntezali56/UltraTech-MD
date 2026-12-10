import { sendInteractive } from '../../libraries/sendInteractive.js';
import { cypherxDownload, cleanFilename } from '../../libraries/ultratechdownlod.js';

const platforms = [
  'instagram', 'facebook', 'tiktok', 'twitter', 'pinterest', 'reddit', 'audiomack', 'mega',
  'soundcloud', 'spotify', 'bandcamp', 'vimeo', 'dailymotion', 'bilibili',
  'rumble', 'okru', 'rutube', 'patreon', 'twitch', 'kick', 'snapchat',
  'streamable', 'loom', 'weverse', 'tumblr', 'imgur', 'archiveorg',
  'mixcloud', 'freesound', 'soundgasm', 'npr', 'youku', 'ted',
  'pornhub', 'xvideos', 'xhamster', 'redtube', 'youporn', 'spankbang'
];

const commandNames = {
  instagram: 'igdl',
  facebook: 'fbdl',
  tiktok: 'ttdl',
  twitter: 'twitterdl',
  pinterest: 'pinterestdl',
  reddit: 'redditdl'
};

const plugins = platforms.map(platform => ({
  name: commandNames[platform] || platform + 'dl',
  aliases: commandNames[platform] ? [platform + 'dl'] : [],
  description: 'Download media from ' + platform,
  category: 'Download Menu',
  run: async ({ client, m, text, prefix }) => {
    const source = String(text || '').trim();
    const commandPrefix = typeof prefix === 'string' ? prefix : '';
    if (!source) {
      return sendInteractive(client, m, 'Usage: ' + commandPrefix + (commandNames[platform] || platform + 'dl') + ' https://...\nSend a public media URL from ' + platform + '.');
    }

    let url;
    try {
      url = new URL(source);
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Invalid URL');
    } catch {
      return sendInteractive(client, m, 'Please provide a valid http or https URL.');
    }

    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.key } }).catch(() => {});
    try {
      const { buffer, contentType, result } = await cypherxDownload(url.toString(), 'auto');
      const audio = result.type === 'audio' || contentType.startsWith('audio/');
      const title = String(result.title || platform + ' media').slice(0, 100);
      const caption = '*' + title + '*' +
        (result.author ? '\nBy: ' + String(result.author).slice(0, 80) : '') +
        '\nSource: ' + platform + '\n\nUltraTech-MD';

      if (audio) {
        await client.sendMessage(m.chat, {
          audio: buffer,
          mimetype: contentType.startsWith('audio/') ? contentType : 'audio/mpeg',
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
    } catch (error) {
      console.error('[Media platform downloader: ' + platform + ']', error);
      await client.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {});
      await sendInteractive(client, m, 'Download failed: ' + String(error?.message || error).slice(0, 250));
    }
  }
}));

export default plugins;
