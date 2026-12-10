import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
import { botname, config } from '../../configuration/settings.js';
import { sendInteractive } from '../../libraries/sendInteractive.js';
import { getGreeting, getInspirationalMessage, translateOutgoingContent } from '../../libraries/language.js';

const getTimeGreeting = () => {
    try { return getGreeting(); } catch {
        const hour = new Date().getHours();
        if (hour >= 5 && hour < 12) return 'Good morning';
        if (hour >= 12 && hour < 17) return 'Good afternoon';
        if (hour >= 17 && hour < 21) return 'Good evening';
        return 'Good night';
    }
};

export default {
  name: 'alive',
  aliases: ['bot', 'isalive', 'status'],
  description: 'Checks if the bot is alive and running',
  run: async (context) => {
    const { client, m, prefix, pict } = context;
    client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

    const bName = botname || 'UltraTech-MD';
    const greeting = getGreeting(config.timezone);

    try {
      const uptime = process.uptime();
      const days = Math.floor(uptime / 86400);
      const hours = Math.floor((uptime % 86400) / 3600);
      const mins = Math.floor((uptime % 3600) / 60);
      const secs = Math.floor(uptime % 60);
      const uptimeStr = `${days}d ${hours}h ${mins}m ${secs}s`;

      let displayJid = m.sender;
      if (displayJid && String(displayJid).endsWith('@lid')) {
        try {
          if (globalThis.resolvePhoneFromLid) {
            const p = globalThis.resolvePhoneFromLid(displayJid);
            if (p && !String(p).endsWith('@lid')) {
              const n = String(p).replace(/\D/g, '');
              if (n && n.length >= 7 && n.length <= 15) displayJid = n + '@s.whatsapp.net';
            }
          }
          if (String(displayJid).endsWith('@lid') && client?.signalRepository?.lidMapping?.getPNForLID) {
            const pn = await client.signalRepository.lidMapping.getPNForLID(displayJid).catch(() => null);
            if (pn && typeof pn === 'string' && String(pn).includes('@s.whatsapp.net')) {
              const n = pn.split('@')[0].replace(/\D/g, '');
              if (n && n.length >= 7 && n.length <= 15) displayJid = n + '@s.whatsapp.net';
            }
          }
          if (String(displayJid).endsWith('@lid') && m.key) {
            const alt = m.key.participantAlt || m.key.remoteJidAlt;
            if (alt && String(alt).endsWith('@s.whatsapp.net')) displayJid = alt;
          }
        } catch {}
      }
      const stillLid = String(displayJid).endsWith('@lid');
      const name = m.pushName || m.name || 'there';
      const tag = stillLid ? null : (String(displayJid).split('@')[0].split(':')[0].replace(/\D/g, '') || null);
      const who = stillLid ? name : ('@' + tag);
      const inspiration = getInspirationalMessage(config.timezone);
      const baseCaption = `╭─❏ 「 I'M ALIVE 」\n│ ${greeting}, ${who}!\n│ I'm up and running.\n│ ✨ ${inspiration}\n│ Been alive for ${uptimeStr}.\n│ Type *${prefix}menu* if you need help.\n╰───────────────`;
      const translatedCaption = await translateOutgoingContent({ text: baseCaption });
      const caption = translatedCaption?.text || baseCaption;
      const mentionList = stillLid ? [] : [displayJid];

      try {
        // Keep the optional picture, then animate the status text by editing one message.
        if (pict && Buffer.isBuffer(pict)) {
          await client.sendMessage(m.chat, { image: pict, caption, mentions: mentionList });
        }
        const iconFrames = ['🤖  ·····', '· 🤖 ····', '·· 🤖 ···', '··· 🤖 ··', '···· 🤖 ·', '····· 🤖'];
        const animated = await client.sendMessage(m.chat, { text: iconFrames[0] + '\n' + caption, mentions: mentionList });
        for (const frame of iconFrames.slice(1)) {
          await new Promise(resolve => setTimeout(resolve, 1000));
          await client.sendMessage(m.chat, { text: frame + '\n' + caption, edit: animated.key, mentions: mentionList });
        }
      } catch {
        await client.sendMessage(m.chat, { text: caption, mentions: mentionList }).catch(() => {});
      }
      client.sendMessage(m.chat, { react: { text: '🤖', key: m.reactKey } }).catch(() => {});
      const possibleAudioPaths = [
        path.join(__dirname, '..', 'Ali', 'test.mp3'),
        path.join(process.cwd(), 'Ali', 'test.mp3'),
        path.join(__dirname, 'Ali', 'test.mp3'),
      ];

      for (const audioPath of possibleAudioPaths) {
        try {
          if (fs.existsSync(audioPath)) {
            await client.sendMessage(m.chat, {
              audio: { url: audioPath },
              ptt: true,
              mimetype: 'audio/mpeg',
              fileName: 'ultratech-alive.mp3'
            });
            break;
          }
        } catch (err) {}
      }

    } catch (error) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
      await sendInteractive(client, m, `╭─❏ 「 Cʀᴀsʜᴇᴅ」\n│ Something broke.\n│ Error: ${error.message}\n│ Try again when I feel like it.\n╰───────────────`);
    }
  }
};
