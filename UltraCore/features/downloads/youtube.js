import { sendInteractive } from '../../libraries/sendInteractive.js';
import { ButtonV2 } from '@whiskeysockets/baileys';
import { getDeviceMode } from '../../libraries/deviceMode.js';
import { cypherxSearch, cypherxDownload, cleanFilename } from '../../libraries/ultratechdownlod.js';
import { mkdtemp, writeFile, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';

async function transcode(buffer, mode) {
  const dir = await mkdtemp(join(tmpdir(), 'ultratech-yt-'));
  const input = join(dir, 'source.media');
  const output = join(dir, mode === 'audio' ? 'audio.mp3' : 'video.mp4');
  try {
    await writeFile(input, buffer);
    await new Promise((resolve, reject) => {
      const args = mode === 'audio'
        ? ['-y', '-i', input, '-vn', '-codec:a', 'libmp3lame', '-b:a', '192k', output]
        : ['-y', '-i', input, '-vf', 'scale=-2:min(480\\,ih)', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', output];
      const process = spawn('ffmpeg', args, { stdio: 'ignore' });
      process.once('error', reject);
      process.once('close', code => code === 0 ? resolve() : reject(new Error('FFmpeg conversion failed (exit ' + code + ').')));
    });
    const info = await stat(output);
    if (!info.size || info.size > 60 * 1024 * 1024) {
      throw new Error('Converted file is empty or exceeds the 60 MB WhatsApp limit.');
    }
    return await readFile(output);
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

const pending = new Map();
const replyListeners = new Map();

function getReplyText(message) {
  const content = message?.message || {};
  return String(
    content.conversation ||
    content.extendedTextMessage?.text ||
    content.imageMessage?.caption ||
    content.videoMessage?.caption ||
    content.documentMessage?.caption ||
    content.buttonsResponseMessage?.selectedButtonId ||
    content.templateButtonReplyMessage?.selectedId ||
    content.listResponseMessage?.singleSelectReply?.selectedRowId ||
    ''
  ).trim();
}

function getQuotedMessageId(message) {
  const content = message?.message || {};
  return content.extendedTextMessage?.contextInfo?.stanzaId ||
    content.imageMessage?.contextInfo?.stanzaId ||
    content.videoMessage?.contextInfo?.stanzaId ||
    content.documentMessage?.contextInfo?.stanzaId ||
    content.buttonsResponseMessage?.contextInfo?.stanzaId ||
    content.templateButtonReplyMessage?.contextInfo?.stanzaId ||
    content.listResponseMessage?.contextInfo?.stanzaId ||
    null;
}

async function sendFormatChoices(client, m, message, prefix) {
  const fallback = message + '\n\nReply with ' + prefix + 'youtube 1 for video or ' + prefix + 'youtube 2 for MP3.';
  let device = 'unknown';
  try { device = await getDeviceMode(); } catch {}

  if (device === 'ios') {
    return sendInteractive(client, m, fallback);
  }

  try {
    const buttons = new ButtonV2(client);
    buttons.setBody(message).setFooter('> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃');
    buttons
      .addButton('🎬 VIDEO 480P', prefix + 'youtube 1')
      .addButton('🎵 AUDIO MP3', prefix + 'youtube 2');
    return await buttons.send(m.chat, {
      userJid: client.user?.id || '',
      mentions: m.sender ? [m.sender] : []
    });
  } catch (error) {
    console.warn('[YouTube] ButtonV2 unavailable; using text choices:', error?.message || error);
    return sendInteractive(client, m, fallback);
  }
}

export default {
  name: 'youtube',
  aliases: ['yt'],
  description: 'Search YouTube and choose 480p video or MP3 audio',
  category: 'Download Menu',
  run: async ({ client, m, text, prefix }) => {
    const input = String(text || '').trim();
    const commandPrefix = typeof prefix === 'string' ? prefix : '';
    const key = String(m.chat) + ':' + String(m.sender || m.participant || m.key?.participant || m.chat);

    try {
      const deliverSelected = async (selected, choice) => {
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.key } }).catch(() => {});
        const audio = choice === '2';
        const { buffer: sourceBuffer, result } = await cypherxDownload(selected.url, audio ? 'audio' : 'video');
        const buffer = await transcode(sourceBuffer, audio ? 'audio' : 'video');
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
            mimetype: 'video/mp4',
            fileName: cleanFilename(title, '.mp4'),
            caption
          }, { quoted: m });
        }
        await client.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {});
      };

      // Accept plain replies, interactive-button IDs, and inline forms such as:
      // +youtube 2 Wakadinali Mjanja wa Mjini
      const choiceMatch = input.match(/^(?:[+.!/#]?youtube\s+)?([12])(?:\s*[•.)-].*)?$/i);
      const inlineMatch = input.match(/^([12])\s+(.+)$/s);
      const choice = choiceMatch?.[1] || inlineMatch?.[1];
      const inlineQuery = inlineMatch?.[2]?.trim();

      if (choice && !inlineQuery) {
        const selected = pending.get(key);
        if (!selected) {
          return sendInteractive(client, m, 'No pending YouTube result. Run ' + commandPrefix + 'youtube followed by a song or video title first.');
        }
        pending.delete(key);
        const activeReply = replyListeners.get(key);
        if (activeReply) {
          client.ev?.off?.('messages.upsert', activeReply.handler);
          clearTimeout(activeReply.timer);
          replyListeners.delete(key);
        }
        await deliverSelected(selected, choice);
        return;
      }

      if (inlineQuery) {
        let selected;
        const results = await cypherxSearch('youtube', inlineQuery, 5);
        if (!results.length) throw new Error('No YouTube results were returned for that search.');
        selected = results[0];
        await deliverSelected(selected, choice);
        return;
      }

      if (!input) {
        return sendInteractive(client, m, 'Example: ' + commandPrefix + 'youtube Wakadinali Last Chance\nThen reply ' + commandPrefix + 'youtube 1 for video or ' + commandPrefix + 'youtube 2 for MP3 audio.');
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
        '\n╰───────────────\nReply with:\n1️⃣ Video (480p)\n2️⃣ Audio (MP3)\n\nUse ' + commandPrefix + 'youtube 1 or ' + commandPrefix + 'youtube 2.';
      const promptMessage = await sendFormatChoices(client, m, message, commandPrefix);
      const promptId = promptMessage?.key?.id;
      if (promptId && client.ev?.on) {
        const previous = replyListeners.get(key);
        if (previous) {
          client.ev.off?.('messages.upsert', previous.handler);
          clearTimeout(previous.timer);
        }

        const handler = async ({ messages = [] } = {}) => {
          for (const incoming of messages) {
            if (incoming.key?.fromMe) continue;
            if (incoming.key?.remoteJid !== m.chat) continue;
            if (getQuotedMessageId(incoming) !== promptId) continue;

            const reply = getReplyText(incoming);
            if (reply !== '1' && reply !== '2') continue;

            client.ev.off?.('messages.upsert', handler);
            const active = replyListeners.get(key);
            if (active?.handler === handler) {
              clearTimeout(active.timer);
              replyListeners.delete(key);
            }
            pending.delete(key);

            const replyMessage = {
              chat: incoming.key.remoteJid,
              sender: incoming.key.participant || incoming.key.remoteJid,
              key: incoming.key,
              message: incoming.message
            };
            try {
              await deliverSelected(item, reply);
            } catch (error) {
              console.error('[YouTube Reply Download]', error);
              await client.sendMessage(m.chat, { react: { text: '❌', key: incoming.key } }).catch(() => {});
              await sendInteractive(client, replyMessage, 'YouTube failed: ' + String(error?.message || error).slice(0, 250));
            }
            return;
          }
        };

        const timer = setTimeout(() => {
          client.ev.off?.('messages.upsert', handler);
          if (replyListeners.get(key)?.handler === handler) replyListeners.delete(key);
        }, 10 * 60 * 1000);
        replyListeners.set(key, { handler, timer });
        client.ev.on('messages.upsert', handler);
      }
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {});
    } catch (error) {
      console.error('[YouTube Search/Download]', error);
      await client.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {});
      await sendInteractive(client, m, 'YouTube failed: ' + String(error?.message || error).slice(0, 250));
    }
  }
};
